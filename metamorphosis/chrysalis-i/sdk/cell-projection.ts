/** Borrow a live read-only Block text source and expose lazily materialised scalar identities.
 *
 * Glossary
 * [Cell](../../ontology/glossary.md#term-cell) — Ephemeral identity for one scalar occurrence inside one projection.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Boundary between Unicode scalars from the beginning of one Block.
 * [Projection](../../ontology/glossary.md#term-projection) — A consumer-owned representation derived from authoritative text.
 */
import type { Editor } from './editing.ts';
import type { BlockScalarIndex } from './text-coordinates.ts';

/** Identify a single scalar occurrence for the lifetime of its membership in this projection. Equal scalars in different positions or projections have distinct Cells. A surviving scalar keeps its identity across edits. A deleted Cell can still be held and read, but reinsertion, including Undo, creates a new identity. */
export interface Cell {
  /** Frozen text of this single Unicode scalar. A grapheme cluster can contain several Cells. */
  readonly scalar: string;
}

/** Minimal publication and bounded-read capability for constructing a Cell projection. A headless writer can operate throughout its lifetime without one. */
export type CellProjectionSource = Pick<Editor, 'length' | 'revision' | 'readRange' | 'publishing' | 'subscribe'>;

/** A consumer-owned, disposable projection of the scalar occurrences of one Block. Reads reject while its editor is reversibly retired. Revival restores surviving identities. Permanent editor closure, observer failure or explicit disposal releases the projection. */
export interface CellProjection {
  /** Number of scalar slots without materialising any Cells. Permanent release resets this to zero. */
  readonly length: number;
  /** Get the identity at a zero-based scalar index. A first read can materialise nearby scalars with one bounded range read. Invalid indices and permanently released projections return undefined. */
  at(index: BlockScalarIndex): Cell | undefined;
  /** Withdraw the subscription and release the indexed identities. Repeated disposal is safe. */
  dispose(): void;
}
