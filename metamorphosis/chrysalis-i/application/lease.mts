/**
 * Give an application scoped access to one resident Document. A lease mediates queries,
 * grants and subscriptions for one actor. Sibling leases share the writer and revision,
 * each with independent revocation. The resolver supplies operations on the slot so a
 * lease can save or close without access to the filename and owner indexes.
 *
 * Glossary
 * [Lease](../../ontology/glossary.md#term-lease) — one actor's revocable access to a resident Document.
 * [Epoch](../../ontology/glossary.md#term-epoch) — identity of this resident load.
 * [Grant](../../ontology/glossary.md#term-grant) — permission checked for an action and target.
 * [Pin](../../ontology/glossary.md#term-pin) — a claim keeping the resident alive through cleanup or I/O.
 */
import { bindDependentEffect, bindReferenceStage } from '../core/local-references.ts';
import type { BlockPropertyCommand, Editor, Ref, Receipt, ReplacementAnnotationCommand, SegmentHit, SegmentQuery, SemanticCommand } from '../sdk.ts';
import type { ResidentDocument } from './document.mts';
import type { LeaseCommandServices, LeaseResidency } from './resolver.mts';
import type { SavedReceipt } from './command-contracts.mts';
import type { LeasedStandoff, Resource } from './resource-contracts.mts';
import type { ResolvedCommandTarget } from './commands.mts';
import { bindPassage } from '../core/retained-passage.ts';
import { commandKey, refusal } from './commands.mts';
import type { EchoEditOrigin, EchoIntent } from './transclusion.mts';

/** Private lease adaptor borrowed by the Workspace Gateway for one admitted Text. */
export interface LeasedTextOriginator {
  /** Existing native source editor. The Gateway lends only its read and delta operations. */
  readonly editor: Editor;
  /** Resolve the live actor's edit grant on this particular Text. */
  canEdit(): boolean;
  /** Query Standoff anchored on this Text. */
  queryStandoff(query: SegmentQuery): readonly SegmentHit[];
  /** Invoke the native replace registration with the connection's final admission guard. */
  replace(intent: Extract<EchoIntent, { kind: 'replace' }>, revision: number,
    admit: () => void, origin?: EchoEditOrigin): Receipt;
  /** Admit a Block-owned property under the native Standoff writer's final guard. */
  createProperty(intent: Extract<EchoIntent, { kind: 'createProperty' }>, revision: number,
    admit: () => void): Receipt & { readonly property: number };
}

/** An interrupted internal installation seals the owner. Preserve that recovery reason
 * through target resolution and let the final client choose an explicit discard. */
function isInstallationFailure(reason: unknown) {
  return (
    !!reason &&
    typeof reason === 'object' &&
    'code' in reason &&
    reason.code === 'installation-failed'
  );
}
/** Give one actor a live handle for a verified target. Its editor wrappers, subscriptions
 * and mount callbacks expire together. Closing a sibling lease leaves this one usable. */
export function createResidentLease(
  resident: ResidentDocument,
  target: Ref,
  actor: unknown,
  residency: LeaseResidency,
  commandServices: LeaseCommandServices,
  registerLease?: (lease: Resource, borrowText: (ref: Ref) => LeasedTextOriginator) => void,
): Resource {
  const { registry, commands, authorize } = commandServices;
  const runtime = resident.runtime;
  /** Complete actor admission before checking the wire groups a newly installed provider
   * might now claim. Both the direct Resource method and registered commands use this
   * boundary while the writer is guarded and before an undo entry exists. */
  function dispatchLeasedBlockProperty(
    ref: Ref,
    command: BlockPropertyCommand,
    revision: number,
    admit: () => void,
  ) {
    return runtime.changeBlockProperty(ref, command, revision, () => {
      admit();
      if (command.kind === 'set') resident.wire!.requireAvailablePropertyGroup(ref.id, command.type);
    });
  }
  // Callbacks owned by this lease, removed on explicit release or drained by close.
  const leaseCleanups = new Set<() => void>();
  // Source identity owns wrapper reuse. A cache entry alone cannot keep a permanently
  // retired editor and its captured command context alive until this client closes.
  let portsByEditor = new WeakMap<
    Editor,
    {
      /** Resolved routing, independent of any one invocation. Grants and revision are always read live. */
      context: ResolvedCommandTarget;
      /** Optional restricted public Editor, created on demand. */
      view?: Editor;
    }
  >();
  const root = Object.freeze({ owner: resident.owner, id: resident.root });
  let live = true;
  /** Return this load's original text suggestion while its source is active. A structural
   * retirement removes the hint. Undo may reactivate it. Owner operations always use root. */
  function currentInitialText() {
    requireLiveLease();
    if (!resident.first) return;
    try {
      return runtime.editorIfAvailable(resident.first)?.target;
    } catch (error) {
      if (isInstallationFailure(error)) throw error;
      return undefined;
    }
  }
  function requireLiveLease() {
    if (!live) {
      throw refusal('disposed', 'Resource lease expired');
    }
  }
  /** Drain this lease's callbacks in registration order. Attempt them all even if one fails,
   * then clear retained editor wrappers before reporting failures to the synchronous closer. */
  function releaseLeaseResources() {
    const failures = [];
    for (const unsubscribe of leaseCleanups) {
      try {
        unsubscribe();
      } catch (e) {
        failures.push(e);
      }
    }
    leaseCleanups.clear();
    portsByEditor = new WeakMap();
    if (failures.length) {
      throw new AggregateError(failures, 'Resource cleanup failed');
    }
  }
  /** Attach one synchronous reader. Explicit withdrawal is silent. Terminal source or lease
   * closure notifies the reader exactly once, so a retained projection can release its pages.
   * A failed observer is already detached by its source before its failure handler runs. */
  function trackLeaseSubscription(
    register: (closed: () => void, failed: (reason: unknown) => void) => () => void,
    closed?: () => void,
    failed?: (reason: unknown) => void,
  ) {
    let withdraw: (() => void) | undefined;
    function endSubscription() {
      if (!leaseCleanups.delete(endSubscription)) return;
      withdraw?.();
      closed?.();
    }
    // A substituted source can close or fail before returning its unsubscribe handle.
    // Enrol the terminal hook first, then release a late handle if the claim already ended.
    leaseCleanups.add(endSubscription);
    try {
      withdraw = register(endSubscription, (reason) => {
        if (leaseCleanups.delete(endSubscription)) failed?.(reason);
      });
      if (!leaseCleanups.has(endSubscription)) withdraw();
      requireLiveLease();
    } catch (reason) {
      leaseCleanups.delete(endSubscription);
      throw reason;
    }
    return () => {
      if (leaseCleanups.delete(endSubscription)) withdraw?.();
    };
  }
  /** Capture the owner and local ID before borrowing a runtime query or subscription.
   * A caller's getters can release the lease. Recheck before handing the runtime plain data. */
  function captureLiveReference(reference: Ref): Ref {
    requireLiveLease();
    if (reference === root) return root;
    const { owner, id } = reference;
    requireLiveLease();
    if (owner !== resident.owner) throw refusal('forbidden', 'Target belongs to another Document');
    if (typeof id !== 'string') throw refusal('invalid', 'Expected a Block ID');
    return id === root.id ? root : { owner, id };
  }
  /** Admit a detached semantic candidate under this actor’s lease. The writer supplies its
   * prepared participants inside the revision guard, so a move checks both its old and
   * new target. Header changes check every active target sharing the meaning. An external
   * authorizer can expire the lease or a captured tool even on the last successful grant. */
  /* <site id="lease.admit-standoff-participants" contributes="concept:DocumentSessionAuthority"/> */
  function admitSemanticParticipants(revalidate?: () => void) {
    return (participants: readonly string[]) => {
      requireLiveLease();
      for (const id of participants) {
        const allowed = authorize({ actor, action: 'edit', target: { owner: resident.owner, id } });
        requireLiveLease();
        if (!allowed) throw refusal('forbidden', 'Semantic editing authority required on ' + id);
      }
      revalidate?.();
      requireLiveLease();
    };
  }

  /** Submit an ordinary semantic command through the same last-grant check. */
  function dispatchLeasedStandoff(
    command: SemanticCommand | ReplacementAnnotationCommand,
    revision: number,
    revalidate?: () => void,
  ) {
    requireLiveLease();
    return resident.authority.semantics.dispatch(command, revision, admitSemanticParticipants(revalidate));
  }

  // Keep this allow-list independent of the owner writer. A future authority method gains
  // actor access only after its grant and lifetime semantics have been defined here.
  const semantics = Object.freeze<LeasedStandoff>({
    authoredId(handle) {
      requireLiveLease();
      if (resident.authority.semantics.property(handle)) return resident.wire!.standoffId(handle);
    },
    handleForAuthoredId(id) {
      requireLiveLease();
      const handle = resident.wire!.standoffHandle(id);
      if (handle !== undefined && resident.authority.semantics.property(handle)) return handle;
    },
    headers(type) {
      requireLiveLease();
      return resident.authority.semantics.headers(type);
    },
    openHeaderTraversal(type, revision) {
      requireLiveLease();
      const traversal = resident.authority.semantics.openHeaderTraversal(type, revision);
      const close = () => {
        leaseCleanups.delete(close);
        traversal.close();
      };
      leaseCleanups.add(close);
      return {
        next(budget) {
          try {
            requireLiveLease();
            const step = traversal.next(budget);
            if (step.done) close();
            return step;
          } catch (error) {
            close();
            throw error;
          }
        },
        close,
      };
    },
    inspectPropertyExtents(id, revision) {
      requireLiveLease();
      return resident.authority.semantics.inspectPropertyExtents(id, revision);
    },
    segment(id) {
      requireLiveLease();
      return resident.authority.semantics.segment(id);
    },
    property(id) {
      requireLiveLease();
      return resident.authority.semantics.property(id);
    },
    properties(type) {
      requireLiveLease();
      return resident.authority.semantics.properties(type);
    },
    query(block, query) {
      requireLiveLease();
      const detached = structuredClone(query);
      requireLiveLease();
      return resident.authority.semantics.query(block, detached);
    },
    applyPropertySet(set, revision, lifetime) {
      requireLiveLease();
      lifetime?.throwIfAborted();
      const detached = structuredClone(set);
      requireLiveLease();
      if (detached.owner !== resident.owner || detached.epoch !== resident.epoch)
        throw refusal('stale', 'Property set belongs to a different editor load');
      return resident.authority.semantics.applyPropertySet(detached, revision,
        admitSemanticParticipants(() => lifetime?.throwIfAborted()));
    },
    createRangeProperties(batch, revision, lifetime) {
      requireLiveLease();
      lifetime?.throwIfAborted();
      const detached = structuredClone(batch);
      requireLiveLease();
      return resident.authority.semantics.createRangeProperties(detached, revision,
        admitSemanticParticipants(() => lifetime?.throwIfAborted()));
    },
    dispatch(command, revision, lifetime) {
      requireLiveLease();
      lifetime?.throwIfAborted();
      const detached: SemanticCommand | ReplacementAnnotationCommand = structuredClone(command);
      requireLiveLease();
      if ((detached as SemanticCommand | ReplacementAnnotationCommand).kind === 'replaceAndAnnotate')
        throw refusal('invalid', 'Atomic replacement needs an owner-qualified source capture');
      return dispatchLeasedStandoff(detached, revision, () => lifetime?.throwIfAborted());
    },
    replaceAndAnnotate(source, replacement, spec) {
      requireLiveLease();
      const { target, anchor, head, epoch, revision, lifetime } = source;
      const { id: block } = captureLiveReference(target);
      if (epoch !== resident.epoch) throw refusal('stale', 'Replacement source load changed');
      lifetime?.throwIfAborted();
      const command = structuredClone({ kind: 'replaceAndAnnotate' as const, block, anchor, head, replacement, spec });
      return dispatchLeasedStandoff(command, revision, () => lifetime?.throwIfAborted());
    },
  });

  /** Resolve one active target under this lease. Only a text target receives a local editor.
   * All targets reach the same owner version, history, checkpoint and save authority. */
  function createLeaseCommandContext(reference: Ref): ResolvedCommandTarget {
    const ref = captureLiveReference(reference);
    const isRoot = ref === root;
    let editor: Editor | undefined;
    try {
      if (!isRoot) editor = runtime.editorIfAvailable(ref);
    } catch (error) {
      if (isInstallationFailure(error)) throw error;
      throw refusal('inapplicable', error instanceof Error ? error.message : String(error));
    }
    if (editor) {
      const cached = portsByEditor.get(editor);
      if (cached) return cached.context;
    }
    // A reusable context holds canonical reference data. Per-call input, current version
    // and grants still belong to the individual invocation.
    const resolvedRef = editor?.target ?? Object.freeze(ref);
    /** Recheck lease lifetime on each provider query. Text-only reads refuse a non-text target. */
    function textEditor(): Editor {
      requireLiveLease();
      if (!editor) throw refusal('inapplicable', 'Command requires a Text Block');
      return editor;
    }
    const context: ResolvedCommandTarget = {
      epoch: resident.epoch,
      get revision() {
        requireLiveLease();
        return resident.authority.revision;
      },
      rootTarget: isRoot,
      editor,
      replay(direction, revision, origin) {
        // A replay initiated by a mounted text occurrence can restore its directed UTF-16
        // selection. Headless and non-text requests use only the owner history.
        return editor && origin
          ? editor.dispatch({ kind: direction }, revision, origin)
          : resident.authority.replay(direction, revision, origin);
      },
      /** Construct the read-only provider context on demand. Revision and history flags are
       * captured now, while traversal and text query methods recheck lease liveness when
       * used. */
      state: () => ({
        target: resolvedRef,
        revision: resident.authority.revision,
        root,
        parent: (r) => runtime.parent(captureLiveReference(r)),
        targets: (r, role) => runtime.targets(captureLiveReference(r), role),
        type: (r) => runtime.type(captureLiveReference(r)),
        capabilities: (ref) => registry.block(runtime.type(captureLiveReference(ref))).capabilities,
        movable: (ref, role) =>
          !!registry.block(runtime.type(captureLiveReference(ref))).movableRoles?.includes(role),
        length: () => {
          return textEditor().length;
        },
        readRange: (startScalarGap, endScalarGap) =>
          textEditor().readRange(startScalarGap, endScalarGap),
        intersect: (startScalarGap, endScalarGap) =>
          textEditor().intersect(startScalarGap, endScalarGap),
        blockProperties: () => runtime.blockProperties(captureLiveReference(resolvedRef)),
        queryStandoff: (query) => semantics.query(textEditor().target.id, query),
        canUndo: resident.authority.history.canUndo,
        canRedo: resident.authority.history.canRedo,
      }),
      /** Translate a prepared structural plan into one owner revision. Truncation needs
       * authority on its particular Text Block; a successful split may carry a scalar focus
       * bookmark in its receipt. */
      assemble: (plan, revision, origin, revalidate) => {
        /** An assembly with a text truncation consumes edit authority as well as the structural
         * grant. Recheck both immediately before installation. */
        // Detached retirement changes structure alone. Never charge the historical source.
        const passageTarget = bindPassage(plan, resource, resolvedRef, resident.epoch, revision);
        bindDependentEffect(plan, resource, resident.epoch, revision);
        const changedSources = bindReferenceStage(plan, resident.epoch, resource, revision);
        function requireCurrentAssemblyGrants() {
          // The owner stages exact binding changes. A plain retirement
          // consumes only structure and never requests speculative grants.
          if (passageTarget) admitSemanticParticipants()([passageTarget]);
          if (changedSources?.size) admitSemanticParticipants()([...changedSources]);
          if (
            plan.truncate &&
            !createLeaseCommandContext({ owner: root.owner, id: plan.truncate.block }).permits(
              'edit',
            )
          ) {
            throw refusal('forbidden', 'Text editing authority required');
          }
          if (plan.standoff && !authorize({ actor, action: 'edit', target: root }))
            throw refusal('forbidden', 'Authored seed requires receiving Document edit authority');
          revalidate();
        }
        const focus = plan.focus
          ? { id: plan.focus.id, anchor: plan.focus.gap, head: plan.focus.gap }
          : origin?.beforeFocus;
        const receipt = runtime.assemble(
          root,
          plan,
          revision,
          origin && { ...origin, afterFocus: focus },
          requireCurrentAssemblyGrants,
        );
        return focus ? { ...receipt, focus } : receipt;
      },
      applyStandoff: dispatchLeasedStandoff,
      applyBlockProperty: (command, revision, revalidate) => {
        bindDependentEffect(command, resource, resident.epoch, revision);
        return dispatchLeasedBlockProperty(resolvedRef, command, revision, revalidate);
      },
      move: (args, revision) => runtime.move(root, args, revision),
      save: () => residency.save(),
      /** Ask the external authorizer about this actor and action, routing edits to text and
       * other actions to the Document root. Recheck liveness afterward because the callback
       * can close the lease. */
      permits: (action) => {
        requireLiveLease();
        const allowed = authorize({
          actor,
          action,
          target: action === 'edit' ? resolvedRef : root,
        });
        requireLiveLease();
        return allowed;
      },
    };
    if (editor) portsByEditor.set(editor, { context });
    return context;
  }
  /** Implement Resource.dispatch's public positional contract. Resolve authority for ref,
   * then forward the caller's origin (history), captured input (provider facts) and current
   * check (optional preparation lifetime) unchanged. Save returns a promise for its revision. */
  const dispatchLeaseCommand: Resource['dispatch'] = (
    ref,
    key,
    args,
    expected,
    origin,
    input,
    current,
  ) =>
    commands.dispatch({ key, args, expected }, createLeaseCommandContext(ref), {
      origin,
      input,
      current,
    });
  /** Editor and move dispatch are synchronous SDK contracts. Refuse a misregistered Save
   * command rather than expose a promise as a writer receipt. */
  function requireWriterReceipt(receipt: Receipt | Promise<SavedReceipt>): Receipt {
    if (receipt instanceof Promise) throw refusal('invalid', 'Expected synchronous writer command');
    return receipt;
  }
  /** Resolve once per acquired Block port. Later operations check the lease and the source's
   * own active-state bit. They require no membership traversal or stable-first-Block exception. */
  function createOrReuseLeaseEditor(ref: Ref): Editor {
    const context = createLeaseCommandContext(ref);
    const source = context.editor;
    if (!source) throw refusal('inapplicable', 'Target has no text editor');
    const ports = portsByEditor.get(source)!;
    if (ports.view) return ports.view;
    /** A guarded source revision read also refuses a structurally retired editor. */
    function requireLiveTarget() {
      requireLiveLease();
      void source!.revision;
    }
    // Each read and subscription has an explicit lifetime rule. A new SDK capability requires
    // an explicit mapping here. It cannot become available by being enumerable on a provider.
    const view = Object.freeze<Editor>({
      get target() {
        requireLiveTarget();
        return source.target;
      },
      get revision() {
        requireLiveLease();
        return source.revision;
      },
      get dirty() {
        requireLiveLease();
        return source.dirty;
      },
      get publishing() {
        requireLiveLease();
        return source.publishing;
      },
      get length() {
        requireLiveLease();
        return source.length;
      },
      read() {
        requireLiveLease();
        return source.read();
      },
      readRange(start, end) {
        requireLiveLease();
        return source.readRange(start, end);
      },
      boundaries(gap) {
        requireLiveLease();
        return source.boundaries(gap);
      },
      detail(delta, id) {
        requireLiveLease();
        return source.detail(delta, id);
      },
      intersect(start, end) {
        requireLiveLease();
        return source.intersect(start, end);
      },
      mark(id, revision) {
        requireLiveLease();
        return source.mark(id, revision);
      },
      marks() {
        requireLiveLease();
        return source.marks();
      },
      scalarAt(unit) {
        requireLiveLease();
        return source.scalarAt(unit);
      },
      unitAt(gap) {
        requireLiveLease();
        return source.unitAt(gap);
      },
      dispatch({ kind, ...args }, revision, origin) {
        requireLiveTarget();
        return requireWriterReceipt(
          commands.dispatch(
            {
              key: commandKey(kind),
              primitive: kind,
              args,
              expected: { epoch: resident.epoch, revision },
            },
            context,
            { origin },
          ),
        );
      },
      subscribe(receive, close, failed) {
        requireLiveTarget();
        return trackLeaseSubscription(
          (end, fail) => source.subscribe(receive, end, fail),
          close,
          failed,
        );
      },
      subscribeOwner(field, receive, close, failed) {
        requireLiveTarget();
        return trackLeaseSubscription(
          (end, fail) => source.subscribeOwner(field, receive, end, fail),
          close,
          failed,
        );
      },
    });
    ports.view = view;
    return view;
  }
  /** Restrict the resolver's potential source choice to an actual text editor and
   * reuse the actor's exact lease command context and revision checks. */
  function borrowTextOriginator(ref: Ref): LeasedTextOriginator {
    const editor = createOrReuseLeaseEditor(ref);
    const target = editor.target;
    const context = createLeaseCommandContext(target);
    return {
      editor,
      canEdit: () => context.permits('edit'),
      queryStandoff: query => semantics.query(target.id, query),
      replace({ start, end, text }, revision, admit, origin) {
        return requireWriterReceipt(commands.dispatch({
          key: commandKey('replace'), primitive: 'replace', args: { start, end, text },
          expected: { epoch: resident.epoch, revision },
        }, context, { current: admit, origin }));
      },
      createProperty({ type, value, meta, anchor }, revision, admit) {
        return dispatchLeasedStandoff({
          kind: 'createProperty', type, value, meta,
          owner: { kind: 'block', block: target.id }, segments: [{ block: target.id, anchor }],
        }, revision, admit);
      },
    };
  }
  const resource = Object.freeze<Resource>({
    semantics,
    get blockPropertiesEnabled() {
      requireLiveLease();
      return runtime.blockPropertiesEnabled;
    },
    blockProperties(ref) {
      return runtime.blockProperties(captureLiveReference(ref));
    },
    subscribeBlockProperties(ref, changed, failed, closed) {
      const target = captureLiveReference(ref);
      return trackLeaseSubscription(
        (end, fail) => runtime.subscribeBlockProperties(target, changed, fail, end),
        closed,
        failed,
      );
    },
    changeBlockProperty(ref, command, revision) {
      const target = Object.freeze(captureLiveReference(ref));
      const detached = structuredClone(command);
      const checkGrant = () => {
        requireLiveLease();
        const permitted = authorize({ actor, action: 'edit', target });
        requireLiveLease();
        if (!permitted) throw refusal('forbidden', 'Block Property edit authority required');
      };
      checkGrant();
      return dispatchLeasedBlockProperty(target, detached, revision, checkGrant);
    },
    key: residency.key,
    owner: resident.owner,
    root,
    target,
    get first() {
      return currentInitialText();
    },
    epoch: resident.epoch,
    get closed() {
      return !live;
    },
    get needsCloseDecision() {
      requireLiveLease();
      if (!residency.isFinalClient()) return false;
      try {
        return resident.authority.dirty;
      } catch (error) {
        if (isInstallationFailure(error)) return true;
        throw error;
      }
    },
    get dirty() {
      requireLiveLease();
      return resident.authority.dirty;
    },
    get stored() {
      requireLiveLease();
      return residency.stored();
    },
    get revision() {
      requireLiveLease();
      return resident.authority.revision;
    },
    route(id) {
      requireLiveLease();
      return structuredClone(resident.wire!.route(id));
    },
    editor: createOrReuseLeaseEditor,
    subscribeOwner(field, receive, close, failed) {
      requireLiveLease();
      return trackLeaseSubscription(
        (end, fail) => resident.authority.subscribeOwner(field, receive, end, fail),
        close,
        failed,
      );
    },
    /** Wrap a root-authorised move request with the current lease epoch and owner revision.
     * Reject foreign endpoints before command preparation. */
    moveChild(parent, role, child, index) {
      requireLiveLease();
      if (parent.owner !== root.owner || child.owner !== root.owner) {
        throw refusal('forbidden', 'Foreign structural target');
      }
      return requireWriterReceipt(
        commands.dispatch(
          {
            key: commandKey('move'),
            primitive: 'move',
            args: { parent: parent.id, role, child: child.id, index },
            expected: { epoch: resident.epoch, revision: resident.authority.revision },
          },
          createLeaseCommandContext(root),
        ),
      );
    },
    parent(ref) {
      return runtime.parent(captureLiveReference(ref));
    },
    settings(ref) {
      return runtime.settings(captureLiveReference(ref));
    },
    /** Track the unsubscribe handle for this parent on the lease. Explicit withdrawal removes
     * it from the lease cleanup set as well. */
    subscribeStructure(ref, changed, failed, closed) {
      const parent = captureLiveReference(ref);
      return trackLeaseSubscription(
        (end, fail) => runtime.subscribeStructure(parent, changed, fail, end),
        closed,
        failed,
      );
    },
    type(ref) {
      return runtime.type(captureLiveReference(ref));
    },
    targets(ref, role) {
      return runtime.targets(captureLiveReference(ref), role);
    },
    get oldestUndoableRevision() {
      requireLiveLease();
      return resident.authority.history.oldestUndoableRevision;
    },
    commandRegistration(key) {
      requireLiveLease();
      return commands.registration(key);
    },
    discover(ref, filters, input) {
      return commands.discover(createLeaseCommandContext(ref), filters, input);
    },
    describe(ref = currentInitialText() ?? root) {
      return commands.describe(createLeaseCommandContext(ref));
    },
    dispatch: dispatchLeaseCommand,
    /** Dispatch the manual-save command against this lease’s root so ordinary authorization,
     * version checking and snapshot rules all apply. */
    save() {
      const receipt = commands.dispatch(
        {
          key: commandKey('save'),
          primitive: 'save',
          args: {},
          expected: { epoch: resident.epoch, revision: resident.authority.revision },
        },
        createLeaseCommandContext(root),
      );
      if (!(receipt instanceof Promise))
        throw refusal('invalid', 'Expected storage acknowledgement');
      return receipt;
    },
    /** Read a coherent image for a new binding. The captured checkpoint belongs to
     * the source writer and is never acknowledged by this operation. */
    captureForDerivation() {
      if (!createLeaseCommandContext(root).permits('save'))
        throw refusal('forbidden', 'Save authority required to derive a Document');
      const token = residency.acknowledgedToken();
      if (token === null) throw refusal('missing', 'Save the source Document before deriving it');
      return { key: residency.key, owner: resident.owner, token, bytes: resident.wire!.capture().bytes };
    },
    work() {
      requireLiveLease();
      return runtime.work();
    },
    onClose(dispose) {
      requireLiveLease();
      leaseCleanups.add(dispose);
      return () => leaseCleanups.delete(dispose);
    },
    /** Refuse an implicit discard by the final client. Once accepted, mark the lease expired
     * before callbacks, release all owned resources and report accumulated cleanup failures. */
    /* <site id="lease.close-final-client" contributes="assertion:DocumentNegotiationAndLeaseIndependence"/> */
    close({ discard = false } = {}) {
      if (!live) {
        return;
      }
      // Explicit discard must also release a sealed owner whose dirty state is unreadable.
      if (!discard && residency.isFinalClient() && resident.authority.dirty) {
        throw refusal('dirty', 'Save or explicitly discard the last dirty Document');
      }
      live = false;
      residency.releaseClient(releaseLeaseResources);
    },
  });
  registerLease?.(resource, borrowTextOriginator);
  return resource;
}
