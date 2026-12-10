/**
 * Public contracts for application providers and desktop hosts. Storage keys name files,
 * Ref values name semantic Blocks, epochs distinguish resident instances and Window client
 * IDs distinguish presentations. Command providers receive a read context and produce
 * candidate primitives; the resource lease controls admission and ownership.
 *
 * Glossary
 * [Resource](../../ontology/glossary.md#term-resource) — actor’s lease on a resident Document.
 * [Epoch](../../ontology/glossary.md#term-epoch) — identity of one load.
 * [Revision](../../ontology/glossary.md#term-revision) — owner-wide version.
 * [Grant](../../ontology/glossary.md#term-grant) — permitted command action family.
 * [Binding](../../ontology/glossary.md#term-binding) — filename and token for compare-and-replace storage.
 * [Placement](../../ontology/glossary.md#term-placement) — Window, Application or Document occurrence in the shell.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Block-local position between Unicode scalars.
 */
import type { BlockPropertyDescriptor, Ref, StandoffProperty } from '../sdk.ts';
import type { Bounds } from './resource-contracts.mts';

/** Identified direct or placement Property in the existing Mutable file profile.
 * Unknown provider keys and additional fields remain opaque to this application. */
export interface WireBlockProperty extends BlockPropertyDescriptor {
  /** Extension metadata retained when the descriptor value or group member changes. */
  readonly meta: Record<string, unknown>;
}
export interface WireBlock {
  /** Persistent Block identifier local to this wire owner. */
  id: string;
  /** Registered provider type that interprets the data payload. */
  type: string;
  /** Most recent stored revision of this Block record. */
  rev: number;
  /** Provider-owned JSON payload, including the canonical text field for a text-bearing Block. */
  data: Record<string, unknown>;
  /** Attached extension-authored Block properties preserved through file round trips. */
  properties: WireBlockProperty[];
}
/** Stored relationship identity and authored role spelling. order ranks siblings under the
 * same subject and role. */
export interface WireRelation {
  /** Persistent relation identity used by presentation routes. */
  id: string;
  /** Owned edges establish parentage; reference edges link without adopting the target. */
  kind: 'owned' | 'reference';
  /** Versioned wire role spelling used for validation and reconstruction. */
  role: string;
  /** Source Block ID in the owner storing this edge. */
  subject: string;
  /** Owner-qualified target, allowing cross-owner references where the profile supports them. */
  object: Ref;
  /** Nonnegative sibling ordering value scoped to the subject and role. */
  order: number;
}

/** The persisted Block revision is a floor covering both authored text and membership.
 * A file has one semantic owner; all local IDs and scalar bounds are relative to it. */
interface WireOwner {
  /** Versioned Mutable file discriminator. */
  format: 'mutable.chrysalis';
  /** Persistent owner identity. */
  owner: string;
  /** Local ID of the root Block. */
  root: string;
  /** Document or Workspace revision at save. */
  rev: number;
  /** Authored Block records in original wire order. */
  blocks: WireBlock[];
  /** Ordered ownership and reference edges. */
  relations: WireRelation[];
}
export interface WireSegment {
  /** Preserved wire identity of this segment. */
  id: string;
  /** Owner-local text Block ID. */
  block: string;
  /** Schema 2 rank, defaulting to array index. Segments with equal ranks keep array order. */
  order?: number;
  /** Block-local scalar gaps, measured in the current target at the captured revision. */
  anchor:
    | {
        /** Serialized nonempty extent with two Block-local scalar gaps. */
        kind: 'range';
        /** Inclusive start gap counted in Unicode scalars from the named Block’s start. */
        start: number;
        /** Exclusive end gap in the same Block-local scalar coordinates. */
        end: number;
      }
    | {
        /** Serialized position carrying one insertion affinity. */
        kind: 'point';
        /** Scalar gap at which this durable point is anchored. */
        at: number;
        /** Which side of coincident insertion the point follows. */
        affinity: 'before' | 'after';
      };
}
export interface WireProperty {
  /** Authored identity independent of the runtime numeric handle. */
  id: string;
  /** Registered Standoff type. */
  type: string;
  /** Extension-owned payload preserved without interpretation. */
  value: StandoffProperty['value'];
  /** Additional authored metadata kept on save. */
  meta: StandoffProperty['meta'];
  /** Schema 2 rank, defaulting to array index. Headers with equal ranks keep array order. */
  order?: number;
  /** Explicit semantic owner under schema 2. Under schema 1 any like-named extension field is opaque. */
  owner?: StandoffProperty['owner'];
  /** Authored segments in order. Schema 1 admission preserves the historical single-range contract. */
  segments: WireSegment[];
}
export interface DocumentFile extends WireOwner {
  /** Schema 2 distinguishes ownership independently of the Document transaction boundary. */
  schema: 1 | 2;
  /** Selects Document reconstruction. */
  kind: 'document';
  /** Authored Standoff inventory in appearance order. */
  standoff: WireProperty[];
}
export interface WirePlacement {
  /** ID of this persisted occurrence. */
  client: string;
  /** Parent placement ID, null for a top-level Window. */
  parent: string | null;
  /** Relationship ID followed by this placement. */
  via: string;
  /** Qualified Block being presented. */
  target: Ref;
  /** Opaque per-occurrence display choices. */
  overrides: WireBlockProperty[];
  /** Desktop CSS-pixel rectangle and stack order on Window placements. */
  bounds?: Bounds;
}
export interface WorkspaceFile extends WireOwner {
  /** Generation 1 stores legacy Window chains. Generation 2 additionally permits independent Application resource edges. */
  schema: 1 | 2;
  /** Selects shell reconstruction. */
  kind: 'workspace';
  /** External owner to relative storage binding hints. */
  locations: {
    /** Resource owner named by the workspace binding hint. */
    owner: string;
    /** Relative application filename used when resolving this owner. */
    path: string;
  }[];
  /** Presentation tree independent of semantic ownership. */
  placements: WirePlacement[];
}
