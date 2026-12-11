/** Observe excerpt subscriptions across bounded membership deltas using the shipping LER.
 * Glossary. [Segment](../../../ontology/glossary.md#term-segment) — live extent whose handle addresses an excerpt.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { mountLER } from '../../mutable/ler.mjs';
import { cabinetKnowledgeTarget, entityReferenceKey } from '../../media/knowledge-reference.mjs';

test('new mentions in the same Block reuse its existing excerpt subscription', async t => {
  const dom = new JSDOM('<main></main>');
  const globals = { document: globalThis.document, Option: globalThis.Option };
  Object.assign(globalThis, { document: dom.window.document, Option: dom.window.Option });
  const lifetime = new AbortController();
  t.after(() => { lifetime.abort(); Object.assign(globalThis, globals); dom.window.close(); });
  const cabinet = randomUUID();
  const florence = cabinetKnowledgeTarget(cabinet, 'entities', randomUUID());
  const key = entityReferenceKey(florence);
  const group = new Map([[1, [1]]]);
  const groups = new Map([[key, group]]);
  const text = new Map([[1, 'First'], [2, 'Second'], [3, 'Third']]);
  const subscriptions = new Map();
  let changed, opened = 0, closed = 0, requests = 0;
  mountLER(document.querySelector('main'), {
    observe(receive) { changed = receive; return groups; },
    rows(ids) { return [...ids].map(id => ({ id, block: id === 3 ? 'peer' : 'source', text: text.get(id) })); },
    excerpts(block, ids, update, signal) {
      opened++;
      subscriptions.set(block, { ids, update });
      signal.addEventListener('abort', () => { closed++; subscriptions.delete(block); }, { once:true });
    },
    emphasise() {},
  }, {
    async resolveReferences() { requests++; return [{status:'resolved',record:{ name:'Florence', target:florence }}]; },
    observe() { return () => {}; },
  }, lifetime.signal);
  await new Promise(resolve => setImmediate(resolve));
  document.querySelector('.group-title').click();
  await new Promise(resolve => setImmediate(resolve));
  const first = document.querySelector('.mention');
  assert.equal(opened, 1);
  group.set(2, [2]);
  changed([key]);
  assert.equal(opened, 1);
  assert.equal(closed, 0);
  assert.deepEqual([...subscriptions.get('source').ids], [1,2]);
  subscriptions.get('source').update(2, 'Changed second');
  assert.equal(document.querySelectorAll('.mention')[1].textContent, 'Changed second');
  assert.equal(document.querySelector('.mention'), first);
  group.set(3, [3]);
  changed([key]);
  assert.equal(opened, 2);
  assert.equal(closed, 0);
  group.delete(3);
  changed([key]);
  assert.equal(opened, 2);
  assert.equal(closed, 1);
  assert.equal(document.querySelector('.mention'), first);
  assert.equal(requests, 1);
  lifetime.abort();
  assert.equal(closed, 2);
  t.diagnostic(JSON.stringify({ sameBlockExtraRegistrations:0, addedBlockRegistrations:1,
    retiredBlockReleases:1, resolutionRequestsAfterPopulation:0 }));
});
