/** Economy-specific discriminators for exact canonical encoding, derived
 * interning, receipt integrity and actual resident checkpoint acknowledgement.
 * Glossary: ../../../ontology/glossary.md#term-qualification,
 * #concept-projection, #term-checkpoint.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {openFactaCabinet,factaAddress} from './store.mjs';
import {makeRecord,string,integer,incidence,val,serializeRecord,field,addressKey,digest,list} from './codec.mjs';
import {packText,unpackText,maxRecordBytes,profiles} from './economy-format.mjs';
import {canonicalExportFingerprint} from './comparison-accounting.mjs';
import {executeQuery,queryText,rolePredicate} from './query.mjs';
import {createFactaNativeResolver,factaNativeStorage} from './native.mjs';
import {newDocument,makeBlock,relation,createResolver,installMoveCommand} from '@metamorphosis/chrysalis-i1/application';

import {mediaServices} from '@metamorphosis/chrysalis-i1/media';

const fixed=n=>'aaaaaaaa-0000-4000-8000-'+String(n).padStart(12,'0');
function newFixture(t,profile='combined',fault){
  const directory=mkdtempSync(join(tmpdir(),'fei-qualification-'));
  let store=openFactaCabinet(directory,{create:true,profile,cabinetId:fixed(0),fault});
  const actor=factaAddress(store.cabinetId,'actor',fixed(1));
  store.write(store.roleGrant('identification',null),[makeRecord(actor,'actor',{name:string('Actor')})]);
  t.after(()=>{store.close();rmSync(directory,{recursive:true,force:true});});
  return {directory,actor,get store(){return store;},reopen(){store.close();store=openFactaCabinet(directory,{fault});return store;}};
}
const record=(store,kind,id,fields,roles=[])=>makeRecord(factaAddress(store.cabinetId,kind,id),kind,fields,roles);

test('E01/E03 exact canonical export across encoding and allocation histories; dictionary rebuilt and read-only',t=>{
  t.mock.timers.enable({apis:['Date'],now:new Date('2026-01-01T00:00:00Z')});
  let exact;
  for(const profile of Object.keys(profiles)){
    const f=newFixture(t,profile),s=f.store,g=s.roleGrant('knowledge',f.actor);
    const person=record(s,'entity',fixed(10),{name:string('A😀é\n'.repeat(100)),typename:string('Person'),opaque:val('opaque',{provider:'sample/retained@1',payload:list('unknown','exact')})});
    const other=record(s,'entity',fixed(11),{name:string('A😀é\n'.repeat(100)),typename:string('Person')});
    const native=s.roleGrant('native',f.actor,'owner-A'),otherOwner=s.roleGrant('native',f.actor,'owner-B');
    const left=factaAddress(s.cabinetId,'text-block','same-id','owner-A'),right=factaAddress(s.cabinetId,'text-block','same-id','owner-B');
    s.write(native,[makeRecord(left,'text-block',{text:string('Same content')})],{nativeAdmission:()=>{}});
    s.write(otherOwner,[makeRecord(right,'text-block',{text:string('Same content')})],{nativeAdmission:()=>{}});
    const claim=record(s,'statement',fixed(12),{statementKind:string('claim'),expression:string('Repeated exact roles')},
      [incidence(fixed(13),'participant','Subject',person.address,0),incidence(fixed(14),'participant','Subject',person.address,1),incidence(fixed(15),'participant','Object',other.address)]);
    const data=record(s,'statement',fixed(16),{statementKind:string('datapoint'),value:val('decimal',{coefficient:'900719925474099312345',scale:7})},
      [incidence(fixed(17),'dimension','raw',integer('90071992547409931234'))]);
    // Reverse admission sequence in one compact profile. Canonical ordering
    // and identity must not depend on dictionary allocation order.
    s.write(g,profile==='addresses'?[other,person]:[person,other]);s.write(g,[claim,data]);
    const leftKey=addressKey(left),rightKey=addressKey(right);
    assert.notEqual(leftKey,rightKey);assert.equal(s.get(left).address.owner,'owner-A');assert.equal(s.get(right).address.owner,'owner-B');
    const reader=s.roleGrant('reader',f.actor),query=queryText([list('statement-kind','claim'),rolePredicate('participant','Subject',person.address)]);
    const rows=()=>executeQuery(s,reader,query).rows.map(row=>[row.record_key,row.roles.map(role=>role.incidence_key)]);
    const expected=rows();assert.equal(expected[0][1].length,3);
    const count=()=>s.flags.addresses?s.prepare('SELECT count(*) FROM facta_address_token').pluck().get():0;
    const dictionaryBefore=count(),revision=s.revision(),receiptCount=s.prepare('SELECT count(*) FROM facta_receipt').pluck().get();
    assert.equal(executeQuery(s,reader,queryText([rolePredicate('participant','Subject',factaAddress(s.cabinetId,'entity',fixed(90)))])).rows.length,0);
    assert.equal(count(),dictionaryBefore);assert.equal(s.revision(),revision);assert.equal(s.prepare('SELECT count(*) FROM facta_receipt').pluck().get(),receiptCount);
    const canonical=s.canonicalDigests().map(row=>[row.record_key,s.exportCanonical(row.record_key)]);
    if(exact)assert.deepEqual(canonical,exact);else exact=canonical;
    if(s.flags.addresses){
      // Vacant token deliberately creates a different dictionary history.
      s.db.prepare('INSERT INTO facta_address_token(token) VALUES (?)').run('historical unused token');
    }
    const fingerprint=canonicalExportFingerprint(s.db);s.rebuild();
    assert.equal(canonicalExportFingerprint(s.db).digest,fingerprint.digest);assert.deepEqual(rows(),expected);
    if(s.flags.addresses)assert.equal(s.prepare("SELECT count(*) FROM facta_address_token WHERE token='historical unused token'").pluck().get(),0);
    const reopened=f.reopen();assert.equal(canonicalExportFingerprint(reopened.db).digest,fingerprint.digest);
    assert.deepEqual(reopened.canonicalDigests().map(row=>[row.record_key,reopened.exportCanonical(row.record_key)]),canonical);
    assert.ok(readdirSync(f.directory).every(name=>/^facta\.db(?:-wal|-shm)?$/.test(name)));
  }
});

test('E02/E03 exact packed codec bounds, corruption and immutable receipt replay after later amendment and restart',t=>{
  const source='(string '+JSON.stringify('😀é whitespace\t'.repeat(1000))+')';
  const packed=packText(source,true);assert.ok(Buffer.isBuffer(packed));assert.equal(unpackText(packed,maxRecordBytes),source);
  assert.equal(packText('(null)',true),'(null)');
  const corrupted=Buffer.from(packed);corrupted[8]^=255;assert.throws(()=>unpackText(corrupted,maxRecordBytes),/integrity/);
  const unknown=Buffer.from(packed);unknown[0]^=255;assert.throws(()=>unpackText(unknown,maxRecordBytes),/Unknown/);
  const excess=Buffer.from(packed);excess.writeUInt32BE(maxRecordBytes+1,4);assert.throws(()=>unpackText(excess,maxRecordBytes),/limit/);
  let inject;
  const f=newFixture(t,'combined',stage=>{if(stage===inject)throw Error('injected '+stage);}),s=f.store,g=s.roleGrant('knowledge',f.actor);
  const entity=record(s,'entity',fixed(20),{name:string('Long exact name '.repeat(100)),typename:string('Person')});
  const op=randomUUID(),request={operationId:op,origin:g.origin,changes:[{address:entity.address,expected:null,kind:entity.kind,fields:entity.fields,incidences:[],status:'active'}]};
  const before=canonicalExportFingerprint(s.db),receiptBefore=s.prepare('SELECT count(*) FROM facta_receipt').pluck().get();
  for(const stage of ['required','before-receipt','after-receipt']){
    inject=stage;assert.throws(()=>s.commit(g,request),/injected/);assert.equal(canonicalExportFingerprint(s.db).digest,before.digest);
    assert.equal(s.prepare('SELECT count(*) FROM facta_receipt').pluck().get(),receiptBefore);
  }
  inject='after-commit';assert.throws(()=>s.commit(g,request),{code:'uncertain'});
  inject=undefined;const installed=s.get(entity.address);assert.equal(installed.revision,0);
  const installedRevision=s.revision();
  const replay=s.commit(g,request);assert.equal(replay.replay,true);assert.equal(replay.revision,installedRevision);assert.equal(s.revision(),installedRevision);
  s.write(g,[{...installed,fields:{...installed.fields,name:string('Later amendment')}}]);
  const otherActor=record(s,'actor',fixed(21),{name:string('Other Actor')});s.write(s.roleGrant('identification',f.actor),[otherActor]);
  const encoded=s.prepare('SELECT request_sexp,result_sexp FROM facta_receipt WHERE operation_id=?').get(op);assert.ok(Buffer.isBuffer(encoded.request_sexp));
  const next=f.reopen(),fresh=next.roleGrant('knowledge',f.actor),wrong=next.roleGrant('knowledge',otherActor.address);
  assert.throws(()=>next.commit(wrong,request),/differs/);
  assert.throws(()=>next.commit(fresh,{...request,origin:'substituted'}),/differs/);
  assert.throws(()=>next.commit(fresh,{...request,changes:[{...request.changes[0],fields:{name:string('Altered')}}]}),/differs/);
  assert.equal(next.commit(fresh,request).revision,installedRevision);assert.equal(field(next.get(entity.address),'name'),'Later amendment');
  const originalResult=encoded.result_sexp;
  next.db.prepare('UPDATE facta_receipt SET result_sexp=? WHERE operation_id=?').run('(map)',op);
  assert.throws(()=>next.commit(fresh,request),/integrity/);
  next.db.prepare('UPDATE facta_receipt SET result_sexp=? WHERE operation_id=?').run(originalResult,op);
  next.revoke(fresh);assert.throws(()=>next.commit(fresh,request),/grant/);
});

test('E04 actual full-capture boundary: newer edit stays dirty, uncertain acknowledgement is exact and no second effect',async t=>{
  let inject;
  const f=newFixture(t,'combined',stage=>{if(stage===inject)throw Error('lost ack');}),s=f.store;
  const services=mediaServices();installMoveCommand(services.commands);
  const resolver=createResolver({...services,storage:factaNativeStorage(s,f.actor)}),seed=newDocument(fixed(30),'A😀é text');
  seed.blocks.push(makeBlock('container','core/container@1',{label:'Container'}),makeBlock('second','core/text@1',{text:'Second'}));
  seed.relations.push(relation('container-edge','owned','content',seed.root,seed.owner,'container',1),relation('second-edge','owned','content','container',seed.owner,'second',0));
  const doc=await resolver.create('native.ink',{seed});
  // An authored external source binding retains its exact unavailable address.
  const externalScope=fixed(99),externalOwner=fixed(98),bindingId=fixed(97);
  doc.dispatch(doc.root,'mutable/insert-block-binding@1',{id:bindingId,source:{scope:externalScope,owner:externalOwner,block:'text'}},
    {epoch:doc.epoch,revision:doc.revision});
  await doc.save();
  const source=s.get(factaAddress(s.cabinetId,'source-binding',bindingId,doc.owner));
  const external=source.incidences.find(i=>i.role==='source').target.v;
  assert.deepEqual(external,factaAddress(externalScope,'block','text',externalOwner));
  assert.ok(s.prepare('SELECT id FROM facta_address_token WHERE token=?').get(addressKey(external)));
  const storage=factaNativeStorage(s,f.actor),old=await storage.read('native.ink'),editor=doc.editor(doc.first);
  editor.dispatch({kind:'replace',start:0,end:0,text:'X'},doc.revision);
  const pending=doc.save();
  editor.dispatch({kind:'replace',start:0,end:0,text:'Y'},doc.revision);
  await pending;assert.equal(doc.dirty,true);assert.equal(JSON.parse((await storage.read('native.ink')).bytes).blocks[1].data.text,'XA😀é text');
  const before=s.revision();inject='after-commit';const acknowledged=await doc.save();inject=undefined;
  assert.equal(acknowledged.durability,'verified-content');assert.equal(doc.dirty,false);assert.equal(s.revision(),before+1);
  await assert.rejects(storage.replace('native.ink',old.token,old.bytes),/changed/);
  const captured=await storage.read('native.ink');assert.equal(JSON.parse(captured.bytes).blocks[1].data.text,'YXA😀é text');
  // Reorder an actual nested Block using the resident owner's operation.
  doc.moveChild(doc.root,'content',{owner:doc.owner,id:'container'},0);await doc.save();
  const final=await storage.read('native.ink');assert.notEqual(final.token,captured.token);doc.close();
  const next=f.reopen();const cold=await createFactaNativeResolver(next,f.actor).open('native.ink');
  assert.equal(cold.editor({owner:seed.owner,id:'text'}).read(),'YXA😀é text');assert.equal(cold.dirty,false);cold.close();
  assert.equal((await factaNativeStorage(next,f.actor).read('native.ink')).bytes,final.bytes);
});
