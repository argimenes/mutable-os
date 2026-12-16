/** Three compatibility witnesses using the stock file service and native SDK.
 * Glossary
 * [Derivation](../../ontology/glossary.md#term-derivation) — New owned graph carrying source provenance.
 * [Binding](../../ontology/glossary.md#term-binding) — Checked filename and generation.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — Offset in Unicode scalars from the target Block's start.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { createDesktopFileService } from '../mutable/cabinet-service.mjs';
import { createLoom, createResolver, makeBlock, newDocument, relation } from '../application/public.mts';
import { mediaServices, editionProperties } from '../media/convert.mjs';
import { blockBindingType } from '../extensions/block-binding.mts';
import { cabinetKnowledgeTarget } from '../media/knowledge-reference.mjs';
import { createApplicationHost } from '../desktop/host.mts';
import { createResourceService } from '../mutable/resources.mts';
import { createFlintFileCommands } from '../mutable/providers/flint-files.mts';

/** Spell the legacy root independently of whatever the fresh seed does. */
function legacyDocument(owner, text = 'Saved source') {
  return {
    format: 'mutable.chrysalis', schema: 1, kind: 'document', owner, root: 'doc', rev: 0,
    blocks: [makeBlock('doc', 'core/document@1', { title: 'Source title' }),
      makeBlock('text', 'core/text@1', { text })],
    relations: [relation('content', 'owned', 'content', 'doc', owner, 'text')],
    standoff: [],
  };
}

/** Exercise stock native dispatch without a browser or a real Cabinet. */
async function openFixture(t, options) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'chrysalis-identity-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const files = createDesktopFileService([{ kind: 'folder', location: directory }], undefined, options);
  const [choice] = await files({ op: 'choices' });
  const cabinet = await files({ op: 'activate', choice: choice.id, mode: 'initialise', consent: true });
  t.after(() => files({ op: 'release-root', root: cabinet.id }));
  const call = (op, body) => files({ op, root: cabinet.id, ...body });
  const storage = {
    read: key => call('read', { key }),
    replace: (key, expected, bytes) => call('replace', { key, expected, bytes }),
  };
  const services = mediaServices();
  return { cabinet, call, directory, files, choice, storage, resolver: createResolver({ storage, ...services }), ...services };
}

/** A file receipt no longer includes index readiness. Wait on the normal exact
 * read as a separate observation in these compatibility witnesses. */
async function readCurrentBlock(read, token) {
  const until = performance.now() + 8000;
  do {
    const result = await read();
    if (result.block && (!token || result.edition.token === token)) return result;
    await wait(20);
  } while (performance.now() < until);
  assert.fail('The exact persistent Block did not become available');
}

/** Reuse the stock resource service and Application grant for the command witness.
 * Only the filename choice and the later presentation are supplied by the fixture. */
async function openFlintClients(t, { files, choice, registry, commands }) {
  const transport = {
    call: (op, body) => files({ ...body, op }),
    storage(root, system) {
      return {
        read: key => files({ op: system ? 'system-read' : 'read', root, key }),
        replace: (key, expected, bytes) => files({ op: system ? 'system-write' : 'replace', root, key, expected, bytes }),
      };
    },
  };
  const host = createApplicationHost();
  const resources = createResourceService(transport, { registry, commands });
  resources.bindHost(host.authenticate);
  const cabinet = await resources.prepare(choice.id, 'open');
  resources.use(cabinet);
  t.after(() => resources.release(cabinet));
  let context;
  host.register({ key: 'test/flint@1', title: 'Flint fixture', start(ctx) { context = ctx; return {}; } });
  await host.launch('test/flint@1');
  async function acquire(key) {
    const client = await resources.acquire({ grant: context.grant, request: { key }, present() {} });
    t.after(() => client.release(true));
    return client;
  }
  return { cabinet, resources, acquire };
}

test('legacy native roots retain their addresses and fresh Loom uses the canonical root', async t => {
  const { resolver, storage, registry } = await openFixture(t);
  for (const name of ['A', 'B']) {
    await storage.replace(name + '.ink', null, JSON.stringify(legacyDocument(name)));
    const lease = await resolver.open(name + '.ink');
    assert.deepEqual(lease.root, { owner: name, id: 'doc' });
    await lease.save();
    lease.close();
    const reopened = await resolver.open(name + '.ink');
    assert.deepEqual(reopened.root, { owner: name, id: 'doc' });
    reopened.close();
  }
  const fresh = createLoom(registry).createDocument('{"text":"Fresh"}');
  t.after(() => fresh.runtime.dispose());
  assert.equal(fresh.root.id, fresh.root.owner);
  assert.deepEqual(fresh.relation('content').object, { owner: fresh.root.owner, id: 'text' });
  assert.equal(newDocument().root === 'doc', false);
});

test('native Save As captures a dirty revision and installs an independent derivative', async t => {
  const fixture = await openFixture(t);
  const { cabinet, storage, resolver, directory } = fixture;
  const source = legacyDocument('source');
  const entity = cabinetKnowledgeTarget('18e2b9ce-d3e7-4a14-b67d-b265437bcad8',
    'entities', 'bf705413-68e4-4374-8d40-1afd46eb243b');
  source.standoff.push({
    id: 'mention', type: editionProperties.entityReference, value: entity, meta: { witness: 'retain' },
    segments: [{ id: 'extent', block: 'text', anchor: { kind: 'range', start: 0, end: 5 } }],
  });
  const external = { scope: cabinet.blockBindingScope, owner: 'source', block: 'text', hint: 'source.ink' };
  source.blocks.push(makeBlock('binding', blockBindingType, external),
    makeBlock('plate', 'legacy/image@1', { url: 'plate.png', alt: 'Plate' }));
  source.relations.push(relation('binding', 'owned', 'content', 'doc', 'source', 'binding', 1),
    relation('plate', 'owned', 'content', 'doc', 'source', 'plate', 2));
  await fs.writeFile(path.join(directory, 'plate.png'), 'fixture image bytes');
  const before = await storage.replace('source.ink', null, JSON.stringify(source));
  const { cabinet: active, resources, acquire } = await openFlintClients(t, fixture);
  const client = await acquire('source.ink');
  const invoking = client.lease;
  const peer = (await acquire('source.ink')).lease;
  const editor = invoking.editor(invoking.first);
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'Edited ' }, editor.revision);
  const opened = [];
  const notices = [];
  const selected = { client, busy: false };
  const flint = createFlintFileCommands({
    currentFile: () => selected, hasSelection: () => true, async openTab(request) { opened.push(request); },
  }, resources.participants, {
    async saveLayout() {}, notice(message) { notices.push(message); },
  }, new AbortController().signal, async () => 'copy.ink');
  await flint.saveAs();
  assert.deepEqual(opened, [{ key: 'copy.ink' }]);
  assert.deepEqual(notices, ['Saved copy.ink · saved search not current']);
  const installed = await storage.read('copy.ink');
  const wire = JSON.parse(installed.bytes);
  const saved = await readCurrentBlock(() => resources.transport.call('saved-block', {
    root: active.id, ref: { owner: wire.owner, id: 'text' }, annotated: true,
  }), installed.token);
  assert.equal(saved.edition.status, 'current');
  assert.equal(saved.block.text, 'Edited Saved source');
  assert.equal(wire.root, wire.owner);
  assert.notEqual(wire.owner, source.owner);
  assert.equal(wire.rev, editor.revision);
  assert.deepEqual(wire.relations[0], relation('content', 'owned', 'content', wire.root, wire.owner, 'text'));
  assert.deepEqual(wire.blocks[0].data.derivedFrom, {
    type: 'mutable/document-reference@1', cabinet: cabinet.blockBindingScope, document: source.owner,
  });
  assert.equal(wire.blocks[0].data.title, 'Source title');
  assert.deepEqual(wire.blocks.find(block => block.id === 'binding').data, external);
  assert.equal(wire.blocks.find(block => block.id === 'plate').data.url, 'plate.png');
  assert.deepEqual(wire.standoff[0].value, entity);
  assert.equal(wire.standoff[0].meta.witness, 'retain');
  assert.deepEqual(wire.standoff[0].segments[0].anchor, { kind: 'range', start: 7, end: 12 });
  const derivative = await resolver.open('copy.ink');
  t.after(() => derivative.close({ discard: true }));
  const derivedEditor = derivative.editor(derivative.first);
  assert.equal(derivedEditor.read(), 'Edited Saved source');
  derivedEditor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'Only copy ' }, derivedEditor.revision);
  assert.equal(peer.editor(peer.first).read(), 'Edited Saved source');
  assert.equal(invoking.dirty, true);
  assert.equal((await storage.read('source.ink')).token, before.token);
  await assert.rejects(flint.saveAs(), /changed on disk|destination.*exists/i);
  assert.equal((await storage.read('copy.ink')).token, installed.token);
});

test('verified stock saves isolate qualified editions and allow a failed or superseded build to recover', async t => {
  let fail = false, hold, started;
  const { call, storage } = await openFixture(t, {
    async beforeNativeCommit(attempt) {
      if (fail) throw Error('Fixture publication refusal');
      if (hold && attempt.key === 'a.ink') {
        started();
        await hold;
      }
    },
  });
  const a = await storage.replace('a.ink', null, JSON.stringify(legacyDocument('A', 'A text')));
  const b = await storage.replace('b.ink', null, JSON.stringify(legacyDocument('B', 'B text')));
  const read = owner => call('saved-block', { ref: { owner, id: 'text' }, annotated: true });
  assert.equal((await readCurrentBlock(() => read('A'), a.token)).block.text, 'A text');
  assert.equal((await readCurrentBlock(() => read('B'), b.token)).block.text, 'B text');
  fail = true;
  const changed = await storage.replace('a.ink', a.token, JSON.stringify(legacyDocument('A', 'A updated')));
  assert.equal((await storage.read('a.ink')).token, changed.token);
  assert.equal(changed.edition.status, 'unavailable');
  assert.equal((await read('A')).block, undefined);
  fail = false;
  await call('retry-saved-edition', { key: 'a.ink', owner: 'A', token: changed.token });
  await readCurrentBlock(() => read('A'), changed.token);
  let release;
  hold = new Promise(resolve => { release = resolve; });
  const building = new Promise(resolve => { started = resolve; });
  const delayed = storage.replace('a.ink', changed.token, JSON.stringify(legacyDocument('A', 'delayed A')));
  await building;
  const superseding = await storage.read('a.ink');
  const final = await storage.replace('a.ink', superseding.token, JSON.stringify(legacyDocument('A', 'Latest A')));
  release();
  assert.notEqual((await delayed).edition.status, 'current');
  assert.equal((await readCurrentBlock(() => read('A'), final.token)).block.text, 'Latest A');
  assert.equal((await read('A')).edition.token, final.token);
  assert.equal((await read('B')).edition.token, b.token);
});
