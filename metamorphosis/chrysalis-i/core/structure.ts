/** Stage a multi-Block ownership change for the graph. Work on affected nodes and
 * their ancestor chains. The writer installs the returned replayable edit only
 * after admission. Existing node and editor identities survive undo and redo.
 *
 * Glossary
 * [Relationship role](../../ontology/glossary.md#term-role), [Placement](../../ontology/glossary.md#term-placement)
 * [Structural assembly](../../ontology/glossary.md#term-assembly), [Document owner](../../ontology/glossary.md#term-owner)
 * [Admission](../../ontology/glossary.md#term-admission), [Publication](../../ontology/glossary.md#term-publication)
 */
import type { Assembly, Position, Role } from '../sdk.ts';
import type { GraphNode } from './graph.ts';
import type { RelationshipEdit } from './document.ts';

/** A child’s position in an ordered parent role, indexed from zero after detachment. */
type Slot = Position & { index: number };
/** Replaceable ownership state. The node itself is the stable history identity. */
type Links = Pick<GraphNode, 'parent' | 'parentRole' | 'outgoing' | 'counts'>;
/** The graph supplies owner-scoped lookup, creation of detached nodes, and reversible activation inside the writer transaction. */
interface Store {
  getLiveBlock(id: string): GraphNode;
  createDetachedBlock(block: NonNullable<Assembly['create']>[number]): GraphNode;
  setBlockActive(node: GraphNode, active: boolean): void;
  countListenerFailure(): void;
}

// Plan against private copies of touched memberships. Published references and
// editor identities survive forward and reverse installation.
/** Allocate proposed nodes off-graph and copy touched role sequences before
 * checking ancestry and final cardinality. Each child may be placed only once.
 * Invalid plans throw before activation. Return a replayable relationship edit
 * or undefined when no membership changed. */
export function prepareOwnershipAssembly(
  plan: Assembly,
  store: Store,
): RelationshipEdit | undefined {
  const created = new Map<string, GraphNode>();
  const retired = new Set<GraphNode>();
  const before = new Map<GraphNode, Links>();
  const after = new Map<GraphNode, Links>();
  const changes = new Map<GraphNode, { from?: Slot; to?: Slot }>();
  const resolveStagedOrLiveBlock = (id: string) => created.get(id) ?? store.getLiveBlock(id);
  const readStagedOrLiveLinks = (node: GraphNode) => after.get(node) ?? node;
  /** On first write retain the original references for undo. Stage fresh maps, sharing role arrays until a sequence actually changes. */
  function stageWritableLinks(node: GraphNode) {
    if (!after.has(node)) {
      const old = {
        parent: node.parent,
        parentRole: node.parentRole,
        outgoing: node.outgoing,
        counts: node.counts,
      };
      before.set(node, old);
      after.set(node, { ...old, outgoing: new Map(old.outgoing), counts: new Map(old.counts) });
    }
    return after.get(node)!;
  }
  /** Apply a signed incidence count to a staged role. Validate the rule now and its final cardinality after all placements. */
  function adjustRoleCount(
    node: GraphNode,
    peer: GraphNode,
    name: string,
    end: Role['end'],
    amount: number,
  ) {
    const rule = node.def.roles.find(
      (roleRule) =>
        roleRule.end === end &&
        roleRule.name === name &&
        roleRule.kind === 'owned' &&
        peer.def.capabilities.includes(roleRule.peer),
    );
    if (!rule) {
      throw Error('incompatible owned role ' + name);
    }
    const counts = stageWritableLinks(node).counts;
    counts.set(rule, (counts.get(rule) ?? 0) + amount);
  }
  for (const block of plan.create ?? []) {
    if (created.has(block.id)) {
      throw Error('duplicate new Block');
    }
    const node = store.createDetachedBlock(block);
    if (
      node.def.capabilities.includes('owner.root') ||
      node.marks ||
      (node.text !== undefined && !node.text.isWellFormed())
    ) {
      throw Error('invalid new Block');
    }
    created.set(block.id, node);
    stageWritableLinks(node);
  }
  // Clone each touched role array once. Undo retains the original array and
  // untouched roles can share it safely throughout staging.
  function stageWritableChildSequence(parent: GraphNode, role: string) {
    if (!created.has(parent.ref.id) && !parent.def.movableRoles?.includes(role)) {
      throw Error('fixed structural boundary');
    }
    const links = stageWritableLinks(parent);
    if (!links.outgoing.has(role) || links.outgoing.get(role) === parent.outgoing.get(role)) {
      links.outgoing.set(role, [...(links.outgoing.get(role) ?? [])]);
    }
    return links.outgoing.get(role)!;
  }
  /** Remove the child’s current staged ownership, adjusting both endpoint counts. Return its prior slot for reversal, or undefined for a new unattached child. */
  function detachFromParent(node: GraphNode) {
    const links = stageWritableLinks(node);
    const parent = links.parent;
    if (!parent) {
      return;
    }
    const role = links.parentRole!;
    const list = stageWritableChildSequence(parent, role);
    const index = list.indexOf(node.ref);
    if (index < 0) {
      throw Error('inconsistent ownership');
    }
    list.splice(index, 1);
    adjustRoleCount(parent, node, role, 'subject', -1);
    adjustRoleCount(node, parent, role, 'object', -1);
    links.parent = undefined;
    links.parentRole = undefined;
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
    adjustRoleCount(parent, child, role, 'subject', 1);
    adjustRoleCount(child, parent, role, 'object', 1);
    Object.assign(stageWritableLinks(child), { parent, parentRole: role });
    changes.set(child, { from, to: { parent: parent.ref, role, index } });
  }
  for (const id of plan.retire ?? []) {
    const node = resolveStagedOrLiveBlock(id);
    if (changes.has(node) || node.editor || !readStagedOrLiveLinks(node).parent) {
      throw Error('only emptied compositions can retire');
    }
    const from = detachFromParent(node);
    if ([...readStagedOrLiveLinks(node).counts.values()].some(Boolean)) {
      throw Error('retired Block still participates in relationships');
    }
    retired.add(node);
    changes.set(node, { from });
  }
  for (const [node, links] of after) {
    if (retired.has(node)) {
      continue;
    }
    if (node.def.capabilities.includes('owner.root') === Boolean(links.parent)) {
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
      ancestor = readStagedOrLiveLinks(ancestor).parent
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
  let forward = true;
  /** Install staged or original links and activate the matching set of created and retired nodes. Record replay direction for later notification. */
  function installStagedOrPriorMemberships(next: boolean) {
    forward = next;
    for (const [node, links] of next ? after : before) {
      Object.assign(node, links);
    }
    for (const node of created.values()) {
      store.setBlockActive(node, next);
    }
    for (const node of retired) {
      store.setBlockActive(node, !next);
    }
  }
  return {
    installMembershipChange: () => installStagedOrPriorMemberships(true),
    restorePreviousMembership: () => installStagedOrPriorMemberships(false),
    /** Stamp touched relationships, then notify active old and new parents in separate release and mount passes at this revision. */
    notifyRelationshipListeners(revision) {
      for (const node of after.keys()) {
        node.relationshipRevision = revision;
      }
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
            store.countListenerFailure,
          );
        }
      }
    },
  };
}
