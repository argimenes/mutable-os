/** Exercise KnowledgeObservation.ForeignIdentity with separate declared ports.
 * Glossary. [Cabinet](../../../ontology/glossary.md#concept-cabinet) — canonical Knowledge boundary.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { JSDOM } from 'jsdom';
import { cabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { mountCardex } from '../../mutable/cardex.mjs';

test('KnowledgeObservation.ForeignIdentity leaves selected detail and catalogue untouched', async t => {
  const browser = new JSDOM('<main></main>');
  const { document, Option } = browser.window;
  const prior = { document: globalThis.document, Option: globalThis.Option };
  Object.assign(globalThis, { document, Option });
  const lifetime = new AbortController();
  t.after(() => {
    lifetime.abort();
    browser.window.close();
    Object.assign(globalThis, prior);
  });
  const id = randomUUID(), cabinet = randomUUID();
  const target = cabinetKnowledgeTarget(cabinet, 'entities', id);
  let changed, searches = 0, inspections = 0;
  const record = { id, name: 'Local Entity', cabinet, target, revision: 0 };
  mountCardex(document.querySelector('main'), {
    reader: {
      families: ['entities'],
      async search() { searches++; return { rows: [record], total: 1 }; },
      async inspect() { inspections++; return { status: 'resolved', record }; },
      observe(receive) { changed = receive; return () => {}; },
    },
    entityWriter: { async identify() { return cabinet; } },
  }, lifetime.signal);
  const settle = () => new Promise(resolve => setImmediate(resolve));
  await settle();
  document.querySelector('.record-row').click();
  await settle();
  const form = document.querySelector('.record-form input');
  const before = { searches, inspections };
  await changed({ kind: 'entities', id, target: cabinetKnowledgeTarget(randomUUID(), 'entities', id) });
  await changed({ kind: 'entities', id, target: { ...target, namespace: 'foreign/knowledge@1' } });
  await settle();
  assert.deepEqual({ searches, inspections }, before);
  assert.equal(document.querySelector('.record-form input'), form);
  await changed({ kind: 'entities', id, target });
  await settle();
  assert.deepEqual({ searches, inspections }, { searches: before.searches + 1, inspections: before.inspections + 1 });
});
