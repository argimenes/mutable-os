/** Compare authored forms, available records and foreign authorities at their real
 * edition and Knowledge boundaries.
 * Glossary. [Property](../../../ontology/glossary.md#term-property) is an authored annotation.
 */
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import { mountLER } from '../../mutable/ler.mjs';
import { mountReferenceInterpretations } from '../../mutable/reference-interpretation-ui.mjs';
import { JSDOM } from 'jsdom';
import { createResolver, memoryStorage } from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { mountScry } from '../../mutable/instruments.mjs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { cabinetKnowledgeTarget, entityReferenceKey } from '../../media/knowledge-reference.mjs';
import { observeMentions } from '../../extensions/edition-mentions.mjs';
import { createCabinetKnowledgeAccess } from '../../mutable/persistent-knowledge.mjs';

test('ordinary Codex UUID and qualified target share one incremental mention group', () => {
  const local = randomUUID(), foreign = randomUUID(), id = randomUUID();
  const scalar = { id: 1, type: 'legacy/entity-reference@1', value: id, segments: [{id:11}] };
  const qualified = { id: 2, type: 'mutable/entity-reference@1',
    value: cabinetKnowledgeTarget(local,'entities',id), segments:[{id:22}] };
  const other = { id: 3, type: qualified.type, value: cabinetKnowledgeTarget(foreign,'entities',id), segments:[{id:33}] };
  const values = new Map([scalar,qualified,other].map(header => [header.id,header]));
  const semantics = {
    headers: type => [...values.values()].filter(header => header.type === type),
    property: id => values.get(id),
  };
  let receive;
  const deltas = [];
  const editor = { target: { id: 'block' }, subscribe(callback) { receive = callback; return () => {}; } };
  const surfaces = new Map([['block', { signal: new AbortController().signal, editor }]]);
  const observed = observeMentions({ lease: { semantics, editor: () => editor }, surfaces }, keys => deltas.push(keys), local);
  const key = entityReferenceKey(qualified.value);
  assert.deepEqual([...observed.groups.get(key)], [[2,[22]],[1,[11]]]);
  assert.equal(observed.groups.size,2);
  scalar.segments.push({id:12});
  receive({headers:[1],properties:[]});
  assert.deepEqual(deltas,[[key]]);
  assert.equal(values.get(1).value,id);
  receive({headers:[],properties:[{kind:'updated',after:{segment:11}}]});
  assert.equal(deltas.length,1);
  observed.close();
});

test('the pinned reader resolves ordinary UUIDs directly and deduplicates qualified equivalents', async () => {
  const local = randomUUID(), foreign = randomUUID(), id = randomUUID(), missing = randomUUID();
  const target = cabinetKnowledgeTarget(local,'entities',id);
  const calls = [];
  const transport = {
    signal: new AbortController().signal,
    observeKnowledge: () => () => {},
    async call(op, body) {
      calls.push({op,body});
      if (op === 'knowledge-acquire') return {ticket:'ticket',cabinet:local};
      if (op === 'knowledge-references') return [{id,name:'Florence',target}];
      throw Error('Unexpected operation '+op);
    },
  };
  const activation = {root:'root',signal:new AbortController().signal};
  const reader = createCabinetKnowledgeAccess(transport, () => activation)(new AbortController().signal,'reader');
  const result = await reader.resolveReferences([id,target,missing,cabinetKnowledgeTarget(foreign,'entities',id),'foreign:entity']);
  assert.deepEqual(result.map(row=>row.status),['resolved','resolved','missing','unavailable','unqualified']);
  assert.deepEqual(calls.map(call=>call.op),['knowledge-acquire','knowledge-references']);
  assert.deepEqual(calls[1].body.ids,[id,missing]);
});

test('Scry refuses an in-flight confirmation after a replacement candidate', async t => {
  const dom = new JSDOM('<main></main><div id="notice"></div>');
  const previous = globalThis.document;
  globalThis.document = dom.window.document;
  const lifetime = new AbortController();
  t.after(() => { lifetime.abort(); globalThis.document = previous; dom.window.close(); });
  const cabinet = randomUUID();
  const entity = name => {
    const id = randomUUID();
    return { id, name, target: cabinetKnowledgeTarget(cabinet, 'entities', id) };
  };
  const first = entity('Florence'), second = entity('Rome');
  const bindings = [];
  const requests = [];
  const selection = { block: 'chapter', start: 1, end: 2 };
  const { query } = mountScry(document.querySelector('main'), { capture: () => ({
    initial: '', selection, find: () => [], preview() { return () => {}; },
    link(record, hits) { bindings.push({ record, hits }); }, restore() {},
  }) }, {
    observe: () => () => {},
    async search() { return { rows: [first,second] }; },
    resolveReferences: () => new Promise(resolve => requests.push(resolve)),
  }, lifetime.signal, () => {});
  const settle = () => new Promise(resolve => setImmediate(resolve));
  const button = name => [...document.querySelectorAll('button')].find(node => node.textContent === name);
  async function select(record) {
    query.value = '@' + record.name;
    query.oninput();
    await settle();
    button(record.name).click();
    await settle();
  }
  await select(first);
  button('Link passages').click();
  await settle();
  button(second.name).click();
  await settle();
  button(first.name).click();
  await settle();
  requests.shift()([{status:'resolved',record:first}]);
  await settle();
  assert.deepEqual(bindings,[]);
  button(second.name).click();
  await settle();
  button('Link passages').click();
  await settle();
  requests.shift()([{status:'resolved',record:second}]);
  await settle();
  assert.deepEqual(bindings,[{record:second,hits:[selection]}]);
});

test('a recorded interpretation is separate evidence after the ordinary Entity becomes available', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'iib-final-interpretation-'));
  fs.mkdirSync(path.join(root,'.mutable'));
  const store = openCabinetKnowledge(root);
  t.after(() => { store.close(); fs.rmSync(root,{recursive:true,force:true}); });
  const lexical = randomUUID(), selected = randomUUID();
  const write = (id,name) => store.write({id,operationId:randomUUID(),expected:null,fields:{name}}).record;
  const candidate = write(selected,'Other Entity');
  const source = {document:randomUUID(),property:'prop',lexical,fingerprint:'1'.repeat(64)};
  const actor = {id:randomUUID(),name:'Interpretation witness',createdUtc:new Date().toISOString()};
  const participant = {actor,check(){},checkOrigin(){}};
  const change = {operationId:randomUUID(),source,target:candidate.target,expected:candidate.revision};
  const prior = store.confirmReference(change,()=>{},participant,()=>{});
  const recoveredOriginal = write(lexical,'Intended Entity');
  const interpret = store.inspectReferenceInterpretations({
    properties:[{selector:{order:0,segments:[]},source}],verifyCurrentSource(){},
  },lexical);
  assert.equal(interpret[0].evidence[0].target,selected);
  assert.equal(store.resolve([lexical])[0].target.id,recoveredOriginal.id);
  assert.throws(() => store.confirmReference({...change,operationId:randomUUID()},()=>{},participant,()=>{}), /already identifies/);
  assert.deepEqual(store.confirmReference(change,()=>{},participant,()=>{}).association,prior.association);
});

test('one derived LER row follows a retirement event without looking up unrelated groups', async t => {
  const dom = new JSDOM('<main></main>');
  const previous = {document:globalThis.document,Option:globalThis.Option};
  Object.assign(globalThis,{document:dom.window.document,Option:dom.window.Option});
  const lifetime = new AbortController();
  t.after(() => { lifetime.abort(); Object.assign(globalThis,previous); dom.window.close(); });
  const cabinet = randomUUID();
  const a = cabinetKnowledgeTarget(cabinet,'entities',randomUUID()), b = cabinetKnowledgeTarget(cabinet,'entities',randomUUID());
  const references = [a,b];
  const groups = new Map(references.map((target,index)=>[entityReferenceKey(target),new Map([[index,[index]]])]));
  const requests = [];
  let notify;
  let retired = false;
  mountLER(document.querySelector('main'), {
    observe:()=>groups, emphasise(){},
  },{
    observe(callback){notify=callback;return()=>{};},
    async resolveReferences(targets){
      requests.push(targets.map(target=>target.id));
      return targets.map(target=>({
        status:target.id===a.id && retired ? 'retired' : 'resolved',
        record:{id:target.id,target,name:target.id===a.id?'Florence':'Rome',deleted:target.id===a.id && retired},
      }));
    },
  },lifetime.signal);
  const settle=()=>new Promise(resolve=>setImmediate(resolve));
  await settle();
  const [one,other] = [...document.querySelectorAll('.mention-group')];
  retired=true;
  notify({kind:'entities',target:a,id:a.id});
  await settle();
  assert.match(one.textContent,/Retired Entity/);
  assert.equal(document.querySelectorAll('.mention-group')[1],other);
  retired=false;
  notify({kind:'entities',target:a,id:a.id});
  await settle();
  assert.match(one.textContent,/Resolved/);
  assert.deepEqual(requests,[[a.id,b.id],[a.id],[a.id]]);
});

test('initial scope refusal keeps an explicitly unavailable lexical projection for the mount', async t => {
  const dom = new JSDOM('<main></main>');
  const previous = {document:globalThis.document,Option:globalThis.Option};
  Object.assign(globalThis,{document:dom.window.document,Option:dom.window.Option});
  const lifetime = new AbortController();
  t.after(() => { lifetime.abort(); Object.assign(globalThis,previous); dom.window.close(); });
  const guid = randomUUID();
  const requests = [];
  mountLER(document.querySelector('main'),{
    observe(_changed,_signal,cabinet) {
      assert.equal(cabinet,undefined);
      return new Map([[guid,new Map([[1,[2]]])]]);
    },
    emphasise(){},
  },{
    async referenceCabinet(){ requests.push('scope'); throw Error('Temporary acquisition failure'); },
    observe(){ requests.push('observe'); return ()=>{}; },
    async resolveReferences(){ requests.push('references'); return []; },
  },lifetime.signal);
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(document.querySelector('.mention-group').textContent,/Target unavailable/);
  assert.deepEqual(requests,['scope']);
});

test('Document authority can reassign a reference and Undo, Redo and Save without a reader', async () => {
  const original = JSON.parse(fs.readFileSync(new URL(
    '../../../verification/emergence-ib/specimens/michelangelo-primary/native.ink',import.meta.url),'utf8'));
  const stored = memoryStorage();
  await stored.replace('source.ink',null,JSON.stringify(original));
  const resolver = createResolver({...mediaServices(),storage:stored});
  const lease = await resolver.open('source.ink');
  const header = lease.semantics.headers('mutable/entity-reference@1').find(row=>typeof row.value==='string');
  const initial = lease.semantics.property(header.id);
  const target = cabinetKnowledgeTarget(randomUUID(),'entities',randomUUID());
  const editor = lease.editor(lease.first);
  lease.semantics.dispatch({kind:'updateProperty',property:header.id,value:target},lease.revision);
  assert.deepEqual({...lease.semantics.property(header.id).value},target);
  editor.dispatch({kind:'undo'},lease.revision);
  assert.equal(lease.semantics.property(header.id).value,header.value);
  editor.dispatch({kind:'redo'},lease.revision);
  assert.deepEqual({...lease.semantics.property(header.id).value},target);
  assert.deepEqual(lease.semantics.property(header.id).segments,initial.segments);
  await lease.save();
  lease.close();
  const persisted = JSON.parse((await stored.read('source.ink')).bytes);
  const changed = persisted.standoff.find(row=>row.value?.id===target.id);
  const sameProperty = original.standoff.find(row=>row.id===changed.id);
  assert.ok(sameProperty);
  assert.deepEqual(changed.segments,sameProperty.segments);
});

test('recorded interpretation evidence remains attached to the inspected saved generation', async t => {
  const dom = new JSDOM('<main></main><aside></aside>');
  const previous = globalThis.document;
  globalThis.document = dom.window.document;
  const lifetime = new AbortController();
  t.after(() => { lifetime.abort(); globalThis.document = previous; dom.window.close(); });
  const panel = document.querySelector('main'), content = document.querySelector('aside');
  const properties = new Map([[1,[11]]]);
  const a = 'a'.repeat(64), b = 'b'.repeat(64);
  let token = a;
  const lexical = randomUUID(), documentId = randomUUID();
  let reads = 0;
  const selector = {order:0,segments:[{block:'one',anchor:{kind:'range',start:0,end:2}}]};
  const view = {
    historicalProperty:()=>({...selector,lexical,saved:true,revision:0}),
    savedReferenceSource:()=>({key:'reference.ink',token,document:documentId,activation:'root'}),
  };
  const evidence = mountReferenceInterpretations(panel,view,{
    async historicalReferences(){
      reads++;
      return [{selector,source:{document:documentId,property:'one',lexical,fingerprint:a},
        evidence:[{id:'recorded',name:'Separate evidence',actor:'actor',at:'today'}]}];
    },
  },lifetime.signal,{changed(){evidence.addPropertyEvidence(content,properties,'resolved');}});
  evidence.addPropertyEvidence(content,properties,'resolved');
  assert.equal(reads,0);
  content.querySelector('button').click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(content.textContent,/Separate evidence/);
  token=b;
  evidence.addPropertyEvidence(content,properties,'resolved');
  assert.doesNotMatch(content.textContent,/Separate evidence/);
  assert.equal(reads,1);
});
