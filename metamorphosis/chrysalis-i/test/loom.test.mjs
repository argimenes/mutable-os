/** Invoke the local Loom through the public application SDK with one installed Text provider.
 *
 * Glossary
 * [Loom](../../ontology/glossary.md#term-loom) — Local Gateway for explicit creation and reconstitution.
 * [Standoff](../../ontology/glossary.md#term-standoff) — Authored properties whose extents are anchored in their target text.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — An offset between Unicode scalars from the start of one Text Block.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRegistry } from '@metamorphosis/chrysalis-i1';
import { installFoundation, types } from '@metamorphosis/chrysalis-i1/foundation';
import * as application from '@metamorphosis/chrysalis-i1/application';

const quotation = 'sample/quotation@1';

/** Give the same installed typology a visible fresh-creation witness in both fixtures. */
function installQuotation(prepareIndependentCreation) {
  const registry = createRegistry();
  installFoundation(registry);
  const text = registry.block(types.text);
  registry.install({ blocks: [{
    key: quotation, capabilities: text.capabilities, roles: text.roles,
    validateData: settings => settings.style?.voice === 'plain',
    prepareIndependentCreation,
  }] });
  return registry;
}

test('Loom creates fresh independently editable Blocks and lends native adoption the same live individual', (t) => {
  const requested = '{"type":"sample/quotation@1","settings":{"style":{"voice":"plain"}}}';
  let prepared = 0;
  const registry = installQuotation(seed => {
    prepared++;
    assert.ok(Object.isFrozen(seed.settings.style));
    return { ...seed, text: seed.text ?? 'Draft' };
  });
  const loom = application.createLoom(registry);
  const descriptor = registry.describeBlockTypes().find(({ key }) => key === quotation);
  assert.ok(descriptor && !Object.hasOwn(descriptor, 'prepareIndependentCreation'));

  const first = loom.createIndependentBlock(requested);
  t.after(() => first.dispose());
  const second = loom.createIndependentBlock(requested);
  t.after(() => second.dispose());
  assert.equal(prepared, 2);
  assert.equal(first.type, quotation);
  assert.equal(first.reference.owner, null);
  assert.match(first.reference.id, /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
  assert.notEqual(first.reference.id, second.reference.id);
  assert.equal(first.editor.read(), 'Draft');
  assert.throws(() => loom.createIndependentBlock('{"type":"sample/unknown@1"}'), /unknown block type/);
  assert.throws(() => loom.createIndependentBlock('{"type":"core/text@1","id":"saved"}'), /Unexpected creation field: id/);
  assert.throws(() => loom.createIndependentBlock('{"type":"sample/quotation@1","settings":{}}'), /settings|data/i);
  const ordinary = loom.createIndependentBlock('{"type":"core/text@1","text":"Plain"}');
  t.after(() => ordinary.dispose());
  assert.equal(ordinary.editor.read(), 'Plain');

  const { id } = first.reference;
  const sourceEditor = first.editor;
  sourceEditor.dispatch({ kind: 'replace', start: 0, end: 1, text: 'C' }, sourceEditor.revision);
  const { property } = first.semantics.dispatch({
    kind: 'createProperty', type: types.bold, value: true, owner: { kind: 'block', block: id },
    segments: [{ block: id, anchor: { kind: 'range', start: 0, end: 1 } }],
  }, sourceEditor.revision);

  const { runtime, root } = loom.createDocument('{"text":"Existing"}');
  t.after(() => runtime.dispose());
  const receiver = runtime.documentAuthority(root);
  const [existing] = runtime.targets(root, 'content');
  assert.equal(existing.owner, root.owner);
  assert.equal(runtime.editor(existing).read(), 'Existing');
  assert.ok(receiver.dirty);
  const receipt = runtime.adoptIndependentBlock(root, first, { parent: root.id, role: 'content', index: 1 }, {
    sourceRevision: sourceEditor.revision, targetRevision: receiver.revision,
  });
  assert.equal(receipt.block, first);
  assert.deepEqual(receipt.reference, { owner: root.owner, id });
  assert.equal(runtime.editor(receipt.reference).read(), 'Craft');
  assert.equal(receipt.standoff[0].from, property);
  assert.deepEqual(receiver.semantics.property(receipt.standoff[0].to).segments[0].anchor,
    { kind: 'range', start: 0, end: 1 });
  assert.throws(() => sourceEditor.read(), /disposed|retired/i);
});

test('Loom restores the authored Document and never invokes a creation handler', (t) => {
  const registry = installQuotation(() => assert.fail('restoration called the starter'));
  const loom = application.createLoom(registry);
  const owner = 'authored-owner';
  const root = 'authored-root';
  const first = { owner, id: 'first' };
  const second = { owner, id: 'second' };
  const anchor = { kind: 'range', start: 1, end: 3 };
  const file = {
    format: 'mutable.chrysalis', schema: 2, kind: 'document', owner, root, rev: 7,
    blocks: [
      application.makeBlock(root, types.document),
      application.makeBlock(first.id, quotation, { text: 'Saved', style: { voice: 'plain' } }),
      application.makeBlock(second.id, types.text, { text: 'Other' }),
    ],
    relations: [
      application.relation('written-second', 'owned', 'content', root, owner, second.id, 8),
      application.relation('written-first', 'owned', 'content', root, owner, first.id, 3),
    ],
    standoff: [{
      id: 'written-mark', type: types.bold, value: true, meta: { page: 4 }, order: 2,
      owner: { kind: 'block', block: first.id },
      segments: [{ id: 'written-segment', block: first.id, order: 6, anchor }],
    }],
  };
  const restored = loom.restoreDocument(JSON.stringify(file));
  const { runtime } = restored;
  t.after(() => runtime.dispose());
  assert.deepEqual(restored.root, { owner, id: root });
  assert.equal(runtime.type(first), quotation);
  assert.equal(runtime.editor(first).read(), 'Saved');
  assert.deepEqual(runtime.targets(restored.root, 'content'), [first, second]);
  assert.deepEqual(restored.relation('written-first'), file.relations[1]);
  const authority = runtime.documentAuthority(restored.root);
  assert.equal(authority.revision, 7);
  assert.equal(authority.dirty, false);
  const handle = restored.standoffHandle('written-mark');
  const mark = authority.semantics.property(handle);
  assert.equal(restored.standoffId(handle), 'written-mark');
  assert.deepEqual(mark.owner, { kind: 'block', block: first.id });
  assert.deepEqual(mark.meta, { page: 4 });
  assert.deepEqual(mark.segments.map(({ order, block, anchor }) => ({ order, block, anchor })),
    [{ order: 6, block: first.id, anchor }]);
  assert.throws(() => loom.restoreDocument('{"type":"sample/quotation@1"}'), /Unsupported Mutable JSON/);
  runtime.dispose();
  assert.throws(() => restored.standoffHandle('written-mark'), /disposed|retired/i);
});
