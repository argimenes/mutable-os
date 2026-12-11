/** Exercise Gateway withdrawal and replacement through real Application grants.
 * The controllable transport records exact network work and delivers established
 * notices while requests are held. Document tests exercise the native resolver.
 * Glossary. [Document](../../../ontology/glossary.md#concept-document) is the shared authored owner, independent of either lease.
 */
import assert from 'node:assert/strict';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { test } from 'node:test';
import { createApplicationHost } from '@metamorphosis/chrysalis-i1/desktop';
import { createResourceService } from '@metamorphosis/chrysalis-i1/desktop/resources';
import { memoryStorage, newDocument } from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { cabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { createGraphGateway, graphRead, graphReconcile, graphWrite } from '../../mutable/graph-gateway.mjs';
import { createDocumentGateway, requireDocumentGateway } from '../../mutable/document-gateway.mts';

function registerConsumer(host) {
  const consumers = new Map();
  host.register({
    key: 'independent/viewer@1',
    title: 'Independent reader',
    start(ctx) { consumers.set(ctx.id, ctx); return {}; },
  });
  return async () => consumers.get(await host.launch('independent/viewer@1'));
}

/** Hold reads independently of cancellation so an obsolete backend can still
 * respond late. The transport charges one entry per physical resolve call. */
function createGraphFixture(host) {
  const cabinet = 'b6850bc3-715c-4317-a0be-3da0cd37c024';
  let interval = new AbortController();
  const selection = () => ({ root: 'root', signal: interval.signal });
  const observers = new Set();
  const pending = [];
  let tickets = 0;
  const roles = new Map();
  const transport = {
    signal: new AbortController().signal,
    observeKnowledge(changed) {
      observers.add(changed);
      return () => observers.delete(changed);
    },
    call(op, body, signal) {
      if (op === 'knowledge-acquire') {
        roles.set(++tickets, body.role);
        return Promise.resolve({ cabinet, ticket: tickets, noticeSequence: 0 });
      }
      if (op === 'knowledge-release') return Promise.resolve();
      assert.ok(['knowledge-resolve','knowledge-inspect','knowledge-references'].includes(op));
      return new Promise(resolve => pending.push({
        signal, body, role: roles.get(body.ticket),
        finish: name => resolve(body.ids?.map(id => ({ id, name })) ?? { status: 'resolved', record: { name } }),
      }));
    },
  };
  const withdraw = host.register(createGraphGateway(transport, selection, () => assert.fail('Read entered the writer'),
    (grant, role) => host.authenticate(grant)?.definition === 'independent/viewer@1' && role === 'reconciler'));
  return {
    pending,
    cabinet,
    withdraw,
    get tickets() { return tickets; },
    publish(event) { for (const receive of observers) receive({ root: 'root', sequence: 1, ...event }); },
    switchCabinet() { interval.abort(); interval = new AbortController(); },
  };
}

test('equal read requests share one backend call and cancel independently', async () => {
  const host = createApplicationHost();
  const graph = createGraphFixture(host);
  const createConsumer = registerConsumer(host);
  await host.startServices();
  const left = await createConsumer();
  const right = await createConsumer();
  const readerOne = left.service(graphRead);
  const readerTwo = right.service(graphRead);
  const cancelled = readerOne.resolve(['one']);
  const remaining = readerTwo.resolve(['one']);
  await nextTurn();
  assert.equal(graph.pending.length, 1);
  assert.equal(graph.tickets, 1);
  await left.close();
  await assert.rejects(cancelled, { name: 'AbortError' });
  assert.equal(graph.pending[0].signal.aborted, false);
  graph.pending[0].finish('shared');
  assert.deepEqual({ ...(await remaining).get('one') }, { id: 'one', name: 'shared' });

  const first = readerTwo.resolve(['one']);
  const second = readerTwo.resolve(['one']);
  await nextTurn();
  graph.pending[1].finish('new');
  const [a, b] = await Promise.all([first, second]);
  assert.notEqual(a.get('one'), b.get('one'));
  assert.throws(() => { a.get('one').name = 'local mutation'; }, TypeError);
  assert.equal(b.get('one').name, 'new');
  assert.equal(graph.tickets, 1);

  const lastDemand = new AbortController();
  const last = readerTwo.resolve(['two'], lastDemand.signal);
  await nextTurn();
  lastDemand.abort();
  await assert.rejects(last, { name: 'AbortError' });
  assert.equal(graph.pending[2].signal.aborted, true);
  graph.pending[2].finish('ignored');
  await graph.withdraw();
  assert.throws(() => readerTwo.resolve(['two']), { name: 'AbortError' });
  assert.equal(right.service(graphRead), undefined);
  await host.shutdown();
});

test('overlapping qualified Entity requests share eligible identities in bounded batches', async () => {
  const host = createApplicationHost();
  const graph = createGraphFixture(host);
  const createConsumer = registerConsumer(host);
  await host.startServices();
  const first = await createConsumer();
  const second = await createConsumer();
  const a = first.service(graphRead);
  const b = second.service(graphRead);
  const ids = Array.from({ length: 103 }, (_, n) => '00000000-0000-4000-8000-' + String(n + 1).padStart(12, '0'));
  const targets = ids.map(id => cabinetKnowledgeTarget(graph.cabinet, 'entities', id));

  const large = a.resolveReferences(targets.slice(0, 101));
  await nextTurn();
  const overlap = b.resolveReferences([targets[100], ids[99], targets[101]]);
  await nextTurn();
  assert.deepEqual(graph.pending.map(call => call.body.ids.length), [100, 1, 1]);
  assert.deepEqual(graph.pending.flatMap(call => call.body.ids), ids.slice(0, 102));
  for (const call of graph.pending) call.finish('canonical');
  assert.deepEqual((await large).map(hit => hit.record.id), ids.slice(0, 101));
  assert.deepEqual((await overlap).map(hit => hit.record.id), [ids[100], ids[99], ids[101]]);

  const retiring = a.resolveReferences([targets[99], targets[100]]);
  const surviving = b.resolveReferences([targets[100], targets[102]]);
  await nextTurn();
  const batch = graph.pending[3];
  assert.deepEqual(batch.body.ids, [ids[99], ids[100], ids[102]]);
  await first.close();
  await assert.rejects(retiring, { name: 'AbortError' });
  assert.equal(batch.signal.aborted, false);
  batch.finish('shared');
  assert.deepEqual((await surviving).map(hit => hit.record.id), [ids[100], ids[102]]);
  const supplied = { ...targets[0] };
  const captured = b.resolveReferences([supplied, targets[1]]);
  supplied.id = ids[1];
  await nextTurn();
  assert.deepEqual(graph.pending[4].body.ids, [ids[0], ids[1]]);
  graph.pending[4].finish('captured');
  assert.deepEqual((await captured).map(hit => hit.record.id), [ids[0], ids[1]]);
  await host.shutdown();
});

test('a commit invalidates an already resolved identity in an undelivered compound result', async () => {
  const host = createApplicationHost();
  const graph = createGraphFixture(host);
  const createConsumer = registerConsumer(host);
  await host.startServices();
  const a = (await createConsumer()).service(graphRead);
  const b = (await createConsumer()).service(graphRead);
  const id = '00000000-0000-4000-8000-000000000001';
  const other = '00000000-0000-4000-8000-000000000002';
  const single = a.resolveReferences([id]);
  await nextTurn();
  const combined = b.resolveReferences([id, other]);
  await nextTurn();
  assert.deepEqual(graph.pending.map(read => read.body.ids), [[id],[other]]);
  graph.pending[0].finish('old revision');
  assert.equal((await single)[0].record.name, 'old revision');
  await nextTurn();
  graph.publish({ kind: 'entities', id, sequence: 1 });
  await assert.rejects(combined, { code: 'changed' });
  assert.equal(graph.pending[1].signal.aborted, true);
  graph.pending[1].finish('late peer');
  await host.shutdown();
});

test('commits invalidate matching work and reactivation never joins an older scope', async () => {
  const host = createApplicationHost();
  const graph = createGraphFixture(host);
  const createConsumer = registerConsumer(host);
  await host.startServices();
  const ctx = await createConsumer();
  assert.throws(() => ctx.service(graphWrite), /mutation role refused/);
  const reader = ctx.service(graphRead);
  const affected = reader.resolve(['one']);
  const unaffected = reader.resolve(['two']);
  const anotherRole = ctx.service(graphReconcile).resolve(['two']);
  const composite = reader.inspect('claims', 'claim');
  await nextTurn();
  assert.equal(graph.pending.length, 4);
  graph.publish({ kind: 'entities', id: 'one' });
  await assert.rejects(affected, { code: 'changed' });
  await assert.rejects(composite, { code: 'changed' });
  for (const request of graph.pending) {
    const superseded = request.body.ids?.[0] === 'one' || request.body.kind === 'claims';
    assert.equal(request.signal.aborted, superseded);
    request.finish(request.role === 'reconciler' ? 'other role' : 'unaffected');
  }
  assert.equal((await unaffected).get('two').name, 'unaffected');
  assert.equal((await anotherRole).get('two').name, 'other role');

  const nextRead = reader.resolve(['one']);
  await nextTurn();
  graph.publish({ kind: 'entities', id: 'one', sequence: 1 });
  graph.publish({ kind: 'entities', id: 'one', sequence: 0 });
  assert.equal(graph.pending[4].signal.aborted, false);
  graph.pending[4].finish('current');
  assert.equal((await nextRead).get('one').name, 'current');

  const old = reader.resolve(['one']);
  await nextTurn();
  graph.switchCabinet();
  const newReader = ctx.service(graphRead);
  const fresh = newReader.resolve(['one']);
  await assert.rejects(old, { name: 'AbortError' });
  await nextTurn();
  assert.notEqual(graph.pending[5].body.ticket, graph.pending[6].body.ticket);
  graph.pending[5].finish('prior activation');
  graph.pending[6].finish('fresh activation');
  assert.equal((await fresh).get('one').name, 'fresh activation');
  await host.shutdown();
});

test('committed events ignore a failing subscriber, withdrawal and duplicate delivery', async t => {
  const report = t.mock.method(console, 'error', () => {});
  const host = createApplicationHost();
  const graph = createGraphFixture(host);
  const createConsumer = registerConsumer(host);
  await host.startServices();
  const first = await createConsumer();
  const second = await createConsumer();
  const stopped = await createConsumer();
  const changes = [];
  first.service(graphRead).observe(() => { throw Error('Individual observer failed'); });
  second.service(graphRead).observe(event => changes.push(event.id));
  stopped.service(graphRead).observe(() => assert.fail('Retired subscriber received an event'));
  await nextTurn();
  await stopped.close();
  graph.publish({ kind: 'entities', id: 'first', sequence: 3 });
  await nextTurn();
  graph.publish({ kind: 'entities', id: 'first', sequence: 3 });
  graph.publish({ kind: 'entities', id: 'older', sequence: 2 });
  graph.publish({ kind: 'entities', id: 'second', sequence: 4 });
  await nextTurn();
  assert.deepEqual(changes, ['first', 'second']);
  assert.equal(report.mock.callCount(), 1);
  await host.shutdown();
});

test('native Document leases share authored work without Graph or Identity and keep dirty decisions', async () => {
  const disk = memoryStorage();
  const system = memoryStorage();
  await disk.replace('letter.ink', null, JSON.stringify(newDocument('letter', 'original')));
  const transport = {
    storage(_root, internal) { return internal ? system : disk; },
    async call(op) {
      if (op === 'activate') return { id: 'root', choice: 'fixture', name: 'Fixture' };
      if (op === 'inspect') return { name: 'letter.ink', source: 'letter', token: 'saved', text: (await disk.read('letter.ink')).bytes };
      if (op === 'release-root' || op === 'release-source') return;
      assert.fail('Unexpected Document request ' + op);
    },
  };
  const diagnostics = [];
  const resources = createResourceService(transport, mediaServices());
  const documents = createDocumentGateway(resources.participants);
  const host = createApplicationHost({
    authorityManagedServices: [documents.authorityAdapter],
    report: error => diagnostics.push(error.message),
  });
  resources.bindHost(host.authenticate);
  const cabinet = await resources.prepare('fixture', 'open');
  resources.use(cabinet);
  const withdraw = host.register(documents);
  const removeFailedGraph = host.register({
    key: 'unavailable/graph@1',
    title: 'Unavailable Knowledge',
    resident: { provides: [graphRead] },
    start() { throw Error('Graph unavailable'); },
  });
  const createConsumer = registerConsumer(host);
  await host.startServices();
  assert.deepEqual(diagnostics, ['Graph unavailable']);
  const first = await createConsumer();
  const second = await createConsumer();
  const left = requireDocumentGateway(first);
  const right = requireDocumentGateway(second);
  const present = () => assert.fail('A native lease allocated a presentation');
  const acquire = (port, ctx) => port.acquire({ grant: ctx.grant, request: { key: 'letter.ink' }, present });
  await assert.rejects(acquire(left, second), /different Application/);
  const a = await acquire(left, first);
  const b = await acquire(right, second);
  const independent = await createConsumer();
  const copy = await requireDocumentGateway(independent).acquire({
    grant: independent.grant,
    request: { seed: { name: 'Detached', key: 'letter.ink', text: 'original' } },
    present,
  });
  assert.equal(a.lease.epoch, b.lease.epoch);
  assert.notEqual(a.lease, b.lease);
  const editor = a.lease.editor(a.lease.first);
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'pending ' }, editor.revision);
  assert.equal(b.lease.dirty, true);
  assert.notEqual(b.lease.epoch, copy.lease.epoch);
  assert.equal(copy.lease.editor(copy.lease.first).read(), 'original');
  await removeFailedGraph();
  const graph = createGraphFixture(host);
  await host.startServices();
  const pending = second.service(graphRead).resolve(['one']);
  await nextTurn();
  await graph.withdraw();
  await assert.rejects(pending, { name: 'AbortError' });
  graph.pending[0].finish('obsolete');
  assert.equal(left.wouldDiscard(a, new Set([first.id])), false);
  assert.equal(left.wouldDiscard(a, new Set([first.id, second.id])), true);
  await assert.rejects(left.save(b), /unavailable to this borrower/);
  assert.equal(await first.close(), true);
  assert.equal(b.lease.needsCloseDecision, true);
  assert.equal((await disk.read('letter.ink')).bytes.includes('pending '), false);
  await withdraw();
  await assert.rejects(acquire(right, second), reason => reason === 'withdraw');
  assert.equal(right.wouldDiscard(b, new Set([second.id])), true);
  await right.save(b);
  assert.equal(b.lease.dirty, false);
  assert.equal((await disk.read('letter.ink')).bytes.includes('pending '), true);
  await host.shutdown();
  await resources.release(cabinet);
});
