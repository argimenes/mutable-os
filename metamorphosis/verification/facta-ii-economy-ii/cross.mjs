/** Compare two fresh stores with identical authored values and distinct
 * checkpoint histories. Only keyed groups lose enumeration in the oracle.
 * Glossary: ../../ontology/glossary.md#concept-document, #term-text-gap. */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { newDocument, makeBlock, relation } from '../../chrysalis-i/application/index.mjs';
import { cabinetKnowledgeTarget } from '../../chrysalis-i/media/knowledge-reference.mjs';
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
const prior = '../mutable-facta-ii-native-admission-i';
assert.equal(
  execFileSync('git', ['-C', prior, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  '8ab3cb361ab51d4248b55565ac625c1131d2d430',
);
async function exportSeed(root, file) {
  const base = resolve(root, 'metamorphosis/chrysalis-i/experiments/facta-ii') + '/';
  const { openFactaCabinet, factaAddress } = await import(base + 'store.mjs');
  const { makeRecord, string } = await import(base + 'codec.mjs');
  const { createFactaNativeResolver, factaNativeStorage } = await import(base + 'native.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'fe2-cross-'));
  const s = openFactaCabinet(dir, { create: true, cabinetId: fixed(0) });
  try {
    const actor = factaAddress(fixed(0), 'actor', fixed(2));
    s.write(s.roleGrant('identification', null), [makeRecord(actor, 'actor', { name: string('Test') })]);
    s.write(s.roleGrant('knowledge', actor), [
      makeRecord(factaAddress(fixed(0), 'entity', fixed(3)), 'entity', { name: string('Target') }),
    ]);
    const doc = await createFactaNativeResolver(s, actor).create(key, { seed: structuredClone(file) });
    await doc.save();
    doc.close();
    return JSON.parse((await factaNativeStorage(s, actor).read(key)).bytes);
  } finally {
    s.close();
    rmSync(dir, { recursive: true, force: true });
  }
}
const file = specimen();
for (const h of file.standoff) {
  h.order = 3;
  h.segments[0].order = 4;
  h.segments[1].order = 4;
  h.segments.reverse();
}
const old = await exportSeed(prior, file),
  current = await exportSeed('.', file);
const normalized = structuredClone(old);
const fallbacks = [];
for (const h of normalized.standoff) {
  const src = file.standoff.find((x) => x.id === h.id);
  for (const [i, seg] of h.segments.entries()) {
    const authored = src.segments.find((x) => x.id === seg.id);
    if (authored.order === undefined && seg.order !== undefined) {
      assert.equal(seg.order, src.segments.indexOf(authored));
      fallbacks.push([h.id, seg.id, seg.order]);
      delete seg.order;
    }
  }
}
assert.deepEqual(observation(current), observation(normalized));
assert.deepEqual(observation(current), observation(file));
console.log(JSON.stringify({ old, current, fallbacks }));
