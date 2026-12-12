/** Observe III-C relational integrity through the Cabinet's migrated SQLite stores.
 * The SQL triggers in this witness exist only in disposable fixture databases.
 *
 * Glossary. [Commit](../../../ontology/glossary.md#term-commit) — atomic
 * installation of the canonical record and receipt in the current database.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import Database from 'better-sqlite3';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import { createLocalIdentity } from '../../host/local-identity.mjs';
import { localFolder } from '../../host/folder.mjs';

/** Establish one disposable migrated Cabinet and expose independent readback. */
async function openFixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'mutable-iii-c-relational-'));
  const cabinet = path.join(directory, 'Cabinet');
  const marker = path.join(cabinet, '.mutable');
  await mkdir(marker, { recursive: true });
  const identity = await createLocalIdentity(await localFolder(path.join(directory, 'settings')));
  const created = await identity.request({ op: 'identity-create', name: 'Reader', actorName: 'Scholar' });
  const selected = await identity.request({ op: 'identity-select', profileId: created.profiles[0].id });
  const participant = identity.captureWrite(selected.participation);
  const knowledge = openCabinetKnowledge(cabinet);
  const current = new Database(path.join(marker, 'mutable.db'));
  const audit = new Database(path.join(marker, 'audit.db'), { readonly: true });
  t.after(async () => {
    audit.close();
    current.close();
    knowledge.close();
    identity.close();
    await rm(directory, { recursive: true, force: true });
  });
  return { knowledge, participant, current, audit };
}

test('VerticalAttribution.RelationalRealisation verifies pending, delivered and exact-source SQLite predicates', async t => {
  const { knowledge, participant, current, audit } = await openFixture(t);
  const createId = randomUUID();
  const target = knowledge.write({ id: randomUUID(), operationId: createId, expected: null, fields: { name: 'Local target' } },
    undefined, participant).record;
  const source = { document: randomUUID(), property: 'Authored Property', lexical: randomUUID(), fingerprint: 'a'.repeat(64) };
  const request = { operationId: randomUUID(), source, expected: target.revision, target: target.target };
  const pending = current.prepare('SELECT payload FROM PendingAuditMutation WHERE guid=?');
  const delivered = audit.prepare('SELECT actorGuid, attributes FROM AuditMutation WHERE guid=?');
  const exactSource = 'SELECT * FROM ReferenceReconciliation WHERE documentGuid = ? AND propertyId = ? AND sourceFingerprint = ? ORDER BY guid';
  const lookup = current.prepare(exactSource);
  const params = [source.document, source.property, source.fingerprint];

  // A failing statement forces the existing transaction to roll back before
  // an outcome can be returned. Failure must leave no association or receipt.
  current.exec("CREATE TRIGGER refuse_receipt BEFORE INSERT ON PendingAuditMutation BEGIN SELECT RAISE(ABORT, 'qualification rollback'); END");
  assert.throws(() => knowledge.confirmReference(request, () => {}, participant, () => {}), /qualification rollback/);
  assert.deepEqual(lookup.all(...params), []);
  assert.equal(pending.get(request.operationId), undefined);
  current.exec('DROP TRIGGER refuse_receipt');

  const association = knowledge.confirmReference(request, () => {}, participant, () => {}).association;
  assert.deepEqual(lookup.all(...params), [association]);
  assert.deepEqual(lookup.all(source.document, source.property, 'b'.repeat(64)), []);
  assert.equal(association.actorGuid, participant.actor.id);
  assert.equal(association.operationGuid, request.operationId);
  const receipt = JSON.parse(pending.get(request.operationId).payload);
  assert.deepEqual(receipt.result.association, association);
  assert.equal(receipt.actorGuid, participant.actor.id);
  assert.equal(delivered.get(request.operationId), undefined);
  assert.deepEqual(JSON.parse(receipt.request).source, source);

  // Audit commits first. An interruption then leaves a recoverable duplicate
  // representation of the receipt until the outbox deletion is acknowledged.
  knowledge.deliverAudit();
  assert.equal(pending.get(request.operationId), undefined);
  const other = {
    ...request, operationId: randomUUID(), source: { ...source, property: 'Another authored Property' },
  };
  knowledge.confirmReference(other, () => {}, participant, () => {});
  assert.throws(() => knowledge.deliverAudit(() => { throw Error('audit committed; outbox removal interrupted'); }),
    /outbox removal interrupted/);
  assert.ok(pending.get(other.operationId));
  const firstDelivery = delivered.get(other.operationId);
  knowledge.deliverAudit();
  assert.deepEqual(delivered.get(other.operationId), firstDelivery);
  assert.equal(pending.get(other.operationId), undefined);
  assert.equal(audit.prepare('SELECT count(*) FROM AuditEvent WHERE mutationGuid=?').pluck().get(other.operationId), 1);
  assert.equal(delivered.get(request.operationId).actorGuid, participant.actor.id);
  assert.deepEqual(JSON.parse(delivered.get(request.operationId).attributes).receipt, receipt);

  const plan = current.prepare('EXPLAIN QUERY PLAN ' + exactSource).all(...params);
  const pendingPlan = current.prepare('EXPLAIN QUERY PLAN SELECT payload FROM PendingAuditMutation WHERE guid=?').all(request.operationId);
  const deliveredPlan = audit.prepare('EXPLAIN QUERY PLAN SELECT attributes FROM AuditMutation WHERE guid=?').all(request.operationId);
  assert.match(plan[0].detail, /IX_ReferenceReconciliation_Source.*documentGuid=\?.*propertyId=\?.*sourceFingerprint=\?/);
  assert.match(pendingPlan[0].detail, /SEARCH PendingAuditMutation .*guid=\?/);
  assert.match(deliveredPlan[0].detail, /SEARCH AuditMutation .*guid=\?/);
  assert.deepEqual(current.pragma('foreign_key_check'), []);
  assert.equal(current.pragma('foreign_keys', { simple: true }), 1);
  assert.throws(() => current.prepare(
    'INSERT INTO ReferenceReconciliation SELECT ?, documentGuid, propertyId, lexical, sourceFingerprint, targetGuid, actorGuid, confirmedUtc, revision, operationGuid FROM ReferenceReconciliation WHERE guid=?',
  ).run(randomUUID(), association.guid), /UNIQUE constraint failed: ReferenceReconciliation.operationGuid/);
  assert.throws(() => current.prepare('UPDATE ReferenceReconciliation SET actorGuid=? WHERE guid=?').run(randomUUID(), association.guid),
    /FOREIGN KEY constraint failed/);
  t.diagnostic(JSON.stringify({ exactSource: plan.map(step => step.detail),
    pendingReceipt: pendingPlan.map(step => step.detail), deliveredReceipt: deliveredPlan.map(step => step.detail),
    returned: { matchingSource: lookup.all(...params).length,
      differentGeneration: lookup.all(source.document, source.property, 'b'.repeat(64)).length,
      deliveredReceipt: Number(!!delivered.get(request.operationId)) } }));
});

test('VerticalAttribution.RelationalRealisation detects a SQL site suppressing receipt installation', async t => {
  const { knowledge, participant, current } = await openFixture(t);
  const write = name => {
    const change = { id: randomUUID(), operationId: randomUUID(), expected: null, fields: { name } };
    const result = knowledge.write(change, undefined, participant);
    return { change, result };
  };
  const readRow = current.prepare('SELECT * FROM Entity WHERE guid=?');
  const readReceipt = current.prepare('SELECT payload FROM PendingAuditMutation WHERE guid=?');
  const assertAtomic = ({ change, result }) => {
    assert.equal(result.committed, true);
    assert.ok(readRow.get(change.id));
    assert.ok(readReceipt.get(change.operationId), 'canonical row lacks its atomic receipt');
  };
  assertAtomic(write('Clean authority'));
  current.exec('CREATE TRIGGER skip_receipt BEFORE INSERT ON PendingAuditMutation BEGIN SELECT RAISE(IGNORE); END');
  assert.throws(() => assertAtomic(write('Adverse SQL control')), /canonical row lacks its atomic receipt/);
});
