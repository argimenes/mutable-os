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
  function catchUpToPublication(delta?: Delta) {
    if (!delta || delta.revision <= projectedRevision) {
      return;
    }
    const splice = delta.splice;
    if (splice) {
      runs.splice(splice.at, splice.removedScalars, splice.insertedScalars);
    }
    projectedRevision = delta.revision;
  }

  /** Release the page directory and its editor read callback after withdrawal. */
  function closeProjection() {
    unsubscribe = undefined;
    runs.close();
  }

  unsubscribe = editor.subscribe(catchUpToPublication, closeProjection, closeProjection);
  return Object.freeze({
    get length() {
      if (unsubscribe) {
        catchUpToPublication(editor.publishing);
      }
      return runs.length;
    },
    /** Read the zero-based scalar's stable identity, or undefined outside the block. */
    at(scalarIndex: number) {
      if (unsubscribe) {
        catchUpToPublication(editor.publishing);
      }
      return runs.at(scalarIndex);
    },
    dispose() {
      unsubscribe?.();
      closeProjection();
    },
  });
}
