/** Exercise the public session Knowledge provider, the actual Cardex editor and
 * independent reader registrations. Query installed identities separately from receipts.
 *
 * Glossary
 * [Commit](../../ontology/glossary.md#term-commit) — installation at the Knowledge writer.
 * [Registration](../../ontology/glossary.md#term-registration) — one reader’s revocable interest.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { createKnowledgeService } from '@metamorphosis/chrysalis-i1/instruments';
import { mountCardex } from '../mutable/cardex.mjs';

function emptyService() {
  return createKnowledgeService({ entities: [], relationships: [], claims: [] });
}
const drain = () => new Promise(resolve => setImmediate(resolve));

test('refused Knowledge writes install nothing and successful receipts are detached', async () => {
  const service = emptyService(), notices = [];
  service.reader.observe(event => notices.push(event));
  assert.throws(() => service.write('entities', { name: '' }));
  assert.throws(() => service.write('relationships', { name: 'missing endpoints' }));
  assert.equal((await service.reader.search('entities')).total, 0);
  assert.equal((await service.reader.search('relationships')).total, 0);
  assert.deepEqual(notices, []);
  const receipt = service.write('entities', { name: 'Before', aliases: ['alias'] });
  assert.deepEqual(notices, [{kind:'entities', id:receipt.id}]);
  receipt.aliases.push('changed outside writer');
  assert.deepEqual((await service.reader.resolve([receipt.id])).get(receipt.id).aliases, ['alias']);
  assert.equal('write' in service.reader, false);
});

test('Cardex Apply receives the installed record despite a failed reader and diagnostic', async t => {
  const dom = new JSDOM('<main></main><output id="notice"></output>');
  const lifetime = new AbortController();
  const globals = { document: dom.window.document, Option: dom.window.Option };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(() => previous ? Object.defineProperty(globalThis,key,previous) : delete globalThis[key]);
  }
  t.after(() => { lifetime.abort(); dom.window.close(); });
  const service = emptyService(), healthy = [];
  service.reader.observe(() => { throw Error('reader failed'); });
  service.reader.observe(event => healthy.push(event));
  const diagnostic = t.mock.method(console, 'error', () => { throw Error('diagnostic failed'); });
  let receipt;
  mountCardex(document.querySelector('main'), {
    reader: service.reader,
    write(kind, patch) { receipt = service.write(kind, patch); return receipt; },
  }, lifetime.signal, () => undefined);
  const button = label => Array.from(document.querySelectorAll('button')).find(b => b.textContent === label);
  button('New record').click();
  await drain();
  document.querySelector('[aria-label=name]').value = 'Independent receipt';
  button('Apply changes').click();
  await drain();
  const result = await service.reader.search('entities', {term:'Independent receipt'});
  assert.equal(result.total, 1);
  assert.deepEqual(receipt, result.rows[0]);
  assert.deepEqual(healthy, [{kind:'entities', id:receipt.id}]);
  assert.equal(document.querySelector('#notice').textContent, '');
  assert.equal(document.querySelector('.record-form').childElementCount, 0);
  assert.equal(diagnostic.mock.callCount(), 1);
});

test('Knowledge registrations have no replay and duplicate callbacks withdraw independently', () => {
  const service = emptyService(), seen = [];
  const write = name => service.write('entities', { name }).id;
  write('past');
  const receive = event => seen.push(event.id);
  const old = service.reader.observe(receive);
  const peer = service.reader.observe(receive);
  const first = write('first');
  old(); old();
  const second = write('second');
  peer();
  const replacement = service.reader.observe(receive);
  old(); peer();
  const third = write('third');
  replacement();
  assert.deepEqual(seen, [first, first, second, third]);
});

test('reentrant Knowledge withdrawal and replacement respect both publication cohorts and receipts', async () => {
  const service = emptyService(), seen = [];
  let stopFirst, stopPeer, innerReceipt;
  stopFirst = service.reader.observe(outer => {
    stopFirst();
    stopPeer();
    service.reader.observe(event => seen.push(['replacement', event.id]));
    innerReceipt = service.write('entities', {id:outer.id, name:'Nested patch'});
  });
  stopPeer = service.reader.observe(event => seen.push(['withdrawn',event.id]));
  service.reader.observe(event => seen.push(['survivor',event.id]));
  const outerReceipt = service.write('entities',{name:'Original create'});
  assert.equal(outerReceipt.id, innerReceipt.id);
  assert.equal(outerReceipt.name, 'Original create');
  assert.equal(innerReceipt.name, 'Nested patch');
  assert.deepEqual((await service.reader.resolve([outerReceipt.id])).get(outerReceipt.id), innerReceipt);
  assert.deepEqual(seen.map(([who]) => who), ['survivor','replacement','survivor']);
  assert.ok(seen.every(([,id]) => id === outerReceipt.id));
});

test('a retired Knowledge owner cannot enter during abort cleanup or after same-function replacement', () => {
  const service = emptyService(), owner = new AbortController(), seen = [];
  const receive = e => seen.push(e.id);
  owner.signal.addEventListener('abort', () => service.write('entities', {name:'during retirement'}));
  const old = service.reader.observe(receive, owner.signal);
  owner.abort();
  service.reader.observe(receive, owner.signal);
  service.reader.observe(receive, new AbortController().signal);
  old();
  const current = service.write('entities',{name:'new owner'});
  assert.deepEqual(seen, [current.id]);
});

test('Knowledge failure detaches before reentrant diagnosis and asynchronous failure preserves successor', async t => {
  const service = emptyService(), healthy = [], failed = [];
  const deferred = Promise.withResolvers();
  let attempts = 0;
  const reports = t.mock.method(console,'error', () => {
    service.write('entities', {name:'diagnostic mutation'});
    throw Error('diagnostic failed');
  });
  service.reader.observe(event => {
    failed.push(event.id);
    throw Error('broken reader');
  });
  const asyncReceiver = () => { if (++attempts === 1) return deferred.promise; };
  const old = service.reader.observe(asyncReceiver);
  service.reader.observe(e => healthy.push(e.id));
  const receipt = service.write('entities', {name:'original'});
  old();
  service.reader.observe(asyncReceiver);
  deferred.reject(Error('late rejection'));
  await drain();
  const last = service.write('entities',{name:'last'});
  assert.equal(failed.length,1);
  assert.equal(reports.mock.callCount(),2);
  assert.equal(attempts,4);
  assert.equal(healthy.length,4);
  assert.ok(healthy.includes(receipt.id) && healthy.includes(last.id));
});

test('a Knowledge commit looks up its target without enumerating unrelated records', t => {
  for (const population of [1, 4096]) {
    const entities = Array.from({length:population}, (_, index) => ({ id:'entity-'+index, name:'Record '+index }));
    const seed = { entities, relationships: [], claims: [] };
    const service = createKnowledgeService(seed), called = [];
    service.reader.observe(event => called.push(event.id));
    // Instrument only this synchronous write after seeding. Both the original and the
    // translation may traverse observer registrations. Charge only seeded record tables.
    const originalGet = Map.prototype.get, originalHas = Map.prototype.has;
    const probes = [];
    let targetLookups = 0, tableEnumerations = 0;
    probes.push(t.mock.method(Map.prototype,'get',function(key) {
      if (originalHas.call(this,'entity-0')) targetLookups++;
      return originalGet.call(this,key);
    }));
    for (const method of ['keys','entries','values','forEach',Symbol.iterator]) {
      const original = Map.prototype[method];
      probes.push(t.mock.method(Map.prototype,method,function(...args) {
        if (originalHas.call(this,'entity-0')) tableEnumerations++;
        return original.apply(this,args);
      }));
    }
    try { service.write('entities',{id:'entity-0',name:'Renamed'}); }
    finally { for (const probe of probes) probe.mock.restore(); }
    assert.deepEqual(called,['entity-0']);
    assert.deepEqual({targetLookups,tableEnumerations},{targetLookups:1,tableEnumerations:0});
    t.diagnostic(JSON.stringify({population,targetLookups,tableEnumerations,entries:called.length}));
  }
});
