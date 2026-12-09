/** Act as a third-party presentation using only package exports. A mounted editor lease is
 * revoked at unmount, while the independent semantic editor remains usable. The
 * module-export assertion detects accidental exposure of private implementation types. */

/**
 * Glossary
 * [Lease](../../ontology/glossary.md#term-lease) — The editor handle granted to a mounted third-party presentation.
 * [Headless editor](../../ontology/glossary.md#term-headless-editor) — A separate runtime handle independent of that occurrence’s lifetime.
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

test('the public semantic entry point exposes factories and a disposable materialisation only', async () => {
  const sdk = await import('@metamorphosis/chrysalis-i1');
  assert.deepEqual(Object.keys(sdk).sort(), [
    'createRegistry',
    'createRuntime',
    'materialiseCells',
  ]);
});
