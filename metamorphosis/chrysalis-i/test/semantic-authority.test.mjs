/** Independent package consumer of the I5-A owner port. Numerical expectations use only
 * public scalar coordinates. Capture observations outside subscribers: the engine isolates
 * a failing subscriber, so an assertion thrown inside delivery could otherwise pass unnoticed.
 *
 * Glossary
 * [Standoff Property](../../ontology/glossary.md#term-property) — one semantic identity across several extents.
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — holding participants fixed while increasing unrelated data.
 * [Publication](../../ontology/glossary.md#term-publication) — synchronous observation of one coherent owner commit.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRegistry, createRuntime } from '@metamorphosis/chrysalis-i1';
import { installFoundation, types, refs, trialGraph } from '@metamorphosis/chrysalis-i1/foundation';

const range = (start, end) => ({ kind: 'range', start, end });
const point = (at, affinity) => ({ kind: 'point', at, affinity });
const place = (block, anchor) => ({ block, anchor });
const create = (owner, segments) => ({
  kind: 'createProperty',
  owner,
  type: types.red,
  value: { person: 'Ada' },
  segments,
});
/** Admit two fixed participating Text Blocks plus unrelated marked Blocks to grow the background workload. */
function fixture(extra = 0, options = {}) {
  const graph = trialGraph('a🌿bcdef');
  const registry = createRegistry();
  installFoundation(registry);
  for (let i = 0; i <= extra; i++) {
    const ref = { owner: refs.document.owner, id: i === 0 ? 'peer' : 'unrelated' + i };
    const marks =
      i === 0 ? [] : [{ id: 100 + i, segment: 100 + i, type: types.blue, start: 0, end: 2 }];
    graph.blocks.push({ ...ref, type: types.text, text: '1234567', marks });
    graph.edges.push({ from: refs.document, role: 'content', to: ref });
  }
  const runtime = createRuntime(registry, graph, options);
  const owner = runtime.documentAuthority(refs.document);
  return {
    owner,
    runtime,
    semantics: owner.semantics,
    a: runtime.editor(refs.text),
    b: runtime.editor({ owner: refs.document.owner, id: 'peer' }),
    apply: (command) => owner.semantics.dispatch(command, owner.revision),
  };
}

test('earliest and final observers can inspect both participants of the same transfer; detail expires on return', () => {
  const { owner, runtime, apply, semantics, a, b } = fixture();
  const { property } = apply(
    create({ kind: 'document' }, [
      place('text', range(0, 3)),
      place('text', range(4, 6)),
      place('peer', point(7, 'before')),
    ]),
  );
  const initial = semantics.property(property);
  const [first, second] = initial.segments;
  const key = a.marks().find((mark) => mark.segment === second.id).id;
  const observations = [];
  let retained;
  function observe(stage) {
    retained = b.publishing;
    observations.push([
      stage,
      a.publishing?.revision,
      b.publishing?.revision,
      runtime.editorRevision(a.target),
      runtime.editorRevision(b.target),
      a.detail(a.publishing, key).before?.segment,
      b.detail(b.publishing, key).after?.segment,
      semantics.property(property).segments.map((segment) => segment.block),
    ]);
  }
  const releases = [
    a.subscribe(() => observe('source')),
    b.subscribe(() => observe('destination')),
    owner.subscribeOwner('revision', () => observe('owner')),
  ];
  const { revision } = apply({
    kind: 'setAnchor',
    property,
    segment: second.id,
    ...place('peer', range(1, 5)),
  });
  const targets = ['text', 'peer', 'peer'];
  assert.deepEqual(
    observations,
    ['source', 'destination', 'owner'].map((stage) => [
      stage,
      revision,
      revision,
      revision,
      revision,
      second.id,
      second.id,
      targets,
    ]),
  );
  assert.equal(a.publishing, undefined);
  assert.equal(b.publishing, undefined);
  assert.throws(() => b.detail(retained, key), /outside target/);
  for (const release of releases) release();

  const moved = semantics.property(property);
  const damage = [];
  a.subscribe((delta) =>
    damage.push([
      'text',
      delta.headers,
      delta.splice,
      semantics.query('peer', { kind: 'at', at: 2 })[0].header.value,
    ]),
  );
  b.subscribe((delta) =>
    damage.push([
      'peer',
      delta.headers,
      delta.splice,
      semantics.query('text', { kind: 'at', at: 0 })[0].header.value,
    ]),
  );
  apply({ kind: 'updateProperty', property, value: 'changed' });
  assert.deepEqual(damage, [
    ['text', [property], undefined, 'changed'],
    ['peer', [property], undefined, 'changed'],
  ]);
  owner.replay('undo', owner.revision);
  assert.deepEqual(semantics.property(property), moved);
  owner.replay('undo', owner.revision);
  assert.deepEqual(semantics.property(property), initial);
  owner.replay('redo', owner.revision);
  assert.deepEqual(semantics.property(property), moved);
  assert.equal(first.id, semantics.query('text', { kind: 'at', at: 0 })[0].segment.id);
  runtime.dispose();
});

test('both ownership scopes use the same mutation vocabulary and mixed text/segment replay', () => {
  for (const scope of [{ kind: 'document' }, { kind: 'block', block: 'text' }]) {
    const { owner, runtime, apply, semantics, a } = fixture();
    const { property } = apply(create(scope, [place('text', range(1, 3))]));
    apply({ kind: 'addSegment', property, ...place('text', point(1, 'after')) });
    const initial = semantics.property(property);
    const [r, p] = initial.segments;
    a.dispatch({ kind: 'replace', start: 1, end: 3, text: 'XYZ' }, owner.revision);
    assert.deepEqual(
      semantics.property(property).segments.map((s) => s.anchor),
      [range(1, 4), point(4, 'after')],
    );
    a.dispatch({ kind: 'replace', start: 1, end: 4, text: '' }, owner.revision);
    assert.deepEqual(semantics.property(property).segments, [{ ...p, anchor: point(1, 'after') }]);
    owner.replay('undo', owner.revision);
    owner.replay('undo', owner.revision);
    assert.deepEqual(semantics.property(property), initial);
    apply({ kind: 'removeSegment', property, segment: r.id });
    apply({ kind: 'removeSegment', property, segment: p.id });
    assert.equal(semantics.property(property), undefined);
    owner.replay('undo', owner.revision);
    owner.replay('undo', owner.revision);
    assert.deepEqual(semantics.property(property), initial);
    if (scope.kind === 'block') {
      const before = owner.revision;
      assert.throws(
        () => apply({ kind: 'setAnchor', property, segment: r.id, ...place('peer', range(0, 1)) }),
        /owning Block/,
      );
      assert.equal(owner.revision, before);
    }
    apply({ kind: 'removeProperty', property });
    assert.equal(a.read(), 'a🌿bcdef');
    owner.replay('undo', owner.revision);
    assert.deepEqual(semantics.properties(types.red), [initial]);
    runtime.dispose();
  }
});

test('typing and header publication have identical measured work beside 1 and 2048 unrelated Blocks and annotations', () => {
  function measure(extra) {
    const { runtime, owner, apply, a, b } = fixture(extra);
    const { property } = apply(
      create({ kind: 'document' }, [place('text', range(2, 6)), place('peer', range(0, 3))]),
    );
    let calls = 0;
    a.subscribe(() => calls++);
    b.subscribe(() => calls++);
    runtime
      .editor({ owner: refs.document.owner, id: 'unrelated1' })
      .subscribe(() => (calls += 100));
    const before = { ...runtime.work(), ...runtime.diagnostics() };
    a.dispatch({ kind: 'replace', start: 0, end: 0, text: 'Z' }, owner.revision);
    apply({ kind: 'updateProperty', property, value: 'updated' });
    const after = { ...runtime.work(), ...runtime.diagnostics() };
    const work = Object.fromEntries(Object.keys(before).map((k) => [k, after[k] - before[k]]));
    assert.equal(calls, 3);
    for (const k of [
      'blockReads',
      'textReads',
      'markReads',
      'segmentVisits',
      'changedSegments',
      'semanticInventories',
      'semanticHits',
      'boundaryWrites',
    ])
      assert.equal(work[k], 0, k);
    assert.equal(work.deliveries, 3);
    assert.equal(work.transactions, 2);
    runtime.dispose();
    return work;
  }
  assert.deepEqual(measure(1), measure(2048));
});

test('disabling semantic construction retains ordinary range authoring and rejects enriched writes', () => {
  const { runtime, owner, apply, a } = fixture(0, { semanticAuthoring: false });
  assert.throws(
    () => apply(create({ kind: 'document' }, [place('text', range(0, 2))])),
    /disabled/,
  );
  a.dispatch({ kind: 'annotate', start: 0, end: 1, type: types.blue }, owner.revision);
  assert.equal(a.marks().length, 1);
  runtime.dispose();
  assert.throws(() => owner.semantics.property(1), /disposed/);
});

test('identical anchor or JSON updates still check participants and preserve the saved revision', () => {
  const { owner, semantics, runtime, apply } = fixture();
  const { property } = apply({
    ...create({ kind: 'document' }, [
      place('text', range(0, 2)),
      place('peer', point(0, 'before')),
    ]),
    value: { a: 1, b: [2] },
  });
  const segment = semantics.property(property).segments[0].id;
  owner.history.checkpoint()();
  const checked = [];
  for (const command of [
    { kind: 'updateProperty', property, value: { b: [2], a: 1 } },
    { kind: 'setAnchor', property, segment, ...place('text', range(0, 2)) },
  ]) {
    const result = semantics.dispatch(command, 1, (blocks) => checked.push([...blocks]));
    assert.equal(result.changed, false);
    assert.equal(result.revision, 1);
  }
  assert.deepEqual(checked, [['text', 'peer'], ['text']]);
  assert.equal(owner.dirty, false);
  runtime.dispose();
});

test('protected final segment refuses a text deletion atomically and still permits explicit Property removal', () => {
  const registry = createRegistry();
  installFoundation(registry);
  const type = 'edition/required@1';
  registry.install({
    annotations: [
      {
        key: type,
        label: 'Required',
        includeStart: false,
        includeEnd: false,
        finalSegment: 'refuseRemoval',
      },
    ],
  });
  const runtime = createRuntime(registry, trialGraph('abc'));
  const owner = runtime.documentAuthority(refs.document);
  const editor = runtime.editor(refs.text);
  const { property } = owner.semantics.dispatch(
    { ...create({ kind: 'block', block: 'text' }, [place('text', range(0, 3))]), type },
    0,
  );
  owner.history.checkpoint()();
  assert.throws(
    () => editor.dispatch({ kind: 'replace', start: 0, end: 3, text: '' }, 1),
    /Final segment/,
  );
  assert.throws(
    () => owner.semantics.dispatch({ kind: 'removeSegment', property, segment: property }, 1),
    /Final segment/,
  );
  assert.equal(editor.read(), 'abc');
  assert.equal(owner.revision, 1);
  assert.equal(owner.dirty, false);
  owner.semantics.dispatch({ kind: 'removeProperty', property }, 1);
  assert.equal(owner.semantics.property(property), undefined);
  owner.replay('undo', 2);
  assert.equal(owner.dirty, false);
  assert.deepEqual(owner.semantics.property(property).segments[0].anchor, range(0, 3));
  runtime.dispose();
});

test('semantic payload is charged across replay, branch abandonment and finite history eviction', () => {
  const { runtime, owner, apply } = fixture(0, { historyLimit: 2 });
  const property = apply({
    ...create({ kind: 'document' }, [place('text', range(0, 1))]),
    value: 'initial',
  }).property;
  const first = runtime.diagnostics().semanticHistoryUnits;
  assert.equal(first, JSON.stringify(['initial', {}]).length);
  const recordsBeforeUpdate = runtime.diagnostics().historyPropertyChanges;
  apply({ kind: 'updateProperty', property, value: 'second version' });
  assert.equal(runtime.diagnostics().historyPropertyChanges, recordsBeforeUpdate + 1);
  const updated = runtime.diagnostics().semanticHistoryUnits;
  owner.replay('undo', owner.revision);
  assert.equal(runtime.diagnostics().semanticHistoryUnits, updated);
  apply({ kind: 'addSegment', property, ...place('peer', range(0, 1)) });
  assert.equal(runtime.diagnostics().semanticHistoryUnits, first);
  apply({ kind: 'addSegment', property, ...place('peer', range(2, 3)) });
  assert.equal(runtime.diagnostics().semanticHistoryUnits, 0);
  runtime.dispose();
});
