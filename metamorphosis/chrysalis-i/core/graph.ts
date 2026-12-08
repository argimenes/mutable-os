import type {
  Diagnostics,
  Block,
  BlockType,
  Editor,
  Graph,
  Ref,
  Registry,
  Role,
  Runtime,
  Work,
} from '../sdk.ts';
import { DocumentWriter } from './document.ts';

interface Node {
  ref: Ref;
  def: BlockType;
  text?: string;
  marks?: Block['marks'];
  editor?: Editor;
  parent?: Node;
  outgoing: Map<string, Ref[]>;
  counts: Map<Role, number>;
}
function key(ref: Ref) {
  return JSON.stringify([ref.owner, ref.id]);
}
function role(node: Node, end: Role['end'], name: string, peer: Node) {
  const rule = node.def.roles.find(
    (r) => r.end === end && r.name === name && peer.def.capabilities.includes(r.peer),
  );
  if (!rule) throw Error('unmatched role: ' + name);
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
  function declare(block: Block) {
    const { owner, id, type, text } = block,
      def = registry.block(type);
    if (
      typeof owner !== 'string' ||
      typeof id !== 'string' ||
      !id ||
      !owner ||
      nodes.has(key(block))
    )
      throw Error('invalid or duplicate identity');
    if (def.capabilities.includes('owner.root')) {
      if (roots.has(owner)) throw Error('duplicate owner root');
      roots.add(owner);
    }
    if (def.capabilities.includes('standoff.text') !== (typeof text === 'string'))
      throw Error('invalid text component');
    nodes.set(key(block), {
      ref: Object.freeze({ owner, id }),
      def,
      text,
      marks: block.marks,
      outgoing: new Map(),
      counts: new Map(),
    });
  }
  for (const block of graph.blocks) declare(block);
  for (const edge of graph.edges) {
    const from = lookup(edge.from),
      to = lookup(edge.to);
    const subject = role(from, 'subject', edge.role, to),
      object = role(to, 'object', edge.role, from);
    if (subject.kind !== object.kind) throw Error('relationship kind mismatch');
    if (subject.kind === 'owned') {
      if (from.ref.owner !== to.ref.owner || to.parent) throw Error('invalid owned edge');
      to.parent = from;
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
      nodes.clear();
    },
  });
}
