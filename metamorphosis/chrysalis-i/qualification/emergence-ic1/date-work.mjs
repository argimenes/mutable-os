/** Count calls to the real date interpreter during unrelated committed typing.
 * V8's coverage counter observes the loaded module. A positive control after the
 * measured interval demonstrates that the same export is actually instrumented.
 * The SDK writer is headless. Visual work belongs to the separate Flint journey.
 *
 * Glossary
 * [Bounded work](../../../ontology/glossary.md#term-bounded-work) compares fixed edits as unrelated records grow.
 * [Text gap](../../../ontology/glossary.md#term-text-gap) is a Unicode scalar boundary in one Text Block.
 */
import assert from 'node:assert/strict';
import { Session } from 'node:inspector/promises';
import { createResolver, memoryStorage, newDocument } from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { readTeiDate } from '@metamorphosis/chrysalis-i1/media/providers';

const inspector = new Session();
inspector.connect();
const observations = [];

/** Read the count since the previous sample. V8 omits functions with no entries
 * in that interval. This reports entries, with no claim about elapsed latency. */
async function takeDateEntryCount() {
  const coverage = await inspector.post('Profiler.takePreciseCoverage');
  const module = coverage.result.find(record => record.url.endsWith('/media/tei-date.mjs'));
  return module?.functions.find(record => record.functionName === 'readTeiDate')?.ranges[0].count ?? 0;
}

try {
  await inspector.post('Profiler.enable');
  await inspector.post('Profiler.startPreciseCoverage', { callCount: true, detailed: true });
  for (const population of [1, 64]) {
    let io = 0;
    const resolver = createResolver({ ...mediaServices(), storage: memoryStorage(() => { io++; }) });
    const seed = newDocument('date-work', 'x'.repeat(160));
    for (let n = 0; n < population; n++) {
      const at = 2 * n;
      seed.standoff.push({
        id: 'date-' + n, type: 'mutable/tei-date@1', owner: { kind: 'block', block: 'text' },
        order: n, value: null, meta: { authored: { metadata: ['when|1496-11'] } },
        segments: [{ id: 'segment-' + n, block: 'text', anchor: { kind: 'range', start: at, end: at + 1 } }],
      });
    }
    const lease = await resolver.create('typing.ink', { seed });
    const editor = lease.editor(lease.first);
    io = 0;
    await takeDateEntryCount();
    for (let n = 0; n < 16; n++) {
      editor.dispatch({ kind: 'replace', start: 160 + n, end: 160 + n, text: 'y' }, editor.revision);
    }
    const entries = await takeDateEntryCount();
    assert.equal(entries, 0);
    assert.equal(io, 0);
    const sample = lease.semantics.headers('mutable/tei-date@1')[0];
    assert.equal(readTeiDate(sample).precision, 'month');
    const control = await takeDateEntryCount();
    assert.equal(control, 1);
    observations.push({ unrelatedDates: population, committedCharacters: 16, temporalReaderEntries: entries,
      storageOperations: io, explicitReadControl: control });
    lease.close({ discard: true });
  }
  console.log(JSON.stringify({ engine: process.version, observations }, null, 2));
} finally {
  await inspector.post('Profiler.stopPreciseCoverage');
  inspector.disconnect();
}
