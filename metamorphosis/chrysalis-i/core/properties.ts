/**
 * Maintain segment anchorage for one Text Block. This index records the
 * segment's local handle, type policy and live endpoints. The Document writer
 * owns semantic transactions and resolves each segment's Property header.
 * Snapshots expose scalar gaps without exposing movable handles.
 *
 * Glossary
 * [Standoff Property](../../ontology/glossary.md#term-property) — A typed annotation recorded separately from its text.
 * [Standoff anchor handle](../../ontology/glossary.md#term-anchor-handle) — A shared mutable endpoint owned by a Block’s anchor directory.
 * [Endpoint affinity](../../ontology/glossary.md#term-affinity) — The side of a gap an endpoint follows when text is inserted exactly there.
 * [Augmented interval tree](../../ontology/glossary.md#term-interval-tree) — An ordered tree of endpoint pairs, each with its matching Property IDs.
 * [Text splice](../../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
 * [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
 */
import type {
  AnnotationType,
  Diagnostics,
  Mark,
  MarkDetail,
  PropertyChange,
  Splice,
  Work,
} from '../sdk.ts';
import { Anchors, readAnchorScalarGap, readEncodedAnchorKey, type Anchor } from './anchors.ts';
import { Intervals } from './intervals.ts';
import { projectMarkAcrossReplacement } from './ranges.ts';

/** A live record retains its segment identity and admitted affinity policy across edits. */
interface Entry {
  /** Owner-local lookup handle for this segment's Mark projection, stable across rebinding and replay. */
  id: number;
  /** Identity of this extent in the Block, distinct from its logical Property ID in restored data. */
  segment: number;
  /** Admitted annotation type, retained so replacement and replay use the same endpoint inclusion
   * rules. */
  policy: AnnotationType;
  /** Intentional points bind both endpoints to the same handle. A range omits this tag. */
  pointAffinity?: Mark['pointAffinity'];
  /** Shared anchor for the first Block-local scalar gap. Its left/right affinity follows the type's
   * start policy. */
  start: Anchor;
  /** Shared anchor for the exclusive end gap. Its affinity follows the type's end policy. */
  end: Anchor;
}
/** Resolve both block-local gaps now. The immutable result can outlive the handles. */
function snapshotMark(entry: Entry): Mark {
  const mark = {
    id: entry.id,
    segment: entry.segment,
    type: entry.policy.key,
    start: readAnchorScalarGap(entry.start),
    end: readAnchorScalarGap(entry.end),
  };
  return Object.freeze(entry.pointAffinity ? { ...mark, pointAffinity: entry.pointAffinity } : mark);
}
const sortByPropertyId = (marks: Mark[]) => marks.sort((a, b) => a.id - b.id);

// Logical order and intersection maxima reference the same sparse gap handles.
// Only irreversible referent changes need numerical pre/post images in history.
export class Properties {
  /** Live Property records keyed by owner-local ID within this Block. Retirement removes a record. */
  #records = new Map<number, Entry>();
  /** Owned index interning endpoint handles shared by records and by the overlap tree. */
  #anchors: Anchors;
  /** Derived overlap index maintained against the same live endpoint handles as the record table. */
  #intervals: Intervals;
  /** Borrowed owner/runtime work totals charged when candidate records or query hits are visited. */
  #work: Work;
  /** Borrowed fine-grained index and boundary diagnostics. Preparing a proposal can charge visits
   * before installation. */
  #diag: Diagnostics;
  constructor(work: Work, diag: Diagnostics) {
    this.#anchors = new Anchors(diag);
    this.#intervals = new Intervals(diag);
    this.#work = work;
    this.#diag = diag;
  }
  /** Return a detached view of one live ID, or undefined after retirement. */
  snapshotPropertyById(id: number) {
    const entry = this.#records.get(id);
    return entry && snapshotMark(entry);
  }
  /** Lend segment IDs to the owner releasing this Block's final replay claim. The catalogue
   * drops only these bindings. Teardown does not resolve scalar gaps or sort a dying inventory. */
  *segmentIdsForRetirement() {
    for (const entry of this.#records.values()) yield entry.segment;
  }
  /** Explicit full inventory. Ordinary edit planning has no reason to enumerate it. */
  snapshotAllProperties() {
    return sortByPropertyId(Array.from(this.#records.values(), snapshotMark));
  }
  /** Return ID-ordered snapshots of overlapping ranges and points inside [startGap,endGap). */
  snapshotOverlappingProperties(startGap: number, endGap: number) {
    const hits: Mark[] = [];
    if (startGap < endGap) {
      this.#intervals.visitOverlappingPropertyIds(startGap, endGap, (id) => {
        this.#work.segmentVisits++;
        hits.push(this.snapshotPropertyById(id)!);
      });
    }
    return sortByPropertyId(hits);
  }
  /** Resolve ranges covering the scalar after this gap and points exactly at
   * the gap. The internal upper bound is a search key, so EOF can match points
   * without treating the gap as an existing character. */
  snapshotPropertiesAtPosition(gap: number) {
    return this.snapshotOverlappingProperties(gap, gap + 1);
  }
  /** Return local ID-ordered snapshots of whole segments inside the requested
   * scalar interval. An empty interval contains no ranges or points. */
  snapshotContainedProperties(startGap: number, endGap: number) {
    const hits: Mark[] = [];
    if (startGap < endGap) {
      this.#intervals.visitContainedSegmentIds(startGap, endGap, (id) => {
        this.#work.segmentVisits++;
        hits.push(this.snapshotPropertyById(id)!);
      });
    }
    return sortByPropertyId(hits);
  }
  /** Deduplicate IDs using either endpoint in this inclusive encoded-key span. */
  #idsUsingEndpoints(lowestKey: number, highestKey: number) {
    const ids = new Set<number>();
    this.#anchors.visitAnchorsInKeyRange(lowestKey, highestKey, (anchor) => {
      for (const id of anchor.start) {
        ids.add(id);
      }
      for (const id of anchor.end) {
        ids.add(id);
      }
    });
    return ids;
  }
  /** Both affinities at the same scalar gap are observable boundary hits. */
  findPropertyIdsAtGap(at: number) {
    return [...this.#idsUsingEndpoints(2 * at, 2 * at + 1)];
  }
  /** Produce reversible history images only for exceptional boundaries. A pure insertion yields no images.
   * installPropertyChanges will translate the suffix when the writer commits. For a removal, consult endpoints
   * in the consumed span and the cut edges instead of scanning all Properties.
   *
   * Pseudocode
   * An insertion can move existing endpoints using their affinities. Return an empty exception list.
   * For a cut, find endpoints consumed by the cut or affected by its edges.
   * For each affected mark, apply its type’s policy and save the old and new images where needed.
   * Example: deleting all the words under a mark may retire it. A mark beyond the cut
   *   simply shifts with its anchors when the writer installs the edit.
   */
  /* <site id="properties.plan-local-replacement" contributes="assertion:QualifiedChangeGranularity"/> */
  planPropertyChangesForReplacement(splice: Splice): PropertyChange[] {
    if (!splice.removedScalars) {
      return [];
    }
    const end = splice.at + splice.removedScalars;
    const ids = this.#idsUsingEndpoints(2 * splice.at + 1, 2 * end);
    // If neither referent was consumed, a replacement can still change
    // membership at the cut edges. Pure deletion only needs the exact pair
    // spanning the cut: its outward referents survive but its range is empty.
    if (splice.insertedScalars) {
      this.#anchors.visitAnchorsInKeyRange(2 * splice.at, 2 * splice.at, (anchor) => {
        for (const id of anchor.start) {
          ids.add(id);
        }
      });
      this.#anchors.visitAnchorsInKeyRange(2 * end + 1, 2 * end + 1, (anchor) => {
        for (const id of anchor.end) {
          ids.add(id);
        }
      });
    } else {
      for (const id of this.#intervals.findIdsWithExactEndpoints(2 * splice.at, 2 * end + 1)) {
        ids.add(id);
      }
    }
    const changes: PropertyChange[] = [];
    for (const id of ids) {
      this.#work.segmentVisits++;
      const entry = this.#records.get(id)!;
      const before = snapshotMark(entry);
      const after = projectMarkAcrossReplacement(
        before,
        splice.at,
        end,
        splice.insertedScalars,
        entry.policy,
      );
      if (!after) {
        changes.push({ kind: 'retired', before });
        continue;
      }
      // A consumed referent disappears even if its numeric gap happens to survive.
      // Other endpoints need rebinding only when policy disagrees with suffix translation.
      const requiresNewHandle = (anchor: Anchor, proposedGap: number) => {
        const anchorKey = readEncodedAnchorKey(anchor);
        if (anchorKey > 2 * splice.at && anchorKey <= 2 * end) {
          return true;
        }
        const shift = anchorKey > 2 * end ? splice.insertedScalars - splice.removedScalars : 0;
        return proposedGap !== readAnchorScalarGap(anchor) + shift;
      };
      // Conversion gives both point endpoints one insertion affinity. Even
      // an old gap that survives numerically may use the opposite handle.
      const changedAnchorKind = before.pointAffinity !== after.pointAffinity;
      const startRebound = changedAnchorKind || requiresNewHandle(entry.start, after.start);
      const endRebound = changedAnchorKind || requiresNewHandle(entry.end, after.end);
      if (startRebound || endRebound) {
        let boundary: 'start' | 'end' | 'both' = 'both';
        if (!startRebound) {
          boundary = 'end';
        }
        if (!endRebound) {
          boundary = 'start';
        }
        changes.push({
          kind: 'reanchored',
          before,
          after,
          boundary,
        });
      }
    }
    return changes;
  }
  /** Install a writer-admitted forward or inverse change set. Detach under old
   * coordinates, translate survivors, then index post-edit handles. All input
   * IDs and policies must have been admitted before entering this mutation.
   *
   * Pseudocode
   * Remove changed endpoint memberships using the old positions.
   * Shift surviving suffix anchors to follow their text, then attach the new endpoints.
   * Example: after deleting the first word, a mark on the last word moves with it.
   *   The writer keeps its ID and can use the same installation order for undo.
   */
  installPropertyChanges(
    changes: readonly PropertyChange[],
    splice: Splice | undefined,
    policies: ReadonlyMap<string, AnnotationType>,
  ) {
    // Remove old interval entries while their handles still sort under the old
    // keys. Detach only endpoints whose referent cannot survive the splice.
    for (const change of changes) {
      if (change.kind === 'created') {
        continue;
      }
      const entry = this.#records.get(change.before.id)!;
      this.#intervals.setPropertyIntervalMembership(entry.start, entry.end, entry.id, 'detach');
      for (const side of ['start', 'end'] as const) {
        if (change.kind === 'retired' || change.boundary === 'both' || change.boundary === side) {
          this.#anchors.detachPropertyEndpoint(entry[side], side, entry.id);
          this.#diag.boundaryWrites++;
        }
      }
      if (change.kind === 'retired') {
        this.#records.delete(entry.id);
      }
    }
    // The remaining handles preserve order. One suffix translation keeps both
    // the ID table and the interval maxima valid for unchanged Properties.
    if (splice) {
      this.#anchors.translateAnchorSuffix(
        2 * (splice.at + splice.removedScalars) + 1,
        2 * (splice.insertedScalars - splice.removedScalars),
      );
    }
    // Attach the exceptions in post-edit coordinates before publication.
    for (const change of changes) {
      if (change.kind === 'retired') {
        continue;
      }
      const mark = change.after;
      const policy = policies.get(mark.type)!;
      const previousEntry = this.#records.get(mark.id);
      // An unchanged side of a rebound record still owns its old handle. Newly
      // acquired sides encode inclusion differently at the start and end.
      const reuseOrAttachEndpoint = (side: 'start' | 'end', sticksRight: boolean) => {
        if (
          change.kind === 'reanchored' &&
          change.boundary !== 'both' &&
          change.boundary !== side
        ) {
          return previousEntry![side];
        }
        this.#diag.boundaryWrites++;
        return this.#anchors.attachPropertyEndpoint(
          2 * mark[side] + Number(sticksRight),
          side,
          mark.id,
        );
      };
      // An intentional point uses the same gap and affinity for both borrowed
      // handles. The existing suffix translation then moves it once, including
      // when many points coincide. Its range type's edge rules do not apply.
      const pointAffinity = mark.pointAffinity;
      const start = reuseOrAttachEndpoint('start', pointAffinity ? pointAffinity === 'after' : !policy.includeStart);
      const end = reuseOrAttachEndpoint('end', pointAffinity ? pointAffinity === 'after' : policy.includeEnd);
      this.#records.set(mark.id, { id: mark.id, segment: mark.segment, policy, pointAffinity, start, end });
      this.#intervals.setPropertyIntervalMembership(start, end, mark.id, 'attach');
    }
  }
  /** Reconstruct both views during publication. For unchanged IDs the writer keeps
   * no history image. Invert the surviving suffix translation on demand and test
   * overlap against removed and inserted text in their respective coordinates. */
  describePropertyDuringPublication(
    id: number,
    splice?: Splice,
    change?: PropertyChange,
    splices?: readonly [Splice, Splice],
  ): MarkDetail {
    const after = change && 'after' in change ? change.after : this.snapshotPropertyById(id);
    let before = after;
    if (splices && after) {
      // Ordered literal seams have no exceptional Property changes. Undo
      // their suffix translations in reverse to recover the original keys.
      const entry = this.#records.get(id)!;
      let start = readEncodedAnchorKey(entry.start), end = readEncodedAnchorKey(entry.end);
      let membershipChanged = false;
      const overlaps = (a: number, b: number, at: number, count: number) =>
        !after.pointAffinity && count > 0 && Math.floor(a / 2) < at + count && Math.floor(b / 2) > at;
      for (const seam of [splices[1], splices[0]]) {
        membershipChanged ||= overlaps(start, end, seam.at, seam.insertedScalars);
        const previous = (key: number) => key > 2 * (seam.at + seam.insertedScalars)
          ? key + 2 * (seam.removedScalars - seam.insertedScalars) : key;
        start = previous(start);
        end = previous(end);
        membershipChanged ||= overlaps(start, end, seam.at, seam.removedScalars);
      }
      before = Object.freeze({...after,start:Math.floor(start/2),end:Math.floor(end/2)});
      return Object.freeze({before,after,membershipChanged});
    }
    if (change) {
      before = 'before' in change ? change.before : undefined;
    }
    if (!change && after && splice) {
      const entry = this.#records.get(id)!;
      const recoverPreviousGap = (anchor: Anchor) =>
        readAnchorScalarGap(anchor) +
        (readEncodedAnchorKey(anchor) > 2 * (splice.at + splice.insertedScalars)
          ? splice.removedScalars - splice.insertedScalars
          : 0);
      before = Object.freeze({
        ...after,
        start: recoverPreviousGap(entry.start),
        end: recoverPreviousGap(entry.end),
      });
    }
    const overlapsChangedText = (mark: Mark | undefined, count: number) =>
      !!mark && !mark.pointAffinity && count > 0 && mark.start < splice!.at + count && mark.end > splice!.at;
    const membershipChanged =
      !!splice &&
      (overlapsChangedText(before, splice.removedScalars) ||
        overlapsChangedText(after, splice.insertedScalars));
    return Object.freeze({ before, after, membershipChanged });
  }
  /** Drop indices and record ownership when the writer closes this state. */
  discardPropertiesAndIndices() {
    this.#records.clear();
    this.#intervals.discardIntervalTree();
    this.#anchors.releaseAllAnchorPages();
  }
}
