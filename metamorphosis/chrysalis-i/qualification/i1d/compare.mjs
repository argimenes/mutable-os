// Run exactly the same commands against the archived I1-C and the working tree.
import assert from 'node:assert/strict';
import os from 'node:os';
import { control, load, current } from '../i1c/control.mjs';
import { fixture } from '../i1c/anchors.mjs';

const revision = '7475ace4b68bccbc8f0d8a7ac36a37a3a9c22211';
const base = control(revision);
try {
  const rows = [],
    n = 100000;
  const api = await Promise.all([load(base.path), load(current)]);
  for (const [distribution, a, b, text] of [
    ['suffix', 0, 0, '🦋'],
    ['crossing', 50000, 50000, '🦋'],
    ['shared', 50000, 50000, '🦋'],
    ['shared', 50000, 50005, ''],
    ['hot', 49999, 50002, 'X'],
  ]) {
    const marks = fixture(n, 10000, distribution);
    let oracle;
    for (const [version, lib] of api.entries()) {
      const reg = lib.createRegistry();
      lib.installFoundation(reg);
      for (const l of [false, true])
        for (const r of [false, true])
          reg.install({
            annotations: [
              {
                key: 'probe/a' + Number(l) + Number(r) + '@1',
                label: 'Witness',
                includeStart: l,
                includeEnd: r,
              },
            ],
          });
      const rt = lib.createRuntime(reg, lib.trialGraph('a'.repeat(n))),
        e = rt.editor(lib.refs.text);
      const send = (c) => e.dispatch(c, e.revision);
      for (const m of marks)
        send({
          kind: 'annotate',
          start: m.start,
          end: m.end,
          type: 'probe/a' + Number(m.left) + Number(m.right) + '@1',
        });
      const initial = e.marks();
      let delta;
      e.subscribe((d) => {
        delta = d;
      });
      const counts = () => ({ ...rt.work(), ...rt.diagnostics() });
      function measure(op, fn) {
        const before = counts(),
          start = performance.now();
        fn();
        const ms = performance.now() - start,
          after = counts();
        const d = (key) => (after[key] === undefined ? null : after[key] - before[key]);
        rows.push({
          version: version ? 'I1-D' : 'I1-C',
          distribution,
          a,
          b,
          op,
          ms,
          examined: d('segmentVisits'),
          explicitChanges: op === 'query' ? 0 : (delta.properties ?? delta.marks).length,
          extraTouched: op === 'query' ? 0 : (delta.touched?.length ?? 0),
          boundaryWrites: d('boundaryWrites'),
          anchorsRelocated: d('anchorsRelocated'),
          anchorSteps: d('anchorIndexSteps'),
          intervalSteps: d('intervalIndexSteps'),
          historyUnits: d('historyUnits'),
          historyChanges: d('historyPropertyChanges'),
          deliveries: d('deliveries'),
        });
      }
      const edit = () => send({ kind: 'replace', start: a, end: b, text });
      measure('edit', edit);
      const editRow = rows.at(-1);
      const edited = e.marks();
      const membership = initial.filter((m) => m.start < b && m.end > a && b > a).length;
      const added = new Set(
        edited
          .filter((m) => text && m.start < a + Array.from(text).length && m.end > a)
          .map((m) => m.id),
      );
      for (const m of initial) if (b > a && m.start < b && m.end > a) added.add(m.id);
      Object.assign(rows.at(-1), {
        membershipChanged: added.size,
        removedTextMembers: membership,
        retirements: initial.length - edited.length,
      });
      let hits;
      measure('query', () => {
        hits = e.intersect(n / 2, n / 2 + 2);
      });
      rows.at(-1).hits = hits.length;
      if (oracle) {
        assert.deepEqual(edited, oracle.edited);
        assert.deepEqual(hits, oracle.hits);
      } else oracle = { edited, hits };
      measure('undo', () => send({ kind: 'undo' }));
      assert.deepEqual(e.marks(), initial);
      assert.equal(e.read(), 'a'.repeat(n));
      measure('redo', () => send({ kind: 'redo' }));
      assert.deepEqual(e.marks(), edited);
      const repeat = [];
      for (let i = 0; i < 7; i++) {
        send({ kind: 'undo' });
        const start = performance.now();
        edit();
        repeat.push(performance.now() - start);
      }
      editRow.medianMs = repeat.sort((a, b) => a - b)[3];
      rt.dispose();
      if (version) assert.equal(rt.diagnostics().liveAnchors, 0);
    }
  }
  console.log(
    JSON.stringify(
      {
        revision,
        node: process.version,
        cpu: os.cpus()[0].model,
        platform: os.platform(),
        arch: os.arch(),
        rows,
      },
      null,
      2,
    ),
  );
} finally {
  base.close();
}
