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
  const read = (query, ticket = reader.ticket) => call('knowledge-standoff-read', { ...graphArgs, ticket, query });
  const writer = await acquire('standoff-writer');
  const write = (change, ticket = writer.ticket, receiptOnly = false) => call('knowledge-standoff-write',
    { ...graphArgs, ticket, participation, origin: participation, change, receiptOnly });
  const refresh = (id, binding, ticket = writer.ticket) => call('knowledge-standoff-refresh',
    { ...graphArgs, ticket, markId: id, binding });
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
  const release = ticket => call('knowledge-release', { root: activation, ticket });
  return { resolver, root, storage, read, write, refresh, entity, claim, reader, save, release,
    retireWriter: () => release(writer.ticket), freshWriter: () => acquire('standoff-writer'),
    freshReader: () => acquire('reader') };
}

test('stock authorities conserve the enrolled mark and its distinct interpretations when the occurrence is withdrawn', async t => {
  const f = await standoffFixture(t);
  let source = await f.resolver.create('Source.ink', { text: 'One authored witness.' });
  t.after(() => source.close({ discard: true }));
  const original = await f.entity('Original meaning');
  const other = await f.entity('Other meaning');
  const addMark = target => source.semantics.dispatch({
    kind: 'createProperty', type: 'mutable/entity-reference@1', owner: { kind: 'document' },
    value: target, segments: [{ block: source.first.id, anchor: { kind: 'range', start: 0, end: 3 } }],
  }, source.revision);
  const first = addMark(original.target);
  addMark(other.target);
  addMark(other.target);
  const saved = await f.save(source);
  const [firstWire, secondWire, unadornedWire] = saved.file.standoff;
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
  const unadorned = await f.write({ ...enrol, operationId: randomUUID(), property: unadornedWire.id });
  const unadornedBefore = await bySource(unadornedWire.id);
  assert.deepEqual(unadornedBefore.associations, []);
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

  const changedExtent = rebased.file.standoff.find(mark => mark.id === firstWire.id).segments;
  assert.notDeepEqual(changedExtent, firstWire.segments);
  source.close();
  source = await f.resolver.open('Source.ink');
  const reopenedProperty = source.semantics.handleForAuthoredId(firstWire.id);
  assert.notEqual(reopenedProperty, undefined);
  assert.equal((await bySource(firstWire.id)).id, id);
  source.semantics.dispatch({ kind: 'removeProperty', property: reopenedProperty }, source.revision);
  const withdrawn = await f.save(source);
  assert.equal((await f.refresh(id, withdrawn.binding)).status, 'withdrawn');
  source.close();
  await fs.rename(path.join(f.root, source.key), path.join(f.root, 'Renamed.ink'));
  const reopened = await f.resolver.open('Renamed.ink');
  assert.equal(reopened.semantics.properties().length, 2);
  const renamedBinding = { ...withdrawn.binding, key: 'Renamed.ink' };
  assert.equal((await f.refresh(id, renamedBinding)).status, 'withdrawn');
  reopened.close();
  const surviving = await bySource(firstWire.id);
  assert.equal(surviving.source.observed, 'withdrawn');
  assert.equal(surviving.id, id);
  assert.equal(surviving.source.key, 'Renamed.ink');
  assert.deepEqual(surviving.associations, beforeWithdrawal.associations);
  assert.equal((await bySource(secondWire.id)).associations[0].id, peerLink.id);
  assert.equal(unadornedBefore.id, unadorned.id);
  assert.deepEqual(await bySource(unadornedWire.id), unadornedBefore);
  await f.write({ kind: 'withdraw', operationId: randomUUID(), markId: id, associationId: aLink.id, expected: 1 });
  assert.deepEqual((await bySource(firstWire.id)).associations.map(row => row.id), [bLink.id]);
  assert.deepEqual((await f.read({ kind: 'inverse', mode: 'enrichment-target', target: a.target, limit: 1 })).rows, []);
  assert.equal((await f.read({ kind: 'inverse', mode: 'enrichment-target', target: b.target, limit: 1 })).rows[0].id, id);

  await f.retireWriter();
  await assert.rejects(f.write(amend), /capability retired/);
  const recovered = await f.freshWriter();
  assert.deepEqual(await f.write(amend, recovered.ticket), { id: aLink.id });
  // The original enrolment file no longer exists at its acknowledged path.
  // A fresh receipt lookup consumes that original request without source admission.
  assert.deepEqual(await f.write(enrol, recovered.ticket, true), { id });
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

/** Capture actual native outcomes before delaying their delivery to the controller.
 * The test can release a result or a refusal after another command settles. */
function holdNextNativeOutcome() {
  const entered = Promise.withResolvers(), release = Promise.withResolvers();
  return {
    entered: entered.promise,
    release: release.resolve,
    async deliver(load) {
      try {
        const result = await load();
        entered.resolve({ result });
        await release.promise;
        return result;
      } catch (error) {
        entered.resolve({ error });
        await release.promise;
        throw error;
      }
    },
  };
}

/** Enrol exact persisted properties, retaining the writer-returned UUIDs as
 * the independent oracle for later inverse results. */
async function enrolFixtureMarks(f, source, targets) {
  const properties = targets.map(target => source.semantics.dispatch({
    kind: 'createProperty', type: 'mutable/entity-reference@1', owner: { kind: 'document' },
    value: target, segments: [{ block: source.first.id, anchor: { kind: 'range', start: 0, end: 1 } }],
  }, source.revision).property);
  const { binding } = await f.save(source);
  const ids = await Promise.all(properties.map(property => f.write({
    kind: 'enrol', operationId: randomUUID(), binding, property: source.semantics.authoredId(property),
  })));
  return { properties, ids: ids.map(row => row.id), binding };
}

test('Standoff refresh qualifies late native outcomes and dependent reads independently of the selected mark', { timeout: 10000 }, async t => {
  const f = await standoffFixture(t);
  const { createStandoffExplorer } = await import('../mutable/standoff-explorer.mjs');
  const target = (await f.entity('Authored referent')).target;
  const claim = (await f.claim('Independent reading')).target;
  const source = await f.resolver.create('Refresh.ink', { text: 'Exact source.' });
  t.after(() => source.close({ discard: true }));
  const { ids: [id], properties: [property] } = await enrolFixtureMarks(f, source, [target]);
  await f.write({ kind: 'associate', operationId: randomUUID(), markId: id, target: claim, role: 'interprets', expected: null });
  const recordQuery = { kind: 'record', id };
  const independent = (await f.read(recordQuery)).associations;
  const stored = path.join(f.root, source.key);
  const parked = path.join(f.root, 'Parked.ink');
  const expiredWriter = await f.freshWriter();
  await f.release(expiredWriter.ticket);
  let holdRefresh, holdRecord, obsoleteBinding, refusedTicket, local, observations = 0, navigations = 0;
  const scope = new AbortController();
  t.after(() => scope.abort());
  const controller = createStandoffExplorer({
    reader: {
      referenceCabinet: async () => target.cabinet,
      standoff(query) {
        const barrier = query.kind === 'record' ? holdRecord : undefined;
        if (barrier) { holdRecord = undefined; return barrier.deliver(() => f.read(query)); }
        return f.read(query);
      },
    },
    writer: {
      async refresh(mark, binding) {
        observations++;
        const barrier = holdRefresh;
        const staged = obsoleteBinding, ticket = refusedTicket;
        holdRefresh = obsoleteBinding = refusedTicket = undefined;
        const load = () => f.refresh(mark, staged ?? binding, ticket);
        return barrier ? barrier.deliver(load) : load();
      },
    },
    edition: () => ({
      capture: () => [local],
      resolve: address => local?.property === address.property ? local : undefined,
      navigate() { navigations++; },
    }),
    lifetime: scope.signal, recovery: new Map(),
  });
  local = { document: source.owner, property: source.semantics.authoredId(property), target, excerpt: 'E' };
  await controller.capture();
  assert.equal(controller.record().target.id, id);
  controller.navigateSource();
  assert.equal(navigations, 1);
  local = undefined;

  const oldSuccess = holdRefresh = holdNextNativeOutcome();
  t.after(oldSuccess.release);
  const first = controller.refreshSource();
  assert.equal((await oldSuccess.entered).result.status, 'verified-saved');
  await fs.rename(stored, parked);
  await controller.refreshSource();
  assert.equal(controller.source().status, 'unavailable');
  const statusUnavailable = controller.panelStatus();
  oldSuccess.release();
  await first;
  assert.equal(controller.source().status, 'unavailable', 'an older successful observation republished');
  assert.equal(controller.panelStatus(), statusUnavailable);
  assert.equal((await f.read(recordQuery)).source.observed, 'verified-saved');
  controller.navigateSource();
  assert.equal(navigations, 1);

  const oldUnavailable = holdRefresh = holdNextNativeOutcome();
  t.after(oldUnavailable.release);
  const second = controller.refreshSource();
  assert.equal((await oldUnavailable.entered).result.status, 'unavailable');
  await fs.rename(parked, stored);
  await controller.refreshSource();
  oldUnavailable.release();
  await second;
  assert.equal(controller.source().status, 'verified-saved', 'an older unavailable observation republished');

  const oldFailure = holdRefresh = holdNextNativeOutcome();
  t.after(oldFailure.release);
  refusedTicket = expiredWriter.ticket;
  const refused = controller.refreshSource();
  assert.match((await oldFailure.entered).error.message, /capability retired/);
  await controller.refreshSource();
  oldFailure.release();
  await refused;
  assert.equal(controller.panelStatus(), 'Saved observation refreshed.');

  const savedBeforeWithdrawal = await f.save(source);
  const oldRead = holdRecord = holdNextNativeOutcome();
  t.after(oldRead.release);
  const third = controller.refreshSource();
  assert.equal((await oldRead.entered).result.source.observed, 'verified-saved');
  source.semantics.dispatch({ kind: 'removeProperty', property }, source.revision);
  const withdrawn = await f.save(source);
  await controller.refreshSource();
  assert.equal(controller.source().status, 'withdrawn');
  oldRead.release();
  await third;
  assert.equal(controller.source().status, 'withdrawn');
  assert.equal(controller.panelStatus(), 'Saved withdrawal verified.');

  obsoleteBinding = savedBeforeWithdrawal.binding;
  await controller.refreshSource();
  assert.equal(controller.source().status, 'unavailable');
  assert.equal((await f.read(recordQuery)).source.generation, withdrawn.binding.token);
  assert.deepEqual((await f.read(recordQuery)).associations, independent);
  assert.equal((await f.storage.read(source.key)).token, withdrawn.binding.token);
  const replaced = holdRefresh = holdNextNativeOutcome();
  t.after(replaced.release);
  const oldSelection = controller.refreshSource();
  await replaced.entered;
  local = { document: source.owner, property: 'unenrolled-selection', target, excerpt: 'E' };
  await controller.capture();
  replaced.release();
  await oldSelection;
  assert.equal(controller.source().property, 'unenrolled-selection');
  assert.equal(controller.panelStatus(), 'Annotation has no Graph enrolment.');
  await controller.inspectMark({ cabinet: target.cabinet, namespace: 'mutable/enrolled-standoff@1', id });
  local = undefined;
  const retired = holdRefresh = holdNextNativeOutcome();
  t.after(retired.release);
  const fourth = controller.refreshSource();
  await retired.entered;
  scope.abort();
  retired.release();
  await fourth;
  assert.equal(controller.record(), undefined);
  assert.equal(observations, 11);
  t.diagnostic(JSON.stringify({ nativeRefreshes: observations, exactEditionNavigations: navigations }));
});

test('Standoff controller keeps all inverse cursors in one native revision and discards a stale session', { timeout: 15000 }, async t => {
  const f = await standoffFixture(t);
  const { createStandoffExplorer } = await import('../mutable/standoff-explorer.mjs');
  const wanted = (await f.entity('Same label')).target;
  const other = (await f.entity('Same label')).target;
  const source = await f.resolver.create('Pages.ink', { text: 'Scope.' });
  t.after(() => source.close({ discard: true }));
  const { ids } = await enrolFixtureMarks(f, source, [...Array(25).fill(wanted), other]);
  const matching = ids.slice(0, 25).sort();
  source.semantics.dispatch({
    kind: 'createProperty', type: 'mutable/entity-reference@1', owner: { kind: 'document' },
    value: wanted, segments: [{ block: source.first.id, anchor: { kind: 'range', start: 0, end: 1 } }],
  }, source.revision);
  await f.save(source);
  const add = markId => f.write({ kind: 'associate', operationId: randomUUID(), markId, target: wanted, role: 'related', expected: null });
  const enrichments = [matching[0], ids.at(-1)].sort();
  for (const id of enrichments) await add(id);
  const requests = [];
  const unavailableReader = await f.freshReader();
  await f.release(unavailableReader.ticket);
  let holdPage, refuse;
  const scope = new AbortController();
  t.after(() => scope.abort());
  const controller = createStandoffExplorer({
    reader: {
      referenceCabinet: async () => wanted.cabinet,
      standoff(query) {
        requests.push(query);
        if (refuse) return f.read(query, unavailableReader.ticket);
        const barrier = holdPage;
        holdPage = undefined;
        return barrier ? barrier.deliver(() => f.read(query)) : f.read(query);
      },
    },
    edition: () => undefined, lifetime: scope.signal, recovery: new Map(),
  });
  const choose = target => controller.selectInverseTarget({ target, label: 'Same label' });
  const displayed = () => controller.page().rows.map(row => row.target.id);
  const expectPage = (set, index) => assert.deepEqual(displayed(), set.slice(index * 12, (index + 1) * 12));
  choose(wanted);
  await controller.runInverse();
  expectPage(matching, 0);
  await controller.nextPage();
  const revision = requests.at(-1).revision;
  assert.notEqual(revision, undefined);
  expectPage(matching, 1);
  await controller.nextPage();
  expectPage(matching, 2);
  await controller.previousPage();
  expectPage(matching, 1);
  await controller.previousPage();
  expectPage(matching, 0);
  assert.equal(requests.at(-1).after, undefined);
  const firstPageReturnRevision = requests.at(-1).revision;

  await controller.nextPage();
  const beforeUnavailable = controller.page();
  refuse = true;
  await controller.nextPage();
  refuse = false;
  assert.deepEqual(controller.page(), beforeUnavailable);
  assert.match(controller.inverseQuery().status, /unavailable.*capability retired/i);

  await add(matching[1]);
  await controller.nextPage();
  assert.match(controller.inverseQuery().status, /Graph changed/);
  assert.deepEqual(displayed(), []);
  const staleControls = { previous: controller.page().hasPrevious, next: controller.page().hasNext };
  const count = requests.length;
  await controller.previousPage();
  await controller.nextPage();
  t.diagnostic(JSON.stringify({ firstPageReturnRevision, revision, staleControls, requestsAfterStale: requests.slice(count) }));
  assert.deepEqual({ firstPageReturnRevision, staleControls, requestsAfterStale: requests.slice(count) }, {
    firstPageReturnRevision: revision, staleControls: { previous: false, next: false }, requestsAfterStale: [],
  });
  await controller.runInverse();
  assert.equal(requests.at(-1).revision, undefined);
  expectPage(matching, 0);
  await controller.nextPage();
  const newRevision = requests.at(-1).revision;
  assert.notEqual(newRevision, revision);
  await add(matching[2]);
  await controller.previousPage();
  assert.equal(requests.at(-1).revision, newRevision);
  assert.match(controller.inverseQuery().status, /Graph changed/);

  const old = holdPage = holdNextNativeOutcome();
  t.after(old.release);
  const pending = controller.runInverse();
  assert.equal((await old.entered).result.rows.length, 12);
  choose(other);
  await controller.runInverse();
  assert.deepEqual(displayed(), [ids.at(-1)]);
  old.release();
  await pending;
  assert.deepEqual(displayed(), [ids.at(-1)]);
  choose(wanted);
  controller.setInverseMode('enrichment-target');
  await controller.runInverse();
  assert.deepEqual(displayed(), [...enrichments, matching[1], matching[2]].sort());
  assert.deepEqual(requests.at(-1).target, wanted);
  const enrichmentMatches = displayed().length;
  choose(other);
  await controller.runInverse();
  assert.deepEqual(displayed(), []);
  assert.equal(controller.inverseQuery().status, 'No enrolled marks match.');
  t.diagnostic(JSON.stringify({ nativePages: requests.length, authoredMatches: matching.length, enrichmentMatches }));
});

test('retiring one Standoff writer leaves an independently acquired peer eligible', async t => {
  const f = await standoffFixture(t);
  const entity = (await f.entity('Same eligible target')).target;
  const source = await f.resolver.create('Peer.ink', { text: 'A peer source.' });
  t.after(() => source.close({ discard: true }));
  const { ids: [markId], binding } = await enrolFixtureMarks(f, source, [entity]);
  const peer = await f.freshWriter();
  await f.retireWriter();
  const refused = { kind: 'associate', operationId: randomUUID(), target: entity, markId, role: 'retired', expected: null };
  await assert.rejects(f.write(refused), /capability retired/);
  assert.deepEqual((await f.read({ kind: 'record', id: markId })).associations, []);
  const live = await f.write({ ...refused, operationId: randomUUID(), role: 'eligible peer' }, peer.ticket);
  assert.deepEqual((await f.read({ kind: 'record', id: markId })).associations.map(row => row.id), [live.id]);
  assert.equal((await f.storage.read(source.key)).token, binding.token);
});

test('Standoff verification at canonical installation rejects a saved generation held across Save', async t => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'cardex-observation-generation-'));
  t.after(() => fs.rm(temp, { recursive: true, force: true }));
  const { openCabinetKnowledge } = await import('../host/cabinet-knowledge.mjs');
  const { observeCardexSavedMark } = await import('../host/cardex-standoff.mjs');
  const { openCabinetDirectory } = await import('../host/cabinet-files.mjs');
  await fs.mkdir(path.join(temp, '.mutable'));
  const storage = await localFolder(temp);
  const folder = await openCabinetDirectory(temp);
  const graph = openCabinetKnowledge(temp);
  t.after(() => graph.close());
  const actor = { id: randomUUID(), name: 'Original Actor', createdUtc: new Date().toISOString() };
  const declared = { actor, check() {}, checkOrigin() {} };
  const insert = name => graph.write({ id: randomUUID(), operationId: randomUUID(), expected: null,
    fields: { name, type: 'Concept' } }, () => {}, declared).record;
  const first = insert('Original referent'), second = insert('New saved referent');
  const source = await createResolver({ ...mediaServices(), storage }).create('Generation.ink', { text: 'Observed twice.' });
  t.after(() => source.close({ discard: true }));
  const { property } = source.semantics.dispatch({
    kind: 'createProperty', type: 'mutable/entity-reference@1', owner: { kind: 'document' },
    value: first.target, segments: [{ block: source.first.id, anchor: { kind: 'range', start: 0, end: 1 } }],
  }, source.revision);
  await source.save();
  const propertyId = source.semantics.authoredId(property), activation = randomUUID();
  const binding = { activation, key: source.key, document: source.owner, token: (await storage.read(source.key)).token };
  const savedInputs = { cabinet: graph.cabinet, folder, activation, property: propertyId };
  const held = await observeCardexSavedMark({ ...savedInputs, binding });
  const { id } = graph.commitStandoff({ kind: 'enrol', operationId: randomUUID(), property: propertyId, binding },
    () => {}, declared, { observation: held });
  graph.commitStandoff({ kind: 'associate', operationId: randomUUID(), markId: id,
    target: first.target, role: 'independent', expected: null }, () => {}, declared);
  const read = () => graph.readStandoff({ kind: 'record', id });
  const independent = read().associations;
  source.semantics.dispatch({ kind: 'updateProperty', property, value: second.target }, source.revision);
  await source.save();
  const newer = await observeCardexSavedMark({ ...savedInputs, known: read().source });
  graph.refreshStandoff(id, newer, () => {});
  assert.throws(() => graph.refreshStandoff(id, held, () => {}), /Source Document changed/);
  assert.equal(read().source.generation, newer.token);
  assert.equal(read().source.authoredEntity, second.id);
  assert.deepEqual(read().associations, independent);
  assert.equal((await storage.read(source.key)).token, newer.token);
});

test('Standoff capture keeps exact choice handles when overlapping identities survive recapture', async () => {
  const { createStandoffExplorer } = await import('../mutable/standoff-explorer.mjs');
  const scope = new AbortController();
  const target = { id: 'first-target' };
  const first = { document: 'first-doc', property: 'p1', target };
  const second = { document: 'second-doc', property: 'p1', target };
  let captures = [first, second];
  const requests = [];
  const controller = createStandoffExplorer({
    reader: { referenceCabinet: async () => 'cabinet', async standoff(query) { requests.push(query); return null; } },
    edition: () => ({ capture: () => captures }), lifetime: scope.signal, recovery: new Map(),
  });
  await controller.capture();
  const [firstRow, secondRow] = controller.captureChoiceRows();
  assert.notEqual(firstRow.identity, secondRow.identity);
  captures = [second, { ...first, target: { id: 'replacement-target' } }];
  await controller.capture();
  const [secondAgain, firstAgain] = controller.captureChoiceRows();
  assert.equal(firstAgain, firstRow);
  assert.equal(secondAgain, secondRow);
  assert.match(firstAgain.label(), /replacement-target/);
  await secondAgain.select();
  assert.deepEqual(requests, [{ kind: 'source', document: second.document, property: 'p1' }]);
  scope.abort();
  await firstAgain.select();
  assert.equal(requests.length, 1);
});
