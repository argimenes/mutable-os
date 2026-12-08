import type {
  Diagnostics,
  Block,
  BlockType,
  Editor,
  Graph,
  Ref,
  RelationshipChange,
  Registry,
  Role,
  Runtime,
  Work,
} from '../sdk.ts';
import { prepareAssembly } from './structure.ts';
import { Channel } from './subscriptions.ts';
import { DocumentWriter } from './document.ts';

export interface GraphNode {
  ref: Ref;
  def: BlockType;
  text?: string;
  marks?: Block['marks'];
  editor?: Editor;
  parent?: GraphNode;
  parentRole?: string;
  settings: Readonly<Record<string, unknown>>;
  relationshipRevision?: number;
  editorRevision?: number;
  changes: Channel<RelationshipChange>;
  outgoing: Map<string, Ref[]>;
  counts: Map<Role, number>;
}
type Node = GraphNode;
// Configuration crosses the graph boundary as Mutable JSON. Freeze once at admission.
function freezeSettings(value: Record<string, unknown>) {
  function freeze(item: unknown) {
    if (item && typeof item === 'object') {
      for (const child of Object.values(item)) freeze(child);
      Object.freeze(item);
    }
  }
  const copy = JSON.parse(JSON.stringify(value));
  freeze(copy);
  return copy as Readonly<Record<string, unknown>>;
}
function key(ref: Ref) {
  return JSON.stringify([ref.owner, ref.id]);
}
function matchingRole(node: Node, end: Role['end'], name: string, peer: Node) {
  const rule = node.def.roles.find(
    (r) => r.end === end && r.name === name && peer.def.capabilities.includes(r.peer),
  );
  if (!rule) throw Error('unmatched role: ' + name);
  return rule;
}
function role(node: Node, end: Role['end'], name: string, peer: Node) {
  const rule = matchingRole(node, end, name, peer);
  const count = (node.counts.get(rule) ?? 0) + 1;
  if (count > rule.max) throw Error('role maximum: ' + name);
  node.counts.set(rule, count);
  return rule;
}
function validateForest(nodes: Iterable<Node>) {
  const ready = new Set<Node>();
  for (const node of nodes) {
    for (const rule of node.def.roles)
      if ((node.counts.get(rule) ?? 0) < rule.min) throw Error('missing role: ' + rule.name);
    if (node.def.capabilities.includes('owner.root') === Boolean(node.parent))
      throw Error('invalid ownership root');
    const path = new Set<Node>();
    for (
      let cursor: Node | undefined = node;
      cursor && !ready.has(cursor);
      cursor = cursor.parent
    ) {
      if (path.has(cursor)) throw Error('ownership cycle');
      path.add(cursor);
    }
    for (const item of path) ready.add(item);
  }
}
export function createRuntime(
  registry: Registry,
  graph: Graph,
  baseline: { revision?: number; unsaved?: boolean; historyLimit?: number } = {},
): Runtime {
  const nodes = new Map<string, Node>(),
    writers = new Map<string, DocumentWriter>();
  const roots = new Set<string>();
  const admittedIds = new Map<string, number>();
  const work: Work = {
    blockReads: 0,
    textReads: 0,
    markReads: 0,
    segmentVisits: 0,
    changedSegments: 0,
    transactions: 0,
    deliveries: 0,
    listenerFailures: 0,
  };
  const detail: Diagnostics = {
    coordinateSteps: 0,
    pairWrites: 0,
    chunksMade: 0,
    unitsIndexed: 0,
    directoryWrites: 0,
    lookups: 0,
    unitsJoined: 0,
    historyUnits: 0,
    historyPropertyChanges: 0,
    propertyLookups: 0,
    liveAnchors: 0,
    anchorsRelocated: 0,
    boundaryWrites: 0,
    anchorIndexSteps: 0,
    intervalIndexSteps: 0,
    ownerDeliveries: 0,
    eligibleBlockListeners: 0,
    eligibleOwnerListeners: 0,
  };
  let closed = false;
  function lookup(ref: Ref) {
    if (closed) throw Error('disposed runtime');
    work.blockReads++;
    const node = nodes.get(key(ref));
    if (!node) throw Error('unknown block');
    return node;
  }
  function buildNode(block: Block): Node {
    const { owner, id, type, text } = block,
      def = registry.block(type);
    if (
      typeof owner !== 'string' ||
      typeof id !== 'string' ||
      !id ||
      !owner ||
      admittedIds.has(key(block))
    )
      throw Error('invalid or duplicate identity');
    if (def.capabilities.includes('standoff.text') !== (typeof text === 'string'))
      throw Error('invalid text component');
    const settings = freezeSettings(block.settings ?? {});
    if (
      def.validateData &&
      !def.validateData(text === undefined ? settings : { ...settings, text })
    )
      throw Error('Block data rejected by ' + def.key);
    return {
      ref: Object.freeze({ owner, id }),
      def,
      text,
      marks: block.marks,
      settings,
      changes: new Channel(),
      outgoing: new Map(),
      counts: new Map(),
    };
  }
  for (const block of graph.blocks) {
    const node = buildNode(block);
    if (node.def.capabilities.includes('owner.root')) {
      if (roots.has(block.owner)) throw Error('duplicate owner root');
      roots.add(block.owner);
    }
    nodes.set(key(block), node);
    admittedIds.set(key(block), admittedIds.size);
  }
  for (const edge of graph.edges) {
    const from = lookup(edge.from),
      to = lookup(edge.to);
    const subject = role(from, 'subject', edge.role, to),
      object = role(to, 'object', edge.role, from);
    if (subject.kind !== object.kind) throw Error('relationship kind mismatch');
    if (subject.kind === 'owned') {
      if (from.ref.owner !== to.ref.owner || to.parent) throw Error('invalid owned edge');
      to.parent = from;
      to.parentRole = edge.role;
    }
    const targets = from.outgoing.get(edge.role) ?? [];
    targets.push(to.ref);
    from.outgoing.set(edge.role, targets);
  }
  validateForest(nodes.values());
  for (const node of nodes.values()) {
    if (node.text === undefined) continue;
    let writer = writers.get(node.ref.owner);
    if (!writer) {
      writer = new DocumentWriter(registry, work, detail, baseline);
      writers.set(node.ref.owner, writer);
    }
    node.editor = writer.bind(node.ref, node.text, node.marks);
    delete node.marks;
    delete node.text;
  }
  for (const writer of writers.values()) writer.finishAdmission();
  return Object.freeze<Runtime>({
    type: (ref) => lookup(ref).def.key,
    targets: (ref, name) => [...(lookup(ref).outgoing.get(name) ?? [])],
    parent(ref) {
      const node = lookup(ref);
      return node.parent && { parent: node.parent.ref, role: node.parentRole! };
    },
    settings(ref) {
      return lookup(ref).settings;
    },
    relationshipRevision: (ref) => lookup(ref).relationshipRevision,
    subscribeStructure(ref, receive, fail) {
      return lookup(ref).changes.subscribe(receive, undefined, fail);
    },
    editorRevision: (ref) => lookup(ref).editorRevision,
    members(owner) {
      if (closed) throw Error('disposed runtime');
      return Array.from(nodes.values(), (n) => n.ref)
        .filter((r) => r.owner === owner)
        .sort((a, b) => admittedIds.get(key(a))! - admittedIds.get(key(b))!);
    },
    assemble(root, plan, revision, origin, admit) {
      const writer = writers.get(root.owner);
      if (!writer || !lookup(root).def.capabilities.includes('owner.root'))
        throw Error('expected owner root');
      const truncate = plan.truncate && {
        editor: lookup({ owner: root.owner, id: plan.truncate.block }).editor!,
        at: plan.truncate.at,
      };
      return writer.move(
        revision,
        () =>
          prepareAssembly(plan, {
            get: (id) => lookup({ owner: root.owner, id }),
            create: (b) => buildNode({ ...b, owner: root.owner }),
            activate(n, active) {
              if (active) {
                if (n.text !== undefined && !n.editor) {
                  n.editor = writer.bind(n.ref, n.text);
                  n.editor.subscribe((d) => {
                    n.editorRevision = d.revision;
                  });
                  delete n.text;
                }
                nodes.set(key(n.ref), n);
                if (!admittedIds.has(key(n.ref))) admittedIds.set(key(n.ref), admittedIds.size);
              } else nodes.delete(key(n.ref));
              if (n.editor) writer.retain(n.editor, active);
            },
            failed: () => {
              work.listenerFailures++;
            },
          }),
        truncate,
        origin,
        admit,
      );
    },
    move(root, args, revision) {
      const writer = writers.get(root.owner);
      if (!writer || !lookup(root).def.capabilities.includes('owner.root'))
        throw Error('expected owner root');
      return writer.move(revision, () => {
        const child = lookup({ owner: root.owner, id: args.child });
        const dest = lookup({ owner: root.owner, id: args.parent });
        const source = child.parent,
          oldRole = child.parentRole;
        if (
          !source ||
          !oldRole ||
          !source.def.movableRoles?.includes(oldRole) ||
          !dest.def.movableRoles?.includes(args.role)
        )
          throw Error('fixed structural boundary');
        const rule = (n: Node, end: Role['end'], name: string, peer: Node) => {
          const match = matchingRole(n, end, name, peer);
          if (match.kind !== 'owned') throw Error('move requires owned membership');
          return match;
        };
        const deltas = new Map<Node, Map<Role, number>>();
        function adjust(n: Node, r: Role, amount: number) {
          const counts = deltas.get(n) ?? new Map<Role, number>();
          counts.set(r, (counts.get(r) ?? 0) + amount);
          deltas.set(n, counts);
        }
        adjust(source, rule(source, 'subject', oldRole, child), -1);
        adjust(child, rule(child, 'object', oldRole, source), -1);
        adjust(dest, rule(dest, 'subject', args.role, child), 1);
        adjust(child, rule(child, 'object', args.role, dest), 1);
        for (const [n, counts] of deltas)
          for (const [r, amount] of counts) {
            const count = (n.counts.get(r) ?? 0) + amount;
            if (count < r.min || count > r.max) throw Error('move violates role cardinality');
          }
        for (let n: Node | undefined = dest; n; n = n.parent)
          if (n === child) throw Error('cyclic move');
        const from = source.outgoing.get(oldRole)!;
        const to = dest.outgoing.get(args.role) ?? [];
        const before = from.indexOf(child.ref),
          after = args.index;
        if (!Number.isSafeInteger(after) || after < 0 || after > to.length - Number(from === to))
          throw Error('invalid move index');
        if (from === to && before === after) return;
        const newRole = args.role;
        const original = Object.freeze({ parent: source.ref, role: oldRole, index: before });
        const moved = Object.freeze({ parent: dest.ref, role: newRole, index: after });
        let advancing = true;
        function apply(forward: boolean) {
          advancing = forward;
          (forward ? from : to).splice(forward ? before : after, 1);
          (forward ? to : from).splice(forward ? after : before, 0, child.ref);
          dest.outgoing.set(newRole, to);
          child.parent = forward ? dest : source;
          child.parentRole = forward ? newRole : oldRole;
          for (const [n, counts] of deltas)
            for (const [r, amount] of counts)
              n.counts.set(r, (n.counts.get(r) ?? 0) + (forward ? amount : -amount));
        }
        return {
          apply: () => apply(true),
          undo: () => apply(false),
          publish(revision) {
            child.relationshipRevision =
              source.relationshipRevision =
              dest.relationshipRevision =
                revision;
            const event = Object.freeze({
              revision,
              child: child.ref,
              from: advancing ? original : moved,
              to: advancing ? moved : original,
            });
            // Retire the old occurrence before mounting a new one for the same Block.
            for (const n of new Set(advancing ? [source, dest] : [dest, source]))
              n.changes.publish(
                event,
                () => {},
                () => {
                  work.listenerFailures++;
                },
              );
          },
        };
      });
    },
    editor(ref) {
      const editor = lookup(ref).editor;
      if (!editor) throw Error('target lacks text capability');
      return editor;
    },
    history(ref) {
      const writer = writers.get(lookup(ref).ref.owner);
      if (!writer) throw Error('owner lacks text history');
      return writer.history;
    },
    diagnostics: () => ({ ...detail }),
    work: () => ({ ...work }),
    dispose() {
      if (closed) return;
      for (const writer of writers.values())
        if (writer.busy) throw Error('cannot dispose during admission or publication');
      closed = true;
      for (const writer of writers.values()) writer.dispose();
      writers.clear();
      for (const n of nodes.values())
        n.changes.close(() => {
          work.listenerFailures++;
        });
      nodes.clear();
      admittedIds.clear();
    },
  });
}
