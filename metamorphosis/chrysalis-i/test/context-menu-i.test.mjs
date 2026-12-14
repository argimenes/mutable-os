/** Discriminate command registration identity and Ink assembly atomicity at the public writer.
 * Glossary. [Invocation](../../ontology/glossary.md#term-invocation) — a captured owner and occurrence.
 * [Assembly](../../ontology/glossary.md#term-compound-edit) — one reversible composition.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { argumentsOf, captureInvocation, createResolver, memoryStorage } from '../application/index.mjs';
import { mediaServices } from '../media/convert.mjs';
import { composeContextControls } from '../mutable/providers/context-menu.mts';
import { inkBlocks, inkProperties } from '../extensions/ink-repertoire.mts';

async function openInk() {
  const media = mediaServices();
  const lease = await createResolver({ ...media, storage: memoryStorage() }).create('context.ink');
  return { ...media, lease };
}

test('a discovery-bound request cannot invoke a same-key replacement', async () => {
  const { commands, lease } = await openInk();
  const key = 'witness/replace@1';
  const install = text => commands.register({ key, args: argumentsOf(), action: 'edit',
    prepare: () => ({ kind: 'replace', start: 0, end: 0, text }) });
  const release = install('old');
  const source = captureInvocation(lease, lease.first, {}, new AbortController().signal);
  const [old] = source.discover({ query: key, bindRegistration: true });
  assert.ok(old?.registration);
  release();
  install('new');
  assert.throws(() => source.invoke(key, {}, undefined, old.registration), { name: 'AbortError' });
  const [live] = source.discover({ query: key, bindRegistration: true });
  source.invoke(key, {}, undefined, live.registration);
  assert.equal(lease.editor(lease.first).read(), 'new');
});

test('custom Ink Grid and labelled Tab Row each install as one native history entry', async () => {
  const { lease } = await openInk();
  const invoke = (key, args) => captureInvocation(lease, lease.root, {}, new AbortController().signal).invoke(key, args);
  const children = ref => lease.targets(ref, 'content');
  invoke('ink/compose-grid@1', { rows: 2, columns: 3 });
  const grid = children(lease.root).find(ref => lease.type(ref) === inkBlocks.grid);
  assert.deepEqual(children(grid).map(row => children(row).length), [3, 3]);
  invoke('ink/compose-tabs@1', { labels: ['Notes', 'Sources'] });
  const tabs = children(lease.root).find(ref => lease.type(ref) === inkBlocks.tabRow);
  const tabNames = () => lease.blockProperties(tabs).find(p => p.type === inkProperties.tabRow).value.names;
  assert.deepEqual(children(tabs).map(tab => tabNames()[tab.id]), ['Notes', 'Sources']);
  invoke('core/undo@1', {});
  assert.ok(!children(lease.root).some(ref => ref.id === tabs.id));
  assert.equal(children(grid).length, 2);
  invoke('core/redo@1', {});
  assert.deepEqual(children(tabs).map(tab => tabNames()[tab.id]), ['Notes', 'Sources']);
});


test('hybrid composition keeps an explicit grouped identity and distinct choices with equal labels', () => {
  const item = (id, label) => ({ id, label, kind: 'info' });
  const explicit = { id: 'segment', kind: 'segment', label: 'References', items: [item('a', 'First')] };
  assert.deepEqual(composeContextControls([explicit], [item('a', 'Duplicate'), item('b', 'Same'), item('c', 'Same')]),
    [explicit, item('b', 'Same'), item('c', 'Same')]);
});
