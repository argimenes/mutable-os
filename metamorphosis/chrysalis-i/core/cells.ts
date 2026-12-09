/**
 * Adapt an authoritative Editor to the optional, identity-bearing Cell view.
 * A projection subscribes once and asks CellDirectory for objects only on demand.
 * Explicit disposal releases every projection. Active editors also close their
 * projections on owner closure or subscription failure. A retired editor can
 * miss the owner-close callback (DF02 in the qualification register).
 *
 * Glossary
 * [Chrysalis Cell](../../ontology/glossary.md#term-cell) — A working identity for one scalar occurrence, retained when edits move that scalar within the projection.
 * [Projection](../../ontology/glossary.md#term-projection) — A derived representation of authoritative state for a consumer, such as a sequence of Cells or an on-screen occurrence.
 * [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
 * [Committed delta](../../ontology/glossary.md#term-delta) — The change published for one accepted revision.
 * [Publication](../../ontology/glossary.md#term-publication) — The point at which consumers can observe an installed change.
 * [Scalar index](../../ontology/glossary.md#term-scalar-index) — Zero-based position of an existing Unicode scalar inside its Block.
 * [Object identity](../../ontology/glossary.md#term-object-identity) — Two references can designate the same live object even after its address within an ordered sequence changes.
 */
import type { Delta, Editor } from '../sdk.ts';
import { CellDirectory } from './cell-directory.ts';

/** Identify a particular character occurrence while editing its surrounding text.
 * Two equal scalars at different indices have distinct Cells. The editor counts
 * Unicode scalars, so a single visible grapheme can occupy several Cells. Each
 * projection materialises its own frozen objects. An existing reference follows
 * its scalar across insertions, and deletion removes it from that projection. */
export interface Cell {
  /** Text of this single Unicode scalar, frozen at materialisation. A supplementary scalar occupies
   * two JavaScript string units. */
  readonly scalar: string;
}

/** Create a lazy Cell projection of the editor’s current text. A caller may read cells from an
 * earlier listener during publication, before our subscription receives the
 * delta. Both paths advance the same revision cursor exactly once. */
export function materialiseCells(editor: Editor) {
  const cellDirectory = new CellDirectory(editor.length, (startScalarGap, endScalarGap) =>
    editor.readRange(startScalarGap, endScalarGap),
  );
  // Last owner revision already reflected in the directory, including revisions without text edits.
  let projectedRevision = editor.revision;
  // The live subscription owns its withdrawal callback. Clearing it also ends in-publication reads.
  let unsubscribe: (() => void) | undefined;

  /** Apply an accepted block-local scalar splice without materialising text.
   * Metadata-only deltas advance the cursor while retaining all identities. */
  function advanceCellsToPublishedRevision(delta?: Delta) {
    if (!delta || delta.revision <= projectedRevision) {
      return;
    }
    const textReplacement = delta.splice;
    if (textReplacement) {
      cellDirectory.reconcileCellsAfterTextReplacement(
        textReplacement.at,
        textReplacement.removedScalars,
        textReplacement.insertedScalars,
      );
    }
    projectedRevision = delta.revision;
  }

  /** Release the page directory and its editor read callback after withdrawal. */
  function releaseCellProjection() {
    unsubscribe = undefined;
    cellDirectory.releasePagesAndReader();
  }

  /** Retrieve the Cell at this zero-based Block scalar index, or undefined after release or outside the text.
   * A request from an earlier publication listener can reconcile the pending revision and materialise a page. */
  function readOrMaterialiseCurrentCell(scalarIndex: number) {
    if (unsubscribe) {
      advanceCellsToPublishedRevision(editor.publishing);
    }
    return cellDirectory.getOrMaterialiseCell(scalarIndex);
  }

  unsubscribe = editor.subscribe(
    advanceCellsToPublishedRevision,
    releaseCellProjection,
    releaseCellProjection,
  );
  return Object.freeze({
    /** Current number of scalar slots, including positions with no allocated Cell. Release resets this to zero. */
    get length() {
      if (unsubscribe) {
        advanceCellsToPublishedRevision(editor.publishing);
      }
      return cellDirectory.scalarLength;
    },
    /** Return the Cell for a valid scalar index, materialising missing identities on its page if needed. */
    at: readOrMaterialiseCurrentCell,
    /** Withdraw this projection and release its directory. Repeated calls are safe. */
    dispose() {
      unsubscribe?.();
      releaseCellProjection();
    },
  });
}
