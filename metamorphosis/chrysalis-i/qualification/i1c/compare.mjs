/** Measure synchronous text operations and numeric annotation work across candidate
 * representations. Every trial starts from the same seed. Text digests, resolved marks and
 * inverse replay check agreement outside the timed steps. GC-delimited heap differences
 * and wall-clock milliseconds are machine-dependent. */

/**
 * Glossary
 * [Sequence](../../../ontology/glossary.md#term-sequence) — A text representation with the same scalar-gap edit and lookup operations as
 * its peers.
 * [Digest](../../../ontology/glossary.md#term-digest) — SHA-256 of complete final text, compared across representations.
 * [Numeric projection](../../../ontology/glossary.md#term-numeric-projection) — Resolving all mark handles to explicit start and end gaps.
 * [Retention](../../../ontology/glossary.md#term-retention) — Change in JS heap bytes between forced-GC readings.
 */

import assert from 'node:assert/strict';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { anchorTypes, createMarkDistribution } from './anchors.mjs';
import {
  summarizeSampleDistribution,
  measureOperationAndResult,
  createSeededIndexSampler,
  createMixedScalarText,
  sequences,
} from './workloads.mjs';
const collectAndReadHeapBytes = () => {
  global.gc();
  return process.memoryUsage().heapUsed;
};
const text = [];
const anchors = [];
for (const scalarLength of [1000, 10000, 100000, 1000000]) {
  const initial = createMixedScalarText(scalarLength);
  let expected;
  for (const [kind, build] of Object.entries(sequences)) {
    const heapBefore = collectAndReadHeapBytes();
    const [buildMs, sequence] = measureOperationAndResult(() => build(initial));
    const memory = collectAndReadHeapBytes() - heapBefore;
    const samples = {};
    const pickScalarGap = createSeededIndexSampler(351);
    /** Time one operation under its workload label and return its result. Mutation,
     * inversion and replay have separate sample distributions. */
    const measureAndRecordOperation = (label, fn) => {
      const [elapsedMs, operationResult] = measureOperationAndResult(fn);
      (samples[label] ??= []).push(elapsedMs);
      return operationResult;
    };
    const replaceSequenceText = (startGap, endGap, insertedText) =>
      sequence.prepareTextReplacement(startGap, endGap, insertedText).installTextReplacement();
    const paste = createMixedScalarText(Math.floor(scalarLength / 5));
    for (let i = 0; i < 120; i++) {
      const [label, startGap, endSpecification, insertedText] = [
        ['typing', 10 + Math.floor(i / 6), 10 + Math.floor(i / 6), 'ب'],
        ['randomInsert', pickScalarGap(sequence.scalarLength), null, 'é'],
        ['randomDelete', pickScalarGap(sequence.scalarLength - 9), -7, ''],
        ['replace', pickScalarGap(sequence.scalarLength - 101), -99, 'B🦋'],
        ['largePaste', 1, 1, paste],
        ['largeDelete', 3, 3 + Math.floor(scalarLength / 4), ''],
      ][i % 6];
      /** Workload rows specify an absolute end, null for insertion, or a negative removal
       * length. Resolve to a half-open scalar interval before capturing the inverse text. */
      let endGap = endSpecification;
      if (endSpecification === null) {
        endGap = startGap;
      } else if (endSpecification < 0) {
        endGap = startGap - endSpecification;
      }
      const removedText = sequence.readScalarRange(startGap, endGap);
      const insertedScalars = Array.from(insertedText).length;
      measureAndRecordOperation(label, () => replaceSequenceText(startGap, endGap, insertedText));
      measureAndRecordOperation('undo', () =>
        replaceSequenceText(startGap, startGap + insertedScalars, removedText),
      );
      measureAndRecordOperation('redo', () => replaceSequenceText(startGap, endGap, insertedText));
      // restore large changes to hold the fixture size in its intended regime
      if (i % 6 >= 2) replaceSequenceText(startGap, startGap + insertedScalars, removedText);
      const probeGap = pickScalarGap(sequence.scalarLength - 20);
      measureAndRecordOperation('coordinate', () =>
        assert.equal(
          sequence.blockUtf16GapToScalarGap(sequence.blockScalarGapToUtf16Gap(probeGap)),
          probeGap,
        ),
      );
      measureAndRecordOperation('slice', () => sequence.readScalarRange(probeGap, probeGap + 19));
      measureAndRecordOperation('fullRead', () =>
        sequence.readWholeText().charCodeAt(sequence.blockScalarGapToUtf16Gap(probeGap)),
      );
    }
    const digest = createHash('sha256').update(sequence.readWholeText()).digest('hex');
    expected ??= digest;
    assert.equal(digest, expected);
    const retained = collectAndReadHeapBytes() - heapBefore;
    const bufferUnits = sequence.buffers?.reduce((sum, b) => sum + b.text.length, 0);
    const fragments = sequence.leafCount ?? sequence.pieceCount ?? 1;
    let compactMs;
    let afterCompact;
    if (sequence.compactBackingBuffers) {
      [compactMs] = measureOperationAndResult(() => sequence.compactBackingBuffers());
      afterCompact = collectAndReadHeapBytes() - heapBefore;
      assert.equal(sequence.buffers.length, 1);
    }
    text.push({
      /** Text representation that owns this sequence and its work counters. */
      kind,
      /** Number of Unicode scalars in the seed before any edits. */
      n: scalarLength,
      /** Milliseconds spent constructing this representation from the seed string. */
      buildMs,
      /** Signed change in forced-GC used heap bytes from immediately before construction to immediately afterward. */
      memory,
      /** Signed change in forced-GC used heap bytes from before construction to the end of the workload, before compaction. */
      retained,
      /** Sum of backing-string lengths in UTF-16 units before piece-tree compaction. Omitted for representations without backing buffers. */
      bufferUnits,
      /** Milliseconds spent compacting the piece tree after the workload. Omitted when compaction is unavailable. */
      compactMs,
      /** Signed change in forced-GC used heap bytes from before construction to after compaction. Omitted for other models. */
      afterCompact,
      /** Hex SHA-256 over the UTF-8 encoding of the complete edited text before compaction. */
      digest,
      /** Model-owned cumulative work counters through the final operation, including compaction when available. */
      work: sequence.work,
      /** Leaf count for scalar pages, piece count for the piece tree, or one for the flat string, measured before compaction. */
      fragments,
      /** Millisecond sample distributions keyed by operation, including separate undo and redo samples. */
      latency: Object.fromEntries(
        Object.entries(samples).map(([k, v]) => [k, summarizeSampleDistribution(v)]),
      ),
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
  const marks = createMarkDistribution(scalarLength, count, distribution);
  const insertionGap = distribution === 'suffix' ? 0 : scalarLength / 2;
  let oracle;
  for (const [kind, build] of Object.entries(anchorTypes)) {
    const heapBefore = collectAndReadHeapBytes();
    const [buildMs, anchorModel] = measureOperationAndResult(() => build(scalarLength));
    const [createMs] = measureOperationAndResult(() =>
      marks.forEach((m) => anchorModel.addMark(m)),
    );
    const retained = collectAndReadHeapBytes() - heapBefore;
    const editSamplesMs = [];
    const resolutionSamplesMs = [];
    const querySamplesMs = [];
    const receiptSamplesMs = [];
    const undoSamplesMs = [];
    let first;
    let explicit;
    let queryHits;
    let projectionResolutions;
    let queryVisits;
    let queryResolutions;
    /** Canonicalise by mark ID so map iteration order cannot produce a false difference
     * across anchor representations. */
    const readMarksInIdOrder = () => anchorModel.readAllMarks().sort((x, y) => x.id - y.id);
    for (let repeat = 0; repeat < 7; repeat++) {
      const before = readMarksInIdOrder();
      const workBeforeEdit = { ...anchorModel.work };
      let [editMs, history] = measureOperationAndResult(() =>
        anchorModel.reconcileMarksAfterReplacement(insertionGap, insertionGap, 1),
      );
      editSamplesMs.push(editMs);
      first ??= Object.fromEntries(
        Object.entries(workBeforeEdit).map(([k, v]) => [k, anchorModel.work[k] - v]),
      );
      const resolutionBase = anchorModel.work.resolutions;
      const [resolveMs, after] = measureOperationAndResult(readMarksInIdOrder);
      resolutionSamplesMs.push(resolveMs);
      projectionResolutions = anchorModel.work.resolutions - resolutionBase;
      // Price the current SDK's explicit numeric before/after obligation separately.
      const [receiptMs, changed] = measureOperationAndResult(() =>
        after.flatMap((m, i) =>
          before[i].start !== m.start || before[i].end !== m.end
            ? [{ before: before[i], after: m }]
            : [],
        ),
      );
      receiptSamplesMs.push(receiptMs);
      explicit = changed.length;
      const queryBase = { ...anchorModel.work };
      const [queryMs, hits] = measureOperationAndResult(() =>
        anchorModel.findMarksOverlappingRange(insertionGap, insertionGap + 2),
      );
      querySamplesMs.push(queryMs);
      queryHits = hits.length;
      queryVisits = anchorModel.work.queryVisits - queryBase.queryVisits;
      queryResolutions = anchorModel.work.resolutions - queryBase.resolutions;
      if (!repeat) {
        oracle ??= after;
        assert.deepEqual(after, oracle);
      }
      const [undoMs] = measureOperationAndResult(() => {
        anchorModel.reconcileMarksAfterReplacement(insertionGap, insertionGap + 1, 0);
        for (const m of history) {
          anchorModel.removeMark(m.id);
          anchorModel.addMark(m);
        }
      });
      undoSamplesMs.push(undoMs);
      assert.deepEqual(readMarksInIdOrder(), before);
    }
    const [removeMs] = measureOperationAndResult(() =>
      marks.forEach((m) => anchorModel.removeMark(m.id)),
    );
    anchors.push({
      /** Endpoint representation used to store and query the generated marks. */
      kind,
      /** Initial Block length in Unicode scalars. */
      n: scalarLength,
      /** Number of fixture marks installed before measuring edits. */
      count,
      /** Placement rule used to generate the marks and select the insertion gap. */
      dist: distribution,
      /** Milliseconds to construct the empty endpoint model for this Block length. */
      buildMs,
      /** Milliseconds to install every generated mark in the empty model. */
      createMs,
      /** Milliseconds to remove all marks after the seven insertion and inverse trials. */
      removeMs,
      /** Signed change in forced-GC used heap bytes from before model construction to immediately after mark installation. */
      retained,
      /** Per-counter increase for the first one-scalar insertion, before numeric projection or query. */
      first,
      /** Marks with a changed numeric start or end after the final trial insertion, counted once per mark. */
      explicit,
      /** Marks returned by the final two-scalar overlap query beginning at the insertion gap. */
      queryHits,
      /** Candidate visits charged by this model during the final overlap query. */
      queryVisits,
      /** Endpoint resolutions charged by this model during the final overlap query. */
      queryResolutions,
      /** Endpoint resolutions charged while reading all marks after the final insertion. */
      projectionResolutions,
      /** Milliseconds to reconcile endpoints for one inserted scalar, summarized across seven trials. */
      edit: summarizeSampleDistribution(editSamplesMs),
      /** Milliseconds to resolve all marks and sort by ID after each insertion. */
      numericProjection: summarizeSampleDistribution(resolutionSamplesMs),
      /** Milliseconds to compare numeric before/after pairs and collect changed marks after each insertion. */
      explicitDelta: summarizeSampleDistribution(receiptSamplesMs),
      /** Milliseconds to retrieve overlaps for the two-scalar interval beginning at the insertion gap. */
      overlapQuery: summarizeSampleDistribution(querySamplesMs),
      /** Milliseconds to reverse the insertion and reinstate marks from its history across seven trials. */
      undo: summarizeSampleDistribution(undoSamplesMs),
    });
  }
}
console.log(
  JSON.stringify(
    {
      /** Host CPU model reported for the first logical processor. */
      cpu: os.cpus()[0].model,
      /** Node.js version that ran the trials. */
      node: process.version,
      /** One sequence workload report per seed length and text representation. */
      text,
      /** One endpoint workload report per fixture and endpoint representation. */
      anchors,
    },
    null,
    2,
  ),
);
