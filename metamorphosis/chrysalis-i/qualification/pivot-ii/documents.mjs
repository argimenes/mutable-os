/** One disposable projection witness using the actual migrated index declarations.
 * Glossary. A [Document](../../../ontology/glossary.md#concept-document) can
 * have many matching marks. A [bounded step](../../../ontology/glossary.md#term-bounded-work)
 * charges physical candidates, including those later rejected. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Database from 'better-sqlite3';
import { documentSeeks, readSavedDocuments } from '../../../../src/knowledge-sqlite/saved-entity-documents.mjs';
import { nativeProjectionProfile } from '../../../../src/knowledge-sqlite/native-block-index.mjs';

const db = new Database(':memory:');
const migration = file => readFileSync(new URL('../../../../src/knowledge-sqlite/migrations/mutable/' + file, import.meta.url), 'utf8');
// Only the columns relevant to the two joins and physical ordering are needed.
db.exec(migration('0017-native-standoff-source.sql'));
db.exec(`ALTER TABLE NativeStandoffSource ADD COLUMN profile INTEGER;
  CREATE TABLE Resource(guid TEXT UNIQUE, path TEXT, title TEXT, typename TEXT, indexStatus TEXT) STRICT;
  CREATE TABLE StandoffProperty(id INTEGER PRIMARY KEY, targetEntityGuid TEXT, resourceGuid TEXT,
    logicalGuid TEXT NOT NULL, typename TEXT, isDeleted INTEGER, resolution TEXT, isRetired INTEGER) STRICT;`);
db.exec(migration('0010-cardex-soft-delete.sql').match(/CREATE INDEX IX_Standoff_Entity_Document_Logical[^;]+;/)[0]);
const plans = {};
for (const [name, sql] of Object.entries(documentSeeks)) {
  const args = Array(sql.match(/\?/g).length).fill('a');
  const rows = db.prepare('EXPLAIN QUERY PLAN ' + sql).all(...args);
  assert.equal(rows.length, 1);
  plans[name] = rows[0].detail;
  assert.match(plans[name], /^SEARCH .*USING (COVERING )?INDEX IX_/);
}
assert.match(plans.tie, /rowid>\?/);
assert.match(plans.mark, /logicalGuid>\?/);
assert.match(plans.resource, /resourceGuid>\?/);
assert.match(plans.next, /document>\?/);

for (const document of ['a', 'b']) {
  db.prepare("INSERT INTO NativeStandoffSource VALUES(?,?,'1',NULL,0,?)").run(document,document,nativeProjectionProfile);
  const insert = db.prepare(`INSERT INTO NativeStandoffProperty
    (document,property,typename,sourceOrder,isEntityReference,targetEntityGuid,original)
    VALUES(?,?,'mutable/entity-reference@1',0,1,'artist','{}')`);
  for (let mark = 0; mark < 31; mark++) insert.run(document,String(mark));
}
db.exec("INSERT INTO Resource VALUES('a','a','Letter','document-block','complete')");
const insert = db.prepare("INSERT INTO StandoffProperty VALUES(?,'artist','a','same','codex/entity-reference',0,'direct',?)");
// Two native candidates followed by thirty rejected extents fill the first step.
// The next 32 are all rejected. The first eligible extent shares the same key.
for (let id = 1; id <= 63; id++) insert.run(9007199254740992n + BigInt(id), Number(id !== 63));

const scope = { cabinet:'test', reader:'active', entity:'artist' };
const coverage = { incomplete:false, gap: document => document === 'b' };
const step = after => readSavedDocuments(db, { ...scope, after }, coverage);
const first = step();
assert.deepEqual(first.rows.map(row => [row.kind,row.document]), [['native','a']]);
assert.equal(first.coverage,'partial');
for (const change of [{reader:'reopened'}, {cabinet:'other'}, {entity:'other'}])
  assert.throws(() => readSavedDocuments(db, { ...scope, ...change, after:first.next }, coverage), /Different/);
const middle = step(first.next);
assert.deepEqual(middle.rows, []);
assert.equal(middle.coverage,'partial');
const ties = [first,middle].map(page => JSON.parse(Buffer.from(page.next,'base64url')).tie);
assert.deepEqual(ties, ['9007199254741022','9007199254741054']);
const last = step(middle.next);
assert.deepEqual(last.rows.map(row => [row.kind,row.document]), [['historical','a']]);
assert.equal(last.next,null);
assert.equal(last.coverage,'partial');
console.log(JSON.stringify({ sqlite:db.prepare('SELECT sqlite_version()').pluck().get(), plans, ties,
  steps:[first,middle,last].map(({rows,coverage,next}) => ({rows,coverage,more:!!next})), scopeRefusals:3 }, null, 2));
db.close();
