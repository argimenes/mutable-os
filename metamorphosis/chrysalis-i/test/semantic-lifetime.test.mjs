/** Independent reader's package-level lifetime and failure witnesses for the
 * I5-A catalogue. Checks observations after publication outside callbacks.
 *
 * Glossary
 * [Owner revision](../../ontology/glossary.md#term-revision) — Monotone publication number for this Document writer.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — Unicode scalar boundary from the start of a named Block.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry, createRuntime } from '@metamorphosis/chrysalis-i1';
import { refs, types, installFoundation, trialGraph } from '@metamorphosis/chrysalis-i1/foundation';

/** Open an owner with two active Text Blocks, permitting structural retirement
 * of either sibling while the other continues to satisfy the Document's role. */
function openTwoBlocks() {
  const registry = createRegistry();
  installFoundation(registry);
  const graph = trialGraph('a🌱b');
  const second = { owner: refs.document.owner, id: 'sibling' };
  graph.blocks.push({ ...second, type: types.text, text: 'xyz' });
  graph.edges.push({ from: refs.document, role: 'content', to: second });
  const runtime = createRuntime(registry, graph);
  const owner = runtime.documentAuthority(refs.document);
  return { runtime, owner, second };
}

test('a caller-supplied accessor ending the owner lifetime also expires the in-flight semantic read', () => {
  for (const selector of ['kind', 'at', 'end']) {
    const { runtime, owner } = openTwoBlocks();
    const query = selector === 'end' ? { kind: 'intersect', start: 0 } : { kind: 'at', at: 0 };
    Object.defineProperty(query, selector, {
      enumerable: true,
      get() {
        runtime.dispose();
        return selector === 'kind' ? 'block' : 1;
      },
    });
    assert.throws(() => owner.semantics.query(refs.text.id, query), /disposed|closed/i, selector);
  }
});

test('retiring a Block with Document-owned semantics refuses atomically and an unrelated sibling remains editable', () => {
  const { runtime, owner, second } = openTwoBlocks();
  const id = owner.semantics.dispatch(
    {
      kind: 'createProperty',
      owner: { kind: 'document' },
      type: types.red,
      value: { ref: 'person' },
      segments: [refs.text, second].map((block) => ({
        block: block.id,
        anchor: { kind: 'range', start: 0, end: 2 },
      })),
    },
    owner.revision,
  ).property;
  const property = owner.semantics.property(id);
  owner.history.checkpoint()();
  const version = owner.revision;
  assert.throws(
    () => runtime.assemble(refs.document, { place: [], retire: [second.id] }, version),
    /Document-owned segments/,
  );
  assert.equal(owner.revision, version);
  assert.equal(owner.dirty, false);
  assert.deepEqual(owner.semantics.property(id), property);
  const receipt = runtime
    .editor(refs.text)
    .dispatch({ kind: 'replace', start: 2, end: 3, text: 'x' }, version);
  assert.equal(receipt.revision, version + 1);
  assert.deepEqual(owner.semantics.property(id), property);
  runtime.dispose();
});

test('an empty header update produces no authored revision or dirty transition', () => {
  const { runtime, owner } = openTwoBlocks();
  const id = owner.semantics.dispatch(
    {
      kind: 'createProperty',
      owner: { kind: 'block', block: refs.text.id },
      type: types.red,
      value: true,
      segments: [{ block: refs.text.id, anchor: { kind: 'point', affinity: 'before', at: 0 } }],
    },
    0,
  ).property;
  owner.history.checkpoint()();
  const version = owner.revision;
  let receipt;
  try {
    receipt = owner.semantics.dispatch({ kind: 'updateProperty', property: id }, version);
  } catch (error) {
    assert.match(error.message, /field|value|meta|empty|update/i);
  }
  if (receipt) assert.equal(receipt.changed, false);
  assert.equal(owner.revision, version);
  assert.equal(owner.dirty, false);
  runtime.dispose();
});

test('cold editor binding admits intentional points and refuses mismatched tags before publication', () => {
  const createFromLegacyMark = (coordinates, options) => {
    const registry = createRegistry();
    installFoundation(registry);
    const graph = trialGraph('a🌱b');
    graph.blocks.find((block) => block.id === refs.text.id).marks = [
      { id: 7, segment: 21, type: types.red, ...coordinates },
    ];
    return createRuntime(registry, graph, options);
  };
  for (const coordinates of [
    { start: 1, end: 2, pointAffinity: 'after' },
    { start: 1, end: 1, pointAffinity: 'inside' },
    { start: 1, end: 1 },
  ])
    assert.throws(() => createFromLegacyMark(coordinates), /invalid restored mark/i);
  const point = { start: 3, end: 3, pointAffinity: 'before' };
  assert.throws(
    () => createFromLegacyMark(point, { semanticAuthoring: false }),
    /invalid restored mark/i,
  );
  const runtime = createFromLegacyMark(point);
  const owner = runtime.documentAuthority(refs.document);
  const header = owner.semantics.property(7);
  assert.equal(owner.revision, 0);
  assert.deepEqual(header.owner, { kind: 'block', block: refs.text.id });
  assert.deepEqual(header.segments[0], {
    id: 21,
    order: 0,
    block: refs.text.id,
    anchor: { kind: 'point', at: 3, affinity: 'before' },
  });
  runtime.dispose();
});

test('by-type header lookup across 1,000 coincident segments performs zero semantic joins', () => {
  const { runtime, owner, second } = openTwoBlocks();
  const semantics = owner.semantics;
  const { property } = semantics.dispatch(
    {
      kind: 'createProperty',
      owner: { kind: 'document' },
      type: types.red,
      value: true,
      segments: Array.from({ length: 1000 }, (_, i) => ({
        block: i % 2 ? second.id : refs.text.id,
        anchor: { kind: 'range', start: 0, end: 1 },
      })),
    },
    owner.revision,
  );
  const before = runtime.diagnostics();
  const headers = semantics.headers(types.red);
  assert.deepEqual(
    headers.map((header) => header.id),
    [property],
  );
  assert.equal('segments' in headers[0], false);
  assert.equal(runtime.diagnostics().semanticHits, before.semanticHits);
  assert.equal(runtime.diagnostics().semanticInventories, before.semanticInventories);
  assert.deepEqual(semantics.inspectPropertyExtents(property, owner.revision), { kind: 'multiple', count: 1000 });
  assert.equal(runtime.diagnostics().semanticHits, before.semanticHits);
  const first = semantics.property(property).segments[0];
  const joins = runtime.diagnostics().semanticHits;
  assert.deepEqual(semantics.segment(first.id), { header: headers[0], segment: first });
  assert.equal(runtime.diagnostics().semanticHits - joins, 1);
  runtime.dispose();
});

test('type traversal can visit an inactive Block-owned header before an active header', () => {
  const { runtime, owner, second } = openTwoBlocks();
  try {
    for (const block of [second.id, refs.text.id]) {
      owner.semantics.dispatch({ kind: 'createProperty', owner: { kind: 'block', block },
        type: types.red, value: true, segments: [{ block, anchor: { kind: 'range', start: 0, end: 1 } }] },
        owner.revision);
    }
    runtime.assemble(refs.document, { place: [], retire: [second.id] }, owner.revision);
    const reader = owner.semantics.openHeaderTraversal(types.red, owner.revision);
    const sparse = reader.next(1);
    assert.deepEqual(sparse, { rows: [], visited: 1, done: false });
    const active = reader.next(1);
    assert.equal(active.rows.length, 1);
    assert.equal(active.done, true);
    reader.close();
  } finally { runtime.dispose(); }
});
