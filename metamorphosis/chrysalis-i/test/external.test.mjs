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
  const runtime = createRuntime(registry, graph),
    views = createViews();
  let port,
    deliveries = 0;
  views.register('sample/line@1', (view) => {
    port = view.editor();
    port.subscribe(() => deliveries++);
    port.dispatch({ kind: 'replace', start: 1, end: 2, text: 'Z' }, port.revision);
  });
  const dispose = views.mount(runtime, refs.text, { replaceChildren() {} });
  assert.equal(port.read(), 'aZc');
  assert.equal(deliveries, 1);
  assert.throws(() =>
    port.dispatch({ kind: 'replace', start: 0, end: 4, text: '' }, port.revision),
  );
  dispose();
  const session = runtime.editor(refs.text);
  assert.throws(() => port.dispatch({ kind: 'undo' }, session.revision), /unmounted/);
  session.dispatch({ kind: 'undo' }, session.revision);
  assert.equal(session.read(), 'abc');
  assert.equal(deliveries, 1);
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
