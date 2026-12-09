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
import { commandKey, refusal } from './commands.mjs';

/** Give one actor a live handle for a verified target. Its editor wrappers, subscriptions
 * and mount callbacks expire together. Closing a sibling lease leaves this one usable. */
export function createResidentLease(resident, target, actor, residency, commandServices) {
  const { registry, commands, authorize } = commandServices;
  const runtime = resident.runtime;
  // Callbacks owned by this lease, removed on explicit release or drained by close.
  const leaseCleanups = new Set();
  // One restricted port per Block ID. A re-created editor with the same ID replaces the entry.
  const editorViews = new Map();
  const root = Object.freeze({ owner: resident.owner, id: resident.root });
  let live = true;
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
    editorViews.clear();
    if (failures.length) {
      throw new AggregateError(failures, 'Resource cleanup failed');
    }
  }
  /** Own one writer/structure subscription until explicit withdrawal or lease close. */
  function trackLeaseSubscription(unsubscribe) {
    leaseCleanups.add(unsubscribe);
    return () => {
      leaseCleanups.delete(unsubscribe);
      unsubscribe();
    };
  }
  /** Resolve a reference inside this lease. Text actions use the target editor, while owner-
   * wide actions use the first editor for revision and history access. */
  function createLeaseCommandContext(ref) {
    requireLiveLease();
    if (ref.owner !== resident.owner) {
      throw refusal('forbidden', 'Target belongs to another Document');
    }
    const isRoot = ref.id === root.id;
    // Non-text command targets still borrow the first editor for owner history and version.
    let editor;
    let isText;
    try {
      isText =
        !isRoot &&
        (resident.admittedText(ref.id) ||
          registry.block(runtime.type(ref)).capabilities.includes('standoff.text'));
      editor = isText ? runtime.editor(ref) : resident.head;
    } catch (error) {
      throw refusal('inapplicable', error.message);
    }
    /** Run one provider read while this lease is live. A retained context expires with its lease even if sibling clients keep the underlying runtime alive. */
    function queryThroughLiveLease(fn, ...args) {
      requireLiveLease();
      return fn(...args);
    }
    return {
      epoch: resident.epoch,
      textTarget: isText,
      rootTarget: isRoot,
      editor,
      /** Construct the read-only provider context on demand. Revision and history flags are
       * captured now, while traversal and text query methods recheck lease liveness when
       * used. */
      state: () => ({
        target: ref,
        revision: editor.revision,
        root,
        parent: (r) => queryThroughLiveLease(runtime.parent, r),
        targets: (r, role) => queryThroughLiveLease(runtime.targets, r, role),
        type: (r) => queryThroughLiveLease(runtime.type, r),
        capabilities: (ref) =>
          registry.block(queryThroughLiveLease(runtime.type, ref)).capabilities,
        movable: (ref, role) =>
          !!registry.block(queryThroughLiveLease(runtime.type, ref)).movableRoles?.includes(role),
        length: () => {
          requireLiveLease();
          return editor.length;
        },
        readRange: (startScalarGap, endScalarGap) =>
          queryThroughLiveLease(editor.readRange, startScalarGap, endScalarGap),
        intersect: (startScalarGap, endScalarGap) =>
          queryThroughLiveLease(editor.intersect, startScalarGap, endScalarGap),
        canUndo: resident.history.canUndo,
        canRedo: resident.history.canRedo,
      }),
      /** Translate a prepared structural plan into one owner revision. Truncation needs
       * authority on its particular Text Block; a successful split may carry a scalar focus
       * bookmark in its receipt. */
      assemble: (plan, revision, origin, revalidate) => {
        /** An assembly with a text truncation consumes edit authority as well as the structural
         * grant. Recheck both immediately before installation. */
        function requireCurrentAssemblyGrants() {
          if (
            plan.truncate &&
            !createLeaseCommandContext({ owner: root.owner, id: plan.truncate.block }).permits(
              'edit',
            )
          ) {
            throw refusal('forbidden', 'Text editing authority required');
          }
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
          target: action === 'edit' ? editor.target : root,
        });
        requireLiveLease();
        return allowed;
      },
    };
  }
  /** Implement Resource.dispatch's public positional contract. Resolve authority for ref,
   * then forward the caller's origin (history), captured input (provider facts) and current
   * check (optional preparation lifetime) unchanged. Save returns a promise for its revision. */
  function dispatchLeaseCommand(ref, key, args, expected, origin, input, current) {
    return commands.dispatch(
      key,
      args,
      expected,
      createLeaseCommandContext(ref),
      origin,
      input,
      current,
    );
  }
  /** Cache one restricted port per live editor identity. Originally admitted text has a
   * stable identity. Structurally created text must still resolve to the same source on each
   * access. */
  function createOrReuseLeaseEditor(ref) {
    requireLiveLease();
    if (editorViews.has(ref.id) && ref.owner === resident.owner) {
      const cached = editorViews.get(ref.id);
      if (resident.admittedText(ref.id) || runtime.editor(ref) === cached.source) {
        return cached.view;
      }
    }
    const targetContext = createLeaseCommandContext(ref);
    if (!targetContext.textTarget) {
      throw refusal('inapplicable', 'Document root has no text editor');
    }
    const source = targetContext.editor;
    const requireLiveTarget = resident.admittedText(ref.id)
      ? requireLiveLease
      : () => {
          requireLiveLease();
          if (runtime.editor(ref) !== source) {
            throw refusal('disposed', 'Text target expired');
          }
        };
    const view = {};
    for (const key of Object.keys(source)) {
      if (key === 'dispatch') {
        view.dispatch = ({ kind, ...args }, revision, origin) => {
          requireLiveTarget();
          return commands.dispatch(
            commandKey(kind),
            args,
            { epoch: resident.epoch, revision },
            targetContext,
            origin,
          );
        };
      } else if (key === 'subscribe' || key === 'subscribeOwner') {
        view[key] = (...args) => {
          requireLiveTarget();
          return trackLeaseSubscription(source[key](...args));
        };
      } else if (typeof source[key] === 'function') {
        view[key] = (...args) => {
          requireLiveTarget();
          return source[key](...args);
        };
      } else {
        Object.defineProperty(view, key, {
          enumerable: true,
          get() {
            requireLiveTarget();
            return source[key];
          },
        });
      }
    }
    editorViews.set(ref.id, { source, view: Object.freeze(view) });
    return view;
  }
  return Object.freeze({
    key: residency.key,
    owner: resident.owner,
    root,
    target,
    first: resident.first,
    epoch: resident.epoch,
    get closed() {
      return !live;
    },
    get needsCloseDecision() {
      requireLiveLease();
      return residency.isFinalClient() && resident.head.dirty;
    },
    get dirty() {
      requireLiveLease();
      return resident.head.dirty;
    },
    get stored() {
      requireLiveLease();
      return residency.stored();
    },
    get revision() {
      requireLiveLease();
      return resident.head.revision;
    },
    route(id) {
      requireLiveLease();
      return structuredClone(resident.route(id));
    },
    editor: createOrReuseLeaseEditor,
    /** Wrap a root-authorised move request with the current lease epoch and owner revision.
     * Reject foreign endpoints before command preparation. */
    moveChild(parent, role, child, index) {
      requireLiveLease();
      if (parent.owner !== root.owner || child.owner !== root.owner) {
        throw refusal('forbidden', 'Foreign structural target');
      }
      return dispatchLeaseCommand(
        root,
        commandKey('move'),
        { parent: parent.id, role, child: child.id, index },
        { epoch: resident.epoch, revision: resident.head.revision },
      );
    },
    parent(ref) {
      requireLiveLease();
      return runtime.parent(ref);
    },
    settings(ref) {
      requireLiveLease();
      return runtime.settings(ref);
    },
    /** Track the unsubscribe handle for this parent on the lease. Explicit withdrawal removes
     * it from the lease cleanup set as well. */
    subscribeStructure(ref, changed, failed) {
      requireLiveLease();
      return trackLeaseSubscription(runtime.subscribeStructure(ref, changed, failed));
    },
    type(ref) {
      requireLiveLease();
      return runtime.type(ref);
    },
    targets(ref, role) {
      requireLiveLease();
      return runtime.targets(ref, role);
    },
    get oldestUndoableRevision() {
      requireLiveLease();
      return resident.history.oldestUndoableRevision;
    },
    discover(ref, filters, input) {
      return commands.discover(createLeaseCommandContext(ref), filters, input);
    },
    describe(ref = resident.first) {
      return commands.describe(createLeaseCommandContext(ref));
    },
    dispatch: dispatchLeaseCommand,
    /** Dispatch the manual-save command against this lease’s root so ordinary authorization,
     * version checking and snapshot rules all apply. */
    save() {
      return dispatchLeaseCommand(
        root,
        commandKey('save'),
        {},
        { epoch: resident.epoch, revision: resident.head.revision },
      );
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
    close({ discard = false } = {}) {
      if (!live) {
        return;
      }
      if (residency.isFinalClient() && resident.head.dirty && !discard) {
        throw refusal('dirty', 'Save or explicitly discard the last dirty Document');
      }
      live = false;
      residency.releaseClient(releaseLeaseResources);
    },
  });
}
