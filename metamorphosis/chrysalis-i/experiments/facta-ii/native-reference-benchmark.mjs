/** Compare 25,000 saved native marks at the existing owner projection boundary.
 * Each generated Document is admitted and saved by the real native resolver.
 * The legacy owner projection receives its exact acknowledged bytes. No legacy
 * corpus worker or generation reassessment is timed. Glossary:
 * ../../../ontology/glossary.md#concept-standoff-property, #term-checkpoint.
 */
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,rmSync,readdirSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openCabinetKnowledge} from '../../host/cabinet-knowledge.mjs';
import {buildSavedStandoff} from '../../host/saved-standoff.mjs';
import {localFolder} from '../../host/folder.mjs';
import {createResolver,newDocument} from '@metamorphosis/chrysalis-i1/application';
import {mediaServices} from '@metamorphosis/chrysalis-i1/media';
import {cabinetKnowledgeTarget} from '@metamorphosis/chrysalis-i1/knowledge/identity';
import {comparisonProfile,comparisonStore,comparisonNative,comparisonGateway} from './comparison-runtime.mjs';
import {allocation,receiptAccounting,canonicalExportFingerprint} from './comparison-accounting.mjs';
const {openFactaCabinet,factaAddress}=comparisonStore;
const {createFactaNativeResolver}=comparisonNative;
const {sourcePage}=comparisonGateway;
import {makeRecord,string,addressKey} from './codec.mjs';
import Database from 'better-sqlite3';

const root=mkdtempSync(join(tmpdir(),'facta-native-marks-')),legacyRoot=join(root,'legacy'),factaRoot=join(root,'facta');
mkdirSync(legacyRoot);
const guid=(prefix,index)=>prefix+'000000-0000-4000-8000-'+String(index).padStart(12,'0');
const targetId=guid('70',1),actorId=guid('71',1),fanout=process.env.FACTA_HIGH_FANOUT?16:1,documents=Number(process.env.FACTA_MARK_DOCUMENTS??(fanout===1?50:1)),marks=fanout===1?500:30;
const files=directory=>Object.fromEntries(readdirSync(directory,{withFileTypes:true}).filter(entry=>entry.isFile()).map(entry=>[entry.name,statSync(join(directory,entry.name)).size]));
const bytes=directory=>readdirSync(directory,{withFileTypes:true}).reduce((sum,file)=>sum+(file.isDirectory()?bytes(join(directory,file.name)):statSync(join(directory,file.name)).size),0);
let legacy,facta;
try{
  legacy=openCabinetKnowledge(legacyRoot);
  const raw=new Database(join(legacyRoot,'.mutable','mutable.db'));
  raw.prepare('INSERT INTO Entity(guid,typename,name,nameKey) VALUES (?,?,?,?)').run(targetId,'Person','Target','target');raw.close();
  facta=openFactaCabinet(factaRoot,{create:true,profile:process.env.FACTA_PROFILE??'combined'});
  const actor=factaAddress(facta.cabinetId,'actor',actorId),target=factaAddress(facta.cabinetId,'entity',targetId);
  facta.write(facta.roleGrant('identification',null),[makeRecord(actor,'actor',{name:string('Benchmark')})]);
  facta.write(facta.roleGrant('knowledge',actor),[makeRecord(target,'entity',{name:string('Target'),typename:string('Person')})]);
  const storage=await localFolder(legacyRoot),legacyResolver=createResolver({...mediaServices(),storage}),factaResolver=createFactaNativeResolver(facta,actor);
  const totals={legacySaveMs:0,legacyProjectionMs:0,factaSaveMs:0};
  function seed(cabinet,index){
    const file=newDocument(guid('72',index),'x '.repeat(marks));
    if(fanout>1)file.schema=2;
    file.standoff=Array.from({length:marks},(_,j)=>({id:guid('73',index*marks+j),...(fanout>1?{owner:{kind:'document'}}:{}),type:'mutable/entity-reference@1',meta:{},value:cabinetKnowledgeTarget(cabinet,'entities',targetId),
      segments:Array.from({length:fanout},(_,segment)=>({id:guid('74',(index*marks+j)*fanout+segment),block:'text',anchor:{kind:'range',start:(j*2+segment)%(marks*2),end:(j*2+segment)%(marks*2)+1}}))}));
    return file;
  }
  for(let index=0;index<documents;index++){
    const path='notes-'+index+'.ink';
    let started=performance.now();
    const legacyDoc=await legacyResolver.create(path,{seed:seed(legacy.cabinet,index)});await legacyDoc.save();legacyDoc.close();
    totals.legacySaveMs+=performance.now()-started;
    started=performance.now();
    const persisted=await storage.read(path),projected=buildSavedStandoff(persisted.bytes,legacy.cabinet);
    assert.equal(projected.rows.length,marks);
    const {document,title,rangeOmissions,rows}=projected;
    legacy.publishNativeStandoff({document,path,title,generation:persisted.token,rangeOmissions},rows,()=>{});
    totals.legacyProjectionMs+=performance.now()-started;
    started=performance.now();
    const factaDoc=await factaResolver.create(path,{seed:seed(facta.cabinetId,index)});await factaDoc.save();factaDoc.close();
    totals.factaSaveMs+=performance.now()-started;
  }
  assert.equal(facta.prepare('SELECT count(*) FROM facta_standoff_index').pluck().get(),documents*marks*fanout);
  const beforeReopen={legacy:bytes(legacyRoot),facta:bytes(factaRoot),factaFiles:files(factaRoot),legacyDbFiles:files(join(legacyRoot,'.mutable'))};
  facta.close();legacy.close();facta=openFactaCabinet(factaRoot,comparisonProfile==='baseline'?{}:{profile:comparisonProfile});legacy=openCabinetKnowledge(legacyRoot);
  const metric=run=>{
    const times=[];let rows,firstMs;
    for(let i=0;i<26;i++){const start=performance.now();rows=run();const ms=performance.now()-start;if(i===0)firstMs=ms;else times.push(ms);}
    const samples=[...times];times.sort((a,b)=>a-b);return {samples,rows,firstMs,medianMs:times[12],p95Ms:times[23],minMs:times[0],maxMs:times[24],repetitions:25};
  };
  const sourcePlan=facta.prepare('EXPLAIN QUERY PLAN '+(comparisonGateway.sourceHeaderSql?.(facta)??comparisonGateway.savedSourceHeaderSql)).all(addressKey(target),0).map(row=>row.detail);
  const page=0,old=metric(()=>legacy.readEntityStandoffSources(targetId,page).native),next=metric(()=>sourcePage(facta,target,page).rows);
  const shape=rows=>rows.map(r=>[r.document,r.property,r.startGap??null,r.endGap??null]);
  assert.deepEqual(shape(next.rows),shape(old.rows));
  const liveBytes={legacy:bytes(legacyRoot),facta:bytes(factaRoot)};
  const oldDb=new Database(join(legacyRoot,'.mutable','mutable.db'));oldDb.pragma('wal_checkpoint(TRUNCATE)');const legacyLayout=allocation(oldDb);oldDb.close();facta.db.pragma('wal_checkpoint(TRUNCATE)');
  console.log('FACTA_MARK_JSON '+JSON.stringify({profile:comparisonProfile,beforeReopen,liveBytes,legacyLayout,factaLayout:allocation(facta.db),receiptComponents:receiptAccounting(facta.db),canonical:canonicalExportFingerprint(facta.db),fanout,documents,marks:documents*marks,pageSize:30,sourcePlan,totals,legacy:old,facta:next,bytes:{legacy:bytes(legacyRoot),facta:bytes(factaRoot)},factaMetrics:facta.metrics,
    scope:'Existing saved-source projection read versus Facta canonical-derived source read. Exact native owner Save in both paths; legacy current-generation inventory/reassessment outside timed scope.'}));
}finally{legacy?.close();facta?.close();rmSync(root,{recursive:true,force:true});}
