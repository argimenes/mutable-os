/** Identify authored Blocks, admit their initial records and describe structural changes to those Blocks.
 *
 * Glossary
 * [Ref](../../ontology/glossary.md#term-ref) — Identifies one Block by its owner and local ID.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Boundary between Unicode scalars from the beginning of one Block.
 * [Standoff](../../ontology/glossary.md#term-standoff) — A Property segment stores its endpoints separately from the text.
 */
import type { BlockScalarGap } from './text-coordinates.ts';

/** Name one authored Block within its owner. The same pair can be stored and resolved on a later opening. Availability depends on current graph membership. */
/* <site id="identity.declare-block-address" declares="concept:OwnerQualifiedIdentity"/> */
export interface BlockReference {
  /** Persistent identity of the Document or Workspace containing the Block. */
  readonly owner: string;
  /** Block identifier local to that owner. Other owners may reuse the same string. */
  readonly id: string;
}
/** Address of an independently admitted Block before it acquires a domain owner. */
export interface IndependentBlockReference {
  /** Explicit absence of a domain owner. A writer lifetime does not supply an OwnerGUID. */
  readonly owner: null;
  /** This individual's identity, retained when a Document adopts it. */
  readonly id: string;
}
/** An owned address or the pre-adoption address of the same individual. */
export interface BlockAddress<Owner extends string | null = string | null> {
  /** Logical owner, or null before independent existence takes on ownership. */
  readonly owner: Owner;
  /** Block identity in this ownership scope. */
  readonly id: string;
}
/** Locate an ownership relationship by its parent and role. An ordered placement also needs the child’s index within that role. */
export interface Position {
  /** Owner-qualified reference to the parent that currently owns the child. */
  readonly parent: BlockReference;
  /** Name of the parent’s relationship under which the child appears. */
  readonly role: string;
}
/** Supply the initial record for one identifiable unit of authored content or composition. Admission resolves its declared type and builds a live node. The Document writer binds a text port to its Block-local buffer. */
export interface BlockAdmissionRecord extends BlockReference {
  /** Directly authored whole-Block descriptors. Array order is preserved during admission. */
  readonly properties?: readonly import('./block-properties.ts').BlockPropertyDescriptor[];
  /** Registry key providing the Block’s capabilities and relationship roles. */
  readonly type: string;
  /** Last independently known revision affecting this Block’s text or Properties, bounded by the restored owner revision. Omit when unknown. */
  readonly contentRevision?: number;
  /** Last independently known revision affecting this Block’s relationships, bounded by the restored owner revision. Omit when unknown. */
  readonly relationshipRevision?: number;
  /** Initial content of a text-bearing Block. Omit for a structural Block. */
  readonly text?: string;
  /** Initial numeric Property images for the supplied text, in Block-local scalar gaps. */
  readonly marks?: readonly PropertySegmentSnapshot[];
  /** Provider configuration cloned and deeply frozen on admission. A text-bearing Block supplies editable content only in the sibling text field. Its settings must omit the reserved key 'text'. */
  readonly settings?: Readonly<Record<string, unknown>>;
}
/** Connect two named Blocks in the graph admission input. The declarations at both ends determine whether the relationship conveys ownership or a reference. */
export interface RelationshipAdmissionRecord {
  /** Relationship subject, identified within its semantic owner. */
  readonly from: BlockReference;
  /** Owner-qualified object at the opposite end of this relationship. */
  readonly to: BlockReference;
  /** Name declared at both participating endpoints for this relationship. */
  readonly role: string;
}
/** Cold-admission input. Ordered edges describe membership and references; the runtime
 * validates them against both endpoint definitions. */
export interface GraphAdmissionRecord {
  /** Authored headers and their identified segments, admitted after Block identities resolve. */
  standoff?: readonly import('./standoff.ts').StandoffProperty[];
  /** Initial Block records for all owners being admitted together. */
  blocks: readonly BlockAdmissionRecord[];
  /** Initial relationships. Array order establishes the order of targets within each subject role. */
  edges: readonly RelationshipAdmissionRecord[];
}
/** Immutable numeric image of a half-open, block-local scalar range. Resolve
 * the ID again after editing when current positions are required. */
export interface PropertySegmentSnapshot {
  /** Local Mark handle for Editor.mark and Delta detail. For historical single-extent Properties it equals the header ID. Resolve the semantic header from a Standoff query for discontinuous Properties. */
  readonly id: number;
  /** Numeric identity of the particular segment represented by this range. */
  readonly segment: number;
  /** Installed annotation type that controls endpoint affinity. */
  readonly type: string;
  /** Inclusive start gap in Unicode scalars from the beginning of the containing Block. */
  readonly start: BlockScalarGap;
  /** Exclusive end gap in the same Block-local scalar coordinate space. */
  readonly end: BlockScalarGap;
  /** Present only for an intentional point. Both gaps then locate one boundary,
   * and insertion there leaves it before or after the inserted scalars. */
  readonly pointAffinity?: 'before' | 'after';
}
/** A move supplies old and new indexed roles. A compound assembly instead releases and
 * mounts affected role lists in two phases to preserve occurrence identity. */
export type RelationshipChange =
  | {
      /** An ordinary move omits this field. A compound assembly sends release before mount so occurrences detach before new parents claim them. */
      readonly phase?: undefined;
      /** Owner revision in which the relationship update was installed. */
      readonly revision: number;
      /** Moved Block, retaining the same owner-qualified identity at both positions. */
      readonly child: BlockReference;
      /** Pre-move parent, role and zero-based index of the child. */
      readonly from: Position & {
        /** Zero-based index in the source role before removal. */
        readonly index: number;
      };
      /** Post-move parent, role and zero-based sibling index. */
      readonly to: Position & {
        /** Zero-based index in the destination role after the move. */
        readonly index: number;
      };
    }
  | {
      /** Owner revision in which the relationship update was installed. */
      readonly revision: number;
      /** An ordinary move omits this field. A compound assembly sends release before mount so occurrences detach before new parents claim them. */
      readonly phase: 'release' | 'mount';
      /** Names of the affected roles at this notification’s parent. Each occurrence can update only its subscribed roles. */
      readonly roles: readonly string[];
    };
/** Propose one indexed change of ownership within a Document. The runtime validates both roles and the destination ancestry before publication. */
export interface Move {
  /** ID of the existing Block to move within the named owner. */
  child: string;
  /** ID of the new parent Block in the same owner. */
  parent: string;
  /** Destination ownership role that must admit this child’s capabilities. */
  role: string;
  /** Zero-based destination position in the sibling sequence after detaching the child. */
  index: number;
}
/** A structural command candidate for one owner: allocate Blocks, apply ordered child
 * placements, retire Blocks and optionally truncate text from a scalar gap. */
export interface Assembly {
  /** New Block records staged in this owner before resolving placements. */
  create?: readonly Omit<
    BlockAdmissionRecord,
    'owner' | 'marks' | 'contentRevision' | 'relationshipRevision'
  >[];
  /** Optional authored seed for this assembly's new Text Blocks. Presence also
   * permits direct Block descriptors on new members. The receiving writer
   * allocates fresh Standoff identities and installs the seed with the topology. */
  standoff?: readonly AssemblyPropertySeed[];
  /** Ordered ownership changes to apply as one reversible structural operation. */
  place: readonly Move[];
  /** IDs of Blocks to deactivate as part of this assembly. */
  retire?: readonly string[];
  /** Optional removal of the suffix of one text Block, committed in the same owner revision as the structural edits. */
  truncate?: {
    /** Owner-local ID of the text Block whose suffix is removed. */
    block: string;
    /** Scalar gap at which the removed suffix begins, measured in the original Block. */
    at: BlockScalarGap;
    /** Optional newly created Text Block containing the exact suffix. Naming
     * it permits same-Document segment transfer in this structural edit. */
    toNewBlock?: string;
  };
}

/** New authored Standoff, with placements in the copied Blocks' scalar gaps.
 * Identity and Document ownership are assigned by the receiving writer. The
 * seed list supplies header order, and each segment carries its local rank. */
export type AssemblyPropertySeed = Pick<import('./standoff.ts').StandoffHeader,
  'owner' | 'type' | 'value' | 'meta'> & {
  /** Complete nonempty set of extents, each targeting a newly allocated Text Block. */
  readonly segments: readonly Omit<import('./standoff.ts').StandoffSegment, 'id'>[];
};

/** Compatibility spelling for BlockReference. */
export type Ref = BlockReference;

/** Compatibility spelling for BlockAdmissionRecord. */
export type Block = BlockAdmissionRecord;

/** Compatibility spelling for GraphAdmissionRecord. */
export type Graph = GraphAdmissionRecord;

/** Compatibility spelling for RelationshipAdmissionRecord. */
export type Edge = RelationshipAdmissionRecord;

/** Compatibility spelling for PropertySegmentSnapshot. */
export type Mark = PropertySegmentSnapshot;

/** Request a mutation of one Block's direct descriptors or one placement's overrides.
 * A set preserves the installed identity of the member it replaces in the same group. */
export type BlockPropertyCommand =
  | {
      /** Author or replace the registered group member. */
      readonly kind: 'set';
      /** Versioned registered type key. */
      readonly type: string;
      /** JSON detached and validated by the receiving authority. */
      readonly value: import('./standoff.ts').JsonValue;
    }
  | {
      /** Remove one installed descriptor by its durable ID within this scope. */
      readonly kind: 'remove';
      /** Existing local descriptor identity. */
      readonly id: string;
    };
