/** Compare compact deltas with the archived I1-C numeric predecessor. Each version receives
 * identical annotations and scalar splices. Resolve output ranges, intersections and both
 * history directions independently of the measured dispatch. Release the archive after all
 * distributions finish. */

/**
 * Glossary
 * Explicit change — An entry in the published properties or predecessor marks collection.
 * Membership — Which property IDs cover a removed or inserted scalar.
 * Shared distribution — Many marks with the same endpoints.
 * Inverse replay — Undo a measured change, compare to the original state, then redo and
 * check the edited state.
 */

import assert from 'node:assert/strict';
import os from 'node:os';
import { control, load, current } from '../i1c/control.mjs';
import { fixture } from '../i1c/anchors.mjs';

const revision = '7475ace4b68bccbc8f0d8a7ac36a37a3a9c22211';
const base = control(revision);
try {
  const rows = [];
  const scalarLength = 100000;
  const api = await Promise.all([load(base.path), load(current)]);
  for (const [distribution, startGap, endGap, text] of [
    ['suffix', 0, 0, '🦋'],
    ['crossing', 50000, 50000, '🦋'],
    ['shared', 50000, 50000, '🦋'],
    ['shared', 50000, 50005, ''],
    ['hot', 49999, 50002, 'X'],
  ]) {
    const marks = fixture(scalarLength, 10000, distribution);
    let oracle;
    for (const [version, lib] of api.entries()) {
      const registry = lib.createRegistry();
      lib.installFoundation(registry);
      for (const includeStart of [false, true])
        for (const includeEnd of [false, true])
          registry.install({
            annotations: [
              {
                key: 'probe/a' + Number(includeStart) + Number(includeEnd) + '@1',
                label: 'Witness',
                includeStart: includeStart,
                includeEnd: includeEnd,
              },
            ],
          });
      const runtime = lib.createRuntime(registry, lib.trialGraph('a'.repeat(scalarLength)));
      const editor = runtime.editor(lib.refs.text);
      const send = (command) => editor.dispatch(command, editor.revision);
      for (const mark of marks)
        send({
          kind: 'annotate',
          start: mark.start,
          end: mark.end,
          type: 'probe/a' + Number(mark.left) + Number(mark.right) + '@1',
        });
      const initial = editor.marks();
      let delta;
      editor.subscribe((d) => {
        delta = d;
      });
      const counts = () => ({ ...runtime.work(), ...runtime.diagnostics() });
      /** Run one synchronous operation and append its milliseconds and counter differences
       * to rows. A missing predecessor counter is reported as null. Query rows carry no
       * edit notification. */
      function measure(operation, fn) {
        const before = counts();
        const start = performance.now();
        fn();
        const ms = performance.now() - start;
        const after = counts();
        const counterDelta = (key) => (after[key] === undefined ? null : after[key] - before[key]);
        rows.push({
          version: version ? 'I1-D' : 'I1-C',
          distribution,
          a: startGap,
          b: endGap,
          op: operation,
          ms,
          examined: counterDelta('segmentVisits'),
          explicitChanges: operation === 'query' ? 0 : (delta.properties ?? delta.marks).length,
          extraTouched: operation === 'query' ? 0 : (delta.touched?.length ?? 0),
          boundaryWrites: counterDelta('boundaryWrites'),
          anchorsRelocated: counterDelta('anchorsRelocated'),
          anchorSteps: counterDelta('anchorIndexSteps'),
          intervalSteps: counterDelta('intervalIndexSteps'),
          historyUnits: counterDelta('historyUnits'),
          historyChanges: counterDelta('historyPropertyChanges'),
          deliveries: counterDelta('deliveries'),
        });
      }
      const edit = () => send({ kind: 'replace', start: startGap, end: endGap, text });
      measure('edit', edit);
      const editRow = rows.at(-1);
      const edited = editor.marks();
      /** Count marks intersecting removed text separately from marks owning inserted text.
       * Either condition changes scalar membership even when an endpoint remains
       * numerically unchanged. */
      const membership = initial.filter(
        (mark) => mark.start < endGap && mark.end > startGap && endGap > startGap,
      ).length;
      const added = new Set(
        edited
          .filter(
            (mark) =>
              text && mark.start < startGap + Array.from(text).length && mark.end > startGap,
          )
          .map((mark) => mark.id),
      );
      for (const mark of initial)
        if (endGap > startGap && mark.start < endGap && mark.end > startGap) added.add(mark.id);
      Object.assign(rows.at(-1), {
        membershipChanged: added.size,
        removedTextMembers: membership,
        retirements: initial.length - edited.length,
      });
      let hits;
      measure('query', () => {
        hits = editor.intersect(scalarLength / 2, scalarLength / 2 + 2);
      });
      rows.at(-1).hits = hits.length;
      if (oracle) {
        assert.deepEqual(edited, oracle.edited);
        assert.deepEqual(hits, oracle.hits);
      } else oracle = { edited, hits };
      measure('undo', () => send({ kind: 'undo' }));
      assert.deepEqual(editor.marks(), initial);
      assert.equal(editor.read(), 'a'.repeat(scalarLength));
      measure('redo', () => send({ kind: 'redo' }));
      assert.deepEqual(editor.marks(), edited);
      const repeat = [];
      for (let i = 0; i < 7; i++) {
        send({ kind: 'undo' });
        const start = performance.now();
        edit();
        repeat.push(performance.now() - start);
      }
      editRow.medianMs = repeat.sort((startGap, endGap) => startGap - endGap)[3];
      runtime.dispose();
      if (version) assert.equal(runtime.diagnostics().liveAnchors, 0);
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
