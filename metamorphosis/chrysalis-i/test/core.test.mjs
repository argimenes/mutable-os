/** Qualify editor admission, publication, history and sparse Cell identity through the
 * semantic API. Generated replacements compare against arrays of Unicode scalars;
 * generated annotations use per-scalar membership sets. Neither oracle delegates its
 * expected positions to the writer’s index. */

/**
 * Glossary
 * Scalar — A Unicode value, which can occupy one or two UTF-16 units.
 * Cell — The optional materialised identity for a scalar at a particular position.
 * Membership oracle — Independent sets of mark IDs carried by each scalar.
 * Admission — Validate a request at the expected revision before changing state.
 * Divergent edit — A new edit after Undo that abandons the prior redo branch.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry, createRuntime, materialiseCells } from '../index.ts';
import { installFoundation, refs, trialGraph, types } from '../extensions/foundation.ts';

/** Build a fresh foundation graph with one target TextBlock. Optional sibling Blocks make
 * unrelated-work regressions observable without changing the target text or policy. */
export function setup(text = 'abcde', unrelatedBlockCount = 0) {
  const registry = createRegistry();
  installFoundation(registry);
  const graph = trialGraph(text);
  for (let i = 0; i < unrelatedBlockCount; i++) {
    const ref = { owner: refs.text.owner, id: 'unrelated' + i };
    graph.blocks.push({ ...ref, type: types.text, text: 'unrelated' });
    graph.edges.push({ from: refs.document, role: 'content', to: ref });
  }
  const runtime = createRuntime(registry, graph);
  return { runtime, registry, graph, editor: runtime.editor(refs.text) };
}
const run = (editor, command) => editor.dispatch(command, editor.revision);
const replace = (editor, start, end, text) => run(editor, { kind: 'replace', start, end, text });
const annotate = (editor, start, end, type) => run(editor, { kind: 'annotate', start, end, type });
test('overlapping replacements, explicit retirement, exact inverses and divergent history', () => {
  const { editor: editor } = setup();
  annotate(editor, 1, 3, types.red);
  annotate(editor, 2, 4, types.blue);
  const original = editor.marks();
  replace(editor, 1, 3, 'Z');
  assert.equal(editor.read(), 'aZde');
  assert.deepEqual(editor.marks(), [
    { ...original[0], end: 2 },
    { ...original[1], end: 3 },
  ]);
  replace(editor, 1, 2, '');
  assert.deepEqual(
    editor.marks().map((m) => m.id),
    [2],
  );
  run(editor, { kind: 'undo' });
  run(editor, { kind: 'undo' });
  assert.deepEqual(editor.marks(), original);
  run(editor, { kind: 'redo' });
  run(editor, { kind: 'remove', id: 1 });
  assert.equal(run(editor, { kind: 'redo' }).changed, false);
  assert.equal(editor.read(), 'aZde');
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
    const editor = createRuntime(registry, graph).editor(refs.text);
    annotate(editor, 1, 3, 'outside/name@1');
    replace(editor, 1, 1, '!');
    replace(editor, 4, 4, '?');
    assert.deepEqual([editor.marks()[0].start, editor.marks()[0].end], [1, 5]);
    const version = editor.revision;
    let calls = 0;
    editor.subscribe(() => calls++);
    for (const bad of [
      { kind: 'replace', start: 0, end: 9, text: 'z' },
      { kind: 'replace', start: 0, end: 0, text: '\uD800' },
      { kind: 'annotate', start: 1, end: 2, type: 'missing' },
      { kind: 'other' },
    ])
      assert.throws(() => run(editor, bad));
    assert.throws(() => editor.dispatch({ kind: 'undo' }, version - 1), /stale/);
    assert.equal(editor.revision, version);
    assert.equal(calls, 0);
    assert.equal(editor.read(), 'a!bc?de');
  }
});
test('only the edited bucket and subscribers participate with 1 or 1000 unrelated clients', () => {
  for (const count of [1, 1000]) {
    const { runtime, editor: editor } = setup('abcde', count);
    for (let i = 0; i < count; i++) {
      const other = runtime.editor({ owner: 'document', id: 'unrelated' + i });
      annotate(other, 1, 2, types.blue);
      other.subscribe(() => assert.fail('unrelated delivery'));
    }
    annotate(editor, 1, 3, types.red);
    editor.subscribe(() => {});
    const before = runtime.work();
    replace(editor, 2, 2, 'Q');
    const after = runtime.work();
    const diff = Object.fromEntries(Object.keys(before).map((k) => [k, after[k] - before[k]]));
    assert.deepEqual(diff, {
      blockReads: 0,
      textReads: 0,
      markReads: 0,
      segmentVisits: 0,
      changedSegments: 0,
      transactions: 1,
      deliveries: 1,
      listenerFailures: 0,
    });
  }
});
test('generated scalar edits agree with independent string, coordinate and Cell oracles', () => {
  const { editor: editor, runtime } = setup('');
  const cells = materialiseCells(editor);
  /** Keep actual scalar strings in a flat array. Their JavaScript lengths supply UTF-16
   * widths independently of the editor’s coordinate index. */
  let expectedScalars = [];
  let seed = 417;
  const pick = (exclusiveUpperBound) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * exclusiveUpperBound);
  };
  for (let i = 0; i < 700; i++) {
    const startGap = pick(expectedScalars.length + 1);
    const endGap = startGap + pick(expectedScalars.length - startGap + 1);
    const text = ['', '🦋', 'é', 'مرحبا', '👩‍🔬', 'x'][pick(6)];
    const initial = [...expectedScalars];
    const survivor = startGap ? cells.at(startGap - 1) : undefined;
    const result = replace(editor, startGap, endGap, text);
    expectedScalars.splice(startGap, endGap - startGap, ...text);
    assert.equal(editor.read(), expectedScalars.join(''));
    assert.equal(cells.length, expectedScalars.length);
    if (startGap) assert.equal(cells.at(startGap - 1), survivor);
    let expectedUnitGap = 0;
    for (let gap = 0; gap <= expectedScalars.length; gap++) {
      assert.equal(editor.unitAt(gap), expectedUnitGap);
      assert.equal(editor.scalarAt(expectedUnitGap), gap);
      if (gap < expectedScalars.length) {
        assert.equal(cells.at(gap).scalar, expectedScalars[gap]);
        if (expectedScalars[gap].length === 2)
          assert.throws(() => editor.scalarAt(expectedUnitGap + 1));
        expectedUnitGap += expectedScalars[gap].length;
      }
    }
    if (result.changed && i % 7 === 0) {
      run(editor, { kind: 'undo' });
      assert.equal(editor.read(), initial.join(''));
      run(editor, { kind: 'redo' });
      assert.equal(editor.read(), expectedScalars.join(''));
    }
  }
  const liveCells = materialiseCells(editor);
  cells.dispose();
  assert.equal(cells.length, 0);
  runtime.dispose();
  assert.equal(liveCells.length, 0);
  assert.throws(() => editor.read(), /disposed/);
});
test('post-commit delivery is isolated, immutable, non-reentrant and disposable', () => {
  const { editor: editor } = setup();
  let delivered = 0;
  editor.subscribe(() => run(editor, { kind: 'undo' })); // rejected and detached
  const off = editor.subscribe((delta) => {
    assert(Object.isFrozen(delta));
    delivered++;
  });
  replace(editor, 0, 0, '!');
  off();
  replace(editor, 0, 1, '');
  assert.equal(delivered, 1);
  assert.equal(editor.read(), 'abcde');
  run(editor, { kind: 'undo' });
  run(editor, { kind: 'undo' });
  assert.equal(editor.dirty, false);
});
test('seeded range changes and local queries agree with a per-character membership oracle', () => {
  const { editor: editor } = setup('abcdefghijk');
  /** Store a set of annotation IDs for every scalar. Reconstruct intervals from their
   * members after each splice so the oracle does not share the implementation’s endpoint
   * representation. */
  let membershipByScalar = Array.from(editor.read(), () => new Set());
  let seed = 2407;
  const pick = (exclusiveUpperBound) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * exclusiveUpperBound);
  };
  let nextId = 1;
  for (let step = 0; step < 550; step++) {
    const scalarLength = membershipByScalar.length;
    if (scalarLength && step % 3 === 0) {
      const startGap = pick(scalarLength);
      const endGap = startGap + 1 + pick(scalarLength - startGap);
      annotate(editor, startGap, endGap, types.red);
      for (let i = startGap; i < endGap; i++) membershipByScalar[i].add(nextId);
      nextId++;
    } else {
      const startGap = pick(scalarLength + 1);
      const endGap = startGap + pick(scalarLength - startGap + 1);
      const text = ['', '★', 'uv', '🦋'][pick(4)];
      if (editor.read().slice(editor.unitAt(startGap), editor.unitAt(endGap)) === text) continue;
      const cut = new Set(membershipByScalar.slice(startGap, endGap).flatMap((s) => [...s]));
      const outside = new Set(
        [...membershipByScalar.slice(0, startGap), ...membershipByScalar.slice(endGap)].flatMap(
          (s) => [...s],
        ),
      );
      const membership = new Set([...cut].filter((id) => !outside.has(id)));
      for (const id of membershipByScalar[startGap - 1] ?? [])
        if (membershipByScalar[endGap]?.has(id)) membership.add(id);
      membershipByScalar.splice(
        startGap,
        endGap - startGap,
        ...Array.from(text, () => new Set(membership)),
      );
      replace(editor, startGap, endGap, text);
    }
    const expected = new Map();
    for (const [i, set] of membershipByScalar.entries())
      for (const id of set) {
        const extent = expected.get(id) ?? [i, i];
        extent[1] = i + 1;
        expected.set(id, extent);
      }
    assert.deepEqual(
      editor.marks().map((m) => [m.id, m.start, m.end]),
      [...expected.keys()].sort((a, b) => a - b).map((id) => [id, ...expected.get(id)]),
    );
    if (membershipByScalar.length) {
      const at = pick(membershipByScalar.length);
      assert.deepEqual(
        new Set(editor.intersect(at, at + 1).map((m) => m.id)),
        membershipByScalar[at],
      );
    }
  }
});
test('partially read caller arguments cannot cause a nested mutation during admission', () => {
  const { editor: editor } = setup();
  const command = {
    kind: 'replace',
    start: 0,
    end: 0,
    get text() {
      replace(editor, 0, 1, '');
      return '!';
    },
  };
  assert.throws(() => run(editor, command), /during admission/);
  assert.equal(editor.read(), 'abcde');
  assert.equal(editor.revision, 0);
});
