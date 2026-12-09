/** Qualify the Text Block's range and point indexes with a flat scalar-gap oracle.
 * The local fixture admits already-validated records, as the Document writer
 * does on installation. Writer authority and wire admission have separate tests.
 *
 * Glossary
 * [Text gap](../../ontology/glossary.md#term-text-gap) — Boundary counted in Unicode scalars from the beginning of this Block.
 * [Affinity](../../ontology/glossary.md#term-affinity) — Side of an insertion followed by an intentional point at its gap.
 * [Bounded-work check](../../ontology/glossary.md#term-bounded-work) — Count charged work as unrelated segment memberships increase.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Properties } from '../core/properties.ts';

const policy = { key: 'example/note@1', includeStart: false, includeEnd: false };
const policies = new Map([[policy.key, policy]]);

/** Construct this fixture's complete local index. Return its actual mutable
 * operation counters so each experiment can compare two instants. */
function createSegmentIndex(marks) {
  const work = { segmentVisits: 0 };
  const diagnostics = {
    liveAnchors: 0,
    intervalIndexSteps: 0,
    anchorIndexSteps: 0,
    anchorsRelocated: 0,
    boundaryWrites: 0,
  };
  const index = new Properties(work, diagnostics);
  index.installPropertyChanges(
    marks.map((after) => ({ kind: 'created', after })),
    undefined,
    policies,
  );
  return { index, work, diagnostics };
}

function createMark(id, start, end, pointAffinity) {
  const record = { id, segment: 10_000 + id, type: policy.key, start, end };
  return pointAffinity ? { ...record, pointAffinity } : record;
}

/** Compute the point image from the surviving prefix, replacement and
 * suffix lengths, without consulting the writer's shared handles or indexes. */
function projectPoint(mark, cutStart, cutEnd, inserted) {
  let at;
  if (mark.start < cutStart) at = mark.start;
  else if (mark.start > cutEnd) at = cutStart + inserted + (mark.start - cutEnd);
  else at = mark.pointAffinity === 'before' ? cutStart : cutStart + inserted;
  return { ...mark, start: at, end: at };
}

test('both point affinities at every cut boundary agree with numerical images in both history directions', () => {
  const length = 5;
  const original = [];
  for (let gap = 0; gap <= length; gap++) {
    for (const affinity of ['before', 'after']) {
      original.push(createMark(original.length + 1, gap, gap, affinity));
    }
  }
  const { index, diagnostics } = createSegmentIndex(original);
  for (let start = 0; start <= length; start++) {
    for (let end = start; end <= length; end++) {
      for (const inserted of [0, 1, 3]) {
        const splice = { at: start, removedScalars: end - start, insertedScalars: inserted };
        const changes = index.planPropertyChangesForReplacement(splice);
        index.installPropertyChanges(changes, splice, policies);
        const expected = original.map((mark) => projectPoint(mark, start, end, inserted));
        assert.deepEqual(index.snapshotAllProperties(), expected);
        for (const before of original) {
          const change = changes.find((record) => record.before.id === before.id);
          const detail = index.describePropertyDuringPublication(before.id, splice, change);
          assert.deepEqual(detail.before, before);
          assert.equal(detail.membershipChanged, false);
        }
        const inverse = changes.map((change) => ({
          ...change,
          before: change.after,
          after: change.before,
        }));
        index.installPropertyChanges(
          inverse,
          { ...splice, removedScalars: inserted, insertedScalars: end - start },
          policies,
        );
        assert.deepEqual(index.snapshotAllProperties(), original);
      }
    }
  }
  index.discardPropertiesAndIndices();
  assert.equal(diagnostics.liveAnchors, 0);
});

test('coincident points, shared range endpoints and enclosing ranges agree with flat query predicates', () => {
  const marks = [];
  for (let start = 0; start <= 8; start++) {
    for (const affinity of ['before', 'after', 'after']) {
      marks.push(createMark(marks.length + 1, start, start, affinity));
    }
    for (let end = start + 1; end <= 8; end++) marks.push(createMark(marks.length + 1, start, end));
  }
  const { index } = createSegmentIndex(marks);
  for (let a = 0; a <= 8; a++) {
    const positionHits = marks.filter((m) =>
      m.pointAffinity ? m.start === a : m.start <= a && a < m.end,
    );
    assert.deepEqual(index.snapshotPropertiesAtPosition(a), positionHits);
    const boundaries = marks.filter((m) => m.start === a || m.end === a);
    assert.deepEqual(new Set(index.findPropertyIdsAtGap(a)), new Set(boundaries.map((m) => m.id)));
    for (let b = a; b <= 8; b++) {
      const intersects = marks.filter(
        (m) => a < b && (m.pointAffinity ? m.start >= a && m.start < b : m.end > a && m.start < b),
      );
      const contained = marks.filter((m) => m.start >= a && m.start < b && m.end <= b);
      assert.deepEqual(index.snapshotOverlappingProperties(a, b), intersects);
      assert.deepEqual(index.snapshotContainedProperties(a, b), contained);
    }
  }
});

test('pure insertion translates coincident points without visiting or rebinding their memberships', () => {
  for (const population of [10, 10_000]) {
    const marks = Array.from({ length: population }, (_, i) => createMark(i + 1, 3, 3, 'after'));
    const { index, work, diagnostics } = createSegmentIndex(marks);
    const splice = { at: 3, removedScalars: 0, insertedScalars: 1 };
    const before = { ...diagnostics };
    const changes = index.planPropertyChangesForReplacement(splice);
    assert.deepEqual(changes, []);
    index.installPropertyChanges(changes, splice, policies);
    assert.equal(index.snapshotPropertyById(population).start, 4);
    assert.equal(work.segmentVisits, 0);
    assert.equal(diagnostics.boundaryWrites, before.boundaryWrites);
    assert.equal(diagnostics.intervalIndexSteps, before.intervalIndexSteps);
    assert.equal(diagnostics.liveAnchors, 1);
    assert.deepEqual(index.snapshotPropertiesAtPosition(3), []);
    assert.equal(work.segmentVisits, 0);
  }
});

test('conversion of a consumed range preserves identity, selected affinity and the exact undo image', () => {
  for (const affinity of ['before', 'after']) {
    const conversion = new Map([
      [
        policy.key,
        {
          ...policy,
          includeStart: true,
          includeEnd: true,
          deleted: affinity === 'before' ? 'pointBefore' : 'pointAfter',
        },
      ],
    ]);
    const { index } = createSegmentIndex([]);
    const range = createMark(1, 1, 3);
    index.installPropertyChanges([{ kind: 'created', after: range }], undefined, conversion);
    const deletion = { at: 1, removedScalars: 2, insertedScalars: 0 };
    const changes = index.planPropertyChangesForReplacement(deletion);
    index.installPropertyChanges(changes, deletion, conversion);
    const point = createMark(1, 1, 1, affinity);
    assert.deepEqual(index.snapshotPropertyById(1), point);
    const insertion = { at: 1, removedScalars: 0, insertedScalars: 3 };
    index.installPropertyChanges([], insertion, conversion);
    assert.deepEqual(index.snapshotPropertyById(1), projectPoint(point, 1, 1, 3));
    index.installPropertyChanges([], { at: 1, removedScalars: 3, insertedScalars: 0 }, conversion);
    index.installPropertyChanges(
      changes.map((change) => ({ ...change, before: change.after, after: change.before })),
      { at: 1, removedScalars: 0, insertedScalars: 2 },
      conversion,
    );
    assert.deepEqual(index.snapshotPropertyById(1), range);
  }
});

test('a type can retire a fully replaced range while a partially consumed range survives', () => {
  const retirement = new Map([[policy.key, { ...policy, replaced: 'retireSegment' }]]);
  const { index } = createSegmentIndex([]);
  const original = [createMark(1, 1, 3), createMark(2, 1, 4)];
  index.installPropertyChanges(
    original.map((after) => ({ kind: 'created', after })),
    undefined,
    retirement,
  );
  const splice = { at: 1, removedScalars: 2, insertedScalars: 1 };
  const changes = index.planPropertyChangesForReplacement(splice);
  index.installPropertyChanges(changes, splice, retirement);
  assert.deepEqual(index.snapshotAllProperties(), [{ ...original[1], start: 2, end: 3 }]);
});
