/** Qualify the production Graph Gateway, host file service and SQLite ledger.
 * Physical reads can complete before transport delivery, so retirement and
 * committed notices race a real old snapshot rather than synthetic records.
 * Glossary. [Continuous Cabinet activation](../../../ontology/glossary.md#concept-continuous-cabinet-activation) is the selected interval, independent of durable identity.
 * [Qualified identity](../../../ontology/glossary.md#term-qualified-identity) combines Cabinet, family and record identity.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { test } from 'node:test';
import Database from 'better-sqlite3';
import { createApplicationHost } from '@metamorphosis/chrysalis-i1/desktop';
import { cabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { openFoundation } from '../../../../src/knowledge-sqlite/foundation.mjs';
import { localFolder } from '../../host/folder.mjs';
import { createLocalIdentity } from '../../host/local-identity.mjs';
import { createDesktopFileService } from '../../mutable/cabinet-service.mjs';
import { createGraphGateway, graphRead, graphReconcile, graphWrite } from '../../mutable/graph-gateway.mjs';
import { createSharedKnowledgeReads } from '../../mutable/shared-knowledge-reads.mjs';

/** Keep each root and Profile disposable. The interceptor can delay delivery
 * after the real host answers, suppress one acknowledgement, or fail a read. */
async function graphCabinets(t) {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'mutable-iii-b-graph-'));
  const paths = ['A', 'B'].map(name => path.join(home, name));
  for (const root of paths) await fs.mkdir(path.join(root, '.mutable'), { recursive: true });
  const identity = await createLocalIdentity(await localFolder(path.join(home, 'settings')));
  const profile = async (name) => (await identity.request({
    op: 'identity-create', name, actorName: name,
  })).profiles.at(-1);
  const firstActor = await profile('Original Actor');
  const nextActor = await profile('Next Actor');
  const selectActor = actor => identity.request({ op: 'identity-select', profileId: actor.id });
  await selectActor(firstActor);
  const notices = [];
  const subscriptions = new Set();
  const emit = event => { for (const receive of subscriptions) receive(event); };
  const service = createDesktopFileService(paths.map(location => ({ kind: 'cabinet', location })), event => {
    notices.push(event);
    emit(event);
  });
  const choices = await service({ op: 'choices' });
  const calls = [];
  const holds = new Set();
  let current;
  let lostOperation;
  let failNextRead = false;
  const transport = {
    signal: new AbortController().signal,
    observeKnowledge(receive) { subscriptions.add(receive); return () => subscriptions.delete(receive); },
    async call(op, body, signal) {
      calls.push({ op, body, signal });
      if (failNextRead && op === 'knowledge-references') {
        failNextRead = false;
        throw Object.assign(Error('Transport unavailable'), { code: 'unavailable' });
      }
      const result = await service({ op, ...body }, undefined, identity);
      if (body.change?.operationId === lostOperation && lostOperation) {
        lostOperation = undefined;
        throw Object.assign(Error('Acknowledgement lost'), { code: 'uncertain' });
      }
      for (const entry of holds) if (entry.matches(op, body)) {
        holds.delete(entry);
        entry.captured.resolve(result);
        await entry.resume.promise;
        break;
      }
      return result;
    },
  };
  const host = createApplicationHost();
  host.register(createGraphGateway(transport, () => current, () => identity.read().participation,
    (grant, role) => {
      const definition = host.authenticate(grant)?.definition;
      return definition === 'writer' && role === 'writer' || definition === 'reconciler' && role === 'reconciler';
    }));
  async function consumer(key) {
    let context;
    host.register({ key, title: key, start(ctx) { context = ctx; return {}; } });
    await host.launch(key);
    return context;
  }
  let activeController;
  async function retire() {
    if (!current) return;
    const root = current.root;
    current = undefined;
    activeController.abort();
    await service({ op: 'release-root', root });
  }
  async function activate(index = 0) {
    await retire();
    const { id } = await service({ op: 'activate', choice: choices[index].id, mode: 'open' });
    activeController = new AbortController();
    current = { root: id, signal: activeController.signal };
    return current;
  }
  t.after(async () => {
    for (const entry of holds) entry.resume.resolve();
    await host.shutdown();
    await retire();
    service.releaseSession();
    identity.close();
    await fs.rm(home, { recursive: true, force: true });
  });
  await activate();
  await host.startServices();
  const writer = await consumer('writer'), left = await consumer('left'), right = await consumer('right');
  const reconciler = await consumer('reconciler');
  return {
    paths, host, writer, left, right, reconciler, calls, notices, emit, firstActor, nextActor, selectActor,
    activate, retire,
    failRead() { failNextRead = true; },
    loseReply(id) { lostOperation = id; },
    holdRead(op, id) {
      const captured = Promise.withResolvers();
      const resume = Promise.withResolvers();
      holds.add({ captured, resume, matches: (operation, body) => op === operation && body.ids?.includes(id) });
      t.after(resume.resolve);
      return { captured: captured.promise, release: resume.resolve };
    },
    holdSearch(family) {
      const captured = Promise.withResolvers();
      const resume = Promise.withResolvers();
      holds.add({ captured, resume, matches: (op, body) => op === 'knowledge-search' && body.kind === family });
      t.after(resume.resolve);
      return { captured: captured.promise, release: resume.resolve };
    },
  };
}

function writerFrom(context) { return context.service(graphWrite).entityWriter; }
function write(port, id, name, expected = null, operationId = randomUUID(), origin = port.captureOrigin()) {
  return port.write('entities', { id, name }, { operationId, expected, origin });
}
async function nameOf(reader, id) { return (await reader.resolve([id])).get(id)?.name; }

test('Graph.SameCabinetReactivationLateRead, shared peer and foreign Cabinet isolation', { timeout: 20000 }, async t => {
  const x = await graphCabinets(t);
  const id = randomUUID();
  const a = await write(writerFrom(x.writer), id, 'Cabinet A');
  const older = x.left.service(graphRead), peer = x.right.service(graphRead);
  const target = cabinetKnowledgeTarget(a.target.cabinet, 'entities', id);

  const held = x.holdRead('knowledge-references', id);
  const scope = new AbortController();
  const withdrawn = assert.rejects(older.resolveReferences([target], scope.signal), { name: 'AbortError' });
  const surviving = peer.resolveReferences([id]);
  assert.equal((await held.captured)[0].name, 'Cabinet A');
  const physical = x.calls.filter(call => call.op === 'knowledge-references');
  assert.equal(physical.length, 1);
  scope.abort();
  await withdrawn;
  assert.equal(physical[0].signal.aborted, false);
  held.release();
  const [warm] = await surviving;
  assert.equal(warm.record.name, 'Cabinet A');

  const delayed = x.holdRead('knowledge-resolve', id);
  const prior = assert.rejects(nameOf(older, id), { name: 'AbortError' });
  const stale = (await delayed.captured)[0];
  assert.equal(stale.name, warm.record.name);
  await x.activate(1);
  const b = await write(writerFrom(x.writer), id, 'Cabinet B');
  const foreignReader = x.right.service(graphRead);
  assert.notEqual(b.target.cabinet, target.cabinet);
  assert.deepEqual((await foreignReader.resolveReferences([target, b.target])).map(row => row.status),
    ['unavailable', 'resolved']);
  assert.equal(await nameOf(foreignReader, id), 'Cabinet B');

  await x.activate();
  const newWriter = writerFrom(x.writer);
  const renewed = await write(newWriter, id, 'A2 current', 0);
  const current = x.right.service(graphRead);
  assert.equal(renewed.target.cabinet, target.cabinet);
  assert.equal(await nameOf(current, id), 'A2 current');
  delayed.release();
  await prior;
  assert.throws(() => older.resolve([id]), { name: 'AbortError' });
  assert.equal(await nameOf(current, id), 'A2 current');
  assert.equal(x.host.serviceStatus(graphRead), 'ready');
});

test('Graph.InterestRetirementAcrossObservedCommit and exactly-once acknowledged outcome', { timeout: 20000 }, async t => {
  const x = await graphCabinets(t);
  const failures = t.mock.method(console, 'error', () => {});
  const id = randomUUID(), unrelated = randomUUID(), operation = randomUUID();
  const writer = writerFrom(x.writer);
  const first = await write(writer, id, 'Revision N');
  await write(writer, unrelated, 'Peer');
  const left = x.left.service(graphRead), right = x.right.service(graphRead);
  const reconciler = x.reconciler.service(graphReconcile);
  assert.throws(() => x.left.service(graphWrite), /mutation role refused/);
  await Promise.all([left.referenceCabinet(), right.referenceCabinet(), reconciler.referenceCabinet()]);
  const observation = new AbortController();
  const observed = Promise.withResolvers();
  const seen = [];
  left.observe(() => { throw Error('Failing observer'); });
  left.observe(() => assert.fail('Retired observer received a mutation'), observation.signal);
  right.observe(event => { seen.push(event.id); observed.resolve(event); });
  observation.abort();
  const held = x.holdRead('knowledge-references', id);
  const unrelatedWork = x.holdRead('knowledge-resolve', unrelated);
  const retiring = new AbortController();
  const aborted = assert.rejects(left.resolveReferences([first.target], retiring.signal), { name: 'AbortError' });
  const superseded = assert.rejects(right.resolveReferences([id]), { code: 'changed' });
  const unaffected = nameOf(right, unrelated);
  const independentRole = nameOf(reconciler, id);
  assert.equal((await held.captured)[0].revision, 0);
  await unrelatedWork.captured;
  assert.equal(await independentRole, 'Revision N');
  retiring.abort();
  await aborted;
  const base = x.notices.length;
  const origin = writer.captureOrigin();
  await assert.rejects(write(writer, id, 'Refused', 200), /revision/i);
  assert.equal(x.notices.length, base);
  x.loseReply(operation);
  await assert.rejects(write(writer, id, 'Revision N+1', 0, operation, origin), { code: 'uncertain' });
  assert.equal((await observed.promise).id, id);
  await superseded;
  held.release();
  assert.equal(x.calls.find(call => call.op === 'knowledge-resolve' && call.body.ids.includes(unrelated)).signal.aborted, false);
  unrelatedWork.release();
  assert.equal(await unaffected, 'Peer');
  assert.equal(await nameOf(right, id), 'Revision N+1');

  const established = x.notices.at(-1);
  x.emit(established);
  x.emit({ ...established, sequence: established.sequence - 1, id: unrelated });
  await x.selectActor(x.nextActor);
  const recovered = await write(writer, id, 'Revision N+1', 0, operation, origin);
  assert.equal(recovered.revision, 1);
  assert.equal(recovered.attribution.lastUpdatedByActorGuid, x.firstActor.actor.id);
  const audit = new Database(path.join(x.paths[0], '.mutable', 'audit.db'), { readonly: true });
  try {
    assert.deepEqual(audit.prepare('SELECT actorGuid FROM AuditMutation WHERE guid=?').all(operation),
      [{ actorGuid: x.firstActor.actor.id }]);
  } finally { audit.close(); }
  await nextTurn();
  assert.deepEqual(seen, [id]);
  assert.equal(x.notices.length, base + 1);
  assert.equal(failures.mock.callCount(), 1);
});

test('Graph.UnavailableNotMissing and fresh observation of retired and restored identity', { timeout: 20000 }, async t => {
  const x = await graphCabinets(t);
  const id = randomUUID(), missing = randomUUID();
  const created = await write(writerFrom(x.writer), id, 'Stable identity');
  const target = { ...created.target };
  const reader = x.left.service(graphRead);
  const [absent] = await reader.resolveReferences([missing]);
  assert.equal(absent.status, 'missing');
  x.failRead();
  await assert.rejects(reader.resolveReferences([missing]), { code: 'unavailable' });
  assert.equal(await nameOf(reader, id), 'Stable identity');

  // The Graph Gateway has no public delete/restore writer. The existing
  // canonical maintenance capability changes the state with the Desktop
  // Cabinet activation retired. A fresh Graph borrow observes each outcome.
  let revision = created.revision;
  for (const [op, expected] of [['delete', 'retired'], ['restore', 'resolved']]) {
    await x.retire();
    const authority = openFoundation({ vault: x.paths[0] });
    try {
      const result = authority.cardex({ op, id, confirmation: id, expected: revision, operationId: randomUUID() });
      revision = result.entity.revision;
      authority.deliverAudit();
    } finally { authority.close(); }
    await x.activate();
    const [observed] = await x.left.service(graphRead).resolveReferences([target]);
    assert.equal(observed.status, expected);
    assert.equal(observed.record.revision, revision);
    assert.equal(observed.record.id, id);
  }
});

test('Graph.CacheFillAfterMutation supersedes direct search after an observed SQLite commit', { timeout: 20000 }, async t => {
  const x = await graphCabinets(t);
  const id = randomUUID();
  const writer = writerFrom(x.writer);
  await write(writer, id, 'A searchable Entity');
  const reader = x.left.service(graphRead);
  const held = x.holdSearch('entities');
  const pending = reader.search('entities', { term: 'searchable' })
    .then(() => 'delivered', reason => reason.code);
  const { rows } = await held.captured;
  assert.equal(rows[0].id, id);
  assert.equal(rows[0].name, 'A searchable Entity');
  const changed = await write(writer, id, 'Another Entity', 0);
  assert.equal(changed.revision, 1);
  held.release();
  assert.equal(await pending, 'changed');
  assert.equal((await reader.search('entities', { term: 'searchable' })).total, 0);
  assert.equal(await nameOf(reader, id), 'Another Entity');
});

/** Exercise each microtask boundary between physical settlement and detached
 * delivery. A result already issued before the notice is a passing control. */
test('Graph.CacheFillAfterMutation can invalidate work until detached delivery', async t => {
  const clone = structuredClone;
  let copying = false;
  t.mock.method(globalThis, 'structuredClone', value => {
    copying = true;
    return clone(value);
  });
  const outcomes = new Set();
  for (let turn = 0; turn < 12; turn++) {
    copying = false;
    const owner = new AbortController();
    const reads = createSharedKnowledgeReads(owner.signal);
    const physical = Promise.withResolvers();
    const started = Promise.withResolvers();
    const deliver = reads.read('qualified identity', owner.signal, { id: 'affected' }, () => {
      started.resolve();
      return physical.promise;
    }).then(() => 'delivered', () => 'invalidated');
    await started.promise;
    physical.resolve('prior revision');
    for (let settled = 0; settled < turn; settled++) await Promise.resolve();
    const issued = copying;
    reads.invalidate(descriptor => descriptor.id === 'affected', Error('Observed commitment'));
    const outcome = await deliver;
    outcomes.add(outcome);
    assert.equal(outcome, issued ? 'delivered' : 'invalidated', 'notice at microtask ' + turn);
  }
  assert.deepEqual([...outcomes].sort(), ['delivered', 'invalidated']);
});
