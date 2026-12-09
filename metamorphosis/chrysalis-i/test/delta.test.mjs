/** Qualify compact deltas entirely through the exported SDK. One family of tests records
 * work for shared or translated boundaries; another compares the writer against a flat set
 * of memberships per scalar. History, late readers and projected ranges must agree on the
 * revision that produced each delta. */

/**
 * Glossary
 * [Delta](../../ontology/glossary.md#term-delta) — Revision-specific notification of a committed change.
 * [Affinity](../../ontology/glossary.md#term-affinity) — The admission rule for text inserted at a range’s start or end.
 * [Membership](../../ontology/glossary.md#term-annotation-membership) — A scalar contributes to a mark exactly when its membership set contains that
 * ID.
 * [Subtree maximum](../../ontology/glossary.md#term-subtree-maximum) — Largest endpoint in an interval subtree, used to prune intersection
 * queries.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime, createRegistry } from '@metamorphosis/chrysalis-i1';
import { installFoundation, refs, trialGraph, types } from '@metamorphosis/chrysalis-i1/foundation';

/** Create a fresh writer over an ASCII block of the requested scalar length. Install all
 * four combinations of boundary affinity and return public commands that dispatch at the
 * current revision. */
function createAffinityTrial(length) {
  const registry = createRegistry();
  installFoundation(registry);
  const policies = [];
  for (const includeStart of [true, false])
    for (const includeEnd of [true, false]) {
      // The key identifies a fixed affinity combination. includeStart admits insertion
      // exactly at the start and includeEnd admits insertion exactly at the end. Every
      // policy applies to the same independent scalar-based oracle.
      const type = {
        /** Unique annotation type key for this one combination of start and end affinity. */
        key: 'independent/colour' + policies.length + '@1',

        /** Display name shared by the independently registered affinity policies. */
        label: 'Colour',

        /** Whether text inserted exactly at the start gap becomes part of this range. */
        includeStart,

        /** Whether text inserted exactly at the end gap becomes part of this range. */
        includeEnd,
      };
      registry.install({ annotations: [type] });
      policies.push(type);
    }
  const runtime = createRuntime(registry, trialGraph('a'.repeat(length)));
  const editor = runtime.editor(refs.text);
  const dispatchAtCurrentRevision = (command) => editor.dispatch(command, editor.revision);
  const annotateScalarRange = (start, end, type = types.red) =>
    dispatchAtCurrentRevision({ kind: 'annotate', start, end, type });
  const replaceEditorText = (start, end, text) =>
    dispatchAtCurrentRevision({ kind: 'replace', start, end, text });
  return {
    /** Writer for the fixture’s ASCII text Block. */
    editor,

    /** Runtime used to inspect this fixture’s work and diagnostics counters. */
    runtime,

    /** Dispatch a public command against the current editor revision. */
    dispatchAtCurrentRevision,

    /** Annotate the half-open scalar interval, using the red type when callers omit the type. */
    annotateScalarRange,

    /** Replace the half-open scalar interval with the supplied string at the current revision. */
    replaceEditorText,

    /** The four registered combinations of inclusion at the start and end gaps. */
    policies,
  };
}
test('compact forward, inverse and redo preserve suffix IDs with bounded directory and overlap work', () => {
  const { runtime, editor, annotateScalarRange, replaceEditorText, dispatchAtCurrentRevision } =
    createAffinityTrial(20050);
  for (let i = 0; i < 10000; i++) annotateScalarRange(i + 10000, i + 10002);
  const initial = editor.mark(1);
  const deltas = [];
  editor.subscribe((d) => deltas.push(d));
  const before = runtime.diagnostics();
  const work = runtime.work();
  replaceEditorText(0, 0, '🦋');
  dispatchAtCurrentRevision({ kind: 'undo' });
  dispatchAtCurrentRevision({ kind: 'redo' });
  assert.deepEqual(editor.mark(1), { ...initial, start: 10001, end: 10003 });
  assert.deepEqual(
    deltas.map((d) => d.properties.length),
    [0, 0, 0],
  );
  assert.equal(runtime.work().segmentVisits, work.segmentVisits);
  assert.equal(runtime.work().markReads, work.markReads);
  assert.equal(runtime.work().textReads, work.textReads);
  assert.equal(runtime.work().blockReads, work.blockReads);
  const after = runtime.diagnostics();
  for (const k of [
    'historyPropertyChanges',
    'boundaryWrites',
    'intervalIndexSteps',
    'anchorsRelocated',
    'unitsJoined',
  ])
    assert.equal(after[k], before[k], k);
  assert(after.anchorIndexSteps - before.anchorIndexSteps < 1100);
  assert.equal(editor.intersect(15001, 15002).length, 2);
  assert(runtime.diagnostics().intervalIndexSteps - after.intervalIndexSteps < 45);
  runtime.dispose();
  assert.equal(runtime.diagnostics().liveAnchors + runtime.diagnostics().historyPropertyChanges, 0);
});

test('a shared gap splits by affinity once, spares an adjacent deletion and releases divergent preimages', () => {
  const {
    runtime,
    editor,
    annotateScalarRange,
    replaceEditorText,
    dispatchAtCurrentRevision,
    policies,
  } = createAffinityTrial(12);
  for (let i = 0; i < 1000; i++) annotateScalarRange(4, 8, policies[i % 4].key);
  assert.equal(runtime.diagnostics().liveAnchors, 4);
  const pre = runtime.diagnostics();
  replaceEditorText(4, 4, 'X');
  assert.equal(editor.mark(1).start, 4);
  assert.equal(editor.mark(3).start, 5);
  assert.equal(runtime.diagnostics().boundaryWrites, pre.boundaryWrites);
  assert(runtime.diagnostics().anchorsRelocated - pre.anchorsRelocated <= 3);
  assert.equal(runtime.work().segmentVisits, 0);
  dispatchAtCurrentRevision({ kind: 'undo' });
  replaceEditorText(1, 4, '');
  assert.equal(editor.mark(3).start, 1);
  // Left-affine starts reference a deleted scalar. Right-affine starts survive.
  assert.equal(runtime.work().segmentVisits, 500);
  replaceEditorText(1, 5, '');
  assert.equal(runtime.diagnostics().liveAnchors, 0);
  dispatchAtCurrentRevision({ kind: 'undo' });
  assert.equal(runtime.diagnostics().liveAnchors, 4);
  const retained = runtime.diagnostics().historyPropertyChanges;
  replaceEditorText(0, 0, '!');
  assert.equal(runtime.diagnostics().historyPropertyChanges, retained - 1000);
  assert.equal(dispatchAtCurrentRevision({ kind: 'redo' }).changed, false);
  runtime.dispose();
});

test('external revision-specific details survive later commits and reject a delayed lookup', () => {
  const {
    editor,
    runtime,
    annotateScalarRange,
    replaceEditorText,
    dispatchAtCurrentRevision,
    policies,
  } = createAffinityTrial(12);
  annotateScalarRange(3, 9, policies[0].key);
  annotateScalarRange(3, 9);
  let deliveries = [];
  editor.subscribe((d) => deliveries.push([d, ...[1, 2, 99].map((id) => editor.detail(d, id))]));
  replaceEditorText(3, 3, '🦋');
  const [d, left, right, absent] = deliveries[0];
  assert.equal(d.baseRevision, 2);
  assert.equal(d.revision, 3);
  assert.equal(left.membershipChanged, true);
  assert.equal(right.membershipChanged, false);
  assert.deepEqual(
    [left.before.start, left.after.start, right.before.start, right.after.start],
    [3, 3, 3, 4],
  );
  assert.equal(absent.before, undefined);
  const sibling = createAffinityTrial(12);
  sibling.editor.subscribe((other) => assert.throws(() => editor.detail(other, 1)));
  sibling.replaceEditorText(0, 0, 'x');
  assert.equal(sibling.runtime.work().listenerFailures, 0);
  replaceEditorText(4, 10, '');
  assert.equal(deliveries.at(-1)[0].properties.find((c) => c.kind === 'retired').before.id, 2);
  dispatchAtCurrentRevision({ kind: 'undo' });
  assert.equal(deliveries.at(-1)[0].properties.find((c) => c.kind === 'created').after.id, 2);
  assert.throws(() => editor.detail(d, 2), /publication/);
  assert.throws(() => editor.mark(2, d.revision), /stale/);
  assert(Object.isFrozen(d.properties) && Object.isFrozen(d.splice) && Object.isFrozen(left.after));
  assert.equal(right.after.start, 4);
  assert.equal(editor.mark(1, editor.revision).id, 1);
  assert.throws(() => annotateScalarRange(4, 4), /contain text/);
  sibling.runtime.dispose();
  runtime.dispose();
});

test('generated production splices and both history directions agree with scalar membership for every affinity', () => {
  const {
    editor,
    annotateScalarRange,
    replaceEditorText,
    dispatchAtCurrentRevision,
    policies,
    runtime,
  } = createAffinityTrial(40);
  let seed = 819;
  let next = 1;
  let membershipByScalar = Array.from({ length: 40 }, () => new Set());
  const pick = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * n);
  };
  const policyById = new Map();
  let before;
  let details;
  let delta;
  editor.subscribe((d) => {
    delta = d;
    details = new Map([...policyById.keys()].map((id) => [id, editor.detail(d, id)]));
  });
  /** Reconstruct each nonempty numeric range from its first and last occupied scalar. An ID
   * absent from every membership set has retired. */
  function rangesFromMembership(membershipsByScalar) {
    return [...policyById].flatMap(([id, policy]) => {
      const start = membershipsByScalar.findIndex((s) => s.has(id));
      return start < 0
        ? []
        : [
            {
              id,
              segment: id,
              type: policy.key,
              start,
              end: membershipsByScalar.findLastIndex((s) => s.has(id)) + 1,
            },
          ];
    });
  }
  /** Compare the live ranges and captured per-ID details with both oracle generations.
   * Membership changes require overlap with actual removed or inserted scalars, so
   * insertion beside a range alone is insufficient. */
  function assertDeltaMatchesRangeChanges(rangesBefore, rangesAfter) {
    assert.deepEqual(editor.marks(), rangesAfter);
    for (const [id, detail] of details) {
      const previousRange = rangesBefore.find((m) => m.id === id);
      const currentRange = rangesAfter.find((m) => m.id === id);
      assert.deepEqual(detail.before, previousRange);
      assert.deepEqual(detail.after, currentRange);
      const splice = delta.splice;
      const intersectsSplice = (m, spanLength) =>
        !!m && spanLength > 0 && m.start < splice.at + spanLength && m.end > splice.at;
      assert.equal(
        detail.membershipChanged,
        !!splice &&
          (intersectsSplice(previousRange, splice.removedScalars) ||
            intersectsSplice(currentRange, splice.insertedScalars)),
      );
    }
  }
  for (let step = 0; step < 250; step++) {
    const scalarLength = membershipByScalar.length;
    const startGap = pick(scalarLength + 1);
    const endGap = Math.min(scalarLength, startGap + pick(7));
    before = rangesFromMembership(membershipByScalar);
    if (step % 3 === 0 && startGap < scalarLength) {
      const end = startGap + 1 + pick(scalarLength - startGap);
      const policy = policies[pick(4)];
      const id = next++;
      policyById.set(id, policy);
      annotateScalarRange(startGap, end, policy.key);
      for (let i = startGap; i < end; i++) membershipByScalar[i].add(id);
    } else {
      const text = ['', '🦋', 'é', 'xyz'][pick(4)];
      const admitted = new Set();
      for (const m of before) {
        const policy = policyById.get(m.id);
        const left = membershipByScalar[startGap - 1]?.has(m.id);
        const right = membershipByScalar[endGap]?.has(m.id);
        if (
          (left && right) ||
          (startGap === endGap &&
            ((left && policy.includeEnd) || (right && policy.includeStart))) ||
          (startGap < endGap && m.start >= startGap && m.end <= endGap)
        )
          admitted.add(m.id);
      }
      if (!replaceEditorText(startGap, endGap, text).changed) continue;
      membershipByScalar.splice(
        startGap,
        endGap - startGap,
        ...Array.from(text, () => new Set(admitted)),
      );
    }
    const after = rangesFromMembership(membershipByScalar);
    assertDeltaMatchesRangeChanges(before, after);
    dispatchAtCurrentRevision({ kind: 'undo' });
    assertDeltaMatchesRangeChanges(after, before);
    dispatchAtCurrentRevision({ kind: 'redo' });
    assertDeltaMatchesRangeChanges(before, after);
    const queryGap = pick(membershipByScalar.length + 1);
    assert.deepEqual(
      editor.boundaries(queryGap).sort((a, b) => a - b),
      after.filter((m) => m.start === queryGap || m.end === queryGap).map((m) => m.id),
    );
    assert.deepEqual(
      editor.intersect(queryGap, Math.min(membershipByScalar.length, queryGap + 1)),
      after.filter((m) => membershipByScalar[queryGap]?.has(m.id)),
    );
  }
  runtime.dispose();
});

test('surviving handles and subtree maxima remain ordered through page splits, merges and inverse replay', () => {
  const {
    editor,
    runtime,
    annotateScalarRange,
    replaceEditorText,
    dispatchAtCurrentRevision,
    policies,
  } = createAffinityTrial(4000);
  for (let i = 0; i < 1500; i++) {
    const start = 1 + ((i * 733) % 3000);
    annotateScalarRange(start, start + 1 + (i % 89), policies[i % 4].key);
  }
  const original = editor.marks();
  // Compare spatial queries with an independent linear scan after fragmented
  // retirement, then force edits across several interior page boundaries.
  for (let id = 1; id <= 1500; id++) if (id % 6) dispatchAtCurrentRevision({ kind: 'remove', id });
  const survivors = editor.marks();
  assert.deepEqual(
    survivors,
    original.filter((m) => m.id % 6 === 0),
  );
  function assertLedgerMatchesEditor() {
    const live = editor.marks();
    for (let at = 0; at < editor.length; at += 17) {
      const end = Math.min(at + 13, editor.length);
      assert.deepEqual(
        editor.intersect(at, end),
        live.filter((m) => m.start < end && m.end > at),
      );
    }
  }
  assertLedgerMatchesEditor();
  replaceEditorText(500, 1700, '🦋');
  assertLedgerMatchesEditor();
  const post = editor.marks();
  dispatchAtCurrentRevision({ kind: 'undo' });
  assert.deepEqual(editor.marks(), survivors);
  assertLedgerMatchesEditor();
  dispatchAtCurrentRevision({ kind: 'redo' });
  assert.deepEqual(editor.marks(), post);
  assertLedgerMatchesEditor();
  runtime.dispose();
  assert.equal(runtime.diagnostics().liveAnchors, 0);
});
