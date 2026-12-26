/** Exercise independent judgements at native owner and projection boundaries.
 * Glossary. [Segment](../../ontology/glossary.md#term-segment) uses scalar
 * gaps from each Block start, exclusive end. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { cabinetKnowledgeTarget } from '../media/knowledge-reference.mjs';
import { editionProperties } from '../media/vocabulary.mjs';
import { readQualification, reviseQualification, isNominated } from '../media/entity-qualification.mjs';
import { sameExtent, observeReference, decideReference } from '../mutable/providers/reference-decisions.mjs';
import { projectAdmittedStandoff } from '../host/saved-standoff.mjs';
import { observeLiveEntityMembership } from '../mutable/document-gateway.mts';

const cabinet = randomUUID();
const value = cabinetKnowledgeTarget(cabinet,'entities',randomUUID());
const type = editionProperties.entityReference;
const part = {block:'t',anchor:{kind:'range',start:0,end:7},id:9};
const header = {id:1,type,value,meta:{source:'Witness'},segments:[part]};
const retained = reviseQualification(header.meta,'UNDECIDED');
const key = 'mutable/epistemic@1';

test('legacy defaults, explicit unknown, malformed data and unrelated metadata survive independently',()=>{
  assert.equal(isNominated(header),true);
  assert.equal(readQualification(header).certainty,undefined);
  const unknown = reviseQualification(retained,'NOMINATED','UNKNOWN');
  assert.equal(unknown.source,'Witness');
  assert.equal(readQualification({meta:unknown}).certainty,'UNKNOWN');
  assert.deepEqual(reviseQualification(unknown,'NOMINATED'),header.meta);
  for (const bad of [null,{},[],{nomination:'CHOSEN'},{certainty:0},{rank:1}])
    assert.equal(isNominated({meta:{[key]:bad}}),false);
  assert.equal(isNominated({meta:{'mutable/epistemic@2':{}}}),false);
});

test('classify before live membership and saved projection while preserving authored bytes',()=>{
  const properties = [header,{...header,id:2,meta:retained},{...header,id:3,meta:{[key]:false}}];
  const image = {owner:'d',root:'t',blocks:[{id:'t',data:{text:'Lorenzo'}}],standoff:properties};
  const {rows,rangeOmissions,invalidQualifications} = projectAdmittedStandoff(image,cabinet);
  assert.deepEqual([rangeOmissions,invalidQualifications],[1,1]);
  assert.deepEqual(rows.map(row=>row.targetEntityGuid),[value.id,null,null]);
  assert.deepEqual(rows.map(row=>row.isEntityReference),[1,0,0]);
  assert.deepEqual(rows.map(row=>JSON.parse(row.original)),properties);
  const lease = {semantics:{headers:t=>t===type?properties.slice(1):[]}};
  assert.deepEqual(observeLiveEntityMembership(lease,cabinet),{targets:[],inspected:2,unsupported:1});
});

test('semantic extent ignores Segment order and identity but preserves multiplicity',()=>{
  const other = {...part,block:'b'};
  assert.ok(sameExtent([part,other],[other,{...part,id:22}]));
  assert.ok(!sameExtent([part,part,other],[part,other,other]));
});

test('single decision refuses stale substitutions and can reject an unavailable target without Graph',async()=>{
  let current = {...header,meta:retained};
  const effects = [], signal = new AbortController().signal;
  const lease = {owner:'doc',epoch:'generation',revision:2,editor:()=>({readRange:()=>'Lorenzo'}),
    semantics:{authoredId:()=> 'p1',property:()=>current,dispatch:command=>{effects.push(command);return {changed:true};}}};
  const capture = {lease,epoch:lease.epoch,revision:2,current:()=>true,canEdit:()=>true,
    block:'t',passage:{start:0,end:7,wording:'Lorenzo'}};
  const row = observeReference(capture,1,cabinet);
  assert.equal(row.locations[0].wording,'Lorenzo');
  await assert.rejects(decideReference(capture,row,'reject',{signal,current:()=>false}),/changed/);
  const apply = action=>decideReference(capture,row,action,{signal,current:()=>true,knowledge:{
    resolveReferences:async()=>[{status:'unavailable'}]}});
  await assert.rejects(apply('NOMINATED'),/unavailable/);
  await assert.rejects(decideReference(capture,row,'NOMINATED',{signal,current:()=>true,knowledge:{
    async resolveReferences() {
      current = {...current,segments:[{...part,id:12}]};
      return [{status:'resolved',record:{id:value.id,target:value}}];
    },
  }}),/changed/);
  for (const patch of [{id:4},{segments:[{...part,id:10}]},{meta:{}},{value:{...value,id:randomUUID()}}]) {
    current = {...header,meta:retained,...patch};
    await assert.rejects(apply('reject'),/changed/);
  }
  current = {...header,meta:retained};
  lease.revision++;
  await assert.rejects(apply('reject'),/changed/);
  lease.revision--;
  assert.equal(effects.length,0);
  await apply('POSSIBLE');
  await apply('reject');
  assert.deepEqual(effects,[{kind:'updateProperty',property:1,meta:reviseQualification(retained,'UNDECIDED','POSSIBLE')},
    {kind:'removeProperty',property:1}]);
});

test('a qualification-only delta revisits one header and no wording across unrelated growth',async()=>{
  const {observeMentions} = await import('../extensions/edition-mentions.mjs');
  for (const size of [1,257]) {
    let reads = 0, scans = 0, deliver;
    const properties = Array.from({length:size},(_,i)=>({...header,id:i+1,meta:retained}));
    const lease = {semantics:{
      property(id) { reads++; return properties[id-1]; },
      headers(t) { scans++; return t===type?properties:[]; },
    },editor:()=>({subscribe(listener){deliver=listener;return ()=>{};}})};
    const surface = {editor:{target:{id:'t'}},signal:new AbortController().signal};
    const projection = observeMentions({lease,surfaces:new Map([['t',surface]])},()=>{},cabinet);
    reads = scans = 0;
    assert.equal(projection.groups.size,0);
    for (const [meta,n] of [[{},1],[reviseQualification({},'NOMINATED','UNKNOWN'),1],[retained,0]]) {
      properties[0] = {...properties[0],meta};
      deliver({headers:[1],properties:[]});
      assert.equal(projection.groups.size,n);
    }
    assert.deepEqual([reads,scans],[3,0]);
    projection.close();
  }
});

test('exact election refuses equal-count action substitution during nomination and never resolves rejected targets',async()=>{
  const {referenceInspector}=await import('../mutable/providers/reference-decisions.mjs');
  const rows=[{...header,meta:retained},{...header,id:2,value:{...value,id:randomUUID()},meta:retained}];
  const effects=[],lookups=[];
  const lease={owner:'doc',epoch:'live',revision:1,editor:()=>({readRange:()=>'Lorenzo'}),
    semantics:{property:id=>rows[id-1],authoredId:String,headers:t=>t===type?rows:[],
      applyPropertySet:set=>effects.push(set)}};
  const capture={lease,epoch:'live',revision:1,block:'t',passage:{start:0,end:7},current:()=>true,canEdit:()=>true};
  const inspector=referenceInspector(capture);
  const [first,last]=inspector.document(cabinet);
  const election=[{row:first,action:'NOMINATED'},{row:last,action:'reject'}];
  let substitute=true;
  const access={signal:new AbortController().signal,current:()=>true,knowledge:{async resolveReferences([target]){
    lookups.push(target.id);
    if(substitute)election[1]={row:last,action:'UNKNOWN'};
    return [{status:'resolved',record:{id:value.id,target:value}}];
  }}};
  await assert.rejects(inspector.decideMany(election,access),/changed/);
  assert.equal(effects.length,0);
  substitute=false;
  election[1]={row:last,action:'reject'};
  await inspector.decideMany(election,access);
  assert.deepEqual(lookups,[value.id,value.id]);
  assert.deepEqual(effects[0].changes,[{property:1,kind:'metadata',meta:header.meta},{property:2,kind:'remove'}]);
});
