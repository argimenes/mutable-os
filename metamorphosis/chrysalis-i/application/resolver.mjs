/**
 * Share one resident Document by storage key and prevent a semantic owner from binding to
 * two filenames. A slot pins the pending load, active leases and saves. Each caller
 * receives its own permission-checked lease and cleanup scope over the shared runtime.
 * Closing the final pin removes both bindings before runtime disposal.
 *
 * Glossary
 * Slot — residency entry for one storage key.
 * Pin — one pending acquisition, live lease or in-flight save keeping a slot alive.
 * Lease — actor-scoped access to the resident runtime.
 * Epoch — identity renewed on reconstruction.
 * Owner — semantic Document identity retained across openings.
 */
import { parseFile, newDocument, requireValue } from './profile.mjs';
import { reconstruct } from './document.mjs';
import { fileKey, boundFile } from './storage.mjs';
import { commandKey, refusal } from './commands.mjs';

// Storage keys, semantic owners, client leases and resident epochs are distinct.
/** Create an isolated residency table for this storage/registry pair. Authorization
 * receives the calling actor and resolved target for each requested action. */
export function createResolver({ storage, registry, commands, authorize = () => true }) {
  const slotsByFile = new Map();
  const slotByOwner = new Map();
  /** Drop one acquisition or save pin. Unpublish the final slot synchronously so reopening
   * gets a fresh epoch, then release its runtime and large retained wire records in a
   * microtask. */
  function releaseSlot(slot) {
    slot.pins--;
    if (slot.pins > 0) {
      return;
    }
    if (slotsByFile.get(slot.key) === slot) {
      slotsByFile.delete(slot.key);
    }
    if (slotByOwner.get(slot.resident?.owner) === slot) {
      slotByOwner.delete(slot.resident.owner);
    }
    if (slot.resident) {
      queueMicrotask(() => {
        slot.resident.runtime.dispose();
        slot.resident.routes.clear();
        // An expired handle may still be retained by its caller.
        // Release the authored wire template and its original Property payloads.
        slot.resident.capture = undefined;
        slot.resident.route = undefined;
      });
    }
  }
  /** Read or seed one key and reject absent, conflicting or cancelled acquisitions before
   * publishing the reconstructed owner and compare-and-replace binding. */
  async function loadResident(slot, seed) {
    const record = await storage.read(slot.key);
    if (!slot.pins) {
      throw refusal('disposed', 'All acquisitions were cancelled');
    }
    if (seed && record) {
      throw refusal('conflict', 'Document filename already exists');
    }
    if (!seed && !record) {
      throw refusal('missing', 'Document file is missing');
    }
    const file = parseFile(seed ? JSON.stringify(seed) : record.bytes, 'document');
    if (slotByOwner.has(file.owner)) {
      throw refusal('conflict', 'Document ID already bound to another filename');
    }
    const resident = reconstruct(registry, file, !!seed);
    slot.binding = boundFile(storage, slot.key, record?.token ?? null);
    slot.resident = resident;
    slotByOwner.set(file.owner, slot);
    return resident;
  }
  // Pin this owner across I/O. Only the acknowledgement for the captured
  // bytes may advance the saved token, even if the user types meanwhile.
  function saveResident(slot) {
    const { acknowledge, bytes } = slot.resident.capture();
    const revision = slot.resident.head.revision;
    slot.pins++;
    return slot.binding
      .write(bytes, acknowledge)
      .then((result) => ({ revision, changed: false, durability: result.durability }))
      .finally(() => releaseSlot(slot));
  }
  /** Give one actor a live handle for a verified target. Its editor wrappers, subscriptions
   * and mount callbacks expire together. Closing a sibling lease leaves this one usable. */
  function createLease(slot, target, actor) {
    const resident = slot.resident;
    const runtime = resident.runtime;
    const leaseCleanups = new Set();
    const editorViews = new Map();
    const root = Object.freeze({ owner: resident.owner, id: resident.root });
    slot.clients++;
    let live = true;
    function requireLiveLease() {
      if (!live) {
        throw refusal('disposed', 'Resource lease expired');
      }
    }
    /** Resolve a reference inside this lease. Text actions use the target editor, while owner-
     * wide actions use the first editor for revision and history access. */
    function commandContext(ref) {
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
      /** Retained provider context must fail after lease closure even when its underlying runtime
       * still has other clients. */
      function queryWhileLive(fn, ...args) {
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
          parent: (r) => queryWhileLive(runtime.parent, r),
          targets: (r, role) => queryWhileLive(runtime.targets, r, role),
          type: (r) => queryWhileLive(runtime.type, r),
          capabilities: (ref) => registry.block(queryWhileLive(runtime.type, ref)).capabilities,
          movable: (ref, role) =>
            !!registry.block(queryWhileLive(runtime.type, ref)).movableRoles?.includes(role),
          length: () => {
            requireLiveLease();
            return editor.length;
          },
          readRange: (a, b) => queryWhileLive(editor.readRange, a, b),
          intersect: (a, b) => queryWhileLive(editor.intersect, a, b),
          canUndo: resident.history.canUndo,
          canRedo: resident.history.canRedo,
        }),
        /** Translate a prepared structural plan into one owner revision. Truncation needs
         * authority on its particular Text Block; a successful split may carry a scalar focus
         * bookmark in its receipt. */
        assemble: (plan, revision, origin, revalidate) => {
          /** An assembly with a text truncation consumes edit authority as well as the structural
           * grant. Recheck both immediately before installation. */
          function admit() {
            if (
              plan.truncate &&
              !commandContext({ owner: root.owner, id: plan.truncate.block }).permits('edit')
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
            admit,
          );
          return focus ? { ...receipt, focus } : receipt;
        },
        move: (args, revision) => runtime.move(root, args, revision),
        save: () => saveResident(slot),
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
    function dispatch(ref, key, args, expected, origin, input, current) {
      return commands.dispatch(key, args, expected, commandContext(ref), origin, input, current);
    }
    /** Cache one restricted port per live editor identity. Originally admitted text has a
     * stable identity. Structurally created text must still resolve to the same source on each
     * access. */
    function editor(ref) {
      requireLiveLease();
      if (editorViews.has(ref.id) && ref.owner === resident.owner) {
        const cached = editorViews.get(ref.id);
        if (resident.admittedText(ref.id) || runtime.editor(ref) === cached.source) {
          return cached.view;
        }
      }
      const targetContext = commandContext(ref);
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
            const unsubscribe = source[key](...args);
            leaseCleanups.add(unsubscribe);
            return () => {
              leaseCleanups.delete(unsubscribe);
              unsubscribe();
            };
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
      key: slot.key,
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
        return slot.clients === 1 && resident.head.dirty;
      },
      get dirty() {
        requireLiveLease();
        return resident.head.dirty;
      },
      get stored() {
        requireLiveLease();
        return slot.binding.stored;
      },
      get revision() {
        requireLiveLease();
        return resident.head.revision;
      },
      route(id) {
        requireLiveLease();
        return structuredClone(resident.route(id));
      },
      editor,
      /** Wrap a root-authorised move request with the current lease epoch and owner revision.
       * Reject foreign endpoints before command preparation. */
      moveChild(parent, role, child, index) {
        requireLiveLease();
        if (parent.owner !== root.owner || child.owner !== root.owner) {
          throw refusal('forbidden', 'Foreign structural target');
        }
        return dispatch(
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
        const unsubscribe = runtime.subscribeStructure(ref, changed, failed);
        leaseCleanups.add(unsubscribe);
        return () => {
          leaseCleanups.delete(unsubscribe);
          unsubscribe();
        };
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
        return commands.discover(commandContext(ref), filters, input);
      },
      describe(ref = resident.first) {
        return commands.describe(commandContext(ref));
      },
      dispatch,
      /** Dispatch the manual-save command against this lease’s root so ordinary authorization,
       * version checking and snapshot rules all apply. */
      save() {
        return dispatch(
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
        if (slot.clients === 1 && resident.head.dirty && !discard) {
          throw refusal('dirty', 'Save or explicitly discard the last dirty Document');
        }
        slot.clients--;
        live = false;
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
        releaseSlot(slot);
        if (failures.length) {
          throw new AggregateError(failures, 'Resource cleanup failed');
        }
      },
    });
  }
  /** Join an existing load or reserve the filename before starting I/O. Aborting one waiter
   * releases only its pin. On success the new lease inherits that pin. */
  async function acquireLease(key, { seed, ref, signal, actor } = {}) {
    fileKey(key);
    signal?.throwIfAborted();
    let slot = slotsByFile.get(key);
    if (slot && seed) {
      throw refusal('conflict', 'Filename already bound');
    }
    if (!slot) {
      slot = { key, pins: 1, clients: 0 };
      slotsByFile.set(key, slot);
      slot.ready = loadResident(slot, seed);
    } else {
      slot.pins++;
    }
    let abort;
    try {
      const resident = await (signal
        ? Promise.race([
            slot.ready,
            new Promise((_, reject) => {
              abort = () => reject(signal.reason);
              signal.addEventListener('abort', abort, { once: true });
            }),
          ])
        : slot.ready);
      signal?.throwIfAborted();
      const target = Object.freeze(ref ? { ...ref } : { owner: resident.owner, id: resident.root });
      requireValue(target.owner === resident.owner, 'Stored Document identity mismatch');
      resident.runtime.type(target);
      return createLease(slot, target, actor);
    } catch (e) {
      releaseSlot(slot);
      throw e;
    } finally {
      if (abort) {
        signal.removeEventListener('abort', abort);
      }
    }
  }
  return Object.freeze({
    open: acquireLease,
    create: (key, options = {}) =>
      acquireLease(key, { ...options, seed: options.seed ?? newDocument(undefined, options.text) }),
  });
}
