/** A Block is an identifiable part of an authored composition. The graph node
 * holds its live relationships and lends callers a bound editor for text. The
 * Document writer owns the Block state and its TextBuffer owns the strings. History keeps
 * this node so a removed placement can be restored to exactly the same objects.
 *
 * An owned edge appears in its parent's ordered targets and in its child's
 * parent/role pair. Both nodes count the incidence under their own registered
 * rule. This supports ordered display, upward navigation and cardinality checks
 * without searching unrelated nodes. These views agree before observer delivery.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — an authored unit that can participate in compositions.
 * [Relationship role](../../ontology/glossary.md#term-role) — a type's constraint on one endpoint of a named relationship.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — a mounted appearance of a Block, potentially one of several.
 */
import type { Block, BlockType, Editor, Ref, RelationshipChange, Role } from '../sdk.ts';
import type { Channel } from './subscriptions.ts';

/** Stable live identity and relationship indices. Initial text and marks transfer to an editor on binding. The graph retains incoming ownership, ordered outgoing targets, and counts for both role ends. */
export interface GraphNode {
  /** Frozen lookup identity combining owner and local Block ID. Graph membership can change while
   * this reference survives. */
  ref: Ref;
  /** Installed Block type definition that governs capabilities, data validation and compatible role
   * ends. */
  def: BlockType;
  /** Initial text payload accepted for a text-capable Block. Removed from the node after transfer
   * into its bound editor. */
  text?: string;
  /** Restored standoff records awaiting initial editor binding. Discarded from the node once
   * installed. */
  marks?: Block['marks'];
  /** Stable editor bound to this text-capable node. Absent for other capabilities and before first
   * binding. */
  editor?: Editor;
  /** The unique owning parent for an attached non-root node. Absence represents an ownership root
   * or a detached candidate. */
  parent?: GraphNode;
  /** Name of the parent's ordered role containing this node. Set and cleared with parent. */
  parentRole?: string;
  /** Deep-frozen JSON configuration copied at admission, shared by readers without granting
   * mutation authority. */
  settings: Readonly<Record<string, unknown>>;
  /** Last revision explicitly stamped by a structural operation on this node. Undefined until a
   * structural edit stamps it. */
  relationshipRevision?: number;
  /** Last revision observed by the subscription installed when a new structural text node is
   * activated. Undefined while no such delivery has been observed. */
  editorRevision?: number;
  /** Node-owned channel for structural observers. A release or mount can affect several child roles
   * at the same revision. */
  changes: Channel<RelationshipChange>;
  /** Ordered target references by role name. Order is local to a subject and role and changes on
   * structural installation. */
  outgoing: Map<string, Ref[]>;
  /** Incidence totals for the node's admitted role declarations, including incoming incidences
   * whose targets do not appear in outgoing. */
  counts: Map<Role, number>;
}

/** Find the declared role for this end, name and peer capability. Admission rejects an unmatched edge. */
export function requireCompatibleRole(node: GraphNode, end: Role['end'], name: string, peer: GraphNode) {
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
