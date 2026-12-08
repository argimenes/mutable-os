import { parseFile, newDocument, requireValue } from './profile.mjs';
import { reconstruct } from './document.mjs';
import { fileKey, boundFile } from './storage.mjs';
import { commandKey, refusal } from './commands.mjs';

// Storage keys, semantic owners, client leases and resident epochs are distinct.
export function createResolver({ storage, registry, commands, authorize = () => true }) {
  const slots = new Map(),
    owners = new Map();
  function release(slot) {
    if (--slot.refs) return;
    if (slots.get(slot.key) === slot) slots.delete(slot.key);
    if (owners.get(slot.owner?.owner) === slot) owners.delete(slot.owner.owner);
    if (slot.owner)
      queueMicrotask(() => {
        slot.owner.runtime.dispose();
        slot.owner.routes.clear();
        // An expired handle may still be retained by its caller.
        // Release the authored wire template and its original Property payloads.
        slot.owner.capture = undefined;
        slot.owner.route = undefined;
      });
  }
  async function load(slot, seed) {
    const record = await storage.read(slot.key);
    if (!slot.refs) throw refusal('disposed', 'All acquisitions were cancelled');
    if (seed && record) throw refusal('conflict', 'Document filename already exists');
    if (!seed && !record) throw refusal('missing', 'Document file is missing');
    const file = parseFile(seed ? JSON.stringify(seed) : record.bytes, 'document');
    if (owners.has(file.owner))
      throw refusal('conflict', 'Document ID already bound to another filename');
    const owner = reconstruct(registry, file, !!seed);
    slot.binding = boundFile(storage, slot.key, record?.token ?? null);
    slot.owner = owner;
    owners.set(file.owner, slot);
    return owner;
  }
  function save(slot) {
    const { acknowledge, bytes } = slot.owner.capture();
    const revision = slot.owner.head.revision;
    slot.refs++;
    return slot.binding
      .write(bytes, acknowledge)
      .then((result) => ({ revision, changed: false, durability: result.durability }))
      .finally(() => release(slot));
  }
  function lease(slot, target, actor) {
    const owner = slot.owner,
      runtime = owner.runtime,
      cleanup = new Set(),
      editors = new Map();
    const root = Object.freeze({ owner: owner.owner, id: owner.root });
    slot.clients++;
    let live = true;
    function check() {
      if (!live) throw refusal('disposed', 'Resource lease expired');
    }
    function context(ref) {
      check();
      if (ref.owner !== owner.owner)
        throw refusal('forbidden', 'Target belongs to another Document');
      const isRoot = ref.id === root.id;
      let editor;
      try {
        editor = isRoot ? owner.head : runtime.editor(ref);
      } catch (error) {
        throw refusal('inapplicable', error.message);
      }
      return {
        epoch: owner.epoch,
        textTarget: !isRoot,
        editor,
        state: () => ({
          target: isRoot ? root : editor.target,
          revision: editor.revision,
          canUndo: owner.history.canUndo,
          canRedo: owner.history.canRedo,
        }),
        move: (args, revision) => runtime.move(root, args, revision),
        save: () => save(slot),
        permits: (action) => {
          check();
          const allowed = authorize({
            actor,
            action,
            target: action === 'edit' ? editor.target : root,
          });
          check();
          return allowed;
        },
      };
    }
    function dispatch(ref, key, args, expected, origin) {
      return commands.dispatch(key, args, expected, context(ref), origin);
    }
    function editor(ref) {
      check();
      if (editors.has(ref.id) && ref.owner === owner.owner) return editors.get(ref.id);
      const ctx = context(ref);
      if (!ctx.textTarget) throw refusal('inapplicable', 'Document root has no text editor');
      const source = ctx.editor;
      const view = {};
      for (const key of Object.keys(source)) {
        if (key === 'dispatch') {
          view.dispatch = ({ kind, ...args }, revision, origin) => {
            check();
            return commands.dispatch(
              commandKey(kind),
              args,
              { epoch: owner.epoch, revision },
              ctx,
              origin,
            );
          };
        } else if (key === 'subscribe' || key === 'subscribeOwner') {
          view[key] = (...args) => {
            check();
            const off = source[key](...args);
            cleanup.add(off);
            return () => {
              cleanup.delete(off);
              off();
            };
          };
        } else if (typeof source[key] === 'function') {
          view[key] = (...args) => {
            check();
            return source[key](...args);
          };
        } else
          Object.defineProperty(view, key, {
            enumerable: true,
            get() {
              check();
              return source[key];
            },
          });
      }
      editors.set(ref.id, Object.freeze(view));
      return view;
    }
    return Object.freeze({
      key: slot.key,
      owner: owner.owner,
      root,
      target,
      first: owner.first,
      epoch: owner.epoch,
      get closed() {
        return !live;
      },
      get needsCloseDecision() {
        check();
        return slot.clients === 1 && owner.head.dirty;
      },
      get dirty() {
        check();
        return owner.head.dirty;
      },
      get stored() {
        check();
        return slot.binding.stored;
      },
      get revision() {
        check();
        return owner.head.revision;
      },
      route(id) {
        check();
        return structuredClone(owner.route(id));
      },
      editor,
      moveChild(parent, role, child, index) {
        check();
        if (parent.owner !== root.owner || child.owner !== root.owner)
          throw refusal('forbidden', 'Foreign structural target');
        return dispatch(
          root,
          commandKey('move'),
          { parent: parent.id, role, child: child.id, index },
          { epoch: owner.epoch, revision: owner.head.revision },
        );
      },
      parent(ref) {
        check();
        return runtime.parent(ref);
      },
      settings(ref) {
        check();
        return runtime.settings(ref);
      },
      subscribeStructure(ref, changed, failed) {
        check();
        const off = runtime.subscribeStructure(ref, changed, failed);
        cleanup.add(off);
        return () => {
          cleanup.delete(off);
          off();
        };
      },
      type(ref) {
        check();
        return runtime.type(ref);
      },
      targets(ref, role) {
        check();
        return runtime.targets(ref, role);
      },
      get oldestUndoableRevision() {
        check();
        return owner.history.oldestUndoableRevision;
      },
      describe(ref = owner.first) {
        return commands.describe(context(ref));
      },
      dispatch,
      save() {
        return dispatch(
          root,
          commandKey('save'),
          {},
          { epoch: owner.epoch, revision: owner.head.revision },
        );
      },
      work() {
        check();
        return runtime.work();
      },
      onClose(dispose) {
        check();
        cleanup.add(dispose);
        return () => cleanup.delete(dispose);
      },
      close({ discard = false } = {}) {
        if (!live) return;
        if (slot.clients === 1 && owner.head.dirty && !discard)
          throw refusal('dirty', 'Save or explicitly discard the last dirty Document');
        slot.clients--;
        live = false;
        const failures = [];
        for (const off of cleanup) {
          try {
            off();
          } catch (e) {
            failures.push(e);
          }
        }
        cleanup.clear();
        editors.clear();
        release(slot);
        if (failures.length) throw new AggregateError(failures, 'Resource cleanup failed');
      },
    });
  }
  async function acquire(key, { seed, ref, signal, actor } = {}) {
    fileKey(key);
    signal?.throwIfAborted();
    let slot = slots.get(key);
    if (slot && seed) throw refusal('conflict', 'Filename already bound');
    if (!slot) {
      slot = { key, refs: 1, clients: 0 };
      slots.set(key, slot);
      slot.ready = load(slot, seed);
    } else slot.refs++;
    let abort;
    try {
      const owner = await (signal
        ? Promise.race([
            slot.ready,
            new Promise((_, reject) => {
              abort = () => reject(signal.reason);
              signal.addEventListener('abort', abort, { once: true });
            }),
          ])
        : slot.ready);
      signal?.throwIfAborted();
      const target = Object.freeze(ref ? { ...ref } : { owner: owner.owner, id: owner.root });
      requireValue(target.owner === owner.owner, 'Stored Document identity mismatch');
      owner.runtime.type(target);
      return lease(slot, target, actor);
    } catch (e) {
      release(slot);
      throw e;
    } finally {
      if (abort) signal.removeEventListener('abort', abort);
    }
  }
  return Object.freeze({
    open: acquire,
    create: (key, options = {}) =>
      acquire(key, { ...options, seed: options.seed ?? newDocument(undefined, options.text) }),
  });
}
