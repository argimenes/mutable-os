/** Stage a multi-Block ownership change for the graph. Work on affected nodes and
 * their ancestor chains. The writer installs the returned replayable edit only
 * after admission. Existing node and editor identities survive undo and redo.
 *
 * Glossary
 * [Relationship role](../../ontology/glossary.md#term-role) — The declaration governing one end of a named edge.
 * [Placement](../../ontology/glossary.md#term-placement) — In the Chrysalis structural writer, a child membership at an index in a parent’s ordered role.
 * [Structural assembly](../../ontology/glossary.md#term-assembly) — A plan that may create, place or retire Blocks together.
 * [Document owner](../../ontology/glossary.md#term-owner) — The scope used to resolve local Block IDs and share a writer, revision and history among that Document’s text editors.
 * [Admission](../../ontology/glossary.md#term-admission) — The boundary at which an owner checks a requested change or declaration against its current constraints.
 * [Publication](../../ontology/glossary.md#term-publication) — The point at which consumers can observe an installed change.
 */
import type { Assembly, Position } from '../sdk.ts';
import { requireOwnedRoles, type GraphLinks, type GraphNode } from './graph-node.ts';
import type { RelationshipEdit } from './document-edit.ts';

/** A child’s position in an ordered parent role, indexed from zero after detachment. */
type Slot = Position & {
  /** Zero-based position in the owning role sequence, retained so undo can restore sibling order. */
  index: number;
};

interface MembershipTransition {
  /** Original parent and sibling position. Absent when a newly placed node had no parent. */
  from?: Slot;
  /** Proposed parent and sibling position. Absence records detachment from the old role. */
  to?: Slot;
}
/** One touched node's two reversible ownership images. Both share the stable
 * node, immutable role declarations and untouched outgoing lists. */
interface MembershipImages {
  /** Installed references at preparation time. Retain for undo. */
  original: GraphLinks;
  /** Copy-on-write maps and role sequences installed by commit or redo. */
  proposed: GraphLinks;
}
/** The graph supplies owner-scoped lookup, creation of detached nodes, and reversible activation inside the writer transaction. */
export interface AssemblyMembershipStore {
  /** Resolve an existing active local ID in this assembly's owner; a missing or retired Block
   * rejects admission. */
  getLiveBlock(id: string): GraphNode;
  /** Validate a candidate and allocate its graph node without installing it into live membership. */
  createDetachedBlock(block: NonNullable<Assembly['create']>[number]): GraphNode;
  /** Check semantic dependencies of this particular retiring node while the
   * existing ownership links and the Document's segment catalogue agree. */
  requireRetirableBlock(node: GraphNode): void;
  /** Installation and terminal release operations retained by reversible membership entries. */
  lifetime: MembershipLifetime;
  /** Charge one failed structural delivery or failing failure callback to the shared runtime
   * diagnostics. */
  countListenerFailure(): void;
}

/** The graph alone mutates active lookup or permanently releases an inactive
 * node. An entry acquires one hold per created or retired node while in history. */
interface MembershipLifetime {
  /** Activate or withdraw a stable node during installation, retaining identity across replay. */
  setBlockActive(node: GraphNode, active: boolean): void;
  /** Discard one history hold. Close an inactive node only when its last hold is gone. */
  releaseMembershipHold(node: GraphNode): void;
}

// Plan against private copies of touched memberships. Published references and
// editor identities survive forward and reverse installation.
/** Allocate proposed nodes off-graph and copy touched role sequences before
 * checking ancestry and final cardinality. Each child may be placed only once.
 * Invalid plans throw before activation. Return a replayable relationship edit
 * or undefined when the plan records no placement or retirement. An explicit
 * same-slot placement still records a transition for the two notification phases.
 *
 * Pseudocode
 * Stage only the child lists, parent links and role counts touched by this plan.
 * Apply placements in order, counting each index after that child has been detached.
 * Example: a later placement sees the paragraph inserted by an earlier step in the same plan.
 * Check the final ownership, cardinality and ancestry before handing replay images to the writer.
 */
export function prepareOwnershipAssembly(
  plan: Assembly,
  store: AssemblyMembershipStore,
  { truncated, adopted }: {
    /** Existing Text Block shortened by a split. */
    truncated?: GraphNode;
    /** Existing independent node entering this Document's membership for the first time. */
    adopted?: GraphNode;
  } = {},
): RelationshipEdit | undefined {
  const created = new Map<string, GraphNode>();
  const retired = new Set<GraphNode>();
  const memberships = new Map<GraphNode, MembershipImages>();
  const changes = new Map<GraphNode, MembershipTransition>();
  const resolveStagedOrLiveBlock = (id: string) => created.get(id) ?? store.getLiveBlock(id);
  const readStagedOrLiveLinks = (node: GraphNode) => memberships.get(node)?.proposed ?? node.links;
  /** On first write retain the original references for undo. Stage fresh maps, sharing role arrays until a sequence actually changes. */
  function stageWritableLinks(node: GraphNode) {
    const existing = memberships.get(node);
    if (existing) {
      return existing.proposed;
    }
    const original = node.links;
    const proposed = {
      ...original,
      outgoing: new Map(original.outgoing),
      counts: new Map(original.counts),
    };
    memberships.set(node, { original, proposed });
    return proposed;
  }
  /** Update both incidence counters against the same admitted rule pair. Minimum
   * and maximum are checked on the complete plan, so a legal exchange need not pass mid-plan. */
  function adjustOwnedEdgeCounts(
    parent: GraphNode,
    role: string,
    child: GraphNode,
    amount: number,
  ) {
    const { subject, object } = requireOwnedRoles(parent, role, child);
    const outgoing = stageWritableLinks(parent).counts;
    const incoming = stageWritableLinks(child).counts;
    outgoing.set(subject, (outgoing.get(subject) ?? 0) + amount);
    incoming.set(object, (incoming.get(object) ?? 0) + amount);
  }
  /** Stage an individual entering this owner. Replay retains the node regardless of its origin. */
  function stageEnteringMembership(node: GraphNode) {
    if (created.has(node.ref.id) || node.def.capabilities.includes('owner.root')) {
      throw Error('invalid or duplicate new Block');
    }
    created.set(node.ref.id, node);
    stageWritableLinks(node);
  }
  if (adopted) stageEnteringMembership(adopted);
  for (const block of plan.create ?? []) stageEnteringMembership(store.createDetachedBlock(block));
  // Clone each touched role array once. Undo retains the original array and
  // untouched roles can share it safely throughout staging.
  function stageWritableChildSequence(parent: GraphNode, role: string) {
    if (!created.has(parent.ref.id) && !parent.def.movableRoles?.includes(role)) {
      throw Error('fixed structural boundary');
    }
    const links = stageWritableLinks(parent);
    if (!links.outgoing.has(role) || links.outgoing.get(role) === parent.links.outgoing.get(role)) {
      links.outgoing.set(role, [...(links.outgoing.get(role) ?? [])]);
    }
    return links.outgoing.get(role)!;
  }
  /** Remove the child’s current staged ownership, adjusting both endpoint counts. Return its prior slot for reversal, or undefined for a new unattached child. */
  function detachFromParent(node: GraphNode) {
    const links = stageWritableLinks(node);
    const membership = links.membership;
    if (!membership) {
      return;
    }
    const { parent, role } = membership;
    const list = stageWritableChildSequence(parent, role);
    const index = list.indexOf(node.ref);
    if (index < 0) {
      throw Error('inconsistent ownership');
    }
    list.splice(index, 1);
    adjustOwnedEdgeCounts(parent, role, node, -1);
    links.membership = undefined;
    return { parent: parent.ref, role, index };
  }
  // Each index addresses the staged sequence after detaching this child,
  // including the effects of all earlier placements in this assembly.
  for (const placement of plan.place) {
    const child = resolveStagedOrLiveBlock(placement.child);
    const parent = resolveStagedOrLiveBlock(placement.parent);
    if (changes.has(child)) {
      throw Error('place each child once');
    }
    const from = detachFromParent(child);
    const { role, index } = placement;
    const list = stageWritableChildSequence(parent, role);
    if (!Number.isSafeInteger(index) || index < 0 || index > list.length) {
      throw Error('invalid placement index');
    }
    list.splice(index, 0, child.ref);
    adjustOwnedEdgeCounts(parent, role, child, 1);
    stageWritableLinks(child).membership = { parent, role };
    changes.set(child, { from, to: { parent: parent.ref, role, index } });
  }
  for (const id of plan.retire ?? []) {
    const node = resolveStagedOrLiveBlock(id);
    if (node === truncated) throw Error('cannot truncate and retire the same Block');
    store.requireRetirableBlock(node);
    if (changes.has(node) || !readStagedOrLiveLinks(node).membership) {
      throw Error('only attached, unplaced Blocks can retire');
    }
    const from = detachFromParent(node);
    if ([...readStagedOrLiveLinks(node).counts.values()].some(Boolean)) {
      throw Error('retired Block still participates in relationships');
    }
    retired.add(node);
    changes.set(node, { from });
  }
  for (const [node, { proposed: links }] of memberships) {
    if (retired.has(node)) {
      continue;
    }
    if (node.def.capabilities.includes('owner.root') === Boolean(links.membership)) {
      throw Error('invalid ownership root');
    }
    for (const roleRule of node.def.roles) {
      const count = links.counts.get(roleRule) ?? 0;
      if (count < roleRule.min || count > roleRule.max) {
        throw Error('role cardinality');
      }
    }
    const seen = new Set<GraphNode>();
    for (
      let ancestor: GraphNode | undefined = node;
      ancestor;
      ancestor = readStagedOrLiveLinks(ancestor).membership?.parent
    ) {
      if (seen.has(ancestor)) {
        throw Error('cyclic placement');
      }
      seen.add(ancestor);
    }
  }
  if (!changes.size) {
    return;
  }
  const affected = new Map<GraphNode, Set<string>>();
  for (const { from, to } of changes.values()) {
    for (const slot of [from, to]) {
      if (!slot) {
        continue;
      }
      const node = resolveStagedOrLiveBlock(slot.parent.id);
      const roles = affected.get(node) ?? new Set();
      affected.set(node, roles.add(slot.role));
    }
  }
  // Everything retained below belongs to history. Child transitions, the
  // public plan and its live lookup/creation ports are needed only for staging.
  return createAssemblyReplay(
    memberships,
    created,
    retired,
    affected,
    store.lifetime,
    store.countListenerFailure,
  );
}

/** Retain exactly the ownership images and activation/notification operations
 * needed by the writer's history entry. Install all reciprocal links before
 * toggling membership. After the writer advances its revision, release all old
 * occurrences before mounting replacements, including in reverse replay.
 *
 * Pseudocode
 * On commit, install proposed links and activate new Blocks. On undo, restore the original links
 *   and reactivate retired Blocks. Stamp every touched relationship before delivery.
 * When a Block changes parents, let the old parent release its occurrence before a new one mounts it.
 * Retain created and retired nodes while the history entry can still reactivate them.
 */
function createAssemblyReplay(
  memberships: Map<GraphNode, MembershipImages>,
  created: Map<string, GraphNode>,
  retired: Set<GraphNode>,
  affected: Map<GraphNode, Set<string>>,
  lifetime: MembershipLifetime,
  countListenerFailure: AssemblyMembershipStore['countListenerFailure'],
): RelationshipEdit {
  let forward = true;
  /** Install staged or original links and activate the matching set of created and retired nodes. Record replay direction for later notification. */
  function installMemberships(direction: 'forward' | 'reverse') {
    forward = direction === 'forward';
    for (const [node, images] of memberships) {
      node.links = forward ? images.proposed : images.original;
    }
    for (const node of created.values()) {
      lifetime.setBlockActive(node, forward);
    }
    for (const node of retired) {
      lifetime.setBlockActive(node, !forward);
    }
  }
  const edit: RelationshipEdit = {
    checkpointEffects: {
      blocks:[...memberships.keys(),...created.values(),...retired].map(node=>node.ref.id),
      members:[...created.values(),...retired].map(node=>node.ref.id),
      orders:[...affected].flatMap(([node,roles])=>[...roles].map((role):[string,string]=>[node.ref.id,role])),
    },
    installMembershipChange: () => installMemberships('forward'),
    restorePreviousMembership: () => installMemberships('reverse'),
    /** Establish all touched revisions before the earliest Block, graph or owner observer. */
    establishRelationshipRevision(revision) {
      for (const node of memberships.keys()) {
        node.relationshipRevision = revision;
      }
    },
    /** Deliver to active old and new parents in separate release and mount passes. */
    notifyRelationshipListeners(revision) {
      // Every old parent must relinquish its occurrence before a new parent
      // tries to mount the same Block, in either replay direction.
      for (const phase of ['release', 'mount'] as const) {
        for (const [node, roles] of affected) {
          if (forward ? retired.has(node) : created.has(node.ref.id)) {
            continue;
          }
          node.changes.notifyEligibleListeners(
            Object.freeze({ revision, phase, roles: Object.freeze([...roles]) }),
            () => {},
            countListenerFailure,
          );
        }
      }
    },
  };
  // A pure placement never crosses active membership, so it creates no
  // terminal-release obligation when the journal later discards its redo branch.
  if (created.size || retired.size) {
    edit.retainForHistory = () => {
      for (const node of created.values()) node.membershipHolds++;
      for (const node of retired) node.membershipHolds++;
    };
    edit.releaseFromHistory = () => {
      for (const node of created.values()) lifetime.releaseMembershipHold(node);
      for (const node of retired) lifetime.releaseMembershipHold(node);
    };
  }
  return edit;
}
