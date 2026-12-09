/** Exercise semantic suffix transfer through the public assembly and replay
 * ports. Record observations before asserting because the writer isolates
 * throwing subscribers. No local index or history primitive is used here.
 *
 * Glossary
 * [Structural assembly](../../ontology/glossary.md#term-assembly) — One owner edit that creates the new Text Block and shortens its source.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — Scalar boundary from the start of the segment's current Block.
 * [Publication](../../ontology/glossary.md#term-publication) — First external observation of a coherently installed revision.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry, createRuntime } from '@metamorphosis/chrysalis-i1';
import { refs, types, installFoundation, trialGraph } from '@metamorphosis/chrysalis-i1/foundation';

const right = { owner: refs.document.owner, id: 'right' };
const range = (start, end) => ({ kind: 'range', start, end });
const point = (at, affinity) => ({ kind: 'point', at, affinity });

/** Open a fresh test Document and expose the ordinary calls used by a split
 * command. The caller supplies both the explicit target and its proposed seed
 * so mistaken seeds and wrong-owner segments can exercise admission failures. */
function openSplitFixture(unrelatedBlocks = 0) {
  const registry = createRegistry();
  installFoundation(registry);
  const graph = trialGraph('a🌱bcd');
  const controlDocument = { owner: 'unrelated', id: 'root' };
  if (unrelatedBlocks) graph.blocks.push({ ...controlDocument, type: types.document });
  for (let index = 0; index < unrelatedBlocks; index++) {
    const ref = { owner: controlDocument.owner, id: 'control-' + index };
    const mark = { id: index + 1, segment: index + 1, type: types.red, start: 0, end: 1 };
    graph.blocks.push({ ...ref, type: types.text, text: 'x', marks: [mark] });
    graph.edges.push({ from: controlDocument, role: 'content', to: ref });
  }
  const runtime = createRuntime(registry, graph);
  const owner = runtime.documentAuthority(refs.document);
  const editor = runtime.editor(refs.text);
  const create = (anchors, propertyOwner = { kind: 'document' }) =>
    owner.semantics.dispatch(
      {
        kind: 'createProperty',
        owner: propertyOwner,
        type: types.red,
        value: 'shared',
        segments: anchors.map((anchor) => ({ block: refs.text.id, anchor })),
      },
      owner.revision,
    ).property;
  const split = (at, seed, admit) =>
    runtime.assemble(
      refs.document,
      {
        create: [{ id: right.id, type: types.text, text: seed }],
        place: [{ child: right.id, parent: refs.document.id, role: 'content', index: 1 }],
        truncate: { block: refs.text.id, at, toNewBlock: right.id },
      },
      owner.revision,
      undefined,
      admit,
    );
  return { runtime, owner, editor, create, split };
}

test('a split preserves shared meaning, rebinds points by affinity and replays the same right segment', () => {
  const { runtime, owner, editor, create, split } = openSplitFixture();
  const id = create([
    range(1, 4),
    range(3, 5),
    point(2, 'before'),
    point(2, 'after'),
    point(5, 'after'),
  ]);
  const original = owner.semantics.property(id);
  const events = [];
  editor.subscribe((delta) => {
    const hasRight = runtime
      .targets(refs.document, 'content')
      .some((target) => target.id === right.id);
    events.push({
      revision: delta.revision,
      left: editor.read(),
      right: hasRight && runtime.editor(right).read(),
      rightDelta: hasRight && runtime.editor(right).publishing?.revision,
      segments: owner.semantics.property(id).segments,
    });
  });
  split(2, 'bcd');
  const after = owner.semantics.property(id);
  const appended = after.segments.at(-1);
  assert(!original.segments.some((segment) => segment.id === appended.id));
  const targets = [refs.text.id, right.id, refs.text.id, right.id, right.id];
  const anchors = [
    range(1, 2),
    range(1, 3),
    point(2, 'before'),
    point(0, 'after'),
    point(3, 'after'),
  ];
  const expected = original.segments.map((segment, i) => ({
    ...segment,
    block: targets[i],
    anchor: anchors[i],
  }));
  expected.push({ id: appended.id, order: appended.order, block: right.id, anchor: range(0, 2) });
  assert.deepEqual(after, { ...original, segments: expected });
  const rightEditor = runtime.editor(right);
  owner.replay('undo', owner.revision);
  assert.deepEqual(owner.semantics.property(id), original);
  assert.throws(() => rightEditor.read(), /retired/i);
  owner.replay('redo', owner.revision);
  assert.deepEqual(owner.semantics.property(id), after);
  assert.equal(runtime.editor(right), rightEditor);
  assert.deepEqual(events, [
    { revision: 2, left: 'a🌱', right: 'bcd', rightDelta: 2, segments: expected },
    { revision: 3, left: 'a🌱bcd', right: false, rightDelta: false, segments: original.segments },
    { revision: 4, left: 'a🌱', right: 'bcd', rightDelta: 4, segments: expected },
  ]);
  assert.equal(runtime.work().listenerFailures, 0);
  runtime.dispose();
});

test('EOF split moves only after-affinity points to gap zero of the empty new Block', () => {
  const { owner, create, split, runtime } = openSplitFixture();
  const id = create([point(5, 'before'), point(5, 'after')]);
  split(5, '');
  const segments = owner.semantics.property(id).segments;
  assert.deepEqual(
    segments.map(({ block, anchor }) => [block, anchor]),
    [
      [refs.text.id, point(5, 'before')],
      [right.id, point(0, 'after')],
    ],
  );
  owner.replay('undo', owner.revision);
  assert.deepEqual(
    owner.semantics.property(id).segments.map((segment) => segment.anchor),
    [point(5, 'before'), point(5, 'after')],
  );
  runtime.dispose();
});

test('seed mismatch, final grant withdrawal and Block-owner refusal discard the prepared split', () => {
  const { runtime, owner, create, split } = openSplitFixture();
  const id = create([range(1, 4)]);
  const original = owner.semantics.property(id);
  assert.throws(() => split(2, 'wrong'), /exact suffix/);
  assert.throws(
    () =>
      split(2, 'bcd', () => {
        throw Error('revoked grant');
      }),
    /revoked grant/,
  );
  assert.equal(owner.revision, 1);
  assert.deepEqual(owner.semantics.property(id), original);
  assert.throws(() => runtime.editor(right), /unknown block/);
  const local = create([range(1, 5)], { kind: 'block', block: refs.text.id });
  assert.throws(() => split(2, 'bcd'), /owning Block/);
  assert.equal(owner.revision, 2);
  assert.throws(() => runtime.editor(right), /unknown block/);
  owner.semantics.dispatch({ kind: 'removeProperty', property: local }, owner.revision);
  split(2, 'bcd');
  assert.equal(runtime.editor(right).read(), 'bcd');
  runtime.dispose();
});

test('crossing-range split and inverse visit the same records with 0 and 1,000 unrelated annotated Blocks', (context) => {
  const measurements = [];
  for (const unrelated of [0, 1000]) {
    const { runtime, owner, create, split } = openSplitFixture(unrelated);
    create([range(1, 4), point(2, 'after')]);
    const original = { ...runtime.work(), ...runtime.diagnostics() };
    split(2, 'bcd');
    owner.replay('undo', owner.revision);
    const current = { ...runtime.work(), ...runtime.diagnostics() };
    const measured = {};
    for (const field of [
      'blockReads',
      'textReads',
      'markReads',
      'segmentVisits',
      'changedSegments',
      'deliveries',
      'ownerDeliveries',
      'boundaryWrites',
      'anchorIndexSteps',
      'intervalIndexSteps',
    ]) {
      measured[field] = current[field] - original[field];
    }
    assert.equal(measured.textReads, 0);
    assert.equal(measured.markReads, 0);
    assert(measured.segmentVisits > 0);
    measurements.push(measured);
    runtime.dispose();
  }
  assert.deepEqual(measurements[0], measurements[1]);
  context.diagnostic(JSON.stringify(measurements[0]));
});
