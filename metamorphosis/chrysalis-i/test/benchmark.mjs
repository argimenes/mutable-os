/** Benchmark the public editor in Node across a size-by-mark-count matrix. Each measured
 * cycle inserts one scalar, removes it, then queries an interval. Timings use
 * milliseconds; retained heap deltas use bytes after forced GC. The work-count assertion
 * independently checks how many segments the whole workload visits. */

/**
 * Glossary
 * Cycle — One insertion, its deletion, and a ten-scalar intersection query.
 * Visit — A writer work-counter increment for inspecting a property segment.
 * Cell — A materialised identity for one Unicode scalar.
 * Resident bytes — Difference in used JS heap between forced-GC samples before and after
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
function timed(fn) {
  const start = now();
  fn();
  return now() - start;
}
/** Compute nearest-rank latency percentiles from a sorted copy, retaining the original
 * sample order for debugging. Round to four decimals to preserve historical report
 * precision. */
function stats(values) {
  const sortedSamples = values.toSorted((a, b) => a - b);
  return Object.fromEntries(
    [
      ['median', 0.5],
      ['p95', 0.95],
      ['max', 1],
    ].map(([k, q]) => [k, +sortedSamples[Math.ceil(sortedSamples.length * q) - 1].toFixed(4)]),
  );
}
/** Require --expose-gc and sample the JS heap after GC. The difference between samples is a
 * process-level retention estimate. */
function heap() {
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
        timed(() => {
          runtime = createRuntime(registry, graph);
        }),
      );
      runtime.dispose();
    }
    const heapBefore = heap();
    const runtime = createRuntime(registry, graph);
    const editor = runtime.editor(refs.text);
    const send = (cmd) => editor.dispatch(cmd, editor.revision);
    /** Space equal-width marks across the Block; alternate annotation types so the
     * benchmark exercises registered semantic records. */
    const markMs = timed(() => {
      for (let i = 0; i < marks; i++) {
        const left = Math.floor((i * (size - 20)) / marks);
        send({
          kind: 'annotate',
          start: left,
          end: left + 20,
          type: i % 2 ? types.blue : types.red,
        });
      }
    });
    const residentBytes = heap() - heapBefore;
    const editGap = Math.floor(size / 2);
    const work = runtime.work();
    const insert = [];
    const deleteSamples = [];
    const query = [];
    for (let i = 0; i < TOTAL_CYCLES; i++) {
      const insertMs = timed(() =>
        send({ kind: 'replace', start: editGap, end: editGap, text: 'Ω' }),
      );
      const deleteMs = timed(() =>
        send({ kind: 'replace', start: editGap, end: editGap + 1, text: '' }),
      );
      const queryMs = timed(() => editor.intersect(editGap, editGap + 10));
      if (i >= WARMUP_CYCLES) {
        insert.push(insertMs);
        deleteSamples.push(deleteMs);
        query.push(queryMs);
      }
    }
    const visits = runtime.work().segmentVisits - work.segmentVisits;
    // The insertion and its deletion spare every referent. Only the requested
    // intersection needs to inspect Property records.
    const hits = editor.intersect(editGap, editGap + 10).length;
    assert.equal(visits, TOTAL_CYCLES * hits);
    assert.equal(editor.read(), text);
    let cellMountMs = null;
    let cellInsertMs = null;
    let cellDeleteMs = null;
    let cellBytes = null;
    if (marks === 0) {
      const before = heap();
      let cells;
      cellMountMs = timed(() => {
        cells = materialiseCells(editor);
      });
      cellBytes = heap() - before;
      cellInsertMs = timed(() =>
        send({ kind: 'replace', start: editGap, end: editGap, text: '🦋' }),
      );
      cellDeleteMs = timed(() =>
        send({ kind: 'replace', start: editGap, end: editGap + 1, text: '' }),
      );
      assert.equal(cells.length, size);
      cells.dispose();
    }
    runtime.dispose();
    rows.push({
      size,
      marks,
      buildMs: stats(construction),
      markMs,
      insertMs: stats(insert),
      deleteMs: stats(deleteSamples),
      queryMs: stats(query),
      // The published field includes the query as the third operation.
      segmentVisitsPerEdit: visits / (TOTAL_CYCLES * OPERATIONS_PER_CYCLE),
      residentBytes,
      cellMountMs,
      cellInsertMs,
      cellDeleteMs,
      cellBytes,
    });
  }
}
console.log(
  JSON.stringify(
    {
      environment: {
        os: os.type() + ' ' + os.release(),
        arch: os.arch(),
        cpu: os.cpus()[0].model,
        ram: os.totalmem(),
        node: process.version,
      },
      sample:
        '5 fresh constructions; 20 warmup + 100 timed insert/delete/query cycles; milliseconds',
      rows,
    },
    null,
    2,
  ),
);
