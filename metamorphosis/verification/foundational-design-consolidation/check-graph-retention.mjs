/** Compare live graph ownership and retired-editor closure with a separate snapshot model.
 * Run with node --experimental-strip-types from any directory. The model retains five
 * before/after snapshots and uses its own arrays for simple moves, assemblies and replay.
 *
 * Glossary
 * [Membership](../../ontology/glossary.md#term-ownership-membership) — the position of one active child in a parent's role.
 * [Revision](../../ontology/glossary.md#term-revision) — count of accepted owner changes, including replay.
 * [Lease](../../ontology/glossary.md#term-lease) — revocable client access. This probe calls graph authority directly, without leases or views.
 */
import assert from 'node:assert/strict';
import { createRegistry, createRuntime } from '../../chrysalis-i/index.ts';
import { installFoundation, types } from '../../chrysalis-i/extensions/foundation.ts';

const registry = createRegistry();
installFoundation(registry);
const root = { owner: 'harbour', id: 'root' };
const other = { owner: 'library', id: 'root' };
const ref = (id) => ({ owner: root.owner, id });
const historyLimit = 5;
const runtime = createRuntime(
  registry,
  {
    blocks: [root, other].flatMap((owner) => [
      { ...owner, type: types.document },
      { owner: owner.owner, id: 'permanent', type: types.text, text: 'anchor' },
    ]),
    edges: [root, other].map((owner) => ({
      from: owner,
      role: 'content',
      to: { owner: owner.owner, id: 'permanent' },
    })),
  },
  { historyLimit },
);
const authority = runtime.documentAuthority(root);
const library = runtime.documentAuthority(other);
const editors = new Map();
const undo = [];
const redo = [];
const operations = { create: 0, retire: 0, move: 0, undo: 0, redo: 0 };
let children = ['permanent'];
let revision = 0;
let nextId = 0;
let seed = 42731;
/** Deterministic choice for reproducible overlapping holds, finite history eviction and branch discard. */
function choose(limit) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed / 4294967296) * limit);
}

/** Advance the independent owner model and retain exactly the before/after child inventories
 * of this action. Crossing membership contributes a restoration claim for this ID only. */
function retainChange(after, boundary) {
  undo.push({ before: children, after, boundary });
  redo.length = 0;
  if (undo.length > historyLimit) undo.shift();
  children = after;
  revision++;
}

/** Compare every externally retained editor against the model. Undo and redo preserve
 * identity; dropping the final crossing from history closes an inactive editor exactly once. */
function checkObservableState() {
  assert.deepEqual(
    runtime.targets(root, 'content').map((child) => child.id),
    children,
  );
  assert.equal(authority.revision, revision);
  assert.equal(authority.history.canUndo, !!undo.length);
  assert.equal(authority.history.canRedo, !!redo.length);
  for (const [id, state] of editors) {
    if (children.includes(id)) {
      assert.equal(runtime.editor(ref(id)), state.editor);
      assert.equal(state.editor.read(), id);
      assert.deepEqual(runtime.parent(ref(id)), { parent: root, role: 'content' });
      assert.equal(state.closes, 0);
    } else {
      assert.throws(() => runtime.editor(ref(id)), /unknown/);
      assert.throws(() => state.editor.read(), /retired|closed/i);
      const canRestore = [...undo, ...redo].some((entry) => entry.boundary === id);
      assert.equal(state.closes, canRestore ? 0 : 1);
    }
  }
  assert.equal(library.revision, 0);
  assert(!library.dirty);
}

try {
  for (let step = 0; step < 360; step++) {
    const request = choose(5);
    if (request === 0 && undo.length) {
      const entry = undo.pop();
      redo.push(entry);
      authority.replay('undo', revision++);
      children = entry.before;
      operations.undo++;
    } else if (request === 1 && redo.length) {
      const entry = redo.pop();
      undo.push(entry);
      authority.replay('redo', revision++);
      children = entry.after;
      operations.redo++;
    } else if (request === 2 && children.length > 1) {
      const id = children.filter((id) => id !== 'permanent')[choose(children.length - 1)];
      runtime.assemble(root, { place: [], retire: [id] }, revision);
      retainChange(
        children.filter((child) => child !== id),
        id,
      );
      operations.retire++;
    } else if (request === 3 && children.length > 1) {
      const from = choose(children.length);
      const to = (from + 1 + choose(children.length - 1)) % children.length;
      const after = [...children];
      const [id] = after.splice(from, 1);
      after.splice(to, 0, id);
      runtime.move(root, { child: id, parent: root.id, role: 'content', index: to }, revision);
      retainChange(after);
      operations.move++;
    } else {
      const id = 'line-' + ++nextId;
      const index = choose(children.length + 1);
      runtime.assemble(
        root,
        {
          create: [{ id, type: types.text, text: id }],
          place: [{ child: id, parent: root.id, role: 'content', index }],
        },
        revision,
      );
      const after = [...children];
      after.splice(index, 0, id);
      retainChange(after, id);
      const state = { editor: runtime.editor(ref(id)), closes: 0 };
      state.editor.subscribe(
        () => {},
        () => state.closes++,
      );
      editors.set(id, state);
      operations.create++;
    }
    checkObservableState();
  }
} finally {
  runtime.dispose();
}
for (const { closes } of editors.values()) assert.equal(closes, 1);
console.log(
  JSON.stringify({
    revisions: revision,
    historyLimit,
    operations,
    editorsClosedExactlyOnce: editors.size,
  }),
);
