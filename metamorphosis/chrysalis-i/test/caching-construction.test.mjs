/** Construction controls for the changed Resolver, Graph Gateway and saved page
 * boundaries. Use deterministic in-memory sources and count ordinary calls.
 *
 * Glossary
 * [Epoch](../../ontology/glossary.md#term-epoch) — one reconstructed writer lifetime.
 * [Qualified Knowledge identity](../../ontology/glossary.md#term-qualified-identity) — Cabinet, family and GUID.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import Database from 'better-sqlite3';
import { createRegistry } from '@metamorphosis/chrysalis-i1';
import { installFoundation } from '@metamorphosis/chrysalis-i1/foundation';
import { createApplicationHost } from '@metamorphosis/chrysalis-i1/desktop';
import { commandRegistry, createResolver, installCommands, memoryStorage, newDocument } from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { createResourceService } from '../mutable/resources.mts';
import { createDocumentGateway, requireDocumentGateway } from '../mutable/document-gateway.mts';
import { createGraphGateway, graphRead, graphReconcile } from '../mutable/graph-gateway.mjs';
import { cabinetKnowledgeTarget } from '../media/knowledge-reference.mjs';
import { createNativeCorpus } from '../host/native-corpus.mjs';
import { nativeProjectionProfile } from '../../../src/knowledge-sqlite/native-block-index.mjs';

test('acknowledged capture becomes a proof-pending candidate and fresh demand bypasses it', async () => {
  const registry = createRegistry();
  installFoundation(registry);
  const commands = commandRegistry();
  installCommands(commands);
  const installed = Promise.withResolvers(), continueSave = Promise.withResolvers();
  let holdSave = false;
  const storage = memoryStorage(async stage => {
    if (holdSave && stage === 'ack') {
      installed.resolve();
      await continueSave.promise;
    }
  });
  const key = 'notes.ink', image = newDocument('document', 'original');
  await storage.replace(key, null, JSON.stringify(image));
  const offers = [];
  const resolver = createResolver({
    registry, commands, storage,
    async readDocumentSource(key, { previousToken }) {
      const recorded = await storage.read(key);
      offers.push(previousToken);
      const proof = { owner: image.owner, root: image.root, token: recorded.token, observation: 'checked' };
      return previousToken === recorded.token ? { ...proof, kind: 'exact-wire' }
        : { ...proof, kind: 'native', bytes: recorded.bytes };
    },
  });
  resolver.selectClosedWireActivation?.(new AbortController().signal);
  const writer = await resolver.open(key);
  const editor = writer.editor(writer.first);
  editor.dispatch({ kind: 'replace', start: 0, end: 8, text: 'A' }, writer.revision);
  holdSave = true;
  const saving = writer.save();
  await installed.promise;
  editor.dispatch({ kind: 'replace', start: 0, end: 1, text: 'B' }, writer.revision);
  continueSave.resolve();
  await saving;
  assert.equal(editor.read(), 'B');
  assert.equal(writer.dirty, true);
  const savedToken = resolver.readAcknowledgedGeneration(key, writer.epoch);
  const epoch = writer.epoch;
  writer.close({ discard: true });
  const reopened = await resolver.open(key);
  assert.notEqual(reopened.epoch, epoch);
  assert.equal(reopened.editor(reopened.first).read(), 'A');
  assert.equal(offers[1], savedToken);
  reopened.close();
  const fresh = await resolver.open(key, { fresh: true });
  assert.equal(offers[2], undefined);
  fresh.close();
});

test('observed Graph fields reuse only after ticket admission and yield to admitted invalidation', async t => {
  const activation = { root: 'root', signal: new AbortController().signal };
  const cabinet = '00000000-0000-0000-0000-000000000010';
  const id = '00000000-0000-0000-0000-000000000001';
  const target = cabinetKnowledgeTarget(cabinet, 'entities', id);
  let readCalls = 0, revision = 0, sequence = 0, notice, refuseReconciler = false;
  const tickets = [];
  const transport = {
    signal: new AbortController().signal,
    observeKnowledge(read) { notice = read; return () => {}; },
    async call(op, payload) {
      if (op === 'knowledge-acquire') {
        tickets.push(payload.role);
        if (payload.role === 'reconciler' && refuseReconciler)
          throw Object.assign(Error('Ticket refused'), { code: 'unavailable' });
        return { ticket: payload.role, cabinet, noticeSequence: sequence };
      }
      if (op === 'knowledge-release') return;
      assert.equal(op, 'knowledge-references');
      readCalls++;
      return [{ id, target, revision, name: 'name ' + revision }];
    },
  };
  const host = createApplicationHost();
  host.register(createGraphGateway(transport, () => activation, () => undefined, () => true));
  let context;
  host.register({ key: 'cache-reader', title: 'Cache reader', start(ctx) { context = ctx; return {}; } });
  await host.startServices();
  await host.launch('cache-reader');
  t.after(() => host.shutdown());
  const reader = context.service(graphRead);
  const policy = { evidence: 'observed' };
  const read = () => reader.resolveReferences([target], undefined, policy);
  const first = await read();
  assert.equal(first[0].record.name, 'name 0');
  assert.equal((await read())[0].record.name, 'name 0');
  assert.equal(readCalls, 1);
  assert.deepEqual(tickets, ['reader']);
  await reader.resolveReferences([target]);
  assert.equal(readCalls, 2);
  revision++;
  notice({ root: activation.root, id, kind: 'entities', sequence: ++sequence });
  assert.equal((await read())[0].record.name, 'name 1');
  assert.equal(readCalls, 3);
  refuseReconciler = true;
  await assert.rejects(context.service(graphReconcile).resolveReferences([target], undefined, policy), /Ticket refused/);
  assert.deepEqual(tickets, ['reader', 'reconciler']);
  assert.equal(readCalls, 3);
});

test('saved membership pages use the pinned owner-property partition, with bounded empty prefixes', t => {
  const db = new Database(':memory:');
  t.after(() => db.close());
  db.exec(`CREATE TABLE NativeStandoffSource(document TEXT PRIMARY KEY, path, root, generation, profile);
    CREATE TABLE NativeStandoffProperty(document TEXT, property TEXT, isEntityReference INTEGER, original TEXT,
      PRIMARY KEY(document, property)) WITHOUT ROWID;`);
  db.prepare('INSERT INTO NativeStandoffSource VALUES(?,?,?,?,?)').run('document', 'notes.ink', 'root', 'saved-A', nativeProjectionProfile);
  const add = db.prepare('INSERT INTO NativeStandoffProperty VALUES(?,?,?,?)');
  for (let index = 0; index < 101; index++) {
    const property = String(index).padStart(3, '0');
    add.run('document', property, Number(index === 100), JSON.stringify({ value: 'target' }));
  }
  add.run('other', '000', 1, JSON.stringify({ value: 'foreign' }));
  const corpus = createNativeCorpus({ folder: { marker: '/unused' }, scope: 'cabinet' });
  const store = { readNativeCorpus: operation => db.transaction(() => operation(db))() };
  const request = { owner: 'document', key: 'notes.ink', documentRoot: 'root', token: 'saved-A' };
  const first = corpus.readEntityMembership(store, request);
  assert.deepEqual(first.references, []);
  assert.equal(first.next.after, '098');
  const second = corpus.readEntityMembership(store, { ...request, after: first.next.after });
  assert.deepEqual(second.references, [{ property: '100', value: 'target' }]);
  assert.equal(second.next, undefined);
  assert.equal(corpus.readEntityMembership(store, { ...request, token: 'saved-B' }).status, 'stale');
  assert.equal(corpus.readEntityMembership(store, { ...request, key: 'wrong.ink' }).status, 'unavailable');
});


test('a live page cannot deliver after its admitted source changes during Entity retrieval', async t => {
  const { readAssociatedEntities } = await import('../mutable/document-gateway.mts');
  assert.equal(typeof readAssociatedEntities, 'function');
  const storage = memoryStorage(), system = memoryStorage();
  const image = newDocument('document', 'hello');
  await storage.replace('notes.ink', null, JSON.stringify(image));
  const cabinet = '00000000-0000-0000-0000-000000000010';
  const id = '00000000-0000-0000-0000-000000000001';
  const entered = Promise.withResolvers(), release = Promise.withResolvers();
  let physicalReads = 0;
  const transport = {
    signal: new AbortController().signal,
    supportsCheckedDocumentSources: true,
    observeKnowledge() { return () => {}; },
    storage(_, internal) { return internal ? system : storage; },
    async call(op, body) {
      if (op === 'activate') return { id: 'root', name: 'Cabinet', choice: 'scope', blockBindingScope: 'native-scope' };
      if (op === 'read-document-source') return { ...(await storage.read(body.key)), kind: 'native',
        owner: image.owner, root: image.root, observation: 'checked' };
      if (op === 'knowledge-acquire') return { cabinet, ticket: body.role, noticeSequence: 0 };
      if (op === 'knowledge-release' || op === 'release-root') return;
      assert.equal(op, 'knowledge-references');
      physicalReads++;
      entered.resolve();
      await release.promise;
      return [{ id, target: cabinetKnowledgeTarget(cabinet, 'entities', id), revision: 0 }];
    },
  };
  const resources = createResourceService(transport, mediaServices());
  const documents = createDocumentGateway(resources.participants);
  const host = createApplicationHost({ authorityManagedServices: [documents.authorityAdapter] });
  resources.bindHost(host.authenticate);
  resources.use(await resources.prepare('scope', 'open'));
  host.register(documents);
  host.register(createGraphGateway(transport, () => resources.knowledgeActivation, () => undefined));
  let instrument;
  host.register({ key: 'instrument', title: 'Instrument', start(context) { instrument = context; return {}; } });
  await host.startServices();
  await host.launch('instrument');
  const client = await requireDocumentGateway(instrument).acquire({
    grant: instrument.grant, request: { key: 'notes.ink' }, present() { assert.fail('Expected a headless client'); },
  });
  t.after(async () => {
    release.resolve();
    client.release(true);
    await host.shutdown();
  });
  const lease = client.lease;
  const request = { route: client.route, document: lease.root, source: { kind: 'live' } };
  const empty = await readAssociatedEntities(instrument, request);
  assert.equal(empty.status, 'current');
  assert.deepEqual(empty.references, []);
  assert.equal(physicalReads, 0);
  lease.semantics.dispatch({
    kind: 'createProperty', owner: { kind: 'document' }, type: 'legacy/entity-reference@1',
    value: id, segments: [{ block: lease.first.id, anchor: { kind: 'range', start: 0, end: 1 } }],
  }, lease.revision);
  const result = readAssociatedEntities(instrument, request);
  await Promise.race([entered.promise, result.then(() => assert.fail('Expected a Graph retrieval'))]);
  lease.editor(lease.first).dispatch({ kind: 'replace', start: 4, end: 5, text: 'a' }, lease.revision);
  release.resolve();
  assert.deepEqual(await result, { status: 'stale' });
});

test('bounded canonical rank delivery ignores unrelated commit and retires affected or expired interest', async t => {
  const activationController = new AbortController();
  const activation = { root: 'rank-test', signal: activationController.signal };
  const cabinet = '00000000-0000-0000-0000-000000000010';
  const target = cabinetKnowledgeTarget(cabinet, 'entities', '00000000-0000-0000-0000-000000000001');
  const unrelated = '00000000-0000-0000-0000-000000000002';
  let notice, sequence = 0;
  let entered = Promise.withResolvers(), release = Promise.withResolvers();
  const transport = {
    signal: new AbortController().signal,
    observeKnowledge(read) { notice = read; return () => {}; },
    async call(op) {
      if (op === 'knowledge-acquire') return { ticket: 'reader', cabinet, noticeSequence: sequence };
      if (op === 'knowledge-release') return;
      assert.equal(op, 'knowledge-search');
      entered.resolve();
      return release.promise;
    },
  };
  const host = createApplicationHost();
  host.register(createGraphGateway(transport, () => activation, () => undefined, () => true));
  let context;
  host.register({ key: 'rank-reader', title: 'Rank reader', start(ctx) { context = ctx; return {}; } });
  await host.startServices();
  await host.launch('rank-reader');
  t.after(() => host.shutdown());
  const reader = context.service(graphRead);
  const query = { term: '', limit: 100, canonical: {
    field: 'name', match: 'contains', members: [target], rankOnly: true,
  } };
  const page = { rows: [], ranks: [{ id: target.id, target, nameKey: 'a', kind: null }], total: 1, consistency: 'first' };
  const first = reader.search('entities', query);
  await entered.promise;
  notice({ root: activation.root, id: unrelated, kind: 'entities', sequence: ++sequence });
  release.resolve(page);
  const delivered = await first;
  assert.deepEqual(JSON.parse(JSON.stringify(delivered)), page);
  entered = Promise.withResolvers(); release = Promise.withResolvers();
  const second = reader.search('entities', query);
  const rejected = assert.rejects(second);
  await entered.promise;
  notice({ root: activation.root, id: target.id, kind: 'entities', sequence: ++sequence });
  release.resolve(page);
  await rejected;
  entered = Promise.withResolvers(); release = Promise.withResolvers();
  const third = reader.search('entities', query);
  const expired = assert.rejects(third);
  await entered.promise;
  activationController.abort();
  release.resolve(page);
  await expired;
});

/** Consent rank requests must begin a fresh physical retrieval after their
 * initiating gesture, even while byte-identical older work waits for delivery. */
test('explicit consent does not join a pending equal singleton or empty rank request', async t => {
  const activation = { root: 'consent-test', signal: new AbortController().signal };
  const cabinet = '00000000-0000-0000-0000-000000000010';
  const target = cabinetKnowledgeTarget(cabinet,'entities','00000000-0000-0000-0000-000000000001');
  const calls = [];
  const entered = [Promise.withResolvers(),Promise.withResolvers(),Promise.withResolvers(),Promise.withResolvers()];
  const transport = {
    signal: new AbortController().signal,
    observeKnowledge() { return () => {}; },
    async call(op) {
      if (op === 'knowledge-acquire') return {ticket:'reader',cabinet,noticeSequence:0};
      if (op === 'knowledge-release') return;
      assert.equal(op,'knowledge-search');
      const index = calls.length;
      const response = Promise.withResolvers();
      calls.push(response);
      entered[index].resolve();
      return response.promise;
    },
  };
  const host = createApplicationHost();
  host.register(createGraphGateway(transport,()=>activation,()=>undefined,()=>true));
  let context;
  host.register({key:'consent-reader',title:'Consent reader',start(ctx){context=ctx;return {};}});
  await host.startServices(); await host.launch('consent-reader');
  t.after(()=>host.shutdown());
  const reader = context.service(graphRead);
  for (const members of [[target],[]]) {
    const query = {term:'',limit:100,canonical:{field:'name',match:'contains',members,rankOnly:true,consent:true}};
    const index = calls.length;
    const earlier = reader.search('entities',query);
    await entered[index].promise;
    const later = reader.search('entities',query);
    await Promise.race([entered[index+1].promise, new Promise((_,reject)=>setTimeout(()=>reject(Error('Consent joined older physical work')),1000))]);
    calls[index+1].resolve({rows:[],ranks:[],total:0,consistency:'new observation'});
    calls[index].resolve({rows:[],ranks:[],total:0,consistency:'earlier observation'});
    assert.equal((await later).consistency,'new observation');
    assert.equal((await earlier).consistency,'earlier observation');
  }
});
