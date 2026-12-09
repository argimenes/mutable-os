/** Replay matching edit streams against archived I1 and I1-C packages. Dense and suffix
 * workloads compare costs, while the seeded differential stream checks every receipt,
 * splice, range set and complete text after each command. Both archives are released by
 * the runner. */

/**
 * Glossary
 * [Control](../../../ontology/glossary.md#term-control) — The pinned original I1 package.
 * [Receipt](../../../ontology/glossary.md#term-receipt) — The result returned to the dispatching caller.
 * [Delta](../../../ontology/glossary.md#term-delta) — The edit notification observed by a subscriber.
 * [Dense distribution](../../../ontology/glossary.md#term-dense-distribution) — Marks placed across a small central region, forcing many overlaps at
 * the edit gap.
 */

import { execFileSync } from 'node:child_process';
import { extractRevisionPackage, loadPackageEntryPoints, revision } from './control.mjs';
import assert from 'node:assert/strict';
import { createMarkDistribution } from './anchors.mjs';
import {
  createMixedScalarText,
  summarizeSampleDistribution,
  measureOperationAndResult,
  createSeededIndexSampler,
} from './workloads.mjs';
const originalControl = extractRevisionPackage();
const consolidatedControl = extractRevisionPackage('7475ace4b68bccbc8f0d8a7ac36a37a3a9c22211');
const current = consolidatedControl.path;
const results = {};
const oracles = new Map();
try {
  for (const [label, path] of [
    ['I1', originalControl.path],
    ['I1-C', current],
  ]) {
    const api = await loadPackageEntryPoints(path);
    const rows = [];
    for (const distribution of ['suffix', 'dense']) {
      const registry = api.createRegistry();
      api.installFoundation(registry);
      const runtime = api.createRuntime(registry, api.trialGraph(createMixedScalarText(100000)));
      const editor = runtime.editor(api.refs.text);
      const dispatchAtCurrentRevision = (command) => editor.dispatch(command, editor.revision);
      const [createMs] = measureOperationAndResult(() => {
        for (const mark of createMarkDistribution(100000, 10000, distribution))
          dispatchAtCurrentRevision({
            kind: 'annotate',
            start: mark.start,
            end: mark.end,
            type: api.types.red,
          });
      });
      let changes;
      let touched;
      const unsubscribeChanges = editor.subscribe((delta) => {
        changes = delta.marks.length;
        touched = delta.touched.length;
      });
      const insertionGap = distribution === 'suffix' ? 0 : 50000;
      const workBeforeInsertion = runtime.work();
      const diagnosticsBeforeInsertion = runtime.diagnostics?.();
      const latencies = [];
      let first;
      for (let i = 0; i < 21; i++) {
        const [insertionMs] = measureOperationAndResult(() =>
          dispatchAtCurrentRevision({
            kind: 'replace',
            start: insertionGap,
            end: insertionGap,
            text: '🦋',
          }),
        );
        if (!i) {
          first = {
            /** Entries in the archived marks delta for the first single-scalar insertion. */
            changes,
            /** IDs in the additional touched list delivered for the first insertion. */
            touched,
            /** Changes in public runtime work counters across the first insertion. */
            work: counterDifference(runtime.work(), workBeforeInsertion),
            /** Changes in diagnostic counters across the first insertion. Omitted when the archived runtime lacks diagnostics. */
            detail:
              diagnosticsBeforeInsertion &&
              counterDifference(runtime.diagnostics(), diagnosticsBeforeInsertion),
          };
        } else latencies.push(insertionMs);
        dispatchAtCurrentRevision({ kind: 'undo' });
      }
      // Collapse the whole dense fixture, undo and redo. Compare every mark and text.
      const original = editor.marks();
      const originalText = editor.read();
      dispatchAtCurrentRevision({ kind: 'replace', start: 1, end: 99999, text: '' });
      const deleted = editor.marks();
      dispatchAtCurrentRevision({ kind: 'undo' });
      assert.deepEqual(editor.marks(), original);
      assert.equal(editor.read(), originalText);
      dispatchAtCurrentRevision({ kind: 'redo' });
      assert.deepEqual(editor.marks(), deleted);
      if (label === 'I1') oracles.set(distribution, deleted);
      else assert.deepEqual(deleted, oracles.get(distribution));
      unsubscribeChanges();
      runtime.dispose();
      rows.push({
        /** Suffix or dense mark placement rule for the 100,000-scalar fixture. */
        distribution,
        /** Milliseconds to generate and dispatch 10,000 annotation commands. */
        createMs,
        /** Milliseconds for 20 single-scalar insertions after the separately observed first insertion. Each insertion is undone outside the timer. */
        insert: summarizeSampleDistribution(latencies),
        /** Delta sizes and counter changes captured for the initial insertion before its undo. */
        first,
      });
    }
    results[label] = {
      /** Historical field containing both suffix and dense fixture reports for this archived implementation. */
      dense: rows,
      /** The parsed JSON printed by this revision’s own benchmark, including its original metrics and units. */
      originalHarness: JSON.parse(
        execFileSync(
          process.execPath,
          ['--expose-gc', '--experimental-strip-types', 'test/benchmark.mjs'],
          { cwd: path, encoding: 'utf8' },
        ),
      ),
    };
  }
  // Public SDK differential replay: compare numeric deltas, receipts, history and query results.
  const apis = await Promise.all([
    loadPackageEntryPoints(originalControl.path),
    loadPackageEntryPoints(current),
  ]);
  const editors = apis.map((api) => {
    const registry = api.createRegistry();
    api.installFoundation(registry);
    return api
      .createRuntime(registry, api.trialGraph(createMixedScalarText(5000)))
      .editor(api.refs.text);
  });
  const deltas = [[], []];
  editors.forEach((editor, i) =>
    editor.subscribe((delta) =>
      deltas[i].push({
        ...delta,
        splice: delta.splice && {
          at: delta.splice.at,
          unit: delta.splice.unit,
          removed: delta.splice.removed,
          inserted: delta.splice.inserted,
        },
      }),
    ),
  );
  /** The generator consults the first editor for valid scalar gaps and mark IDs. Reuse its
   * exact command for both writers so differences identify semantic drift. */
  const random = createSeededIndexSampler(56591);
  for (let i = 0; i < 400; i++) {
    const editor = editors[0];
    const scalarLength = editor.scalarAt(editor.read().length);
    const startGap = random(scalarLength + 1);
    const endGap = Math.min(scalarLength, startGap + random(200));
    const marks = editor.marks();
    let command = {
      kind: 'replace',
      start: startGap,
      end: endGap,
      text: i % 19 === 0 ? createMixedScalarText(4200) : ['', 'ב🦋', 'é', 'x'][random(4)],
    };
    if (i % 5 === 0 && endGap > startGap)
      command = { kind: 'annotate', start: startGap, end: endGap, type: apis[0].types.red };
    else if (i % 7 === 0 && marks.length)
      command = { kind: 'remove', id: marks[random(marks.length)].id };
    else if (i % 13 === 0) command = { kind: 'undo' };
    else if (i % 13 === 1) command = { kind: 'redo' };
    const receipts = editors.map((editor) => editor.dispatch(command, editor.revision));
    assert.deepEqual(receipts[0], receipts[1]);
    assert.deepEqual(deltas[0].splice(0), deltas[1].splice(0));
    assert.equal(editors[0].read(), editors[1].read());
    assert.deepEqual(editors[0].marks(), editors[1].marks());
  }
  console.log(
    JSON.stringify(
      {
        /** Git revision used for the original I1 control archive. */
        revision,
        /** Number of seeded commands replayed on both archived writers and checked for semantic agreement. */
        differentialCommands: 400,
        /** Paired fixture and historical benchmark outputs keyed by I1 or I1-C. */
        results,
      },
      null,
      2,
    ),
  );
} finally {
  originalControl.close();
  consolidatedControl.close();
}
/** Subtract earlier cumulative counters from the matching later counters to isolate a
 * single operation’s work. */
function counterDifference(after, workBeforeInsertion) {
  return Object.fromEntries(
    Object.keys(after).map((counter) => [counter, after[counter] - workBeforeInsertion[counter]]),
  );
}
