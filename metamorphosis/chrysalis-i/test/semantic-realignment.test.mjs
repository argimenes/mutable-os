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

test('W09 keeps the exact historical association mark and neighbouring authored extents', async t => {
  const { interpretDocument, mediaServices } = await import('../media/convert.mjs');
  const { createResolver, memoryStorage } = await import('../application/index.mjs');
  const source = new URL('../../../vaults/imported/documents/luca-landucci_diary/1462-09-04-[a9d8331f].ink', import.meta.url);
  // The established imported copy is read-only input. Qualification can supply a disposable copy.
  if (!fs.existsSync(source)) return t.skip('The read-only historical W09 fixture is not present.');
  const bytes = fs.readFileSync(source);
  const { report, file } = await interpretDocument(bytes);
  assert.equal(report.status, 'editable', report.uncertainties.join('; '));
  const citation = file.standoff.find(header => header.id === '7da03c91-4acf-4a47-b93d-012abff2247e');
  assert.equal(citation.value, '5f38040c-5607-447b-af2b-ef62db6cc9bc');
  assert.equal(citation.type, 'mutable/relationship-reference@1');
  assert.deepEqual(citation.segments[0].anchor, { kind: 'range', start: 33, end: 49 });
  const storage = memoryStorage();
  const resolver = createResolver({ ...mediaServices(), storage });
  await storage.replace('w09.ink', null, JSON.stringify(file));
  const lease = await resolver.open('w09.ink');
  try {
    const editor = lease.editor({ owner: file.owner, id: citation.segments[0].block });
    editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'X' }, lease.revision);
    await lease.save();
  } finally { lease.close({ discard: true }); }
  const edited = JSON.parse((await storage.read('w09.ink')).bytes);
  const persisted = edited.standoff.find(header => header.id === citation.id);
  assert.deepEqual(persisted.segments[0].anchor, { kind: 'range', start: 34, end: 50 });
  assert.equal(persisted.value, citation.value);
  assert.deepEqual(persisted.meta, citation.meta);
  assert.deepEqual(edited.standoff.map(header => header.id).sort(), file.standoff.map(header => header.id).sort());
  assert.deepEqual(fs.readFileSync(source), bytes);
});

test('a native Block binding persists only an owner-qualified address and unlinks reversibly', async () => {
  const { mediaServices } = await import('../media/convert.mjs');
  const { createResolver, memoryStorage, newDocument } = await import('../application/index.mjs');
  const storage = memoryStorage();
  const resolver = createResolver({ ...mediaServices(), storage });
  const seed = newDocument(randomUUID(), 'Receiving edition.');
  const source = { scope: randomUUID(), owner: randomUUID(), block: randomUUID() };
  const id = randomUUID();
  const lease = await resolver.open('receiving.ink', { seed });
  const dispatch = (target, key, args = {}) =>
    lease.dispatch(target, key, args, { epoch: lease.epoch, revision: lease.revision });
  dispatch(lease.root, 'mutable/insert-block-binding@1', { id, source });
  const binding = { owner: seed.owner, id };
  assert.equal(lease.type(binding), 'mutable/block-binding@1');
  assert.deepEqual(lease.settings(binding), source);
  await lease.save();
  lease.close();
  const read = await storage.read('receiving.ink');
  const file = JSON.parse(read.bytes);
  const authoredPlacement = file.blocks.find(block => block.id === id);
  assert.deepEqual(authoredPlacement.data, source);
  assert.equal(authoredPlacement.text, undefined);
  assert.equal(file.standoff.length, 0);
  const reopened = await resolver.open('receiving.ink');
  assert.deepEqual(reopened.settings(binding), source);
  const invoke = (key, args = {}) => reopened.dispatch(reopened.root, key, args,
    { epoch: reopened.epoch, revision: reopened.revision });
  invoke('mutable/unlink-block-binding@1', { id });
  assert.throws(() => reopened.type(binding));
  invoke('core/undo@1');
  assert.deepEqual(reopened.settings(binding), source);
  invoke('core/redo@1');
  assert.throws(() => reopened.type(binding));
  reopened.close({ discard: true });
});

test('a native last-witness removal and an explicit derived clear conserve graph and Document ownership', async t => {
  const { mediaServices } = await import('../media/convert.mjs');
  const { createResolver, memoryStorage, newDocument } = await import('../application/index.mjs');
  const { openFoundation } = await import('../../../src/knowledge-sqlite/foundation.mjs');
  const cabinet = fs.mkdtempSync(path.join(os.tmpdir(), 'realignment-sovereignty-'));
  t.after(() => fs.rmSync(cabinet, { recursive: true, force: true }));
  const graph = openCabinetKnowledge(cabinet);
  const storage = memoryStorage(), resolver = createResolver({ ...mediaServices(), storage });
  const file = newDocument(randomUUID(), 'The witness is removable.');
  const lease = await resolver.open('witness.ink', { seed: file });
  let record, id;
  try {
    id = randomUUID();
    const change = { cabinet: graph.cabinet, id, operationId: randomUUID(), expected: null, kind: null,
      expression: 'The statement is independently authored.', participants: [], qualifiers: [] };
    graph.commitClaim(change, () => {}, participation);
    record = graph.inspect('claims', id).record;
    assert.equal(lease.revision, 0);
    const receipt = lease.semantics.dispatch({ kind: 'createProperty', owner: { kind: 'document' },
      type: 'mutable/claim-reference@1', value: record.target,
      segments: [{ block: lease.first.id, anchor: { kind: 'range', start: 0, end: 11 } }] }, lease.revision);
    await lease.save();
    assert.deepEqual(JSON.parse((await storage.read('witness.ink')).bytes).standoff[0].value, record.target);
    lease.semantics.dispatch({ kind: 'removeProperty', property: receipt.property }, lease.revision);
    await lease.save();
    assert.deepEqual(graph.inspect('claims', id).record, record);
  } finally { lease.close({ discard: true }); graph.close(); }
  const beforeClear = await storage.read('witness.ink');
  const maintenance = openFoundation({ vault: cabinet });
  try { assert.equal(maintenance.clearDerived().cleared, true); } finally { maintenance.close(); }
  const readBack = openCabinetKnowledge(cabinet);
  const reopened = await resolver.open('witness.ink');
  try {
    assert.deepEqual(readBack.inspect('claims', id).record, record);
    assert.deepEqual(await storage.read('witness.ink'), beforeClear);
    assert.equal(reopened.editor(reopened.first).read(), 'The witness is removable.');
    assert.deepEqual(JSON.parse(beforeClear.bytes).standoff, []);
  } finally { reopened.close(); readBack.close(); }
});

test('a Claim ticket admits one Cabinet and retires without leaking its authority', async t => {
  const { createDesktopFileService } = await import('../mutable/cabinet-service.mjs');
  const { localFolder } = await import('../host/folder.mjs');
  const { createLocalIdentity } = await import('../host/local-identity.mjs');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'realignment-claim-admission-'));
  const cabinet = name => path.join(temp, name);
  for (const name of ['first', 'second']) fs.mkdirSync(path.join(cabinet(name), '.mutable'), { recursive: true });
  const identity = await createLocalIdentity(await localFolder(cabinet('settings')));
  const created = await identity.request({ op: 'identity-create', name: 'Reader', actorName: 'Scholar' });
  const active = await identity.request({ op: 'identity-select', profileId: created.profiles[0].id });
  const notices = [];
  const files = createDesktopFileService(['first', 'second'].map(name => (
    { kind: 'cabinet', location: cabinet(name) })), notice => notices.push(notice));
  t.after(() => { files.releaseSession(); identity.close(); fs.rmSync(temp, { recursive: true, force: true }); });
  const call = (op, body) => files({ op, ...body }, undefined, identity);
  const choices = await call('choices');
  const activate = async name => (await call('activate', {
    choice: choices.find(choice => choice.name === name).id, mode: 'open',
  })).id;
  const first = await activate('first'), second = await activate('second');
  const acquire = (root, role) => call('knowledge-acquire', { root, role });
  const read = await acquire(first, 'reader'), entity = await acquire(first, 'writer');
  const admitted = await acquire(first, 'claim-writer'), other = await acquire(second, 'claim-writer');
  assert.notEqual(other.cabinet, admitted.cabinet);
  const request = {
    root: first, ticket: admitted.ticket, participation: active.participation, origin: active.participation,
    change: { cabinet: admitted.cabinet, id: randomUUID(), operationId: randomUUID(), expected: null,
      kind: null, expression: 'First Cabinet', participants: [], qualifiers: [] },
  };
  const commit = patch => call('knowledge-commit-claim', { ...request, ...patch });
  await assert.rejects(commit({ ticket: read.ticket }), /writer capability/);
  await assert.rejects(commit({ ticket: entity.ticket }), /writer capability/);
  await assert.rejects(commit({ root: second, ticket: other.ticket }), /active Cabinet/);
  const firstRecord = await commit({});
  const secondRecord = await commit({ root: second, ticket: other.ticket,
    change: { ...request.change, cabinet: other.cabinet, operationId: randomUUID(), expression: 'Second Cabinet' } });
  assert.equal(firstRecord.id, secondRecord.id);
  assert.notEqual(firstRecord.target.cabinet, secondRecord.target.cabinet);
  const foreign = await call('knowledge-inspect', { root: first, ticket: read.ticket,
    kind: 'claims', recordId: secondRecord.id, cabinet: other.cabinet });
  assert.equal(foreign.status, 'unavailable');
  assert.deepEqual(await commit({}), firstRecord);
  assert.equal(notices.filter(notice => notice.kind === 'claims').length, 2);
  await call('knowledge-release', { root: first, ticket: admitted.ticket });
  await assert.rejects(commit({}), /capability retired/);
});
