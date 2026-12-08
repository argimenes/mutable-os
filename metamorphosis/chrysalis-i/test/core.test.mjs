import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry, createRuntime, materialiseCells } from '../index.ts';
import { installFoundation, refs, trialGraph, types } from '../extensions/foundation.ts';

export function setup(text = 'abcde', extra = 0) {
  const registry = createRegistry();
  installFoundation(registry);
  const graph = trialGraph(text);
  for (let i = 0; i < extra; i++) {
    const ref = { owner: refs.text.owner, id: 'unrelated' + i };
    graph.blocks.push({ ...ref, type: types.text, text: 'unrelated' });
    graph.edges.push({ from: refs.document, role: 'content', to: ref });
  }
  const runtime = createRuntime(registry, graph);
  return { runtime, registry, graph, editor: runtime.editor(refs.text) };
}
const run = (e, c) => e.dispatch(c, e.revision);
const replace = (e, start, end, text) => run(e, { kind: 'replace', start, end, text });
const annotate = (e, start, end, type) => run(e, { kind: 'annotate', start, end, type });
test('overlapping replacements, explicit retirement, exact inverses and divergent history', () => {
  const { editor: e } = setup();
  annotate(e, 1, 3, types.red);
  annotate(e, 2, 4, types.blue);
  const original = e.marks();
  replace(e, 1, 3, 'Z');
  assert.equal(e.read(), 'aZde');
  assert.deepEqual(e.marks(), [
    { ...original[0], end: 2 },
    { ...original[1], end: 3 },
  ]);
  replace(e, 1, 2, '');
  assert.deepEqual(
    e.marks().map((m) => m.id),
    [2],
  );
  run(e, { kind: 'undo' });
  run(e, { kind: 'undo' });
  assert.deepEqual(e.marks(), original);
  run(e, { kind: 'redo' });
  run(e, { kind: 'remove', id: 1 });
  assert.equal(run(e, { kind: 'redo' }).changed, false);
  assert.equal(e.read(), 'aZde');
});
test('registration is atomic, graph validates both ends, ownership and minimum counts', () => {
  const { registry, graph } = setup();
  const custom = {
    key: 'outside/witness@1',
    capabilities: ['standoff.text', 'document.content'],
    roles: [],
  };
  assert.throws(() => registry.install({ blocks: [custom, custom] }), /duplicate/);
  assert.throws(() => registry.block(custom.key), /unknown/);
  registry.install({ blocks: [custom] });
  const oneSided = structuredClone(graph);
  oneSided.blocks.at(-1).type = custom.key;
  assert.throws(() => createRuntime(registry, oneSided), /unmatched/);
  assert.throws(
    () => createRuntime(registry, { ...graph, edges: graph.edges.slice(1) }),
    /missing/,
  );
  assert.throws(
    () => createRuntime(registry, { ...graph, edges: [...graph.edges, graph.edges.at(-1)] }),
    /maximum|owned/,
  );
  const cycle = {
    key: 'outside/group@1',
    capabilities: ['group'],
    roles: [
      { name: 'child', end: 'subject', kind: 'owned', peer: 'group', min: 1, max: 1 },
      { name: 'child', end: 'object', kind: 'owned', peer: 'group', min: 1, max: 1 },
    ],
  };
  registry.install({ blocks: [cycle] });
  const node = { owner: 'x', id: 'x', type: cycle.key };
  assert.throws(
    () =>
      createRuntime(registry, { blocks: [node], edges: [{ from: node, to: node, role: 'child' }] }),
    /cycle/,
  );
});
test('outside types exercise the same accepted and rejected mutation paths as built-ins', () => {
  const { registry, graph } = setup();
  registry.install({
    blocks: [{ ...registry.block(types.text), key: 'outside/caption@1' }],
    annotations: [{ key: 'outside/name@1', label: 'Name', includeStart: true, includeEnd: true }],
  });
  for (const type of [types.text, 'outside/caption@1']) {
    graph.blocks.at(-1).type = type;
    const e = createRuntime(registry, graph).editor(refs.text);
    annotate(e, 1, 3, 'outside/name@1');
    replace(e, 1, 1, '!');
    replace(e, 4, 4, '?');
    assert.deepEqual([e.marks()[0].start, e.marks()[0].end], [1, 5]);
    const version = e.revision;
    let calls = 0;
    e.subscribe(() => calls++);
    for (const bad of [
      { kind: 'replace', start: 0, end: 9, text: 'z' },
      { kind: 'replace', start: 0, end: 0, text: '\uD800' },
      { kind: 'annotate', start: 1, end: 2, type: 'missing' },
      { kind: 'other' },
    ])
      assert.throws(() => run(e, bad));
    assert.throws(() => e.dispatch({ kind: 'undo' }, version - 1), /stale/);
    assert.equal(e.revision, version);
    assert.equal(calls, 0);
    assert.equal(e.read(), 'a!bc?de');
  }
});
test('only the edited bucket and subscribers participate with 1 or 1000 unrelated clients', () => {
  for (const count of [1, 1000]) {
    const { runtime, editor: e } = setup('abcde', count);
    for (let i = 0; i < count; i++) {
      const other = runtime.editor({ owner: 'document', id: 'unrelated' + i });
      annotate(other, 1, 2, types.blue);
      other.subscribe(() => assert.fail('unrelated delivery'));
    }
    annotate(e, 1, 3, types.red);
    e.subscribe(() => {});
    const before = runtime.work();
    replace(e, 2, 2, 'Q');
    const after = runtime.work();
    const diff = Object.fromEntries(Object.keys(before).map((k) => [k, after[k] - before[k]]));
    assert.deepEqual(diff, {
      blockReads: 0,
      textReads: 0,
      markReads: 0,
      segmentVisits: 1,
      changedSegments: 1,
      transactions: 1,
      deliveries: 1,
      listenerFailures: 0,
    });
  }
});
test('generated scalar edits agree with independent string, coordinate and Cell oracles', () => {
  const { editor: e, runtime } = setup('');
  const cells = materialiseCells(e);
  let chars = [],
    seed = 417;
  const pick = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * n);
  };
  for (let i = 0; i < 700; i++) {
    const a = pick(chars.length + 1),
      b = a + pick(chars.length - a + 1),
      text = ['', '🦋', 'é', 'مرحبا', '👩‍🔬', 'x'][pick(6)];
    const initial = [...chars];
    const survivor = a ? cells.at(a - 1) : undefined;
    const result = replace(e, a, b, text);
    chars.splice(a, b - a, ...text);
    assert.equal(e.read(), chars.join(''));
    assert.equal(cells.length, chars.length);
    if (a) assert.equal(cells.at(a - 1), survivor);
    let unit = 0;
    for (let gap = 0; gap <= chars.length; gap++) {
      assert.equal(e.unitAt(gap), unit);
      assert.equal(e.scalarAt(unit), gap);
      if (gap < chars.length) {
        assert.equal(cells.at(gap).scalar, chars[gap]);
        if (chars[gap].length === 2) assert.throws(() => e.scalarAt(unit + 1));
        unit += chars[gap].length;
      }
    }
    if (result.changed && i % 7 === 0) {
      run(e, { kind: 'undo' });
      assert.equal(e.read(), initial.join(''));
      run(e, { kind: 'redo' });
      assert.equal(e.read(), chars.join(''));
    }
  }
  const liveCells = materialiseCells(e);
  cells.dispose();
  assert.equal(cells.length, 0);
  runtime.dispose();
  assert.equal(liveCells.length, 0);
  assert.throws(() => e.read(), /disposed/);
});
test('post-commit delivery is isolated, immutable, non-reentrant and disposable', () => {
  const { editor: e } = setup();
  let delivered = 0;
  e.subscribe(() => run(e, { kind: 'undo' })); // rejected and detached
  const off = e.subscribe((delta) => {
    assert(Object.isFrozen(delta));
    delivered++;
  });
  replace(e, 0, 0, '!');
  off();
  replace(e, 0, 1, '');
  assert.equal(delivered, 1);
  assert.equal(e.read(), 'abcde');
  run(e, { kind: 'undo' });
  run(e, { kind: 'undo' });
  assert.equal(e.dirty, false);
});
test('seeded range changes and local queries agree with a per-character membership oracle', () => {
  const { editor: e } = setup('abcdefghijk');
  let labels = Array.from(e.read(), () => new Set()),
    seed = 2407;
  const pick = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * n);
  };
  let nextId = 1;
  for (let step = 0; step < 550; step++) {
    const n = labels.length;
    if (n && step % 3 === 0) {
      const a = pick(n),
        b = a + 1 + pick(n - a);
      annotate(e, a, b, types.red);
      for (let i = a; i < b; i++) labels[i].add(nextId);
      nextId++;
    } else {
      const a = pick(n + 1),
        b = a + pick(n - a + 1),
        text = ['', '★', 'uv', '🦋'][pick(4)];
      if (e.read().slice(e.unitAt(a), e.unitAt(b)) === text) continue;
      const cut = new Set(labels.slice(a, b).flatMap((s) => [...s]));
      const outside = new Set([...labels.slice(0, a), ...labels.slice(b)].flatMap((s) => [...s]));
      const membership = new Set([...cut].filter((id) => !outside.has(id)));
      for (const id of labels[a - 1] ?? []) if (labels[b]?.has(id)) membership.add(id);
      labels.splice(a, b - a, ...Array.from(text, () => new Set(membership)));
      replace(e, a, b, text);
    }
    const expected = new Map();
    for (const [i, set] of labels.entries())
      for (const id of set) {
        const extent = expected.get(id) ?? [i, i];
        extent[1] = i + 1;
        expected.set(id, extent);
      }
    assert.deepEqual(
      e.marks().map((m) => [m.id, m.start, m.end]),
      [...expected.keys()].sort((a, b) => a - b).map((id) => [id, ...expected.get(id)]),
    );
    if (labels.length) {
      const at = pick(labels.length);
      assert.deepEqual(new Set(e.intersect(at, at + 1).map((m) => m.id)), labels[at]);
    }
  }
});
test('partially read caller arguments cannot cause a nested mutation during admission', () => {
  const { editor: e } = setup();
  const command = {
    kind: 'replace',
    start: 0,
    end: 0,
    get text() {
      replace(e, 0, 1, '');
      return '!';
    },
  };
  assert.throws(() => run(e, command), /during admission/);
  assert.equal(e.read(), 'abcde');
  assert.equal(e.revision, 0);
});
