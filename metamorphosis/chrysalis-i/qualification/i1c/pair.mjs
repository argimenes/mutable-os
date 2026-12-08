/** Replay matching edit streams against archived I1 and I1-C packages. Dense and suffix
 * workloads compare costs, while the seeded differential stream checks every receipt,
 * splice, range set and complete text after each command. Both archives are released by
 * the runner. */

/**
 * Glossary
 * Control — The pinned original I1 package.
 * Receipt — The result returned to the dispatching caller.
 * Delta — The edit notification observed by a subscriber.
 * Dense distribution — Marks placed across a small central region, forcing many overlaps at
 * the edit gap.
 */

import { execFileSync } from 'node:child_process';
import { control, load, revision } from './control.mjs';
import assert from 'node:assert/strict';
import { fixture } from './anchors.mjs';
import { source, stats, timed, rng } from './workloads.mjs';
const base = control();
const consolidated = control('7475ace4b68bccbc8f0d8a7ac36a37a3a9c22211');
const current = consolidated.path;
const results = {};
const oracles = new Map();
try {
  for (const [label, path] of [
    ['I1', base.path],
    ['I1-C', current],
  ]) {
    const api = await load(path);
    const rows = [];
    for (const distribution of ['suffix', 'dense']) {
      const registry = api.createRegistry();
      api.installFoundation(registry);
      const runtime = api.createRuntime(registry, api.trialGraph(source(100000)));
      const editor = runtime.editor(api.refs.text);
      const dispatch = (command) => editor.dispatch(command, editor.revision);
      const [createMs] = timed(() => {
        for (const m of fixture(100000, 10000, distribution))
          dispatch({ kind: 'annotate', start: m.start, end: m.end, type: api.types.red });
      });
      let changes;
      let touched;
      const off = editor.subscribe((delta) => {
        changes = delta.marks.length;
        touched = delta.touched.length;
      });
      const at = distribution === 'suffix' ? 0 : 50000;
      const before = runtime.work();
      const detail = runtime.diagnostics?.();
      const latencies = [];
      let first;
      for (let i = 0; i < 21; i++) {
        const [marks] = timed(() => dispatch({ kind: 'replace', start: at, end: at, text: '🦋' }));
        if (!i) {
          first = {
            changes,
            touched,
            work: counterDifference(runtime.work(), before),
            detail: detail && counterDifference(runtime.diagnostics(), detail),
          };
        } else latencies.push(marks);
        dispatch({ kind: 'undo' });
      }
      // Collapse the whole dense fixture, undo and redo. Compare every mark and text.
      const original = editor.marks();
      const originalText = editor.read();
      dispatch({ kind: 'replace', start: 1, end: 99999, text: '' });
      const deleted = editor.marks();
      dispatch({ kind: 'undo' });
      assert.deepEqual(editor.marks(), original);
      assert.equal(editor.read(), originalText);
      dispatch({ kind: 'redo' });
      assert.deepEqual(editor.marks(), deleted);
      if (label === 'I1') oracles.set(distribution, deleted);
      else assert.deepEqual(deleted, oracles.get(distribution));
      off();
      runtime.dispose();
      rows.push({ distribution, createMs, insert: stats(latencies), first });
    }
    results[label] = {
      dense: rows,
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
  const apis = await Promise.all([load(base.path), load(current)]);
  const editors = apis.map((api) => {
    const registry = api.createRegistry();
    api.installFoundation(registry);
    return api.createRuntime(registry, api.trialGraph(source(5000))).editor(api.refs.text);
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
  const random = rng(56591);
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
      text: i % 19 === 0 ? source(4200) : ['', 'ב🦋', 'é', 'x'][random(4)],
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
  console.log(JSON.stringify({ revision, differentialCommands: 400, results }, null, 2));
} finally {
  base.close();
  consolidated.close();
}
/** Subtract earlier cumulative counters from the matching later counters to isolate a
 * single operation’s work. */
function counterDifference(after, before) {
  return Object.fromEntries(
    Object.keys(after).map((counter) => [counter, after[counter] - before[counter]]),
  );
}
