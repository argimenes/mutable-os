/** Public contracts for an independently admitted individual and its one-way adoption.
 *
 * Glossary
 * [Ontogenesis](../../ontology/glossary.md#concept-ontogenesis) — Admission of a runtime individual from a typed record.
 * [Owner-qualified identity](../../ontology/glossary.md#concept-owner-qualified-identity) — A Block ID and its current logical ownership context.
 * [Standoff](../../ontology/glossary.md#term-standoff) — Authored properties whose extents are anchored in their target text.
 * [Block adoption](../../ontology/glossary.md#term-block-adoption) — Transfer of the same individual's mutation authority to the admitting Document.
 */
import type { Editor, Receipt } from './editing.ts';
import type {
  BlockAddress, BlockAdmissionRecord, BlockReference, IndependentBlockReference, Move,
} from './records.ts';
import type { StandoffAuthority } from './standoff.ts';

/** JSON data for an ordinary unowned Block. A standalone record has no Document checkpoint. */
export type IndependentBlockRecord = IndependentBlockReference &
  Pick<BlockAdmissionRecord, 'type' | 'text' | 'settings' | 'properties'>;

/** The admitted individual holds this stable handle across transfer. Moving the individual
 * expires all previously issued independent authoring ports. */
export interface IndependentBlock {
  /** Current qualified address. Before transfer its domain owner is null. */
  readonly reference: BlockAddress;
  /** Exact registered typology key. */
  readonly type: string;
  /** Current independent writer revision, including for a Block with no text. */
  readonly revision: number;
  /** Independent text operations when the typology supports text. */
  readonly editor: Editor<IndependentBlockReference> | undefined;
  /** Immutable admitted entity descriptors for native presentation while independent. */
  readonly blockProperties: readonly import('./block-properties.ts').BlockPropertyDescriptor[];
  /** Independent native Block-owned Standoff operations. */
  readonly semantics: StandoffAuthority<null>;
  /** Close the independent authority. Once adopted, release is the receiving writer's responsibility. */
  dispose(): void;
}

/** Destination in an already admitted Document. Index counts children in the named role. */
export type BlockAdoptionPlacement = Pick<Move, 'parent' | 'role' | 'index'>;

/** Capture each writer's current revision before requesting transfer. */
export interface BlockAdoptionVersions {
  /** Last observed independent publication. */
  readonly sourceRevision: number;
  /** Last observed receiving Document publication. */
  readonly targetRevision: number;
}

/** The same annotation or segment as addressed in two writer-local numeric namespaces. */
export interface AdoptedStandoffHandle {
  /** Expired independent handle. */
  readonly from: number;
  /** Handle installed in the receiving writer. */
  readonly to: number;
}

/** One receiving commit. Unlike the retained independent handle, the receipt's address
 * and Standoff handles describe only this completed transfer. */
/* <site id="graph.declare-adoption-receipt" declares="assertion:OneWayIndependentBlockAdoption"/> */
export interface BlockAdoptionReceipt extends Receipt {
  /** The same live individual originally issued by independent admission. */
  readonly block: IndependentBlock;
  /** Receiving owner and unchanged Block ID. */
  readonly reference: BlockReference;
  /** Correspondence for each transferred Property and its ordered segments. */
  readonly standoff: readonly (AdoptedStandoffHandle & {
    /** Segment handles in the transferred Property's authored order. */
    readonly segments: readonly AdoptedStandoffHandle[];
  })[];
}
