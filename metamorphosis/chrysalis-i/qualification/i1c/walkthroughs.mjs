/** Exercise the external annotation API and record committed writer work for five named
 * operations. The large paste and deletion make the undo preimage cross text-leaf
 * boundaries. The final checks compare restored text and marks before testing history
 * release at disposal. */

/**
 * Glossary
 * [Property](../../../ontology/glossary.md#term-property) — An application-defined annotation with semantic identity and a text range.
 * [Retirement](../../../ontology/glossary.md#term-retirement) — A property change that removes an annotation from the live document.
 * [History units](../../../ontology/glossary.md#term-history-units) — UTF-16 code units in inserted and removed strings retained across the undo and redo stacks.
 */

import { createRuntime, createRegistry } from '@metamorphosis/chrysalis-i1';
import { installFoundation, refs, trialGraph } from '@metamorphosis/chrysalis-i1/foundation';
import assert from 'node:assert/strict';
import { createMixedScalarText } from './workloads.mjs';
const registry = createRegistry();
installFoundation(registry);
registry.install({
  annotations: [{ key: 'external/place@1', label: 'Place', includeStart: true, includeEnd: false }],
});
const runtime = createRuntime(registry, trialGraph(createMixedScalarText(100000)));
const editor = runtime.editor(refs.text);
const rows = [];
let delta;
const releaseObserver = editor.subscribe((committedDelta) => (delta = committedDelta));
/** Dispatch one command at the current revision, then attach the published delta and
 * before/after diagnostic difference to its row. The synchronous subscriber supplies the
 * committed delta. */
function dispatchAndRecordWork(name, command) {
  const before = { ...runtime.work(), ...runtime.diagnostics() };
  const receipt = editor.dispatch(command, editor.revision);
  const after = { ...runtime.work(), ...runtime.diagnostics() };
  rows.push({
    /** Walkthrough scenario label for the dispatched command. */
    name,
    /** Committed editor revision returned by the successful command. */
    revision: receipt.revision,
    /** Number of explicit Property entries in the delivered delta. */
    changes: delta.properties.length,
    /** Number of those explicit changes with kind retired. */
    consumed: delta.properties.filter((m) => m.kind === 'retired').length,
    /** Signed after-minus-before difference for each runtime work counter or diagnostic gauge across the synchronous dispatch. */
    work: Object.fromEntries(Object.keys(before).map((k) => [k, after[k] - before[k]])),
  });
}
dispatchAndRecordWork('external/create', {
  kind: 'annotate',
  start: 30,
  end: 45,
  type: 'external/place@1',
});
dispatchAndRecordWork('external/replace', { kind: 'replace', start: 30, end: 45, text: 'Rome' });
dispatchAndRecordWork('large paste', {
  kind: 'replace',
  start: 1,
  end: 1,
  text: createMixedScalarText(100000),
});
const original = editor.read();
const marks = editor.marks();
dispatchAndRecordWork('large deletion consuming boundary', {
  kind: 'replace',
  start: 1,
  end: 110000,
  text: '',
});
dispatchAndRecordWork('undo deletion', { kind: 'undo' });
assert.equal(editor.read(), original);
assert.deepEqual(editor.marks(), marks);
releaseObserver();
runtime.dispose();
assert.equal(runtime.diagnostics().historyUnits, 0);
console.log(JSON.stringify(rows, null, 2));
