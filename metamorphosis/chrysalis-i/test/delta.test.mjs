import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, createRegistry } from '@metamorphosis/chrysalis-i1';
import { installFoundation, refs, trialGraph, types } from '@metamorphosis/chrysalis-i1/foundation';

function trial(length) {
  const reg = createRegistry();
  installFoundation(reg);
  const policies = [];
  for (const includeStart of [true, false])
    for (const includeEnd of [true, false]) {
      const type = {
        key: 'independent/colour' + policies.length + '@1',
        label: 'Colour',
        includeStart,
        includeEnd,
      };
      reg.install({ annotations: [type] });
      policies.push(type);
    }
  const runtime = createRuntime(reg, trialGraph('a'.repeat(length))),
    editor = runtime.editor(refs.text);
  const send = (c) => editor.dispatch(c, editor.revision);
  const mark = (start, end, type = types.red) => send({ kind: 'annotate', start, end, type });
  const replace = (start, end, text) => send({ kind: 'replace', start, end, text });
  return { editor, runtime, send, mark, replace, policies };
}
test('compact forward, inverse and redo preserve suffix IDs with bounded directory and overlap work', () => {
  const { runtime, editor, mark, replace, send } = trial(20050);
  for (let i = 0; i < 10000; i++) mark(i + 10000, i + 10002);
  const initial = editor.mark(1),
    deltas = [];
  editor.subscribe((d) => deltas.push(d));
  const before = runtime.diagnostics(),
    work = runtime.work();
  replace(0, 0, '🦋');
  send({ kind: 'undo' });
  send({ kind: 'redo' });
  assert.deepEqual(editor.mark(1), { ...initial, start: 10001, end: 10003 });
  assert.deepEqual(
    deltas.map((d) => d.properties.length),
    [0, 0, 0],
  );
  assert.equal(runtime.work().segmentVisits, work.segmentVisits);
  assert.equal(runtime.work().markReads, work.markReads);
  assert.equal(runtime.work().textReads, work.textReads);
  assert.equal(runtime.work().blockReads, work.blockReads);
  const after = runtime.diagnostics();
  for (const k of [
    'historyPropertyChanges',
    'boundaryWrites',
    'intervalIndexSteps',
    'anchorsRelocated',
    'unitsJoined',
  ])
    assert.equal(after[k], before[k], k);
  assert(after.anchorIndexSteps - before.anchorIndexSteps < 1100);
  assert.equal(editor.intersect(15001, 15002).length, 2);
  assert(runtime.diagnostics().intervalIndexSteps - after.intervalIndexSteps < 45);
  runtime.dispose();
  assert.equal(runtime.diagnostics().liveAnchors + runtime.diagnostics().historyPropertyChanges, 0);
});

test('a shared gap splits by affinity once, spares an adjacent deletion and releases divergent preimages', () => {
  const { runtime, editor, mark, replace, send, policies } = trial(12);
  for (let i = 0; i < 1000; i++) mark(4, 8, policies[i % 4].key);
  assert.equal(runtime.diagnostics().liveAnchors, 4);
  const pre = runtime.diagnostics();
  replace(4, 4, 'X');
  assert.equal(editor.mark(1).start, 4);
  assert.equal(editor.mark(3).start, 5);
  assert.equal(runtime.diagnostics().boundaryWrites, pre.boundaryWrites);
  assert(runtime.diagnostics().anchorsRelocated - pre.anchorsRelocated <= 3);
  assert.equal(runtime.work().segmentVisits, 0);
  send({ kind: 'undo' });
  replace(1, 4, '');
  assert.equal(editor.mark(3).start, 1);
  // Left-affine starts reference a deleted scalar. Right-affine starts survive.
  assert.equal(runtime.work().segmentVisits, 500);
  replace(1, 5, '');
  assert.equal(runtime.diagnostics().liveAnchors, 0);
  send({ kind: 'undo' });
  assert.equal(runtime.diagnostics().liveAnchors, 4);
  const retained = runtime.diagnostics().historyPropertyChanges;
  replace(0, 0, '!');
  assert.equal(runtime.diagnostics().historyPropertyChanges, retained - 1000);
  assert.equal(send({ kind: 'redo' }).changed, false);
  runtime.dispose();
});

test('external revision-specific details survive later commits and reject a delayed lookup', () => {
  const { editor, runtime, mark, replace, send, policies } = trial(12);
  mark(3, 9, policies[0].key);
  mark(3, 9);
  let deliveries = [];
  editor.subscribe((d) => deliveries.push([d, ...[1, 2, 99].map((id) => editor.detail(d, id))]));
  replace(3, 3, '🦋');
  const [d, left, right, absent] = deliveries[0];
  assert.equal(d.baseRevision, 2);
  assert.equal(d.revision, 3);
  assert.equal(left.membershipChanged, true);
  assert.equal(right.membershipChanged, false);
  assert.deepEqual(
    [left.before.start, left.after.start, right.before.start, right.after.start],
    [3, 3, 3, 4],
  );
  assert.equal(absent.before, undefined);
  const sibling = trial(12);
  sibling.editor.subscribe((other) => assert.throws(() => editor.detail(other, 1)));
  sibling.replace(0, 0, 'x');
  assert.equal(sibling.runtime.work().listenerFailures, 0);
  replace(4, 10, '');
  assert.equal(deliveries.at(-1)[0].properties.find((c) => c.kind === 'retired').before.id, 2);
  send({ kind: 'undo' });
  assert.equal(deliveries.at(-1)[0].properties.find((c) => c.kind === 'created').after.id, 2);
  assert.throws(() => editor.detail(d, 2), /publication/);
  assert.throws(() => editor.mark(2, d.revision), /stale/);
  assert(Object.isFrozen(d.properties) && Object.isFrozen(d.splice) && Object.isFrozen(left.after));
  assert.equal(right.after.start, 4);
  assert.equal(editor.mark(1, editor.revision).id, 1);
  assert.throws(() => mark(4, 4), /contain text/);
  sibling.runtime.dispose();
  runtime.dispose();
});

test('generated production splices and both history directions agree with scalar membership for every affinity', () => {
  const { editor, mark, replace, send, policies, runtime } = trial(40);
  let seed = 819,
    next = 1,
    labels = Array.from({ length: 40 }, () => new Set());
  const pick = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * n);
  };
  const specs = new Map();
  let before, details, delta;
  editor.subscribe((d) => {
    delta = d;
    details = new Map([...specs.keys()].map((id) => [id, editor.detail(d, id)]));
  });
  function expected(sets) {
    return [...specs].flatMap(([id, policy]) => {
      const start = sets.findIndex((s) => s.has(id));
      return start < 0
        ? []
        : [
            {
              id,
              segment: id,
              type: policy.key,
              start,
              end: sets.findLastIndex((s) => s.has(id)) + 1,
            },
          ];
    });
  }
  function check(pre, post) {
    assert.deepEqual(editor.marks(), post);
    for (const [id, detail] of details) {
      const a = pre.find((m) => m.id === id),
        b = post.find((m) => m.id === id);
      assert.deepEqual(detail.before, a);
      assert.deepEqual(detail.after, b);
      const s = delta.splice;
      const hit = (m, n) => !!m && n > 0 && m.start < s.at + n && m.end > s.at;
      assert.equal(
        detail.membershipChanged,
        !!s && (hit(a, s.removedScalars) || hit(b, s.insertedScalars)),
      );
    }
  }
  for (let step = 0; step < 250; step++) {
    const n = labels.length,
      a = pick(n + 1),
      b = Math.min(n, a + pick(7));
    before = expected(labels);
    if (step % 3 === 0 && a < n) {
      const end = a + 1 + pick(n - a),
        policy = policies[pick(4)],
        id = next++;
      specs.set(id, policy);
      mark(a, end, policy.key);
      for (let i = a; i < end; i++) labels[i].add(id);
    } else {
      const text = ['', '🦋', 'é', 'xyz'][pick(4)];
      const admitted = new Set();
      for (const m of before) {
        const p = specs.get(m.id),
          left = labels[a - 1]?.has(m.id),
          right = labels[b]?.has(m.id);
        if (
          (left && right) ||
          (a === b && ((left && p.includeEnd) || (right && p.includeStart))) ||
          (a < b && m.start >= a && m.end <= b)
        )
          admitted.add(m.id);
      }
      if (!replace(a, b, text).changed) continue;
      labels.splice(a, b - a, ...Array.from(text, () => new Set(admitted)));
    }
    const after = expected(labels);
    check(before, after);
    send({ kind: 'undo' });
    check(after, before);
    send({ kind: 'redo' });
    check(before, after);
    const g = pick(labels.length + 1);
    assert.deepEqual(
      editor.boundaries(g).sort((a, b) => a - b),
      after.filter((m) => m.start === g || m.end === g).map((m) => m.id),
    );
    assert.deepEqual(
      editor.intersect(g, Math.min(labels.length, g + 1)),
      after.filter((m) => labels[g]?.has(m.id)),
    );
  }
  runtime.dispose();
});

test('surviving handles and subtree maxima remain ordered through page splits, merges and inverse replay', () => {
  const { editor, runtime, mark, replace, send, policies } = trial(4000);
  for (let i = 0; i < 1500; i++) {
    const start = 1 + ((i * 733) % 3000);
    mark(start, start + 1 + (i % 89), policies[i % 4].key);
  }
  const original = editor.marks();
  // Compare spatial queries with an independent linear scan after fragmented
  // retirement, then force edits across several interior page boundaries.
  for (let id = 1; id <= 1500; id++) if (id % 6) send({ kind: 'remove', id });
  const survivors = editor.marks();
  assert.deepEqual(
    survivors,
    original.filter((m) => m.id % 6 === 0),
  );
  function verify() {
    const live = editor.marks();
    for (let at = 0; at < editor.length; at += 17) {
      const end = Math.min(at + 13, editor.length);
      assert.deepEqual(
        editor.intersect(at, end),
        live.filter((m) => m.start < end && m.end > at),
      );
    }
  }
  verify();
  replace(500, 1700, '🦋');
  verify();
  const post = editor.marks();
  send({ kind: 'undo' });
  assert.deepEqual(editor.marks(), survivors);
  verify();
  send({ kind: 'redo' });
  assert.deepEqual(editor.marks(), post);
  verify();
  runtime.dispose();
  assert.equal(runtime.diagnostics().liveAnchors, 0);
});
