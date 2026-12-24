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

test('W01 exact export despite edit, two local rows, zero full-image work',async t=>{
  const f=newFixture(t),s=f.store,resolver=createFactaNativeResolver(s,f.actor);
  const seed=newDocument(fixed(9),'A😀é');
  seed.blocks.push(makeBlock('other','core/text@1',{text:'Unrelated'}));
  seed.relations.push(relation('other','owned','content',seed.root,seed.owner,'other',1));
  const doc=await resolver.create('one.ink',{seed});
  await doc.save();
  doc.editor(doc.first).dispatch({kind:'replace',start:1,end:1,text:'x'},doc.revision);
  await doc.save();
  const trace=s.metrics.nativeLast;
  const exported=await factaNativeStorage(s,f.actor).read('one.ink');
  assert.equal(exported.bytes,doc.captureForDerivation().bytes);
  t.diagnostic(JSON.stringify(trace));
  assert.equal(trace.changedRecords,2);
  assert.equal(trace.fullCaptures,0);
  assert.deepEqual(trace.blocks,['text']);
  doc.close();
});
