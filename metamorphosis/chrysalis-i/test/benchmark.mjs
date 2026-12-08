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
function timed(fn) {
  const start = now();
  fn();
  return now() - start;
}
function stats(values) {
  const xs = values.toSorted((a, b) => a - b);
  return Object.fromEntries(
    [
      ['median', 0.5],
      ['p95', 0.95],
      ['max', 1],
    ].map(([k, q]) => [k, +xs[Math.ceil(xs.length * q) - 1].toFixed(4)]),
  );
}
function heap() {
  global.gc();
  return process.memoryUsage().heapUsed;
}
for (const size of [1000, 10000, 100000, 1000000]) {
  for (const marks of [0, 32, 512]) {
    const text = 'abcd🦋'.repeat(size / 5),
      registry = createRegistry();
    installFoundation(registry);
    const graph = trialGraph(text),
      construction = [];
    for (let i = 0; i < 5; i++) {
      let rt;
      construction.push(
        timed(() => {
          rt = createRuntime(registry, graph);
        }),
      );
      rt.dispose();
    }
    const base = heap(),
      rt = createRuntime(registry, graph),
      editor = rt.editor(refs.text);
    const send = (cmd) => editor.dispatch(cmd, editor.revision);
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
    const residentBytes = heap() - base,
      point = Math.floor(size / 2);
    const work = rt.work(),
      insert = [],
      del = [],
      query = [];
    for (let i = 0; i < TOTAL_CYCLES; i++) {
      const ins = timed(() => send({ kind: 'replace', start: point, end: point, text: 'Ω' }));
      const rm = timed(() => send({ kind: 'replace', start: point, end: point + 1, text: '' }));
      const read = timed(() => editor.intersect(point, point + 10));
      if (i >= WARMUP_CYCLES) {
        insert.push(ins);
        del.push(rm);
        query.push(read);
      }
    }
    const visits = rt.work().segmentVisits - work.segmentVisits;
    // The insertion and its deletion spare every referent. Only the requested
    // intersection needs to inspect Property records.
    const hits = editor.intersect(point, point + 10).length;
    assert.equal(visits, TOTAL_CYCLES * hits);
    assert.equal(editor.read(), text);
    let cellMountMs = null,
      cellInsertMs = null,
      cellDeleteMs = null,
      cellBytes = null;
    if (marks === 0) {
      const before = heap();
      let cells;
      cellMountMs = timed(() => {
        cells = materialiseCells(editor);
      });
      cellBytes = heap() - before;
      cellInsertMs = timed(() => send({ kind: 'replace', start: point, end: point, text: '🦋' }));
      cellDeleteMs = timed(() => send({ kind: 'replace', start: point, end: point + 1, text: '' }));
      assert.equal(cells.length, size);
      cells.dispose();
    }
    rt.dispose();
    rows.push({
      size,
      marks,
      buildMs: stats(construction),
      markMs,
      insertMs: stats(insert),
      deleteMs: stats(del),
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
