/** Compare deterministic fields in saved control and candidate measurements. Run with
 * Node from any directory. The benchmark drivers separately assert independent oracles.
 *
 * Glossary
 * [Correctness oracle](../../ontology/glossary.md#term-oracle) — Independently computed expected output.
 * [Visit](../../ontology/glossary.md#term-visit) — One charged segment inspection.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/** Load one retained JSON report relative to this verification package. */
function readRun(side, workload) {
  return JSON.parse(
    readFileSync(new URL('./evidence/' + side + '-' + workload + '.json', import.meta.url)),
  );
}
/** Compare a workload's semantic outputs and counters at identical measurement boundaries. */
function compareRuns(workload, select) {
  assert.deepEqual(
    select(readRun('candidate', workload)),
    select(readRun('baseline', workload)),
    workload,
  );
  console.log(workload + ' deterministic observations match');
}
compareRuns('benchmark', (report) =>
  report.rows.map(({ size, marks, segmentVisitsPerEdit }) => ({
    size,
    marks,
    segmentVisitsPerEdit,
  })),
);
compareRuns('i1c-walkthroughs', (rows) => rows);
compareRuns('i1d-compare', (report) => report.rows.map(({ ms, medianMs, ...work }) => work));
compareRuns('i1c-pair', (report) => ({
  commands: report.differentialCommands,
  rows: Object.values(report.results).flatMap((result) =>
    result.dense.map(({ distribution, first }) => ({ distribution, first })),
  ),
}));
compareRuns('i1c-compare', (report) => ({
  text: report.text.map(({ kind, n, digest, work, fragments }) => ({
    kind,
    n,
    digest,
    work,
    fragments,
  })),
  anchors: report.anchors.map(
    ({
      kind,
      n,
      count,
      dist,
      first,
      explicit,
      queryHits,
      queryVisits,
      queryResolutions,
      projectionResolutions,
    }) => ({
      kind,
      n,
      count,
      dist,
      first,
      explicit,
      queryHits,
      queryVisits,
      queryResolutions,
      projectionResolutions,
    }),
  ),
}));
for (const side of ['baseline', 'candidate']) {
  const { result } = readRun(side, 'flint/results');
  assert.equal(result.restored, true);
  for (const key of ['snapshots', 'statusReads', 'workerStarts', 'serviceRequests', 'vaultRows']) {
    assert.equal(result[key], 0, side + ' Flint ' + key);
  }
}
console.log(
  'Both Flint runs restored the original text and performed zero unrelated measured work',
);
