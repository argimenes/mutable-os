/**
 * Adapt an authoritative Editor to the optional, identity-bearing Cell view.
 * A projection subscribes once and asks CellRuns for objects only on demand.
 * Its lifetime ends on explicit disposal, owner closure or subscription failure.
 *
 * Glossary
 * [Chrysalis Cell](../../ontology/glossary.md#term-cell), [Projection](../../ontology/glossary.md#term-projection)
 * [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar), [Committed delta](../../ontology/glossary.md#term-delta)
 * [Publication](../../ontology/glossary.md#term-publication)
 */
import type { Delta, Editor } from '../sdk.ts';
import { CellRuns } from './cell-runs.ts';

/** One frozen identity for a surviving Unicode scalar in this projection. */
export interface Cell {
  readonly scalar: string;
}

/** Start from the editor's current revision. A caller may read cells from an
 * earlier listener during publication, before our subscription receives the
 * delta. Both paths advance the same revision cursor exactly once. */
export function materialiseCells(editor: Editor) {
  const runs = new CellRuns(editor.length, (start, end) => editor.readRange(start, end));
  let projectedRevision = editor.revision;
  let unsubscribe: (() => void) | undefined;

  /** Apply an accepted block-local scalar splice without materialising text.
   * Metadata-only deltas advance the cursor while retaining all identities. */
  function advanceCellsToPublishedRevision(delta?: Delta) {
    if (!delta || delta.revision <= projectedRevision) {
      return;
    }
    const splice = delta.splice;
    if (splice) {
      runs.remapCellsAfterTextReplacement(splice.at, splice.removedScalars, splice.insertedScalars);
    }
    projectedRevision = delta.revision;
  }

  /** Release the page directory and its editor read callback after withdrawal. */
  function releaseCellProjection() {
    unsubscribe = undefined;
    runs.releasePagesAndReader();
  }

  /** Implement the public at(index) accessor. An earlier listener can read during
   * publication, so reconcile the projection before returning or creating a Cell. */
  function readOrMaterialiseCurrentCell(scalarIndex: number) {
    if (unsubscribe) {
      advanceCellsToPublishedRevision(editor.publishing);
    }
    return runs.getOrMaterialiseCell(scalarIndex);
  }

  unsubscribe = editor.subscribe(
    advanceCellsToPublishedRevision,
    releaseCellProjection,
    releaseCellProjection,
  );
  return Object.freeze({
    get length() {
      if (unsubscribe) {
        advanceCellsToPublishedRevision(editor.publishing);
      }
      return runs.scalarLength;
    },
    at: readOrMaterialiseCurrentCell,
    dispose() {
      unsubscribe?.();
      releaseCellProjection();
    },
  });
}
