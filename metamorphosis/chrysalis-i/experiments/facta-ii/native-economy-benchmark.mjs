/** Actual resident native Save comparison. One fixture per fresh binding,
 * alternating successive scalar values; the real storage provider is timed
 * independently of synchronous Save entry. No hidden capture preflight.
 * Glossary: ../../../ontology/glossary.md#concept-document, #term-checkpoint.
 */
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,mkdirSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createResolver,newDocument,makeBlock,relation} from '@metamorphosis/chrysalis-i1/application';
import {mediaServices} from '@metamorphosis/chrysalis-i1/media';
import {cabinetKnowledgeTarget} from '@metamorphosis/chrysalis-i1/knowledge/identity';
import {localFolder} from '../../host/folder.mjs';
import {comparisonProfile,comparisonStore,comparisonNative} from './comparison-runtime.mjs';
import {allocation,receiptAccounting,canonicalExportFingerprint} from './comparison-accounting.mjs';
import {makeRecord,string} from './codec.mjs';
const {openFactaCabinet,factaAddress}=comparisonStore;
const root=mkdtempSync(join(tmpdir(),'fei-native-economy-'));
const guid=(prefix,id)=>prefix+'000000-0000-4000-8000-'+String(id).padStart(12,'0');
const actorId=guid('80',1),entityId=guid('81',1);
const bytes=directory=>readdirSync(directory,{withFileTypes:true}).reduce((sum,file)=>sum+(file.isDirectory()?bytes(join(directory,file.name)):statSync(join(directory,file.name)).size),0);
const fileSizes=directory=>Object.fromEntries(readdirSync(directory).filter(name=>statSync(join(directory,name)).isFile()).map(name=>[name,statSync(join(directory,name)).size]));
/** Deterministic varied scalars with moderate compressibility. UTF-16 and
 * UTF-8 byte lengths are reported separately; no grapheme normalization. */
function content(count,seed){
  let state=seed>>>0;
  const alphabet=Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789é漢Ω文ß😀é');
  const values=new Array(count);
  for(let i=0;i<count;i++){state=(Math.imul(state,1664525)+1013904223)>>>0;values[i]=alphabet[(state>>>8)%alphabet.length];}
  return values.join('');
}
function stats(samples){
  const values=[...samples].sort((a,b)=>a-b);
  return {samples,count:samples.length,min:values[0],median:values[Math.floor(values.length/2)],p95:values[Math.ceil(values.length*.95)-1],max:values.at(-1)};
}
const shapes=[
  {scalars:4096,blocks:1,marks:0,samples:25},
  {scalars:1048576,blocks:1,marks:0,samples:25},
  {scalars:1048576,blocks:128,marks:0,samples:8},
  {scalars:4096,blocks:1,marks:100,samples:8},
];
const chosen=process.env.FACTA_NATIVE_ABLATION?shapes.slice(0,2).map(shape=>({...shape,samples:5})):shapes;
const runs=[];
let store;
try{
 for(const [shapeIndex,shape] of chosen.entries()){
  const directory=join(root,'case-'+shapeIndex);mkdirSync(directory);
  let resolver,storage,author,targetCabinet;
  if(comparisonProfile==='legacy'){
    storage=await localFolder(directory);targetCabinet=guid('82',1);
  }else{
    store=openFactaCabinet(directory,{create:true,profile:comparisonProfile});targetCabinet=store.cabinetId;author=factaAddress(targetCabinet,'actor',actorId);
    store.write(store.roleGrant('identification',null),[makeRecord(author,'actor',{name:string('Native benchmark')})]);
    store.write(store.roleGrant('knowledge',author),[makeRecord(factaAddress(targetCabinet,'entity',entityId),'entity',{name:string('Target'),typename:string('Person')})]);
    storage=comparisonNative.factaNativeStorage(store,author);
  }
  let latestStorage;
  const measuredStorage={read:key=>storage.read(key),async replace(key,expected,wire){
    const start=performance.now();
    try{return await storage.replace(key,expected,wire);}
    finally{latestStorage={bytes:Buffer.byteLength(wire),ms:performance.now()-start,phase:store?.metrics.nativeLast};}
  }};
  const makeResolver=()=>createResolver({...mediaServices(),storage:measuredStorage});
  resolver=makeResolver();
  const seed=12345+shapeIndex,full=content(shape.scalars,seed),scalars=Array.from(full),chunk=Math.ceil(scalars.length/shape.blocks);
  const file=newDocument(guid('83',shapeIndex+1),scalars.slice(0,chunk).join(''));
  for(let index=1;index<shape.blocks;index++){
    const key='block-'+index;
    file.blocks.push(makeBlock(key,'core/text@1',{text:scalars.slice(index*chunk,(index+1)*chunk).join('')}));
    file.relations.push(relation('membership-'+index,'owned','content',file.root,file.owner,key,index));
  }
  for(let i=0;i<shape.marks;i++){
    const gap=i*3+2;
    file.standoff.push({id:guid('84',i),type:'mutable/entity-reference@1',value:cabinetKnowledgeTarget(targetCabinet,'entities',entityId),meta:{},
      segments:[{id:guid('85',i),block:'text',anchor:{kind:'range',start:gap,end:gap+1}}]});
  }
  const title='native.ink',initialStart=performance.now();
  const doc=await resolver.create(title,{seed:file});await doc.save();const initialMs=performance.now()-initialStart,initialTrace=latestStorage;
  const editor=doc.editor(doc.first),edits=[],saves=[],syncs=[],traces=[],reopens=[];
  for(let sample=0;sample<shape.samples;sample++){
    const before=store?.revision(),counts=store?{...store.metrics}:undefined;
    const startEdit=performance.now();
    // Insert/delete one scalar in the marked case, changing authentic extents.
    if(shape.marks)editor.dispatch(sample%2?{kind:'replace',start:0,end:1,text:''}:{kind:'replace',start:0,end:0,text:'Z'},doc.revision);
    else editor.dispatch({kind:'replace',start:10,end:11,text:sample%2?'Y':'X'},doc.revision);
    edits.push(performance.now()-startEdit);
    if(store)assert.equal(store.revision(),before);
    const started=performance.now();const pending=doc.save();syncs.push(performance.now()-started);await pending;
    saves.push(performance.now()-started);
    const metrics=counts?Object.fromEntries(Object.entries(store.metrics).filter(([k,v])=>typeof v==='number'&&typeof counts[k]==='number').map(([k,v])=>[k,v-counts[k]])):undefined;
    traces.push({storage:latestStorage,metrics,files:fileSizes(directory)});
  }
  const expected=editor.read(),ack=await storage.read(title);doc.close();
  for(let i=0;i<3;i++){
    const started=performance.now(),restored=await makeResolver().open(title);reopens.push(performance.now()-started);
    assert.equal(restored.editor(restored.first).read(),expected);
    const retained=JSON.parse((await storage.read(title)).bytes);
    assert.deepEqual(retained.blocks.map(b=>b.id),file.blocks.map(b=>b.id));
    assert.deepEqual(retained.standoff.map(p=>p.id),file.standoff.map(p=>p.id));
    assert.equal((await storage.read(title)).bytes,ack.bytes);restored.close();
  }
  const liveInventory=fileSizes(directory),liveBytes=bytes(directory);
  let stable,layout,receipt,canonical;
  if(store){store.db.pragma('wal_checkpoint(TRUNCATE)');stable=bytes(directory);layout=allocation(store.db);receipt=receiptAccounting(store.db);canonical=canonicalExportFingerprint(store.db);}
  runs.push({shape,seed,textUtf16:full.length,textUtf8:Buffer.byteLength(full),initialMs,initialTrace,edits:stats(edits),saves:stats(saves),syncSaveEntry:stats(syncs),
    storageMs:stats(traces.map(t=>t.storage.ms)),traces,reopens:stats(reopens),liveInventory,liveBytes,stableBytes:stable??liveBytes,layout,receipt,canonical,rss:process.memoryUsage().rss});
  console.log(JSON.stringify({completed:shape,median:runs.at(-1).saves.median,stableBytes:runs.at(-1).stableBytes}));
  store?.close();store=undefined;rmSync(directory,{recursive:true,force:true});
 }
 console.log('FEI_NATIVE_JSON '+JSON.stringify({profile:comparisonProfile,runs,scope:'One fresh actual owner per shape; repeated manual Save; synchronous Save entry is capture/scheduling proxy, storage wall is separate; no fsync claim. Reopen three times; OS cache retained.'}));
}finally{store?.close();rmSync(root,{recursive:true,force:true});}
