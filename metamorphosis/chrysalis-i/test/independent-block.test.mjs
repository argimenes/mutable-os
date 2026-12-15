/** Exercise ownerless admission and a one-way transfer through the public SDK.
 *
 * Glossary
 * [Ontogenesis](../../ontology/glossary.md#concept-ontogenesis) — Initialise a live individual from its typed description.
 * [Owner-qualified identity](../../ontology/glossary.md#concept-owner-qualified-identity) — A Block ID with its logical owner, or with null before adoption.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Gap counted in Unicode scalars from the start of one Block.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import * as sdk from '@metamorphosis/chrysalis-i1';
import { installFoundation, types } from '@metamorphosis/chrysalis-i1/foundation';

/** Admit ordinary registered Text directly from a JSON record, with no owned graph or view. */
function openIndependentText(registry, id) {
  return sdk.createIndependentBlock(registry, JSON.parse(JSON.stringify({
    owner: null, id, type: types.text, text: 'abcd',
  })));
}

/** Author a native Block-owned Standoff range covering the middle two scalars. */
function addBold(semantics, revision, block) {
  return semantics.dispatch({
    kind: 'createProperty', type: types.bold, owner: { kind: 'block', block }, value: true,
    segments: [{ block, anchor: { kind: 'range', start: 1, end: 3 } }],
  }, revision);
}

test('ordinary independent Text uses the native writer before ownership or presentation', () => {
  const registry = sdk.createRegistry();
  installFoundation(registry);
  const requiredPeer = 'sample/required-peer@1';
  registry.install({ blocks: [{
    key: requiredPeer,
    capabilities: [],
    roles: [{ name: 'sees', kind: 'reference', end: 'subject', peer: 'sample.peer', min: 1, max: 1 }],
  }] });
  assert.throws(() => sdk.createIndependentBlock(registry, {
    owner: null, id: 'missing-peer', type: requiredPeer,
  }), /missing role: sees/);
  assert.throws(() => sdk.createIndependentBlock(registry, {
    owner: null, id: 'unknown-type', type: 'sample/unavailable@1',
  }), /unknown block type/);
  const block = openIndependentText(registry, 'essay');
  try {
    assert.deepEqual(block.reference, { owner: null, id: 'essay' });
    const { editor, semantics } = block;
    assert.throws(() => semantics.dispatch({
      kind: 'createProperty', type: types.bold, owner: { kind: 'document' }, value: true,
      segments: [{ block: 'essay', anchor: { kind: 'range', start: 0, end: 1 } }],
    }, editor.revision), /must belong to its Block/);
    const observed = [];
    editor.subscribe(delta => observed.push([delta.target, delta.revision]));
    const { property } = addBold(semantics, editor.revision, 'essay');
    editor.dispatch({ kind: 'replace', start: 2, end: 2, text: '🙂' }, editor.revision);
    editor.dispatch({ kind: 'replace', start: 0, end: 1, text: '' }, editor.revision);
    const authored = semantics.property(property);
    assert.equal(editor.read(), 'b🙂cd');
    assert.equal(authored.document, null);
    assert.deepEqual(authored.segments[0].anchor, { kind: 'range', start: 0, end: 3 });
    assert.deepEqual(observed.map(([, revision]) => revision), [1, 2, 3]);
    assert.ok(observed.every(([target]) => target === block.reference));
  } finally {
    block.dispose();
  }
});

test('adoption admits the same individual once, transfers Standoff and revokes the old writer', () => {
  const registry = sdk.createRegistry();
  installFoundation(registry);
  const root = { owner: 'destination', id: 'root' };
  const peer = { owner: root.owner, id: 'peer', type: types.text, text: 'wxyz' };
  const runtime = sdk.createRuntime(registry, {
    blocks: [{ ...root, type: types.document }, peer],
    edges: [{ from: root, to: peer, role: 'content' }],
  });
  const block = openIndependentText(registry, 'essay');
  const collision = openIndependentText(registry, peer.id);
  try {
    const sourceEditor = block.editor;
    const sourceSemantics = block.semantics;
    const { property: before } = addBold(sourceSemantics, sourceEditor.revision, 'essay');
    sourceEditor.dispatch({ kind: 'replace', start: 2, end: 2, text: 'X' }, sourceEditor.revision);
    const source = sourceSemantics.property(before);
    const destination = runtime.documentAuthority(root);
    const { property: existing } = addBold(destination.semantics, destination.revision, peer.id);
    assert.equal(existing, before); // Independent writer namespaces can issue the same number.
    const place = { parent: root.id, role: 'content', index: 1 };
    let closed = 0;
    sourceEditor.subscribe(() => {}, () => closed++);
    assert.throws(() => runtime.adoptIndependentBlock(root, collision, place, {
      sourceRevision: collision.editor.revision, targetRevision: destination.revision,
    }), /duplicate|already reserved/i);
    assert.equal(collision.editor.read(), 'abcd');
    assert.equal(destination.revision, 1);

    const expected = { sourceRevision: sourceEditor.revision, targetRevision: destination.revision };
    assert.throws(() => runtime.adoptIndependentBlock(root, block, place, expected, () => {
      throw Error('receiving grant refused');
    }), /receiving grant refused/);
    assert.deepEqual(block.reference, { owner: null, id: 'essay' });
    assert.equal(sourceEditor.read(), 'abXcd');
    assert.equal(closed, 0);
    assert.equal(destination.revision, 1);

    let published;
    const withdraw = runtime.subscribeStructure(root, () => {
      const ref = block.reference;
      assert.throws(() => sourceEditor.read(), /disposed|retired/i);
      const [property] = destination.semantics.query(ref.id, { kind: 'block' });
      published = [ref, property.header.id];
    });
    const receipt = runtime.adoptIndependentBlock(root, block, place, expected);
    withdraw();
    const ref = { owner: root.owner, id: 'essay' };
    assert.equal(receipt.block, block);
    assert.deepEqual(block.reference, ref);
    assert.deepEqual(receipt.reference, ref);
    const [mapping] = receipt.standoff;
    assert.equal(mapping.from, before);
    assert.notEqual(mapping.to, existing);
    assert.deepEqual(published, [ref, mapping.to]);
    assert.equal(closed, 1);
    assert.throws(() => sourceSemantics.property(before), /disposed|retired/i);

    const editor = runtime.editor(ref);
    assert.equal(editor.read(), 'abXcd');
    const transferred = destination.semantics.property(mapping.to);
    assert.deepEqual(transferred.owner, source.owner);
    assert.equal(transferred.document, root.owner);
    assert.equal(transferred.type, source.type);
    assert.equal(transferred.value, source.value);
    assert.deepEqual(transferred.segments[0].anchor, source.segments[0].anchor);
    assert.deepEqual(mapping.segments, [{ from: source.segments[0].id, to: transferred.segments[0].id }]);

    destination.replay('undo', destination.revision);
    assert.throws(() => runtime.editor(ref), /unknown block/i);
    assert.throws(() => sourceEditor.read(), /disposed|retired/i);
    assert.equal(destination.semantics.property(mapping.to), undefined);
    destination.replay('redo', destination.revision);
    assert.equal(runtime.editor(ref), editor);
    assert.equal(editor.read(), 'abXcd');
    assert.deepEqual(destination.semantics.property(mapping.to), transferred);
    assert.equal(destination.semantics.property(existing).segments[0].block, peer.id);
  } finally {
    collision.dispose();
    block.dispose();
    runtime.dispose();
  }
});
