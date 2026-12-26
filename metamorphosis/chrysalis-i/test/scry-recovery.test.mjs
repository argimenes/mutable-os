/** Focused Scry controls exercise the admitted Graph facade and the exact asynchronous confirmation.
 * Glossary. [Uncertain write](../../ontology/glossary.md#term-uncertain-write) is an immutable request whose outcome needs acknowledgement.
 * [Captured invocation](../../ontology/glossary.md#term-captured-invocation) supplies the original source and authority. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import Database from 'better-sqlite3';
import { createApplicationHost } from '@metamorphosis/chrysalis-i1/desktop';
import { cabinetKnowledgeTarget, entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { createGraphGateway, graphCreateEntity, graphWrite } from '../mutable/graph-gateway.mjs';
import { createScryRecovery, confirmScryMention } from '../mutable/providers/scry-operations.mts';
import { installScryInputProvider } from '../mutable/providers/scry-input.mts';
import { observeLiveEntityMembership } from '../mutable/document-gateway.mts';
import { migrate } from '../../../src/knowledge-sqlite/schema.mjs';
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
    migrate(db, 'mutable', { fresh: true });
    db.exec(`INSERT INTO Entity(guid,name,nameKey,typename,revision,description,deletedUtc) VALUES
        ('a','Ángel','ángel','Person',0,'Named',null),
        ('b','Beatriz','beatriz','Person',0,'Aliased',null),
        ('c','Catarina','catarina','Person',0,'Unmatched',null),
        ('d','Ángel','ángel','Person',0,'Outside the member set',null);
      INSERT INTO EntityAlias(guid,entityGuid,alias,aliasKey,origin) VALUES ('x','b','Ángel','ángel','imported'),('y','c','Ángel','ángel','observed');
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
    migrate(db, 'mutable', { fresh: true });
    db.exec(`INSERT INTO Entity(guid,name,nameKey,typename,revision,description,deletedUtc) VALUES ('a','Alpha','alpha',NULL,0,'one',NULL), ('b','Beta','beta','Person',0,'two',NULL);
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

/** The local filter reads eligible range descriptors once and retains actual
 * wording independently of Graph sort. Exercise sparse empty continuation,
 * qualified identity, unsupported extent and cross-chunk Unicode. */
test('linked wording traverses large explicit demand, caches valid wording, and never counts raw text', async t => {
  const { createLiveLinkedTextDemand } = await import('../mutable/providers/scry-link-text.mts');
  const { entityTypes } = await import('../extensions/edition-mentions.mjs');
  const owner = 'document';
  const other = cabinetKnowledgeTarget(cabinet, 'entities', 'ac017aa3-15fd-40b5-85a3-9e9e52e3f17e');
  const long = 'a'.repeat(4095) + 'e\u0301' + 'a'.repeat(100000);
  const text = long + ' the Emperor the Emperor unlinked';
  const scalars = [...text];
  const longLength = [...long].length;
  const headers = Array.from({ length: 2003 }, (_, index) => ({
    document: owner, id: index + 1, value: index === 1 ? other : target,
  }));
  headers.push({ document: owner, id: 2004, value: { ...target, cabinet: other.id } });
  const start = longLength + 1;
  let traversalCalls = 0, inspected = 0, rangeReads = 0;
  const abort = new AbortController();
  const lease = {
    owner, revision: 1,
    semantics: {
      openHeaderTraversal(type) {
        traversalCalls++;
        let position = 0, first = true;
        return {
          next() {
            if (type !== entityTypes[0]) return { rows: [], done: true, visited: 0 };
            if (first) { first = false; return { rows: [], done: false, visited: 128 }; }
            const rows = headers.slice(position, position + 128);
            position += rows.length;
            return { rows, done: position === headers.length, visited: rows.length };
          },
          close() {},
        };
      },
      inspectPropertyExtents(property) {
        inspected++;
        if (property === 2003) return { kind: 'multiple', count: 100000 };
        const anchor = property === 1 ? { kind: 'range', start: 0, end: longLength }
          : { kind: 'range', start, end: start + 11 };
        return { kind: 'single', segment: { id: property, block: 'block', anchor } };
      },
    },
    editor() {
      return { length: scalars.length, readRange(start, end) {
        rangeReads++;
        return scalars.slice(start, end).join('');
      } };
    },
  };
  const demand = createLiveLinkedTextDemand(lease, cabinet, false, () => {}, abort.signal);
  const observed = await demand.membership();
  assert.equal(observed.headers.length, 2003);
  assert.equal(observed.targets.size, 2);
  assert.ok(observed.visited > 2000);
  const coldStart = performance.now();
  const match = await demand.match('the Emperor', true, abort.signal);
  const coldMs = performance.now() - coldStart;
  assert.equal(match.groups.get(entityReferenceKey(target)).count, 2000);
  assert.equal(match.groups.get(entityReferenceKey(other)).count, 1);
  assert.equal(match.unsupported, 2);
  const count = rangeReads;
  const warmStart = performance.now();
  const again = await demand.match('É', false, abort.signal);
  const warmMs = performance.now() - warmStart;
  assert.equal(again.groups.get(entityReferenceKey(target)).count, 1);
  assert.equal(rangeReads, count);
  assert.equal((await demand.match('unlinked', false, abort.signal)).groups.size, 0);
  assert.equal(inspected, 2003);
  assert.equal(traversalCalls, new Set(entityTypes).size);
  assert.ok(demand.work().cacheHits > 0);
  assert.ok(demand.work().attemptedScalars > 100000);
  assert.ok(demand.work().retainedBytes <= 1024 * 1024);
  t.diagnostic(JSON.stringify({ coldMs, warmMs, work: demand.work() }));
  abort.abort();
  assert.equal(demand.work().retainedBytes, 0);
  assert.throws(() => demand.membership(), /abort/i);
});

/** Use the actual SQL canonical membership predicate with a bounded transport
 * adapter. Independent active keys cross 21 batches and every display page
 * comes from the same ordered observation, including nullable kind keys. */
test('complete explicit membership has no 2000-key ceiling and pages global canonical order', async t => {
  const { assembleScryRanks, readScryRankPage, sameRankDemand } = await import('../mutable/providers/scry-link-text.mts');
  const db = new Database(':memory:');
  try {
    migrate(db, 'mutable', { fresh: true });
    const targets = new Map();
    const names = ['a', '𐀀', 'Ｚ', '\ue000'];
    const insert = db.prepare('INSERT INTO Entity(guid,name,nameKey,typename,revision,description,deletedUtc) VALUES(?,?,?,?,?,?,NULL)');
    const create = db.transaction(() => {
      for (let index = 0; index < 2101; index++) {
        const id = `00000000-0000-0000-0000-${String(index + 1).padStart(12, '0')}`;
        const target = cabinetKnowledgeTarget(cabinet, 'entities', id);
        targets.set(entityReferenceKey(target), target);
        const name = names[index % names.length];
        insert.run(id, name, name.normalize('NFKC').toLowerCase(), index % 2 ? null : 'Person', 0, 'description');
      }
    });
    create();
    let batches = 0, maxKeys = 0, maxRequestBytes = 0;
    const reader = { async search(_family, query) {
      const { canonical, ...rest } = query;
      batches++;
      maxKeys = Math.max(maxKeys, canonical.members.length);
      maxRequestBytes = Math.max(maxRequestBytes, Buffer.byteLength(JSON.stringify(query)));
      const page = canonicalEntityPage(db, { ...rest, ...canonical, connection: 'fixture',
        members: canonical.members.map(target => target.id) });
      return { ...page, ranks: page.ranks?.map(rank => ({ ...rank, target: cabinetKnowledgeTarget(cabinet, 'entities', rank.id) })),
        rows: page.rows.map(row => ({ ...row, target: cabinetKnowledgeTarget(cabinet, 'entities', row.id) })) };
    } };
    const signal = new AbortController().signal;
    const filter = { term: '', field: 'name', match: 'contains', sort: 'type' };
    const rankStart = performance.now();
    const rank = await assembleScryRanks(reader, targets, filter, signal);
    const rankMs = performance.now() - rankStart;
    assert.equal(rank.ranks.length, 2101);
    assert.equal(batches, 22);
    assert.equal(rank.work.partitions, 22);
    assert.ok(rank.work.comparisons <= 2101 * Math.ceil(Math.log2(22)));
    assert.equal(maxKeys, 100);
    assert.ok(maxRequestBytes < 20000);
    const plan = db.prepare('EXPLAIN QUERY PLAN SELECT e.guid,e.nameKey,e.typename FROM json_each(?) m CROSS JOIN Entity e ON e.guid=m.value WHERE e.deletedUtc IS NULL ORDER BY e.typename,e.nameKey,e.guid').all(JSON.stringify([...targets.values()].slice(0, 100).map(target => target.id)));
    assert.ok(plan.some(step => /SEARCH e USING INDEX.*guid/.test(step.detail)));
    assert.ok(!plan.some(step => /SCAN e\b/.test(step.detail)));
    t.diagnostic(JSON.stringify({ rankMs, maxKeys, maxRequestBytes, work: rank.work, plan }));
    const expected = db.prepare('SELECT guid FROM Entity ORDER BY typename,nameKey,guid').all().map(row => row.guid);
    assert.deepEqual(rank.ranks.map(row => row.id), expected);
    assert.equal(await sameRankDemand(rank, targets, filter, signal), true);
    const page = await readScryRankPage(reader, rank, 2080, 20, signal);
    assert.deepEqual(page.rows.map(row => row.id), expected.slice(2080, 2100));
    assert.equal(page.total, 2101);
    const last = await readScryRankPage(reader, rank, Number(page.next), 20, signal);
    assert.deepEqual(last.rows.map(row => row.id), expected.slice(2100));
    assert.equal(last.next, undefined);
    db.prepare("UPDATE Entity SET nameKey='changed' WHERE guid=?").run(expected[0]);
    await assert.rejects(readScryRankPage(reader, rank, 0, 20, signal), { code: 'changed' });
  } finally { db.close(); }
});

test('wording cache eviction changes acquisition work without truncating discovery', async () => {
  const { createLiveLinkedTextDemand } = await import('../mutable/providers/scry-link-text.mts');
  const { entityTypes } = await import('../extensions/edition-mentions.mjs');
  const length = 150000;
  const text = 'x'.repeat(length) + 'y'.repeat(length);
  const headers = [1, 2].map(id => ({ id, document: 'owner', value: target }));
  const lease = { owner: 'owner', revision: 1, semantics: {
    openHeaderTraversal(type) {
      return { next: () => ({ rows: type === entityTypes[0] ? headers : [], done: true, visited: type === entityTypes[0] ? 2 : 0 }), close() {} };
    },
    inspectPropertyExtents(id) {
      return { kind: 'single', segment: { id, block: 'text', anchor: { kind: 'range', start: (id - 1) * length, end: id * length } } };
    },
  }, editor() { return { length: text.length, readRange: (start, end) => text.slice(start, end) }; } };
  const lifetime = new AbortController();
  const demand = createLiveLinkedTextDemand(lease, cabinet, false, () => {}, lifetime.signal);
  assert.equal((await demand.match('x', false, lifetime.signal)).groups.get(entityReferenceKey(target)).count, 1);
  const before = demand.work();
  assert.equal((await demand.match('y', false, lifetime.signal)).groups.get(entityReferenceKey(target)).count, 1);
  const after = demand.work();
  assert.ok(after.evictions > before.evictions);
  assert.ok(after.rangeReads > before.rangeReads);
  assert.ok(after.retainedBytes <= 1024 * 1024);
  lifetime.abort();
  assert.equal(demand.work().retainedBytes, 0);
});

/** Compare all globally merged IDs against an independent UTF-8/date oracle,
 * with date/name distribution deliberately unrelated to partition position.
 * SQLite canonical query is the physical owner for each rank and summary. */
test('canonical name and insertion date order across all 2101 keys, both directions, ties and unknown', async t => {
  const { assembleScryRanks, readScryRankPage, sameRankDemand } = await import('../mutable/providers/scry-link-text.mts');
  const db = new Database(':memory:');
  try {
    migrate(db, 'mutable', { fresh: true });
    const targets = new Map();
    const names = ['a', '𐀀', 'Ｚ', '\ue000'];
    const unknown = [null, '2024-01-01T24:00:00.000Z', '2023-02-29T00:00:00.000Z',
      '2024-01-01T00:00:00Z', '2024-01-01T00:00:00.000+00:00', '2024-02-30T00:00:00.000Z'];
    const insert = db.prepare('INSERT INTO Entity(guid,name,nameKey,typename,revision,description,deletedUtc,createdUtc) VALUES(?,?,?,?,?,?,NULL,?)');
    const fixture = [];
    db.transaction(() => {
      for (let index = 0; index < 2101; index++) {
        const id = `00000000-0000-0000-0000-${String(index + 1).padStart(12, '0')}`;
        const target = cabinetKnowledgeTarget(cabinet, 'entities', id);
        targets.set(entityReferenceKey(target), target);
        const name = names[index % names.length], nameKey = name.normalize('NFKC').toLowerCase();
        const addedUtc = index % 11 === 0 ? null : new Date(Date.UTC(2024, 0, 1 + ((index * 137) % 83))).toISOString();
        const raw = addedUtc ?? unknown[Math.floor(index / 11) % unknown.length];
        fixture.push({ id, nameKey, addedUtc });
        insert.run(id, name, nameKey, 'Person', 0, 'description', raw);
      }
    })();
    const stats = [];
    let batches = 0, maxKeys = 0, maxBytes = 0, responseBytes = 0;
    const reader = { async search(_family, query) {
      const { canonical, ...rest } = query;
      batches++;
      maxKeys = Math.max(maxKeys, canonical.members.length);
      maxBytes = Math.max(maxBytes, Buffer.byteLength(JSON.stringify(query)));
      const page = canonicalEntityPage(db, { ...rest, ...canonical, sort: canonical.orderBy ?? rest.sort,
        connection: 'date-rank-fixture', members: canonical.members.map(target => target.id) });
      responseBytes += Buffer.byteLength(JSON.stringify(page));
      return { ...page, ranks: page.ranks?.map(rank => ({ ...rank, target: cabinetKnowledgeTarget(cabinet, 'entities', rank.id) })),
        rows: page.rows.map(row => ({ ...row, target: cabinetKnowledgeTarget(cabinet, 'entities', row.id) })) };
    } };
    const signal = new AbortController().signal;
    const bytes = (a,b) => Buffer.compare(Buffer.from(a), Buffer.from(b));
    for (const sort of ['name','created']) for (const direction of ['asc','desc']) {
      const filter = { term: '', field: 'name', match: 'contains', sort, direction };
      const multiplier = direction === 'asc' ? 1 : -1;
      const expected = [...fixture].sort((left,right) => {
        if (sort === 'created') {
          if (left.addedUtc === null && right.addedUtc !== null) return 1;
          if (right.addedUtc === null && left.addedUtc !== null) return -1;
          return multiplier * bytes(left.addedUtc ?? '', right.addedUtc ?? '') || bytes(left.id,right.id);
        }
        return multiplier * bytes(left.nameKey,right.nameKey) || bytes(left.id,right.id);
      });
      batches = maxKeys = maxBytes = responseBytes = 0;
      const start = performance.now();
      const assembly = await assembleScryRanks(reader, targets, filter, signal);
      const elapsed = performance.now() - start;
      assert.deepEqual(assembly.ranks.map(row => row.id), expected.map(row => row.id));
      assert.equal(batches, 22);
      assert.equal(maxKeys, 100);
      if (sort === 'created') assert.deepEqual(assembly.ranks.map(row => row.addedUtc), expected.map(row => row.addedUtc));
      else assert.ok(assembly.ranks.every(row => !Object.hasOwn(row,'addedUtc')));
      const first = await readScryRankPage(reader, assembly, 0, 20, signal);
      const later = await readScryRankPage(reader, assembly, 2080, 20, signal);
      assert.deepEqual(first.rows.map(r=>r.id), expected.slice(0,20).map(r=>r.id));
      assert.deepEqual(later.rows.map(r=>r.id), expected.slice(2080,2100).map(r=>r.id));
      assert.equal(await sameRankDemand(assembly, targets, {...filter,direction: direction==='asc'?'desc':'asc'}, signal), false);
      const cabinetQuery = {...filter,connection:'cabinet-date',limit:20};
      const cabinetFirst = canonicalEntityPage(db,cabinetQuery);
      assert.deepEqual(cabinetFirst.rows.map(r=>r.id),expected.slice(0,20).map(r=>r.id));
      assert.throws(()=>canonicalEntityPage(db,{...cabinetQuery,direction:direction==='asc'?'desc':'asc',after:cabinetFirst.next}),{code:'changed'});
      assert.throws(()=>canonicalEntityPage(db,{...cabinetQuery,sort:sort==='name'?'created':'name',after:cabinetFirst.next}),{code:'changed'});
      stats.push({sort,direction,elapsed,rankPartitions:assembly.work.partitions, comparisons:assembly.work.comparisons,maxKeys,maxBytes,responseBytes});
    }
    const filter = {term:'',field:'name',match:'contains',sort:'created',direction:'desc'};
    const initial = await assembleScryRanks(reader,targets,filter,signal);
    const stamp = initial.consistency;
    // An independent commit changes SQL consistency even if it cannot change
    // this partition's membership. No stale snapshot may admit consent.
    db.prepare("UPDATE Entity SET description='changed' WHERE guid=?").run(fixture.at(-1).id);
    assert.throws(()=>canonicalEntityPage(db,{...filter,members:[],rankOnly:true,limit:100,connection:'date-rank-fixture',consistency:stamp}),{code:'changed'});
    await assert.rejects(readScryRankPage(reader,initial,0,20,signal),{code:'changed'});
    let enteredPartitions=0;
    const interruptedReader = {async search(family,query){
      if(++enteredPartitions===2)
        db.prepare("UPDATE Entity SET description='during rank assembly' WHERE guid=?").run(fixture.at(-1).id);
      return reader.search(family,query);
    }};
    await assert.rejects(assembleScryRanks(interruptedReader,targets,filter,signal),{code:'changed'});
    assert.equal(enteredPartitions,2);
    t.diagnostic(JSON.stringify(stats));
  } finally { db.close(); }
});

test('a spatial address and availability description cannot redeem a passage or acquire Knowledge', async () => {
  const {createContextualScryDefinition,contextualScryKey} = await import('../mutable/providers/scry-context.mts');
  const {scryAvailability} = await import('../mutable/providers/scry-publication.mts');
  const host = createApplicationHost();
  let source, borrows = 0;
  host.register({key:'test/address@1',title:'Address',start(context) {
    source = context;
    context.publish(new Map([[scryAvailability,'folio']]));
    return {};
  }});
  const deny = ()=>{ borrows++; throw Error('Unexpected grant'); };
  host.register(createContextualScryDefinition(deny,deny,new AbortController().signal,{}));
  await host.launch('test/address@1');
  await assert.rejects(source.launch(contextualScryKey,{sourceId:source.id,argument:{}}),/live Folio passage/);
  assert.equal(borrows,0);
});
