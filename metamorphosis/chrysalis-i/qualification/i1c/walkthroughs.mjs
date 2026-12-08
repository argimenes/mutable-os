import { createRuntime, createRegistry } from '@metamorphosis/chrysalis-i1';
import { installFoundation, refs, trialGraph } from '@metamorphosis/chrysalis-i1/foundation';
import assert from 'node:assert/strict';
import { source } from './workloads.mjs';
const r = createRegistry();
installFoundation(r);
r.install({
  annotations: [{ key: 'external/place@1', label: 'Place', includeStart: true, includeEnd: false }],
});
const runtime = createRuntime(r, trialGraph(source(100000))),
  e = runtime.editor(refs.text),
  rows = [];
let delta;
const release = e.subscribe((d) => (delta = d));
function step(name, cmd) {
  const before = { ...runtime.work(), ...runtime.diagnostics() };
  const receipt = e.dispatch(cmd, e.revision);
  const after = { ...runtime.work(), ...runtime.diagnostics() };
  rows.push({
    name,
    revision: receipt.revision,
    changes: delta.properties.length,
    consumed: delta.properties.filter((m) => m.kind === 'retired').length,
    work: Object.fromEntries(Object.keys(before).map((k) => [k, after[k] - before[k]])),
  });
}
step('external/create', { kind: 'annotate', start: 30, end: 45, type: 'external/place@1' });
step('external/replace', { kind: 'replace', start: 30, end: 45, text: 'Rome' });
step('large paste', { kind: 'replace', start: 1, end: 1, text: source(100000) });
const original = e.read(),
  marks = e.marks();
step('large deletion consuming boundary', { kind: 'replace', start: 1, end: 110000, text: '' });
step('undo deletion', { kind: 'undo' });
assert.equal(e.read(), original);
assert.deepEqual(e.marks(), marks);
release();
runtime.dispose();
assert.equal(runtime.diagnostics().historyUnits, 0);
console.log(JSON.stringify(rows, null, 2));
