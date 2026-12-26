/** Authored Standoff identities, their current extents and the owner-versioned writer port.
 * Readers can carry detached semantic data into an independent Block presentation.
 * This port preserves native scalar coordinates. Ordinary character authoring uses
 * the revision-bound translation in character-standoff.ts before invoking this writer.
 *
 * Glossary
 * [Standoff Property](../../ontology/glossary.md#term-property) — one authored meaning with identified extents.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Unicode scalar boundary measured from the start of one Block.
 */
import type { Receipt } from './editing.ts';
import type { Ref } from './records.ts';
import type { BlockScalarGap } from './text-coordinates.ts';

export type JsonValue =
  | null
  | boolean
  | number
  | string
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue };
/** Ownership is relative to the issuing Document. A Block owner confines every target to that Block. */
export type PropertyOwner =
  | { /** Authored identity belongs to the enclosing Document. */ readonly kind: 'document' }
  | {
      /** All extents belong to the same authored Block. */ readonly kind: 'block';
      /** Local Block ID within the transaction's Document. */ readonly block: string;
    };
/** A range covers [start,end). A point remains at one gap, following its affinity on insertion. */
export type StandoffAnchor =
  | {
      /** Nonempty covered text. */ readonly kind: 'range';
      /** Inclusive source scalar gap. */ readonly start: BlockScalarGap;
      /** Exclusive source scalar gap. */ readonly end: BlockScalarGap;
    }
  | {
      /** Intentional zero-width annotation. */ readonly kind: 'point';
      /** Source scalar gap including gap zero and EOF. */ readonly at: BlockScalarGap;
      /** Side of text inserted exactly at the point. */ readonly affinity: 'before' | 'after';
    };
export interface StandoffSegment<Identity extends string | number = number> {
  /** Stable numeric handle in a live Document or an opaque persisted ID in a retrieved edition. */
  readonly id: Identity;
  /** Current target's local Block ID in this Document. */
  readonly block: string;
  /** Authored rank within this Property. Equal ranks retain their relative order in the
   * admitted segment array across mutation, replay, capture and reconstruction. */
  readonly order: number;
  /** Numeric snapshot valid at the revision read. */
  readonly anchor: StandoffAnchor;
}
export interface StandoffHeader<Identity extends string | number = number, Scope extends string | null = string> {
  /** Transaction authority's Document ID, or null for an independent Block's writer. */
  readonly document: Scope;
  /** Stable numeric handle in a live Document or an opaque persisted ID in a retrieved edition. */
  readonly id: Identity;
  /** Authored owner determining eligible target Blocks. */
  readonly owner: PropertyOwner;
  /** Registered semantic policy key. */
  readonly type: string;
  /** Detached, recursively immutable semantic payload. */
  readonly value: JsonValue;
  /** Detached authored metadata, shared by all segments. */
  readonly meta: Readonly<Record<string, JsonValue>>;
  /** Authored Property rank in its Document. Equal ranks preserve their relative order in
   * the admitted Property array. Session handles have no ordering meaning. */
  readonly order: number;
}
/* <site id="standoff.declare-owned-segments" declares="assertion:StandoffPluralityAndDomainSovereignty"/> */
export interface StandoffProperty<Scope extends string | null = string> extends StandoffHeader<number, Scope> {
  /** All active segments in authored order at the same revision. */
  readonly segments: readonly StandoffSegment[];
}
export type SegmentPlacement = Pick<StandoffSegment, 'block' | 'anchor'>;
/** One directed source extent in its admitted resident owner. */
export interface ReplacementSource {
  /** Owner-qualified Text Block. Both endpoints are relative to this Block's start. */
  readonly target: Ref;
  /** Resident load identity. */
  readonly epoch: string;
  /** Owner revision at capture, including any unrelated edit in this Document. */
  readonly revision: number;
  /** Directed start of the selection in native scalar gaps. */
  readonly anchor: BlockScalarGap;
  /** Directed moving end in native scalar gaps. */
  readonly head: BlockScalarGap;
  /** Optional invoking occurrence lifetime. Its expiry refuses the request before install. */
  readonly lifetime?: AbortSignal;
}
/** One Block-owned typed Property. Its only range covers the entire inserted wording. */
export type ReplacementProperty = Pick<StandoffHeader, 'type' | 'value'> & {
  /** Optional authored metadata, admitted under the ordinary semantic policy. */
  readonly meta?: StandoffHeader['meta'];
};
/** Shared meaning for independent, single-segment Properties in one owner edit. */
export type RangePropertyBatch = ReplacementProperty & {
  /** Active local Blocks and nonempty half-open scalar intervals in receipt order. */
  readonly ranges: readonly { readonly block: string; readonly start: number; readonly end: number }[];
};
/** One owner edit. Creation shares a single extent. Existing Properties
 * may only replace their metadata or retire with their own Segments. */
export type PropertySet = {
  /** Exact live Document, independent of its opened path. */
  readonly owner: string;
  /** Load identity checked by the issuing lease. */
  readonly epoch: string;
} & ({
  /** Independent new identities over one range. */
  readonly kind: 'createAtRange';
  /** Nonempty half-open scalar gaps from the local Block start. */
  readonly range: RangePropertyBatch['ranges'][number];
  /** Individually admitted types, values and optional metadata. */
  readonly marks: readonly ReplacementProperty[];
} | {
  /** One decision per distinct current Property handle. */
  readonly kind: 'reviseProperties';
  /** Full replacement metadata or explicit retirement, with no retargeting. */
  readonly changes: readonly (PropertyTarget & (
    { /** Preserve value and all placements. */ kind: 'metadata';
      /** Entire replacement object. */ meta: StandoffHeader['meta'] } |
    { /** Retire this Property and all of its Segments. */ kind: 'remove' }
  ))[];
});

export type PropertySetReceipt = Receipt & {
  /** Distinct handles corresponding to the requested members, in input order. */
  readonly properties: readonly number[];
};

/** New IDs and authored order are assigned by the writer. Restoration has its own admission record. */
export type SemanticCommand =
  | (Pick<StandoffHeader, 'owner' | 'type' | 'value'> & {
      /** Allocate a header and ordered segment identities in one transaction. */
      kind: 'createProperty';
      /** Optional authored metadata. Defaults to an empty object. */
      meta?: StandoffHeader['meta'];
      /** Nonempty list of initial placements in authored order. */
      segments: readonly SegmentPlacement[];
    })
  | (PropertyTarget & {
      /** Replace the supplied header fields for every segment. */ kind: 'updateProperty';
      /** New JSON value. Omission preserves the current value. */ value?: JsonValue;
      /** New metadata object. Omission preserves the current metadata. */ meta?: StandoffHeader['meta'];
    })
  | (PropertyTarget & {
      /** Retire this identity and all of its extents. */ kind: 'removeProperty';
    })
  | (PropertyTarget &
      SegmentPlacement & { /** Append an identified extent to this header. */ kind: 'addSegment' })
  | (SegmentTarget & {
      /** Retire one extent subject to its final-segment policy. */ kind: 'removeSegment';
    })
  | (SegmentTarget &
      SegmentPlacement & {
        /** Rebind the extent, possibly to another eligible Block. */ kind: 'setAnchor';
      });
/** Owner command reached through the explicitly captured replacement SDK path. */
export interface ReplacementAnnotationCommand {
  /** Commit the splice and its new range Property together. */
  readonly kind: 'replaceAndAnnotate';
  /** Local Text Block ID in this Document writer. */
  readonly block: string;
  /** Directed source endpoints in pre-edit Block scalar gaps. */
  readonly anchor: BlockScalarGap;
  readonly head: BlockScalarGap;
  /** Nonempty well-formed plain text. Equal wording is a Property-only operation. */
  readonly replacement: string;
  /** Typed Property to install over the resulting range. */
  readonly spec: ReplacementProperty;
}
interface PropertyTarget {
  /** Live Property handle in this Document's session. */
  property: number;
}
interface SegmentTarget extends PropertyTarget {
  /** Live segment handle; the writer verifies its membership in the supplied Property. */
  segment: number;
}
/** A Block query returns each matching segment and its current header. */
export interface SegmentHit<Identity extends string | number = number, Scope extends string | null = string> {
  /** Shared, immutable header at the revision read. */
  readonly header: StandoffHeader<Identity, Scope>;
  /** Detached placement in its original Block coordinates. */
  readonly segment: StandoffSegment<Identity>;
}
export type SegmentQuery =
  | { /** All segments presently targeting one Block. */ kind: 'block' }
  | {
      /** At tests range coverage or coincident points. Boundary tests either endpoint. */ kind:
        | 'at'
        | 'boundary';
      /** Exact scalar gap, including EOF. */ at: BlockScalarGap;
    }
  | {
      /** Intersect tests overlap; contained requires the entire extent inside the query. */ kind:
        | 'intersect'
        | 'contained';
      /** Inclusive lower scalar gap. */ start: BlockScalarGap;
      /** Exclusive upper scalar gap for point membership. A range ending here can be contained. */ end: BlockScalarGap;
    };
/** One resumable read of an existing registered type index. Visits include
 * inactive headers; a sparse step can return no rows while done is false. */
export interface StandoffHeaderStep<Scope extends string | null = string> {
  readonly rows: readonly StandoffHeader<number, Scope>[];
  /** Number of indexed handles actually visited in this step. */
  readonly visited: number;
  /** The exact scoped traversal is exhausted. */
  readonly done: boolean;
}
/** Owner-revision and reader-lifetime bound traversal. Close releases its iterator. */
export interface StandoffHeaderTraversal<Scope extends string | null = string> {
  /** Default 128 indexed visits, at most 1024 per call. No total discovery limit. */
  next(visitBudget?: number): StandoffHeaderStep<Scope>;
  close(): void;
}
/** Inspect cardinality before allocating any segment snapshot. Only the single
 * case reads one active Segment, in its current Block-local scalar coordinates. */
export type StandoffExtentInspection =
  | { readonly kind: 'absent' | 'empty' }
  | { readonly kind: 'multiple'; readonly count: number }
  | { readonly kind: 'single'; readonly segment: StandoffSegment };

export interface StandoffAuthority<Scope extends string | null = string> {
  /** Active immutable headers in authored order for this registered key. Reads no segment extents. */
  headers(type: string): readonly StandoffHeader<number, Scope>[];
  /** Traverse the active type index without sorting or allocating the full collection. */
  openHeaderTraversal(type: string, expectedRevision: number): StandoffHeaderTraversal<Scope>;
  /** Read actual cardinality and at most one extent at the declared owner revision. */
  inspectPropertyExtents(id: number, expectedRevision: number): StandoffExtentInspection;
  /** Resolve one live segment and its header without enumerating sibling extents. */
  segment(id: number): SegmentHit<number, Scope> | undefined;
  /** Read one header and all its active extents in authored order. */
  property(id: number): StandoffProperty<Scope> | undefined;
  /** Explicit inventory, restricted to the type index when a key is supplied. */
  properties(type?: string): readonly StandoffProperty<Scope>[];
  /** Read local matches with their headers, in Property and Segment authored order. */
  query(block: string, query: SegmentQuery): readonly SegmentHit<number, Scope>[];
  /** Stage one exact creation or revision set and admit every Block before publication. */
  applyPropertySet(set: PropertySet, revision: number,
    admitTargets?: (blocks: readonly string[]) => void): PropertySetReceipt;
  /** Install all placements once after participant admission. Refusal publishes nothing. */
  createRangeProperties(batch: RangePropertyBatch, revision: number,
    admitTargets?: (blocks: readonly string[]) => void): Receipt & {
    /** Independent handles corresponding to the input placements, without prescribing wire order. */
    readonly properties: readonly number[];
  };
  /** Commit once against the expected owner revision. An actor adapter may check the complete
   * participant list under the writer guard as its final admission step. Throwing refuses
   * the entire change. The receipt identifies the affected Property. */
  dispatch(
    command: SemanticCommand | ReplacementAnnotationCommand,
    revision: number,
    admitTargets?: (blocks: readonly string[]) => void,
  ): Receipt & {
    /** Authored Property handle of the accepted request, including an unchanged request. */
    readonly property: number;
  };
}
