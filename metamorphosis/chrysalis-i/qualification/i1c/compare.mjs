/** Measure synchronous text operations and numeric annotation work across candidate
 * representations. Every trial starts from the same seed. Text digests, resolved marks and
 * inverse replay check agreement outside the timed steps. GC-delimited heap differences
 * and wall-clock milliseconds are machine-dependent. */

/**
 * Glossary
 * Sequence — A text representation with the same scalar-gap edit and lookup operations as
 * its peers.
 * Digest — SHA-256 of complete final text, compared across representations.
 * Numeric projection — Resolving all mark handles to explicit start and end gaps.
 * Retention — Change in JS heap bytes between forced-GC readings.
 */

import assert from 'node:assert/strict';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { anchorTypes, fixture } from './anchors.mjs';
import { stats, timed, rng, source, sequences } from './workloads.mjs';
const heap = () => {
  global.gc();
  return process.memoryUsage().heapUsed;
};
const text = [];
const anchors = [];
for (const scalarLength of [1000, 10000, 100000, 1000000]) {
  const initial = source(scalarLength);
  let expected;
  for (const [kind, build] of Object.entries(sequences)) {
    const heapBefore = heap();
    const [buildMs, sequence] = timed(() => build(initial));
    const memory = heap() - heapBefore;
    const samples = {};
    const pick = rng(351);
    /** Time one operation under its workload label and return its result. Mutation,
     * inversion and replay have separate sample distributions. */
    const sample = (label, fn) => {
      const [ms, value] = timed(fn);
      (samples[label] ??= []).push(ms);
      return value;
    };
    const splice = (startGap, endGap, insertedText) =>
      sequence.prepareTextReplacement(startGap, endGap, insertedText).installTextReplacement();
    const paste = source(Math.floor(scalarLength / 5));
    for (let i = 0; i < 120; i++) {
      const [label, startGap, endSpecification, value] = [
        ['typing', 10 + Math.floor(i / 6), 10 + Math.floor(i / 6), 'ب'],
        ['randomInsert', pick(sequence.scalarLength), null, 'é'],
        ['randomDelete', pick(sequence.scalarLength - 9), -7, ''],
        ['replace', pick(sequence.scalarLength - 101), -99, 'B🦋'],
        ['largePaste', 1, 1, paste],
        ['largeDelete', 3, 3 + Math.floor(scalarLength / 4), ''],
      ][i % 6];
      /** Workload rows specify an absolute end, null for insertion, or a negative removal
       * length. Resolve to a half-open scalar interval before capturing the inverse text. */
      let end = endSpecification;
      if (endSpecification === null) {
        end = startGap;
      } else if (endSpecification < 0) {
        end = startGap - endSpecification;
      }
      const removed = sequence.readScalarRange(startGap, end);
      const insertedScalars = Array.from(value).length;
      sample(label, () => splice(startGap, end, value));
      sample('undo', () => splice(startGap, startGap + insertedScalars, removed));
      sample('redo', () => splice(startGap, end, value));
      // restore large changes to hold the fixture size in its intended regime
      if (i % 6 >= 2) splice(startGap, startGap + insertedScalars, removed);
      const probeGap = pick(sequence.scalarLength - 20);
      sample('coordinate', () => assert.equal(sequence.blockUtf16GapToScalarGap(sequence.blockScalarGapToUtf16Gap(probeGap)), probeGap));
      sample('slice', () => sequence.readScalarRange(probeGap, probeGap + 19));
      sample('fullRead', () => sequence.readWholeText().charCodeAt(sequence.blockScalarGapToUtf16Gap(probeGap)));
    }
    const digest = createHash('sha256').update(sequence.readWholeText()).digest('hex');
    expected ??= digest;
    assert.equal(digest, expected);
    const retained = heap() - heapBefore;
    const bufferUnits = sequence.buffers?.reduce((sum, b) => sum + b.text.length, 0);
    const fragments = sequence.leafCount ?? sequence.pieceCount ?? 1;
    let compactMs;
    let afterCompact;
    if (sequence.compact) {
      [compactMs] = timed(() => sequence.compact());
      afterCompact = heap() - heapBefore;
      assert.equal(sequence.buffers.length, 1);
    }
    text.push({
      kind,
      n: scalarLength,
      buildMs,
      memory,
      retained,
      bufferUnits,
      compactMs,
      afterCompact,
      digest,
      work: sequence.work,
      fragments,
      latency: Object.fromEntries(Object.entries(samples).map(([k, v]) => [k, stats(v)])),
    });
  }
}
const distributions = ['suffix', 'sparse', 'dense', 'shared', 'long', 'crossing', 'hot'];
for (const [scalarLength, count, distribution] of [
  [1000, 0, 'sparse'],
  [10000, 100, 'sparse'],
  [100000, 1000, 'hot'],
  [1000000, 100, 'suffix'],
  ...distributions.map((d) => [100000, 10000, d]),
]) {
  const marks = fixture(scalarLength, count, distribution);
  const insertionGap = distribution === 'suffix' ? 0 : scalarLength / 2;
  let oracle;
  for (const [kind, build] of Object.entries(anchorTypes)) {
    const heapBefore = heap();
    const [buildMs, anchorModel] = timed(() => build(scalarLength));
    const [createMs] = timed(() => marks.forEach((m) => anchorModel.add(m)));
    const retained = heap() - heapBefore;
    const edits = [];
    const resolve = [];
    const query = [];
    const compat = [];
    const inverse = [];
    let first;
    let explicit;
    let queryHits;
    let projectionResolutions;
    let queryVisits;
    let queryResolutions;
    /** Canonicalise by mark ID so map iteration order cannot produce a false difference
     * across anchor representations. */
    const order = () => anchorModel.values().sort((x, y) => x.id - y.id);
    for (let repeat = 0; repeat < 7; repeat++) {
      const before = order();
      const workBeforeEdit = { ...anchorModel.work };
      let [ms, history] = timed(() => anchorModel.edit(insertionGap, insertionGap, 1));
      edits.push(ms);
      first ??= Object.fromEntries(
        Object.entries(workBeforeEdit).map(([k, v]) => [k, anchorModel.work[k] - v]),
      );
      const resolutionBase = anchorModel.work.resolutions;
      const [resolveMs, after] = timed(order);
      resolve.push(resolveMs);
      projectionResolutions = anchorModel.work.resolutions - resolutionBase;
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
      const queryBase = { ...anchorModel.work };
      const [queryMs, hits] = timed(() => anchorModel.query(insertionGap, insertionGap + 2));
      query.push(queryMs);
      queryHits = hits.length;
      queryVisits = anchorModel.work.queryVisits - queryBase.queryVisits;
      queryResolutions = anchorModel.work.resolutions - queryBase.resolutions;
      if (!repeat) {
        oracle ??= after;
        assert.deepEqual(after, oracle);
      }
      const [undoMs] = timed(() => {
        anchorModel.edit(insertionGap, insertionGap + 1, 0);
        for (const m of history) {
          anchorModel.remove(m.id);
          anchorModel.add(m);
        }
      });
      inverse.push(undoMs);
      assert.deepEqual(order(), before);
    }
    const [removeMs] = timed(() => marks.forEach((m) => anchorModel.remove(m.id)));
    anchors.push({
      kind,
      n: scalarLength,
      count,
      dist: distribution,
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
