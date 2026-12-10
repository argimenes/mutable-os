/**
 * Capture reversible edits to the Workspace's existing shell record collections. Document
 * contents and mounted presentations never enter these preimages.
 *
 * Glossary
 * [Workspace](../../ontology/glossary.md#term-workspace-layout) — owner of shell records and placements.
 * [Content token](../../ontology/glossary.md#term-content-token) — owner identity restored by history replay.
 */
import type { WorkspaceFile } from './wire.mts';

/** Retain the changed slice of one shell collection, trimming equal immutable records at
 * both ends. The shell has already validated the candidate. The closure can replay either
 * direction on the corresponding active collection. Array positions are owner-local. */
function captureChangedShellRows<T>(before: readonly T[], after: readonly T[]) {
  let start = 0;
  const shorter = Math.min(before.length, after.length);
  while (start < shorter && before[start] === after[start]) start++;
  let suffix = 0;
  while (
    suffix < shorter - start &&
    before[before.length - suffix - 1] === after[after.length - suffix - 1]
  )
    suffix++;
  const removed = before.slice(start, before.length - suffix);
  const added = after.slice(start, after.length - suffix);
  return {
    retainedUnits: removed.length || added.length ? JSON.stringify([removed, added]).length : 0,
    apply(rows: T[], forward: boolean) {
      if (!removed.length && !added.length) return rows;
      const outgoing = forward ? removed : added;
      const incoming = forward ? added : removed;
      return rows.slice(0, start).concat(incoming, rows.slice(start + outgoing.length));
    },
  };
}

/** Prepare both directions of a shell structural edit. Width follows the changed slices
 * of shell records. A formatting-only placement edit uses its one addressed slot directly. */
export function captureWorkspaceStructure(before: WorkspaceFile, after: WorkspaceFile) {
  const blocks = captureChangedShellRows(before.blocks, after.blocks);
  const placements = captureChangedShellRows(before.placements, after.placements);
  const relations = captureChangedShellRows(before.relations, after.relations);
  const locations = captureChangedShellRows(before.locations, after.locations);
  return {
    retainedUnits:
      blocks.retainedUnits +
      placements.retainedUnits +
      relations.retainedUnits +
      locations.retainedUnits,
    apply(file: WorkspaceFile, forward: boolean): WorkspaceFile {
      return {
        ...file,
        schema: forward ? after.schema : before.schema,
        blocks: blocks.apply(file.blocks, forward),
        placements: placements.apply(file.placements, forward),
        relations: relations.apply(file.relations, forward),
        locations: locations.apply(file.locations, forward),
      };
    },
  };
}
