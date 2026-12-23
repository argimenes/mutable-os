/** Own the canonical well-formed text of one Text Block. A directory stores
 * cumulative ends in Unicode scalars and UTF-16 units. Each bounded leaf owns
 * its string and sparse coordinate index. Replacement is staged so the writer
 * can admit Property changes against the old text before installing the edit.
 *
 * Glossary
 * [Text leaf](../../ontology/glossary.md#term-leaf) — One bounded string in the TextBuffer directory, with its own index of supplementary scalar positions.
 * [Directory](../../ontology/glossary.md#term-directory) — Ordered index that identifies which bounded part contains a requested position.
 * [Text coordinates](../../ontology/glossary.md#term-coordinates) — The origin and unit used to interpret an index or gap in text.
 * [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
 * [UTF-16 code unit](../../ontology/glossary.md#term-utf16-unit) — The 16-bit unit used by JavaScript strings and DOM text offsets.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — A boundary between scalars, including the two ends of the text.
 * [Text splice](../../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
 */
import type { Splice } from '../sdk.ts';
import { LeafTextCoordinates, type CoordinateWork } from './coordinates.ts';

/** An admitted proposal belongs to the buffer and text version from which it was prepared. */
export interface PreparedTextReplacement {
  /** Count of incoming Unicode scalars. Deleted scalars and surviving neighbours do not contribute. */
  insertedScalarCount: number;
  /** Apply the staged text, coordinate index and directory updates once, before the writer publishes. */
  installTextReplacement(): void;
}

import { replaceDirectoryPageSpan } from './directory.ts';

// I1-C chose bounded leaves to limit local UTF-16 and supplementary-index work.
// A result below one third can be packed with a neighbour. Local overflow below
// 1.5 leaves is split evenly to leave typing room on both sides. These inherited
// fractions have no recorded independent calibration. Both measure UTF-16 units.
const LEAF_UNIT_CAPACITY = 1024;
const MIN_EDITED_LEAF_UNITS = LEAF_UNIT_CAPACITY / 3;
const BALANCED_SPLIT_BELOW_UNITS = 1.5 * LEAF_UNIT_CAPACITY;
/** One directory entry. Both cumulative ends are block-local and exclusive. The coordinate index is relative to this leaf’s string. */
interface TextLeaf {
  /** Immutable string contents of this installed leaf. A local edit replaces the string and its
   * matching coordinate state together. */
  text: string;
  /** Owned index for converting gaps within this leaf's current string. Directory lookup supplies
   * the Block-to-leaf origin. */
  coordinates: LeafTextCoordinates;
  /** Exclusive cumulative Block-local scalar gap following this leaf. Recomputed when a replacement
   * changes the prefix length. */
  scalarEnd: number;
  /** The same exclusive boundary in UTF-16 code units from the start of the Block; supplementary
   * scalars make it diverge from scalarEnd. */
  unitEnd: number;
}
/** Optional diagnostic charges distinguish constructing leaf indices, searching or updating directory entries, and materialising the entire string. */
export interface BufferWork extends CoordinateWork {
  /** One per new leaf constructed by partitioning initial or repacked text. Editing an existing
   * leaf in place adds zero. */
  chunksMade: number;
  /** UTF-16 length of each newly partitioned leaf, or just the inserted string on the local-edit
   * path. Measures input charged to indexing, independent of search probes. */
  unitsIndexed: number;
  /** One per leaf whose cumulative ends are rewritten by the suffix pass, including initial
   * indexing. Writing its two coordinate fields counts once. */
  directoryWrites: number;
  /** One per binary-search comparison of a queried gap with a cumulative leaf end. This historical
   * diagnostic key counts comparisons rather than requests. */
  lookups: number;
  /** UTF-16 units in a newly joined whole-Block string on a cache miss. Cached reads and range
   * slices contribute zero. */
  unitsJoined: number;
}
/** Validate well-formed input and build owned leaves without splitting surrogate pairs. Local repacking balances a small overflow. Cumulative ends are filled after installation. */
function buildLeavesFromText(text: string, work?: BufferWork, editing = false): TextLeaf[] {
  if (typeof text !== 'string' || !text.isWellFormed()) {
    throw Error('invalid Unicode text');
  }
  const result: TextLeaf[] = [];
  for (let start = 0; start < text.length; ) {
    const remaining = text.length - start;
    // Keep slack on both sides of a local split so typing inside a full leaf
    // cannot produce a new one-unit suffix leaf for each keystroke.
    const width =
      editing && remaining > LEAF_UNIT_CAPACITY && remaining < BALANCED_SPLIT_BELOW_UNITS
        ? Math.ceil(remaining / 2)
        : LEAF_UNIT_CAPACITY;
    let end = Math.min(text.length, start + width);
    // A well-formed input lets us detect a split surrogate using its low half.
    if (end < text.length && text.charCodeAt(end) >= 0xdc00 && text.charCodeAt(end) <= 0xdfff) {
      end--;
    }
    const leafSlice = text.slice(start, end);
    // An owned leaf must not pin a discarded large source string through a substring.
    const ownedText = text.length > LEAF_UNIT_CAPACITY ? Array.from(leafSlice).join('') : leafSlice;
    result.push({
      text: ownedText,
      coordinates: new LeafTextCoordinates(ownedText, work),
      scalarEnd: 0,
      unitEnd: 0,
    });
    start = end;
    if (work) {
      work.chunksMade++;
      work.unitsIndexed += ownedText.length;
    }
  }
  return result;
}
// Prefix ends index bounded leaves. Numeric conversions search the directory
// then the leaf's supplementary positions. Whole text is assembled on demand.
export class TextBuffer {
  /** Ordered owners of text and leaf-local indices. Their final cumulative ends give the Block
   * lengths; the initial empty Block can have no leaves. */
  #leaves: TextLeaf[];
  /** Whole installed Block string if already available. Undefined after an edit until a whole-text
   * read populates it; an empty string is a valid cached value. */
  #cache: string | undefined;
  /** Optional runtime or benchmark diagnostics shared by this directory and its leaf indices. */
  #work?: BufferWork;
  /** Build the initial directory and retain the supplied whole string for readWholeText(). Empty text starts with no leaves. */
  constructor(text: string, work?: BufferWork) {
    this.#work = work;
    this.#leaves = buildLeavesFromText(text, work);
    this.#cache = text;
    this.#recomputeCumulativeEndsFromLeaf(0);
  }
  /** Recompute cumulative scalar and UTF-16 ends from the first changed leaf. Untouched suffix strings and their pair indices are reused. */
  #recomputeCumulativeEndsFromLeaf(firstChangedLeaf: number) {
    let cumulativeScalars = this.#leaves[firstChangedLeaf - 1]?.scalarEnd ?? 0;
    let cumulativeUnits = this.#leaves[firstChangedLeaf - 1]?.unitEnd ?? 0;
    for (let index = firstChangedLeaf; index < this.#leaves.length; index++) {
      const leaf = this.#leaves[index];
      cumulativeScalars += leaf.coordinates.scalarLength;
      cumulativeUnits += leaf.text.length;
      leaf.scalarEnd = cumulativeScalars;
      leaf.unitEnd = cumulativeUnits;
      if (this.#work) {
        this.#work.directoryWrites++;
      }
    }
  }
  get scalarLength() {
    return this.#leaves.at(-1)?.scalarEnd ?? 0;
  }
  get work() {
    return this.#work;
  }
  get leafCount() {
    return this.#leaves.length;
  }
  // This is a gap search: an exact internal boundary can be answered by the
  // leaf on the left. Scalar Cell lookups instead belong to the right page.
  #findLeafIndexForGap(gap: number, endField: 'scalarEnd' | 'unitEnd') {
    const blockEnd = this.#leaves.at(-1)?.[endField] ?? 0;
    if (!Number.isSafeInteger(gap) || gap < 0 || gap > blockEnd) {
      throw Error('invalid ' + (endField === 'scalarEnd' ? 'scalar' : 'UTF-16') + ' gap');
    }
    let lower = 0;
    let upper = this.#leaves.length - 1;
    while (lower < upper) {
      if (this.#work) {
        // Charge the leaf-end comparison below. The public diagnostics key is named lookups.
        this.#work.lookups++;
      }
      const mid = (lower + upper) >>> 1;
      if (this.#leaves[mid][endField] < gap) {
        lower = mid + 1;
      } else {
        upper = mid;
      }
    }
    return lower;
  }
  /** Translate a block-local scalar gap to a UTF-16 gap via two bounded searches. Reject an out-of-range or fractional gap. */
  blockScalarGapToUtf16Gap(gap: number) {
    const leafIndex = this.#findLeafIndexForGap(gap, 'scalarEnd');
    const leaf = this.#leaves[leafIndex];
    const previousLeaf = this.#leaves[leafIndex - 1];
    if (!leaf) {
      return 0;
    }
    const leafGap = gap - (previousLeaf?.scalarEnd ?? 0);
    return (previousLeaf?.unitEnd ?? 0) + leaf.coordinates.scalarGapToUtf16Gap(leafGap);
  }
  /** Translate a block-local UTF-16 gap to a scalar gap. A gap inside a surrogate pair fails in the leaf coordinate index. */
  blockUtf16GapToScalarGap(unit: number) {
    const leafIndex = this.#findLeafIndexForGap(unit, 'unitEnd');
    const leaf = this.#leaves[leafIndex];
    const previousLeaf = this.#leaves[leafIndex - 1];
    if (!leaf) {
      return 0;
    }
    const leafUnitGap = unit - (previousLeaf?.unitEnd ?? 0);
    return (previousLeaf?.scalarEnd ?? 0) + leaf.coordinates.utf16GapToScalarGap(leafUnitGap);
  }
  /** Read a half-open block-local scalar range, visiting the intersected leaves. Both gaps must be valid, including for an empty range. */
  readScalarRange(start: number, end: number) {
    const first = this.#findLeafIndexForGap(start, 'scalarEnd');
    const last = this.#findLeafIndexForGap(end, 'scalarEnd');
    if (end < start) {
      throw Error('reversed range');
    }
    if (start === end) {
      return '';
    }
    const pieces: string[] = [];
    for (let leafIndex = first; leafIndex <= last; leafIndex++) {
      const leaf = this.#leaves[leafIndex];
      const leafStartScalar = leaf.scalarEnd - leaf.coordinates.scalarLength;
      pieces.push(
        leaf.text.slice(
          leaf.coordinates.scalarGapToUtf16Gap(Math.max(0, start - leafStartScalar)),
          leaf.coordinates.scalarGapToUtf16Gap(
            Math.min(leaf.coordinates.scalarLength, end - leafStartScalar),
          ),
        ),
      );
    }
    return pieces.join('');
  }
  /** Full export joins all leaves on the first read after an edit. Range
   * reads and numeric conversions do not populate this cache. */
  readWholeText() {
    if (this.#cache === undefined) {
      this.#cache = this.#leaves.map((leaf) => leaf.text).join('');
      if (this.#work) {
        this.#work.unitsJoined += this.#cache.length;
      }
    }
    return this.#cache;
  }
  /** Prepare the two disjoint literal seam edits (forward surround or its
   * inverse) before touching native content. Convert application-order
   * coordinates to the common preimage, repack only touched leaf spans, then
   * install in descending directory order and rewrite cumulative ends once.
   * If the seams share a leaf, stage both changes to that leaf together.
   * Removed strings must correspond to the present native text. */
  prepareSurroundSplices(splices: readonly [Splice, Splice]): PreparedTextReplacement {
    const [first, second] = splices;
    const inserting = splices.every(seam => !seam.removedScalars && seam.insertedScalars > 0);
    const removing = splices.every(seam => !seam.insertedScalars && seam.removedScalars > 0);
    if ((!inserting && !removing) || (inserting && first.at <= second.at) ||
        (removing && first.at >= second.at)) throw Error('Expected two ordered literal seams');
    const shift = first.at < second.at ? first.removedScalars - first.insertedScalars : 0;
    const ordered = [
      { splice: first, start: first.at },
      { splice: second, start: second.at + shift },
    ].sort((a, b) => a.start - b.start);
    if (ordered[0].start + ordered[0].splice.removedScalars > ordered[1].start) throw Error('Surround seams overlap');
    const spans: { first: number; last: number; changes: typeof ordered }[] = [];
    for (const change of ordered) {
      const { splice, start } = change;
      const end = start + splice.removedScalars;
      const firstLeaf = this.#findLeafIndexForGap(start, 'scalarEnd');
      const lastLeaf = this.#findLeafIndexForGap(end, 'scalarEnd');
      if (this.readScalarRange(start, end) !== splice.removed ||
          !splice.inserted.isWellFormed() || [...splice.inserted].length !== splice.insertedScalars)
        throw Error('Surround seam changed or invalid');
      const previous = spans.at(-1);
      if (previous && previous.last >= firstLeaf) {
        previous.last = Math.max(previous.last, lastLeaf);
        previous.changes.push(change);
      } else spans.push({ first: firstLeaf, last: lastLeaf, changes: [change] });
    }
    const plans = spans.map(span => {
      const origin = this.#leaves[span.first - 1]?.unitEnd ?? 0;
      let text = this.#leaves.slice(span.first, span.last + 1).map(leaf => leaf.text).join('');
      for (const { splice, start } of [...span.changes].reverse()) {
        const localStart = this.blockScalarGapToUtf16Gap(start) - origin;
        const localEnd = this.blockScalarGapToUtf16Gap(start + splice.removedScalars) - origin;
        text = text.slice(0, localStart) + splice.inserted + text.slice(localEnd);
      }
      return { ...span, leaves: buildLeavesFromText(text, this.#work, true) };
    });
    return {
      insertedScalarCount: first.insertedScalars + second.insertedScalars,
      installTextReplacement: () => {
        for (let index = plans.length - 1; index >= 0; index--) {
          const plan = plans[index];
          this.#leaves = replaceDirectoryPageSpan(this.#leaves, plan.first, plan.last, plan.leaves);
        }
        this.#cache = undefined;
        this.#recomputeCumulativeEndsFromLeaf(plans[0].first);
      },
    };
  }
  /** Stage replacement of [start, end) in Block-local scalar gaps with a well-formed
   * string. Reject invalid or reversed gaps and malformed Unicode. Return the
   * inserted scalar count and an installer. Only diagnostics change during
   * preparation. The writer must install once against the same directory state.
   * The closure itself has no single-use or generation guard.
   *
   * Pseudocode
   * Find the leaves containing the two scalar gaps and check the replacement string.
   * For a small edit that fits one leaf, prepare that leaf’s new text and coordinates.
   * If the edit needs new leaves, pack the surviving left text, the insertion and the surviving right text.
   *   Include a small right neighbour when it fits. Keep untouched leaves and their local indexes.
   * Return the inserted scalar count and an installer that replaces the affected text,
   * updates its coordinates and invalidates the cached whole-Block string.
   */
  /* <site id="text.prepare-replacement" contributes="assertion:QualifiedChangeGranularity"/> */
  prepareTextReplacement(start: number, end: number, inserted: string): PreparedTextReplacement {
    const firstLeaf = this.#findLeafIndexForGap(start, 'scalarEnd');
    let lastLeaf = this.#findLeafIndexForGap(end, 'scalarEnd');
    if (end < start || typeof inserted !== 'string' || !inserted.isWellFormed()) {
      throw Error('invalid replacement');
    }

    const leftLeaf = this.#leaves[firstLeaf];
    const rightLeaf = this.#leaves[lastLeaf];
    // Conservative pre-deletion bound keeps ordinary typing on one leaf.
    // After a large deletion, send an underfull leaf through neighbour packing.
    if (
      leftLeaf &&
      leftLeaf === rightLeaf &&
      leftLeaf.text.length + inserted.length <= LEAF_UNIT_CAPACITY
    ) {
      const baseScalar = leftLeaf.scalarEnd - leftLeaf.coordinates.scalarLength;
      const startUnit = leftLeaf.coordinates.scalarGapToUtf16Gap(start - baseScalar);
      const endUnit = leftLeaf.coordinates.scalarGapToUtf16Gap(end - baseScalar);
      const editedUnits = leftLeaf.text.length - endUnit + startUnit + inserted.length;
      if (this.#leaves.length === 1 || editedUnits >= MIN_EDITED_LEAF_UNITS) {
        const coordinates = leftLeaf.coordinates.prepareCoordinateReplacement(
          start - baseScalar,
          end - baseScalar,
          inserted,
        );
        const nextText =
          leftLeaf.text.slice(0, startUnit) + inserted + leftLeaf.text.slice(endUnit);
        if (this.#work) {
          this.#work.unitsIndexed += inserted.length;
        }
        return {
          insertedScalarCount: coordinates.insertedScalarCount,
          // Single-use writer action. Reuse this leaf and update prefix ends only if a width changed.
          installTextReplacement: () => {
            const suffixMoved =
              leftLeaf.text.length !== nextText.length ||
              end - start !== coordinates.insertedScalarCount;
            coordinates.installCoordinateReplacement();
            leftLeaf.text = nextText;
            this.#cache = undefined;
            if (suffixMoved) {
              this.#recomputeCumulativeEndsFromLeaf(firstLeaf);
            }
          },
        };
      }
    }

    // Repack the touched span plus at most one small neighbour. Everything
    // outside it retains its string and leaf-local coordinate index.
    const prefix =
      leftLeaf?.text.slice(
        0,
        leftLeaf.coordinates.scalarGapToUtf16Gap(
          start - leftLeaf.scalarEnd + leftLeaf.coordinates.scalarLength,
        ),
      ) ?? '';
    let suffix =
      rightLeaf?.text.slice(
        rightLeaf.coordinates.scalarGapToUtf16Gap(
          end - rightLeaf.scalarEnd + rightLeaf.coordinates.scalarLength,
        ),
      ) ?? '';
    const neighbour = this.#leaves[lastLeaf + 1];
    if (
      neighbour &&
      prefix.length + inserted.length + suffix.length + neighbour.text.length <= LEAF_UNIT_CAPACITY
    ) {
      suffix += neighbour.text;
      lastLeaf++;
    }
    const replacement = buildLeavesFromText(prefix + inserted + suffix, this.#work, true);
    const newSpanScalars = replacement.reduce(
      (sum, leaf) => sum + leaf.coordinates.scalarLength,
      0,
    );
    const oldSpanScalars =
      (this.#leaves[lastLeaf]?.scalarEnd ?? 0) - (this.#leaves[firstLeaf - 1]?.scalarEnd ?? 0);
    // Both spans include the same survivors. Their difference gives the net
    // edit, so the inserted scalar count needs no second Unicode scan.
    const insertedScalars = newSpanScalars - oldSpanScalars + end - start;
    return {
      insertedScalarCount: insertedScalars,
      // Repacking changes the directory span. Rebuild cumulative ends from its first entry.
      installTextReplacement: () => {
        this.#leaves = replaceDirectoryPageSpan(this.#leaves, firstLeaf, lastLeaf, replacement);
        this.#cache = undefined;
        this.#recomputeCumulativeEndsFromLeaf(firstLeaf);
      },
    };
  }
}
