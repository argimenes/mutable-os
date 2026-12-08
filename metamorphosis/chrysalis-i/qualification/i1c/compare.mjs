import assert from 'node:assert/strict';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { anchorTypes, fixture } from './anchors.mjs';
import { stats, timed, rng, source, sequences } from './workloads.mjs';
const heap = () => {
  global.gc();
  return process.memoryUsage().heapUsed;
};
const text = [],
  anchors = [];
for (const n of [1000, 10000, 100000, 1000000]) {
  const initial = source(n);
  let expected;
  for (const [kind, build] of Object.entries(sequences)) {
    const base = heap(),
      [buildMs, s] = timed(() => build(initial)),
      memory = heap() - base,
      samples = {};
    const pick = rng(351);
    const sample = (label, fn) => {
      const [ms, value] = timed(fn);
      (samples[label] ??= []).push(ms);
      return value;
    };
    const splice = (a, b, t) => s.prepare(a, b, t).install();
    const paste = source(Math.floor(n / 5));
    for (let i = 0; i < 120; i++) {
      const [label, a, b, value] = [
        ['typing', 10 + Math.floor(i / 6), 10 + Math.floor(i / 6), 'ب'],
        ['randomInsert', pick(s.length), null, 'é'],
        ['randomDelete', pick(s.length - 9), -7, ''],
        ['replace', pick(s.length - 101), -99, 'B🦋'],
        ['largePaste', 1, 1, paste],
        ['largeDelete', 3, 3 + Math.floor(n / 4), ''],
      ][i % 6];
      const end = b === null ? a : b < 0 ? a - b : b,
        removed = s.slice(a, end),
        k = Array.from(value).length;
      sample(label, () => splice(a, end, value));
      sample('undo', () => splice(a, a + k, removed));
      sample('redo', () => splice(a, end, value));
      // restore large changes to hold the fixture size in its intended regime
      if (i % 6 >= 2) splice(a, a + k, removed);
      const p = pick(s.length - 20);
      sample('coordinate', () => assert.equal(s.scalar(s.unit(p)), p));
      sample('slice', () => s.slice(p, p + 19));
      sample('fullRead', () => s.read().charCodeAt(s.unit(p)));
    }
    const digest = createHash('sha256').update(s.read()).digest('hex');
    expected ??= digest;
    assert.equal(digest, expected);
    const retained = heap() - base,
      bufferUnits = s.buffers?.reduce((sum, b) => sum + b.text.length, 0);
    const fragments = s.count ?? 1;
    let compactMs, afterCompact;
    if (s.compact) {
      [compactMs] = timed(() => s.compact());
      afterCompact = heap() - base;
      assert.equal(s.buffers.length, 1);
    }
    text.push({
      kind,
      n,
      buildMs,
      memory,
      retained,
      bufferUnits,
      compactMs,
      afterCompact,
      digest,
      work: s.work,
      fragments,
      latency: Object.fromEntries(Object.entries(samples).map(([k, v]) => [k, stats(v)])),
    });
  }
}
const distributions = ['suffix', 'sparse', 'dense', 'shared', 'long', 'crossing', 'hot'];
for (const [n, count, dist] of [
  [1000, 0, 'sparse'],
  [10000, 100, 'sparse'],
  [100000, 1000, 'hot'],
  [1000000, 100, 'suffix'],
  ...distributions.map((d) => [100000, 10000, d]),
]) {
  const marks = fixture(n, count, dist),
    a = dist === 'suffix' ? 0 : n / 2;
  let oracle;
  for (const [kind, build] of Object.entries(anchorTypes)) {
    const base = heap(),
      [buildMs, s] = timed(() => build(n)),
      [createMs] = timed(() => marks.forEach((m) => s.add(m)));
    const retained = heap() - base,
      edits = [],
      resolve = [],
      query = [],
      compat = [],
      inverse = [];
    let first, explicit, queryHits, projectionResolutions, queryVisits, queryResolutions;
    const order = () => s.values().sort((x, y) => x.id - y.id);
    for (let repeat = 0; repeat < 7; repeat++) {
      const before = order(),
        w = { ...s.work };
      let [ms, history] = timed(() => s.edit(a, a, 1));
      edits.push(ms);
      first ??= Object.fromEntries(Object.entries(w).map(([k, v]) => [k, s.work[k] - v]));
      const resolutionBase = s.work.resolutions;
      const [resolveMs, after] = timed(order);
      resolve.push(resolveMs);
      projectionResolutions = s.work.resolutions - resolutionBase;
      // Price the current SDK's explicit numeric before/after obligation separately.
      const [receiptMs, changed] = timed(() =>
        after.flatMap((m, i) =>
          before[i].start !== m.start || before[i].end !== m.end
            ? [{ before: before[i], after: m }]
            : [],
        ),
      );
      compat.push(receiptMs);
      explicit = changed.length;
      const queryBase = { ...s.work };
      const [queryMs, hits] = timed(() => s.query(a, a + 2));
      query.push(queryMs);
      queryHits = hits.length;
      queryVisits = s.work.queryVisits - queryBase.queryVisits;
      queryResolutions = s.work.resolutions - queryBase.resolutions;
      if (!repeat) {
        oracle ??= after;
        assert.deepEqual(after, oracle);
      }
      const [undoMs] = timed(() => {
        s.edit(a, a + 1, 0);
        for (const m of history) {
          s.remove(m.id);
          s.add(m);
        }
      });
      inverse.push(undoMs);
      assert.deepEqual(order(), before);
    }
    const [removeMs] = timed(() => marks.forEach((m) => s.remove(m.id)));
    anchors.push({
      kind,
      n,
      count,
      dist,
      buildMs,
      createMs,
      removeMs,
      retained,
      first,
      explicit,
      queryHits,
      queryVisits,
      queryResolutions,
      projectionResolutions,
      edit: stats(edits),
      numericProjection: stats(resolve),
      explicitDelta: stats(compat),
      overlapQuery: stats(query),
      undo: stats(inverse),
    });
  }
}
console.log(
  JSON.stringify({ cpu: os.cpus()[0].model, node: process.version, text, anchors }, null, 2),
);
