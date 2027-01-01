/** Admit a graph of typed Blocks and expose its live Runtime. The graph owns
 * identity, settings and ordered relationships. Each owner’s DocumentWriter owns
 * transaction authority and history, even with no text. Initial admission checks the complete graph. Later structural
 * commands stage their affected memberships and replay them through the writer.
 *
 * Glossary
 * [Document owner](../../ontology/glossary.md#term-owner) — The scope used to resolve local Block IDs and locate the writer, revision and history of that Document.
 * [Relationship role](../../ontology/glossary.md#term-role) — The declaration governing one end of a named edge.
 * [Capability](../../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
 * [Placement](../../ontology/glossary.md#term-placement) — In the Chrysalis structural writer, a child membership at an index in a parent’s ordered role.
 * [Admission](../../ontology/glossary.md#term-admission) — The boundary at which an owner checks a requested change or declaration against its current constraints.
 * [Structural assembly](../../ontology/glossary.md#term-assembly) — A plan that may create, place or retire Blocks together.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — One appearance of a Block or passage in a particular presentation.
 */
import { takePassage, type PassageImage } from './retained-passage.ts';
import { proveDependentImage, proveDependentSet, minimumAtRoot, captureAssemblyForProof, proveAssemblyReferences, proveLocalRecord, proveMemberEnds, memberRule,
 takeInstallation, losePart, requireNoRemainingReferences, type ReferenceStage } from './local-references.ts';
import type {
  Assembly,
  BlockAddress,
  BlockAdmissionRecord,
  BlockAdoptionReceipt,
  IndependentBlock,
  IndependentBlockRecord,
  BlockPropertyDescriptor,
  Graph,
  Ref,
  Registry,
  Role,
  Runtime,
  RuntimeAdmissionBaseline,
} from '../sdk.ts';
import {
  admitBlockProperties,
  prepareBlockPropertyChange,
  emptyBlockProperties,
} from './block-properties.ts';
import type { OwnerComponentEdit, RelationshipEdit } from './document-edit.ts';
import { requireCompatibleRole, type GraphNode } from './graph-node.ts';
import { prepareOwnershipMove } from './ownership-move.ts';
import { prepareOwnershipAssembly, type AssemblyMembershipStore } from './structure.ts';
import { createRuntimeCounters } from './runtime-counters.ts';
import { Channel } from './subscriptions.ts';
import { DocumentWriter } from './document.ts';

// Configuration crosses the graph boundary as Mutable JSON. Freeze once at admission.
function cloneAndFreezeSettings(value: Readonly<Record<string, unknown>> = {}) {
  /** Freeze the detached JSON tree bottom-up, including nested arrays, before returning settings to callers. */
  function freezeDescendants(item: unknown) {
    if (item && typeof item === 'object') {
      for (const child of Object.values(item)) {
        freezeDescendants(child);
      }
      Object.freeze(item);
    }
  }
  const copy: unknown = JSON.parse(JSON.stringify(value));
  // Check the detached JSON shape. A caller-provided toJSON can change the
  // root representation, and the persistence schema requires an object payload.
  if (copy === null || typeof copy !== 'object' || Array.isArray(copy)) {
    throw Error('Block settings must be a JSON object');
  }
  freezeDescendants(copy);
  return copy as Readonly<Record<string, unknown>>;
}
/** Keep only admitted images and the node in reversible history. The property
 * listener sees the new revision after all owner state is coherent. History
 * charges the serialized sizes of both images, including their array structure. */
export function prepareDescriptorReplay<A extends BlockAddress>(
  node: GraphNode<A>,
  after: readonly BlockPropertyDescriptor[],
  countListenerFailure: () => void,
): OwnerComponentEdit {
  const before = node.properties;
  function installDescriptors(image: readonly BlockPropertyDescriptor[], revision: number) {
    node.properties = image;
    node.propertyRevision = revision;
  }
  return {
    retainedUnits: JSON.stringify(before).length + JSON.stringify(after).length,
    install: (revision) => installDescriptors(after, revision),
    restore: (revision) => installDescriptors(before, revision),
    publish: (revision) =>
      node.propertyChanges?.notifyEligibleListeners(revision, () => {}, countListenerFailure),
  };
}
/** Encode both strings as a JSON tuple so owner and local ID can themselves contain delimiters. */
function encodeBlockIdentity(owner: string, id: string) {
  return JSON.stringify([owner, id]);
}
/** Charge the matching endpoint during initial admission, rejecting its maximum immediately. Minimums require the completed graph. */
function countAdmittedRoleEndpoint<A extends BlockAddress>(
  node: GraphNode<A>,
  end: Role['end'],
  name: string,
  peer: GraphNode<A>,
) {
  const rule = requireCompatibleRole(node, end, name, peer);
  const count = (node.links.counts.get(rule) ?? 0) + 1;
  if (count > rule.max) {
    throw Error('role maximum: ' + name);
  }
  node.links.counts.set(rule, count);
  return rule;
}
/** After all edges exist, require minimum role counts and a single-parent chain ending at a declared root. Memoize verified ancestry across starts. */
export function validateOwnershipForest<A extends BlockAddress>(
  nodes: Iterable<GraphNode<A>>,
  designated?: GraphNode<A>,
) {
  const verifiedAncestors = new Set<GraphNode<A>>();
  for (const node of nodes) {
    for (const rule of node.def.roles) {
      const count = node.links.counts.get(rule) ?? 0;
      const independent = node === designated && !node.links.membership;
      if (count < minimumAtRoot(node.def, rule, independent, count)) {
        throw Error('missing role: ' + rule.name);
      }
    }
    // An independently admitted component designates its actual root once.
    // Owned runtimes still require each unparented node to declare owner.root.
    const root = designated ? node === designated : node.def.capabilities.includes('owner.root');
    if (root === Boolean(node.links.membership)) {
      throw Error('invalid ownership root');
    }
    const path = new Set<GraphNode<A>>();
    for (
      let cursor: GraphNode<A> | undefined = node;
      cursor && !verifiedAncestors.has(cursor);
      cursor = cursor.links.membership?.parent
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
export function admitInitialRelationships<A extends BlockAddress>(
  edges: readonly { from: A; to: A; role: string }[],
  requireActiveNode: (ref: A) => GraphNode<A>,
) {
  for (const edge of edges) {
    const role = edge.role;
    const from = requireActiveNode(edge.from);
    const to = requireActiveNode(edge.to);
    const subject = countAdmittedRoleEndpoint(from, 'subject', role, to);
    const object = countAdmittedRoleEndpoint(to, 'object', role, from);
    if (subject.kind !== object.kind) {
      throw Error('relationship kind mismatch');
    }
    if (subject.kind === 'owned') {
      proveMemberEnds(from,subject,to);
      if (from.ref.owner !== to.ref.owner || to.links.membership) {
        throw Error('invalid owned edge');
      }
      to.links.membership = { parent: from, role };
    }
    const targets = from.links.outgoing.get(role) ?? [];
    targets.push(to.ref);
    from.links.outgoing.set(role, targets);
  }
}
/** Cold restoration preserves supplied revisions and marks. Live admission uses a detached seed. */
type BlockAdmission = 'restore' | 'create' | 'seed-authored';

/** Validate one typed record and return an unlinked node. The caller owns
 * the address policy and binds any admitted text to its writer afterward. */
export function buildDetachedNode<Owner extends string | null>(
  registry: import('../sdk.ts').InstalledVocabulary,
  block: Omit<BlockAdmissionRecord, 'owner'> & { readonly owner: Owner },
  baseline: RuntimeAdmissionBaseline,
  admission: BlockAdmission,
  requireAddress: (owner: Owner, id: string) => void,
): GraphNode<BlockAddress<Owner>> {
  const { owner, id, type, text, marks, contentRevision, relationshipRevision } = block;
  const definition = registry.block(type);
  if (typeof id !== 'string' || !id) throw Error('invalid or duplicate identity');
  requireAddress(owner, id);
  // Restored marks and component clocks describe an existing resource. A dynamic
  // creation starts with the requested text; later Property changes use its writer.
  const hasText = definition.capabilities.includes('standoff.text');
  if (hasText ? typeof text !== 'string' || !text.isWellFormed() : text !== undefined) {
    throw Error('invalid text component');
  }
  if (marks !== undefined && (admission !== 'restore' || !hasText || !Array.isArray(marks))) {
    throw Error('marks require a restored text component');
  }
  for (const revision of [contentRevision, relationshipRevision]) {
    if (
      revision !== undefined &&
      (admission !== 'restore' ||
        !Number.isSafeInteger(revision) ||
        revision < 0 ||
        revision > (baseline.revision ?? 0))
    ) {
      throw Error('invalid restored Block revision');
    }
  }
  if (!hasText && contentRevision !== undefined) throw Error('content revision requires text');
  const descriptors = block.properties;
  if (admission === 'create' && descriptors !== undefined)
    throw Error('Author Block Properties through the Document edit authority after creation');
  if (!baseline.blockProperties && descriptors?.length) throw Error('Block Properties disabled');
  const settings = cloneAndFreezeSettings(block.settings);
  // Mutable JSON stores editable text at data.text. A second setting with that
  // name could pass core admission and then disappear when the editor saves.
  if (hasText && Object.hasOwn(settings, 'text')) {
    throw Error('Text Block settings reserve text for editable content');
  }
  if (definition.validateData && definition.validateData(settings) !== true) {
    throw Error('Block data rejected by ' + definition.key + ' (invalid settings)');
  }
  return {
    ref: Object.freeze({ owner, id }),
    def: definition,
    content:
      text === undefined
        ? { kind: 'structural' }
        : { kind: 'seed', text, marks, revision: contentRevision },
    relationshipRevision,
    properties:
      descriptors === undefined
        ? emptyBlockProperties
        : admitBlockProperties(registry, definition.capabilities, 'entity', descriptors),
    membershipHolds: 0,
    settings,
    changes: new Channel(),
    links: { outgoing: new Map(), counts: new Map() },
  };
}

/** Transfer an admitted text seed to its writer. The bound port survives reversible
 * retirement. Assembly seeds cannot carry marks or restored revision numbers, so their
 * remaining binding work is internal TextBuffer allocation with validated scalar input. */
export function bindNodeContent<Address extends BlockAddress>(node: GraphNode<Address>, writer: DocumentWriter<string | null>) {
  const content = node.content;
  if (content.kind === 'seed') {
    const editor = writer.bindTextBlockEditor(
      node.ref,
      content.text,
      content.marks,
      content.revision,
    );
    node.content = { kind: 'editor', editor };
    return editor;
  }
}

/** The SDK alone can lend a source handle that names an actual live individual. */
interface IndependentAcquisition {
  /** The same identity-bearing node that a receiving graph will install. */
  readonly node: GraphNode<BlockAddress>;
  /** Single semantic writer without a Document scope. */
  readonly writer: DocumentWriter<null>;
  /** Exact admitted vocabulary, including the annotation policies used by this writer. */
  readonly registry: Registry;
  /** Commit the new address and seal old ports without running observer code. */
  commitAdoption(reference: Ref): void;
}
const independentAcquisitions = new WeakMap<IndependentBlock, IndependentAcquisition>();

/** Admit an ordinary singleton from typed JSON, using its installed provider. The
 * caller receives the independent authority. Mandatory peers and owner-root types
 * cannot enter this single-Block path. No host, lookup registry for individuals or
 * Document is created.
 *
 * Pseudocode
 * Resolve the Block’s installed type and check it can stand on its own.
 * Give the Block a private writer and bind a text editor if its type supplies text.
 * Example: a standalone paragraph can be edited through this handle before it belongs to a Document.
 * When adoption succeeds, the same handle reports the new address and its old writer is sealed.
 */
/* <site id="graph.admit-independent-block" contributes="assertion:IndependentBlockNativeSemantics"/> */
export function createIndependentBlock(registry: Registry, record: IndependentBlockRecord): IndependentBlock {
  const node = buildDetachedNode(registry, record, { blockProperties: true }, 'seed-authored', owner => {
    if (owner !== null) throw Error('An independent Block requires a null owner');
  });
  if (node.def.capabilities.includes('owner.root')) throw Error('Expected an ordinary Block typology');
  for (const role of node.def.roles) {
    if (role.min > 0) throw Error('missing role: ' + role.name);
  }
  const { work, detail } = createRuntimeCounters();
  const writer = new DocumentWriter(null, registry, work, detail, {});
  let editor = bindNodeContent(node, writer);
  let reference: BlockAddress = node.ref;
  /** Borrow only this still-independent writer. Prior returned ports consult its seal. */
  function requireIndependentWriter() {
    const acquisition = independentAcquisitions.get(block);
    if (!acquisition) throw Error('Independent authority retired');
    return acquisition.writer;
  }
  const block = Object.freeze<IndependentBlock>({
    get reference() { return reference; },
    type: node.def.key,
    get revision() { return requireIndependentWriter().authority.revision; },
    get editor() {
      requireIndependentWriter();
      return editor;
    },
    get blockProperties() {
      requireIndependentWriter();
      return node.properties;
    },
    get semantics() { return requireIndependentWriter().authority.semantics; },
    dispose() {
      const authority = independentAcquisitions.get(block)?.writer;
      if (!authority) return;
      if (authority.busy) throw Error('cannot dispose during admission or publication');
      independentAcquisitions.delete(block);
      editor = undefined;
      authority.beginOwnerClosure();
      authority.disposeOwnerState();
    },
  });
  independentAcquisitions.set(block, {
    node,
    writer,
    registry,
    commitAdoption(newReference) {
      writer.beginOwnerClosure();
      reference = newReference;
      independentAcquisitions.delete(block);
      editor = undefined;
    },
  });
  return block;
}

/** Reserve the transfer's one irreversible authority transition for first installation.
 * Later owner-local Undo and Redo replay membership alone. Drop the source closure
 * before the Document journal retains the relationship edit. */
function bindOneWayTransferToMembership(relationship: RelationshipEdit, transfer: () => void): RelationshipEdit {
  let pending: (() => void) | undefined = transfer;
  return {
    ...relationship,
    installMembershipChange() {
      const commit = pending;
      pending = undefined;
      commit?.();
      relationship.installMembershipChange();
    },
  };
}

/** Admit identities, then edges, then ownership invariants before binding editors. Return the frozen runtime only when those stages succeed.
 *
 * Pseudocode
 * Admit all Block identities first, so an edge can name a Block that appears later in the input.
 * Resolve edges and check the ownership forest before binding editors to their owners.
 * Reserve restored mark and segment IDs, then restore their authored membership.
 * Return the runtime only after lookup, editing and relationships can read the coherent graph.
 */
export function createRuntime(
  registry: Registry,
  graph: Graph,
  options: RuntimeAdmissionBaseline = {},
): Runtime {
  // SDK input can have accessors. Every owner and restored component must be
  // checked against the same captured values before any provider callback runs.
  const baseline: RuntimeAdmissionBaseline = {
    revision: options.revision,
    unsaved: options.unsaved,
    historyLimit: options.historyLimit,
    semanticAuthoring: options.semanticAuthoring,
    blockProperties: options.blockProperties ?? true,
  };
  // Active membership controls lookup. Retirement removes only this entry.
  const nodes = new Map<string, GraphNode>();
  // Every admitted root establishes one writer. Optional text editors borrow its authority.
  const writers = new Map<string, DocumentWriter>();
  // First admission reserves the ID and its enumeration rank until disposal.
  const admittedIds = new Map<string, number>();
  const { work, detail } = createRuntimeCounters();
  let closed = false;
  /** Resolve a currently active owner/local pair and charge one graph lookup. Retired and unknown IDs are unavailable. */
  /* <site id="graph.resolve-active-block" contributes="concept:OwnerQualifiedIdentity"/> */
  function requireActiveNode(ref: Ref) {
    // A caller can supply getters which close the runtime or fault this owner.
    // Capture their values before the final lifetime check; encode only primitives.
    const { owner, id } = ref;
    if (closed) {
      throw Error('disposed runtime');
    }
    work.blockReads++;
    if (typeof owner !== 'string' || typeof id !== 'string') throw Error('invalid Block reference');
    writers.get(owner)?.assertReadable();
    const node = nodes.get(encodeBlockIdentity(owner, id));
    if (!node) {
      throw Error('unknown block');
    }
    return node;
  }
  /** Admit a Block in this graph's owned address space before installing its relationships. */
  function buildDetachedOwnedNode(block: BlockAdmissionRecord, admission: BlockAdmission) {
    return buildDetachedNode(registry, block, baseline, admission, (owner, id) => {
      if (typeof owner !== 'string' || !owner || admittedIds.has(encodeBlockIdentity(owner, id))) {
        throw Error('invalid or duplicate identity');
      }
    });
  }
  /** Restore nodes before resolving edges so a reference can target a later record.
   * Root admission establishes the writer independently of node order or text capability. */
  function admitInitialBlocks() {
    for (const block of graph.blocks) {
      const node = buildDetachedOwnedNode(block, 'restore');
      if (node.def.capabilities.includes('owner.root')) {
        if (writers.has(node.ref.owner)) {
          throw Error('duplicate owner root');
        }
        writers.set(
          node.ref.owner,
          new DocumentWriter(node.ref.owner, registry, work, detail, baseline,
            id=>requireActiveNode({owner:node.ref.owner,id}).def.key),
        );
      }
      activateNodeIdentity(node);
    }
  }
  /** Restore this node to live lookup. History retains the node and its Ref.
   * The reservation prevents ID reuse and preserves its original save order. */
  function activateNodeIdentity(node: GraphNode) {
    const identity = encodeBlockIdentity(node.ref.owner, node.ref.id);
    nodes.set(identity, node);
    if (!admittedIds.has(identity)) {
      admittedIds.set(identity, admittedIds.size);
    }
  }
  /** Charge one throwing receiver, failure callback or close callback across runtime-owned channels. */
  function countListenerFailure() {
    work.listenerFailures++;
  }

  /** Installation toggles live lookup and the writer's matching text capability together.
   * A first activation reserves the original enumeration slot; replay reuses it. */
  function setBlockActive(node: GraphNode, active: boolean) {
    const writer = writers.get(node.ref.owner)!;
    if (active) {
      bindNodeContent(node, writer);
      activateNodeIdentity(node);
    } else {
      nodes.delete(encodeBlockIdentity(node.ref.owner, node.ref.id));
    }
    if (node.content.kind === 'editor') writer.setEditorActive(node.content.editor, active);
  }
  /** One retained entry lost its ability to revive this node. Withdraw an inactive
   * node's structural subscriptions and close its editor after the final hold. */
  function releaseMembershipHold(node: GraphNode) {
    node.membershipHolds--;
    if (node.membershipHolds || nodes.has(encodeBlockIdentity(node.ref.owner, node.ref.id))) return;
    node.changes.withdrawAndCloseListeners(countListenerFailure);
    node.propertyChanges?.withdrawAndCloseListeners(countListenerFailure);
    if (node.content.kind === 'editor') {
      writers.get(node.ref.owner)!.closeInactiveEditor(node.content.editor);
    }
  }
  const lifetime = { setBlockActive, releaseMembershipHold };
  /** Resolve a structural command's root once, then use its admitted owner for every
   * local lookup. An arbitrary child cannot initiate root-only topology mutations. */
  function requireOwnerRoot(ref: Ref) {
    const node = requireActiveNode(ref);
    if (!node.def.capabilities.includes('owner.root')) throw Error('expected owner root');
    return node;
  }

  /** Resolve the optional bound capability in one live lookup for command routing.
   * An unknown or inactive target fails before the capability is inspected. */
  function editorIfAvailable(ref: Ref) {
    const content = requireActiveNode(ref).content;
    return content.kind === 'editor' ? content.editor : undefined;
  }

  /** Stage topology against one Document's real active nodes and writer. Creation
   * and adoption share role, ancestry, placement, replay and retirement admission. */
  function prepareDocumentMemberships(
    owner: string,
    writer: DocumentWriter,
    plan: import('../sdk.ts').Assembly,
    createDetachedBlock: AssemblyMembershipStore['createDetachedBlock'],
    options: { truncated?: GraphNode; adopted?: GraphNode; references?: ReferenceStage; fixedChild?: PassageImage } = {},
  ) {
    return prepareOwnershipAssembly(plan, {
      getLiveBlock: id => requireActiveNode({ owner, id }),
      createDetachedBlock,
      requireRetirableBlock(node) {
        if (options.fixedChild) requireNoRemainingReferences(node, requireActiveNode, plan);
        const rule=memberRule(node.def);
        if (rule && options.references?.intent.kind !== 'remove') {
          proveDependentImage(node, options.references?.guarded, 'retire');
          if (rule.authoring?.confirmedClosure || rule.authoring?.restoreOnly)
            throw Error('Protected target requires confirmation');
          if (rule.use && writer.authority.semantics.headers(rule.use).some(h => h.value === node.ref.id))
            throw Error('A use still targets this member');
          if (rule.referenced) requireNoRemainingReferences(node, requireActiveNode, plan);
        }
        if (node.content.kind !== 'editor') return;
        const hits = writer.authority.semantics.query(node.ref.id, { kind: 'block' });
        for(const {header,segment} of hits){
          if(header.owner.kind!=='document') continue;
          const stage=options.references;
          if(!stage || stage.intent.kind==='first')
            throw Error('Move or remove the Document-owned segments before retiring this Block');
          losePart(stage,node.ref.id,header.id,segment.id);
        }
      },
      lifetime,
      countListenerFailure,
    }, options);
  }

  admitInitialBlocks();
  admitInitialRelationships(graph.edges, requireActiveNode);
  validateOwnershipForest(nodes.values());
  for(const node of nodes.values())proveLocalRecord(node,requireActiveNode);
  for (const node of nodes.values()) bindNodeContent(node, writers.get(node.ref.owner)!);
  const standoff = graph.standoff ?? [];
  for (const property of standoff) {
    const writer = writers.get(property.document);
    if (!writer) throw Error('Unknown semantic Document');
    writer.reserveRestoredIdentity(property.id);
    for (const segment of property.segments) writer.reserveRestoredIdentity(segment.id);
  }
  for (const property of standoff)
    writers.get(property.document)!.restoreSemanticProperty(property);
  for (const writer of writers.values()) {
    writer.releaseRestoredIdChecks();
  }
  return Object.freeze<Runtime>({
    type: (ref) => requireActiveNode(ref).def.key,
    targets: (ref, name) => [...(requireActiveNode(ref).links.outgoing.get(name) ?? [])],
    parent(ref) {
      const membership = requireActiveNode(ref).links.membership;
      return membership && { parent: membership.parent.ref, role: membership.role };
    },
    settings(ref) {
      return requireActiveNode(ref).settings;
    },
    blockPropertiesEnabled: baseline.blockProperties!,
    blockProperties: (ref) => requireActiveNode(ref).properties,
    blockPropertyRevision: (ref) => requireActiveNode(ref).propertyRevision,
    subscribeBlockProperties(ref, changed, failed, closed) {
      const node = requireActiveNode(ref);
      node.propertyChanges ??= new Channel();
      return node.propertyChanges.registerListener(changed, closed, failed);
    },
    changeBlockProperty(ref, command, revision, admit) {
      const node = requireActiveNode(ref);
      if (!baseline.blockProperties) throw Error('Block Properties disabled');
      return writers.get(node.ref.owner)!.commitComponentEdit(
        revision,
        () => {
          const after = prepareBlockPropertyChange(
            registry,
            node.def.capabilities,
            'entity',
            node.properties,
            command,
          );
          if(memberRule(node.def)?.references){
            proveDependentSet(node,command,after);
            proveLocalRecord(node,requireActiveNode,after);
            if (after !== node.properties && memberRule(node.def)?.authoring?.restoreOnly)
              throw Error('Reference descriptor editing is unavailable');
          }
          return after === node.properties
            ? undefined
            : prepareDescriptorReplay(node, after, countListenerFailure);
        },
        admit,
      );
    },
    relationshipRevision: (ref) => requireActiveNode(ref).relationshipRevision,
    subscribeStructure(ref, receive, fail, close) {
      return requireActiveNode(ref).changes.registerListener(receive, close, fail);
    },
    editorRevision(ref) {
      const node = requireActiveNode(ref);
      return node.content.kind === 'editor'
        ? writers.get(node.ref.owner)!.getEditorRevision(node.content.editor)
        : undefined;
    },
    documentAuthority(ref) {
      return writers.get(requireActiveNode(ref).ref.owner)!.authority;
    },
    /** Enumerate active references in original admission order, including reactivated members. This is a full enumeration. */
    members(owner) {
      if (closed) {
        throw Error('disposed runtime');
      }
      writers.get(owner)?.assertReadable();
      return Array.from(nodes.values(), (node) => node.ref)
        .filter((ref) => ref.owner === owner)
        .sort(
          (left, right) =>
            admittedIds.get(encodeBlockIdentity(left.owner, left.id))! -
            admittedIds.get(encodeBlockIdentity(right.owner, right.id))!,
        );
    },
    /** Route an owner-relative plan through its writer. Structural history retains node identity, including editors that will reactivate on replay.
     *
     * Pseudocode
     * Use the root’s writer to stage the placements and any accompanying text and annotations.
     * For a split, bind the new right-hand editor only to the exact suffix of the left Block.
     * Commit against the caller’s revision and return whether anything changed.
     * If admission fails, close staged editors that never entered the live graph.
     */
    assemble(root, request, revision, origin, admit) {
      const ownerRoot = requireOwnerRoot(root);
      const { owner } = ownerRoot.ref;
      const writer = writers.get(owner)!;
      let truncatedBlock: GraphNode | undefined;
      let destinationId: string | undefined;
      let destination: GraphNode | undefined;
      // Detached text editors participate only after the complete assembly is admitted.
      const authoredEditors = new Map<string, import('../sdk.ts').Editor>();
      let passage: PassageImage | undefined;
      let plan: Assembly;
      function prepareTruncation() {
        // This is the writer's first guarded plan read. In particular a
        // getter cannot re-enter the writer before reference admission.
        plan = captureAssemblyForProof(request);
        const truncate = plan.truncate;
        if (truncate && plan.standoff) throw Error('Cannot seed authored Standoff during a split');
        if (!truncate) return;
        const { block, at, toNewBlock } = truncate;
        truncatedBlock = requireActiveNode({ owner, id: block });
        if (truncatedBlock.content.kind !== 'editor') throw Error('truncate requires a text Block');
        destinationId = toNewBlock;
        if (toNewBlock !== undefined && (typeof toNewBlock !== 'string' || !toNewBlock)) {
          throw Error('Invalid split destination');
        }
        return {
          editor: truncatedBlock.content.editor,
          at,
          prepareSplitDestination: toNewBlock === undefined ? undefined : prepareSplitDestination,
        };
      }
      /** Bind only the named new text seed after successful structural staging.
       * The node stays outside live lookup until graph installation. The writer
       * receives the exact destination state for preparing segment arrivals. */
      function prepareSplitDestination(suffix: string) {
        if (destination?.content.kind !== 'seed' || destination.content.text !== suffix) {
          throw Error('Split destination must be a new Text Block containing the exact suffix');
        }
        const editor = writer.bindTextBlockEditor(destination.ref, suffix);
        destination.content = { kind: 'editor', editor };
        writer.setEditorActive(editor, false);
        return editor;
      }
      let references: ReferenceStage|undefined;
      function prepareMemberships() {
        references=proveAssemblyReferences(plan,ownerRoot,registry,requireActiveNode,
          writer.authority.semantics);
        return prepareDocumentMemberships(owner, writer, plan, block => {
          const node = buildDetachedOwnedNode({ ...block, owner }, plan.standoff ? 'seed-authored' : 'create');
          proveDependentImage(node, references?.guarded, 'create');
          if (node.ref.id === destinationId) destination = node;
          if (plan.standoff?.length && node.content.kind === 'seed') {
            if (authoredEditors.has(node.ref.id)) throw Error('Duplicate new Text Block');
            const editor = bindNodeContent(node, writer)!;
            writer.setEditorActive(editor, false);
            authoredEditors.set(node.ref.id, editor);
          }
          return node;
        }, { truncated: truncatedBlock, references, fixedChild: passage });
      }
      try {
        // The private provider image names exactly one fixed edge. Rebuild it
        // under the owner guard before giving that edge to the structural planner.
        const readPassage = takePassage(request);
        if (readPassage) {
          return writer.commitRetainedPassage(revision, () => {
            passage = readPassage();
            plan = passage.plan;
            const relationship = passage.effect.kind === 'copy' ? undefined : prepareMemberships();
            if (references) throw Error('Mixed passage intent');
            return { passage, relationship, staged: authoredEditors.get(passage.fragment) };
          }, origin, admit);
        }
        return writer.commitStructuralEdit(
          revision,
          prepareMemberships,
          prepareTruncation,
          origin,
          admit,
          () => {
            // Only the protected mixed placement can add one active source
            // to the new Text participants. Both enter one semantic patch.
            if (references?.joint && references.first)
              return writer.prepareAssemblyStandoff(
                plan.standoff ?? [], id => authoredEditors.get(id), undefined, references.first,
              );
            if(references?.first || references?.lost) return writer.prepareReferencePatch(references);
            if(plan.standoff) return writer.prepareAssemblyStandoff(plan.standoff,id=>authoredEditors.get(id));
          },
          takeInstallation(request),
        );
      } finally {
        for (const editor of authoredEditors.values()) writer.closeInactiveEditor(editor);
        // A rejected split has no history hold. Successful installation made
        // the new editor active and this release is then a no-op.
        if (destination?.content.kind === 'editor')
          writer.closeInactiveEditor(destination.content.editor);
      }
    },
    /** Offer the same independent node to a Document. Guard both revisions
     * while preparing its topology and Block-owned Standoff. A final receiving
     * refusal leaves the original writer and all its handles intact.
     *
     * Pseudocode
     * Hold both expected revisions while preparing the Block’s receiving address, placement and marks.
     * If the receiving Document refuses, restore the source node’s address and leave its old ports usable.
     * Once admitted, seal the source before any receiving listener sees the Block. Publish the new address
     *   and return a receipt mapping old Standoff handles to their receiving handles.
     * Example: undoing placement can remove the adopted paragraph from the Document. It stays under
     *   the receiving writer’s authority and can reappear on redo.
     */
    /* <site id="graph.adopt-independent-block" contributes="assertion:OneWayIndependentBlockAdoption"/> */
    adoptIndependentBlock(root, block, placement, versions, admit) {
      const { parent, role, index } = placement;
      const { sourceRevision, targetRevision } = versions;
      const destination = requireOwnerRoot(root);
      if (!destination.def.capabilities.includes('document')) throw Error('Expected a receiving Document');
      const source = independentAcquisitions.get(block);
      if (!source) throw Error('Independent authority retired');
      const { node, writer: sourceWriter } = source;
      if (registry !== source.registry) throw Error('Adoption requires the same installed vocabulary');
      if (!baseline.blockProperties && node.properties.length) throw Error('Block Properties disabled');
      const { owner } = destination.ref;
      const originalRef = node.ref;
      const originalContent = node.content;
      const reference = Object.freeze({ owner, id: originalRef.id });
      const writer = writers.get(owner)!;
      let adopted = false;
      try {
        return sourceWriter.runIndependentTransferAtRevision(sourceRevision, () => {
          const properties = originalContent.kind === 'editor' ? sourceWriter.authority.semantics.properties() : [];
          const text = originalContent.kind === 'editor' ? originalContent.editor.read() : undefined;
          const standoff: Array<BlockAdoptionReceipt['standoff'][number]> = [];
          let receivingEditor: import('../sdk.ts').Editor | undefined;
          try {
            const receipt = writer.commitStructuralEdit(targetRevision, () => {
              if (admittedIds.has(encodeBlockIdentity(owner, reference.id))) {
                throw Error('Destination Block ID already reserved');
              }
              // Only the receiving transaction sees this staged address. The
              // independent handle still reports its prior address until publication.
              node.ref = reference;
              node.content = text === undefined ? { kind: 'structural' } : { kind: 'seed', text };
              // The staged address is owned and there is no independent editor
              // in the staged node. The receiver can now plan ordinary membership.
              const receivingNode = node as GraphNode;
              const plan = { place: [{ child: reference.id, parent, role, index }] };
              const relationship = prepareDocumentMemberships(owner, writer, plan, () => {
                throw Error('Adoption cannot create another Block');
              }, { adopted: receivingNode })!;
              receivingEditor = bindNodeContent(receivingNode, writer);
              if (receivingEditor) writer.setEditorActive(receivingEditor, false);
              return bindOneWayTransferToMembership(relationship, () => {
                source.commitAdoption(reference);
                adopted = true;
              });
            }, undefined, undefined, admit, properties.length ? () => writer.prepareAssemblyStandoff(
              properties,
              () => receivingEditor,
              (id, segments) => {
                const oldProperty = properties[standoff.length];
                standoff.push(Object.freeze({
                  from: oldProperty.id, to: id,
                  segments: Object.freeze(segments.map((segment, offset) =>
                    Object.freeze({ from: oldProperty.segments[offset].id, to: segment.id }))),
                }));
              },
            ) : undefined);
            return Object.freeze({ ...receipt, block, reference, standoff: Object.freeze(standoff) });
          } finally {
            if (!adopted) {
              node.ref = originalRef;
              node.content = originalContent;
            }
            if (receivingEditor) writer.closeInactiveEditor(receivingEditor);
          }
        });
      } finally {
        // Notify old subscribers only after the receiving writer has finalised
        // publication. It sealed their acquisition before its first observer.
        if (adopted) sourceWriter.disposeOwnerState();
      }
    },
    /** Validate one move against the post-detachment destination index and net endpoint counts. The writer consumes the reversible installer. The caller receives the owner revision and whether the move changed it. */
    move(root, args, revision) {
      const { owner } = requireOwnerRoot(root).ref;
      const writer = writers.get(owner)!;
      return writer.commitStructuralEdit(revision, () => {
        const child = requireActiveNode({ owner, id: args.child });
        const destination = requireActiveNode({ owner, id: args.parent });
        return prepareOwnershipMove(child, destination, args, countListenerFailure);
      });
    },
    editorIfAvailable,
    editor(ref) {
      const editor = editorIfAvailable(ref);
      if (!editor) throw Error('target lacks text capability');
      return editor;
    },
    history(ref) {
      return writers.get(requireActiveNode(ref).ref.owner)!.history;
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
      // Close callbacks may hold ports to another owner in this same runtime.
      // Seal all of them before any terminal notification can invoke client code.
      for (const writer of writers.values()) writer.beginOwnerClosure();
      for (const writer of writers.values()) {
        writer.disposeOwnerState();
      }
      writers.clear();
      for (const node of nodes.values()) {
        node.changes.withdrawAndCloseListeners(countListenerFailure);
        node.propertyChanges?.withdrawAndCloseListeners(countListenerFailure);
      }
      nodes.clear();
      admittedIds.clear();
    },
  });
}
