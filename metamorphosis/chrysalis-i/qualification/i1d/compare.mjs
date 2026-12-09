/** Compare compact deltas with the archived I1-C numeric predecessor. Each version receives
 * identical annotations and scalar splices. Resolve output ranges, intersections and both
 * history directions independently of the measured dispatch. Release the archive after all
 * distributions finish. */

/**
 * Glossary
 * [Explicit change](../../../ontology/glossary.md#term-explicit-change) — An entry in the published properties or predecessor marks collection.
 * [Membership](../../../ontology/glossary.md#term-annotation-membership) — Which property IDs cover a removed or inserted scalar.
 * [Shared distribution](../../../ontology/glossary.md#term-shared-distribution) — Many marks with the same endpoints.
 * [Inverse replay](../../../ontology/glossary.md#term-inverse-replay) — Undo a measured change, compare to the original state, then redo and
 * check the edited state.
 */

import assert from 'node:assert/strict';
import os from 'node:os';
import { extractRevisionPackage, loadPackageEntryPoints, current } from '../i1c/control.mjs';
import { createMarkDistribution } from '../i1c/anchors.mjs';

const revision = '7475ace4b68bccbc8f0d8a7ac36a37a3a9c22211';
const predecessorArchive = extractRevisionPackage(revision);
try {
  const rows = [];
  const scalarLength = 100000;
  const api = await Promise.all([
    loadPackageEntryPoints(predecessorArchive.path),
    loadPackageEntryPoints(current),
  ]);
  for (const [distribution, startGap, endGap, text] of [
    ['suffix', 0, 0, '🦋'],
    ['crossing', 50000, 50000, '🦋'],
    ['shared', 50000, 50000, '🦋'],
    ['shared', 50000, 50005, ''],
    ['hot', 49999, 50002, 'X'],
  ]) {
    const marks = createMarkDistribution(scalarLength, 10000, distribution);
    let oracle;
    for (const [version, packageApi] of api.entries()) {
      const registry = packageApi.createRegistry();
      packageApi.installFoundation(registry);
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
      const runtime = packageApi.createRuntime(
        registry,
        packageApi.trialGraph('a'.repeat(scalarLength)),
      );
      const editor = runtime.editor(packageApi.refs.text);
      const dispatchAtCurrentRevision = (command) => editor.dispatch(command, editor.revision);
      for (const mark of marks)
        dispatchAtCurrentRevision({
          kind: 'annotate',
          start: mark.start,
          end: mark.end,
          type: 'probe/a' + Number(mark.left) + Number(mark.right) + '@1',
        });
      const initialMarks = editor.marks();
      let delta;
      editor.subscribe((publishedDelta) => {
        delta = publishedDelta;
      });
      const readWorkCounters = () => ({ ...runtime.work(), ...runtime.diagnostics() });
      /** Run one synchronous operation and append its milliseconds and counter differences
       * to rows. A missing predecessor counter is reported as null. Query rows carry no
       * edit notification. */
      function measureAndRecordOperation(operation, runOperation) {
        const before = readWorkCounters();
        const start = performance.now();
        runOperation();
        const ms = performance.now() - start;
        const after = readWorkCounters();
        const counterDelta = (key) => (after[key] === undefined ? null : after[key] - before[key]);
        rows.push({
          /** Implementation under test, archived I1-C or the current I1-D comparison target. */
          version: version ? 'I1-D' : 'I1-C',
          /** Rule used to place the fixture’s 10,000 marks. */
          distribution,
          /** Start gap of the original edit in pre-edit Unicode scalars, retained on every operation row. */
          a: startGap,
          /** Exclusive end gap of the original edit in pre-edit Unicode scalars, equal to a for an insertion. */
          b: endGap,
          /** Identifies the measured edit, query, undo or redo operation. */
          op: operation,
          /** Wall-clock milliseconds inside this operation, excluding snapshots and oracle checks. */
          ms,
          /** Increase in charged segment visits during this operation. Current accounting counts candidate Property IDs or overlapping hits. Null when unavailable. */
          examined: counterDelta('segmentVisits'),
          /** Entries published in properties or its predecessor marks array. Zero for a query. */
          explicitChanges: operation === 'query' ? 0 : (delta.properties ?? delta.marks).length,
          /** IDs delivered in the predecessor’s additional touched collection. Zero on queries or when that collection is absent. */
          extraTouched: operation === 'query' ? 0 : (delta.touched?.length ?? 0),
          /** Explicit start/end detachments and attachments charged during this operation. Null when unavailable. */
          boundaryWrites: counterDelta('boundaryWrites'),
          /** Surviving anchor offsets individually rewritten within a page during this operation. Null when unavailable. */
          anchorsRelocated: counterDelta('anchorsRelocated'),
          /** Charged anchor-index search, traversal and slot movement steps during this operation. Null when unavailable. */
          anchorSteps: counterDelta('anchorIndexSteps'),
          /** Interval-tree visits charged for searches and membership updates during this operation. Null when unavailable. */
          intervalSteps: counterDelta('intervalIndexSteps'),
          /** Signed change in UTF-16 units retained by both history stacks during this operation. Null when unavailable. */
          historyUnits: counterDelta('historyUnits'),
          /** Signed change in retained explicit Property history changes across both stacks. Null when unavailable. */
          historyChanges: counterDelta('historyPropertyChanges'),
          /** Block subscriber callbacks attempted during this operation. Null when unavailable. */
          deliveries: counterDelta('deliveries'),
        });
      }
      const dispatchReplacement = () =>
        dispatchAtCurrentRevision({ kind: 'replace', start: startGap, end: endGap, text });
      measureAndRecordOperation('edit', dispatchReplacement);
      const editRow = rows.at(-1);
      const editedMarks = editor.marks();
      /** Count marks intersecting removed text separately from marks owning inserted text.
       * Either condition changes scalar membership even when an endpoint remains
       * numerically unchanged. */
      const membership = initialMarks.filter(
        (mark) => mark.start < endGap && mark.end > startGap && endGap > startGap,
      ).length;
      const changedMembershipIds = new Set(
        editedMarks
          .filter(
            (mark) =>
              text && mark.start < startGap + Array.from(text).length && mark.end > startGap,
          )
          .map((mark) => mark.id),
      );
      for (const mark of initialMarks)
        if (endGap > startGap && mark.start < endGap && mark.end > startGap)
          changedMembershipIds.add(mark.id);
      Object.assign(rows.at(-1), {
        /** Distinct mark IDs covering any removed scalar before the edit or inserted scalar afterward, counted once across both sets. */
        membershipChanged: changedMembershipIds.size,
        /** Pre-edit marks overlapping at least one removed scalar. Zero for an insertion. */
        removedTextMembers: membership,
        /** Net number of marks lost across this edit, calculated from the full inventory sizes. */
        retirements: initialMarks.length - editedMarks.length,
      });
      let hits;
      measureAndRecordOperation('query', () => {
        hits = editor.intersect(scalarLength / 2, scalarLength / 2 + 2);
      });
      Object.assign(rows.at(-1), {
        /** Marks returned by the query over the two scalars starting at the original Block midpoint. Present only on query rows. */
        hits: hits.length,
      });
      if (oracle) {
        assert.deepEqual(editedMarks, oracle.edited);
        assert.deepEqual(hits, oracle.hits);
      } else oracle = { edited: editedMarks, hits };
      measureAndRecordOperation('undo', () => dispatchAtCurrentRevision({ kind: 'undo' }));
      assert.deepEqual(editor.marks(), initialMarks);
      assert.equal(editor.read(), 'a'.repeat(scalarLength));
      measureAndRecordOperation('redo', () => dispatchAtCurrentRevision({ kind: 'redo' }));
      assert.deepEqual(editor.marks(), editedMarks);
      const repeat = [];
      for (let i = 0; i < 7; i++) {
        dispatchAtCurrentRevision({ kind: 'undo' });
        const start = performance.now();
        dispatchReplacement();
        repeat.push(performance.now() - start);
      }
      Object.assign(editRow, {
        /** Fourth of seven sorted replacement dispatch times in milliseconds, each starting from the restored pre-edit state. Present only on edit rows. */
        medianMs: repeat.sort((earlierMs, laterMs) => earlierMs - laterMs)[3],
      });
      runtime.dispose();
      if (version) assert.equal(runtime.diagnostics().liveAnchors, 0);
    }
  }
  console.log(
    JSON.stringify(
      {
        /** Git revision extracted as the I1-C predecessor for this run. */
        revision,
        /** Node.js version running both implementations. */
        node: process.version,
        /** Host CPU model reported for the first logical processor. */
        cpu: os.cpus()[0].model,
        /** Operating system identifier reported by Node.js. */
        platform: os.platform(),
        /** CPU architecture of the Node.js process. */
        arch: os.arch(),
        /** Chronological edit, overlap query, undo and redo observations for each fixture and implementation. */
        rows,
      },
      null,
      2,
    ),
  );
} finally {
  predecessorArchive.close();
}
