/** Witness native Standoff enrolment, independent enrichment and explicit saved
 * maintenance through real Cabinet tickets and acknowledged native files.
 *
 * Glossary
 * [Standoff Property](../../ontology/glossary.md#concept-standoff-property) — a persisted mark within one authored Document.
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — the scope of the native files and independent Graph writer.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { createResolver } from '../application/index.mjs';
import { mediaServices } from '../media/convert.mjs';
import { createDesktopFileService } from '../mutable/cabinet-service.mjs';
import { localFolder } from '../host/folder.mjs';
import { createLocalIdentity } from '../host/local-identity.mjs';

/** Establish two same-file-path consumers through the ordinary Cabinet broker.
 * The test controls only the temporary source and explicit user commands. */
async function standoffFixture(t) {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'cardex-standoff-'));
  const root = path.join(temp, 'Cabinet');
  await fs.mkdir(path.join(root, '.mutable'), { recursive: true });
  const storage = await localFolder(root);
  const resolver = createResolver({ ...mediaServices(), storage });
  const identity = await createLocalIdentity(await localFolder(path.join(temp, 'settings')));
  const created = await identity.request({ op: 'identity-create', name: 'Reviewer', actorName: 'Recorder' });
  const { participation } = await identity.request({ op: 'identity-select', profileId: created.profiles[0].id });
  const files = createDesktopFileService([{ kind: 'cabinet', location: root }]);
  t.after(async () => { files.releaseSession(); identity.close(); await fs.rm(temp, { recursive: true, force: true }); });
  const call = (op, args = {}) => files({ op, ...args }, undefined, identity);
  const [choice] = await call('choices');
  const { id: activation } = await call('activate', { choice: choice.id, mode: 'open' });
  const acquire = role => call('knowledge-acquire', { root: activation, role });
  const reader = await acquire('reader');
  const graphArgs = { root: activation, cabinet: reader.cabinet };
  const read = query => call('knowledge-standoff-read', { ...graphArgs, ticket: reader.ticket, query });
  const writer = await acquire('standoff-writer');
  const write = (change, ticket = writer.ticket) => call('knowledge-standoff-write',
    { ...graphArgs, ticket, participation, origin: participation, change });
  const refresh = (id, binding) => call('knowledge-standoff-refresh',
    { ...graphArgs, ticket: writer.ticket, markId: id, binding });
  const entities = await acquire('writer');
  const claims = await acquire('claim-writer');
  const entity = name => call('knowledge-write', { ...graphArgs, ticket: entities.ticket, participation,
    change: { id: randomUUID(), operationId: randomUUID(), expected: null, fields: { name, type: 'Concept' } } });
  const claim = expression => call('knowledge-commit-claim', { ...graphArgs, ticket: claims.ticket, participation,
    change: { cabinet: reader.cabinet, id: randomUUID(), operationId: randomUUID(), expected: null, kind: null,
      expression, participants: [], qualifiers: [] } });
  const save = async lease => {
    await lease.save();
    const file = await storage.read(lease.key);
    return { binding: { key: lease.key, activation, document: lease.owner, token: file.token },
      file: JSON.parse(file.bytes) };
  };
  const retireWriter = () => call('knowledge-release', { root: activation, ticket: writer.ticket });
  return { resolver, root, storage, read, write, refresh, entity, claim, reader, save,
    retireWriter, freshWriter: () => acquire('standoff-writer') };
}

test('stock authorities conserve the enrolled mark and its distinct interpretations when the occurrence is withdrawn', async t => {
  const f = await standoffFixture(t);
  const source = await f.resolver.create('Source.ink', { text: 'One authored witness.' });
  t.after(() => source.close({ discard: true }));
  const original = await f.entity('Original meaning');
  const other = await f.entity('Other meaning');
  const addMark = target => source.semantics.dispatch({
    kind: 'createProperty', type: 'mutable/entity-reference@1', owner: { kind: 'document' },
    value: target, segments: [{ block: source.first.id, anchor: { kind: 'range', start: 0, end: 3 } }],
  }, source.revision);
  const first = addMark(original.target);
  addMark(other.target);
  const saved = await f.save(source);
  const [firstWire, secondWire] = saved.file.standoff;
  const bySource = property => f.read({ kind: 'source', document: source.owner, property });
  assert.equal(await bySource(firstWire.id), null);
  const enrol = { kind: 'enrol', operationId: randomUUID(), binding: saved.binding, property: firstWire.id };
  await assert.rejects(f.write(enrol, f.reader.ticket), /writer/i);
  await assert.rejects(f.write({ ...enrol, binding: { ...saved.binding, document: randomUUID() } }), /identity|source/i);
  const { id } = await f.write(enrol);
  assert.deepEqual(await f.write(enrol), { id });
  assert.equal((await f.write({ ...enrol, operationId: randomUUID() })).id, id);
  assert.equal(await bySource(secondWire.id), null);
  const enrolled = await bySource(firstWire.id);
  assert.equal(enrolled.id, id);
  assert.equal(enrolled.source.property, firstWire.id);

  const peerMark = await f.write({ ...enrol, operationId: randomUUID(), property: secondWire.id });
  const [a, b] = [await f.claim('Interpretation A'), await f.claim('Contrary interpretation B')];
  const add = (markId, target) => f.write({ kind: 'associate', operationId: randomUUID(), markId, target, role: 'interprets', expected: null });
  const aLink = await add(id, a.target);
  const bLink = await add(id, b.target);
  const peerLink = await add(peerMark.id, original.target);
  const amend = { kind: 'associate', operationId: randomUUID(), markId: id, associationId: aLink.id,
    expected: 0, target: a.target, role: 'comments-on' };
  assert.deepEqual(await f.write(amend), await f.write(amend));
  await assert.rejects(f.write({ ...amend, operationId: randomUUID() }), /revision/i);
  const beforeWithdrawal = await bySource(firstWire.id);
  assert.deepEqual(beforeWithdrawal.associations.map(row => row.id).sort(), [aLink.id, bLink.id].sort());
  for (const [mode, match] of [['authored-target', id], ['enrichment-target', peerMark.id]]) {
    const page = await f.read({ kind: 'inverse', mode, target: original.target, limit: 1 });
    assert.deepEqual(page.rows.map(row => row.id), [match]);
    assert.equal(page.coverage, 'enrolled-only');
  }
  assert.equal((await f.storage.read(source.key)).token, saved.binding.token);

  source.editor(source.first).dispatch({ kind: 'replace', start: 1, end: 1, text: 'X' }, source.revision);
  source.semantics.dispatch({ kind: 'updateProperty', property: first.property, value: other.target }, source.revision);
  const rebased = await f.save(source);
  await assert.rejects(f.write({ ...enrol, operationId: randomUUID() }), /saved source|generation|changed|reopen/i);
  assert.equal((await f.refresh(id, rebased.binding)).status, 'verified-saved');
  assert.equal((await bySource(firstWire.id)).source.authoredEntity, other.id);
  assert.deepEqual((await f.read({ kind: 'inverse', mode: 'authored-target', target: original.target, limit: 1 })).rows, []);
  const parked = path.join(f.root, 'Parked.ink');
  await fs.rename(path.join(f.root, source.key), parked);
  assert.equal((await f.refresh(id)).status, 'unavailable');
  await fs.rename(parked, path.join(f.root, source.key));
  assert.equal((await f.refresh(id)).status, 'verified-saved');

  source.semantics.dispatch({ kind: 'removeProperty', property: first.property }, source.revision);
  const withdrawn = await f.save(source);
  assert.equal((await f.refresh(id, withdrawn.binding)).status, 'withdrawn');
  source.close();
  await fs.rename(path.join(f.root, source.key), path.join(f.root, 'Renamed.ink'));
  const reopened = await f.resolver.open('Renamed.ink');
  assert.equal(reopened.semantics.properties().length, 1);
  const renamedBinding = { ...withdrawn.binding, key: 'Renamed.ink' };
  assert.equal((await f.refresh(id, renamedBinding)).status, 'withdrawn');
  reopened.close();
  const surviving = await bySource(firstWire.id);
  assert.equal(surviving.source.observed, 'withdrawn');
  assert.equal(surviving.id, id);
  assert.equal(surviving.source.key, 'Renamed.ink');
  assert.deepEqual(surviving.associations, beforeWithdrawal.associations);
  assert.equal((await bySource(secondWire.id)).associations[0].id, peerLink.id);
  await f.write({ kind: 'withdraw', operationId: randomUUID(), markId: id, associationId: aLink.id, expected: 1 });
  assert.deepEqual((await bySource(firstWire.id)).associations.map(row => row.id), [bLink.id]);
  assert.deepEqual((await f.read({ kind: 'inverse', mode: 'enrichment-target', target: a.target, limit: 1 })).rows, []);
  assert.equal((await f.read({ kind: 'inverse', mode: 'enrichment-target', target: b.target, limit: 1 })).rows[0].id, id);

  await f.retireWriter();
  await assert.rejects(f.write(amend), /capability retired/);
  const recovered = await f.freshWriter();
  assert.deepEqual(await f.write(amend, recovered.ticket), { id: aLink.id });
  assert.deepEqual((await bySource(firstWire.id)).associations.map(row => row.id), [bLink.id]);
});

/** The native wire contract is shared by read-only views and persisted
 * copies. A copied mark starts a new source identity even if each Document
 * allocates the same local numeric handle. */
test('native source peers share authored identity while an independent copy enrols separately', async t => {
  const f = await standoffFixture(t);
  const { captureBlockCopy, blockCopyReaderForLease, commitBlockCopy } = await import('../extensions/edition.mts');
  const original = await f.resolver.create('Original.ink', { text: 'One preserved text.' });
  const receiver = await f.resolver.create('Receiver.ink', { text: 'Receiving text.' });
  t.after(() => { original.close({ discard: true }); receiver.close({ discard: true }); });
  const entity = await f.entity('Continuing referent');
  const { property } = original.semantics.dispatch({
    kind: 'createProperty', type: 'mutable/entity-reference@1', owner: { kind: 'document' },
    value: entity.target,
    segments: [{ block: original.first.id, anchor: { kind: 'range', start: 0, end: 3 } }],
  }, original.revision);
  const originalSaved = await f.save(original);
  const peer = await f.resolver.openReadOnlyResource(original.key, original.first);
  t.after(() => peer.close());
  const propertyId = original.semantics.authoredId(property);
  assert.equal(peer.semantics.authoredId(property), propertyId);
  assert.equal(peer.semantics.handleForAuthoredId(propertyId), property);
  const originalMark = await f.write({ kind: 'enrol', operationId: randomUUID(),
    binding: originalSaved.binding, property: propertyId });
  const chapter = await f.claim('Source-only enrichment');
  await f.write({ kind: 'associate', operationId: randomUUID(), markId: originalMark.id,
    target: chapter.target, role: 'interprets', expected: null });

  commitBlockCopy(receiver, captureBlockCopy(blockCopyReaderForLease(peer), original.first));
  const duplicate = await f.save(receiver);
  const [copy] = duplicate.file.standoff;
  assert.deepEqual(copy.value, entity.target);
  assert.equal(await f.read({ kind: 'source', document: receiver.owner, property: copy.id }), null);
  const copyMark = await f.write({ kind: 'enrol', operationId: randomUUID(),
    binding: duplicate.binding, property: copy.id });
  assert.notEqual(copyMark.id, originalMark.id);
  assert.deepEqual((await f.read({ kind: 'record', id: copyMark.id })).associations, []);
  assert.equal((await f.read({ kind: 'record', id: originalMark.id })).associations.length, 1);
  receiver.close();
  const reopened = await f.resolver.open('Receiver.ink');
  try { assert.equal(reopened.semantics.authoredId(reopened.semantics.properties()[0].id), copy.id); }
  finally { reopened.close(); }
});

/** Verify indexed page separation with many other enrolled marks. The count
 * is driven by the real host writer; the query plan provides a separate
 * structural witness that page lookup begins from the queried identity. */
test('inverse pages hold the exact matching set while unrelated enrolled work grows', async t => {
  const f = await standoffFixture(t);
  const { default: Database } = await import('better-sqlite3');
  const source = await f.resolver.create('Population.ink', { text: 'Scope.' });
  t.after(() => source.close({ discard: true }));
  const wanted = await f.entity('Same label');
  const unrelated = await f.entity('Same label');
  const make = target => source.semantics.dispatch({
    kind: 'createProperty', type: 'mutable/entity-reference@1', owner: { kind: 'document' },
    value: target, segments: [{ block: source.first.id, anchor: { kind: 'range', start: 0, end: 3 } }],
  }, source.revision).property;
  const matching = [make(wanted.target), make(wanted.target), make(wanted.target)];
  make(wanted.target); // Unenrolled control.
  async function enrol(handles) {
    const { binding } = await f.save(source);
    return Promise.all(handles.map(property => f.write({ kind: 'enrol', operationId: randomUUID(),
      binding, property: source.semantics.authoredId(property) })));
  }
  const matches = (await enrol(matching)).map(item => item.id).sort();
  const request = { kind: 'inverse', mode: 'authored-target', target: wanted.target, limit: 2 };
  const first = await f.read(request);
  assert.deepEqual(first.rows.map(row => row.id), matches.slice(0, 2));
  assert.equal(first.next, matches[1]);
  const second = await f.read({ ...request, after: first.next, revision: first.revision });
  assert.deepEqual(second.rows.map(row => row.id), matches.slice(2));
  assert.equal(second.next, undefined);
  await enrol(Array.from({ length: 40 }, () => make(unrelated.target)));
  assert.equal((await f.read({ ...request, after: first.next, revision: first.revision })).status, 'stale');
  const grown = await f.read(request);
  assert.deepEqual(grown.rows.map(row => row.id), first.rows.map(row => row.id));
  const db = new Database(path.join(f.root, '.mutable', 'mutable.db'), { readonly: true });
  try {
    const plans = [
      db.prepare('EXPLAIN QUERY PLAN SELECT markGuid FROM CardexStandoffWitness WHERE authoredEntityGuid=? AND markGuid>? ORDER BY markGuid LIMIT ?'),
      db.prepare('EXPLAIN QUERY PLAN SELECT DISTINCT markGuid FROM CardexStandoffRelation WHERE targetEntityGuid=? AND markGuid>? ORDER BY markGuid LIMIT ?'),
    ].map(statement => statement.all(wanted.id, '', 3).map(row => row.detail).join(' '));
    assert.match(plans[0], /SEARCH .*IX_CardexStandoffWitness_Target/);
    assert.match(plans[1], /SEARCH .*IX_CardexStandoffRelation_Entity/);
    t.diagnostic(JSON.stringify({ matching: 3, unrelated: [0, 40], requestedPage: 2, plans }));
  } finally { db.close(); }
});

/** Hold a real canonical response before delivery to a superseded controller.
 * The fixture only delays the response. A separately eligible peer keeps
 * its exact selection, and neither controller sends a write. */
test('retired Standoff detail delivery cannot supersede an independent reader', async t => {
  const f = await standoffFixture(t);
  const { createStandoffExplorer } = await import('../mutable/standoff-explorer.mjs');
  const target = await f.entity('A live target');
  const source = await f.resolver.create('Source.ink', { text: 'A witness.' });
  t.after(() => source.close({ discard: true }));
  const { property } = source.semantics.dispatch({
    kind: 'createProperty', type: 'mutable/entity-reference@1', owner: { kind: 'document' }, value: target.target,
    segments: [{ block: source.first.id, anchor: { kind: 'range', start: 0, end: 1 } }],
  }, source.revision);
  const saved = await f.save(source), propertyId = source.semantics.authoredId(property);
  const { id } = await f.write({ kind: 'enrol', operationId: randomUUID(), property: propertyId, binding: saved.binding });
  const live = { document: source.owner, property: propertyId, target: target.target, excerpt: 'A', binding: saved.binding };
  const edition = () => ({ capture: () => [live], resolve: () => live });
  const received = Promise.withResolvers(), deliver = Promise.withResolvers();
  const leftScope = new AbortController(), rightScope = new AbortController();
  t.after(() => { leftScope.abort(); rightScope.abort(); deliver.resolve(); });
  const read = { referenceCabinet: async () => target.target.cabinet, standoff: query => f.read(query) };
  const delayed = { ...read, async standoff(query) {
    const result = await read.standoff(query);
    if (query.kind === 'source') { received.resolve(); await deliver.promise; }
    return result;
  } };
  const left = createStandoffExplorer({ reader: delayed, edition, lifetime: leftScope.signal, recovery: new Map() });
  const right = createStandoffExplorer({ reader: read, edition, lifetime: rightScope.signal, recovery: new Map() });
  const old = left.capture();
  await received.promise;
  await right.capture();
  assert.equal(right.record().target.id, id);
  left.selectInverseTarget({ target: target.target, label: target.name });
  await left.runInverse();
  assert.equal(left.page().rows[0].target.id, id);
  leftScope.abort();
  deliver.resolve();
  await old;
  assert.equal(left.record(), undefined);
  assert.deepEqual(left.page().rows, []);
  assert.equal(right.record().target.id, id);
  assert.equal(right.canEnrol(), false);
});
