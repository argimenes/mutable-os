/** Bilateral I5-B qualification. A separately registered scholarly meaning is authored
 * through a lease, used in native live views, saved, and read from an immutable edition.
 * Counters instrument the public source reads, separately from effect applications.
 *
 * Glossary
 * [Block](../../ontology/glossary.md#concept-block) — source entity identified by its owner and local ID.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — independently disposable rendering of one source.
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — fixed edit cost as unrelated Blocks increase.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createRegistry } from '@metamorphosis/chrysalis-i1';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { installFoundation, types } from '@metamorphosis/chrysalis-i1/foundation';
import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';
import {
  commandRegistry,
  createResolver,
  indexSavedTextBlocks,
  installCommands,
  makeBlock,
  memoryStorage,
  newDocument,
  relation,
} from '@metamorphosis/chrysalis-i1/application';
import {
  installReadingStatus,
  markReviewed,
  presentReadingResult,
  readingStatus,
} from '../qualification/i5b/reading-status.mjs';

/** Give native views one browser-like DOM realm. The live gateway requires a signal from
 * the same realm as its surface. Restore globals even when an assertion fails. */
function createPresentationRealm(t) {
  const dom = new JSDOM('<main><div></div><div></div><div></div></main>', {
    pretendToBeVisual: true,
  });
  for (const name of [
    'document',
    'AbortController',
    'Option',
    'requestAnimationFrame',
    'cancelAnimationFrame',
  ]) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous);
      else delete globalThis[name];
    });
  }
  t.after(() => dom.window.close());
  return [...dom.window.document.querySelectorAll('main > div')];
}

/** This is transient call-site state. No workspace or source transaction is performed. */
function createSearchContext() {
  let current = [{ id: 'preview-size', type: types.fontSize, value: 13 }];
  const listeners = new Set();
  return {
    occurrence: {
      id: 'first preview',
      properties: () => current,
      subscribe(changed) {
        listeners.add(changed);
        return () => listeners.delete(changed);
      },
    },
    removeOverride() {
      current = [];
      for (const listener of listeners) listener();
    },
    listenerCount: () => listeners.size,
  };
}

for (const unrelated of [0, 600]) {
  test(
    'ordinary live and detached presentations through the public SDK with ' +
      unrelated +
      ' unrelated Blocks',
    async (t) => {
      const [first, second, cold] = createPresentationRealm(t);
      const registry = createRegistry();
      installFoundation(registry);
      const views = createViews();
      installFoundationViews(views, registry);
      installReadingStatus(registry, views);
      const commands = commandRegistry();
      installCommands(commands);
      const storage = memoryStorage();
      const resolver = createResolver({ registry, storage, commands });
      const seed = newDocument('folio', 'Hildegard of Bingen');
      for (let i = 0; i < unrelated; i++) {
        const block = makeBlock('distant-' + i, types.text, { text: 'unrelated' });
        block.properties = [{ id: 'local', type: readingStatus, value: 'unreviewed', meta: {} }];
        seed.blocks.push(block);
        seed.relations.push(
          relation('distant-' + i, 'owned', 'content', seed.root, seed.owner, block.id, i + 1),
        );
      }
      const resource = await resolver.create('folio.ink', { seed });
      const ref = resource.first;
      const set = (target, type, value) =>
        resource.changeBlockProperty(target, { kind: 'set', type, value }, resource.revision);
      const text = resource.editor(ref);
      const root = resource.root;
      set(root, types.textColour, '#224466');
      set(ref, types.heading, 1);
      const heading = resource
        .blockProperties(ref)
        .find((descriptor) => descriptor.type === types.heading);
      assert.throws(() => set(root, types.heading, 2));
      assert.throws(() => set(root, readingStatus, 'unknown'));
      markReviewed(resource, root);
      const context = createSearchContext();
      // Count every descriptor enumeration and every currently retained subscription. The
      // proxy forwards all other lease methods unchanged, including normal editor and lifecycle checks.
      const reads = [];
      let subscriptions = 0;
      const observed = new Proxy(
        {},
        {
          get(_surface, key) {
            if (key === 'blockProperties')
              return (ref) => {
                reads.push(ref.id);
                return resource.blockProperties(ref);
              };
            if (key === 'subscribeBlockProperties')
              return (...args) => {
                const release = resource.subscribeBlockProperties(...args);
                subscriptions++;
                return () => {
                  subscriptions--;
                  release();
                };
              };
            return Reflect.get(resource, key);
          },
        },
      );
      const releaseFirst = views.mount(observed, ref, first, context);
      const releaseSecond = views.mount(observed, ref, second);
      const a = first.querySelector('.flow');
      const b = second.querySelector('.flow');
      assert.equal(first.querySelector('[role=heading]').getAttribute('aria-level'), '1');
      assert.equal(a.getAttribute('role'), 'textbox');
      assert.deepEqual([a.style.fontSize, b.style.fontSize], ['13px', '32px']);
      assert.deepEqual(
        [a.dataset.readingStatus, b.dataset.readingStatus],
        ['reviewed', 'reviewed'],
      );
      assert.equal(subscriptions, 4);
      reads.length = 0;
      text.dispatch({ kind: 'replace', start: 0, end: 0, text: 'A ' }, resource.revision);
      assert.deepEqual(reads, []);
      set(root, types.textColour, '#331144');
      assert.deepEqual(reads.sort(), [root.id, root.id].sort());
      assert.equal(a.style.color, 'rgb(51, 17, 68)');
      assert.equal(b.style.color, a.style.color);
      set(ref, types.heading, 2);
      assert.equal(
        resource.blockProperties(ref).find((record) => record.type === types.heading).id,
        heading.id,
      );
      assert.deepEqual([a.style.fontSize, b.style.fontSize], ['13px', '24px']);
      assert.equal(second.querySelector('[role=heading]').getAttribute('aria-level'), '2');
      const sourceRevision = resource.revision;
      context.removeOverride();
      assert.equal(a.style.fontSize, '24px');
      assert.equal(resource.revision, sourceRevision);
      releaseFirst();
      assert.equal(context.listenerCount(), 0);
      assert.equal(subscriptions, 2);
      assert.equal(a.style.fontSize, '');
      assert.equal(a.dataset.readingStatus, undefined);
      assert.equal(b.style.fontSize, '24px');
      releaseSecond();
      assert.equal(subscriptions, 0);
      await resource.save();
      const { bytes } = await storage.read('folio.ink');
      assert(!bytes.includes('preview-size'));
      await resource.close();
      const rows = new Map();
      await indexSavedTextBlocks(bytes, registry, {
        write: async (key, value) => rows.set(key, value),
      });
      let fetched = 0;
      const reader = {
        read: async (key) => {
          fetched++;
          return rows.get(key);
        },
      };
      const result = await presentReadingResult(
        registry,
        views,
        reader,
        {
          ref,
          interval: { start: 2, end: 11 },
          revision: sourceRevision,
        },
        cold,
      );
      assert.equal(fetched, 2);
      assert.equal(cold.textContent, 'Hildegard');
      assert.equal(cold.firstChild.dataset.readingStatus, 'reviewed');
      assert.equal(cold.firstChild.getAttribute('role'), 'heading');
      assert.equal(cold.firstChild.getAttribute('aria-level'), '2');
      assert.equal(cold.firstChild.style.color, 'rgb(51, 17, 68)');
      assert.equal(cold.firstChild.style.fontSize, '24px');
      const status = result.effective.find((property) => property.type === readingStatus);
      assert.equal(status.provenance.layer, 'inherited');
      assert.deepEqual(status.provenance.block, root);
      result.release();
      assert.equal(cold.childElementCount, 0);
    },
  );
}

test('a wrapped placement targets its own Block and only inherited changes reach mounted descendants', async (t) => {
  const [wrapper] = createPresentationRealm(t);
  const registry = createRegistry();
  installFoundation(registry);
  const views = createViews();
  installFoundationViews(views, registry);
  const margins = 'scholar/margins@1';
  registry.install({
    blockProperties: [
      {
        key: margins,
        group: 'margins',
        appliesTo: ['visual.surface'],
        scopes: ['entity'],
        inherit: true,
        invalidates: ['geometry'],
        validateValue: (value) => value?.start === 1 && value?.end === 2,
      },
    ],
  });
  // Count expensive geometry acquisitions, separately from the semantic origin of a value.
  const marginInstalls = new Map();
  views.registerBlockEffect(registry, margins, ({ content }) => {
    marginInstalls.set(content, 1 + (marginInstalls.get(content) ?? 0));
    return () => {};
  });
  const commands = commandRegistry();
  installCommands(commands);
  const resolver = createResolver({ registry, storage: memoryStorage(), commands });
  const seed = newDocument('twins', 'first');
  seed.blocks.push(makeBlock('peer', types.text, { text: 'second' }));
  seed.relations.push(
    relation('peer-membership', 'owned', 'content', seed.root, seed.owner, 'peer', 1),
  );
  const resource = await resolver.create('twins.ink', { seed });
  const reads = [];
  const observed = Object.create(resource);
  Object.defineProperty(observed, 'blockProperties', {
    value: (ref) => {
      reads.push(ref.id);
      return resource.blockProperties(ref);
    },
  });
  const context = createSearchContext();
  context.occurrence.target = resource.first;
  let placementReads = 0;
  const readPlacement = context.occurrence.properties;
  context.occurrence.properties = () => {
    placementReads++;
    return readPlacement();
  };
  const release = views.mount(observed, resource.root, wrapper, context);
  const [first, peer] = wrapper.querySelectorAll('.flow');
  assert.equal(first.style.fontSize, '13px');
  assert.equal(peer.style.fontSize, '');
  assert.equal(placementReads, 1);
  reads.length = 0;
  resource.changeBlockProperty(
    resource.root,
    { kind: 'set', type: types.background, value: '#113344' },
    resource.revision,
  );
  assert.deepEqual(reads, [resource.root.id]);
  assert.equal(wrapper.style.backgroundColor, 'rgb(17, 51, 68)');
  reads.length = 0;
  resource.changeBlockProperty(
    resource.root,
    { kind: 'set', type: types.fontSize, value: 22 },
    resource.revision,
  );
  assert.deepEqual(reads, [resource.root.id]);
  assert.equal(first.style.fontSize, '13px');
  assert.equal(peer.style.fontSize, '22px');
  assert.equal(placementReads, 1);
  // The peer changes origin from inherited to directly authored at the same size.
  // Neither clearing nor reinstalling its inline style is warranted by this change.
  const writes = new wrapper.ownerDocument.defaultView.MutationObserver(() => {});
  writes.observe(peer, { attributes: true, attributeFilter: ['style'] });
  resource.changeBlockProperty(
    { owner: 'twins', id: 'peer' },
    { kind: 'set', type: types.fontSize, value: 22 },
    resource.revision,
  );
  assert.equal(writes.takeRecords().length, 0);
  writes.disconnect();
  resource.changeBlockProperty(
    resource.root,
    { kind: 'set', type: margins, value: { start: 1, end: 2 } },
    resource.revision,
  );
  const peerRef = { owner: 'twins', id: 'peer' };
  assert.equal(marginInstalls.get(peer), 1);
  resource.changeBlockProperty(
    peerRef,
    { kind: 'set', type: margins, value: { end: 2, start: 1 } },
    resource.revision,
  );
  assert.equal(
    resource.blockProperties(peerRef).some((property) => property.type === margins),
    true,
  );
  assert.equal(marginInstalls.get(peer), 1);
  context.removeOverride();
  assert.equal(first.style.fontSize, '22px');
  release();
  assert.equal(context.listenerCount(), 0);
  assert.equal(wrapper.style.backgroundColor, '');
  await resource.close({ discard: true });
});

test('a failed HTML effect releases its previous contribution and retains the passage and healthy slots', async (t) => {
  const [host] = createPresentationRealm(t);
  const registry = createRegistry();
  installFoundation(registry);
  const views = createViews();
  installFoundationViews(views, registry);
  const key = 'review/fallible@1';
  registry.install({
    blockProperties: [
      {
        key,
        group: 'fallible',
        appliesTo: ['standoff.text'],
        scopes: ['entity'],
        inherit: false,
        validateValue: (v) => typeof v === 'string',
      },
    ],
  });
  let attempts = 0;
  views.registerBlockEffect(registry, key, ({ content }, { value }) => {
    attempts++;
    if (value === 'fails') throw Error('broken drawing');
    content.dataset.review = value;
    return () => {
      delete content.dataset.review;
    };
  });
  const commands = commandRegistry();
  installCommands(commands);
  const resolver = createResolver({ registry, commands, storage: memoryStorage() });
  const resource = await resolver.create('passage.ink', {
    seed: newDocument('owner', 'still readable'),
  });
  const ref = resource.first;
  const set = (type, value) =>
    resource.changeBlockProperty(ref, { kind: 'set', type, value }, resource.revision);
  set(key, 'healthy');
  set(types.textColour, '#123456');
  const failures = [];
  const release = views.mount(resource, ref, host, {
    onProviderFailure: (type, error) => {
      failures.push([type, String(error)]);
      throw Error('diagnostic also failed');
    },
  });
  const content = host.querySelector('.flow');
  assert.equal(content.dataset.review, 'healthy');
  set(key, 'fails');
  assert.equal(content.dataset.review, undefined);
  assert.equal(content.textContent, 'still readable');
  assert.equal(content.style.color, 'rgb(18, 52, 86)');
  set(types.background, '#334455');
  assert.equal(attempts, 2);
  assert.deepEqual(
    failures.map(([type]) => type),
    [key],
  );
  set(key, 'recovered');
  assert.equal(content.dataset.review, 'recovered');
  release();
  await resource.save();
  await resource.close();
});
