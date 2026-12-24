/** Relocate one child in an owner's ordered composition. The graph resolves
 * the two active Blocks and the Document writer controls admission and replay.
 * Unlike a compound assembly, this operation can retain two sibling arrays in
 * history and send one indexed move event to each distinct parent.
 *
 * Glossary
 * [Placement](../../ontology/glossary.md#term-placement) — a child at a zero-based index in a parent's ordered role.
 * [Admission](../../ontology/glossary.md#term-admission) — validation against the owner's current memberships.
 * [Publication](../../ontology/glossary.md#term-publication) — delivery after reciprocal links and history agree.
 */
import type { Move, Role } from '../sdk.ts';
import type { RelationshipEdit } from './document-edit.ts';
import { requireOwnedRoles, type GraphNode } from './graph-node.ts';

/** Prepare a reversible movement for the writer, or return undefined for the
 * same slot. The requested index addresses the list after detachment. For example,
 * moving A to index 2 in [A,B,C] produces [B,C,A]. Validate net cardinalities
 * before touching either list. Work follows the two role sequences, declared
 * rules and destination ancestry. The callback charges failed deliveries only.
 * History replay runs in stack order so the saved lists and indices are current.
 *
 * Pseudocode
 * Find the child’s current parent and check both roles permit the move.
 * Validate the net counts after leaving and entering, and reject a move under the child’s own subtree.
 * Read the destination index after accounting for detachment. A drop into the same slot changes nothing.
 * Prepare both placements for the writer. On replay, move the same child back to its original slot.
 */
/* <site id="graph.prepare-ownership-move" contributes="assertion:QualifiedChangeGranularity"/> */
export function prepareOwnershipMove(
  child: GraphNode,
  destination: GraphNode,
  placement: Move,
  countListenerFailure: () => void,
): RelationshipEdit | undefined {
  const membership = child.links.membership;
  const source = membership?.parent;
  const oldRole = membership?.role;
  if (!source || !oldRole || !source.def.movableRoles?.includes(oldRole)) {
    throw Error('fixed structural boundary');
  }
  const destinationRole = placement.role;
  if (!destination.def.movableRoles?.includes(destinationRole)) {
    throw Error('fixed structural boundary');
  }
  const deltas = new Map<GraphNode, Map<Role, number>>();
  /** Stage signed changes per node and rule so moving within one role validates the net cardinality. */
  function accumulateRoleDelta(node: GraphNode, roleRule: Role, amount: number) {
    const counts = deltas.get(node) ?? new Map<Role, number>();
    counts.set(roleRule, (counts.get(roleRule) ?? 0) + amount);
    deltas.set(node, counts);
  }
  const leaving = requireOwnedRoles(source, oldRole, child);
  const entering = requireOwnedRoles(destination, destinationRole, child);
  accumulateRoleDelta(source, leaving.subject, -1);
  accumulateRoleDelta(child, leaving.object, -1);
  accumulateRoleDelta(destination, entering.subject, 1);
  accumulateRoleDelta(child, entering.object, 1);
  for (const [node, counts] of deltas) {
    for (const [roleRule, amount] of counts) {
      const count = (node.links.counts.get(roleRule) ?? 0) + amount;
      if (count < roleRule.min || count > roleRule.max) {
        throw Error('move violates role cardinality');
      }
    }
  }
  for (let node: GraphNode | undefined = destination; node; node = node.links.membership?.parent) {
    if (node === child) {
      throw Error('cyclic move');
    }
  }
  const from = source.links.outgoing.get(oldRole)!;
  const to = destination.links.outgoing.get(destinationRole) ?? [];
  const sourceIndex = from.indexOf(child.ref);
  // Read the requested index only after checking role compatibility and ancestry.
  const destinationIndex = placement.index;
  if (
    !Number.isSafeInteger(destinationIndex) ||
    destinationIndex < 0 ||
    destinationIndex > to.length - Number(from === to)
  ) {
    throw Error('invalid move index');
  }
  if (from === to && sourceIndex === destinationIndex) {
    return;
  }
  const original = Object.freeze({ parent: source.ref, role: oldRole, index: sourceIndex });
  const moved = Object.freeze({
    parent: destination.ref,
    role: destinationRole,
    index: destinationIndex,
  });
  let advancing = true;
  /** Splice the saved child reference between its two sequences in the chosen replay direction. Update parent pointers and the same cardinality counters. */
  function installMoveDirection(forward: boolean) {
    advancing = forward;
    const departure = forward ? from : to;
    const arrival = forward ? to : from;
    departure.splice(forward ? sourceIndex : destinationIndex, 1);
    arrival.splice(forward ? destinationIndex : sourceIndex, 0, child.ref);
    destination.links.outgoing.set(destinationRole, to);
    child.links.membership = forward ? { parent: destination, role: destinationRole } : membership;
    for (const [node, counts] of deltas) {
      for (const [roleRule, amount] of counts) {
        const installedCount = node.links.counts.get(roleRule) ?? 0;
        node.links.counts.set(roleRule, installedCount + (forward ? amount : -amount));
      }
    }
  }
  return {
    checkpointEffects: {
      blocks:[source.ref.id,destination.ref.id,child.ref.id], members:[],
      orders:[[source.ref.id,oldRole],[destination.ref.id,destinationRole]],
    },
    installMembershipChange: () => installMoveDirection(true),
    restorePreviousMembership: () => installMoveDirection(false),
    /** Stamp all reciprocal participants before the owner publishes to any observer. */
    establishRelationshipRevision(revision) {
      destination.relationshipRevision = revision;
      source.relationshipRevision = revision;
      child.relationshipRevision = revision;
    },
    /** Notify the releasing parent before the receiving parent, once for a shared parent. */
    notifyRelationshipListeners(revision) {
      const event = Object.freeze({
        revision,
        child: child.ref,
        from: advancing ? original : moved,
        to: advancing ? moved : original,
      });
      // Retire the old occurrence before mounting a new one for the same Block.
      for (const node of new Set(advancing ? [source, destination] : [destination, source])) {
        node.changes.notifyEligibleListeners(event, () => {}, countListenerFailure);
      }
    },
  };
}
