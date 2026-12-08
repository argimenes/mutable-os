import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry, createRuntime } from '../index.ts';
import { installFoundation, trialGraph, refs, types } from '../extensions/foundation.ts';
import { anchorTypes, fixture, Indexed } from '../qualification/i1c/anchors.mjs';
import { sequences, rng, source } from '../qualification/i1c/workloads.mjs';

function siblings() {
  const graph = trialGraph('abc'),
    ref = { owner: refs.text.owner, id: 'sibling' },
    registry = createRegistry();
  installFoundation(registry);
  graph.blocks.push({ ...ref, type: types.text, text: 'xyz' });
  graph.edges.push({ from: refs.document, to: ref, role: 'content' });
  const runtime = createRuntime(registry, graph);
  return { runtime, a: runtime.editor(refs.text), b: runtime.editor(ref) };
}
const send = (e, cmd) => e.dispatch(cmd, e.revision);
test('reject runtime disposal atomically throughout block and owner publication, continue after failure', () => {
  const { runtime, a, b } = siblings(),
    events = [];
  a.subscribe(
    () => {
      events.push('bad');
      runtime.dispose();
    },
    undefined,
    (e) => events.push(e.message),
  );
  a.subscribe(() => events.push('good'));
  b.subscribeOwner('revision', () => {
    assert.throws(() => runtime.dispose(), /publication/);
    events.push('owner');
  });
  const op = { kind: 'replace', start: 0, end: 0, text: '!' };
  send(a, op);
  send(a, op);
  assert.deepEqual(events, [
    'bad',
    'cannot dispose during admission or publication',
    'good',
    'owner',
    'good',
    'owner',
  ]);
  assert.equal(runtime.work().listenerFailures, 1);
  assert.equal(b.read(), 'xyz');
  runtime.dispose();
  runtime.dispose();
  assert.throws(() => b.read(), /disposed/);
});
test('owner metadata is filtered by dependency, content is local, no-op and rejection are quiet', () => {
  const { a, b, runtime } = siblings(),
    revs = [],
    dirty = [];
  let local = 0,
    closed = 0;
  b.subscribe(() => local++);
  b.subscribeOwner(
    'revision',
    (s) => revs.push(s.revision),
    () => closed++,
  );
  const off = b.subscribeOwner('dirty', (s) => dirty.push(s.dirty));
  send(a, { kind: 'replace', start: 0, end: 1, text: 'Q' });
  send(a, { kind: 'replace', start: 0, end: 1, text: 'Q' });
  assert.throws(() => a.dispatch({ kind: 'undo' }, 0));
  send(a, { kind: 'undo' });
  send(a, { kind: 'redo' });
  off();
  send(a, { kind: 'undo' });
  assert.deepEqual(revs, [1, 2, 3, 4]);
  assert.deepEqual(dirty, [true, false, true]);
  assert.equal(local, 0);
  assert.equal(runtime.diagnostics().ownerDeliveries, 7);
  runtime.dispose();
  assert.equal(closed, 1);
});
test('large text splices and Unicode conversions match an independent scalar-array oracle', () => {
  const random = rng(77),
    initial = source(13000);
  let chars = Array.from(initial);
  const candidates = Object.values(sequences).map((make) => make(initial));
  for (let i = 0; i < 260; i++) {
    const n = chars.length,
      a = random(n + 1),
      b = a + random(Math.min(n - a, 310) + 1);
    const text = i % 37 === 0 ? source(3500) : ['', 'a', '🦋', 'ب\né'][random(4)],
      old = chars.slice(a, b).join('');
    chars.splice(a, b - a, ...text);
    for (const seq of candidates) {
      assert.equal(seq.slice(a, b), old);
      seq.prepare(a, b, text).install();
      const p = Math.min(a + 1, chars.length),
        unit = chars.slice(0, p).join('').length;
      assert.equal(seq.unit(p), unit);
      assert.equal(seq.scalar(unit), p);
      if (chars[p]?.length === 2) assert.throws(() => seq.scalar(unit + 1));
      if (i % 13 === 0) assert.equal(seq.read(), chars.join(''));
      // Exact undo/redo including arbitrary and fully consumed leaf boundaries.
      seq.prepare(a, a + Array.from(text).length, old).install();
      seq.prepare(a, b, text).install();
    }
  }
  for (const seq of candidates) assert.equal(seq.read(), chars.join(''));
});
test('candidate queries, affinities, consumption and exact inverse match reconstructed membership', () => {
  const rand = rng(2841),
    n = 180,
    marks = fixture(n, 87, 'hot'),
    all = Object.values(anchorTypes).map((build) => build(n));
  for (const model of all) for (const m of marks) model.add(m);
  let labels = Array.from(
    { length: n },
    (_, i) => new Set(marks.filter((m) => m.start <= i && i < m.end).map((m) => m.id)),
  );
  const headers = new Map(marks.map((m) => [m.id, m]));
  for (let i = 0; i < 160; i++) {
    const length = labels.length,
      a = rand(length + 1),
      b = Math.min(length, a + rand(7)),
      k = rand(5);
    const members = new Set(),
      prefix = labels.slice(0, a),
      suffix = labels.slice(b);
    for (const id of headers.keys()) {
      const left = labels[a - 1]?.has(id),
        right = labels[b]?.has(id),
        inside = labels.slice(a, b).some((set) => set.has(id));
      const m = headers.get(id);
      if (
        (left && right) ||
        (a === b && ((left && m.right) || (right && m.left))) ||
        (inside && !prefix.some((set) => set.has(id)) && !suffix.some((set) => set.has(id)))
      )
        members.add(id);
    }
    const expected = prefix.concat(
      Array.from({ length: k }, () => new Set(members)),
      suffix,
    );
    const snapshot = (sets) =>
      [...headers.keys()].flatMap((id) => {
        const first = sets.findIndex((s) => s.has(id)),
          end = sets.findLastIndex((s) => s.has(id)) + 1;
        return first < 0 ? [] : [{ ...headers.get(id), start: first, end }];
      });
    const before = snapshot(labels),
      after = snapshot(expected);
    for (const model of all) {
      const order = () => model.values().sort((x, y) => x.id - y.id);
      const history = model.edit(a, b, k);
      assert.deepEqual(order(), after);
      assert.deepEqual(
        model
          .query(a, a + 1)
          .map((m) => m.id)
          .sort((a, b) => a - b),
        [...(expected[a] ?? [])].sort((a, b) => a - b),
      );
      model.edit(a, a + k, b - a);
      for (const m of history) {
        model.remove(m.id);
        model.add(m);
      }
      assert.deepEqual(order(), before);
      model.edit(a, b, k);
    }
    labels = expected;
  }
});
test('shared sparse handles survive disjoint prefix insertion and are reclaimed at retirement', () => {
  const m = new Indexed(true);
  for (const mark of fixture(100000, 10000, 'shared')) m.add(mark);
  const first = m.records.get(0),
    second = m.records.get(1);
  assert.equal(first.start, second.start);
  m.edit(0, 0, 4);
  assert.equal(m.records.get(0), first);
  assert.equal(m.work.written, 0);
  m.edit(50004, 50009, 0);
  assert.equal(m.records.size, 0);
  assert.equal(m.ends.pages.length, 0);
  assert.equal(m.work.allocated, m.work.released);
});

test('history preimage units survive Undo and release on divergent edits or disposal', () => {
  const { a, runtime } = siblings();
  send(a, { kind: 'replace', start: 0, end: 3, text: '🦋' });
  assert.equal(runtime.diagnostics().historyUnits, 5);
  send(a, { kind: 'undo' });
  assert.equal(runtime.diagnostics().historyUnits, 5);
  send(a, { kind: 'replace', start: 1, end: 1, text: 'z' });
  assert.equal(runtime.diagnostics().historyUnits, 1);
  runtime.dispose();
  assert.equal(runtime.diagnostics().historyUnits, 0);
});

test('large prefix edit bounds reindexing and sparse Cell demand to the active Block', async () => {
  const { materialiseCells } = await import('../index.ts');
  const r = createRegistry();
  installFoundation(r);
  const rt = createRuntime(r, trialGraph(source(1000000)));
  const e = rt.editor(refs.text),
    cells = materialiseCells(e),
    held = cells.at(800000),
    pre = rt.diagnostics();
  send(e, { kind: 'replace', start: 0, end: 0, text: '🦋' });
  assert.equal(cells.at(800001), held);
  const post = rt.diagnostics();
  assert(post.unitsIndexed - pre.unitsIndexed <= 2050);
  assert(post.directoryWrites - pre.directoryWrites < 2000);
  assert.equal(post.unitsJoined - pre.unitsJoined, 0);
  assert.equal(rt.work().textReads, 0);
  rt.dispose();
  assert.equal(cells.length, 0);
});

test('lazy Cell reads within an earlier subscriber observe one coherent accepted generation', async () => {
  const { materialiseCells } = await import('../index.ts'),
    { a, runtime } = siblings();
  let cells, observed;
  a.subscribe(() => {
    observed = [cells.length, cells.at(0), cells.at(1)];
  });
  cells = materialiseCells(a);
  const first = cells.at(0);
  send(a, { kind: 'replace', start: 0, end: 0, text: 'Q' });
  assert.equal(observed[0], 4);
  assert.equal(observed[1].scalar, 'Q');
  assert.equal(observed[2], first);
  assert.equal(cells.at(0), observed[1]);
  assert.equal(a.publishing, undefined);
  runtime.dispose();
  assert.equal(cells.at(0), undefined);
});

test('continuous prefix typing keeps text and optional Cell directories bounded', async () => {
  const { CellRuns } = await import('../core/cell-runs.ts');
  const { TextBuffer } = await import('../core/text-buffer.ts');
  const buffer = new TextBuffer('a'.repeat(2048));
  const work = { allocated: 0, copied: 0, released: 0, indexWrites: 0, lookups: 0 };
  const cells = new CellRuns(buffer.length, (a, b) => buffer.slice(a, b), work);
  const held = cells.at(17);
  for (let i = 0; i < 2000; i++) {
    buffer.prepare(i, i, 'b').install();
    cells.splice(i, 0, 1);
  }
  assert.equal(buffer.read(), 'b'.repeat(2000) + 'a'.repeat(2048));
  assert.equal(cells.at(2017), held);
  assert(buffer.count < 12);
  assert(work.indexWrites < 50000);
  cells.close();
});
