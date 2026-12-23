/** Focused actual Cabinet discriminators for the approved Entity nexus.
 * Glossary: ../../ontology/glossary.md#concept-entity, #concept-trait, #concept-claim.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import Database from 'better-sqlite3';
import { openCabinetKnowledge } from '../host/cabinet-knowledge.mjs';
import { canonicalInquiryDefinition } from '../../../src/knowledge-sqlite/persistent-inquiry.mjs';

function cabinet(t) {
  const root = mkdtempSync(join(tmpdir(), 'cardex-nexus-'));
  const store = openCabinetKnowledge(root);
  t.after(() => { store.close(); rmSync(root, { recursive: true, force: true }); });
  const entity = (name, type = 'Concept') => store.write({ id: randomUUID(), operationId: randomUUID(),
    expected: null, fields: { name, type } }).record;
  return { root, store, entity };
}
const actor = { id: randomUUID(), name: 'Researcher', createdUtc: '2026-12-13T00:00:00.000Z' };
const participation = { actor, check() {}, checkOrigin() {} };
const incidence = (role, record) => ({ id: randomUUID(), role, target: record.target });

test('native All status, exact eligible kind and unknown date ordering share the recorded predicate', t => {
  const { root, store, entity } = cabinet(t);
  const first = entity('Painter'), second = entity('Painter retired'), other = entity('Painter person', 'Person');
  const db = new Database(join(root, '.mutable', 'mutable.db'));
  try {
    db.prepare('UPDATE Entity SET deletedUtc=?,createdUtc=NULL WHERE guid=?').run('2026-12-20T00:00:00.000Z', second.id);
  } finally { db.close(); }
  for (const direction of ['asc', 'desc']) {
    const page = store.search({ term: 'Painter', status: 'all', orderBy: 'created', direction, eligibleKind: 'Concept' });
    assert.deepEqual(page.rows.map(r => r.id), [first.id, second.id]);
    assert.equal(page.rows[1].addedUtc, null);
  }
  assert.deepEqual(store.search({ status: 'deleted' }).rows.map(r => r.id), [second.id]);
  assert.equal(store.search({ status: 'active' }).total, 2);
  assert.equal(store.search({ eligibleKind: 'Time' }).total, 0);
  assert.equal(JSON.parse(canonicalInquiryDefinition({ profile: 'native-entity-search@2', term: 'Painter', status: 'all' })).status, 'all');
  assert.equal(JSON.parse(canonicalInquiryDefinition({ profile: 'native-entity-search@1', term: 'Painter', deleted: false })).deleted, false);
});

test('Trait shared Subject and distinct attributed statement preserve independently meaningful identities', t => {
  const { store, entity } = cabinet(t);
  const leo = entity('Leonardo', 'Person'), peer = entity('Peer', 'Person');
  const painter = entity('Painter'), luca = entity('Luca'), another = entity('Another witness');
  const original = { cabinet: store.cabinet, id: randomUUID(), operationId: randomUUID(), expected: null,
    kind: 'Trait', expression: 'Painter', participants: [incidence('Subject', leo), incidence('AccordingTo', luca)],
    qualifiers: [incidence('type-of', painter)] };
  const other = { ...original, id: randomUUID(), operationId: randomUUID(),
    participants: [incidence('Subject', peer), incidence('AccordingTo', another)], qualifiers: [incidence('type-of', painter)] };
  store.commitClaim(original, () => {}, participation);
  store.commitClaim(other, () => {}, participation);
  const roles = [{ family: 'participant', role: 'Subject', entity: leo.target },
    { family: 'participant', role: 'AccordingTo', entity: luca.target }];
  assert.deepEqual(store.cardexRead({ kind: 'claims', claimKind: 'Trait', roles, expression: 'Painter' }).rows.map(r => r.id), [original.id]);
  const current = store.inspect('claims', original.id).record;
  const shared = { ...original, expected: current.revision, operationId: randomUUID(),
    participants: [...original.participants, incidence('Subject', peer)] };
  store.commitClaim(shared, () => {}, participation);
  assert.equal(store.cardexRead({ kind: 'connected', family: 'traits', entity: peer.target }).rows.length, 2);
  assert.equal(store.cardexRead({ kind: 'connected', family: 'claims', entity: peer.target }).rows.length, 0);
  assert.deepEqual(store.inspect('claims', original.id).record.participants.map(r => r.incidence.guid).sort(), shared.participants.map(r => r.id).sort());
  assert.equal(store.inspect('claims', other.id).record.revision, 0);
});
