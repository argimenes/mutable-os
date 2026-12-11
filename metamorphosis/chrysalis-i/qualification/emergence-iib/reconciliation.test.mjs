/** Qualify historical Property confirmation through the production Cabinet authority.
 * Glossary. [Commit](../../../ontology/glossary.md#term-commit) — installation of the interpretation and its audit receipt.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import Database from 'better-sqlite3';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import { migrate } from '../../../../src/knowledge-sqlite/schema.mjs';
import { canonicalEntities } from '../../../../src/knowledge-sqlite/entities.mjs';
import { prepareReferenceInterpretationLookup } from '../../../../src/knowledge-sqlite/reference-reconciliation.mjs';

test('reference confirmation is independently attributed, conditional and recoverable', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'emergence-iib-confirm-'));
  fs.mkdirSync(path.join(root, '.mutable'));
  const store = openCabinetKnowledge(root);
  t.after(() => { store.close(); fs.rmSync(root, {recursive:true, force:true}); });
  const id = randomUUID();
  const target = store.write({ id, operationId: randomUUID(), expected: null, fields: { name: 'Candidate' } }).record;
  const actor = { id: randomUUID(), name: 'Declared researcher', createdUtc: new Date().toISOString() };
  let active = true, sourceCurrent = true;
  const participation = { actor, check() {}, checkOrigin() { if (!active) throw Error('Original participation retired'); } };
  const source = { document: randomUUID(), property: 'historical/property', lexical: randomUUID(), fingerprint: 'a'.repeat(64) };
  const change = { operationId: randomUUID(), source, target: target.target, expected: target.revision };
  const verify = () => { if (!sourceCurrent) throw Error('Source changed'); };
  const db = new Database(path.join(root, '.mutable', 'mutable.db'), {readonly:true});
  t.after(() => db.close());
  sourceCurrent = false;
  assert.throws(() => store.confirmReference(change, () => {}, participation, verify), /Source changed/);
  sourceCurrent = true;
  assert.throws(() => store.confirmReference({ ...change, expected: target.revision + 1 }, () => {}, participation, verify), /revision/i);
  assert.throws(() => store.confirmReference(change, () => {}, undefined, verify), /Actor/);
  active = false;
  assert.throws(() => store.confirmReference(change, () => {}, participation, verify), /participation/);
  assert.equal(db.prepare('SELECT count(*) FROM ReferenceReconciliation').pluck().get(), 0);
  active = true;
  const installed = store.confirmReference(change, () => {}, participation, verify);
  assert.equal(installed.association.actorGuid, actor.id);
  assert.equal(installed.association.lexical, source.lexical);
  assert.equal(installed.association.targetGuid, id);
  assert.equal(installed.committed, true);
  assert.deepEqual(store.inspect('entities', id).record, target);
  store.deliverAudit();
  active = sourceCurrent = false;
  const retried = store.confirmReference(change, () => {}, { ...participation, actor: { ...actor, id: randomUUID() } }, verify);
  assert.deepEqual(retried, { association: installed.association, committed: false });
  assert.throws(() => store.confirmReference({ ...change, expected: 99 }, () => {}, participation, verify), /retry differs/);
  assert.equal(db.prepare('SELECT count(*) FROM ReferenceReconciliation').pluck().get(), 1);
  const audit = new Database(path.join(root, '.mutable', 'audit.db'), {readonly:true});
  try {
    const event = audit.prepare("SELECT actorGuid FROM AuditEvent WHERE recordType='ReferenceReconciliation' AND mutationGuid=?").get(change.operationId);
    assert.equal(event.actorGuid, actor.id);
  } finally { audit.close(); }
});

test('an adverse source predicate admits an association from another Document', t => {
  const db = new Database(':memory:');
  t.after(() => db.close());
  migrate(db, 'mutable', {fresh: true, vaultGuid: randomUUID()});
  const actor = randomUUID(), target = randomUUID();
  db.prepare("INSERT INTO Actor(guid,typename,name) VALUES(?,'Test','Researcher')").run(actor);
  db.prepare("INSERT INTO Entity(guid,name,nameKey) VALUES(?,'Candidate','candidate')").run(target);
  const document = randomUUID(), other = randomUUID(), fingerprint = 'a'.repeat(64);
  const property = 'shared-property-id';
  const insert = db.prepare(`
    INSERT INTO ReferenceReconciliation
      (guid,documentGuid,propertyId,lexical,sourceFingerprint,targetGuid,actorGuid,confirmedUtc,operationGuid)
    VALUES (?,?,?,?,?,?,?,'2026-12-11',?)
  `);
  insert.run(randomUUID(), other, property, 'same lexical', fingerprint, target, actor, randomUUID());
  db.transaction(() => {
    for (let index = 0; index < 4096; index++)
      insert.run(randomUUID(), randomUUID(), property, 'same lexical', fingerprint, target, actor, randomUUID());
  })();
  let production;
  assert.deepEqual(prepareReferenceInterpretationLookup({ prepare(sql) {
    production = sql;
    return db.prepare(sql);
  } })({document, property, fingerprint}), []);
  const adverse = production.replace('documentGuid = ?', '? IS NOT NULL');
  assert.equal(db.prepare(adverse).all(document, property, fingerprint).length, 4097);
  const plan = sql => db.prepare('EXPLAIN QUERY PLAN ' + sql)
    .all(document, property, fingerprint).map(row => row.detail);
  assert.match(plan(production).join('\n'), /SEARCH ReferenceReconciliation USING INDEX IX_ReferenceReconciliation_Source/);
  assert.doesNotMatch(plan(adverse).join('\n'), /SEARCH ReferenceReconciliation USING INDEX IX_ReferenceReconciliation_Source/);
  t.diagnostic(JSON.stringify({canonical:plan(production), adverse:plan(adverse), unrelated:4097, falseMatches:4097}));
});

test('canonical resolution read work follows the requested identities', t => {
  const db = new Database(':memory:');
  t.after(() => db.close());
  migrate(db, 'mutable', {fresh:true,vaultGuid:randomUUID()});
  const target = randomUUID();
  const insert = db.prepare('INSERT INTO Entity(guid,name,nameKey) VALUES(?,?,?)');
  insert.run(target,'Florence','florence');
  function resolveOne() {
    let reads = 0, rows = 0;
    const driver = {
      prepare(sql) {
        const statement = db.prepare(sql);
        return {
          get(...args) {
            reads++;
            const result = statement.get(...args);
            if (result) rows++;
            return result;
          },
          all(...args) {
            reads++;
            const result = statement.all(...args);
            rows += result.length;
            return result;
          },
        };
      },
      pragma(...args) {
        reads++;
        const result = db.pragma(...args);
        rows++;
        return result;
      },
      transaction: db.transaction.bind(db),
    };
    const result = canonicalEntities(driver, {op:'resolve',ids:[target]});
    assert.equal(result.entities[0].id,target);
    return {reads,rows};
  }
  const baseline = resolveOne();
  db.transaction(() => {
    for (let index = 0; index < 4096; index++) insert.run(randomUUID(),'Peer '+index,'peer '+index);
  })();
  assert.deepEqual(resolveOne(),baseline);
  t.diagnostic(JSON.stringify({ unrelated:4096, submittedIdentities:1, ...baseline }));
});
