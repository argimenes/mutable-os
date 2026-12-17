/** Focused Scry controls exercise the admitted Graph facade and the exact asynchronous confirmation.
 * Glossary. [Uncertain write](../../ontology/glossary.md#term-uncertain-write) is an immutable request whose outcome needs acknowledgement.
 * [Captured invocation](../../ontology/glossary.md#term-captured-invocation) supplies the original source and authority. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApplicationHost } from '@metamorphosis/chrysalis-i1/desktop';
import { cabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { createGraphGateway, graphCreateEntity, graphWrite } from '../mutable/graph-gateway.mjs';
import { createScryRecovery, confirmScryMention } from '../mutable/providers/scry-operations.mts';

const cabinet = 'b6850bc3-715c-4317-a0be-3da0cd37c024';
const id = '95d85643-549a-4bf1-999d-6dd217dc3872';
const target = cabinetKnowledgeTarget(cabinet, 'entities', id);
const record = { id, cabinet, target, name: 'Leonardo' };
const request = Object.freeze({ cabinet, id, expected: null,
  operationId: '14a2c72b-1210-4790-95e4-15fd06426f8e', origin: 'origin', name: 'Leonardo' });

test('Graph Gateway checks creation-only grants and expected absence before the writer transport', async () => {
  const host = createApplicationHost();
  const activation = { root: 'root', signal: new AbortController().signal };
  const calls = [];
  const transport = { signal: activation.signal, observeKnowledge: () => () => {},
    async call(op, body) {
      calls.push([op, body]);
      if (op === 'knowledge-acquire') return { cabinet, ticket: 'ticket' };
      if (op === 'knowledge-write') return record;
    },
  };
  host.register(createGraphGateway(transport, () => activation, () => 'current',
    (grant, role) => host.authenticate(grant)?.definition === 'test/contextual-scry@1' && role === 'entity-creator'));
  const apps = new Map();
  for (const key of ['test/contextual-scry@1', 'test/candidate-scry@1']) {
    host.register({ key, title: key, start(ctx) { apps.set(key, ctx); return {}; } });
  }
  await host.startServices();
  await host.launch('test/contextual-scry@1');
  await host.launch('test/candidate-scry@1');
  const creator = apps.get('test/contextual-scry@1').service(graphCreateEntity);
  assert.throws(() => apps.get('test/candidate-scry@1').service(graphCreateEntity), /role refused/);
  assert.throws(() => apps.get('test/contextual-scry@1').service(graphWrite), /role refused/);
  assert.deepEqual(Object.keys(creator).sort(), ['captureOrigin', 'create', 'identify']);
  await assert.rejects(creator.create({ ...request, expected: 1 }), /expected absence/i);
  assert.equal(calls.length, 0);
  await assert.rejects(creator.create({ ...request, cabinet: id }), /Cabinet/);
  assert.equal(calls.filter(([op]) => op === 'knowledge-write').length, 0);
  const created = await creator.create(request);
  assert.equal(created.id, record.id);
  assert.deepEqual({ ...created.target }, target);
  assert.deepEqual(calls.filter(([op]) => op === 'knowledge-write').map(([, body]) => body.change),
    [{ id, fields: { name: 'Leonardo' }, expected: null, operationId: request.operationId }]);
});

test('an A→B→A gesture cannot reuse the original exact Entity confirmation', async () => {
  let completeRead;
  let intent = {};
  const captured = intent;
  const reader = { resolveReferences: () => new Promise(resolve => { completeRead = resolve; }) };
  let writes = 0;
  const confirm = () => confirmScryMention({ reader, target, signal: new AbortController().signal,
    current: () => captured === intent, write: () => { writes++; } });
  const pending = confirm();
  intent = { candidate: 'B' };
  intent = { candidate: 'A' };
  completeRead([{ status: 'resolved', record }]);
  await assert.rejects(pending, /changed/i);
  assert.equal(writes, 0);
});

test('settled unconfirmed abandonment releases only matching local recovery', async () => {
  const recovery = createScryRecovery();
  const canonical = new Map();
  let settle;
  const attempt = recovery.submit(request, async value => {
    canonical.set(value.operationId, record);
    await new Promise(resolve => { settle = resolve; });
    throw Object.assign(Error('Lost acknowledgement'), { code: 'uncertain' });
  });
  const inFlight = recovery.read(cabinet);
  assert.equal(inFlight.phase, 'pending');
  assert.equal(recovery.abandon(inFlight), false);
  settle();
  assert.equal((await attempt).phase, 'unconfirmed');
  const unconfirmed = recovery.read(cabinet);
  assert.equal(unconfirmed.request, request);
  assert.equal(recovery.abandon(unconfirmed), true);
  assert.equal(recovery.read(cabinet), undefined);
  assert.equal(canonical.get(request.operationId), record);
  assert.equal(canonical.size, 1);
  const successor = { ...request, operationId: id };
  await recovery.submit(successor, async () => record);
  assert.equal(recovery.abandon(unconfirmed), false);
  assert.equal(recovery.read(cabinet).request, successor);
});
