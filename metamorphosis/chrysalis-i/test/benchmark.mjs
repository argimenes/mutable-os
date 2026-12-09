/** Benchmark the public editor in Node across a size-by-mark-count matrix. Each measured
 * cycle inserts one scalar, removes it, then queries an interval. Timings use
 * milliseconds; retained heap deltas use bytes after forced GC. The work-count assertion
 * independently checks how many segments the whole workload visits. */

/**
 * Glossary
 * [Cycle](../../ontology/glossary.md#term-cycle) — One insertion, its deletion, and a ten-scalar intersection query.
 * [Visit](../../ontology/glossary.md#term-visit) — A writer work-counter increment for inspecting a property segment.
 * [Cell](../../ontology/glossary.md#term-cell) — A materialised identity for one Unicode scalar.
 * [Resident bytes](../../ontology/glossary.md#term-resident-bytes) — Difference in used JS heap between forced-GC samples before and after
 * fixture construction.
 */

import os from 'node:os';
import { performance } from 'node:perf_hooks';
import assert from 'node:assert/strict';
import { createRegistry, createRuntime, materialiseCells } from '../index.ts';
import { installFoundation, trialGraph, refs, types } from '../extensions/foundation.ts';
const now = () => performance.now();
const rows = [];
// Keep the historical workload and output fields comparable with I1.
// Timing discards warm-up. Work counters include every insert/delete/query.
const WARMUP_CYCLES = 20;
const TIMED_CYCLES = 100;
const TOTAL_CYCLES = WARMUP_CYCLES + TIMED_CYCLES;
const OPERATIONS_PER_CYCLE = 3;
/** Run a synchronous operation to completion and return its elapsed milliseconds. Setup and
 * any postcondition checks belong outside this interval. */
function measureElapsedMs(operation) {
  const start = now();
  operation();
  return now() - start;
}
/** Compute nearest-rank latency percentiles from a sorted copy, retaining the original
 * sample order for debugging. Round to four decimals to preserve historical report
 * precision. */
function summarizeSamples(values) {
  const sortedSamples = values.toSorted((a, b) => a - b);
  const nearestRankMs = (fraction) =>
    +sortedSamples[Math.ceil(sortedSamples.length * fraction) - 1].toFixed(4);
  return {
    /** Middle observation in elapsed milliseconds, using nearest rank. */
    median: nearestRankMs(0.5),
    /** Nearest-rank 95th percentile in elapsed milliseconds. */
    p95: nearestRankMs(0.95),
    /** Largest observed latency in milliseconds. */
    max: nearestRankMs(1),
  };
}
/** Require --expose-gc and sample the JS heap after GC. The difference between samples is a
 * process-level retention estimate. */
function collectAndReadHeapBytes() {
  global.gc();
  return process.memoryUsage().heapUsed;
}
for (const size of [1000, 10000, 100000, 1000000]) {
  for (const marks of [0, 32, 512]) {
    const text = 'abcd🦋'.repeat(size / 5);
    const registry = createRegistry();
    installFoundation(registry);
    const graph = trialGraph(text);
    const construction = [];
    for (let i = 0; i < 5; i++) {
      let runtime;
      construction.push(
        measureElapsedMs(() => {
          runtime = createRuntime(registry, graph);
        }),
      );
      runtime.dispose();
    }
    const heapBefore = collectAndReadHeapBytes();
    const runtime = createRuntime(registry, graph);
    const editor = runtime.editor(refs.text);
    const dispatchAtCurrentRevision = (command) => editor.dispatch(command, editor.revision);
    /** Space equal-width marks across the Block; alternate annotation types so the
     * benchmark exercises registered semantic records. */
    const markMs = measureElapsedMs(() => {
      for (let i = 0; i < marks; i++) {
        const left = Math.floor((i * (size - 20)) / marks);
        dispatchAtCurrentRevision({
          kind: 'annotate',
          start: left,
          end: left + 20,
          type: i % 2 ? types.blue : types.red,
        });
      }
    });
    const residentBytes = collectAndReadHeapBytes() - heapBefore;
    const editGap = Math.floor(size / 2);
    const workBeforeCycles = runtime.work();
    const insertSamplesMs = [];
    const deleteSamples = [];
    const querySamplesMs = [];
    for (let i = 0; i < TOTAL_CYCLES; i++) {
      const insertMs = measureElapsedMs(() =>
        dispatchAtCurrentRevision({ kind: 'replace', start: editGap, end: editGap, text: 'Ω' }),
      );
      const deleteMs = measureElapsedMs(() =>
        dispatchAtCurrentRevision({ kind: 'replace', start: editGap, end: editGap + 1, text: '' }),
      );
      const queryMs = measureElapsedMs(() => editor.intersect(editGap, editGap + 10));
      if (i >= WARMUP_CYCLES) {
        insertSamplesMs.push(insertMs);
        deleteSamples.push(deleteMs);
        querySamplesMs.push(queryMs);
      }
    }
    const visits = runtime.work().segmentVisits - workBeforeCycles.segmentVisits;
    // The insertion and its deletion spare every referent. Only the requested
    // intersection needs to inspect Property records.
    const hits = editor.intersect(editGap, editGap + 10).length;
    assert.equal(visits, TOTAL_CYCLES * hits);
    assert.equal(editor.read(), text);
    // Cell metrics are null for annotated configurations where the optional projection is
    // never opened. Mount/insert/delete use elapsed milliseconds; cellBytes is a post-GC
    // heap difference for that projection, not a count of Cell objects.
    let cellMountMs = null;
    let cellInsertMs = null;
    let cellDeleteMs = null;
    let cellBytes = null;
    if (marks === 0) {
      const before = collectAndReadHeapBytes();
      let cells;
      cellMountMs = measureElapsedMs(() => {
        cells = materialiseCells(editor);
      });
      cellBytes = collectAndReadHeapBytes() - before;
      cellInsertMs = measureElapsedMs(() =>
        dispatchAtCurrentRevision({ kind: 'replace', start: editGap, end: editGap, text: '🦋' }),
      );
      cellDeleteMs = measureElapsedMs(() =>
        dispatchAtCurrentRevision({ kind: 'replace', start: editGap, end: editGap + 1, text: '' }),
      );
      assert.equal(cells.length, size);
      cells.dispose();
    }
    runtime.dispose();
    rows.push({
      /** Unicode scalar count in the initial text and restored text after each complete cycle. */
      size,
      /** Number of width-20 Properties installed before the cycles begin. */
      marks,
      /** Latency distribution in milliseconds for five fresh runtime constructions from the same trial graph. */
      buildMs: summarizeSamples(construction),
      /** Total milliseconds dispatching all initial annotations, including loop overhead at zero marks. */
      markMs,
      /** Elapsed milliseconds per synchronous one-scalar insertion over the hundred timed cycles. */
      insertMs: summarizeSamples(insertSamplesMs),
      /** Elapsed milliseconds per synchronous removal of the preceding insertion over the hundred timed cycles. */
      deleteMs: summarizeSamples(deleteSamples),
      /** Elapsed milliseconds per synchronous ten-scalar intersection query over the hundred timed cycles. */
      queryMs: summarizeSamples(querySamplesMs),
      /** Property segment visits divided by all three operations per cycle, including warmup and intersection queries. */
      segmentVisitsPerEdit: visits / (TOTAL_CYCLES * OPERATIONS_PER_CYCLE),
      /** Collected process heap delta in bytes from before runtime construction to after annotation setup. */
      residentBytes,
      /** Milliseconds to open the Cell projection. Null when the annotated configurations skip this trial. */
      cellMountMs,
      /** Milliseconds to insert one astral scalar with the Cell projection open. Null when the trial is skipped. */
      cellInsertMs,
      /** Milliseconds to remove that scalar with the Cell projection open. Null when the trial is skipped. */
      cellDeleteMs,
      /** Collected heap delta in bytes across opening the Cell projection. Null when the trial is skipped. */
      cellBytes,
    });
  }
}
console.log(
  JSON.stringify(
    {
      /** System and runtime that produced the measurements. */
      environment: {
        /** Operating-system name and release reported by Node. */
        os: os.type() + ' ' + os.release(),
        /** Machine architecture for this Node process. */
        arch: os.arch(),
        /** Model reported for the first logical CPU. */
        cpu: os.cpus()[0].model,
        /** Total machine memory reported by the OS, in bytes. */
        ram: os.totalmem(),
        /** Version of the Node process that ran the workload. */
        node: process.version,
      },
      /** Human-readable description of the retained timing samples and their unit. */
      sample:
        '5 fresh constructions; 20 warmup + 100 timed insert/delete/query cycles; milliseconds',
      /** One measured result for each starting scalar length and annotation count. */
      rows,
    },
    null,
    2,
  ),
);
