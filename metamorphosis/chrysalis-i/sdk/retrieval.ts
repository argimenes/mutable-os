/**
 * Read models for presenting one immutable, independently retrieved piece of authored text.
 * A snapshot retains source coordinates and semantic ownership after its storage reader closes.
 *
 * Glossary
 * [Ref](../../ontology/glossary.md#term-ref) — owner-qualified source Block address.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — boundary counted from the source Block's start.
 * [Standoff Property](../../ontology/glossary.md#term-property) — identified semantic header shared by its segments.
 */
import type { BlockPropertyDescriptor, ResolvedBlockProperty } from './block-properties.ts';
import type { Ref } from './records.ts';
import type { SegmentHit } from './standoff.ts';
import type { BlockScalarGap } from './text-coordinates.ts';

/** Half-open scalar interval in the source Block at the captured revision. */
export interface SourceInterval {
  /** First included source scalar. */
  readonly start: BlockScalarGap;
  /** First excluded source scalar. */
  readonly end: BlockScalarGap;
}

/** Saved presentation inputs for a whole Block of any registered type. No coordinate system is implied. */
/* <site id="native-index.declare-retrieved-block" declares="assertion:VerifiedNativeSavedEdition"/> */
export interface RetrievedBlockDescriptor {
  /** Source Document and Block IDs at the indexed generation. */
  readonly ref: Ref;
  /** Source Block type used by the ordinary registered view dispatcher. */
  readonly type: string;
  /** Saved Document revision shared by the text and semantic records in the index. */
  readonly revision: number;
  /** Immutable provider settings. Text Blocks page their lexical text separately; structural
   * providers retain their full settings, including a field they may name text. */
  readonly settings: Readonly<Record<string, unknown>>;
  /** Feature state of the saved index edition. A disabled edition contributes no registered defaults. */
  readonly blockPropertiesEnabled: boolean;
  /** Direct, registered source descriptors authored on this Block. */
  readonly blockProperties: readonly BlockPropertyDescriptor[];
  /** Parent contributions available to the semantic cascade at the same saved revision.
   * Each winner identifies its source. Occurrence overrides can be supplied locally. */
  readonly inheritedBlockProperties: readonly ResolvedBlockProperty[];
}
/** A read-only text presentation, detached from any Document session, selection or Undo authority. */
export interface RetrievedBlock extends RetrievedBlockDescriptor {
  /** Source interval occupied by the retrieved string. */
  readonly interval: SourceInterval;
  /** Exact text in the requested interval. Supplementary scalars occupy two JS code units. */
  readonly text: string;
  /** Matching segments in authored Property then segment order. */
  readonly segments: readonly SegmentHit<string>[];
}
