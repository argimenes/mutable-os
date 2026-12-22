/** Focused Scry controls exercise the admitted Graph facade and the exact asynchronous confirmation.
 * Glossary. [Uncertain write](../../ontology/glossary.md#term-uncertain-write) is an immutable request whose outcome needs acknowledgement.
 * [Captured invocation](../../ontology/glossary.md#term-captured-invocation) supplies the original source and authority. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import Database from 'better-sqlite3';
import { createApplicationHost } from '@metamorphosis/chrysalis-i1/desktop';
import { cabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { createGraphGateway, graphCreateEntity, graphWrite } from '../mutable/graph-gateway.mjs';
import { createScryRecovery, confirmScryMention } from '../mutable/providers/scry-operations.mts';
import { installScryInputProvider } from '../mutable/providers/scry-input.mts';
import { observeLiveEntityMembership } from '../mutable/document-gateway.mts';
import { canonicalEntityPage } from '../../../src/knowledge-sqlite/cardex-query.mjs';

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

test('one Scry installation routes two eligible sessions and releases only the closing session', () => {
  const desktop = new AbortController(), first = new AbortController(), second = new AbortController();
  const provider = installScryInputProvider(desktop.signal);
  const observed = [];
  const left = provider.open(first.signal, mode => { observed.push(['left', mode]); return 'consume'; });
  const right = provider.open(second.signal, mode => { observed.push(['right', mode]); return 'consume'; });
  const enter = { key: 'Enter' };
  left.enter('query');
  right.enter('command');
  assert.equal(left.route(enter), true);
  assert.equal(right.route(enter), true);
  left.enter('command');
  first.abort();
  assert.equal(left.route(enter), false);
  assert.equal(right.route(enter), true);
  desktop.abort();
  assert.equal(right.route(enter), false);
  assert.deepEqual(observed, [['left', 'query'], ['right', 'command'], ['right', 'command']]);
});

test('live membership projects each admitted header once and retains qualified coverage', () => {
  let headers = 0;
  const distinct = observeLiveEntityMembership({ semantics: { headers() {
    headers++;
    return [{ value: target }, { value: id }, { value: null }, { value: { ...target, cabinet: id } }];
  } } }, cabinet, true);
  assert.ok(headers >= 1);
  assert.deepEqual(distinct.targets, [target]);
  assert.equal(distinct.inspected, 4 * headers);
  assert.equal(distinct.unsupported, 2 * headers);
});

test('canonical scope filters before pagination and binds continuation to the SQL observation', () => {
  const db = new Database(':memory:');
  try {
    db.exec(`
      CREATE TABLE Entity(guid TEXT PRIMARY KEY,name TEXT,nameKey TEXT,typename TEXT,revision INTEGER,description TEXT,deletedUtc TEXT);
      CREATE TABLE EntityAlias(guid TEXT,entityGuid TEXT,alias TEXT,aliasKey TEXT,origin TEXT);
      INSERT INTO Entity VALUES
        ('a','Ángel','ángel','Person',0,'Named',null),
        ('b','Beatriz','beatriz','Person',0,'Aliased',null),
        ('c','Catarina','catarina','Person',0,'Unmatched',null),
        ('d','Ángel','ángel','Person',0,'Outside the member set',null);
      INSERT INTO EntityAlias VALUES ('x','b','Ángel','ángel','imported'),('y','c','Ángel','ángel','observed');
    `);
    const request = { connection: 'cabinet-reader-1', term: 'A\u0301NGEL', field: 'name-or-alias',
      match: 'exact', sort: 'name', members: ['a','b','c','missing'], limit: 1 };
    const first = canonicalEntityPage(db, request);
    assert.equal(first.total, 2);
    assert.equal(first.unresolved, 1);
    assert.equal(first.rows[0].id, 'b');
    assert.deepEqual(first.rows[0].forms, [{ kind: 'alias', wording: 'Ángel', origin: 'imported' }]);
    const second = canonicalEntityPage(db, { ...request, after: first.next });
    assert.equal(second.rows[0].id, 'a');
    assert.deepEqual(second.rows[0].forms, [{ kind: 'name', wording: 'Ángel' }]);
    assert.throws(() => canonicalEntityPage(db, { ...request, connection: 'cabinet-reader-2', after: first.next }), { code: 'changed' });
    assert.throws(() => canonicalEntityPage(db, { ...request, members: ['a','b'], after: first.next }), { code: 'changed' });
    db.prepare('UPDATE Entity SET revision=1 WHERE guid=?').run('b');
    assert.throws(() => canonicalEntityPage(db, { ...request, after: first.next }), { code: 'changed' });
    assert.equal(canonicalEntityPage(db, { ...request, term: '%', match: 'contains' }).total, 0);
  } finally {
    db.close();
  }
});


test('canonical rank partition returns exact stored sort keys and rejects a changed observation', () => {
  const db = new Database(':memory:');
  try {
    db.exec(`
      CREATE TABLE Entity(guid TEXT PRIMARY KEY,name TEXT,nameKey TEXT,typename TEXT,revision INTEGER,description TEXT,deletedUtc TEXT);
      CREATE TABLE EntityAlias(guid TEXT,entityGuid TEXT,alias TEXT,aliasKey TEXT,origin TEXT);
      INSERT INTO Entity VALUES ('a','Alpha','alpha',NULL,0,'one',NULL), ('b','Beta','beta','Person',0,'two',NULL);
    `);
    const query = { connection: 'rank-reader', term: '', field: 'name', match: 'contains',
      sort: 'type', members: ['a','b','missing'], limit: 100, rankOnly: true };
    const ranks = canonicalEntityPage(db, query);
    assert.deepEqual(ranks.ranks, [{ id: 'a', nameKey: 'alpha', kind: null }, { id: 'b', nameKey: 'beta', kind: 'Person' }]);
    assert.equal(ranks.rows.length, 0);
    assert.equal(ranks.unresolved, 1);
    assert.ok(ranks.consistency);
    db.prepare("UPDATE Entity SET nameKey='changed' WHERE guid='a'").run();
    assert.throws(() => canonicalEntityPage(db, { ...query, consistency: ranks.consistency }), { code: 'changed' });
  } finally { db.close(); }
});
