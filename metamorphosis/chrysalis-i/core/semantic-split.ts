/** Preserve segment identity when one structural edit splits a Text Block.
 * The Document writer supplies the prepared suffix deletion and its new target.
 * This planner returns reversible local changes and membership images. Only the
 * writer may install them, alongside the already prepared ownership transition.
 *
 * Glossary
 * [Standoff Property](../../ontology/glossary.md#term-property) — A semantic identity with one or more independently anchored segments.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — A Unicode scalar boundary measured from the beginning of the source or destination Block.
 * [Endpoint affinity](../../ontology/glossary.md#term-affinity) — Side of the split to which a point exactly at the cut belongs.
 */
import type { PropertyChange } from '../sdk.ts';
import type { BlockEdit, Edit, TextState } from './document-edit.ts';
import type { SemanticPatch, SplitPlanning } from './standoff.ts';

/** Prepare both Block-local deltas for splitting at a checked gap in left.state.
 * Visit suffix hits and points at EOF, retaining left-side splice exceptions
 * planned by the ordinary text engine. Refuse an unbound destination or a
 * Block-owned segment that would leave its owner before any installation.
 * Undefined means this split has no semantic transfer.
 *
 * Pseudocode
 * Find marks on the suffix, including points at the old end. A before-affinity point at the cut stays left.
 * For a mark entirely on the right, carry its segment ID to the new Block and measure from the cut.
 * If a mark crosses the cut, keep its left segment and add a right segment to the same Property.
 * Example: splitting marked “red fox” just before “fox” leaves one Property with two extents.
 * Return both Blocks’ changes and the membership changes for the writer to commit together.
 */
/* <site id="standoff.prepare-split-segments" contributes="assertion:SurvivingIdentityIndependentLifetime"/> */
export function prepareSplitSegmentEdits(
  catalogue: SplitPlanning,
  left: BlockEdit,
  right: TextState | undefined,
  cut: number,
): Extract<Edit, { readonly text: BlockEdit }> | undefined {
  const { properties, buffer } = left.state;
  const end = buffer.scalarLength;
  const hits = properties.snapshotOverlappingProperties(cut, end);
  // Intersection excludes EOF. A point there moves even for an empty right
  // half, unless it sits on the split with before affinity.
  const candidates = hits.concat(properties.snapshotPropertiesAtPosition(end));
  const moving = candidates.filter((mark) => mark.pointAffinity !== 'before' || mark.start !== cut);
  if (!moving.length) return;
  if (!right) throw Error('Split would move an annotated range without a destination');

  const sourceChanges = new Map<number, PropertyChange>();
  for (const change of left.properties) {
    // A suffix deletion may rebind either side of the cut, convert or retire
    // segments. Structural outcomes below replace only its transfer candidates.
    const mark = change.kind === 'created' ? change.after : change.before;
    sourceChanges.set(mark.segment, change);
  }
  const arrivals: PropertyChange[] = [];
  const semantics: SemanticPatch = { headers: [], bindings: [] };
  let nextOrder = catalogue.nextOrder;
  for (const before of moving) {
    const binding = catalogue.requireTransferableBinding(before.segment);
    const crossing = before.start < cut;
    let destinationBinding = { ...binding, block: right.ref.id };
    if (crossing) {
      // Keep the left segment and append a newly authored right extent to
      // the same Property. Existing siblings keep their order and identities.
      if (!Number.isSafeInteger(nextOrder)) throw Error('Segment order exhausted');
      destinationBinding = catalogue.prepareAdditionalBinding(binding, right.ref.id, nextOrder++);
      const after = Object.freeze({ ...before, end: cut });
      sourceChanges.set(binding.id, { kind: 'reanchored', before, after, boundary: 'both' });
      semantics.bindings.push({ after: destinationBinding });
    } else {
      sourceChanges.set(binding.id, { kind: 'retired', before });
      semantics.bindings.push({ before: binding, after: destinationBinding });
    }
    const after = Object.freeze({
      ...before,
      id: destinationBinding.key,
      segment: destinationBinding.id,
      start: Math.max(0, before.start - cut),
      end: before.end - cut,
    });
    arrivals.push({ kind: 'created', after });
  }
  return {
    text: { ...left, properties: Array.from(sourceChanges.values()) },
    participants: [{ state: right, properties: arrivals }],
    semantics,
  };
}
