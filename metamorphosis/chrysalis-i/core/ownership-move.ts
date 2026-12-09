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
import type { RelationshipEdit } from './document.ts';
import { requireCompatibleRole, type GraphNode } from './graph-node.ts';

/** Prepare a reversible movement for the writer, or return undefined for the
 * same slot. The requested index addresses the list after detachment. For example,
 * moving A to index 2 in [A,B,C] produces [B,C,A]. Validate net cardinalities
 * before touching either list. Work follows the two role sequences, declared
 * rules and destination ancestry. The callback charges failed deliveries only.
 * History replay runs in stack order so the saved lists and indices are current. */
export function prepareOwnershipMove(
  child: GraphNode,
  destination: GraphNode,
  placement: Move,
  countListenerFailure: () => void,
): RelationshipEdit | undefined {
  const source = child.parent;
  const oldRole = child.parentRole;
  if (
    !source ||
    !oldRole ||
    !source.def.movableRoles?.includes(oldRole) ||
    !destination.def.movableRoles?.includes(placement.role)
  ) {
    throw Error('fixed structural boundary');
  }
  /** Look up a role on this peer pair and require ownership for a mutable placement. */
  const requireOwnedRole = (node: GraphNode, end: Role['end'], name: string, peer: GraphNode) => {
    const match = requireCompatibleRole(node, end, name, peer);
    if (match.kind !== 'owned') {
      throw Error('move requires owned membership');
    }
    return match;
  };
  const deltas = new Map<GraphNode, Map<Role, number>>();
  /** Stage signed changes per node and rule so moving within one role validates the net cardinality. */
  function accumulateRoleDelta(node: GraphNode, roleRule: Role, amount: number) {
    const counts = deltas.get(node) ?? new Map<Role, number>();
    counts.set(roleRule, (counts.get(roleRule) ?? 0) + amount);
    deltas.set(node, counts);
  }
  accumulateRoleDelta(source, requireOwnedRole(source, 'subject', oldRole, child), -1);
  accumulateRoleDelta(child, requireOwnedRole(child, 'object', oldRole, source), -1);
  accumulateRoleDelta(
    destination,
    requireOwnedRole(destination, 'subject', placement.role, child),
    1,
  );
  accumulateRoleDelta(child, requireOwnedRole(child, 'object', placement.role, destination), 1);
  for (const [node, counts] of deltas) {
    for (const [roleRule, amount] of counts) {
      const count = (node.counts.get(roleRule) ?? 0) + amount;
      if (count < roleRule.min || count > roleRule.max) {
        throw Error('move violates role cardinality');
      }
    }
  }
  for (let node: GraphNode | undefined = destination; node; node = node.parent) {
    if (node === child) {
      throw Error('cyclic move');
    }
  }
  const from = source.outgoing.get(oldRole)!;
  const to = destination.outgoing.get(placement.role) ?? [];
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
  const destinationRole = placement.role;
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
    destination.outgoing.set(destinationRole, to);
    child.parent = forward ? destination : source;
    child.parentRole = forward ? destinationRole : oldRole;
    for (const [node, counts] of deltas) {
      for (const [roleRule, amount] of counts) {
        const installedCount = node.counts.get(roleRule) ?? 0;
        node.counts.set(roleRule, installedCount + (forward ? amount : -amount));
      }
    }
  }
  return {
    installMembershipChange: () => installMoveDirection(true),
    restorePreviousMembership: () => installMoveDirection(false),
    /** Stamp affected nodes with the owner revision and notify the releasing parent before the receiving parent, once for a shared parent. */
    notifyRelationshipListeners(revision) {
      destination.relationshipRevision = revision;
      source.relationshipRevision = revision;
      child.relationshipRevision = revision;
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
