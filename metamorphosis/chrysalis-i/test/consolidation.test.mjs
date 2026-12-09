/** Compare candidate text and annotation models with independent scalar-array and
 * membership oracles. Separate runtime scenarios hold real Cell identities, count bounded
 * edit work, and exercise observer and disposal ordering. Correct final text alone cannot
 * establish those guarantees. */

/**
 * Glossary
 * Preimage — Old text or range state needed to reconstruct an edit’s inverse.
 * Owner — The document whose revision and dirty state multiple Block editors observe.
 * Sparse handle — A shared reference to an endpoint, independent of the number of unrelated
 * scalar positions.
 * Directory — Ordered leaves or Cell runs used to locate a block-local position.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry, createRuntime } from '../index.ts';
import { installFoundation, trialGraph, refs, types } from '../extensions/foundation.ts';
import { anchorTypes, fixture, Indexed } from '../qualification/i1c/anchors.mjs';
import { sequences, rng, source } from '../qualification/i1c/workloads.mjs';

/** Build two TextBlocks in one runtime so local content subscriptions and shared owner
 * metadata can be observed independently. */
function siblings() {
  const graph = trialGraph('abc');
  const ref = { owner: refs.text.owner, id: 'sibling' };
  const registry = createRegistry();
  installFoundation(registry);
  graph.blocks.push({ ...ref, type: types.text, text: 'xyz' });
  graph.edges.push({ from: refs.document, to: ref, role: 'content' });
  const runtime = createRuntime(registry, graph);
  return { runtime, a: runtime.editor(refs.text), b: runtime.editor(ref) };
}
const send = (editor, cmd) => editor.dispatch(cmd, editor.revision);
test('reject runtime disposal atomically throughout block and owner publication, continue after failure', () => {
  const { runtime, a, b } = siblings();
  const events = [];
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
  const { a, b, runtime } = siblings();
  const revs = [];
  const dirty = [];
  let local = 0;
  let closed = 0;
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
  const random = rng(77);
  const initial = source(13000);
  let expectedScalars = Array.from(initial);
  const candidates = Object.values(sequences).map((make) => make(initial));
  for (let i = 0; i < 260; i++) {
    const scalarLength = expectedScalars.length;
    const startGap = random(scalarLength + 1);
    const endGap = startGap + random(Math.min(scalarLength - startGap, 310) + 1);
    const text = i % 37 === 0 ? source(3500) : ['', 'a', '🦋', 'ب\né'][random(4)];
    const old = expectedScalars.slice(startGap, endGap).join('');
    expectedScalars.splice(startGap, endGap - startGap, ...text);
    for (const sequence of candidates) {
      assert.equal(sequence.readScalarRange(startGap, endGap), old);
      sequence.prepareTextReplacement(startGap, endGap, text).installTextReplacement();
      const p = Math.min(startGap + 1, expectedScalars.length);
      const unit = expectedScalars.slice(0, p).join('').length;
      assert.equal(sequence.blockScalarGapToUtf16Gap(p), unit);
      assert.equal(sequence.blockUtf16GapToScalarGap(unit), p);
      if (expectedScalars[p]?.length === 2) assert.throws(() => sequence.blockUtf16GapToScalarGap(unit + 1));
      if (i % 13 === 0) assert.equal(sequence.readWholeText(), expectedScalars.join(''));
      // Exact undo/redo including arbitrary and fully consumed leaf boundaries.
      sequence.prepareTextReplacement(startGap, startGap + Array.from(text).length, old).installTextReplacement();
      sequence.prepareTextReplacement(startGap, endGap, text).installTextReplacement();
    }
  }
  for (const sequence of candidates) assert.equal(sequence.readWholeText(), expectedScalars.join(''));
});
test('candidate queries, affinities, consumption and exact inverse match reconstructed membership', () => {
  const rand = rng(2841);
  const scalarLength = 180;
  const marks = fixture(scalarLength, 87, 'hot');
  const candidates = Object.values(anchorTypes).map((build) => build(scalarLength));
  for (const model of candidates) for (const m of marks) model.add(m);
  let membershipByScalar = Array.from(
    { length: scalarLength },
    (_, i) => new Set(marks.filter((m) => m.start <= i && i < m.end).map((m) => m.id)),
  );
  const headers = new Map(marks.map((m) => [m.id, m]));
  for (let i = 0; i < 160; i++) {
    const length = membershipByScalar.length;
    const startGap = rand(length + 1);
    const endGap = Math.min(length, startGap + rand(7));
    const insertedScalars = rand(5);
    const members = new Set();
    const prefix = membershipByScalar.slice(0, startGap);
    const suffix = membershipByScalar.slice(endGap);
    for (const id of headers.keys()) {
      const left = membershipByScalar[startGap - 1]?.has(id);
      const right = membershipByScalar[endGap]?.has(id);
      const inside = membershipByScalar.slice(startGap, endGap).some((set) => set.has(id));
      const m = headers.get(id);
      if (
        (left && right) ||
        (startGap === endGap && ((left && m.right) || (right && m.left))) ||
        (inside && !prefix.some((set) => set.has(id)) && !suffix.some((set) => set.has(id)))
      )
        members.add(id);
    }
    const expected = prefix.concat(
      Array.from({ length: insertedScalars }, () => new Set(members)),
      suffix,
    );
    /** Reconstruct numeric ranges from the first and last scalar carrying each ID. This
     * intentionally scans the slow fixture and never calls the candidate’s range resolver. */
    const rangesFromMembership = (sets) =>
      [...headers.keys()].flatMap((id) => {
        const first = sets.findIndex((s) => s.has(id));
        const end = sets.findLastIndex((s) => s.has(id)) + 1;
        return first < 0 ? [] : [{ ...headers.get(id), start: first, end }];
      });
    const before = rangesFromMembership(membershipByScalar);
    const after = rangesFromMembership(expected);
    for (const model of candidates) {
      const order = () => model.values().sort((x, y) => x.id - y.id);
      const history = model.edit(startGap, endGap, insertedScalars);
      assert.deepEqual(order(), after);
      assert.deepEqual(
        model
          .query(startGap, startGap + 1)
          .map((m) => m.id)
          .sort((startGap, endGap) => startGap - endGap),
        [...(expected[startGap] ?? [])].sort((startGap, endGap) => startGap - endGap),
      );
      model.edit(startGap, startGap + insertedScalars, endGap - startGap);
      for (const m of history) {
        model.remove(m.id);
        model.add(m);
      }
      assert.deepEqual(order(), before);
      model.edit(startGap, endGap, insertedScalars);
    }
    membershipByScalar = expected;
  }
});
test('shared sparse handles survive disjoint prefix insertion and are reclaimed at retirement', () => {
  const m = new Indexed(true);
  for (const mark of fixture(100000, 10000, 'shared')) m.add(mark);
  const first = m.records.get(0);
  const second = m.records.get(1);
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
  const registry = createRegistry();
  installFoundation(registry);
  const runtime = createRuntime(registry, trialGraph(source(1000000)));
  const editor = runtime.editor(refs.text);
  const cells = materialiseCells(editor);
  const held = cells.at(800000);
  const workBefore = runtime.diagnostics();
  send(editor, { kind: 'replace', start: 0, end: 0, text: '🦋' });
  assert.equal(cells.at(800001), held);
  const workAfter = runtime.diagnostics();
  assert(workAfter.unitsIndexed - workBefore.unitsIndexed <= 2050);
  assert(workAfter.directoryWrites - workBefore.directoryWrites < 2000);
  assert.equal(workAfter.unitsJoined - workBefore.unitsJoined, 0);
  assert.equal(runtime.work().textReads, 0);
  runtime.dispose();
  assert.equal(cells.length, 0);
});

test('lazy Cell reads within an earlier subscriber observe one coherent accepted generation', async () => {
  const { materialiseCells } = await import('../index.ts');
  const { a, runtime } = siblings();
  let cells;
  let observed;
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
  const cells = new CellRuns(buffer.scalarLength, (a, b) => buffer.readScalarRange(a, b), work);
  /** Hold an existing Cell while thousands of prefix edits force directory growth. The
   * final identity and write-count assertions test different failure modes. */
  const held = cells.getOrMaterialiseCell(17);
  for (let i = 0; i < 2000; i++) {
    buffer.prepareTextReplacement(i, i, 'b').installTextReplacement();
    cells.remapCellsAfterTextReplacement(i, 0, 1);
  }
  assert.equal(buffer.readWholeText(), 'b'.repeat(2000) + 'a'.repeat(2048));
  assert.equal(cells.getOrMaterialiseCell(2017), held);
  assert(buffer.leafCount < 12);
  assert(work.indexWrites < 50000);
  cells.releasePagesAndReader();
});
