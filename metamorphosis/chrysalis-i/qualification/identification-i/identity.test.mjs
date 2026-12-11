/** Exercise selection, a blocked Knowledge admission and retry against durable stores.
 * Glossary. [Participation Session](../../../ontology/glossary.md#concept-participation-session) — one uninterrupted Profile selection.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import Database from 'better-sqlite3';
import { localFolder } from '../../host/folder.mjs';
const openLocalIdentity = async settings => (await import('../../host/local-identity.mjs')).createLocalIdentity(settings);
import { createDesktopFileService } from '../../mutable/cabinet-service.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'identification-i-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const cabinet = path.join(root, 'cabinet');
  await mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  const settings = await localFolder(path.join(root, 'settings'));
  return { cabinet, settings };
}

async function createProfile(identity, name, actorName, actorId) {
  const state = await identity.request({ op: 'identity-create', name, actorName, actorId });
  return state.profiles.at(-1);
}

test('Actor.ProfileRename preserves the Actor across durable preference changes and restart', async t => {
  const { settings } = await fixture(t);
  const first = await openLocalIdentity(settings);
  const a = await createProfile(first, 'First', 'Equal display name');
  const b = await createProfile(first, 'Second', 'Equal display name');
  assert.notEqual(a.actor.id, b.actor.id);
  const alternative = await createProfile(first, 'Alternate', undefined, a.actor.id);
  assert.equal(alternative.actor.id, a.actor.id);
  const selected = await first.request({ op: 'identity-select', profileId: a.id });
  await first.request({ op: 'identity-update', profileId: a.id, name: 'Renamed',
    preferences: { interface: 'studio/slate-palette@1', typography: 'edition/venetian@1' } });
  const restored = (await openLocalIdentity(settings)).read();
  assert.equal(restored.profileId, a.id);
  assert.notEqual(restored.participation, selected.participation);
  assert.deepEqual(restored.profiles.find(profile => profile.id === a.id), {
    ...a, name: 'Renamed', preferences: { interface: 'studio/slate-palette@1', typography: 'edition/venetian@1' },
  });
});

test('Profile.NoGrantEscalation, Participation.Reselection and Attribution boundaries at real SQLite commit', async t => {
  const { cabinet, settings } = await fixture(t);
  const identity = await openLocalIdentity(settings);
  const a = await createProfile(identity, 'First', 'First actor');
  const b = await createProfile(identity, 'Second', 'Second actor');
  const select = profile => identity.request({ op: 'identity-select', profileId: profile.id });
  const first = await select(a);
  const notices = [];
  const service = createDesktopFileService([{kind: 'cabinet', location: cabinet}], event => notices.push(event));
  const [{ id: choice }] = await service({ op: 'choices' });
  const { id: root } = await service({ op: 'activate', choice, mode: 'open' });
  t.after(() => service.releaseSession());
  const acquire = role => service({ op: 'knowledge-acquire', root, role });
  const reader = await acquire('reader');
  const writer = await acquire('writer');
  const write = (change, context, capability = writer) =>
    service({ op: 'knowledge-write', root, ticket: capability.ticket, change, ...context }, undefined, identity);
  const request = name => ({ id: randomUUID(), operationId: randomUUID(), expected: null, fields: { name } });
  const committed = request('Acknowledgement lost');
  const actorA = { participation: first.participation, origin: first.participation };
  const receipt = await write(committed, actorA);
  assert.equal(receipt.attribution.createdByActorGuid, a.actor.id);
  const second = await select(b);
  const actorB = { participation: second.participation, origin: second.participation };
  await assert.rejects(write(request('Reader cannot write'), actorB, reader), /writer capability/i);
  const recovered = await write(committed, { ...actorB, origin: first.participation });
  assert.deepEqual(recovered, receipt);
  assert.equal(notices.length, 1);
  await assert.rejects(write({ ...committed, fields: { name: 'Other fields' } }, actorB), /differs/i);
  const reselection = await select(a);
  assert.notEqual(reselection.participation, first.participation);
  await assert.rejects(write(request('Retired participation'), actorA), /participation/i);
  await assert.rejects(write(request('Retired origin'), { participation: reselection.participation, origin: first.participation }), /participation/i);
  const audit = new Database(path.join(cabinet, '.mutable', 'audit.db'), { readonly: true });
  const current = new Database(path.join(cabinet, '.mutable', 'mutable.db'), { readonly: true });
  try {
    assert.equal(audit.prepare('SELECT actorGuid FROM AuditMutation WHERE guid=?').get(committed.operationId).actorGuid, a.actor.id);
    assert.equal(current.prepare('SELECT name FROM Actor WHERE guid=?').get(a.actor.id).name, 'First actor');
    assert.equal(current.prepare('SELECT count(*) AS count FROM Entity').get().count, 1);
  } finally { audit.close(); current.close(); }
});

test('Historical lookup preserves existing non-v4 IDs and creation still requires v4', async t => {
  const { cabinet } = await fixture(t);
  openCabinetKnowledge(cabinet).close();
  const entity = 'f4729716-8403-11ee-a2c9-112233445566';
  const claim = 'f4729716-8403-11ee-a2c9-112233445567';
  const relationship = 'f4729716-8403-11ee-a2c9-112233445568';
  const db = new Database(path.join(cabinet, '.mutable', 'mutable.db'));
  try {
    db.prepare("INSERT INTO Entity(guid,name,nameKey) VALUES(?, 'Earlier Entity', 'earlier entity')").run(entity);
    db.prepare("INSERT INTO Claim(guid,typename,expression) VALUES(?, 'Trait', 'Earlier Claim')").run(claim);
    db.prepare("INSERT INTO Relationship(guid,sourceEntityGuid,targetEntityGuid,typename) VALUES(?, ?, ?, 'related')").run(relationship, entity, entity);
  } finally { db.close(); }
  const service = openCabinetKnowledge(cabinet);
  try {
    for (const [family, id] of Object.entries({ entities: entity, claims: claim, relationships: relationship }))
      assert.equal(service.inspect(family, id).record.id, id);
    assert.throws(() => service.write({ id: entity, operationId: randomUUID(), expected: null, fields: { name: 'New' } }), /stable UUID/);
  } finally { service.close(); }
});

test('Commit-time retirement rolls back the staged Actor, Entity and durable receipt', async t => {
  const { cabinet, settings } = await fixture(t);
  const identity = await openLocalIdentity(settings);
  const profile = await createProfile(identity, 'Local Profile', 'Declared scholar');
  const selected = await identity.request({ op: 'identity-select', profileId: profile.id });
  const origin = identity.captureWrite(selected.participation);
  const cabinetKnowledge = openCabinetKnowledge(cabinet);
  const operation = { id: randomUUID(), operationId: randomUUID(), expected: null, fields: { name: 'Roll back' } };
  const prepare = Database.prototype.prepare;
  let staged = false;
  try {
    Database.prototype.prepare = function (sql) {
      const statement = prepare.call(this, sql);
      if (!sql.startsWith('INSERT INTO PendingAuditMutation')) return statement;
      return { run(...args) {
        const result = statement.run(...args);
        staged = true;
        identity.close();
        return result;
      } };
    };
    assert.throws(() => cabinetKnowledge.write(operation, undefined, origin), /Participation retired/);
    assert.ok(staged);
    assert.equal(cabinetKnowledge.inspect('entities', operation.id).status, 'missing');
  } finally {
    Database.prototype.prepare = prepare;
    cabinetKnowledge.close();
  }
  const current = new Database(path.join(cabinet, '.mutable', 'mutable.db'), { readonly: true });
  try {
    assert.equal(current.prepare('SELECT count(*) AS count FROM Actor').get().count, 0);
    assert.equal(current.prepare('SELECT count(*) AS count FROM PendingAuditMutation').get().count, 0);
  } finally { current.close(); }
});

test('A colliding local declaration preserves the historical Cabinet Actor and its Entity', async t => {
  const { cabinet, settings } = await fixture(t);
  const identity = await openLocalIdentity(settings);
  const profile = await createProfile(identity, 'Local', 'Matching name');
  const selection = await identity.request({ op: 'identity-select', profileId: profile.id });
  openCabinetKnowledge(cabinet).close();

  const seed = new Database(path.join(cabinet, '.mutable', 'mutable.db'));
  const historicalEntity = randomUUID();
  try {
    seed.prepare("INSERT INTO Actor(guid,typename,name) VALUES(?,'Historical participant','Matching name')").run(profile.actor.id);
    seed.prepare("INSERT INTO Entity(guid,name,nameKey,createdByActorGuid) VALUES(?,'Preserved','preserved',?)").run(historicalEntity, profile.actor.id);
  } finally { seed.close(); }

  const knowledge = openCabinetKnowledge(cabinet);
  try {
    const origin = identity.captureWrite(selection.participation);
    assert.throws(() => knowledge.write({
      id: randomUUID(), operationId: randomUUID(), expected: null, fields: { name: 'Refused' },
    }, undefined, origin), /conflicts with an existing Cabinet Actor/);
    assert.equal(knowledge.inspect('entities', historicalEntity).record.attribution.createdByActorGuid, profile.actor.id);
    assert.equal(knowledge.search().total, 1);
  } finally { knowledge.close(); }
});
