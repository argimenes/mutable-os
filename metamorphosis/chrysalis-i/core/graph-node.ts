/** A Block is an identifiable part of an authored composition. The graph node
 * holds its live relationships and lends callers a bound editor for text. The
 * Document writer owns the Block state and its TextBuffer owns the strings. History keeps
 * this node so a removed placement can be restored to exactly the same objects.
 *
 * An owned edge appears in its parent's ordered targets and in its child's
 * parent membership. Both nodes count the incidence under their own registered
 * rule. This supports ordered display, upward navigation and cardinality checks
 * without searching unrelated nodes. These views agree before observer delivery.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — an authored unit that can participate in compositions.
 * [Relationship role](../../ontology/glossary.md#term-role) — a type's constraint on one endpoint of a named relationship.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — a mounted appearance of a Block, potentially one of several.
 */
import { proveMemberEnds } from './local-references.ts';
import type {
  BlockAddress,
  BlockAdmissionRecord,
  BlockType,
  BlockPropertyDescriptor,
  Editor,
  Ref,
  RelationshipChange,
  Role,
} from '../sdk.ts';
import type { Channel } from './subscriptions.ts';

/** Ordered outgoing sequences are canonical. An owned child keeps one reciprocal
 * membership and both ends cache counts to check cardinality without scanning peers.
 * A compound plan replaces this whole image; a simple move updates only its affected
 * fields. No external observer runs between reciprocal writes. */
export interface GraphLinks<Address extends BlockAddress = Ref> {
  /** Absent at a root or detached candidate. An attached child always has both values. */
  membership?: {
    /** The node whose outgoing role sequence contains this child. */
    readonly parent: GraphNode<Address>;
    /** Name of that sequence on the parent and of the corresponding incoming role. */
    readonly role: string;
  };
  /** Target order per role, including reference relationships, in subject-local coordinates. */
  outgoing: Map<string, Address[]>;
  /** Cached endpoint counts per registered rule, including incoming references. */
  counts: Map<Role, number>;
}

/** A structural Block carries no text payload. A text candidate transfers its seed
 * to a bound editor exactly once, discarding the source string and mark descriptors. */
export type NodeContent<Address extends BlockAddress = Ref> =
  | {
      /** An authored structural Block with no text capability to bind. */
      readonly kind: 'structural';
    }
  | {
      /** Admission owns the seed until the writer binds the port. */
      readonly kind: 'seed';
      /** Well-formed initial text awaiting transfer to the writer's TextBuffer. */
      readonly text: string;
      /** Optional initial scalar-gap ranges, validated during cold admission. */
      readonly marks?: BlockAdmissionRecord['marks'];
      /** An explicitly supplied component revision from a compatible checkpoint. */
      readonly revision?: number;
    }
  | {
      /** The writer has taken ownership of the seed. */
      readonly kind: 'editor';
      /** Stable text port, including during temporary inactivity while history retains the node. */
      readonly editor: Editor<Address>;
    };

/** Stable Block identity shared by active lookup and reversible history. */
export interface GraphNode<Address extends BlockAddress = Ref> {
  /** Current frozen address. Only one-way adoption replaces it, on the same individual. */
  ref: Address;
  /** Registered capabilities, roles and admission policy. */
  readonly def: BlockType;
  /** Validated presentation and provider settings, cloned and frozen at admission. */
  readonly settings: Readonly<Record<string, unknown>>;
  /** Directly authored descriptors, replaced atomically. Every empty Block shares an immutable array. */
  properties: readonly BlockPropertyDescriptor[];
  /** Most recent owner revision installing descriptors in this residency, including replay. */
  propertyRevision?: number;
  /** Allocated on first observation and closed on final retirement or disposal. Ordinary text edits skip it. */
  propertyChanges?: Channel<number>;
  /** Structural or text-specific state. Restored text inputs cease to be retained on binding. */
  content: NodeContent<Address>;
  /** Reversible ownership image shared by move, assembly, admission and lookup. */
  links: GraphLinks<Address>;
  /** Owner revision of the most recent relationship change affecting this node,
   * or the explicitly restored relationship revision. Unknown until one is available. */
  relationshipRevision?: number;
  /** Number of retained creation/retirement entries that can cross this node's membership boundary.
   * Replaying an entry leaves the count unchanged. Zero permits permanent closure only while inactive. */
  membershipHolds: number;
  /** Node-owned channel. Replaying membership can deliver separate release and mount phases. */
  readonly changes: Channel<RelationshipChange>;
}

/** Find the declared role for this end, name and peer capability. Admission rejects an unmatched edge. */
export function requireCompatibleRole(
  node: Pick<GraphNode, 'def'>,
  end: Role['end'],
  name: string,
  peer: Pick<GraphNode, 'def'>,
) {
  const rule = node.def.roles.find(
    (roleRule) =>
      roleRule.end === end &&
      roleRule.name === name &&
      peer.def.capabilities.includes(roleRule.peer),
  );
  if (!rule) {
    throw Error('unmatched role: ' + name);
  }
  return rule;
}

/** Resolve both ends before staging a placement. Movement cannot turn a
 * reference into ownership even when the two endpoint capabilities match.
 *
 * Pseudocode
 * Find the parent’s outgoing rule for this child and the child’s incoming rule for this parent.
 * Both rules must describe ownership. Return the pair so the caller can validate and update counts.
 * Example: an allowed cross-reference to a paragraph is insufficient to place it as a child.
 */
export function requireOwnedRoles(parent: Pick<GraphNode, 'def'>, role: string, child: Pick<GraphNode, 'def'>) {
  const subject = requireCompatibleRole(parent, 'subject', role, child);
  const object = requireCompatibleRole(child, 'object', role, parent);
  if (subject.kind !== 'owned' || object.kind !== 'owned') {
    throw Error('placement requires owned membership');
  }
  proveMemberEnds(parent,subject,child);
  return { subject, object };
}
