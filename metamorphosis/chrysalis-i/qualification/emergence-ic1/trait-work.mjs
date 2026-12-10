/** Count real entries into the Trait validator and inspector around fixed edits while
 * unrelated Trait membership grows. A later explicit read tests both counters and
 * the catalogue adapter. These operation counts carry no latency inference.
 *
 * Glossary
 * [Bounded work](../../../ontology/glossary.md#term-bounded-work) — count work as unrelated membership grows.
 * [Trait](../../../ontology/glossary.md#concept-trait) — the typed Claim referenced by an authored annotation.
 */
import assert from 'node:assert/strict';
import { Session } from 'node:inspector/promises';
import { createResolver, memoryStorage, newDocument } from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { inspectTraitReference } from '@metamorphosis/chrysalis-i1/media/providers';

const profile = new Session();
const target = '79120191-ed02-4504-8dae-034d3a13ee39';
const type = 'mutable/trait-reference@1';
const samples = [];
/** Read and reset V8 entry counts for the two production functions this workload
 * distinguishes. A function with no entries in the interval may be absent. */
async function readAndResetTraitEntries() {
  const { result } = await profile.post('Profiler.takePreciseCoverage');
  const module = result.find((script) => script.url.endsWith('/media/trait-reference.mjs'));
  const count = (name) => module?.functions.find((f) => f.functionName === name)?.ranges[0].count ?? 0;
  return { validation: count('isHistoricalTraitId'), inspection: count('inspectTraitReference') };
}

profile.connect();
try {
  await profile.post('Profiler.enable');
  await profile.post('Profiler.startPreciseCoverage', { detailed: true, callCount: true });
  for (const population of [1, 256]) {
    let storageStages = 0;
    let catalogueReads = 0;
    const storage = memoryStorage(() => { storageStages++; });
    const resolver = createResolver({ ...mediaServices(), storage });
    const seed = newDocument('trait-work', 'one fixed passage and the end');
    for (let i = 0; i < population; i++) {
      seed.standoff.push({
        id: 'trait-' + i, type, owner: { kind: 'block', block: 'text' }, order: i, value: target, meta: {},
        segments: [{ id: 'segment-' + i, block: 'text', anchor: { kind: 'range', start: 0, end: 3 } }],
      });
    }
    const lease = await resolver.create('edition.ink', { seed });
    const editor = lease.editor(lease.first);
    /** This explicit reader belongs to this observer and never participates in edits. */
    const read = async (id) => { catalogueReads++; return { id, type: 'Trait', name: 'cardinal' }; };
    storageStages = 0;
    await readAndResetTraitEntries();
    for (let i = 0; i < 16; i++) {
      const end = editor.length;
      editor.dispatch({ kind: 'replace', start: end, end, text: '!' }, lease.revision);
    }
    const entries = await readAndResetTraitEntries();
    assert.deepEqual(entries, { validation: 0, inspection: 0 });
    assert.equal(catalogueReads, 0);
    assert.equal(storageStages, 0);
    const sample = { unrelatedTraits: population, committedScalars: 16, entries, catalogueReads, storageStages };
    const result = await inspectTraitReference(lease.semantics.headers(type)[0], read);
    assert.equal(result.record.id, target);
    const control = await readAndResetTraitEntries();
    assert.deepEqual(control, { validation: 1, inspection: 1 });
    assert.equal(catalogueReads, 1);
    samples.push({ ...sample, explicitInspection: { ...control, catalogueReads } });
    lease.close({ discard: true });
  }
  console.log(JSON.stringify({ engine: process.version, samples }, null, 2));
} finally {
  await profile.post('Profiler.stopPreciseCoverage');
  profile.disconnect();
}
