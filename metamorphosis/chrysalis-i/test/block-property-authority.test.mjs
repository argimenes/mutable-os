/** Exercise whole-Block authoring at the graph and actor boundaries. Observer
 * assertions are made after delivery because a failing observer is isolated.
 *
 * Glossary
 * [Revision](../../ontology/glossary.md#term-revision) — Document-wide publication number.
 * [Grant](../../ontology/glossary.md#term-grant) — Permission for an actor to edit a specific Block.
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — Operation counts as unrelated data grows.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRuntime, createRegistry } from '@metamorphosis/chrysalis-i1';
import { refs, types, trialGraph, installFoundation } from '@metamorphosis/chrysalis-i1/foundation';
import {
  createResolver,
  memoryStorage,
  newDocument,
  commandRegistry,
  installBlockPropertyCommands,
} from '@metamorphosis/chrysalis-i1/application';

const heading = 'core/heading@1';
const background = 'core/background@1';
const set = (type, value) => ({ kind: 'set', type, value });

/** Supply the ordinary foundation and graph, optionally with a finite history budget. */
function openExample(options) {
  const registry = createRegistry();
  installFoundation(registry);
  const runtime = createRuntime(registry, trialGraph('abc'), options);
  return { runtime, owner: runtime.documentAuthority(refs.text) };
}

test('group replacement, component revision and dirty checkpoint are coherent across Document replay', () => {
  const { runtime, owner } = openExample();
  const observed = [];
  const observe = (phase) =>
    observed.push([
      phase,
      owner.revision,
      runtime.blockPropertyRevision(refs.text),
      runtime.blockProperties(refs.text)[0]?.value,
      owner.dirty,
    ]);
  runtime.subscribeBlockProperties(refs.text, () => observe('block'));
  owner.subscribeOwner('revision', () => observe('owner'));
  const apply = (command) => runtime.changeBlockProperty(refs.text, command, owner.revision);
  apply(set(heading, 1));
  owner.history.checkpoint()();
  const initial = runtime.blockProperties(refs.text);
  const { id } = initial[0];
  assert(Object.isFrozen(initial) && Object.isFrozen(initial[0]));
  apply(set(heading, 2));
  assert.equal(runtime.blockProperties(refs.text)[0].id, id);
  assert.equal(apply(set(heading, 2)).changed, false);
  owner.replay('undo', 2);
  assert.equal(runtime.blockProperties(refs.text), initial);
  owner.replay('redo', 3);
  apply({ kind: 'remove', id });
  owner.replay('undo', 5);
  assert.deepEqual(
    observed,
    [
      [1, 1, true],
      [2, 2, true],
      [3, 1, false],
      [4, 2, true],
      [5, undefined, true],
      [6, 2, true],
    ].flatMap(([revision, value, dirty]) =>
      ['block', 'owner'].map((phase) => [phase, revision, revision, value, dirty]),
    ),
  );
  assert.equal(runtime.editorRevision(refs.text), undefined);
  assert.equal(runtime.relationshipRevision(refs.text), undefined);
  runtime.dispose();
});

test('a structural Block can carry presentation without a buffer, invalid changes leave history intact', () => {
  const { runtime, owner } = openExample();
  const root = refs.document;
  assert.equal(runtime.editorIfAvailable(root), undefined);
  assert.throws(() => runtime.changeBlockProperty(root, set(heading, 1), 0), /applicab|capabil/i);
  assert.throws(() => runtime.changeBlockProperty(root, set(background, 'blue'), 0), /value/i);
  assert.throws(
    () =>
      runtime.changeBlockProperty(root, set(background, '#224466'), 0, () => {
        throw Error('expired');
      }),
    /expired/,
  );
  assert.deepEqual(runtime.blockProperties(root), []);
  assert.equal(owner.history.canUndo, false);
  runtime.changeBlockProperty(root, set(background, '#224466'), 0);
  assert.throws(() => runtime.changeBlockProperty(root, set(background, '#ffffff'), 0), /stale/);
  assert.equal(runtime.blockProperties(root)[0].value, '#224466');
  runtime.dispose();
  const disabled = openExample({ blockProperties: false });
  assert.equal(disabled.runtime.blockPropertiesEnabled, false);
  assert.throws(
    () => disabled.runtime.changeBlockProperty(refs.text, set(heading, 1), 0),
    /disabled/,
  );
  disabled.runtime.dispose();
});

/** Charge only work triggered after admission: provider reads, property callbacks and
 * all existing graph, text, history and semantic counters during the same local splice. */
function measureTypingWithAuthoredSiblings(count) {
  const registry = createRegistry();
  installFoundation(registry);
  let validations = 0;
  const key = 'notes/voice@1';
  registry.install({
    blockProperties: [
      {
        key,
        group: 'voice',
        appliesTo: ['standoff.text'],
        scopes: ['entity'],
        inherit: true,
        validateValue(value) {
          validations++;
          return typeof value === 'string';
        },
      },
    ],
  });
  const graph = trialGraph('abc');
  for (let i = 0; i < count; i++) {
    const ref = { owner: refs.text.owner, id: 'sibling-' + i };
    graph.blocks.push({
      ...ref,
      type: types.text,
      text: 'unrelated',
      properties: [{ id: 'voice', type: key, value: 'tenor' }],
    });
    graph.edges.push({ from: refs.document, role: 'content', to: ref });
  }
  const runtime = createRuntime(registry, graph);
  let notifications = 0;
  for (const block of graph.blocks) runtime.subscribeBlockProperties(block, () => notifications++);
  const editor = runtime.editor(refs.text);
  const snapshot = () => ({
    ...runtime.work(),
    ...runtime.diagnostics(),
    validations,
    notifications,
  });
  const before = snapshot();
  editor.dispatch({ kind: 'replace', start: 1, end: 1, text: 'x' }, 0);
  const result = Object.fromEntries(
    Object.entries(snapshot()).map(([key, value]) => [key, value - before[key]]),
  );
  runtime.dispose();
  return result;
}
test('ordinary typing performs identical work with zero and 512 unrelated annotated Blocks', () => {
  const control = measureTypingWithAuthoredSiblings(0);
  assert.deepEqual(measureTypingWithAuthoredSiblings(512), control);
  assert.equal(control.validations, 0);
  assert.equal(control.notifications, 0);
  assert.equal(control.blockReads, 0);
  assert.equal(control.semanticInventories, 0);
});

test('registered Block commands and direct lease authoring recheck the concrete structural target', async () => {
  const registry = createRegistry();
  installFoundation(registry);
  const storage = memoryStorage();
  await storage.replace('edition.ink', null, JSON.stringify(newDocument('edition', 'xyz')));
  const commands = commandRegistry();
  installBlockPropertyCommands(commands);
  let permitted = false;
  let revokeOnValidation = false;
  const grants = [];
  const resolver = createResolver({
    registry,
    commands,
    storage,
    authorize({ target, action }) {
      if (action === 'edit') grants.push(target.id);
      return permitted;
    },
  });
  registry.install({
    blockProperties: [
      {
        key: 'notes/fill@1',
        group: 'background',
        scopes: ['entity'],
        appliesTo: ['visual.surface'],
        inherit: false,
        validateValue() {
          if (revokeOnValidation) permitted = false;
          return true;
        },
      },
    ],
  });
  const lease = await resolver.open('edition.ink');
  const target = lease.root;
  const apply = (type, value) =>
    lease.dispatch(
      target,
      'core/set-block-property@1',
      { type, value },
      { epoch: lease.epoch, revision: lease.revision },
    );
  assert.throws(
    () => apply(background, '#224466'),
    (error) => error.code === 'forbidden',
  );
  permitted = true;
  apply(background, '#224466');
  const initial = lease.blockProperties(target);
  revokeOnValidation = true;
  assert.throws(
    () => apply('notes/fill@1', true),
    (error) => error.code === 'forbidden',
  );
  assert.equal(lease.blockProperties(target), initial);
  permitted = true;
  assert.throws(
    () => lease.changeBlockProperty(target, set('notes/fill@1', true), 1),
    (error) => error.code === 'forbidden',
  );
  assert.equal(lease.revision, 1);
  assert.deepEqual(new Set(grants), new Set([target.id]));
  lease.close({ discard: true });
});
