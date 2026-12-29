/** Terminal lifetime through real independent writers and deliberately static views.
 * Glossary. One [occurrence](../../ontology/glossary.md#term-occurrence) borrows a
 * [Block](../../ontology/glossary.md#concept-block) until release or writer retirement. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createRegistry, createIndependentBlock, createRuntime } from '../index.ts';
import { createViews } from '../html.ts';
import { installFoundation, types } from '../extensions/foundation.ts';

const insert = { kind: 'replace', start: 0, end: 0, text: '!' };

/** Render exactly once. No presenter registers for delta or owner publication.
 * Retain issued ports to challenge invalidation after DOM withdrawal. */
function fixture(t, duringMount = () => {}) {
  const registry = createRegistry();
  installFoundation(registry);
  const views = createViews();
  const dom = new JSDOM('<main><aside></aside></main>', { pretendToBeVisual: true });
  const surface = dom.window.document.querySelector('main');
  const rows = [];
  const blocks = ['a', 'b'].map(id =>
    createIndependentBlock(registry, { owner: null, id, type: types.text, text: id }));
  t.after(() => {
    for (const block of blocks) block.dispose();
    dom.window.close();
  });
  views.registerIndependentText(types.text, port => {
    const editor = port.editor();
    port.host.textContent = editor.read();
    const row = { editor, host: port.host, releases: 0 };
    rows.push(row);
    port.onClose(() => row.releases++);
    duringMount(port, rows.length);
  });
  return { registry, surface, rows, blocks,
    mount: (block, locked) => views.mountIndependentText(block, surface, locked) };
}

test('static read-only and editable mounts expire independently of provider subscriptions', t => {
  const { surface, rows, blocks: [a, b], mount } = fixture(t);
  const release = mount(a);
  mount(a, true);
  mount(b);
  rows[0].editor.dispatch(insert, 0);
  release();
  release();
  assert.throws(() => rows[0].editor.dispatch(insert, 1), /closed/);
  assert.throws(() => rows[1].editor.dispatch(insert, 1), /read-only/);
  assert.equal(a.editor.read(), '!a');
  mount(a);
  rows[3].editor.dispatch({ kind: 'undo' }, 1);
  assert.equal(a.editor.read(), 'a');
  a.dispose();
  a.dispose();
  assert.deepEqual(rows.map(row => row.releases), [1, 1, 0, 1]);
  assert.deepEqual(rows.map(row => row.host.isConnected), [false, false, true, false]);
  assert.throws(() => rows[3].editor.dispatch(insert, 2), /closed/);
  rows[2].editor.dispatch(insert, 0);
  assert.equal(b.editor.read(), '!b');
  b.dispose();
  assert.equal(surface.innerHTML, '<aside></aside>');
});

test('failed transfer preserves both static occurrences, successful adoption releases only old borrows', t => {
  const { registry, rows, blocks: [a], mount } = fixture(t);
  const root = { owner: 'receiver', id: 'D' };
  const peer = { owner: root.owner, id: 'p' };
  const runtime = createRuntime(registry, {
    blocks: [{ ...root, type: types.document }, { ...peer, type: types.text, text: 'peer' }],
    edges: [{ from: root, to: peer, role: 'content' }],
  });
  t.after(() => runtime.dispose());
  mount(a);
  mount(a, true);
  const adopt = (role, sourceRevision) => runtime.adoptIndependentBlock(
    root, a, { parent: root.id, role, index: 1 }, { sourceRevision, targetRevision: 0 });
  assert.throws(() => adopt('absent', 0));
  assert.ok(rows.every(row => row.host.isConnected && !row.releases));
  rows[0].editor.dispatch(insert, 0);
  const receipt = adopt('content', 1);
  assert.equal(receipt.block, a);
  assert.deepEqual(rows.map(row => row.releases), [1, 1]);
  assert.ok(rows.every(row => !row.host.isConnected));
  assert.throws(() => rows[0].editor.dispatch(insert, 1), /closed/);
  a.dispose();
  assert.equal(runtime.editor(receipt.reference).read(), '!a');
});

test('terminal arrival during presentation refuses stale success and unwinds late acquisitions', t => {
  let late = 0;
  const { blocks: [a], rows, mount } = fixture(t, port => {
    a.dispose();
    port.onClose(() => late++);
  });
  assert.throws(() => mount(a), /closed|retired/);
  assert.equal(late, 1);
  assert.equal(rows[0].releases, 1);
  assert.equal(rows[0].host.isConnected, false);
});

test('failed mount and failing cleanup spare siblings and leave no active port', t => {
  const { blocks: [a], rows, mount } = fixture(t, (port, count) => {
    if (count === 1) throw Error('provider failed');
    if (count === 2) port.onClose(() => { throw Error('cleanup failed'); });
  });
  assert.throws(() => mount(a), /provider failed/);
  assert.throws(() => rows[0].editor.dispatch(insert, 0), /closed/);
  const release = mount(a);
  mount(a);
  assert.throws(release, /release failed/);
  release();
  rows[2].editor.dispatch(insert, 0);
  assert.equal(a.editor.read(), '!a');
  a.dispose();
  assert.deepEqual(rows.map(row => row.releases), [1, 1, 1]);
  assert.ok(rows.every(row => !row.host.isConnected));
});

test('one terminal registration per static mount, no reacquisition or traversal on typing', t => {
  const { blocks: [a, b], mount, rows } = fixture(t);
  // Count actual listener calls and releases on a forwarding borrow. Native
  // writer and Block getters retain their normal revision and seal checks.
  let registrations = 0, deliveries = 0, active = 0, reads = 0;
  const editor = a.editor;
  const counted = Object.create(editor, {
    read: { value() { reads++; return editor.read(); } },
    subscribe: { value(receive, close, fail) {
      registrations++;
      active++;
      const withdraw = editor.subscribe(value => { deliveries++; receive(value); }, close, fail);
      return () => { active--; withdraw(); };
    } },
  });
  const borrow = Object.create(a, { editor: { value: counted } });
  const release = mount(borrow);
  const peers = Array.from({ length: 12 }, () => mount(b));
  for (let i = 0; i < 3; i++) editor.dispatch(insert, i);
  assert.deepEqual([registrations, deliveries, active, reads, rows.length], [1, 3, 1, 1, 13]);
  release();
  release();
  editor.dispatch(insert, 3);
  assert.deepEqual([active, deliveries, reads, b.revision], [0, 3, 1, 0]);
  for (const close of peers) close();
});
