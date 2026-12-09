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
import { prepareOwnershipAssembly } from './structure.ts';
import { Channel } from './subscriptions.ts';
import { DocumentWriter, type WriterBaseline } from './document.ts';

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
type Node = GraphNode;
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
/** Find the declared role for this end, name and peer capability. Admission rejects an unmatched edge. */
function requireCompatibleRole(node: Node, end: Role['end'], name: string, peer: Node) {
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
/** Charge the matching endpoint during initial admission, rejecting its maximum immediately. Minimums require the completed graph. */
function countAdmittedRoleEndpoint(node: Node, end: Role['end'], name: string, peer: Node) {
  const rule = requireCompatibleRole(node, end, name, peer);
  const count = (node.counts.get(rule) ?? 0) + 1;
  if (count > rule.max) {
    throw Error('role maximum: ' + name);
  }
  node.counts.set(rule, count);
  return rule;
}
/** After all edges exist, require minimum role counts and a single-parent chain ending at a declared root. Memoize verified ancestry across starts. */
function validateOwnershipForest(nodes: Iterable<Node>) {
  const verifiedAncestors = new Set<Node>();
  for (const node of nodes) {
    for (const rule of node.def.roles) {
      if ((node.counts.get(rule) ?? 0) < rule.min) {
        throw Error('missing role: ' + rule.name);
      }
    }
    if (node.def.capabilities.includes('owner.root') === Boolean(node.parent)) {
      throw Error('invalid ownership root');
    }
    const path = new Set<Node>();
    for (
      let cursor: Node | undefined = node;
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
/** Admit identities, then edges, then ownership invariants before binding editors. Return the frozen runtime only when those stages succeed. */
export function createRuntime(
  registry: Registry,
  graph: Graph,
  baseline: WriterBaseline = {},
): Runtime {
  const nodes = new Map<string, Node>();
  const writers = new Map<string, DocumentWriter>();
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
  function buildDetachedNode(block: Block): Node {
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
  for (const block of graph.blocks) {
    const node = buildDetachedNode(block);
    if (node.def.capabilities.includes('owner.root')) {
      if (roots.has(block.owner)) {
        throw Error('duplicate owner root');
      }
      roots.add(block.owner);
    }
    nodes.set(encodeBlockIdentity(block), node);
    admittedIds.set(encodeBlockIdentity(block), admittedIds.size);
  }
  for (const edge of graph.edges) {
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
                nodes.set(encodeBlockIdentity(node.ref), node);
                if (!admittedIds.has(encodeBlockIdentity(node.ref))) {
                  admittedIds.set(encodeBlockIdentity(node.ref), admittedIds.size);
                }
              } else {
                nodes.delete(encodeBlockIdentity(node.ref));
              }
              if (node.editor) {
                writer.setEditorActive(node.editor, active);
              }
            },
            countListenerFailure: () => {
              work.listenerFailures++;
            },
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
        const source = child.parent;
        const oldRole = child.parentRole;
        if (
          !source ||
          !oldRole ||
          !source.def.movableRoles?.includes(oldRole) ||
          !destination.def.movableRoles?.includes(args.role)
        ) {
          throw Error('fixed structural boundary');
        }
        /** Look up a role on this peer pair and require ownership for a mutable placement. */
        const requireOwnedRole = (node: Node, end: Role['end'], name: string, peer: Node) => {
          const match = requireCompatibleRole(node, end, name, peer);
          if (match.kind !== 'owned') {
            throw Error('move requires owned membership');
          }
          return match;
        };
        const deltas = new Map<Node, Map<Role, number>>();
        /** Stage signed changes per node and rule so moving within one role validates the net cardinality. */
        function accumulateRoleDelta(node: Node, roleRule: Role, amount: number) {
          const counts = deltas.get(node) ?? new Map<Role, number>();
          counts.set(roleRule, (counts.get(roleRule) ?? 0) + amount);
          deltas.set(node, counts);
        }
        accumulateRoleDelta(source, requireOwnedRole(source, 'subject', oldRole, child), -1);
        accumulateRoleDelta(child, requireOwnedRole(child, 'object', oldRole, source), -1);
        accumulateRoleDelta(
          destination,
          requireOwnedRole(destination, 'subject', args.role, child),
          1,
        );
        accumulateRoleDelta(child, requireOwnedRole(child, 'object', args.role, destination), 1);
        for (const [node, counts] of deltas) {
          for (const [roleRule, amount] of counts) {
            const count = (node.counts.get(roleRule) ?? 0) + amount;
            if (count < roleRule.min || count > roleRule.max) {
              throw Error('move violates role cardinality');
            }
          }
        }
        for (let node: Node | undefined = destination; node; node = node.parent) {
          if (node === child) {
            throw Error('cyclic move');
          }
        }
        const from = source.outgoing.get(oldRole)!;
        const to = destination.outgoing.get(args.role) ?? [];
        const sourceIndex = from.indexOf(child.ref);
        const destinationIndex = args.index;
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
        const newRole = args.role;
        const original = Object.freeze({ parent: source.ref, role: oldRole, index: sourceIndex });
        const moved = Object.freeze({
          parent: destination.ref,
          role: newRole,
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
          destination.outgoing.set(newRole, to);
          child.parent = forward ? destination : source;
          child.parentRole = forward ? newRole : oldRole;
          for (const [node, counts] of deltas) {
            for (const [roleRule, amount] of counts) {
              node.counts.set(
                roleRule,
                (node.counts.get(roleRule) ?? 0) + (forward ? amount : -amount),
              );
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
              node.changes.notifyEligibleListeners(
                event,
                () => {},
                () => {
                  work.listenerFailures++;
                },
              );
            }
          },
        };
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
        node.changes.withdrawAndCloseListeners(() => {
          work.listenerFailures++;
        });
      }
      nodes.clear();
      admittedIds.clear();
    },
  });
}
