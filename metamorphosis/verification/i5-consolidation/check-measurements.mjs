/**
 * Check the candidate's deterministic measurements and summarise elapsed observations.
 * Usage arguments are the fresh evidence directory and the accepted I1-D JSON.
 * Any mismatch throws before a summary is emitted. The paired drivers compare the
 * underlying dense and application counters themselves.
 *
 * Glossary
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — observed owner operations per workload.
 * [Control](../../ontology/glossary.md#term-control) — pinned implementation receiving the identical command stream.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const [directory, acceptedI1d] = process.argv.slice(2);
const readJson = path => JSON.parse(readFileSync(path, 'utf8'));

/** Compare every I1-D field except the two elapsed observations, across identical rows. */
function deterministicRows(file) {
  return readJson(file).rows.map(({ ms, medianMs, ...work }) => work);
}

/** Return the median of the supplied finite batch times in their original unit. */
function median(samples) {
  assert(samples.length && samples.every(Number.isFinite));
  const ordered = [...samples].sort((a, b) => a - b);
  const middle = Math.floor(ordered.length / 2);
  return ordered.length % 2 ? ordered[middle] : (ordered[middle - 1] + ordered[middle]) / 2;
}

const measured = deterministicRows(join(directory, 'i1d.json'));
assert.deepEqual(measured, deterministicRows(acceptedI1d));
const timings = {};
for (const predecessor of ['foundational', 'previous']) {
  const dense = readJson(join(directory, 'dense-vs-' + predecessor + '.json'));
  const dispatch = readJson(join(directory, 'dispatch-vs-' + predecessor + '.json'));
  const denseMicroseconds = {};
  for (const side of ['control', 'candidate']) {
    denseMicroseconds[side] = 1000 * median(dense.pairs.flatMap(pair => pair.samples[side]));
  }
  const dispatchMillisecondsPerBatch = {};
  for (const [route, sides] of Object.entries(dispatch.routes)) {
    assert.deepEqual(sides[0].counters, sides[1].counters);
    assert.equal(sides[0].counters.transactions, dispatch.rounds * dispatch.batch);
    for (const key of ['textReads', 'markReads', 'segmentVisits']) assert.equal(sides[0].counters[key], 0);
    dispatchMillisecondsPerBatch[route] = Object.fromEntries(sides.map(side => [side.side, median(side.batchMs)]));
  }
  timings[predecessor] = { denseMicroseconds, dispatchMillisecondsPerBatch };
}
const flint = readJson(join(directory, 'flint.json')).result;
for (const field of ['statusReads', 'snapshots', 'vaultRows', 'serviceRequests', 'workerStarts']) assert.equal(flint[field], 0);
assert.equal(flint.restored, true);
assert.equal(flint.rawSamples.sync.length, 12);
console.log(JSON.stringify({ matchedI1dRows: measured.length, timings, flintSyncMs: flint.sync.median, flintFrameMs: flint.frame.median }, null, 2));
