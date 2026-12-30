/** Admit a rooted native component and lend its single writer without a domain owner.
 * Nodes, links, buffers and history use the same machinery as owned compositions.
 * Only activation lookup, root designation and the capability boundary differ.
 *
 * Glossary. [Block](../../ontology/glossary.md#concept-block) is an individual.
 * A [Placement](../../ontology/glossary.md#term-placement) indexes a role after
 * detachment. [Publication](../../ontology/glossary.md#term-publication) follows
 * installation of the entire native effect. */
import { prepareBlockPropertyChange } from './block-properties.ts';
import type {
  Assembly,
  CompositionBorrow,
  CompositionCommand,
  CompositionSeed,
  IndependentBlockReference as Address,
  IndependentComposition,
  IndependentGraph,
  InstalledVocabulary,
  BlockPropertyCommand,
  WriterPrimitive,
} from '../sdk.ts';
import {
  prepareDescriptorReplay,
  admitInitialRelationships,
  bindNodeContent,
  buildDetachedNode,
  validateOwnershipForest,
} from './graph.ts';
import type { GraphNode } from './graph-node.ts';
import { DocumentWriter } from './document.ts';
import { memberRule } from './local-references.ts';
import { createRuntimeCounters } from './runtime-counters.ts';
import { prepareOwnershipAssembly, type AssemblyMembershipStore } from './structure.ts';
import { createOccurrenceEditorPort } from '../shared/borrowed-editor.ts';

type Node = GraphNode<Address>;
interface Activation {
  /** Stable individual retained by native history while inactive. */
  node: Node;
  /** Fresh public identity for this interval of uninterrupted membership. */
  address: Address;
  /** Only consumers with outstanding subscriptions or views occupy this set. */
  withdrawals: Set<() => void>;
}

/** Build and validate the initial component privately. Edge order within a role
 * is authored. Returning this handle creates neither a checkpoint nor a binding. */
export function createIndependentGraph(
  registry: InstalledVocabulary,
  seed: IndependentComposition,
): IndependentGraph {
  return createCompositionHolder(registry, seed).lifetime;
}

/** Internal host only. A fresh graph has neither a wire template nor hidden
 * resource slots. Only the creator gets a complete read and root descriptor
 * authority. Views and SDK callers receive the ordinary lifetime or borrow. */
export function createCompositionHolder(
  registry: InstalledVocabulary,
  seed: IndependentComposition,
  profile?: {
    /** Validate raw fields before native descriptor/settings normalisation. */
    admit(block: CompositionSeed, root: boolean): void;
    /** Check original fields before detaching a command for the native writer. */
    captureCommand(command: WriterPrimitive): WriterPrimitive;
  },
) {
  const { work, detail } = createRuntimeCounters();
  const writer = new DocumentWriter(null, registry, work, detail, {});
  const active = new Map<string, Activation>();
  const issued = new WeakSet<Address>();
  // Never reuse an ID during this graph lifetime, even after discarding a redo branch.
  const reserved = new Set<string>();
  const ending = new Set<Activation>();
  let closed = false;
  const countFailure = () => {
    work.listenerFailures++;
  };

  function requireLive() {
    if (closed) throw Error('Independent graph closed');
    writer.assertReadable();
  }
  function current(id: string) {
    const entry = active.get(id);
    if (!entry) throw Error('Inactive graph member ' + id);
    return entry;
  }
  function resolve(address: Address) {
    requireLive();
    if (!issued.has(address)) throw Error('Foreign graph address');
    const entry = current(address.id);
    if (entry.address !== address) throw Error('Expired graph address');
    return entry;
  }

  /** Admit registered Text and content hosts. Only initial designation
   * permits the exact opted-in member. The forest still proves all other ends. */
  function admitNode(block: CompositionSeed) {
    const input = { ...block };
    profile?.admit(input, input.id === rootId && !reserved.has(rootId));
    if (Object.keys(input).some((key) => !['id', 'type', 'text', 'settings', 'properties'].includes(key)))
      throw Error('Unsupported independent seed field');
    const node = buildDetachedNode(
      registry,
      { ...input, owner: null },
      { blockProperties: true },
      'seed-authored',
      (_, id) => {
        if (reserved.has(id)) throw Error('Duplicate or reserved graph identity');
      },
    );
    const { capabilities } = node.def;
    if (
      (memberRule(node.def) &&
        !(memberRule(node.def)?.independentRoot && node.ref.id === rootId && !reserved.has(rootId))) ||
      capabilities.includes('owner.root') ||
      !(capabilities.includes('standoff.text') || capabilities.includes('composition.host'))
    )
      throw Error('Unsupported independent composition participant');
    return node;
  }
  function activate(node: Node) {
    const address = reserved.has(node.ref.id) ? Object.freeze({ owner: null, id: node.ref.id }) : node.ref;
    issued.add(address);
    reserved.add(address.id);
    active.set(address.id, { node, address, withdrawals: new Set() });
  }
  function withdraw(entry: Activation) {
    for (const release of [...entry.withdrawals]) {
      try {
        release();
      } catch {
        countFailure();
      }
    }
    entry.withdrawals.clear();
  }
  const rootId = seed.root;
  let root: Node;
  try {
    for (const block of seed.blocks) activate(admitNode(block));
    root = current(rootId).node;
    const edges = seed.edges.map((edge) => {
      const { from, to, role } = edge;
      if (role !== 'content' || Object.keys(edge).some((k) => !['from', 'to', 'role'].includes(k)))
        throw Error('Expected an ordered native content edge');
      const subject = current(from).node;
      if (!subject.def.roles.some((r) => r.name === role && r.end === 'subject' && r.kind === 'owned'))
        throw Error('Missing owned content role');
      return { from: subject.ref, to: current(to).node.ref, role };
    });
    admitInitialRelationships(edges, (ref) => current(ref.id).node);
    validateOwnershipForest(
      Array.from(active.values(), (entry) => entry.node),
      root,
    );
    for (const { node } of active.values()) bindNodeContent(node, writer);
  } catch (error) {
    writer.beginOwnerClosure();
    writer.disposeOwnerState();
    throw error;
  }

  /** Stage only touched role sequences. On replay active lookup changes during
   * installation. User cleanup runs only on the subsequent publication pass. */
  const store: AssemblyMembershipStore<Address> = {
    independentRoot: root,
    getLiveBlock: (id) => current(id).node,
    createDetachedBlock: admitNode,
    requireRetirableBlock(node) {
      if (node === root) throw Error('This composition keeps its designated root');
      if ([...node.links.outgoing.values()].some((list) => list.length))
        throw Error('Move or remove the children first');
    },
    countListenerFailure: countFailure,
    lifetime: {
      setBlockActive(node, live) {
        if (live) {
          bindNodeContent(node, writer);
          activate(node);
        } else {
          ending.add(current(node.ref.id));
          active.delete(node.ref.id);
        }
        if (node.content.kind === 'editor')
          writer.setEditorActive(node.content.editor, live, live ? current(node.ref.id).address : undefined);
      },
      publishWithdrawals() {
        for (const entry of ending) withdraw(entry);
        ending.clear();
      },
      releaseMembershipHold(node) {
        node.membershipHolds--;
        if (node.membershipHolds || active.has(node.ref.id)) return;
        node.changes.withdrawAndCloseListeners(countFailure);
        if (node.content.kind === 'editor') writer.closeInactiveEditor(node.content.editor);
      },
    },
  };

  /** Translate one eligible native intent under the writer guard. Never look
   * up a submitted target by local spelling before checking its issuer. */
  function prepareChange(command: CompositionCommand) {
    const request = { ...command };
    let plan: Assembly;
    if (request.kind === 'remove') {
      plan = { retire: [resolve(request.child).node.ref.id], place: [] };
    } else if (request.kind === 'insert' || request.kind === 'move') {
      const parent = resolve(request.parent).node,
        index = request.index;
      const placement = { parent: parent.ref.id, role: 'content', index };
      if (request.kind === 'insert') {
        // Check the caller's object before even a shallow copy can erase
        // an unexplained own field. Admission checks the detached seed again.
        profile?.admit(request.block, false);
        const block = { ...request.block };
        plan = { create: [block], place: [{ ...placement, child: block.id }] };
      } else {
        const child = resolve(request.child).node;
        if (child === root) throw Error('Cannot move the designated root');
        const prior = child.links.membership;
        if (
          prior?.parent === parent &&
          prior.role === 'content' &&
          parent.links.outgoing.get('content')?.indexOf(child.ref) === index
        )
          return;
        plan = { place: [{ ...placement, child: child.ref.id }] };
      }
    } else throw Error('Unsupported composition operation');
    return prepareOwnershipAssembly(plan, store);
  }

  /** All ordinary author operations share this graph's journal. Observer and
   * withdrawn borrows have no path to a mutable editor or unrestricted replay. */
  function borrow({
    readOnly = false,
    signal,
  }: Parameters<IndependentGraph['borrow']>[0] = {}): CompositionBorrow {
    function check() {
      requireLive();
      signal?.throwIfAborted();
    }
    function author() {
      check();
      if (readOnly) throw Error('Read-only graph borrow');
    }
    function member(ref: Address) {
      check();
      work.blockReads++;
      return resolve(ref);
    }
    /** Link one consumer to its actual membership and optional host lifetime. */
    function watch(entry: Activation, close: () => void) {
      function unregister() {
        entry.withdrawals.delete(release);
        signal?.removeEventListener('abort', release);
      }
      function release() {
        if (!entry.withdrawals.has(release)) return;
        unregister();
        try {
          close();
        } catch {
          countFailure();
        }
      }
      entry.withdrawals.add(release);
      signal?.addEventListener('abort', release, { once: true });
      return unregister;
    }
    function track(entry: Activation, unsubscribe: () => void) {
      const forget = watch(entry, unsubscribe);
      return () => {
        forget();
        unsubscribe();
      };
    }
    check();
    const principal = current(rootId);
    return Object.freeze<CompositionBorrow>({
      root: principal.address,
      readOnly,
      get revision() {
        check();
        return writer.authority.revision;
      },
      get canUndo() {
        check();
        return !readOnly && writer.authority.history.canUndo;
      },
      get canRedo() {
        check();
        return !readOnly && writer.authority.history.canRedo;
      },
      type: (ref) => member(ref).node.def.key,
      settings: (ref) => member(ref).node.settings,
      blockProperties: (ref) => member(ref).node.properties,
      targets(ref, role) {
        return (member(ref).node.links.outgoing.get(role) ?? []).map((r) => current(r.id).address);
      },
      parent(ref) {
        const link = member(ref).node.links.membership;
        return link && { parent: current(link.parent.ref.id).address, role: link.role };
      },
      segment(id) {
        check();
        return writer.authority.semantics.segment(id);
      },
      editor(ref) {
        const entry = member(ref),
          content = entry.node.content;
        if (content.kind !== 'editor') throw Error('No Text editor for this Block');
        return createOccurrenceEditorPort(
          content.editor,
          () => {
            member(ref);
          },
          (release) => watch(entry, release),
          () => {},
          () => {},
          readOnly || profile?.captureCommand,
        );
      },
      dispatch(command, revision) {
        author();
        // The discriminator is data. Never execute a command getter to
        // choose between replay and admission outside the writer guard.
        const kind = Object.getOwnPropertyDescriptor(command, 'kind')?.value;
        if (typeof kind !== 'string') throw Error('Expected an explicit composition operation');
        if (kind === 'undo' || kind === 'redo') {
          author();
          return writer.authority.replay(kind, revision);
        }
        return writer.commitStructuralEdit(
          revision,
          () => prepareChange(command),
          undefined,
          undefined,
          author,
        );
      },
      subscribeStructure(ref, receive, fail) {
        const entry = member(ref);
        return track(entry, entry.node.changes.registerListener(receive, undefined, fail));
      },
      subscribe(receive, fail) {
        check();
        return track(principal, writer.authority.subscribeOwner('revision', receive, undefined, fail));
      },
      onClose(ref, close) {
        return watch(member(ref), close);
      },
    });
  }
  const lifetime = Object.freeze<IndependentGraph>({
    borrow,
    work: () => ({ ...work }),
    dispose() {
      if (closed) return;
      if (writer.busy) throw Error('Cannot dispose during graph admission or publication');
      closed = true;
      writer.beginOwnerClosure();
      for (const entry of active.values()) withdraw(entry);
      writer.disposeOwnerState();
      active.clear();
      reserved.clear();
    },
  });

  /** Author the root descriptor at the graph revision. The normal revision
   * notification covers edit and replay. Equal changes need no extra entry. */
  function changeRoot(command: BlockPropertyCommand, revision: number) {
    requireLive();
    return writer.commitComponentEdit(revision, () => {
      const after = prepareBlockPropertyChange(
        registry,
        root.def.capabilities,
        'entity',
        root.properties,
        command,
      );
      return after === root.properties ? undefined : prepareDescriptorReplay(root, after, countFailure);
    });
  }

  /** Read one complete active image on explicit submission. Cross-check every
   * role, reverse membership and native mark against the writer catalogue.
   * Inactive replay holds are outside the authored image. No provider is
   * allowed to substitute a partially visible read. */
  function capture(revision: number) {
    function verify() {
      requireLive();
      if (writer.busy || writer.authority.revision !== revision) throw Error('Draft changed during capture');
    }
    verify();
    if (!profile) throw Error('No closed profile');
    const records: CompositionSeed[] = [];
    const edges: { from: string; to: string; role: string }[] = [];
    const marks = new Map<number, { block: string; mark: import('../sdk.ts').PropertySegmentSnapshot }>();
    const seen = new Set<string>();
    function visit(node: Node) {
      const id = node.ref.id;
      if (seen.has(id) || current(id).node !== node) throw Error('Repeated or inactive member ' + id);
      seen.add(id);
      const record: CompositionSeed = {
        id,
        type: node.def.key,
        settings: node.settings,
        properties: node.properties,
        ...(node.content.kind === 'editor' ? { text: node.content.editor.read() } : {}),
      };
      profile!.admit(record, node === root);
      records.push(Object.freeze(record));
      if (node.content.kind === 'editor')
        for (const mark of node.content.editor.marks()) {
          if (marks.has(mark.segment)) throw Error('Duplicate Segment ' + mark.segment);
          marks.set(mark.segment, { block: id, mark });
        }
      for (const [role, refs] of node.links.outgoing) {
        if (role !== 'content') throw Error('Unsupported role ' + role);
        refs.forEach((ref) => {
          const child = current(ref.id).node;
          if (
            child.ref !== ref ||
            child.links.membership?.parent !== node ||
            child.links.membership.role !== role
          )
            throw Error('Invalid content endpoint ' + ref.id);
          edges.push(Object.freeze({ from: id, to: ref.id, role }));
          visit(child);
        });
      }
    }
    visit(root);
    if (seen.size !== active.size || root.links.membership) throw Error('Incomplete membership inventory');
    const properties = writer.authority.semantics.properties();
    for (const header of properties) {
      for (const part of header.segments) {
        const found = marks.get(part.id);
        if (
          !found ||
          found.block !== part.block ||
          found.mark.id !== header.id ||
          found.mark.type !== header.type ||
          part.anchor.kind !== 'range' ||
          found.mark.start !== part.anchor.start ||
          found.mark.end !== part.anchor.end
        )
          throw Error('Segment or anchor mismatch ' + part.id);
        marks.delete(part.id);
        Object.freeze(part.anchor);
        Object.freeze(part);
      }
      Object.freeze(header.owner);
      Object.freeze(header.meta);
      Object.freeze(header.segments);
      Object.freeze(header);
    }
    if (marks.size) throw Error('Incomplete mark inventory');
    verify();
    return Object.freeze({
      root: rootId,
      blocks: Object.freeze(records),
      edges: Object.freeze(edges),
      properties: Object.freeze(properties),
    });
  }
  return { lifetime, changeRoot, capture };
}
