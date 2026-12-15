/**
 * Read and edit real saved Mutable files through public application, retrieval and Workspace
 * ports. Expected wire identities and inherited provenance are authored independently here.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — source entity at an owner-qualified address.
 * [Placement](../../ontology/glossary.md#term-placement) — one separately authored occurrence.
 * [Content token](../../ontology/glossary.md#term-content-token) — identity recovered by Undo at a saved checkpoint.
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — the same physical reads as unrelated saved records grow.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRegistry, resolveBlockProperties } from '@metamorphosis/chrysalis-i1';
import { installFoundation, types } from '@metamorphosis/chrysalis-i1/foundation';
import {
  commandRegistry,
  installCommands,
  installBlockPropertyCommands,
  createResolver,
  indexSavedTextBlocks,
  indexSavedBlocks,
  retrieveSavedBlockDescriptor,
  memoryStorage,
  newDocument,
  openWorkspace,
  relation,
  retrieveAnnotatedBlock,
} from '@metamorphosis/chrysalis-i1/application';

const heading = 'core/heading@1';
const foreground = 'core/text-colour@1';
const size = 'core/font-size@1';
const background = 'core/background@1';
const opaqueType = 'witness/opaque@7';
const root = { owner: 'saved', id: 'saved' };
const text = { owner: 'saved', id: 'text' };
const wireProperty = (id, type, value) => ({
  id,
  type,
  value,
  meta: { witness: id },
  extra: ['preserve'],
});

function makeRegistry() {
  const registry = createRegistry();
  installFoundation(registry);
  return registry;
}
/** Construct an independently authored edition. Only the Document root supplies foreground. */
function makeEdition(extra = 0) {
  const file = newDocument(text.owner, 'A🌿BC');
  file.blocks
    .find((b) => b.id === root.id)
    .properties.push(wireProperty('parent-ink', foreground, '#113355'));
  file.blocks
    .find((b) => b.id === text.id)
    .properties.push(
      wireProperty('foreign', opaqueType, { a: 4 }),
      wireProperty('title', heading, 1),
    );
  for (let i = 0; i < extra; i++) {
    const id = 'peer' + i;
    file.blocks.push({
      id,
      type: types.text,
      rev: 0,
      data: { text: 'unrelated' },
      properties: [wireProperty('other', background, '#000000')],
    });
    file.relations.push(relation('edge' + i, 'owned', 'content', root.id, root.owner, id, i + 1));
  }
  return file;
}

test('manual Document capture preserves mixed registered/opaque slots and actual component revisions', async () => {
  const registry = makeRegistry();
  const storage = memoryStorage();
  const commands = commandRegistry();
  installCommands(commands);
  const resolver = createResolver({ registry, storage, commands });
  const file = makeEdition();
  const bytes = JSON.stringify(file);
  await storage.replace('edition.ink', null, bytes);
  const doc = await resolver.open('edition.ink');
  assert.deepEqual(doc.blockProperties(text), [{ id: 'title', type: heading, value: 1 }]);
  doc.changeBlockProperty(text, { kind: 'set', type: heading, value: 2 }, doc.revision);
  doc.changeBlockProperty(root, { kind: 'set', type: foreground, value: '#aa3344' }, doc.revision);
  assert.equal((await storage.read('edition.ink')).bytes, bytes);
  // A newly installed provider must not steal from (or delete) the opaque source template
  // of an already admitted Document. A subsequent fresh admission may interpret the value.
  registry.install({
    blockProperties: [
      {
        key: opaqueType,
        group: 'witness-other',
        inherit: false,
        appliesTo: ['visual.surface'],
        scopes: ['entity'],
        validateValue: (value) => value.a === 4,
      },
    ],
  });
  await doc.save();
  const saved = JSON.parse((await storage.read('edition.ink')).bytes);
  const target = saved.blocks.find((b) => b.id === text.id);
  assert.equal(target.rev, 1);
  assert.equal(saved.blocks.find((b) => b.id === root.id).rev, 2);
  assert.deepEqual(target.properties, [
    wireProperty('foreign', opaqueType, { a: 4 }),
    wireProperty('title', heading, 2),
  ]);
  doc.close();
  const cold = await resolver.open('edition.ink');
  assert.deepEqual(
    cold.blockProperties(text).map((p) => p.id),
    ['foreign', 'title'],
  );
  assert.equal(cold.blockProperties(root)[0].value, '#aa3344');
  cold.close();

  const off = createResolver({ registry, storage, commands, blockProperties: false });
  const disabled = await off.open('edition.ink');
  await disabled.save();
  assert.deepEqual(JSON.parse((await storage.read('edition.ink')).bytes), saved);
  disabled.close();
});

test('saved Block and fragment carry direct headings and derived ancestor provenance in bounded reads across refreshed editions', async () => {
  const registry = makeRegistry();
  for (const count of [0, 192]) {
    const file = makeEdition(count);
    let previous;
    for (const colour of ['#113355', '#aa7744']) {
      file.rev++;
      file.blocks[0].properties[0].value = colour;
      const rows = new Map();
      await indexSavedTextBlocks(JSON.stringify(file), registry, {
        write: async (key, row) => rows.set(key, row),
      });
      for (const interval of [undefined, { start: 1, end: 2 }]) {
        const reads = [];
        const hit = await retrieveAnnotatedBlock(
          {
            read: async (key) => {
              reads.push(JSON.parse(key)[1]);
              return rows.get(key);
            },
          },
          text,
          { interval, expectedRevision: file.rev },
        );
        assert.deepEqual(reads, ['block', 'page']);
        assert.deepEqual(hit.blockProperties, [{ id: 'title', type: heading, value: 1 }]);
        const winners = resolveBlockProperties(registry, {
          target: hit.ref,
          blockType: hit.type,
          entity: hit.blockProperties,
          inherited: hit.inheritedBlockProperties,
        });
        assert.deepEqual(
          winners.find((row) => row.type === foreground),
          {
            type: foreground,
            group: 'foreground',
            value: colour,
            provenance: { layer: 'inherited', block: root, property: 'parent-ink' },
          },
        );
        assert.equal(winners.find((row) => row.type === size).provenance.layer, 'intrinsic');
        assert.equal(hit.text, interval ? '🌿' : 'A🌿BC');
        assert.ok(Object.isFrozen(hit.inheritedBlockProperties[0].provenance.block));
        if (colour === '#113355') previous = hit;
      }
    }
    assert.equal(
      previous.inheritedBlockProperties.find((row) => row.type === foreground).value,
      '#113355',
    );
  }
});

test('Workspace override edit, structural history, replay and manual save keep independent source and placement identities', async () => {
  const registry = makeRegistry();
  const storage = memoryStorage();
  const resolver = createResolver({ registry, storage, commands: commandRegistry() });
  await storage.replace('edition.ink', null, JSON.stringify(makeEdition()));
  const doc = await resolver.open('edition.ink');
  const seed = await openWorkspace(storage, 'shell.ink', { registry });
  const win = seed.add({ id: 'app', definition: 'core/editor@1', resource: doc, closed: false });
  await seed.save();
  const file = JSON.parse((await storage.read('shell.ink')).bytes);
  const parent = seed.windows[0].documentClient;
  const ext = wireProperty('foreign', opaqueType, { x: 'keep' });
  for (const client of ['a', 'b'])
    file.placements.push({
      client,
      parent,
      via: 'content',
      target: text,
      overrides: [ext],
    });
  await storage.replace('saved.ink', null, JSON.stringify(file));
  const ws = await openWorkspace(storage, 'saved.ink', { registry });
  const source = { ref: text, type: types.text };
  const events = [];
  let closed = false;
  const unsubscribe = ws.subscribePlacementProperties(
    'a',
    (revision) => {
      events.push([revision, ws.dirty, ws.placementProperties('a', source).map((p) => p.value)]);
    },
    () => {
      closed = true;
    },
  );
  let unrelatedDeliveries = 0;
  ws.subscribePlacementProperties('b', () => {
    unrelatedDeliveries++;
  });
  const before = ws.revision;
  const set = (value) =>
    ws.changePlacementProperties('a', doc, { kind: 'set', type: size, value }, ws.revision);
  assert.equal(set(13).changed, true);
  const id = ws.placementProperties('a', source)[0].id;
  assert.equal(set(13).changed, false);
  assert.throws(() =>
    ws.changePlacementProperties('a', doc, { kind: 'set', type: heading, value: 2 }, ws.revision),
  );
  assert.throws(() =>
    ws.changePlacementProperties('a', doc, { kind: 'set', type: size, value: 15 }, before),
  );
  assert.throws(() => ws.placementProperties('a', { ref: root, type: types.document }));
  assert.deepEqual(ws.placementProperties('b', doc), []);
  assert.deepEqual(events, [[before + 1, true, [13]]]);
  assert.equal(unrelatedDeliveries, 0);
  assert.equal(doc.revision, 0);
  assert.equal(doc.dirty, false);
  await ws.save();
  const saved = JSON.parse((await storage.read('saved.ink')).bytes);
  assert.deepEqual(saved.placements.find((p) => p.client === 'a').overrides, [
    ext,
    { id, type: size, value: 13, meta: {} },
  ]);
  assert.deepEqual(saved.placements.find((p) => p.client === 'b').overrides, [ext]);
  const invalid = structuredClone(saved);
  invalid.placements
    .find((p) => p.client === 'a')
    .overrides.push(wireProperty('heading', heading, 2));
  await storage.replace('invalid.ink', null, JSON.stringify(invalid));
  await assert.rejects(openWorkspace(storage, 'invalid.ink', { registry }), /scope|occurrence/i);
  const cold = await openWorkspace(storage, 'saved.ink', { registry });
  assert.deepEqual(cold.placementProperties('a', source), [{ id, type: size, value: 13 }]);
  set(20);
  ws.replay('undo', ws.revision);
  assert.equal(ws.dirty, false);
  ws.replay('redo', ws.revision);
  assert.equal(ws.dirty, true);
  ws.changePlacementProperties('a', source, { kind: 'remove', id }, ws.revision);
  assert.deepEqual(ws.placementProperties('a', source), []);
  ws.replay('undo', ws.revision);
  assert.equal(ws.placementProperties('a', source)[0].id, id);
  ws.close(win);
  assert.equal(closed, true);
  assert.deepEqual(ws.windows, []);
  ws.replay('undo', ws.revision);
  assert.deepEqual(ws.placementProperties('a', source), [{ id, type: size, value: 20 }]);
  unsubscribe();
  doc.close();
});

test('general saved index retrieves a structural Block and its provider settings in one row', async () => {
  const registry = makeRegistry();
  const file = makeEdition(112);
  file.blocks[0].data.text = 'a structural setting';
  const bytes = JSON.stringify(file);
  for (const builder of [indexSavedBlocks, indexSavedTextBlocks]) {
    const rows = new Map();
    await builder(bytes, registry, { write: async (key, row) => rows.set(key, row) });
    const reads = [];
    const reader = {
      read: async (key) => {
        reads.push(JSON.parse(key).slice(1, 3));
        return rows.get(key);
      },
    };
    const descriptor = await retrieveSavedBlockDescriptor(reader, root, {
      expectedRevision: file.rev,
    });
    assert.deepEqual(reads, [['block', root.id]]);
    if (builder === indexSavedBlocks) {
      assert.equal(descriptor.settings.text, 'a structural setting');
      assert.deepEqual(descriptor.blockProperties, [
        { id: 'parent-ink', type: foreground, value: '#113355' },
      ]);
      assert.equal('interval' in descriptor, false);
    } else assert.equal(descriptor, undefined);
    assert.equal(await retrieveAnnotatedBlock(reader, root), undefined);
    assert.deepEqual(reads, [
      ['block', root.id],
      ['block', root.id],
    ]);
    assert.equal((await retrieveSavedBlockDescriptor(reader, text)).blockProperties[0].value, 1);
  }
});

test('disabled saved edition preserves source bytes and omits registered defaults and descriptors', async () => {
  const file = makeEdition();
  file.blocks[1].properties[1].value = 'unknown grammar';
  const bytes = JSON.stringify(file);
  const registry = makeRegistry();
  const rows = new Map();
  const store = {
    write: async (key, value) => rows.set(key, value),
    read: async (key) => rows.get(key),
  };
  await assert.rejects(indexSavedBlocks(bytes, registry, store), /Invalid Block Property value/);
  await indexSavedBlocks(bytes, registry, store, { blockProperties: false });
  const hit = await retrieveAnnotatedBlock(store, text);
  assert.equal(hit.blockPropertiesEnabled, false);
  assert.deepEqual(hit.blockProperties, []);
  assert.deepEqual(hit.inheritedBlockProperties, []);
  assert.equal(hit.text, 'A🌿BC');
  assert.equal(JSON.stringify(file), bytes);
});

/** Claim the size group after loading the file that originally supplied its unknown slot. */
function installLateSizeProvider(registry) {
  registry.install({
    blockProperties: [
      {
        key: opaqueType,
        group: 'size',
        scopes: ['entity', 'occurrence'],
        appliesTo: ['visual.surface'],
        inherit: false,
        validateValue: (value) => value?.a === 4,
      },
    ],
  });
}

test('late provider claims refuse both Document authoring routes or manual capture before storage replacement', async () => {
  for (const timing of ['before command', 'before save']) {
    const registry = makeRegistry();
    const storage = memoryStorage();
    const commands = commandRegistry();
    installCommands(commands);
    installBlockPropertyCommands(commands);
    const bytes = JSON.stringify(makeEdition());
    await storage.replace('late.ink', null, bytes);
    const resolver = createResolver({ registry, storage, commands });
    const lease = await resolver.open('late.ink');
    const version = () => ({ epoch: lease.epoch, revision: lease.revision });
    const setSize = () =>
      lease.changeBlockProperty(text, { kind: 'set', type: size, value: 12 }, lease.revision);
    if (timing === 'before command') {
      installLateSizeProvider(registry);
      assert.throws(setSize, /Reopen the Document/);
      assert.throws(
        () =>
          lease.dispatch(text, 'core/set-block-property@1', { type: size, value: 12 }, version()),
        /Reopen the Document/,
      );
      assert.equal(lease.revision, 0);
      assert.equal(lease.dirty, false);
    } else {
      setSize();
      installLateSizeProvider(registry);
      await assert.rejects(async () => lease.save(), /Conflicting saved Block Property group size/);
      assert.equal(lease.dirty, true);
      assert.equal(lease.revision, 1);
      assert.equal((await storage.read('late.ink')).bytes, bytes);
      lease.dispatch(text, 'core/undo@1', {}, version());
      assert.equal(lease.dirty, false);
    }
    lease.close();
    const refreshed = await resolver.open('late.ink');
    refreshed.changeBlockProperty(text, { kind: 'set', type: size, value: 12 }, refreshed.revision);
    assert.equal(refreshed.blockProperties(text).find((p) => p.type === size).id, 'foreign');
    await refreshed.save();
    refreshed.close();
    const saved = JSON.parse((await storage.read('late.ink')).bytes);
    assert.deepEqual(saved.blocks[1].properties[0], wireProperty('foreign', size, 12));
  }
});

test('Workspace save refuses a newly claimed override group without acquiring its source', async () => {
  const registry = makeRegistry();
  const storage = memoryStorage();
  const resolver = createResolver({ registry, storage, commands: commandRegistry() });
  await storage.replace('edition.ink', null, JSON.stringify(makeEdition()));
  const lease = await resolver.open('edition.ink');
  const seed = await openWorkspace(storage, 'seed.ink', { registry });
  seed.add({ id: 'app', definition: 'core/editor@1', resource: lease, closed: false });
  await seed.save();
  const shell = JSON.parse((await storage.read('seed.ink')).bytes);
  const source = { ref: text, type: types.text };
  shell.placements.push({
    client: 'saved-appearance',
    parent: seed.windows[0].documentClient,
    via: 'content',
    target: text,
    overrides: [wireProperty('foreign', opaqueType, { a: 4 })],
  });
  const bytes = JSON.stringify(shell);
  await storage.replace('conflict.ink', null, bytes);
  const ws = await openWorkspace(storage, 'conflict.ink', { registry });
  ws.changePlacementProperties(
    'saved-appearance',
    source,
    { kind: 'set', type: size, value: 17 },
    ws.revision,
  );
  lease.close();
  installLateSizeProvider(registry);
  await assert.rejects(async () => ws.save(), /Conflicting saved Block Property group size/);
  assert.equal((await storage.read('conflict.ink')).bytes, bytes);
  assert.equal(ws.dirty, true);
  ws.replay('undo', ws.revision);
  assert.equal(ws.dirty, false);
  assert.deepEqual(ws.placementProperties('saved-appearance', source), [
    { id: 'foreign', type: opaqueType, value: { a: 4 } },
  ]);
});

test('shell admission guards Window bounds and source getters before a placement candidate exists', async () => {
  const registry = makeRegistry();
  const storage = memoryStorage();
  const resolver = createResolver({ registry, storage, commands: commandRegistry() });
  const doc = await resolver.create('folio.ink', { seed: makeEdition() });
  const ws = await openWorkspace(storage, 'shell.ink', { registry });
  ws.add({ id: 'app', definition: 'core/editor@1', resource: doc, closed: false });
  const window = ws.windows[0];
  const revision = ws.revision;
  const reenter = () =>
    ws.changePlacementProperties(
      window.documentClient,
      doc,
      { kind: 'set', type: foreground, value: '#224466' },
      ws.revision,
    );
  const bounds = {
    ...window.bounds,
    get x() {
      reenter();
      return 500;
    },
  };
  assert.throws(() => ws.place(window.id, bounds), /during admission/);
  assert.throws(
    () =>
      ws.locate({
        ...doc,
        get key() {
          reenter();
          return doc.key;
        },
      }),
    /during admission/,
  );
  assert.equal(ws.revision, revision);
  assert.deepEqual(ws.placementProperties(window.documentClient, doc), []);
  let reads = 0;
  ws.place(window.id, {
    ...window.bounds,
    get x() {
      reads++;
      return 500;
    },
  });
  assert.equal(reads, 1);
  assert.equal(ws.windows[0].bounds.x, 500);
  assert.equal(ws.revision, revision + 1);
  doc.close({ discard: true });
});

test('Workspace-owned Window type governs reads and writes after admission and structural replay', async () => {
  const registry = makeRegistry();
  const storage = memoryStorage();
  const resolver = createResolver({ registry, storage, commands: commandRegistry() });
  await storage.replace('edition.ink', null, JSON.stringify(makeEdition()));
  const lease = await resolver.open('edition.ink');
  const ws = await openWorkspace(storage, 'local.ink', { registry });
  const id = ws.add({ id: 'app', definition: 'core/editor@1', resource: lease, closed: false });
  await ws.save();
  const file = JSON.parse((await storage.read('local.ink')).bytes);
  const { target, client } = file.placements.find((p) => p.target.id === id);
  const incorrect = { ref: target, type: types.text };
  const actual = { ref: target, type: types.window };
  for (let attempt = 0; attempt < 2; attempt++) {
    const revision = ws.revision;
    const set = (source) =>
      ws.changePlacementProperties(
        client,
        source,
        { kind: 'set', type: size, value: 18 },
        revision,
      );
    assert.throws(
      () => ws.placementProperties(client, incorrect),
      /disagrees with Workspace-owned Block/,
    );
    assert.throws(() => set(incorrect), /disagrees with Workspace-owned Block/);
    assert.throws(() => set({ type: () => types.text }), /disagrees with Workspace-owned Block/);
    assert.throws(() => set(actual), /inapplicable/);
    assert.deepEqual(ws.placementProperties(client, actual), []);
    assert.equal(ws.revision, revision);
    assert.equal(ws.dirty, false);
    if (!attempt) {
      ws.close(id);
      ws.replay('undo', ws.revision);
    }
  }
  await ws.save();
  assert.equal((await openWorkspace(storage, 'local.ink', { registry })).windows[0].id, id);
  lease.close();
});
