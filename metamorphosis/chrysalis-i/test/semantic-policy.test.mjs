/** Exercise a third-party semantic schema through registration, both authoring
 * entry points, cold admission and replay. Only the package SDK is imported.
 *
 * Glossary
 * [Standoff Property](../../ontology/glossary.md#term-property) — Authored semantic identity carrying one admitted JSON value.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — Source Block boundary counted in Unicode scalars.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry, createRuntime } from '@metamorphosis/chrysalis-i1';
import { installFoundation, refs, trialGraph } from '@metamorphosis/chrysalis-i1/foundation';

const declaration = {
  key: 'external/mention@1',
  label: 'Mention',
  includeStart: false,
  includeEnd: false,
};
const range = { kind: 'range', start: 0, end: 2 };
const point = { kind: 'point', affinity: 'after', at: 1 };
const place = (anchor) => ({ block: refs.text.id, anchor });

test('type admission freezes the anchor vocabulary and refuses incompatible policy batches atomically', () => {
  for (const settings of [
    { anchorKinds: null },
    { anchorKinds: [] },
    { anchorKinds: ['point', 'point'] },
    { anchorKinds: ['span'] },
    { anchorKinds: ['point'], deleted: 'pointBefore' },
    { anchorKinds: ['range'], deleted: 'pointAfter' },
    { validateValue: 'yes' },
  ]) {
    const registry = createRegistry();
    assert.throws(() =>
      registry.install({
        annotations: [declaration, { ...declaration, key: 'external/invalid@1', ...settings }],
      }),
    );
    assert.throws(() => registry.annotation(declaration.key), /unknown/i);
  }
  const registry = createRegistry();
  const anchorKinds = ['point'];
  registry.install({ annotations: [{ ...declaration, anchorKinds }] });
  anchorKinds[0] = 'range';
  const admitted = registry.annotation(declaration.key).anchorKinds;
  assert.deepEqual(admitted, ['point']);
  assert(Object.isFrozen(admitted));
});

test('semantic creation, addition, rebinding and legacy authoring all enforce registered anchor kinds', () => {
  for (const [allowed, refused] of [
    [range, point],
    [point, range],
  ]) {
    const registry = createRegistry();
    installFoundation(registry);
    registry.install({ annotations: [{ ...declaration, anchorKinds: [allowed.kind] }] });
    const runtime = createRuntime(registry, trialGraph('abcd'));
    const owner = runtime.documentAuthority(refs.document);
    const create = (anchor) =>
      owner.semantics.dispatch(
        {
          kind: 'createProperty',
          owner: { kind: 'document' },
          type: declaration.key,
          segments: [place(anchor)],
          value: true,
        },
        owner.revision,
      );
    assert.throws(() => create(refused), /anchor kind/i);
    const { property } = create(allowed);
    const original = owner.semantics.property(property);
    const segment = original.segments[0].id;
    for (const command of [
      { kind: 'setAnchor', property, segment, ...place(refused) },
      { kind: 'addSegment', property, ...place(refused) },
    ]) {
      assert.throws(() => owner.semantics.dispatch(command, owner.revision), /anchor kind/i);
      assert.deepEqual(owner.semantics.property(property), original);
    }
    if (allowed.kind === 'point') {
      assert.throws(
        () =>
          runtime
            .editor(refs.text)
            .dispatch(
              { kind: 'annotate', type: declaration.key, start: 0, end: 1 },
              owner.revision,
            ),
        /anchor kind/i,
      );
    }
    assert.equal(owner.revision, 1);
    runtime.dispose();
  }
});

test('registered value schema sees detached immutable values only on value admission', () => {
  const registry = createRegistry();
  installFoundation(registry);
  const received = [];
  registry.install({
    annotations: [
      {
        ...declaration,
        validateValue(value) {
          received.push(value);
          return (
            Object.isFrozen(value) && Object.isFrozen(value?.names) && value?.names?.length > 0
          );
        },
      },
    ],
  });
  const runtime = createRuntime(registry, trialGraph('four'));
  const owner = runtime.documentAuthority(refs.document);
  const editor = runtime.editor(refs.text);
  const apply = (command) => owner.semantics.dispatch(command, owner.revision);
  const supplied = { names: ['A'] };
  const { property } = apply({
    kind: 'createProperty',
    owner: { kind: 'document' },
    value: supplied,
    type: declaration.key,
    segments: [place(range), place(point)],
  });
  supplied.names[0] = 'mutated';
  assert.deepEqual(received, [{ names: ['A'] }]);
  apply({ kind: 'updateProperty', property, value: { names: ['B'] } });
  owner.history.checkpoint()();
  assert.throws(
    () => apply({ kind: 'updateProperty', property, value: { names: [] } }),
    /value rejected/i,
  );
  assert.throws(
    () =>
      editor.dispatch(
        { kind: 'annotateMany', type: declaration.key, ranges: [{ start: 1, end: 2 }] },
        owner.revision,
      ),
    /value rejected/i,
  );
  assert.equal(owner.dirty, false);
  assert.equal(owner.revision, 2);
  assert.deepEqual(received, [{ names: ['A'] }, { names: ['B'] }, { names: [] }, true]);
  apply({ kind: 'updateProperty', property, meta: { label: 'updated' } });
  editor.dispatch({ kind: 'replace', start: 0, end: 1, text: 'x' }, owner.revision);
  for (let i = 0; i < 3; i++) owner.replay('undo', owner.revision);
  assert.deepEqual(owner.semantics.property(property).value, { names: ['A'] });
  for (let i = 0; i < 3; i++) owner.replay('redo', owner.revision);
  assert.deepEqual(owner.semantics.property(property).value, { names: ['B'] });
  assert.equal(received.length, 4);
  runtime.dispose();
});

test('cold admission checks wire-decoded header values and anchors as well as legacy Mark seeds', () => {
  const registry = createRegistry();
  installFoundation(registry);
  registry.install({
    annotations: [
      { ...declaration, anchorKinds: ['point'], validateValue: (value) => value === 'admit' },
    ],
  });
  const record = {
    id: 1,
    document: refs.document.owner,
    owner: { kind: 'document' },
    type: declaration.key,
    value: 'admit',
    meta: {},
    order: 0,
    segments: [{ id: 1, order: 0, ...place(point) }],
  };
  function reopen(overrides) {
    const graph = trialGraph('a🌱b');
    graph.standoff = [{ ...record, ...overrides }];
    return createRuntime(registry, graph);
  }
  const valid = reopen({});
  assert.equal(valid.documentAuthority(refs.document).semantics.property(1).value, 'admit');
  valid.dispose();
  assert.throws(() => reopen({ value: true }), /value rejected/i);
  assert.throws(() => reopen({ segments: [{ id: 1, order: 0, ...place(range) }] }), /anchor kind/i);
  const graph = trialGraph('abc');
  const block = graph.blocks.find((block) => block.id === refs.text.id);
  block.marks = [{ id: 1, segment: 1, type: declaration.key, start: 0, end: 1 }];
  assert.throws(() => createRuntime(registry, graph), /anchor kind/i);
  block.marks = [
    { id: 1, segment: 1, type: declaration.key, start: 1, end: 1, pointAffinity: 'after' },
  ];
  assert.throws(() => createRuntime(registry, graph), /value rejected/i);
});
