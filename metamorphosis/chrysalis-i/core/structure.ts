import type { Assembly, Position, Role } from '../sdk.ts';
import type { GraphNode } from './graph.ts';
import type { RelationshipEdit } from './document.ts';

type Slot = Position & { index: number };
type Links = Pick<GraphNode, 'parent' | 'parentRole' | 'outgoing' | 'counts'>;
interface Store {
  get(id: string): GraphNode;
  create(block: NonNullable<Assembly['create']>[number]): GraphNode;
  activate(node: GraphNode, active: boolean): void;
  failed(): void;
}

// Plan against private copies of touched memberships. Published references and
// editor identities survive forward and reverse installation.
export function prepareAssembly(plan: Assembly, store: Store): RelationshipEdit | undefined {
  const created = new Map<string, GraphNode>();
  const retired = new Set<GraphNode>();
  const before = new Map<GraphNode, Links>(),
    after = new Map<GraphNode, Links>();
  const changes = new Map<GraphNode, { from?: Slot; to?: Slot }>();
  const get = (id: string) => created.get(id) ?? store.get(id);
  const read = (node: GraphNode) => after.get(node) ?? node;
  function write(n: GraphNode) {
    if (!after.has(n)) {
      const old = {
        parent: n.parent,
        parentRole: n.parentRole,
        outgoing: n.outgoing,
        counts: n.counts,
      };
      before.set(n, old);
      after.set(n, { ...old, outgoing: new Map(old.outgoing), counts: new Map(old.counts) });
    }
    return after.get(n)!;
  }
  function adjust(n: GraphNode, peer: GraphNode, name: string, end: Role['end'], amount: number) {
    const rule = n.def.roles.find(
      (r) =>
        r.end === end &&
        r.name === name &&
        r.kind === 'owned' &&
        peer.def.capabilities.includes(r.peer),
    );
    if (!rule) throw Error('incompatible owned role ' + name);
    const counts = write(n).counts;
    counts.set(rule, (counts.get(rule) ?? 0) + amount);
  }
  for (const b of plan.create ?? []) {
    if (created.has(b.id)) throw Error('duplicate new Block');
    const n = store.create(b);
    if (
      n.def.capabilities.includes('owner.root') ||
      n.marks ||
      (n.text !== undefined && !n.text.isWellFormed())
    )
      throw Error('invalid new Block');
    created.set(b.id, n);
    write(n);
  }
  // Clone each touched role array once. Undo retains the original array and
  // untouched roles can share it safely throughout staging.
  function sequence(parent: GraphNode, role: string) {
    if (!created.has(parent.ref.id) && !parent.def.movableRoles?.includes(role))
      throw Error('fixed structural boundary');
    const links = write(parent);
    if (!links.outgoing.has(role) || links.outgoing.get(role) === parent.outgoing.get(role))
      links.outgoing.set(role, [...(links.outgoing.get(role) ?? [])]);
    return links.outgoing.get(role)!;
  }
  function detach(n: GraphNode) {
    const links = write(n);
    const parent = links.parent;
    if (!parent) return;
    const role = links.parentRole!;
    const list = sequence(parent, role);
    const index = list.indexOf(n.ref);
    if (index < 0) throw Error('inconsistent ownership');
    list.splice(index, 1);
    adjust(parent, n, role, 'subject', -1);
    adjust(n, parent, role, 'object', -1);
    links.parent = undefined;
    links.parentRole = undefined;
    return { parent: parent.ref, role, index };
  }
  // Each index addresses the staged sequence after detaching this child,
  // including the effects of all earlier placements in this assembly.
  for (const placement of plan.place) {
    const child = get(placement.child),
      parent = get(placement.parent);
    if (changes.has(child)) throw Error('place each child once');
    const from = detach(child);
    const { role, index } = placement;
    const list = sequence(parent, role);
    if (!Number.isSafeInteger(index) || index < 0 || index > list.length)
      throw Error('invalid placement index');
    list.splice(index, 0, child.ref);
    adjust(parent, child, role, 'subject', 1);
    adjust(child, parent, role, 'object', 1);
    Object.assign(write(child), { parent, parentRole: role });
    changes.set(child, { from, to: { parent: parent.ref, role, index } });
  }
  for (const id of plan.retire ?? []) {
    const n = get(id);
    if (changes.has(n) || n.editor || !read(n).parent)
      throw Error('only emptied compositions can retire');
    const from = detach(n);
    if ([...read(n).counts.values()].some(Boolean))
      throw Error('retired Block still participates in relationships');
    retired.add(n);
    changes.set(n, { from });
  }
  for (const [node, links] of after) {
    if (retired.has(node)) continue;
    if (node.def.capabilities.includes('owner.root') === Boolean(links.parent))
      throw Error('invalid ownership root');
    for (const r of node.def.roles) {
      const count = links.counts.get(r) ?? 0;
      if (count < r.min || count > r.max) throw Error('role cardinality');
    }
    const seen = new Set<GraphNode>();
    for (let p: GraphNode | undefined = node; p; p = read(p).parent) {
      if (seen.has(p)) throw Error('cyclic placement');
      seen.add(p);
    }
  }
  if (!changes.size) return;
  const affected = new Map<GraphNode, Set<string>>();
  for (const { from, to } of changes.values()) {
    for (const slot of [from, to]) {
      if (!slot) continue;
      const node = get(slot.parent.id);
      const roles = affected.get(node) ?? new Set();
      affected.set(node, roles.add(slot.role));
    }
  }
  let forward = true;
  function install(next: boolean) {
    forward = next;
    for (const [n, links] of next ? after : before) Object.assign(n, links);
    for (const n of created.values()) store.activate(n, next);
    for (const n of retired) store.activate(n, !next);
  }
  return {
    apply: () => install(true),
    undo: () => install(false),
    publish(revision) {
      for (const n of after.keys()) n.relationshipRevision = revision;
      // Every old parent must relinquish its occurrence before a new parent
      // tries to mount the same Block, in either replay direction.
      for (const phase of ['release', 'mount'] as const) {
        for (const [node, roles] of affected) {
          if (forward ? retired.has(node) : created.has(node.ref.id)) continue;
          node.changes.publish(
            Object.freeze({ revision, phase, roles: Object.freeze([...roles]) }),
            () => {},
            store.failed,
          );
        }
      }
    },
  };
}
