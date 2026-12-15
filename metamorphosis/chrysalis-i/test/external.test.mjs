/** Act as a third-party presentation using only package exports. A mounted editor lease is
 * revoked at unmount, while the independent semantic editor remains usable. The
 * module-export assertion detects accidental exposure of private implementation types. */

/**
 * Glossary
 * [Lease](../../ontology/glossary.md#term-lease) — The editor handle granted to a mounted third-party presentation.
 * [Headless editor](../../ontology/glossary.md#term-headless-editor) — A separate runtime handle independent of that occurrence’s lifetime.
 * [Typology](../../ontology/glossary.md#term-typology) — Versioned Block classification available for inspection before a graph exists.
 * [Package export](../../ontology/glossary.md#term-package-export) — An explicitly exposed consumer entry point.
 * [Unmount](../../ontology/glossary.md#term-unmount) — Dispose one occurrence and revoke the handles and subscriptions it owns.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry, createRuntime } from '@metamorphosis/chrysalis-i1';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installFoundation, trialGraph, types, refs } from '@metamorphosis/chrysalis-i1/foundation';

test('a third-party presentation registers through the exported host SDK and loses its lease at unmount', async () => {
  const registry = createRegistry();
  installFoundation(registry);
  registry.install({ blocks: [{ ...registry.block(types.text), key: 'sample/line@1' }] });
  const graph = trialGraph('abc');
  graph.blocks.at(-1).type = 'sample/line@1';
  const runtime = createRuntime(registry, graph);
  const views = createViews();
  let mountedEditor;
  // One increment means this exact mounted editor subscription ran. The headless editor
  // obtained after unmount must undo without advancing this count.
  let observedDeliveryCount = 0;
  /** Capture the editor supplied to this occurrence. Check both delivery before unmount and
   * the failure of that exact handle afterward; asking the runtime for a new handle would
   * hide a lease leak. */
  views.register('sample/line@1', (mountedOccurrence) => {
    mountedEditor = mountedOccurrence.editor();
    mountedEditor.subscribe((delta) => {
      observedDeliveryCount++;
      assert.equal(mountedEditor.detail(delta, 999).before, undefined);
      assert.deepEqual(mountedEditor.boundaries(1), []);
      assert.equal(mountedEditor.mark(999, delta.revision), undefined);
    });
    mountedEditor.dispatch(
      { kind: 'replace', start: 1, end: 2, text: 'Z' },
      mountedEditor.revision,
    );
  });
  const unmountPresentation = views.mount(runtime, refs.text, { replaceChildren() {} });
  assert.equal(mountedEditor.read(), 'aZc');
  assert.equal(observedDeliveryCount, 1);
  assert.throws(() =>
    mountedEditor.dispatch({ kind: 'replace', start: 0, end: 4, text: '' }, mountedEditor.revision),
  );
  unmountPresentation();
  const headlessEditor = runtime.editor(refs.text);
  assert.throws(
    () => mountedEditor.dispatch({ kind: 'undo' }, headlessEditor.revision),
    /unmounted/,
  );
  headlessEditor.dispatch({ kind: 'undo' }, headlessEditor.revision);
  assert.equal(headlessEditor.read(), 'abc');
  assert.equal(observedDeliveryCount, 1);
  assert.equal(runtime.work().listenerFailures, 0);
  assert.throws(() => mountedEditor.boundaries(0), /unmounted/);
  assert.throws(() => mountedEditor.mark(1), /unmounted/);
  assert.throws(() => mountedEditor.detail({}, 1), /unmounted/);
  await assert.rejects(import('@metamorphosis/chrysalis-i1/core/document.ts'), {
    code: 'ERR_PACKAGE_PATH_NOT_EXPORTED',
  });
  runtime.dispose();
});

test('the semantic entry point exposes factories, character addressing, Cell projection and pure Block Property operations', async () => {
  const sdk = await import('@metamorphosis/chrysalis-i1');
  assert.deepEqual(Object.keys(sdk).sort(), [
    'admitBlockProperties',
    'createCellProjection',
    'createIndependentBlock',
    'createRegistry',
    'createRuntime',
    'equalSemanticValues',
    'materialiseCells',
    'prepareBlockPropertyChange',
    'readCharacterStandoff',
    'resolveBlockProperties',
    'selectInheritableBlockProperties',
  ]);
});

test('a bounded-read consumer can construct independent lazy projections through public contracts', async () => {
  const { createCellProjection, materialiseCells } = await import('@metamorphosis/chrysalis-i1');
  assert.equal(materialiseCells, createCellProjection);
  const registry = createRegistry();
  installFoundation(registry);
  const runtime = createRuntime(registry, trialGraph('🙂' + 'x'.repeat(32_768)));
  const editor = runtime.editor(refs.text);
  const readWidths = [];
  const source = {
    get length() { return editor.length; },
    get publishing() { return editor.publishing; },
    get revision() { return editor.revision; },
    subscribe: editor.subscribe,
    readRange(start, end) {
      readWidths.push(end - start);
      return editor.readRange(start, end);
    },
  };
  const left = createCellProjection(source);
  const right = createCellProjection(source);
  assert.equal(left.length, 32_769);
  assert.equal(left.at(left.length), undefined);
  assert.equal(left.at(0.5), undefined);
  assert.deepEqual(readWidths, []);
  const smile = left.at(0);
  assert.equal(smile.scalar, '🙂');
  assert.equal(left.at(0), smile);
  assert.notEqual(right.at(0), smile);
  assert.equal(readWidths.length, 2);
  assert.ok(readWidths.every((count) => count > 0 && count < editor.length));
  const replace = (start, end, text) => editor.dispatch({ kind: 'replace', start, end, text }, editor.revision);
  replace(0, 0, 'a');
  assert.equal(left.at(1), smile);
  replace(1, 2, '');
  editor.dispatch({ kind: 'undo' }, editor.revision);
  assert.equal(left.at(1).scalar, '🙂');
  assert.notEqual(left.at(1), smile);
  left.dispose();
  left.dispose();
  assert.equal(left.at(0), undefined);
  runtime.dispose();
  assert.equal(right.length, 0);
  assert.equal(right.at(1), undefined);
});

test('atomic registration reserves the exact detached provider keys after all callbacks return', () => {
  const registry = createRegistry();
  const annotation = { key: 'sample/existing@1', label: 'Original', includeStart: false, includeEnd: false };
  registry.install({ annotations: [annotation] });
  let reads = 0;
  registry.install({ annotations: [{
    ...annotation, label: 'Independent',
    get key() { return ++reads === 1 ? 'sample/other@1' : annotation.key; },
  }] });
  assert.equal(reads, 1);
  assert.equal(registry.annotation(annotation.key).label, 'Original');
  assert.equal(registry.annotation('sample/other@1').label, 'Independent');
  const nested = { ...annotation, key: 'sample/nested@1' };
  const outer = { ...annotation, key: 'sample/outer@1' };
  assert.throws(() => registry.install({ annotations: [outer, {
    ...nested,
    get label() {
      registry.install({ annotations: [nested] });
      return 'Conflicting outer definition';
    },
  }] }), /duplicate type/);
  assert.equal(registry.annotation(nested.key).label, 'Original');
  assert.throws(() => registry.annotation(outer.key), /unknown annotation/);
});

/** Exercise discovery as a local tool holding only the public reader. A successful
 * read must depend on installed metadata alone, even with executable policies present. */
test('independent extension typologies are discoverable before Block admission', () => {
  const registry = createRegistry();
  installFoundation(registry);
  const { describeBlockTypes } = registry;
  const before = describeBlockTypes();
  assert.ok(before.some(description => description.key === types.text));

  const providerKey = 'sample/independent@3';
  registry.install({ blocks: [{
    key: providerKey,
    capabilities: ['sample.parent', 'sample.target'],
    roles: [
      { name: 'parts', end: 'subject', kind: 'owned', peer: 'sample.part', min: 0, max: Infinity },
      { name: 'links', end: 'object', kind: 'reference', peer: 'sample.source', min: 1, max: 3 },
    ],
    movableRoles: ['parts'],
    validateData: () => assert.fail('Discovery invoked a settings validator'),
    navigation: {
      enter: () => assert.fail('Discovery entered a navigation domain'),
      step: () => assert.fail('Discovery stepped through a navigation domain'),
    },
  }] });

  const after = describeBlockTypes();
  const description = after.find(entry => entry.key === providerKey);
  assert.deepEqual(description, {
    key: providerKey,
    capabilities: ['sample.parent', 'sample.target'],
    roles: [
      { name: 'parts', end: 'subject', kind: 'owned', peer: 'sample.part', min: 0, max: null },
      { name: 'links', end: 'object', kind: 'reference', peer: 'sample.source', min: 1, max: 3 },
    ],
  });
  assert.deepEqual(JSON.parse(JSON.stringify(after)), after);
  assert.deepEqual(after.map(entry => entry.key), [...before.map(entry => entry.key), providerKey].sort());
  assert.equal(describeBlockTypes.install, undefined);
  const installed = registry.block(providerKey);
  assert.notEqual(description.capabilities, installed.capabilities);
  assert.notEqual(description.roles[0], installed.roles[0]);
  assert.equal(installed.roles[0].max, Infinity);
  assert.throws(() => { description.roles[0].max = 0; }, TypeError);
  assert.throws(() => description.capabilities.push('sample.extra'), TypeError);
  assert.throws(() => after.pop(), TypeError);

  const refusedKey = 'sample/refused@1';
  assert.throws(() => registry.install({ blocks: [
    { key: refusedKey, capabilities: [], roles: [] }, installed,
  ] }), /duplicate type/);
  assert.deepEqual(describeBlockTypes(), after);
  assert.throws(() => registry.block(refusedKey), /unknown block type/);
});

test('a projection releases even a source that ends inside subscription registration', async () => {
  const { createCellProjection } = await import('@metamorphosis/chrysalis-i1');
  let withdrawals = 0;
  const cells = createCellProjection({
    length: 1,
    revision: 0,
    get publishing() { assert.fail('released source was read'); },
    readRange() { assert.fail('released text was read'); },
    subscribe(receive, closed) { closed(); return () => { withdrawals++; }; },
  });
  assert.equal(withdrawals, 1);
  assert.equal(cells.length, 0);
  assert.equal(cells.at(0), undefined);
  cells.dispose();
  assert.equal(withdrawals, 1);
});

test('JavaScript providers cannot retain mutable values through installed string declarations', () => {
  const registry = createRegistry();
  const block = { key: 'sample/shape@1', roles: [], capabilities: ['sample'] };
  const role = { end: 'subject', kind: 'reference', name: 'related', peer: 'sample', min: 0, max: 1 };
  for (const proposal of [
    { ...block, capabilities: 'sample' },
    { ...block, capabilities: [{}] },
    { ...block, roles: [{ ...role, name: 3 }] },
    { ...block, roles: [{ ...role, peer: {} }] },
    { ...block, roles: {} },
  ]) {
    assert.throws(() => registry.install({ blocks: [proposal] }));
    assert.throws(() => registry.block(block.key), /unknown block/);
  }
  assert.throws(() => registry.install({ annotations: [{
    key: 'sample/bad@1', label: {}, includeStart: false, includeEnd: false,
  }] }), /invalid range policy/);
});
