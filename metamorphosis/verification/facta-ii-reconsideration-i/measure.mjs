/** One serial 25k comparison. Timed sections exclude setup and reporting.
 * Capture bytes on disk and encoded record lengths as separate quantities.
 * Glossary: ../../ontology/glossary.md#concept-cabinet, #term-text-gap. */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
const mode = process.argv[2];
assert(['prior', 'current'].includes(mode));
const old = mode === 'prior';
const root = resolve(old ? '../mutable-facta-ii-economy-ii' : '.');
const revision = execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
if (old) assert.equal(revision, '00892b3b5acc7a686b4040768b67377e3631400d');
const base = root + '/metamorphosis/chrysalis-i/',
  f = base + 'experiments/facta-ii/';
const { newDocument, makeBlock, relation } = await import(base + 'application/index.mjs');
const { cabinetKnowledgeTarget } = await import(base + 'media/knowledge-reference.mjs');
const { openFactaCabinet, factaAddress } = await import(f + 'store.mjs');
const { createFactaNativeResolver, factaNativeStorage } = await import(f + 'native.mjs');
const { sourcePage, sourceHeaderSql } = await import(f + 'gateway.mjs');
const { addressKey, makeRecord, integer, string, incidence, list, valueAst } = await import(
  f + 'codec.mjs'
);
const { queryText, executeQuery, rolePredicate } = await import(f + 'query.mjs');
const dir = mkdtempSync(join(tmpdir(), 'ri-local-'));
const id = (prefix, n) => prefix + '000000-0000-4000-8000-' + String(n).padStart(12, '0');
const cabinetId = id('69', 1),
  targetId = id('70', 1);
const actor = factaAddress(cabinetId, 'actor', id('71', 1)),
  target = factaAddress(cabinetId, 'entity', targetId);
const now = () => performance.now();
const samples = () => ({ times: [], median: 0 });
async function time(series, call) {
  const start = now(),
    result = await call();
  series.times.push(now() - start);
  if (series.times.length === 3) series.median = [...series.times].sort((a, b) => a - b)[1];
  return result;
}
let s;
const files = () => Object.fromEntries(readdirSync(dir).map((k) => [k, statSync(join(dir, k)).size]));
/** Snapshot allocation after a normal checkpoint. Include per-tree payload
 * for the primary fixture. Later observations need only live/free totals. */
function allocation(detail = false) {
  const live = files();
  const checkpoint = s.db.pragma('wal_checkpoint(TRUNCATE)')[0];
  assert.equal(checkpoint.busy, 0);
  const pragma = (k) => s.db.pragma(k, { simple: true });
  const page = pragma('page_size'),
    free = pragma('freelist_count');
  const trees = detail
    ? s
        .prepare(
          'SELECT name,sum(pgsize) bytes,sum(payload) payload FROM dbstat GROUP BY name ORDER BY name',
        )
        .all()
    : undefined;
  return { live, stable: files(), page, free, used: (pragma('page_count') - free) * page, trees };
}
function kinds() {
  const rows = s
    .prepare(
      'SELECT n.record_kind kind,length(CAST(r.sexp AS BLOB)) bytes,length(CAST(r.record_key AS BLOB)) logicalKey FROM facta_record r JOIN facta_node_index n USING(record_key)',
    )
    .all();
  const groups = {};
  for (const row of rows) (groups[row.kind] ??= []).push(row);
  for (const [key, items] of Object.entries(groups)) {
    const costs = items.map((r) => r.bytes).sort((a, b) => a - b),
      count = items.length,
      sum = costs.reduce((a, b) => a + b, 0);
    groups[key] = {
      count,
      sum,
      mean: sum / count,
      median: costs[Math.floor(count / 2)],
      max: costs.at(-1),
      keyBytes: items.reduce((a, r) => a + r.logicalKey, 0),
    };
  }
  return groups;
}
const output = { mode, revision, node: process.version };
try {
  s = openFactaCabinet(dir, { create: true, cabinetId });
  output.sqlite = s.db.prepare('select sqlite_version()').pluck().get();
  s.write(s.roleGrant('identification', null), [
    makeRecord(actor, 'actor', { name: string('Benchmark') }),
  ]);
  s.write(s.roleGrant('knowledge', actor), [
    makeRecord(target, 'entity', { name: string('Target'), typename: string('Person') }),
  ]);
  const resolver = createFactaNativeResolver(s, actor),
    started = now();
  for (let i = 0; i < 50; i++) {
    const seed = newDocument(id('72', i), 'x '.repeat(500));
    seed.standoff = Array.from({ length: 500 }, (_, j) => ({
      id: id('73', i * 500 + j),
      type: 'mutable/entity-reference@1',
      meta: {},
      value: cabinetKnowledgeTarget(cabinetId, 'entities', targetId),
      segments: [
        {
          id: id('74', i * 500 + j),
          block: 'text',
          anchor: { kind: 'range', start: 2 * j, end: 2 * j + 1 },
        },
      ],
    }));
    const doc = await resolver.create('notes-' + i + '.ink', { seed });
    await doc.save();
    doc.close();
  }
  output.createMs = now() - started;
  output.marks = allocation(true);
  output.kinds = kinds();
  s.close();
  s = openFactaCabinet(dir);
  const inquiryOnly = process.argv[3] === 'inquiry';
  if (!inquiryOnly) {
    const early = samples(),
      deep = samples();
    let cursor = 0,
      count = 0,
      last;
    const before = s.revision();
    // Only the candidate needs one traversal to check every logical result.
    // Economy II jumps straight to its numeric last page for the timed comparison.
    if (!old) {
      do {
        last = cursor;
        const page = sourcePage(s, target, cursor);
        for (const row of page.rows) {
          assert.equal(row.property, id('73', count));
          assert.equal(row.document, id('72', Math.floor(count / 500)));
          assert.equal(row.startGap, 2 * (count % 500));
          assert.equal(row.endGap, row.startGap + 1);
          count++;
        }
        cursor = page.next;
      } while (cursor !== null);
      assert.equal(count, 25000);
      output.visited = count;
    } else last = 833;
    for (let i = 0; i < 3; i++) {
      const first = await time(early, () => sourcePage(s, target, 0));
      const end = await time(deep, () => sourcePage(s, target, last));
      assert.equal(first.rows[0].property, id('73', 0));
      assert.equal(end.rows.length, 10);
      assert.equal(end.next, null);
      assert.equal(end.rows.at(-1).property, id('73', 24999));
      assert.equal(end.rows.at(-1).startGap, 998);
    }
    assert.equal(before, s.revision());
    const sql = sourceHeaderSql(s);
    output.pages = {
      early,
      deep,
      sql,
      plan: s
        .prepare('EXPLAIN QUERY PLAN ' + sql)
        .all(addressKey(target), old ? 24990 : last.key)
        .map((r) => r.detail),
    };
  }
  const grant = s.roleGrant('knowledge', actor),
    reader = s.roleGrant('reader', actor);
  const others = [1, 2].map((n) => factaAddress(cabinetId, 'entity', id('76', n)));
  s.write(
    grant,
    others.map((a, i) => makeRecord(a, 'entity', { name: string('Other ' + i) })),
  );
  const members = [target, ...others];
  const statements = Array.from({ length: 100 }, (_, i) =>
    makeRecord(
      factaAddress(cabinetId, 'statement', id('75', i)),
      'statement',
      { statementKind: string('claim'), expression: string('Study ' + i), value: integer(i) },
      members.map((a, j) =>
        incidence(id('77', 3 * i + j), 'participant', ['Subject', 'AccordingTo', 'Object'][j], a, j),
      ),
    ),
  );
  const pre = allocation();
  s.write(grant, statements);
  output.statements = { before: pre, after: allocation(), kind: kinds().statement, incidences: 300 };
  const query = queryText([
    list('statement-kind', 'claim'),
    rolePredicate('participant', 'Subject', target),
    list('value', 'value', { symbol: 'ge' }, valueAst(integer(97))),
  ]);
  output.query = samples();
  for (let i = 0; i < 3; i++) {
    const result = await time(output.query, () => executeQuery(s, reader, query));
    assert.deepEqual(
      result.rows.map((r) => r.local_id),
      [97, 98, 99].map((n) => id('75', n)),
    );
  }
  const diagnostic = executeQuery(s, reader, query, { explain: true });
  output.query.plan = diagnostic.plan;
  if (diagnostic.contextPlan) {
    output.query.context = diagnostic.contextPlan.map((row) => row.detail);
    assert.ok(output.query.context.some((line) => line.includes('SEARCH n USING INTEGER PRIMARY KEY')));
    assert.ok(!output.query.context.some((line) => line.includes('MATERIALIZE facta_record')));
  }
  if (!inquiryOnly) {
    const seed = newDocument(id('78', 1), 'a'.repeat(4096));
    for (let i = 1; i < 16; i++) {
      const block = 'block-' + i;
      seed.blocks.push(makeBlock(block, 'core/text@1', { text: 'a'.repeat(4096) }));
      seed.relations.push(relation('m' + i, 'owned', 'content', seed.root, seed.owner, block, i));
    }
    const key = 'edit.ink';
    let doc = await createFactaNativeResolver(s, actor).create(key, { seed });
    await doc.save();
    doc.close();
    output.initial = allocation();
    output.cold = samples();
    output.save = samples();
    output.work = [];
    output.after = [];
    for (const letter of 'XYZ') {
      const fresh = createFactaNativeResolver(s, actor);
      doc = await time(output.cold, () => fresh.open(key));
      const editor = doc.editor(doc.first),
        before = doc.work(),
        owner = s.metrics.ownerScans;
      editor.dispatch({ kind: 'replace', start: 10, end: 11, text: letter }, doc.revision);
      const afterEdit = doc.work();
      await time(output.save, () => doc.save());
      const trace = s.metrics.nativeLast;
      const work = {
        reads: doc.work().textReads - afterEdit.textReads,
        ownerScans: s.metrics.ownerScans - owner,
        changed: trace.changedRecords,
        full: trace.fullCaptures,
        inventory: trace.semanticInventories,
        edited: trace.blocks,
      };
      assert.deepEqual(work, {
        reads: 1,
        ownerScans: 0,
        changed: 2,
        full: 0,
        inventory: 0,
        edited: ['text'],
      });
      assert.equal(doc.dirty, false);
      output.work.push(work);
      doc.close();
      output.after.push(allocation());
    }
    const restored = JSON.parse((await factaNativeStorage(s, actor).read(key)).bytes);
    seed.blocks.find((b) => b.id === 'text').data.text = 'a'.repeat(10) + 'Z' + 'a'.repeat(4085);
    seed.blocks.find((b) => b.id === 'text').rev = 3;
    const byId = (rows) => new Map(rows.map((r) => [r.id, r]));
    assert.deepEqual(byId(restored.blocks), byId(seed.blocks));
    assert.deepEqual(byId(restored.relations), byId(seed.relations));
    output.text = kinds()['text-block'];
    output.currentTextConfirmed = true;
    output.tables = s.prepare("SELECT name FROM sqlite_schema WHERE type='table'").pluck().all();
  }
  console.log(JSON.stringify(output));
} finally {
  s?.close();
  rmSync(dir, { recursive: true, force: true });
}
