/** Differential witness for Entity search admission across real native publication.
 * Glossary: [Cabinet](../../ontology/glossary.md#concept-cabinet),
 * [revision](../../ontology/glossary.md#term-revision) — owner observation basis.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import Database from 'better-sqlite3';
import { randomUUID } from 'node:crypto';
import { migrate } from '../../../src/knowledge-sqlite/schema.mjs';
import { canonicalEntityPage } from '../../../src/knowledge-sqlite/cardex-query.mjs';
import { sqlRevision } from '../../../src/knowledge-sqlite/reconcile.mjs';
import { prepareNativeDocumentDelta } from '../host/native-index-projection.mjs';
import { commitNativeDocumentDelta } from '../../../src/knowledge-sqlite/native-block-index.mjs';
import { newDocument } from '../application/profile.mts';
import { mediaServices } from '../media/convert.mjs';

test('native index publication does not invalidate an unchanged canonical Entity observation', () => {
  const db = new Database(':memory:');
  try {
    const { vaultGuid: cabinet } = migrate(db, 'mutable', { fresh: true });
    const request = { connection: 'witness', term: 'unmatched author', field: 'name-or-alias', match: 'contains', sort: 'name', limit: 10 };
    const page = canonicalEntityPage(db, request);
    assert.equal(page.total, 0);
    const prior = sqlRevision(db);
    const image = newDocument(randomUUID(), 'Unrelated native saved wording');
    const plan = prepareNativeDocumentDelta(db, { image, key: 'Other.ink', token: 'generation-1', cabinet }, mediaServices().registry);
    commitNativeDocumentDelta(db, plan, () => {});
    assert.equal(db.prepare('SELECT generation FROM NativeStandoffSource').get().generation, 'generation-1');
    assert.notEqual(sqlRevision(db), prior);
    console.log(JSON.stringify({ beforeDatabase: prior, afterDatabase: sqlRevision(db), actualNativeGeneration: 'generation-1' }));
    const admitted = canonicalEntityPage(db, { ...request, limit: 100, rankOnly: true, members: [], consistency: page.consistency });
    assert.equal(admitted.consistency, page.consistency);
    assert.equal(admitted.total, 0);
  } finally { db.close(); }
});

/** Through the actual Cabinet owner and ledger, distinguish unchanged, changed
 * but nonmatching, and matching evidence. The separate fixture connection
 * simulates an imported alias committed before the original writer reservation. */
test('observed-zero creation is admitted under the same write reservation and immutable receipt', async t => {
  const { mkdtempSync, mkdirSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { openCabinetKnowledge } = await import('../host/cabinet-knowledge.mjs');
  const { readEntitySearchRevision } = await import('../../../src/knowledge-sqlite/cardex-query.mjs');
  const folder = mkdtempSync(join(tmpdir(), 'semantic-invalidation-'));
  mkdirSync(join(folder, '.mutable'));
  let store = openCabinetKnowledge(folder);
  const file = join(folder, '.mutable', 'mutable.db');
  const db = new Database(file);
  t.after(() => { if(db.open)db.close(); store.close(); rmSync(folder, { recursive: true, force: true }); });
  const actor = { id: randomUUID(), name: 'Fixture author', createdUtc: '2026-12-23T00:00:00.000Z' };
  const participation = { actor, check() {}, checkOrigin() {} };
  const revision = () => readEntitySearchRevision(db);
  const query = term => store.search({ term, limit: 10, canonical: { field: 'name-or-alias', match: 'contains' } });
  const write = request => store.write(request, () => {}, participation);
  const create = name => ({ id: randomUUID(), operationId: randomUUID(), expected: null, fields: { name } });
  const zeroRequest = term => {
    const page = query(term);
    assert.equal(page.total, 0);
    assert.ok(page.zeroObservation);
    return { ...create(term), zeroObservation: { term, proof: page.zeroObservation } };
  };
  const initial = zeroRequest('unrelated publication');
  const beforeIndex = revision();
  const image = newDocument(randomUUID(), 'Distinct saved Document');
  const plan = prepareNativeDocumentDelta(db, { image, key: 'Other.ink', token: 'generation-2', cabinet: store.cabinet }, mediaServices().registry);
  store.commitNativeDocumentDelta(plan, () => {});
  assert.equal(db.prepare('SELECT generation FROM NativeStandoffSource').get().generation, 'generation-2');
  assert.equal(revision(), beforeIndex);
  // During the authentic ledger's admission callbacks, a separate SQLite
  // writer cannot acquire the same reservation. No data is installed by this
  // probe, including callbacks before the owner begins its transaction.
  db.pragma('busy_timeout = 0');
  let reserved = false;
  const competingWriter = db.transaction(() => {});
  const checkReservation = () => {
    try { competingWriter.immediate(); }
    catch(error) { if(error.code!=='SQLITE_BUSY')throw error; reserved=true; }
  };
  assert.equal(store.write(initial,checkReservation,participation).record.id, initial.id);
  assert.ok(reserved, 'Actual canonical transaction excluded a competing writer');
  const beforeReplay = revision();
  assert.equal(write({id:initial.id,operationId:randomUUID(),expected:0,fields:{name:initial.fields.name}}).committed,false);
  assert.equal(write(initial).committed, false);
  assert.equal(revision(), beforeReplay);
  const claim = { cabinet:store.cabinet, id:randomUUID(), operationId:randomUUID(), expected:null,
    kind:null, expression:'Independent claim', participants:[], qualifiers:[] };
  store.commitClaim(claim, () => {}, participation);
  store.deliverAudit();
  assert.equal(revision(), beforeReplay);
  const nonmatching = zeroRequest('unmatched expression');
  const other = write(create('Different wording')).record;
  assert.notEqual(revision(), beforeReplay);
  assert.equal(write(nonmatching).record.id, nonmatching.id);
  const matching = zeroRequest('future alias');
  const alias = randomUUID();
  const beforeAlias = revision();
  db.prepare('INSERT INTO EntityAlias(guid,entityGuid,alias,aliasKey,origin) VALUES(?,?,?,?,?)').run(alias,other.id,'Future Alias','future alias','imported');
  assert.notEqual(revision(), beforeAlias);
  assert.throws(() => write(matching), { code: 'changed' });
  assert.equal(query('future alias').rows[0].id, other.id);
  assert.equal(db.prepare('SELECT count(*) FROM Entity WHERE guid=?').pluck().get(matching.id), 0);
  // No global uniqueness rule. Independent forced creation remains eligible.
  assert.equal(write(create('future alias')).record.name,'future alias');
  const falseProof = zeroRequest('another zero');
  assert.throws(() => write({...falseProof, fields:{name:'future alias'}, zeroObservation:{...falseProof.zeroObservation,term:'future alias'}}), {code:'changed'});
  const beforeRollback=revision();
  assert.throws(() => db.transaction(() => {
    db.prepare('UPDATE Entity SET name=?,nameKey=? WHERE guid=?').run('Rollback','rollback',other.id);
    throw Error('rollback');
  })(), /rollback/);
  assert.equal(revision(), beforeRollback);
  db.prepare('UPDATE Entity SET name=name WHERE guid=?').run(other.id);
  db.prepare('INSERT INTO EntityAlias(guid,entityGuid,alias,aliasKey,origin) VALUES(?,?,?,?,?)').run(randomUUID(),other.id,'observed','observed','observed');
  assert.equal(revision(), beforeRollback);
  const restartZero = zeroRequest('retired opener');
  store.deliverAudit();store.close();store=openCabinetKnowledge(folder);
  assert.equal(revision(), beforeRollback);
  assert.equal(write(initial).committed,false);
  assert.throws(() => write(restartZero), {code:'changed'});
  console.log(JSON.stringify({actualGeneration:'generation-2',beforeIndex,beforeReplay,beforeAlias,beforeRollback,afterRestart:revision()}));
});

/** Existing schema content survives additive migration, current active/deleted
 * membership and alias/order projection changes advance its durable basis. */
test('Entity revision migration is additive and covers returned fields and alias eligibility', async () => {
  const { migrations } = await import('../../../src/knowledge-sqlite/schema.mjs');
  const { readEntitySearchRevision } = await import('../../../src/knowledge-sqlite/cardex-query.mjs');
  const db = new Database(':memory:');
  try {
    migrate(db,'mutable',{fresh:true,steps:migrations.mutable.slice(0,-1)});
    db.exec("INSERT INTO Entity(guid,name,nameKey) VALUES('old','Old','old')");
    migrate(db,'mutable');
    assert.equal(readEntitySearchRevision(db),'0');
    const page=canonicalEntityPage(db,{connection:'migration',term:'Old',field:'name-or-alias',match:'contains',sort:'name',limit:10});
    assert.equal(page.rows[0].id,'old');
    db.exec("UPDATE Entity SET createdUtc='2024-01-01T00:00:00.000Z' WHERE guid='old'");
    assert.equal(readEntitySearchRevision(db),'1');
    db.exec("UPDATE Entity SET deletedUtc='2024-01-02T00:00:00.000Z' WHERE guid='old'");
    db.exec("UPDATE Entity SET deletedUtc=NULL WHERE guid='old'");
    assert.equal(readEntitySearchRevision(db),'3');
    const observed=page.consistency;
    const rank=canonicalEntityPage(db,{connection:'migration',term:'Old',field:'name-or-alias',match:'contains',sort:'name',limit:100,rankOnly:true,members:['old'],consistency:observed,reassess:true});
    assert.equal(rank.ranks[0].name,'Old');assert.notEqual(rank.consistency,observed);
    assert.throws(()=>canonicalEntityPage(db,{connection:'different',term:'Old',field:'name-or-alias',match:'contains',sort:'name',limit:100,rankOnly:true,members:['old'],consistency:observed,reassess:true}),{code:'changed'});
  } finally {db.close();}
});
