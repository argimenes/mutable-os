/** Generate native owners from fixed identities in a new disposable Cabinet.
 * Observe actual required writes, source pages and allocation before rebuild.
 * No existing Cabinet or stored image is input.
 * Glossary: ../../ontology/glossary.md#concept-cabinet, #term-text-gap. */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const [mode, count = '50', fan = '1'] = process.argv.slice(2);
const documents = Number(count),
  fanout = Number(fan),
  marks = fanout === 1 ? 500 : Math.floor(1000 / (fanout + 1));
const root = resolve(mode === 'prior' ? '../mutable-facta-ii-native-admission-i' : '.');
const revision = execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (mode === 'prior') assert.equal(revision, '8ab3cb361ab51d4248b55565ac625c1131d2d430');
const base = root + '/metamorphosis/chrysalis-i/',
  f = base + 'experiments/facta-ii/';
const { newDocument } = await import(base + 'application/index.mjs');
const { cabinetKnowledgeTarget } = await import(base + 'media/knowledge-reference.mjs');
const { openFactaCabinet, factaAddress } = await import(f + 'store.mjs');
const { createFactaNativeResolver, factaNativeStorage } = await import(f + 'native.mjs');
const { sourcePage, sourceHeaderSql, readSavedExtents } = await import(f + 'gateway.mjs');
const { addressKey, makeRecord, string, digest } = await import(f + 'codec.mjs');
const { allocation, receiptAccounting, canonicalExportFingerprint } = await import(
  f + 'comparison-accounting.mjs'
);
const dir = mkdtempSync(join(tmpdir(), 'fe2-'));
const files = () =>
  Object.fromEntries(readdirSync(dir).map((name) => [name, statSync(join(dir, name)).size]));
const id = (prefix, n) => prefix + '000000-0000-4000-8000-' + String(n).padStart(12, '0');
const cabinetId = id('69', 1),
  targetId = id('70', 1);
const now = () => performance.now();
function distribution(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  return {
    samples,
    min: sorted[0],
    median: sorted[Math.floor(samples.length / 2)],
    p95: sorted[Math.ceil(samples.length * 0.95) - 1],
    max: sorted.at(-1),
  };
}
const profile = mode === 'prior' ? 'combined' : mode;
let s;
try {
  s = openFactaCabinet(dir, { create: true, cabinetId, profile });
  const actor = factaAddress(cabinetId, 'actor', id('71', 1)),
    target = factaAddress(cabinetId, 'entity', targetId);
  s.write(s.roleGrant('identification', null), [
    makeRecord(actor, 'actor', { name: string('Benchmark') }),
  ]);
  s.write(s.roleGrant('knowledge', actor), [
    makeRecord(target, 'entity', { name: string('Target'), typename: string('Person') }),
  ]);
  const resolver = createFactaNativeResolver(s, actor);
  const writes = [],
    physicalChanges = [],
    sourceDigest = createHash('sha256');
  for (let index = 0; index < documents; index++) {
    const seed = newDocument(id('72', index), 'x '.repeat(marks));
    if (fanout > 1) seed.schema = 2;
    seed.standoff = Array.from({ length: marks }, (_, j) => ({
      id: id('73', index * marks + j),
      ...(fanout > 1 ? { owner: { kind: 'document' }, order: j } : {}),
      type: 'mutable/entity-reference@1',
      meta: {},
      value: cabinetKnowledgeTarget(cabinetId, 'entities', targetId),
      segments: Array.from({ length: fanout }, (_, k) => ({
        id: id('74', (index * marks + j) * fanout + k),
        block: 'text',
        ...(fanout > 1 ? { order: k } : {}),
        anchor: { kind: 'range', start: 2 * j, end: 2 * j + 1 },
      })),
    }));
    const key = 'notes-' + index + '.ink';
    const changes = () => s.prepare('SELECT total_changes()').pluck().get(),
      before = changes();
    const start = now(),
      doc = await resolver.create(key, { seed });
    await doc.save();
    doc.close();
    writes.push(now() - start);
    physicalChanges.push(changes() - before);
    if (index % 50 === 49) console.error(mode, index + 1);
  }
  const metrics = { ...s.metrics },
    live = files();
  s.db.pragma('wal_checkpoint(TRUNCATE)');
  const stable = files(),
    layout = allocation(s.db),
    receipt = receiptAccounting(s.db);
  const values = s
    .prepare(
      'SELECT n.record_kind,v.value_key,v.value_kind,count(*) AS rows,count(integer_key) AS integers,count(binary64_key) AS floats,count(order_key) AS ordered FROM facta_value_index v JOIN facta_node_index n USING(record_key) GROUP BY 1,2,3 ORDER BY 1,2,3',
    )
    .all();
  const schema = s.prepare('SELECT type,name,tbl_name,sql FROM sqlite_schema ORDER BY type,name').all();
  const physical = s
    .prepare(
      'SELECT sum(length(CAST(record_key AS BLOB))) AS keyBytes,sum(length(CAST(sexp AS BLOB))) AS packedBytes, count(*) AS rows FROM facta_record',
    )
    .get();
  const indexes = {};
  for (const { name, type } of schema) {
    if (type !== 'index') continue;
    const info = s.prepare('PRAGMA index_xinfo("' + name + '")').all();
    const cells = s.prepare('SELECT sum(ncell) FROM dbstat WHERE name=?').pluck().get(name);
    indexes[name] = { keys: info.filter((r) => r.key).map((r) => r.name), cells };
  }
  s.close();
  s = openFactaCabinet(dir, { profile });
  const ticket = s.roleGrant('reader', actor);
  const plan = (sql, ...args) =>
    s
      .prepare('EXPLAIN QUERY PLAN ' + sql)
      .all(...args)
      .map((r) => r.detail);
  const firstKey = addressKey(factaAddress(cabinetId, 'standoff-property', id('73', 0), id('72', 0)));
  const plans = {
    source: plan(sourceHeaderSql(s), addressKey(target), 0),
    segments: plan(
      'SELECT segment_key FROM facta_standoff_index WHERE header_key=? LIMIT 1025',
      firstKey,
    ),
    owner: plan(
      "SELECT r.record_key FROM facta_node_index n JOIN facta_record r USING(record_key) WHERE n.logical_owner_key=? AND n.state='active'",
      id('72', 0),
    ),
    binding: plan(
      "SELECT record_key FROM facta_node_index WHERE record_kind='document-binding' AND label=?",
      'notes-0.ink',
    ),
  };
  const generation = s
    .prepare('SELECT source_generation FROM facta_standoff_index WHERE header_key=?')
    .pluck()
    .get(firstKey);
  const block = addressKey(factaAddress(cabinetId, 'block', 'text', id('72', 0)));
  for (const [side, predicate] of [
    ['start', 'start_gap>=? AND start_gap<?'],
    ['end', 'end_gap>? AND end_gap<=?'],
  ]) {
    const sql =
      'SELECT segment_key FROM facta_standoff_index WHERE target_key=? AND source_generation=? AND ' +
      predicate;
    plans[side] = plan(sql, block, generation, 0, 4);
    assert.equal(s.prepare(sql).all(block, generation, 0, 4).length, 2 * fanout);
  }
  const samples = [],
    pages = [];
  const before = s.revision();
  for (let i = 0; i < 26; i++) {
    const start = now(),
      result = sourcePage(s, target, 0);
    samples.push(now() - start);
    assert.equal(result.rows.length, Math.min(marks * documents, 30));
  }
  for (const page of new Set([0, 1, Math.floor((documents * marks - 1) / 30)])) {
    const start = now(),
      result = sourcePage(s, target, page);
    pages.push({ page, ms: now() - start, ...result });
    assert.equal(result.next, (page + 1) * 30 < documents * marks ? page + 1 : null);
    for (const [i, row] of result.rows.entries()) {
      const number = page * 30 + i;
      assert.equal(row.property, id('73', number));
      assert.equal(row.document, id('72', Math.floor(number / marks)));
      if (fanout === 1) {
        assert.equal(row.startGap, 2 * (number % marks));
        assert.equal(row.endGap, row.startGap + 1);
      }
    }
  }
  const extent = readSavedExtents(
    s,
    ticket,
    factaAddress(cabinetId, 'standoff-property', id('73', 0), id('72', 0)),
  );
  const storage = factaNativeStorage(s, actor);
  for (let i = 0; i < documents; i++) {
    const wire = (await storage.read('notes-' + i + '.ink')).bytes;
    const parsed = JSON.parse(wire);
    assert.equal(parsed.standoff.length, marks);
    for (const [j, h] of parsed.standoff.entries()) {
      assert.equal(h.id, id('73', i * marks + j));
      assert.equal(h.segments.length, fanout);
      for (const [k, seg] of h.segments.entries()) {
        assert.equal(seg.id, id('74', (i * marks + j) * fanout + k));
        assert.deepEqual(seg.anchor, { kind: 'range', start: j * 2, end: j * 2 + 1 });
      }
    }
    sourceDigest.update(wire);
  }
  assert.equal(s.revision(), before);
  const canonical = canonicalExportFingerprint(s.db);
  const rebuildStart = now();
  s.rebuild();
  const rebuildMs = now() - rebuildStart;
  assert.deepEqual(sourcePage(s, target, 0).rows, pages[0].rows);
  assert.equal(s.revision(), before);
  assert.equal(canonicalExportFingerprint(s.db).digest, canonical.digest);
  assert.deepEqual(s.db.pragma('foreign_key_check'), []);
  assert.equal(s.db.pragma('integrity_check', { simple: true }), 'ok');
  console.log(
    JSON.stringify({
      mode,
      revision,
      documents,
      marks: documents * marks,
      fanout,
      metrics,
      writes: distribution(writes),
      physicalChanges,
      live,
      stable,
      layout,
      receipt,
      values,
      schema,
      physical,
      indexes,
      plans,
      first: samples.shift(),
      warm: distribution(samples),
      pages,
      extent,
      canonical,
      exportDigest: sourceDigest.digest('hex'),
      rebuildMs,
      integrity: true,
      memory: process.memoryUsage(),
    }),
  );
} finally {
  s?.close();
  rmSync(dir, { recursive: true, force: true });
}
