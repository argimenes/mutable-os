/** Read through public ports from the earliest observer. Assertions run outside observers
 * whose failures the runtime is required to isolate. One white-box fault injection
 * distinguishes a corrupt installation from a reversible admission failure.
 *
 * Glossary
 * [Publication](../../ontology/glossary.md#term-publication) — Observers see an installed revision.
 * [Content token](../../ontology/glossary.md#term-content-token) — Replay restores the identity checked by manual save.
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — Compare counters as unrelated membership grows.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry, createRuntime, materialiseCells } from '../index.ts';
import { installFoundation, trialGraph, refs, types } from '../extensions/foundation.ts';
import { Properties } from '../core/properties.ts';

const root = refs.document;
const next = { owner: root.owner, id: 'next' };
/** Start a headless owner containing one editable word. Additional siblings stress isolation. */
function openDocument(historyLimit, siblings = 0) {
  const registry = createRegistry();
  installFoundation(registry);
  const graph = trialGraph('w🌱rd');
  for (let i = 0; i < siblings; i++) {
    const target = { owner: root.owner, id: 'other-' + i };
    graph.blocks.push({ ...target, type: types.text, text: 'unrelated' });
    graph.edges.push({ from: root, role: 'content', to: target });
  }
  const runtime = createRuntime(registry, graph, { historyLimit });
  return { runtime, editor: runtime.editor(refs.text), owner: runtime.documentAuthority(root) };
}

/** Split off the final two scalars in one revision; each direction changes topology and text together. */
function splitWord(runtime, revision) {
  return runtime.assemble(
    root,
    {
      create: [{ id: next.id, type: types.text, text: 'rd' }],
      place: [{ child: next.id, parent: root.id, role: 'content', index: 1 }],
      truncate: { block: refs.text.id, at: 2 },
    },
    revision,
  );
}

test('the earliest observer sees coherent content, ownership, revisions, history and checkpoint identity on commit and replay', () => {
  const { runtime, editor, owner } = openDocument();
  const events = [];
  const failures = [];
  let latest;
  const snapshot = (delta) => {
    latest = delta;
    const ids = runtime.targets(root, 'content').map((ref) => ref.id);
    const child = ids.includes(next.id);
    return {
      revision: owner.revision,
      base: delta.baseRevision,
      block: runtime.editorRevision(refs.text),
      parent: runtime.relationshipRevision(root),
      child: child && runtime.relationshipRevision(next),
      reciprocal: child && runtime.parent(next),
      dirty: owner.dirty,
      undo: owner.history.canUndo,
      redo: owner.history.canRedo,
      text: editor.read(),
      ids,
      property: editor.mark(1, delta.revision),
      detail: editor.detail(delta, 1).after,
      sameDelta: editor.publishing === delta,
    };
  };
  editor.subscribe(
    (delta) => events.push(snapshot(delta)),
    undefined,
    (e) => failures.push(e.message),
  );
  editor.subscribe(
    () => owner.replay('undo', owner.revision),
    undefined,
    (e) => failures.push(e.message),
  );
  const phases = [];
  runtime.subscribeStructure(root, (event) =>
    phases.push([event.phase, editor.publishing?.revision]),
  );
  owner.subscribeOwner('revision', (state) =>
    phases.push(['owner', state.revision, editor.publishing?.revision]),
  );
  editor.dispatch({ kind: 'annotate', type: types.red, start: 0, end: 1 }, 0);
  owner.history.checkpoint()();
  splitWord(runtime, 1);
  owner.replay('undo', 2);
  owner.replay('redo', 3);
  const property = { id: 1, segment: 1, type: types.red, start: 0, end: 1 };
  const expected = [
    [1, undefined, false, true, false, 'w🌱rd', false],
    [2, 2, true, true, false, 'w🌱', true],
    [3, 3, false, false, true, 'w🌱rd', false],
    [4, 4, true, true, false, 'w🌱', true],
  ].map(([revision, parent, hasChild, dirty, redo, text]) => ({
    revision,
    base: revision - 1,
    block: revision,
    parent,
    child: hasChild && revision,
    reciprocal: hasChild && { parent: root, role: 'content' },
    dirty,
    undo: true,
    redo,
    text,
    ids: hasChild ? [refs.text.id, next.id] : [refs.text.id],
    property,
    detail: property,
    sameDelta: true,
  }));
  assert.deepEqual(events, expected);
  assert.deepEqual(failures, ['mutation during admission or publication']);
  assert.deepEqual(phases, [
    ['owner', 1, 1],
    ...[2, 3, 4].flatMap((rev) => [
      ['release', rev],
      ['mount', rev],
      ['owner', rev, rev],
    ]),
  ]);
  assert.equal(editor.publishing, undefined);
  assert.throws(() => editor.detail(latest, 1), /outside target publication/);
  runtime.dispose();
});

test('branch divergence and finite history release the last inactive editor exactly once', () => {
  for (const disposition of ['branch', 'eviction', 'shutdown']) {
    const { runtime, editor, owner } = openDocument(1);
    splitWord(runtime, 0);
    const retained = runtime.editor(next);
    const cells = materialiseCells(retained);
    const cell = cells.at(0);
    const closes = [];
    retained.subscribe(
      () => {},
      () => {
        closes.push(['block']);
        if (disposition === 'shutdown') assert.throws(() => editor.publishing, /disposed/);
        else assert.equal(editor.publishing, undefined);
        cells.dispose();
        if (disposition !== 'shutdown')
          assert.throws(() => owner.replay('undo', owner.revision), /publication/);
      },
    );
    retained.subscribeOwner(
      'dirty',
      () => {},
      () => closes.push(['owner']),
    );
    const withdraw = retained.subscribe(
      () => {},
      () => closes.push(['withdrawn']),
    );
    withdraw();
    owner.replay('undo', 1);
    assert.throws(() => cells.at(0), /retired/i);
    owner.replay('redo', 2);
    assert.equal(runtime.editor(next), retained);
    assert.equal(cells.at(0), cell);
    assert.deepEqual(closes, []);
    if (disposition === 'eviction') {
      runtime.assemble(root, { retire: [next.id], place: [] }, 3);
    } else {
      owner.replay('undo', 3);
    }
    if (disposition === 'shutdown') {
      // Both public ports are already revoked while terminal hooks run.
      runtime.dispose();
      assert.deepEqual(closes, [['owner'], ['block']]);
      assert.equal(runtime.work().listenerFailures, 0);
    } else {
      const beforeRelease = editor.revision;
      editor.dispatch({ kind: 'replace', start: 0, end: 0, text: '!' }, beforeRelease);
      assert.deepEqual(closes, [['block'], ['owner']]);
      assert.equal(runtime.work().listenerFailures, 0);
      runtime.dispose();
      assert.equal(closes.length, 2);
    }
    assert.equal(cells.length, 0);
    assert.equal(cells.at(0), undefined);
  }
});

test('failed view capture and throwing range accessors preserve revision, allocated IDs and history', () => {
  const { runtime, owner, editor } = openDocument();
  assert.throws(
    () =>
      editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'x' }, 0, {
        occurrence: {},
        get after() {
          throw Error('withdrew selection');
        },
      }),
    /withdrew selection/,
  );
  const badRange = {
    start: 0,
    get end() {
      throw Error('range withdrawn');
    },
  };
  assert.throws(
    () =>
      editor.dispatch(
        {
          kind: 'annotateMany',
          type: types.red,
          ranges: [{ start: 0, end: 1 }, badRange],
        },
        0,
      ),
    /range withdrawn/,
  );
  assert.equal(owner.revision, 0);
  assert.equal(owner.dirty, false);
  assert.equal(owner.history.canUndo, false);
  assert.equal(editor.read(), 'w🌱rd');
  editor.dispatch({ kind: 'annotate', type: types.red, start: 0, end: 1 }, 0);
  assert.equal(editor.marks()[0].id, 1);
  runtime.dispose();
});

test('an unexpected installer fault revokes the affected owner and permits clean disposal', () => {
  const { runtime, editor, owner } = openDocument();
  const otherOwner = runtime.documentAuthority(refs.workspace);
  const original = Properties.prototype.installPropertyChanges;
  let notifications = 0;
  owner.subscribeOwner('revision', () => notifications++);
  // Inject after the prepared splice writes and before the journal advances.
  Properties.prototype.installPropertyChanges = () => {
    throw Error('injected index failure');
  };
  try {
    assert.throws(
      () => editor.dispatch({ kind: 'replace', start: 0, end: 1, text: 'X' }, 0),
      (error) =>
        /installation failed/.test(error.message) &&
        error.cause.message === 'injected index failure',
    );
  } finally {
    Properties.prototype.installPropertyChanges = original;
  }
  assert.equal(notifications, 0);
  for (const read of [
    () => owner.dirty,
    () => editor.read(),
    () => runtime.members(root.owner),
    () => runtime.targets(root, 'content'),
  ]) {
    assert.throws(read, /installation failed/);
  }
  assert.equal(otherOwner.revision, 0);
  runtime.dispose();
});

test('one local edit and owner replay have constant measured work across unrelated Block subscribers', () => {
  const run = (siblings) => {
    const { runtime, editor, owner } = openDocument(undefined, siblings);
    for (const ref of runtime.targets(root, 'content').slice(1)) {
      runtime.editor(ref).subscribe(() => assert.fail('unrelated delivery'));
    }
    const before = { ...runtime.work(), ...runtime.diagnostics() };
    editor.dispatch({ kind: 'replace', start: 1, end: 1, text: '!' }, 0);
    owner.replay('undo', 1);
    const after = { ...runtime.work(), ...runtime.diagnostics() };
    const costs = Object.fromEntries(
      Object.keys(before).map((key) => [key, after[key] - before[key]]),
    );
    runtime.dispose();
    return costs;
  };
  const local = run(0);
  assert.equal(local.transactions, 2);
  for (const key of [
    'textReads',
    'markReads',
    'unitsJoined',
    'deliveries',
    'eligibleBlockListeners',
    'listenerFailures',
    'segmentVisits',
  ]) {
    assert.equal(local[key], 0, key);
  }
  assert.deepEqual(run(500), local);
});

test('owner eligibility counts each channel when it takes its delivery snapshot', () => {
  const { runtime, editor, owner } = openDocument();
  const events = [];
  owner.subscribeOwner('revision', () => {
    events.push('revision');
    owner.subscribeOwner('dirty', (metadata) => events.push(metadata.dirty));
  });
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text: '!' }, 0);
  owner.history.checkpoint()();
  assert.deepEqual(events, ['revision', true, false]);
  assert.equal(runtime.diagnostics().eligibleOwnerListeners, 3);
  assert.equal(runtime.diagnostics().ownerDeliveries, 3);
  runtime.dispose();
});
