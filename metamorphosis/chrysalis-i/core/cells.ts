/**
 * Adapt an authoritative Editor to the optional, identity-bearing Cell view.
 * A projection subscribes once and asks CellDirectory for objects only on demand.
 * Explicit disposal releases every projection. Owner closure, permanent retirement or a subscription failure also
 * releases the projection. History-retained editors suspend reads until revival.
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
import type { BlockScalarIndex, CellProjection, CellProjectionSource, Delta } from '../sdk.ts';
import { CellDirectory } from './cell-directory.ts';

/** Create a lazy Cell projection of the editor’s current text. A caller may read cells from an
 * earlier listener during publication, before our subscription receives the
 * delta. Both paths advance the same revision cursor exactly once.
 *
 * Pseudocode
 * Borrow the editor’s scalar positions and subscribe once. Allocate Cell objects on reads.
 * If a listener asks for a Cell before this subscription receives the edit, apply the
 *   editor’s current publication first. Apply each revision at most once.
 * Example: after an insertion before “B”, the first listener can read the same “B” Cell
 *   at its new index. Closing the projection drops its pages and the borrowed reader.
 */
/* <site id="cells.materialise-projection" contributes="assertion:SurvivingIdentityIndependentLifetime"/> */
export function createCellProjection(editor: CellProjectionSource): CellProjection {
  // Clear the source itself at closure. A consumer can keep the empty projection indefinitely.
  let source: CellProjectionSource | undefined = editor;
  const cellDirectory = new CellDirectory(editor.length, (startScalarGap, endScalarGap) =>
    source!.readRange(startScalarGap, endScalarGap),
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
    if (delta.splices) {
      for (const seam of delta.splices)
        cellDirectory.reconcileCellsAfterTextReplacement(seam.at, seam.removedScalars, seam.insertedScalars);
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
    source = undefined;
    unsubscribe = undefined;
    cellDirectory.releasePagesAndReader();
  }

  /** Retrieve the Cell at this zero-based Block scalar index, or undefined after release or outside the text.
   * A request from an earlier publication listener can reconcile the pending revision and materialise a page. */
  function readOrMaterialiseCurrentCell(scalarIndex: BlockScalarIndex) {
    if (source) {
      advanceCellsToPublishedRevision(source.publishing);
    }
    return cellDirectory.getOrMaterialiseCell(scalarIndex);
  }

  const withdraw = editor.subscribe(
    advanceCellsToPublishedRevision,
    releaseCellProjection,
    releaseCellProjection,
  );
  // A substituted source may already have ended while registering. Do not retain its
  // returned withdrawal function if the terminal notification ran synchronously.
  if (source) unsubscribe = withdraw;
  else withdraw();
  return Object.freeze({
    /** Current number of scalar slots, including positions with no allocated Cell. Release resets this to zero. */
    get length() {
      if (source) {
        advanceCellsToPublishedRevision(source.publishing);
      }
      return cellDirectory.scalarLength;
    },
    /** Return the Cell for a valid scalar index, materialising missing identities on its page if needed. */
    at: readOrMaterialiseCurrentCell,
    /** Withdraw this projection and release its directory. Repeated calls are safe. */
    dispose() {
      const withdraw = unsubscribe;
      releaseCellProjection();
      withdraw?.();
    },
  });
}
