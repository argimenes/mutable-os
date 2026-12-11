/** Exercise the edition's demand projection over real native Document deltas.
 * Counters observe SDK calls without substituting for authored state or history.
 * Glossary. [Projection](../../../ontology/glossary.md#concept-projection) is discardable membership derived from authored Properties.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createResolver, memoryStorage } from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { cabinetKnowledgeTarget, entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { createMentionProjection, entityTypes } from '../../extensions/edition-mentions.mjs';

const scalar = 'legacy/entity-reference@1', qualified = 'mutable/entity-reference@1';

/** Separate authored state from mounted demand. The subscription counter is a
 * live count for this Text Block. Header and property counts charge SDK lookups. */
async function editionFixture(t) {
  const resolver = createResolver({ ...mediaServices(), storage: memoryStorage() });
  const lease = await resolver.create('document.ink', { text: 'abcdefghi text' });
  const editor = lease.editor(lease.first);
  const view = new AbortController();
  const counters = { headerReads: 0, propertyReads: 0, subscriptions: 0 };
  const surface = { signal: view.signal, editor };
  const projection = createMentionProjection({
    signal: view.signal,
    surfaces: new Map([['one', surface]]),
    lease: {
      editor: () => ({ subscribe(receive) {
        counters.subscriptions++;
        const stop = editor.subscribe(receive);
        return () => { counters.subscriptions--; stop(); };
      } }),
      semantics: {
        headers(type) { counters.headerReads++; return lease.semantics.headers(type); },
        property(id) { counters.propertyReads++; return lease.semantics.property(id); },
        segment(id) { return lease.semantics.segment(id); },
      },
    },
  });
  t.after(() => { view.abort(); lease.close({ discard: true }); });
  const annotate = (type, value, start) => lease.semantics.dispatch({
    kind: 'createProperty', owner: { kind: 'document' }, type, value,
    segments: [{ block: editor.target.id, anchor: { kind: 'range', start, end: start + 1 } }],
  }, lease.revision);
  return { lease, editor, projection, view, counters, annotate };
}

test('MentionProjection.RetireAndReacquireDemand uses current authored identities', async t => {
  const { lease, editor, projection, counters, annotate } = await editionFixture(t);
  const local = randomUUID(), foreign = randomUUID(), id = randomUUID();
  const target = cabinetKnowledgeTarget(local, 'entities', id);
  const other = cabinetKnowledgeTarget(foreign, 'entities', id);
  for (const gap of [0, 1]) annotate(scalar, id, gap);
  for (const gap of [2, 3, 4]) annotate(qualified, target, gap);
  annotate(qualified, other, 5);
  const ler = new AbortController();
  const localKey = entityReferenceKey(target), foreignKey = entityReferenceKey(other);
  const authored = lease.revision;
  const mounted = projection.observe(() => assert.fail('Retired LER received membership'), ler.signal, local);
  assert.equal(mounted.get(localKey).size, 5);
  assert.equal(mounted.get(foreignKey).size, 1);
  assert.equal(lease.revision, authored);
  projection.setResonance(true);
  ler.abort();
  assert.equal(counters.subscriptions, 1);
  assert.equal(counters.headerReads, entityTypes.length);
  counters.headerReads = counters.propertyReads = 0;
  editor.dispatch({ kind: 'replace', start: 12, end: 12, text: '!' }, editor.revision);
  assert.deepEqual([counters.headerReads, counters.propertyReads], [0, 0]);
  annotate(qualified, target, 6);
  assert.equal(projection.groups.get(localKey).size, 6);
  assert.equal(counters.headerReads, 0);
  assert.equal(counters.propertyReads, 1);

  projection.setResonance(false);
  assert.equal(counters.subscriptions, 0);
  assert.equal(projection.groups, undefined);
  const first = lease.semantics.headers(scalar)[0].id;
  lease.semantics.dispatch({ kind: 'removeProperty', property: first }, lease.revision);
  annotate(qualified, other, 7);
  assert.equal(counters.propertyReads, 1);
  const revised = lease.revision;
  const fresh = new AbortController();
  const reacquired = projection.observe(() => {}, fresh.signal, local);
  assert.equal(reacquired.get(localKey).size, 5);
  assert.equal(reacquired.get(foreignKey).size, 2);
  assert.equal(lease.revision, revised);
  assert.equal(lease.semantics.headers(scalar)[0].value, id);
  assert.equal(counters.headerReads, entityTypes.length);
  fresh.abort();
  assert.equal(counters.subscriptions, 0);
});

test('MentionProjection.RetireAndReacquireDemand refuses retirement during Cabinet establishment', async t => {
  const { projection, counters, annotate } = await editionFixture(t);
  annotate(scalar, randomUUID(), 0);
  const existing = new AbortController();
  const arriving = new AbortController();
  projection.observe(() => arriving.abort(), existing.signal);
  assert.throws(() => projection.observe(() => assert.fail('Inactive demand delivered'), arriving.signal, randomUUID()),
    { name: 'AbortError' });
  existing.abort();
  assert.equal(counters.subscriptions, 0);
});
