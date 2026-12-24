/** Independent semantic oracle. Compare keyed membership, preserving
 * every nested value outside the five explicitly unordered collections.
 * Glossary: ../../../ontology/glossary.md#concept-document, #term-text-gap. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  createResolver,
  newDocument,
  makeBlock,
  relation,
} from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { cabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { makeRecord, string, addressKey } from './codec.mjs';
import { openFactaCabinet, factaAddress } from './store.mjs';
import { factaNativeStorage } from './native.mjs';
import { readSavedExtents, sourcePage } from './gateway.mjs';
const fixed = (n) => 'abcd1234-0000-4000-8000-' + String(n).padStart(12, '0');
const key = 'permutation.ink';
function observation(file) {
  const keyed = (items) => {
    const result = new Map(items.map((x) => [x.id, x]));
    assert.equal(result.size, items.length);
    return result;
  };
  return {
    ...file,
    blocks: keyed(file.blocks.map((b) => ({ ...b, properties: keyed(b.properties) }))),
    relations: keyed(file.relations),
    standoff: keyed(file.standoff.map((h) => ({ ...h, segments: keyed(h.segments) }))),
  };
}
function specimen() {
  const file = newDocument(fixed(1), 'A😀BC');
  file.schema = 2;
  file.blocks[1].properties.push(
    ...['z', 'a'].map((id) => ({
      id,
      type: 'sample/opaque@1',
      meta: {},
      value: { fields: [2, 1], date: '1492-01-01' },
    })),
  );
  for (const [index, id] of ['b', 'a'].entries()) {
    file.blocks.push(makeBlock(id, 'core/text@1', { text: id }));
    file.relations.push(relation('r' + id, 'owned', 'content', file.root, file.owner, id, index + 1));
  }
  for (const id of ['z', 'a'])
    file.standoff.push({
      id,
      owner: { kind: 'document' },
      type: 'mutable/entity-reference@1',
      meta: { typed: 0.25 },
      value: cabinetKnowledgeTarget(fixed(0), 'entities', fixed(3)),
      segments: [
        { kind: 'point', at: 2, affinity: 'before' },
        { kind: 'point', at: 2, affinity: 'after' },
        { kind: 'range', start: 0, end: 2 },
        { kind: 'range', start: 0, end: 2 },
        { kind: 'range', start: 1, end: 3 },
        { kind: 'range', start: 3, end: 4 },
      ].map((anchor, i) => ({ id: id + i, block: 'text', anchor })),
    });
  return file;
}
/** One new Cabinet per permutation. No alternate write into an existing owner. */
async function run(file) {
  const directory = mkdtempSync(join(tmpdir(), 'fe2-order-')),
    store = openFactaCabinet(directory, { create: true, cabinetId: fixed(0) });
  try {
    const actor = factaAddress(fixed(0), 'actor', fixed(2)),
      entity = factaAddress(fixed(0), 'entity', fixed(3));
    store.write(store.roleGrant('identification', null), [
      makeRecord(actor, 'actor', { name: string('test') }),
    ]);
    store.write(store.roleGrant('knowledge', actor), [
      makeRecord(entity, 'entity', { name: string('Other') }),
    ]);
    const storage = factaNativeStorage(store, actor),
      resolver = createResolver({ ...mediaServices(), storage });
    const doc = await resolver.create(key, { seed: file });
    await doc.save();
    const bytes = (await storage.read(key)).bytes;
    doc.close();
    const next = await resolver.open(key);
    const first = next.first.id,
      children = next.targets(next.root, 'content').map((r) => r.id);
    const editor = next.editor({ owner: file.owner, id: 'text' });
    editor.dispatch({ kind: 'replace', start: 2, end: 2, text: 'x' }, next.revision);
    editor.dispatch({ kind: 'undo' }, next.revision);
    assert.equal(next.dirty, false);
    editor.dispatch({ kind: 'redo' }, next.revision);
    await next.save();
    next.close();
    const current = await resolver.open(key);
    const after = (await storage.read(key)).bytes;
    assert.equal(current.captureForDerivation().bytes, after);
    const reader = store.roleGrant('reader', actor);
    const segments = readSavedExtents(
      store,
      reader,
      factaAddress(fixed(0), 'standoff-property', 'a', file.owner),
    ).segments;
    assert.equal(segments.length, 6);
    assert.deepEqual(
      segments
        .filter((s) => s.anchor.kind === 'point')
        .map((s) => s.anchor.at)
        .sort(),
      [2, 3],
    );
    const page = sourcePage(store, entity, 0);
    assert.equal(page.rows.length, 2);
    current.close();
    return { first, children, bytes, after, segments, page };
  } finally {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  }
}
test('FE2 identified memberships survive permutations and composition remains ordered', async (t) => {
  const file = specimen(),
    expected = await run(file);
  assert.deepEqual(expected.children, ['text', 'b', 'a']);
  let state = 4321;
  for (let iteration = 0; iteration < 5; iteration++) {
    const shuffled = structuredClone(file);
    for (const values of [
      shuffled.blocks,
      shuffled.relations,
      shuffled.standoff,
      ...shuffled.blocks.map((b) => b.properties),
      ...shuffled.standoff.map((p) => p.segments),
    ]) {
      for (let k = values.length - 1; k > 0; k--) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        const j = state % (k + 1);
        [values[k], values[j]] = [values[j], values[k]];
      }
    }
    assert.deepEqual(observation(shuffled), observation(file));
    assert.deepEqual(await run(shuffled), expected);
  }
  const changed = structuredClone(file);
  changed.relations[2].order = 1;
  changed.relations[1].order = 2;
  assert.deepEqual((await run(changed)).children, ['text', 'a', 'b']);
  const exported = JSON.parse(expected.bytes);
  assert(!Object.hasOwn(exported.standoff[0].segments[0], 'order'));
  t.diagnostic(
    'five permutations including identical extents, two affinities, replay, saved page and cold lease',
  );
});
test('FE2 comparator rejects changes to actual constituents', () => {
  const file = specimen();
  for (const change of [
    (x) => (x.blocks[1].data.text = 'B😀AC'),
    (x) => (x.relations[0].role = 'other'),
    (x) => (x.relations[0].order = 9),
    (x) => (x.standoff[0].meta.typed = 1),
    (x) => x.standoff[0].segments.pop(),
    (x) => (x.standoff[0].segments[0].anchor.affinity = 'after'),
    (x) => (x.standoff[0].segments[0].anchor.at = 1),
    (x) => (x.standoff[0].segments[1].block = 'a'),
    (x) => (x.standoff[0].segments[0].id = 'other'),
    (x) => (x.blocks[1].properties[0].value.date = '1491'),
    (x) => x.blocks[1].properties[0].value.fields.reverse(),
  ]) {
    const variant = structuredClone(file);
    change(variant);
    assert.notDeepEqual(observation(variant), observation(file));
  }
});
