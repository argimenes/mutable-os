/**
 * Compare the consuming host's ordinary live/saved view and semantic resolver across
 * two owned edges. The reader can fetch only the selected row and one lexical page.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — an identifiable source entity.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one host's interpretation of a Block.
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — independent retrieval performs the same two reads across editions.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createRegistry, resolveBlockProperties } from '@metamorphosis/chrysalis-i1';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installFoundation, types } from '@metamorphosis/chrysalis-i1/foundation';
import { installTopology, composite } from '@metamorphosis/chrysalis-i1/topology';
import {
  commandRegistry,
  createResolver,
  indexSavedTextBlocks,
  makeBlock,
  memoryStorage,
  newDocument,
  relation,
  retrieveAnnotatedBlock,
} from '@metamorphosis/chrysalis-i1/application';

const tone = 'review/tone@1';
const origin = 'review/convention@1';
const parentOnly = 'review/parent-only@1';
const ref = { owner: 'witness', id: 'text' };
const root = { owner: ref.owner, id: ref.owner };
const descriptor = (id, type, value) => ({ id, type, value, meta: {} });

/** Rebuild a private namespace from exactly one edition. Retain its rows for the legacy
 * descriptor check, which asserts that refusal occurs before a page or ancestor read. */
async function indexEdition(file, registry) {
  const rows = new Map();
  await indexSavedTextBlocks(JSON.stringify(file), registry, {
    write: async (key, value) => rows.set(key, value),
  });
  const reads = [];
  const reader = {
    read: async (key) => {
      reads.push(JSON.parse(key)[1]);
      return rows.get(key);
    },
  };
  const snapshot = await retrieveAnnotatedBlock(reader, ref, { expectedRevision: file.rev });
  assert.deepEqual(reads, ['block', 'page']);
  return { snapshot, rows, reader, reads };
}

test('source defaults retain their presentation layer across depth, reconstruction, refresh and override removal', async (t) => {
  const registry = createRegistry();
  installFoundation(registry);
  installTopology(registry);
  const common = {
    appliesTo: ['visual.surface'],
    scopes: ['entity', 'occurrence'],
    inherit: true,
    validateValue: (v) => typeof v === 'string',
  };
  registry.install({
    blockProperties: [
      { ...common, key: tone, group: 'tone', defaultValue: 'provider' },
      {
        ...common,
        key: origin,
        group: 'convention',
        scopes: ['entity'],
        intrinsic: (v) => [{ type: tone, value: v }],
      },
      {
        ...common,
        key: parentOnly,
        group: 'owner-default',
        defaultValue: 'parent',
        appliesTo: ['document'],
      },
    ],
  });
  const seed = newDocument(ref.owner, 'ink');
  seed.blocks.push(makeBlock('middle', composite.container));
  seed.relations[0].subject = 'middle';
  seed.relations.push(relation('edge-middle', 'owned', 'content', root.id, ref.owner, 'middle', 0));
  const storage = memoryStorage();
  const resolver = createResolver({ registry, storage, commands: commandRegistry() });
  const dom = new JSDOM('<main><div></div><div></div></main>');
  t.after(() => dom.window.close());
  const globalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: dom.window.document });
  t.after(() =>
    globalDocument
      ? Object.defineProperty(globalThis, 'document', globalDocument)
      : delete globalThis.document,
  );
  const [liveSurface, coldSurface] = dom.window.document.querySelectorAll('div');
  const views = createViews();
  views.register(types.text, (port) =>
    port.presentBlockProperties({ content: port.host, semantics: port.host }),
  );
  views.registerBlockEffect(registry, tone, ({ content }, winner) => {
    content.dataset.tone = winner.value;
    return () => delete content.dataset.tone;
  });
  let first;
  for (const [revision, properties, expected, provenance] of [
    [0, [], 'host', { layer: 'default', block: ref, defaultSource: 'host' }],
    [
      1,
      [descriptor('convention', origin, 'derived')],
      'derived',
      { layer: 'inherited', property: 'convention', block: root, intrinsicOf: origin },
    ],
    [
      2,
      [descriptor('convention', origin, 'derived'), descriptor('authored', tone, 'source')],
      'source',
      { layer: 'inherited', property: 'authored', block: root },
    ],
  ]) {
    const file = structuredClone(seed);
    file.rev = revision;
    file.blocks[0].properties = properties;
    await storage.replace('edition-' + revision + '.ink', null, JSON.stringify(file));
    const resource = await resolver.open('edition-' + revision + '.ink');
    const { snapshot, rows, reader, reads } = await indexEdition(file, registry);
    const defaults = [{ type: tone, value: 'host' }];
    let overrides = [];
    const listeners = new Set();
    const occurrence = {
      id: 'reader',
      properties: () => overrides,
      subscribe: (fn) => {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
    };
    const context = { defaults, occurrence };
    const releaseLive = views.mount(resource, ref, liveSurface, context);
    const releaseCold = views.mountRetrieved(snapshot, coldSurface, context);
    try {
      assert.deepEqual([liveSurface.dataset.tone, coldSurface.dataset.tone], [expected, expected]);
      const resolve = (source, hostDefaults, properties) =>
        resolveBlockProperties(registry, {
          target: ref,
          blockType: types.text,
          entity: source.blockProperties,
          inherited: source.inheritedBlockProperties,
          defaults: hostDefaults,
          occurrence: { id: 'reader', properties },
        });
      const read = (source, defaults, properties) =>
        resolve(source, defaults, properties).find((w) => w.type === tone);
      assert.deepEqual(read(snapshot, defaults, overrides).provenance, provenance);
      assert.equal(
        resolve(snapshot, defaults, []).find((w) => w.type === parentOnly),
        undefined,
      );
      overrides = [descriptor('local', tone, 'preview')];
      for (const fn of listeners) fn();
      assert.deepEqual(
        [liveSurface.dataset.tone, coldSurface.dataset.tone],
        ['preview', 'preview'],
      );
      assert.deepEqual(read(snapshot, defaults, overrides).provenance, {
        layer: 'occurrence',
        block: ref,
        property: 'local',
        occurrence: 'reader',
      });
      overrides = [];
      for (const fn of listeners) fn();
      assert.deepEqual([liveSurface.dataset.tone, coldSurface.dataset.tone], [expected, expected]);
      if (revision === 0) {
        first = snapshot;
        assert.deepEqual(read(snapshot, [], []), {
          group: 'tone',
          type: tone,
          value: 'provider',
          provenance: { layer: 'default', block: ref, defaultSource: 'registered' },
        });
        assert.deepEqual(snapshot.inheritedBlockProperties, []);
        const descriptorKey = [...rows.keys()].find(
          (k) => JSON.parse(k)[1] === 'block' && JSON.parse(k)[2] === ref.id,
        );
        const old = JSON.parse(rows.get(descriptorKey));
        delete old.data.inheritanceFormat;
        rows.set(descriptorKey, JSON.stringify(old));
        reads.length = 0;
        await assert.rejects(retrieveAnnotatedBlock(reader, ref), /Rebuild.*inherit/);
        assert.deepEqual(reads, ['block']);
      } else {
        assert.equal(read(first, defaults, []).value, 'host');
        assert.equal(read(snapshot, [{ type: tone, value: 'different host' }], []).value, expected);
      }
    } finally {
      releaseCold();
      releaseLive();
      resource.close();
    }
  }
});
