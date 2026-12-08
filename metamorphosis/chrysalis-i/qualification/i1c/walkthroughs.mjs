/** Exercise the external annotation API and record committed writer work for five named
 * operations. The large paste and deletion make the undo preimage cross text-leaf
 * boundaries. The final checks compare restored text and marks before testing history
 * release at disposal. */

/**
 * Glossary
 * Property — An application-defined annotation with semantic identity and a text range.
 * Retirement — A property change that removes an annotation from the live document.
 * History units — Diagnostic count of text units retained for reversible edits.
 */

import { createRuntime, createRegistry } from '@metamorphosis/chrysalis-i1';
import { installFoundation, refs, trialGraph } from '@metamorphosis/chrysalis-i1/foundation';
import assert from 'node:assert/strict';
import { source } from './workloads.mjs';
const registry = createRegistry();
installFoundation(registry);
registry.install({
  annotations: [{ key: 'external/place@1', label: 'Place', includeStart: true, includeEnd: false }],
});
const runtime = createRuntime(registry, trialGraph(source(100000)));
const editor = runtime.editor(refs.text);
const rows = [];
let delta;
const release = editor.subscribe((committedDelta) => (delta = committedDelta));
/** Dispatch one command at the current revision, then attach the published delta and
 * before/after diagnostic difference to its row. The synchronous subscriber supplies the
 * committed delta. */
function recordCommand(name, command) {
  const before = { ...runtime.work(), ...runtime.diagnostics() };
  const receipt = editor.dispatch(command, editor.revision);
  const after = { ...runtime.work(), ...runtime.diagnostics() };
  rows.push({
    name,
    revision: receipt.revision,
    changes: delta.properties.length,
    consumed: delta.properties.filter((m) => m.kind === 'retired').length,
    work: Object.fromEntries(Object.keys(before).map((k) => [k, after[k] - before[k]])),
  });
}
recordCommand('external/create', {
  kind: 'annotate',
  start: 30,
  end: 45,
  type: 'external/place@1',
});
recordCommand('external/replace', { kind: 'replace', start: 30, end: 45, text: 'Rome' });
recordCommand('large paste', { kind: 'replace', start: 1, end: 1, text: source(100000) });
const original = editor.read();
const marks = editor.marks();
recordCommand('large deletion consuming boundary', {
  kind: 'replace',
  start: 1,
  end: 110000,
  text: '',
});
recordCommand('undo deletion', { kind: 'undo' });
assert.equal(editor.read(), original);
assert.deepEqual(editor.marks(), marks);
release();
runtime.dispose();
assert.equal(runtime.diagnostics().historyUnits, 0);
console.log(JSON.stringify(rows, null, 2));
