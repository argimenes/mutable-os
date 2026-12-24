/** One bounded disposable Facta qualification. Distinguish preserved meaning,
 * actual authority, native checkpoint, independent Knowledge and rebuilds.
 * Glossary: ../../../ontology/glossary.md#term-qualification, #concept-claim.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readdirSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {openFactaCabinet,factaAddress} from './store.mjs';
import {makeRecord,string,integer,reference,incidence,val,fromJSON,toJSON,addressKey,serializeRecord,parseRecord,parse,print,list,valueAst,digest,field} from './codec.mjs';
import {executeQuery,queryText,rolePredicate} from './query.mjs';
import {recordInquiry} from './inquiry.mjs';
import {createFactaNativeResolver,factaNativeStorage} from './native.mjs';
import {createFactaTransport} from './gateway.mjs';
import {newDocument,makeBlock,relation,createLoom} from '@metamorphosis/chrysalis-i1/application';
import {parseFile} from '../../application/profile.mts';
import {mediaServices} from '@metamorphosis/chrysalis-i1/media';
import {cabinetKnowledgeTarget} from '@metamorphosis/chrysalis-i1/knowledge/identity';

function fixture(t,updateFault){
  const root=mkdtempSync(join(tmpdir(),'facta-qual-'));
  let store=openFactaCabinet(root,{create:true,fault:updateFault,profile:process.env.FACTA_PROFILE??'combined'});
  const actor=factaAddress(store.cabinetId,'actor',randomUUID());
  store.write(store.roleGrant('identification',null),[makeRecord(actor,'actor',{name:string('Researcher')})]);
  t.after(()=>{store.close();rmSync(root,{recursive:true,force:true});});
  return {root,actor,get store(){return store;},reopen(){store.close();store=openFactaCabinet(root,{fault:updateFault});return store;}};
}
const a=(s,kind,id=randomUUID())=>factaAddress(s.cabinetId,kind,id);
const entity=(s,name,typename='Person')=>makeRecord(a(s,'entity'),'entity',{name:string(name),typename:string(typename)});
const statement=(s,kind,inc,fields={})=>makeRecord(a(s,'statement'),'statement',{statementKind:string(kind),...fields},inc);
const inc=(family,role,target,order=null)=>incidence(randomUUID(),family,role,target,order);
const findKind=kind=>list('kind',kind);

test('W01–03, W06: exact records, five Statement kinds, typed inquiry, datasets and new registration, sole-store reopen',t=>{
  const f=fixture(t),s=f.store,g=s.roleGrant('knowledge',f.actor),reader=s.roleGrant('reader',f.actor);
  const florence=entity(s,'Florence','Place'),leo=entity(s,'Leonardo'),luca=entity(s,'Luca'),concept=entity(s,'Painter','Concept'),population=entity(s,'Population','PropertyType');
  const time=makeRecord(a(s,'time'),'time',{name:string('1492?'),typename:string('Time'),start:fromJSON({year:'1492',uncertain:true})});
  s.write(g,[florence,leo,luca,concept,population,time]);
  const p1=statement(s,'property',[inc('participant','Subject',florence.address),inc('classifier','property-type',population.address),
    inc('participant','AccordingTo',luca.address),inc('qualifier','at-time',time.address)],{value:integer('50000')});
  const p2=statement(s,'property',[inc('participant','Subject',florence.address),inc('classifier','property-type',population.address)],{value:integer('52000')});
  const claim=statement(s,'claim',[inc('participant','Subject',leo.address,0),inc('participant','Subject',leo.address,1),inc('participant','AccordingTo',luca.address)],{expression:string('Illustrative assertion')});
  const second=statement(s,'claim',[inc('participant','Subject',leo.address)],{expression:string('Illustrative assertion')});
  const trait=statement(s,'trait',[inc('participant','Subject',leo.address),inc('qualifier','type-of',concept.address)]);
  const anotherTrait=statement(s,'trait',[inc('participant','Subject',luca.address),inc('qualifier','type-of',concept.address)]);
  const relation=statement(s,'relationship',[inc('participant','source',leo.address),inc('participant','target',florence.address)],{semanticType:string('visits'),relationshipMode:string('binary')});
  const parallel=statement(s,'relationship',[inc('participant','source',leo.address),inc('participant','target',florence.address)],{semanticType:string('visits'),relationshipMode:string('binary')});
  const self=statement(s,'relationship',[inc('participant','source',leo.address),inc('participant','target',leo.address)],{semanticType:string('reflects'),relationshipMode:string('binary')});
  const nary=statement(s,'relationship',[inc('participant','witness',luca.address),inc('participant','visitor',leo.address),inc('participant','place',florence.address)],{semanticType:reference(concept.address),relationshipMode:string('nary')});
  const historical={...nary,address:{...nary.address,namespace:'facta/historical-assertion@1',id:randomUUID()},fields:{...nary.fields,historicalDecomposition:fromJSON({original:'illustrative archive identity',roles:['dominant','subordinate']})}};
  const point=statement(s,'datapoint',[inc('dimension','dimension',florence.address),inc('dimension','year',integer(1492))],{value:val('decimal',{coefficient:'12345678901234567890',scale:4})});
  const interval=statement(s,'datapoint',[],{value:val('range',{lower:integer(10),upper:integer(20),lowerInclusive:true,upperInclusive:false})});
  s.write(g,[p1,p2,claim,second,trait,anotherTrait,relation,parallel,self,nary,historical,point,interval]);
  const evidence=makeRecord(a(s,'evidence'),'evidence',{recordedSource:reference(a(s,'document-binding')),generation:string('historic'),excerpt:string('Retained unavailable source')},[inc('evidence','statement',claim.address)]);
  s.write(g,[evidence]);
  assert.equal(s.get(claim.address).incidences.filter(i=>i.role==='Subject').length,2);
  s.write(g,[{...s.get(trait.address),incidences:[...s.get(trait.address).incidences,inc('participant','Subject',luca.address)]}]);
  assert.equal(s.get(anotherTrait.address).incidences.length,2);
  assert.equal(field(s.get(leo.address),'typename'),'Person');
  assert.throws(()=>s.write(g,[{...p1,incidences:[...p1.incidences,inc('participant','Subject',leo.address)]}]),/cardinality/);
  assert.throws(()=>s.write(g,[{...relation,incidences:[...relation.incidences,inc('participant','third',luca.address)]}]),/Binary/);
  const propertyQuery=queryText([findKind('statement'),list('statement-kind','property'),rolePredicate('participant','Subject',florence.address),list('value','value',{symbol:'ge'},valueAst(integer(50000)))],1);
  const first=executeQuery(s,reader,propertyQuery,{explain:true});
  assert.equal(first.rows.length,1);assert.ok(first.next);assert.equal(first.readUnits.incidenceBatches,1);
  const next=executeQuery(s,reader,[...parse(propertyQuery),list('after',first.next)]);
  assert.equal(next.rows.length,1);assert.notEqual(next.rows[0].record_key,first.rows[0].record_key);
  assert.throws(()=>executeQuery(s,reader,queryText([list('value','value',{symbol:'ge'},valueAst(val('decimal',{coefficient:'1',scale:2})))])),/comparison profile/);
  const ranges=executeQuery(s,reader,queryText([list('overlap','value',valueAst(integer(20)),valueAst(integer(21)))]));
  assert.equal(ranges.rows.length,0);
  assert.equal(executeQuery(s,reader,queryText([list('overlap','value',valueAst(integer(19)),valueAst(integer(21)))] )).rows.length,1);
  const shared=list('facta-query@1',list('find','c'),list('node','c',list('statement-kind','claim'),list('role','participant','Subject',list('var','person'))),
    list('node','r',list('statement-kind','relationship'),list('role','participant','source',list('var','person'))),list('limit','12'));
  assert.deepEqual(executeQuery(s,reader,shared).rows.map(r=>r.record_key).sort(),[addressKey(claim.address),addressKey(second.address)].sort());
  assert.equal(executeQuery(s,reader,queryText([list('statement-kind','relationship'),rolePredicate('participant','visitor',leo.address),rolePredicate('participant','place',florence.address)])).rows.length,2);
  const definition=queryText([list('statement-kind','datapoint')]);
  const inquiry=s.roleGrant('inquiry',f.actor),queryId=randomUUID(),operationId=randomUUID();
  const recorded=recordInquiry(s,inquiry,reader,{definition,queryId,operationId});assert.equal(recorded.count,2);
  const repeat=recordInquiry(s,inquiry,reader,{definition,queryId,operationId});assert.equal(repeat.execution.id,recorded.execution.id);
  const curated=makeRecord(a(s,'dataset'),'dataset',{name:string('Curated'),mode:string('curated')});
  const dynamic=makeRecord(a(s,'dataset'),'dataset',{name:string('Query defined'),mode:string('query-defined')},[inc('definition','query',recorded.query)]);
  const membership=set=>makeRecord(a(s,'dataset-membership'),'dataset-membership',{},[inc('membership','dataset',set.address),inc('membership','datapoint',point.address)]);
  const m1=membership(curated),m2=membership(dynamic);
  s.write(g,[curated,dynamic,m1,m2]);
  s.write(g,[{...s.get(m1.address),status:'retired'}]);assert.equal(s.get(point.address).status,'active');assert.equal(s.get(m2.address).status,'active');
  const schemas=s.prepare("SELECT sql FROM sqlite_schema ORDER BY name").all();
  const vocabulary=s.roleGrant('vocabulary',f.actor);
  const registration=makeRecord(a(s,'registered-definition'),'registered-definition',{name:string('reading@1'),definition:fromJSON({kind:'statement',roles:[{family:'context',role:'instrument',min:1,max:1}],valueKind:'decimal'})});
  assert.throws(()=>s.write(g,[registration]),/Authority/);
  s.write(vocabulary,[registration]);
  const novel=statement(s,'reading@1',[inc('context','instrument',concept.address)],{value:val('decimal',{coefficient:'9007199254740993',scale:2})});
  s.write(g,[novel]);assert.equal(executeQuery(s,reader,queryText([list('statement-kind','reading@1')])).rows.length,1);
  assert.deepEqual(s.prepare("SELECT sql FROM sqlite_schema ORDER BY name").all(),schemas);
  assert.throws(()=>s.write(g,[statement(s,'unregistered@1',[])]),/Unregistered/);
  const unknown=a(s,'entity');
  assert.throws(()=>s.write(g,[statement(s,'claim',[inc('participant','Subject',unknown)],{expression:string('missing')})]),/Missing/);
  s.write(g,[{...s.get(luca.address),status:'retired'}]);
  assert.equal(s.get(claim.address).incidences.find(i=>i.role==='AccordingTo').target.v.id,luca.address.id);
  assert.throws(()=>s.write(g,[statement(s,'claim',[inc('participant','Subject',luca.address)],{expression:string('retired')})]),/retired/);
  const ownerless=s.roleGrant('native',f.actor,null);
  assert.throws(()=>s.commit(ownerless,{operationId:randomUUID(),origin:ownerless.origin,changes:[{address:leo.address,expected:0,delete:true}]},()=>{}),/owning grant/);
  const bytes=Buffer.from('representative managed asset'),asset=makeRecord(a(s,'asset'),'asset',{name:string('Asset'),blob:val('blob-ref',digest(bytes))});
  const media=s.roleGrant('media',f.actor);
  s.importAsset(media,bytes,asset);assert.deepEqual(s.readBlob(reader,digest(bytes)),bytes);
  const original=s.canonicalDigests();s.rebuild();assert.deepEqual(s.canonicalDigests(),original);
  const priorGrant=g;const reopened=f.reopen();assert.deepEqual(reopened.canonicalDigests(),original);
  assert.throws(()=>reopened.write(priorGrant,[p1]),/grant/);
  assert.equal(reopened.get(novel.address).fields.value.v.coefficient,'9007199254740993');
  assert.equal(reopened.get(evidence.address).fields.recordedSource.t,'reference');
  assert.ok(readdirSync(f.root).every(name=>/^facta\.db(?:-wal|-shm)?$/.test(name)));
  t.diagnostic(JSON.stringify({recordCount:original.length,page:first.readUnits,plan:first.plan.map(r=>r.detail),files:readdirSync(f.root)}));
});

test('W04–05: real native owner, manual Save, overlap, reference binding and independent enrichment; required/secondary failures and receipt',async t=>{
  let inject;
  const f=fixture(t,stage=>{if(stage===inject)throw Error('injected '+stage);}),s=f.store,g=s.roleGrant('knowledge',f.actor);
  const subject=entity(s,'Florence');s.write(g,[subject]);
  const resolver=createFactaNativeResolver(s,f.actor);
  const source=await resolver.create('source.ink',{text:'A😀é Florence'});await source.save();
  const doc=await resolver.create('notes.ink',{text:'A😀é Florence'});
  const target=doc.first,editor=doc.editor(target);
  const mark=doc.semantics.dispatch({kind:'createProperty',type:'mutable/entity-reference@1',owner:{kind:'document'},
    value:cabinetKnowledgeTarget(s.cabinetId,'entities',subject.address.id),segments:[
      {block:target.id,anchor:{kind:'range',start:2,end:3}},
      {block:target.id,anchor:{kind:'range',start:4,end:8}}]},doc.revision).property;
  const markId=doc.semantics.authoredId(mark);
  const retained=doc.semantics.dispatch({kind:'createProperty',type:'mutable/entity-reference@1',owner:{kind:'document'},value:cabinetKnowledgeTarget(s.cabinetId,'entities',subject.address.id),
    segments:[{block:target.id,anchor:{kind:'range',start:1,end:4}}]},doc.revision).property;
  for(const affinity of ['before','after'])doc.semantics.dispatch({kind:'addSegment',property:retained,block:target.id,anchor:{kind:'point',at:4,affinity}},doc.revision);
  editor.dispatch({kind:'replace',start:4,end:4,text:'!'},doc.revision);
  assert.deepEqual(doc.semantics.property(retained).segments.filter(s=>s.anchor.kind==='point').map(s=>s.anchor.at),[4,5]);
  editor.dispatch({kind:'undo'},doc.revision);
  assert.deepEqual(doc.semantics.property(retained).segments.filter(s=>s.anchor.kind==='point').map(s=>s.anchor.at),[4,4]);
  const copy=await resolver.create('copy.ink',{text:editor.read()});await copy.save();assert.notEqual(copy.owner,doc.owner);copy.close();
  const bindingId=randomUUID();
  doc.dispatch(doc.root,'mutable/insert-block-binding@1',{id:bindingId,source:{scope:s.cabinetId,owner:source.owner,block:source.first.id}},
    {epoch:doc.epoch,revision:doc.revision});
  await doc.save();
  const before=s.canonicalDigests(),textBefore=editor.read(),revision=s.revision();
  editor.dispatch({kind:'replace',start:0,end:0,text:'Z'},doc.revision);
  assert.equal(s.revision(),revision);
  editor.dispatch({kind:'undo'},doc.revision);assert.equal(editor.read(),textBefore);
  editor.dispatch({kind:'redo'},doc.revision);assert.equal(editor.read(),'Z'+textBefore);
  inject='required';await assert.rejects(doc.save(),/injected/);assert.deepEqual(s.canonicalDigests(),before);assert.equal(doc.dirty,true);
  inject='secondary';await doc.save();assert.equal(doc.dirty,false);
  assert.equal(s.prepare("SELECT count(*) FROM facta_coverage_index WHERE state='stale'").pluck().get()>0,true);
  inject=undefined;
  const markAddress=factaAddress(s.cabinetId,'standoff-property',markId,doc.owner);
  const enrichment=makeRecord(a(s,'graph-mark-binding'),'graph-mark-binding',{authoredMark:reference(markAddress),note:string('Independent interpretation')});
  s.write(g,[enrichment]);
  doc.semantics.dispatch({kind:'removeProperty',property:mark},doc.revision);
  await doc.save();assert.equal(s.get(markAddress),undefined);assert.equal(field(s.get(enrichment.address),'note'),'Independent interpretation');
  source.close();doc.close();
  const seed=newDocument(randomUUID(),'Owned content');
  seed.blocks.push(makeBlock('container','core/container@1',{label:'Composition'}),makeBlock('nested','core/text@1',{text:'Nested'}));
  seed.relations.push(relation('container-edge','owned','content',seed.root,seed.owner,'container',1),relation('nested-edge','owned','content','container',seed.owner,'nested',0));
  const composed=await resolver.create('composition.ink',{seed});await composed.save();composed.close();
  const restoredComposition=await resolver.open('composition.ink');
  assert.equal(restoredComposition.editor({owner:seed.owner,id:'nested'}).read(),'Nested');restoredComposition.close();
  const unsupported=newDocument(randomUUID(),'Unknown');unsupported.blocks[1].type='sample/unregistered@1';
  await assert.rejects(resolver.create('unregistered.ink',{seed:unsupported}),/unknown|unregistered/i);
  const independent=createLoom(mediaServices().registry).createIndependentBlock('{"type":"core/text@1","text":"Independent"}');
  const independentAddress=factaAddress(s.cabinetId,'text-block',independent.reference.id,null);
  const nativeGrant=s.roleGrant('native',f.actor,null);
  s.write(nativeGrant,[makeRecord(independentAddress,'text-block',{text:string(independent.editor.read())})],{nativeAdmission:()=>assert.equal(independent.reference.owner,null)});
  independent.dispose();
  // Candidate arrangement records model a root, Application instance, route
  // and placement. No stock Workspace restoration or runtime grant is implied.
  const workspaceId=randomUUID(),rootBlock=makeBlock('ws','core/workspace@1');
  const workspaceWire={format:'mutable.chrysalis',schema:1,kind:'workspace',owner:workspaceId,root:'ws',rev:0,blocks:[rootBlock],relations:[],locations:[],placements:[]};
  const workspaceRoot=factaAddress(s.cabinetId,'block','ws',workspaceId);
  const workspaceOwner=s.roleGrant('native',f.actor,workspaceId);
  s.write(workspaceOwner,[makeRecord(workspaceRoot,'block',{wire:fromJSON(rootBlock,true)})],{nativeAdmission:()=>parseFile(JSON.stringify(workspaceWire),'workspace')});
  const workspace=makeRecord(a(s,'workspace'),'workspace',{name:string('Representative arrangement')},[inc('arrangement','root',workspaceRoot)]);
  const application=makeRecord(a(s,'application-instance'),'application-instance',{definition:string('mutable/editor@1')},[inc('arrangement','workspace',workspace.address)]);
  const route=makeRecord(a(s,'application-resource-route'),'application-resource-route',{name:string('composition.ink')},[inc('arrangement','application',application.address),inc('arrangement','resource',factaAddress(s.cabinetId,'document-block',seed.root,seed.owner))]);
  const placement=makeRecord(a(s,'placement'),'placement',{bounds:fromJSON({x:20,y:30,width:640,height:480})},[inc('arrangement','workspace',workspace.address),inc('arrangement','application',application.address)]);
  s.write(s.roleGrant('arrangement',f.actor),[workspace,application,route,placement]);
  const stored=await factaNativeStorage(s,f.actor).read('notes.ink');
  const file=JSON.parse(stored.bytes);
  assert.ok(file.blocks.some(b=>b.id===bindingId&&b.type==='mutable/block-binding@1'));
  assert.equal(file.standoff.length,1);
  assert.deepEqual(file.standoff[0].segments.filter(s=>s.anchor.kind==='point').map(s=>s.anchor.affinity),['before','after']);
  const old=s.canonicalDigests();s.rebuild();assert.deepEqual(s.canonicalDigests(),old);
  const op=randomUUID(),change={address:subject.address,expected:0,kind:'entity',fields:{name:string('Firenze'),typename:string('Person')},incidences:[],status:'active'};
  const request={operationId:op,origin:g.origin,changes:[change]};
  const first=s.commit(g,request);assert.equal(s.commit(g,request).revision,first.revision);
  assert.throws(()=>s.commit(g,{...request,changes:[{...change,fields:{name:string('Substitution')}}]}),/differs/);
  assert.throws(()=>s.commit(g,{...request,operationId:randomUUID()}),/revision/);
  const next=f.reopen(),fresh=next.roleGrant('knowledge',f.actor);
  assert.equal(next.commit(fresh,request).replay,true);
  const reopened=await createFactaNativeResolver(next,f.actor).open('notes.ink');
  assert.equal(reopened.editor(reopened.first).read(),'Z'+textBefore);assert.equal(reopened.dirty,false);reopened.close();
  assert.equal(field(next.get(enrichment.address),'note'),'Independent interpretation');
  assert.equal(field(next.get(independentAddress),'text'),'Independent');
  assert.deepEqual(toJSON(next.get(placement.address).fields.bounds),{x:20,y:30,width:640,height:480});
  assert.equal(next.get(route.address).incidences.length,2);
  assert.equal((await factaNativeStorage(next,f.actor).read('notes.ink')).bytes,stored.bytes);
  t.diagnostic(JSON.stringify({nativeOwner:file.owner,remainingMarks:file.standoff.length,canonicalRecords:next.canonicalDigests().length,files:readdirSync(f.root),work:s.metrics}));
});

test('W07: actual existing SDK bridge Entity/Claim/Relationship admission and exact reads',async t=>{
  const f=fixture(t),s=f.store,transport=createFactaTransport(s,f.actor);
  t.after(()=>transport.close());
  const life=new AbortController(),writer=transport.acquire(life.signal,'writer'),claims=transport.acquire(life.signal,'claim-writer'),relations=transport.acquire(life.signal,'relationship-writer');
  const id=randomUUID(),operationId=randomUUID(),condition={operationId,expected:null,origin:writer.captureOrigin()};
  const one=await writer.write('entities',{id,name:'One',type:'Person'},condition);
  const two=await writer.write('entities',{id:randomUUID(),name:'Two',type:'Person'},{operationId:randomUUID(),expected:null,origin:writer.captureOrigin()});
  assert.equal((await writer.write('entities',{id,name:'One',type:'Person'},condition)).id,id);
  const claimId=randomUUID();
  await claims.commitClaim({cabinet:s.cabinetId,id:claimId,operationId:randomUUID(),expected:null,kind:'Claim',expression:'One knows Two',
    participants:[{id:randomUUID(),role:'Subject',target:one.target},{id:randomUUID(),role:'Object',target:two.target}],qualifiers:[]},claims.captureOrigin());
  const relationId=randomUUID();
  await relations.write({cabinet:s.cabinetId,id:relationId,operationId:randomUUID(),expected:null,source:one.target,target:two.target,type:'knows'},relations.captureOrigin());
  assert.equal((await writer.reader.search('entities',{term:'One'})).rows[0].id,id);
  assert.equal((await writer.reader.inspect('claims',cabinetKnowledgeTarget(s.cabinetId,'claims',claimId))).record.participants.length,2);
  assert.equal((await writer.reader.cardexRead({kind:'connected',entity:one.target,family:'relationships'})).rows[0].id,relationId);
  life.abort();
  await assert.rejects(writer.write('entities',{id,name:'Substitution'},{operationId:randomUUID(),expected:0}),/unavailable/);
  transport.close();
});

test('Parser canonical exact values and legacy directory refusal',t=>{
  const n=val('decimal',{coefficient:'900719925474099312345',scale:8});
  assert.equal(print(valueAst(n)),'(decimal "900719925474099312345" "8")');
  assert.throws(()=>parse('(x) (y)'),/Trailing/);
  assert.throws(()=>parse('(x "unterminated)'),/Unclosed/);
  assert.throws(()=>parse('('.repeat(70)+')'.repeat(70)),/limit/);
  const root=mkdtempSync(join(tmpdir(),'facta-refusal-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
  writeFileSync(join(root,'mutable.db'),'legacy');
  assert.throws(()=>openFactaCabinet(root),/non-Facta/);
  assert.throws(()=>openFactaCabinet(root,{create:true}),/empty/);
});
