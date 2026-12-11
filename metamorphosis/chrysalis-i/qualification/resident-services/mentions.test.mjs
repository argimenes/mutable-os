/** Count actual header/property queries while an Ink demand survives LER and a
 * second presentation of the same Text Block. No browser geometry is imitated.
 * Glossary. [Projection](../../../ontology/glossary.md#concept-projection) is derived mention membership.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMentionProjection, entityTypes } from '../../extensions/edition-mentions.mjs';
import { cabinetKnowledgeTarget, entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';

test('resonance maintains scoped membership after LER and a same-Block peer retire', () => {
  for (const population of [8, 4096]) {
    const cabinet = 'b6850bc3-715c-4317-a0be-3da0cd37c024';
    const local = '671ee7e7-ae1b-4a5a-9591-b40203d5108f';
    const qualified = cabinetKnowledgeTarget(cabinet, 'entities', local);
    const headers = Array.from({ length: population }, (_, id) => ({
      id, type: entityTypes[0], value: String(id), segments: [{ id }],
    }));
    headers[1].value = local;
    headers[2].value = qualified;
    let headerReads = 0, propertyReads = 0, subscriptions = 0, receive;
    const occurrence = new AbortController();
    const editor = {
      target: { id: 'letter' },
      subscribe(changed) {
        subscriptions++;
        receive = changed;
        return () => { subscriptions--; receive = undefined; };
      },
    };
    const original = new AbortController();
    const peer = new AbortController();
    const a = { signal: original.signal, editor };
    const b = { signal: peer.signal, editor };
    const view = {
      signal: occurrence.signal,
      surfaces: new Map([['letter', b]]),
      mentionSurfaces: () => [a, b],
      lease: {
        editor: () => editor,
        semantics: {
          headers(type) { headerReads++; return type === entityTypes[0] ? headers : []; },
          property(id) { propertyReads++; return headers[id]; },
        },
      },
    };
    const projection = createMentionProjection(view);
    const LER = new AbortController();
    const notices = [];
    const groups = projection.observe(keys => notices.push(keys), LER.signal, cabinet);
    projection.setResonance(true);
    const key = entityReferenceKey(local, cabinet);
    assert.equal(projection.groups, groups);
    assert.deepEqual([...groups.get(key).keys()], [1, 2]);
    assert.equal(subscriptions, 1);
    LER.abort();
    peer.abort();
    assert.equal(subscriptions, 1);
    assert.equal(headerReads, entityTypes.length);
    headerReads = propertyReads = 0;
    receive({ headers: [], properties: [{ kind:'reanchored', before:{ segment:1 }, after:{ segment:1 } }] });
    assert.deepEqual([headerReads, propertyReads], [0, 0]);
    headers[2] = undefined;
    receive({ headers: [], properties: [{ kind:'retired', before:{ segment:2 } }] });
    assert.deepEqual([headerReads, propertyReads], [0, 1]);
    assert.deepEqual([...projection.groups.get(key).keys()], [1]);
    assert.deepEqual(notices, []);
    projection.setResonance(false);
    assert.equal(projection.groups, undefined);
    assert.equal(subscriptions, 0);
    occurrence.abort();
  }
});
