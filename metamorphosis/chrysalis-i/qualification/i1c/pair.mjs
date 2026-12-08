import { execFileSync } from 'node:child_process';
import { control, load, revision } from './control.mjs';
import assert from 'node:assert/strict';
import { fixture } from './anchors.mjs';
import { source, stats, timed, rng } from './workloads.mjs';
const base = control(),
  consolidated = control('7475ace4b68bccbc8f0d8a7ac36a37a3a9c22211'),
  current = consolidated.path,
  results = {},
  oracles = new Map();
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
      const rt = api.createRuntime(registry, api.trialGraph(source(100000))),
        e = rt.editor(api.refs.text);
      const cmd = (c) => e.dispatch(c, e.revision);
      const [createMs] = timed(() => {
        for (const m of fixture(100000, 10000, distribution))
          cmd({ kind: 'annotate', start: m.start, end: m.end, type: api.types.red });
      });
      let changes, touched;
      const off = e.subscribe((d) => {
        changes = d.marks.length;
        touched = d.touched.length;
      });
      const at = distribution === 'suffix' ? 0 : 50000;
      const before = rt.work(),
        detail = rt.diagnostics?.(),
        latencies = [];
      let first;
      for (let i = 0; i < 21; i++) {
        const [ms] = timed(() => cmd({ kind: 'replace', start: at, end: at, text: '🦋' }));
        if (!i) {
          first = {
            changes,
            touched,
            work: diff(rt.work(), before),
            detail: detail && diff(rt.diagnostics(), detail),
          };
        } else latencies.push(ms);
        cmd({ kind: 'undo' });
      }
      // Collapse the whole dense fixture, undo and redo. Compare every mark and text.
      const original = e.marks(),
        s = e.read();
      cmd({ kind: 'replace', start: 1, end: 99999, text: '' });
      const deleted = e.marks();
      cmd({ kind: 'undo' });
      assert.deepEqual(e.marks(), original);
      assert.equal(e.read(), s);
      cmd({ kind: 'redo' });
      assert.deepEqual(e.marks(), deleted);
      if (label === 'I1') oracles.set(distribution, deleted);
      else assert.deepEqual(deleted, oracles.get(distribution));
      off();
      rt.dispose();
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
    const reg = api.createRegistry();
    api.installFoundation(reg);
    return api.createRuntime(reg, api.trialGraph(source(5000))).editor(api.refs.text);
  });
  const deltas = [[], []];
  editors.forEach((e, i) =>
    e.subscribe((d) =>
      deltas[i].push({
        ...d,
        splice: d.splice && {
          at: d.splice.at,
          unit: d.splice.unit,
          removed: d.splice.removed,
          inserted: d.splice.inserted,
        },
      }),
    ),
  );
  const random = rng(56591);
  for (let i = 0; i < 400; i++) {
    const e = editors[0],
      n = e.scalarAt(e.read().length),
      a = random(n + 1),
      b = Math.min(n, a + random(200)),
      ms = e.marks();
    let c = {
      kind: 'replace',
      start: a,
      end: b,
      text: i % 19 === 0 ? source(4200) : ['', 'ב🦋', 'é', 'x'][random(4)],
    };
    if (i % 5 === 0 && b > a) c = { kind: 'annotate', start: a, end: b, type: apis[0].types.red };
    else if (i % 7 === 0 && ms.length) c = { kind: 'remove', id: ms[random(ms.length)].id };
    else if (i % 13 === 0) c = { kind: 'undo' };
    else if (i % 13 === 1) c = { kind: 'redo' };
    const receipts = editors.map((e) => e.dispatch(c, e.revision));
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
function diff(a, b) {
  return Object.fromEntries(Object.keys(a).map((k) => [k, a[k] - b[k]]));
}
