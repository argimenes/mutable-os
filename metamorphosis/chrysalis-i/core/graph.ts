/** Admit a graph of typed Blocks and expose its live Runtime. The graph owns
 * identity, settings and ordered relationships. Each owner’s DocumentWriter owns
 * text and history. Initial admission checks the complete graph. Later structural
 * commands stage their affected memberships and replay them through the writer.
 *
 * Glossary
 * [Document owner](../../ontology/glossary.md#term-owner) — The scope used to resolve local Block IDs and share a writer, revision and history among that Document’s text editors.
 * [Relationship role](../../ontology/glossary.md#term-role) — The declaration governing one end of a named edge.
 * [Capability](../../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
 * [Placement](../../ontology/glossary.md#term-placement) — In the Chrysalis structural writer, a child membership at an index in a parent’s ordered role.
 * [Admission](../../ontology/glossary.md#term-admission) — The boundary at which an owner checks a requested change or declaration against its current constraints.
 * [Structural assembly](../../ontology/glossary.md#term-assembly) — A plan that may create, place or retire Blocks together.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — One appearance of a Block or passage in a particular presentation.
 */
import type {
  Diagnostics,
  Block,
  Graph,
  Ref,
  Registry,
  Role,
  Runtime,
  Work,
} from '../sdk.ts';
import { requireCompatibleRole, type GraphNode } from './graph-node.ts';
import { prepareOwnershipMove } from './ownership-move.ts';
import { prepareOwnershipAssembly } from './structure.ts';
import { Channel } from './subscriptions.ts';
import { DocumentWriter, type WriterBaseline } from './document.ts';

// Configuration crosses the graph boundary as Mutable JSON. Freeze once at admission.
function cloneAndFreezeSettings(value: Record<string, unknown>) {
  /** Freeze the detached JSON tree bottom-up, including nested arrays, before returning settings to callers. */
  function freezeDescendants(item: unknown) {
    if (item && typeof item === 'object') {
      for (const child of Object.values(item)) {
        freezeDescendants(child);
      }
      Object.freeze(item);
    }
  }
  const copy = JSON.parse(JSON.stringify(value));
  freezeDescendants(copy);
  return copy as Readonly<Record<string, unknown>>;
}
/** Encode both strings as a JSON tuple so owner and local ID can themselves contain delimiters. */
function encodeBlockIdentity(ref: Ref) {
  return JSON.stringify([ref.owner, ref.id]);
}
/** Charge the matching endpoint during initial admission, rejecting its maximum immediately. Minimums require the completed graph. */
function countAdmittedRoleEndpoint(node: GraphNode, end: Role['end'], name: string, peer: GraphNode) {
  const rule = requireCompatibleRole(node, end, name, peer);
  const count = (node.counts.get(rule) ?? 0) + 1;
  if (count > rule.max) {
    throw Error('role maximum: ' + name);
  }
  node.counts.set(rule, count);
  return rule;
}
/** After all edges exist, require minimum role counts and a single-parent chain ending at a declared root. Memoize verified ancestry across starts. */
function validateOwnershipForest(nodes: Iterable<GraphNode>) {
  const verifiedAncestors = new Set<GraphNode>();
  for (const node of nodes) {
    for (const rule of node.def.roles) {
      if ((node.counts.get(rule) ?? 0) < rule.min) {
        throw Error('missing role: ' + rule.name);
      }
    }
    if (node.def.capabilities.includes('owner.root') === Boolean(node.parent)) {
      throw Error('invalid ownership root');
    }
    const path = new Set<GraphNode>();
    for (
      let cursor: GraphNode | undefined = node;
      cursor && !verifiedAncestors.has(cursor);
      cursor = cursor.parent
    ) {
      if (path.has(cursor)) {
        throw Error('ownership cycle');
      }
      path.add(cursor);
    }
    for (const item of path) {
      verifiedAncestors.add(item);
    }
  }
}
/** Install initial edges in input order while the graph is private. Both ends
 * must agree on kind. Defer minima and ancestry checks until all edges exist. */
function admitInitialRelationships(edges: Graph['edges'], requireActiveNode: (ref: Ref) => GraphNode) {
  for (const edge of edges) {
    const from = requireActiveNode(edge.from);
    const to = requireActiveNode(edge.to);
    const subject = countAdmittedRoleEndpoint(from, 'subject', edge.role, to);
    const object = countAdmittedRoleEndpoint(to, 'object', edge.role, from);
    if (subject.kind !== object.kind) {
      throw Error('relationship kind mismatch');
    }
    if (subject.kind === 'owned') {
      if (from.ref.owner !== to.ref.owner || to.parent) {
        throw Error('invalid owned edge');
      }
      to.parent = from;
      to.parentRole = edge.role;
    }
    const targets = from.outgoing.get(edge.role) ?? [];
    targets.push(to.ref);
    from.outgoing.set(edge.role, targets);
  }
}
/** Admit identities, then edges, then ownership invariants before binding editors. Return the frozen runtime only when those stages succeed. */
export function createRuntime(
  registry: Registry,
  graph: Graph,
  baseline: WriterBaseline = {},
): Runtime {
  // Active membership controls lookup. Retirement removes only this entry.
  const nodes = new Map<string, GraphNode>();
  // A text-bearing owner has one writer shared by all its bound editors.
  const writers = new Map<string, DocumentWriter>();
  // First admission reserves the ID and its enumeration rank until disposal.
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
  /** Resolve a currently active owner/local pair and charge one graph lookup. Retired and unknown IDs are unavailable. */
  function requireActiveNode(ref: Ref) {
    if (closed) {
      throw Error('disposed runtime');
    }
    work.blockReads++;
    const node = nodes.get(encodeBlockIdentity(ref));
    if (!node) {
      throw Error('unknown block');
    }
    return node;
  }
  /** Validate identity, text capability and settings into an unlinked node. Registration and editor binding belong to later admission stages. */
  function buildDetachedNode(block: Block): GraphNode {
    const { owner, id, type, text } = block;
    const definition = registry.block(type);
    if (
      typeof owner !== 'string' ||
      typeof id !== 'string' ||
      !id ||
      !owner ||
      admittedIds.has(encodeBlockIdentity(block))
    ) {
      throw Error('invalid or duplicate identity');
    }
    if (definition.capabilities.includes('standoff.text') !== (typeof text === 'string')) {
      throw Error('invalid text component');
    }
    const settings = cloneAndFreezeSettings(block.settings ?? {});
    if (
      definition.validateData &&
      !definition.validateData(text === undefined ? settings : { ...settings, text })
    ) {
      throw Error('Block data rejected by ' + definition.key);
    }
    return {
      ref: Object.freeze({ owner, id }),
      def: definition,
      text,
      marks: block.marks,
      settings,
      changes: new Channel(),
      outgoing: new Map(),
      counts: new Map(),
    };
  }
  /** Restore nodes before resolving edges so a reference can target a later record.
   * Duplicate-root detection is scratch state for this admission pass alone. */
  function admitInitialBlocks() {
    const roots = new Set<string>();
    for (const block of graph.blocks) {
      const node = buildDetachedNode(block);
      if (node.def.capabilities.includes('owner.root')) {
        if (roots.has(block.owner)) {
          throw Error('duplicate owner root');
        }
        roots.add(block.owner);
      }
      activateNodeIdentity(node);
    }
  }
  /** Restore this node to live lookup. History retains the node and its Ref.
   * The reservation prevents ID reuse and preserves its original save order. */
  function activateNodeIdentity(node: GraphNode) {
    const identity = encodeBlockIdentity(node.ref);
    nodes.set(identity, node);
    if (!admittedIds.has(identity)) {
      admittedIds.set(identity, admittedIds.size);
    }
  }
  /** Charge one throwing receiver, failure callback or close callback across runtime-owned channels. */
  function countListenerFailure() {
    work.listenerFailures++;
  }

  admitInitialBlocks();
  admitInitialRelationships(graph.edges, requireActiveNode);
  validateOwnershipForest(nodes.values());
  for (const node of nodes.values()) {
    if (node.text === undefined) {
      continue;
    }
    let writer = writers.get(node.ref.owner);
    if (!writer) {
      writer = new DocumentWriter(registry, work, detail, baseline);
      writers.set(node.ref.owner, writer);
    }
    node.editor = writer.bindTextBlockEditor(node.ref, node.text, node.marks);
    delete node.marks;
    delete node.text;
  }
  for (const writer of writers.values()) {
    writer.releaseRestoredIdChecks();
  }
  return Object.freeze<Runtime>({
    type: (ref) => requireActiveNode(ref).def.key,
    targets: (ref, name) => [...(requireActiveNode(ref).outgoing.get(name) ?? [])],
    parent(ref) {
      const node = requireActiveNode(ref);
      return node.parent && { parent: node.parent.ref, role: node.parentRole! };
    },
    settings(ref) {
      return requireActiveNode(ref).settings;
    },
    relationshipRevision: (ref) => requireActiveNode(ref).relationshipRevision,
    subscribeStructure(ref, receive, fail) {
      return requireActiveNode(ref).changes.registerListener(receive, undefined, fail);
    },
    editorRevision: (ref) => requireActiveNode(ref).editorRevision,
    /** Enumerate active references in original admission order, including reactivated members. This is a full enumeration. */
    members(owner) {
      if (closed) {
        throw Error('disposed runtime');
      }
      return Array.from(nodes.values(), (node) => node.ref)
        .filter((ref) => ref.owner === owner)
        .sort(
          (left, right) =>
            admittedIds.get(encodeBlockIdentity(left))! -
            admittedIds.get(encodeBlockIdentity(right))!,
        );
    },
    /** Route an owner-relative plan through its writer. Structural history retains node identity, including editors that will reactivate on replay. */
    assemble(root, plan, revision, origin, admit) {
      const writer = writers.get(root.owner);
      if (!writer || !requireActiveNode(root).def.capabilities.includes('owner.root')) {
        throw Error('expected owner root');
      }
      const truncate = plan.truncate && {
        editor: requireActiveNode({ owner: root.owner, id: plan.truncate.block }).editor!,
        at: plan.truncate.at,
      };
      return writer.commitStructuralEdit(
        revision,
        () =>
          prepareOwnershipAssembly(plan, {
            getLiveBlock: (id) => requireActiveNode({ owner: root.owner, id }),
            createDetachedBlock: (block) => buildDetachedNode({ ...block, owner: root.owner }),
            /** Insert or remove the same node in the live map. First activation binds staged text. Admission order survives retirement. */
            setBlockActive(node, active) {
              if (active) {
                if (node.text !== undefined && !node.editor) {
                  node.editor = writer.bindTextBlockEditor(node.ref, node.text);
                  node.editor.subscribe((delta) => {
                    node.editorRevision = delta.revision;
                  });
                  delete node.text;
                }
                activateNodeIdentity(node);
              } else {
                nodes.delete(encodeBlockIdentity(node.ref));
              }
              if (node.editor) {
                writer.setEditorActive(node.editor, active);
              }
            },
            countListenerFailure,
          }),
        truncate,
        origin,
        admit,
      );
    },
    /** Validate one move against the post-detachment destination index and net endpoint counts. The writer consumes the reversible installer. The caller receives the owner revision and whether the move changed it. */
    move(root, args, revision) {
      const writer = writers.get(root.owner);
      if (!writer || !requireActiveNode(root).def.capabilities.includes('owner.root')) {
        throw Error('expected owner root');
      }
      return writer.commitStructuralEdit(revision, () => {
        const child = requireActiveNode({ owner: root.owner, id: args.child });
        const destination = requireActiveNode({ owner: root.owner, id: args.parent });
        return prepareOwnershipMove(child, destination, args, countListenerFailure);
      });
    },
    editor(ref) {
      const editor = requireActiveNode(ref).editor;
      if (!editor) {
        throw Error('target lacks text capability');
      }
      return editor;
    },
    history(ref) {
      const writer = writers.get(requireActiveNode(ref).ref.owner);
      if (!writer) {
        throw Error('owner lacks text history');
      }
      return writer.history;
    },
    diagnostics: () => ({ ...detail }),
    work: () => ({ ...work }),
    /** Reject disposal during a writer transaction. Then close writers and structure channels before dropping live and historical identity indices. */
    dispose() {
      if (closed) {
        return;
      }
      for (const writer of writers.values()) {
        if (writer.busy) {
          throw Error('cannot dispose during admission or publication');
        }
      }
      closed = true;
      for (const writer of writers.values()) {
        writer.disposeOwnerState();
      }
      writers.clear();
      for (const node of nodes.values()) {
        node.changes.withdrawAndCloseListeners(countListenerFailure);
      }
      nodes.clear();
      admittedIds.clear();
    },
  });
}
