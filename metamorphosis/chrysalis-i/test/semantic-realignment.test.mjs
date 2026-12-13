/** Exercise Claim operations on real disposable Cabinet stores.
 * Glossary. [Claim](../../ontology/glossary.md#concept-claim) — an identified statement independent of its witnesses.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { openCabinetKnowledge } from '../host/cabinet-knowledge.mjs';

function openDisposableCabinet(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'realignment-claim-'));
  const store = openCabinetKnowledge(root);
  t.after(() => {
    store.close();
    fs.rmSync(root, { recursive: true, force: true });
  });
  return store;
}

const actor = { id: randomUUID(), name: 'Researcher', createdUtc: '2026-12-13T00:00:00.000Z' };
const participation = { actor, check() {}, checkOrigin() {} };

test('qualified Claim inquiry matches independent roles and qualifiers, without lexical or textual evidence requirements', t => {
  const store = openDisposableCabinet(t);
  const subject = store.write({ id: randomUUID(), operationId: randomUUID(), expected: null,
    fields: { name: 'Francesco Gonzaga', type: 'Concept' } }).record.target;
  const change = {
    cabinet: store.cabinet, id: randomUUID(), operationId: randomUUID(), expected: null,
    kind: 'Event', expression: 'The cardinal passed through',
    participants: [{ id: randomUUID(), role: 'Subject', target: subject }],
    qualifiers: [{ id: randomUUID(), role: 'type-of', target: subject }],
  };
  store.commitClaim(change, () => {}, participation);
  const criteria = { cabinet: store.cabinet, participants: [{ role: 'Subject', entity: subject }],
    qualifiers: [{ role: 'type-of', entity: subject }], limit: 1 };
  assert.deepEqual(store.inquireClaims(criteria).rows.map(row => row.id), [change.id]);
  assert.equal(store.inquireClaims({ ...criteria, participants: [{ role: 'From', entity: subject }] }).rows.length, 0);
  assert.equal(store.search({ term: 'Francesco Gonzaga' }, 'claims').rows.length, 0);
  assert.throws(() => store.inquireClaims({ ...criteria, participants: [{ role: 'Subject',
    entity: { ...subject, cabinet: randomUUID() } }] }), /Cabinet/);
});

test('attributed graph-first Claim edits retain identity, reject stale drafts and recover only equivalent receipts', t => {
  const store = openDisposableCabinet(t);
  const change = {
    cabinet: store.cabinet, id: randomUUID(), operationId: randomUUID(), expected: null,
    kind: null, expression: 'A disputed assertion', participants: [], qualifiers: [],
  };
  assert.equal(store.commitClaim(change, () => {}, participation).committed, true);
  const same = store.commitClaim(change, () => {}, participation);
  assert.equal(same.committed, false);
  assert.throws(() => store.commitClaim({ ...change, expression: 'Substituted' }, () => {}, participation), /differs/);
  const record = store.inspect('claims', change.id).record;
  assert.equal(record.attribution.createdByActorGuid, actor.id);
  assert.deepEqual(record.evidence, []);
  const edit = { ...change, expected: record.revision, operationId: randomUUID(), expression: 'A revised assertion' };
  assert.equal(store.commitClaim(edit, () => {}, participation).record.expression, edit.expression);
  assert.throws(() => store.commitClaim({ ...edit, operationId: randomUUID() }, () => {}, participation), /revision/i);
  assert.throws(() => store.commitClaim({ ...change, id: randomUUID(), operationId: randomUUID(), kind: 'Trait' },
    () => {}, participation), /subject.*characteristic/i);
});
