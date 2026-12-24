/** Comparative disposable fixtures. Legacy bulk generation is fixture-only
 * SQL; both measured owner reads use the existing accepted CARDex and Facta
 * bounded query paths. Native checkpoint comparison uses the actual resident
 * runtime and its two storage providers. Glossary: ../../../ontology/glossary.md#term-bounded-work.
 */
import { mkdtempSync,rmSync,statSync,readdirSync,mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import os from 'node:os';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import {comparisonProfile,comparisonStore,comparisonNative,comparisonQuery} from './comparison-runtime.mjs';
import {allocation,canonicalExportFingerprint,receiptAccounting,receiptDedupTrial} from './comparison-accounting.mjs';
const {openFactaCabinet,factaAddress}=comparisonStore;
const {createFactaNativeResolver}=comparisonNative;
const {executeQuery,queryText,rolePredicate}=comparisonQuery;
import { makeRecord,string,incidence,list,field } from './codec.mjs';
import { createResolver } from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { localFolder } from '../../host/folder.mjs';
import { cabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';

const workspace=mkdtempSync(join(tmpdir(),'facta-comparative-'));
const deterministic=(prefix,n)=>prefix+'000000-0000-4000-8000-'+String(n).padStart(12,'0');
const roles=['Subject','AccordingTo','Object','Witness','Context'];
const actorId=deterministic('09',1),actor={id:actorId,name:'Benchmark',createdUtc:'2026-12-24T00:00:00.000Z'};
const participation={actor,check(){},checkOrigin(){}};
const entityId=i=>deterministic('10',i);
const claimId=i=>deterministic('20',i);
const roleId=(i,j)=>deterministic('30',i*5+j);
const label=i=>'Claim '+String(i).padStart(8,'0')+' illustrative lexical';
const sizes=(process.env.FACTA_BENCH_SIZES??'10000,25000,100000').split(',').map(Number);
function bytes(root){return readdirSync(root,{withFileTypes:true}).reduce((sum,file)=>sum+(file.isDirectory()?bytes(join(root,file.name)):statSync(join(root,file.name)).size),0);}
function elapsed(run){const start=performance.now(),value=run();return {ms:performance.now()-start,value};}
function distribution(run,repetitions=25){
  const cold=elapsed(run);const times=[];
  for(let i=0;i<repetitions;i++)times.push(elapsed(run).ms);
  const samples=[...times];times.sort((a,b)=>a-b);
  return {samples,coldFirstMs:cold.ms,minMs:times[0],medianMs:times[Math.floor(times.length/2)],p95Ms:times[Math.ceil(times.length*.95)-1],maxMs:times.at(-1),repetitions,rows:cold.value.rows?.length,ids:cold.value.rows?.map(row=>row.id??row.local_id)};
}
const output={profile:comparisonProfile,runtime:process.version,sqlite:new Database(':memory:').prepare('SELECT sqlite_version()').pluck().get(),platform:os.platform(),cpu:os.cpus()[0]?.model,
  memoryBytes:os.totalmem(),seed:'deterministic sequence 20261224; five independent roles per Claim; same logical IDs',pageSizes:[8,12],runs:[],native:[]};
let facta,legacy;
try{
  for(const incidenceCount of sizes){
    const count=incidenceCount/5,entityCount=256;
    const factaRoot=join(workspace,'facta-'+incidenceCount),legacyRoot=join(workspace,'legacy-'+incidenceCount);
    mkdirSync(legacyRoot);
    const establishLegacy=elapsed(()=>openCabinetKnowledge(legacyRoot));legacy=establishLegacy.value;
    const establishFacta=elapsed(()=>openFactaCabinet(factaRoot,{create:true,profile:process.env.FACTA_PROFILE??'combined'}));facta=establishFacta.value;
    const actorAddress=factaAddress(facta.cabinetId,'actor',actorId);
    facta.write(facta.roleGrant('identification',null),[makeRecord(actorAddress,'actor',{name:string(actor.name)})]);
    const knowledge=facta.roleGrant('knowledge',actorAddress);
    const entityAddress=i=>factaAddress(facta.cabinetId,'entity',entityId(i));
    const legacyDb=new Database(join(legacyRoot,'.mutable','mutable.db'));legacyDb.pragma('foreign_keys=ON');
    const legacySeed=elapsed(()=>legacyDb.transaction(()=>{
      const insertEntity=legacyDb.prepare('INSERT INTO Entity(guid,typename,name,nameKey) VALUES (?,?,?,?)');
      for(let i=0;i<entityCount;i++)insertEntity.run(entityId(i),'Person','Entity '+i,'entity '+i);
      const insertClaim=legacyDb.prepare('INSERT INTO Claim(guid,typename,expression) VALUES (?,?,?)');
      const insertRole=legacyDb.prepare('INSERT INTO ClaimParticipant(guid,claimGuid,entityGuid,role,ordinal) VALUES (?,?,?,?,?)');
      for(let i=0;i<count;i++){
        insertClaim.run(claimId(i),'Claim',label(i));
        for(let j=0;j<5;j++)insertRole.run(roleId(i,j),claimId(i),entityId((i+j*17)%entityCount),roles[j],j);
      }
    }).immediate());
    const factaSeed=elapsed(()=>{
      facta.write(knowledge,Array.from({length:entityCount},(_,i)=>makeRecord(entityAddress(i),'entity',{name:string('Entity '+i),typename:string('Person')})));
      for(let offset=0;offset<count;offset+=200){
        const records=Array.from({length:Math.min(200,count-offset)},(_,index)=>{
          const i=offset+index;
          return makeRecord(factaAddress(facta.cabinetId,'statement',claimId(i)),'statement',{
            statementKind:string('claim'),semanticType:string('Claim'),expression:string(label(i))},
            roles.map((role,j)=>incidence(roleId(i,j),'participant',role,entityAddress((i+j*17)%entityCount),j)));
        });
        facta.write(knowledge,records);
      }
    });
    legacyDb.close();
    const initialMetrics={...facta.metrics};
    // Close/reopen each actual owner, then compare corresponding bounded results.
    facta.close();legacy.close();
    const reopenLegacy=elapsed(()=>openCabinetKnowledge(legacyRoot));legacy=reopenLegacy.value;
    const reopenFacta=elapsed(()=>openFactaCabinet(factaRoot));facta=reopenFacta.value;
    const read=facta.roleGrant('reader',actorAddress);
    const legacyTarget=i=>cabinetKnowledgeTarget(legacy.cabinet,'entities',entityId(i));
    const comparisons={};
    const compare=(name,legacyRead,factaRead)=>{
      const l=distribution(legacyRead),f=distribution(factaRead);assert.deepEqual(f.ids,l.ids,name);
      comparisons[name]={legacy:l,facta:f};
    };
    compare('Entity inverse 8',()=>legacy.cardexRead({kind:'connected',family:'claims',entity:legacyTarget(17)}),
      ()=>executeQuery(facta,read,queryText([list('statement-kind','claim'),list('related',list('address',facta.cabinetId,'facta/entity@1',{symbol:'null'},entityId(17)))],8)));
    for(const roleCount of [2,3,5]){
      const criteria=roles.slice(0,roleCount).map((role,j)=>({family:'participant',role,entity:legacyTarget((j*17)%entityCount)}));
      compare('Conjunction '+roleCount,()=>legacy.cardexRead({kind:'claims',roles:criteria}),
        ()=>executeQuery(facta,read,queryText([list('statement-kind','claim'),...roles.slice(0,roleCount).map((role,j)=>rolePredicate('participant',role,entityAddress((j*17)%entityCount)))])));
    }
    compare('Literal expression',()=>legacy.cardexRead({kind:'claims',expression:'Claim 000000'}),
      ()=>executeQuery(facta,read,queryText([list('statement-kind','claim'),list('literal','Claim 000000')])));
    const p=executeQuery(facta,read,queryText([list('statement-kind','claim'),rolePredicate('participant','Subject',entityAddress(0)),rolePredicate('participant','AccordingTo',entityAddress(17))]),{explain:true});
    const fts=distribution(()=>executeQuery(facta,read,queryText([list('statement-kind','claim'),list('fts','illustrative lexical')])));
    const legacyPlanDb=new Database(join(legacyRoot,'.mutable','mutable.db'),{readonly:true});
    const legacyPlan=legacyPlanDb.prepare("EXPLAIN QUERY PLAN SELECT c.guid FROM Claim c WHERE c.guid IN (SELECT claimGuid FROM ClaimParticipant WHERE entityGuid=? AND role=?) AND c.guid IN (SELECT claimGuid FROM ClaimParticipant WHERE entityGuid=? AND role=?) ORDER BY c.expression,c.guid LIMIT 13").all(entityId(0),'Subject',entityId(17),'AccordingTo').map(r=>r.detail);legacyPlanDb.close();
    const fw=facta.roleGrant('knowledge',actorAddress);
    const scopedLegacy=[],scopedFacta=[];
    for(let i=0;i<10;i++){
      const id=claimId(i),expression='Edited '+i,participants=roles.map((role,j)=>({id:roleId(i,j),role,target:legacyTarget((i+j*17)%entityCount)}));
      scopedLegacy.push(elapsed(()=>legacy.commitClaim({cabinet:legacy.cabinet,id,operationId:randomUUID(),expected:0,kind:'Claim',expression,participants,qualifiers:[]},()=>{},participation)).ms);
      const record=facta.get(factaAddress(facta.cabinetId,'statement',id));
      scopedFacta.push(elapsed(()=>facta.write(fw,[{...record,fields:{...record.fields,expression:string(expression)}}])).ms);
    }
    const canonicalBefore=canonicalExportFingerprint(facta.db);
    const rebuild=elapsed(()=>facta.rebuild());
    const canonicalAfter=canonicalExportFingerprint(facta.db);assert.equal(canonicalBefore.digest,canonicalAfter.digest);
    const receiptComponents=receiptAccounting(facta.db);
    const preCheckpointBytes={legacy:bytes(join(legacyRoot,'.mutable')),facta:bytes(factaRoot)};
    const oldDb=new Database(join(legacyRoot,'.mutable','mutable.db'));oldDb.pragma('wal_checkpoint(TRUNCATE)');const legacyLayout=allocation(oldDb);oldDb.close();
    facta.db.pragma('wal_checkpoint(TRUNCATE)');
    const factaAllocation=facta.prepare('SELECT name,sum(pgsize) AS bytes FROM dbstat GROUP BY name ORDER BY bytes DESC').all();
    const dedup=process.env.FACTA_RECEIPT_DEDUP_PROBE?receiptDedupTrial(facta.db):undefined;
    const roleVocabulary=facta.prepare('SELECT count(*) AS incidences, sum(length(family)+length(role_key)) AS tokenCharacters,count(DISTINCT family) AS families,count(DISTINCT role_key) AS roles FROM facta_incidence_index').get();
    const run={incidenceCount,dedup,roleVocabulary,legacyLayout,canonicalBefore,canonicalAfter,receiptComponents,factaLayout:allocation(facta.db),preCheckpointBytes,factaAllocation,claimCount:count,entityCount,establishmentMs:{legacy:establishLegacy.ms,facta:establishFacta.ms},
      bulkFixtureMs:{legacyRawSql:legacySeed.ms,factaOwnerLedger:factaSeed.ms},reopenMs:{legacy:reopenLegacy.ms,facta:reopenFacta.ms},
      bytes:{legacy:bytes(join(legacyRoot,'.mutable')),facta:bytes(factaRoot)},comparisons,scopedUpdateMs:{legacy:scopedLegacy,facta:scopedFacta},
      plans:{legacyRepresentative:legacyPlan,factaActual:p.plan.map(r=>r.detail)},factaOnlyFts:fts,factaRebuildMs:rebuild.ms,
      factaSeedMetrics:initialMetrics,factaReadUpdateRebuildMetrics:facta.metrics,rssBytes:process.memoryUsage().rss};
    output.runs.push(run);console.log(JSON.stringify({completed:incidenceCount,bulkFixtureMs:run.bulkFixtureMs,bytes:run.bytes}));
    facta.close();legacy.close();facta=legacy=undefined;
    rmSync(factaRoot,{recursive:true,force:true});rmSync(legacyRoot,{recursive:true,force:true});
  }
  for(const size of process.env.FACTA_SKIP_NATIVE_SINGLE?[]:[4096,1024*1024]){
    const nativeFacta=join(workspace,'native-facta-'+size),nativeLegacy=join(workspace,'native-legacy-'+size);mkdirSync(nativeLegacy);
    facta=openFactaCabinet(nativeFacta,{create:true,profile:process.env.FACTA_PROFILE??'combined'});const author=factaAddress(facta.cabinetId,'actor',actorId);
    facta.write(facta.roleGrant('identification',null),[makeRecord(author,'actor',{name:string(actor.name)})]);
    const text='word '.repeat(Math.ceil(size/5)).slice(0,size);
    const contexts=[['legacy-file',()=>createResolver({...mediaServices(),storage:localStorage})],['facta',()=>createFactaNativeResolver(facta,author)]];
    const localStorage=await localFolder(nativeLegacy);
    for(const [name,makeResolver] of contexts){
      const resolver=makeResolver();let start=performance.now();
      const doc=await resolver.create('text.ink',{text});await doc.save();const initialSaveMs=performance.now()-start;
      const edit=doc.editor(doc.first),beforeWrites=facta.metrics.canonicalWrites;
      const local=elapsed(()=>edit.dispatch({kind:'replace',start:10,end:11,text:'X'},doc.revision));
      assert.equal(facta.metrics.canonicalWrites,beforeWrites,'typing must not persist');
      start=performance.now();await doc.save();const manualSaveMs=performance.now()-start;doc.close();
      start=performance.now();const restored=await makeResolver().open('text.ink');const reopenMs=performance.now()-start;
      assert.equal(restored.editor(restored.first).readRange(10,11),'X');restored.close();
      output.native.push({name,sizeUtf16:size,initialSaveMs,oneScalarEditMs:local.ms,manualSaveMs,reopenMs,
        bytes:bytes(name==='facta'?nativeFacta:nativeLegacy),factaMetrics:name==='facta'?{...facta.metrics}:undefined});
    }
    facta.close();facta=undefined;
  }
  output.limits=['Legacy fixture bulk SQL has no per-record receipt/attribution; compare bulk generation separately, not as equivalent authoring throughput.',
    'Recorded numeric profile is unavailable in legacy semantic query; Facta numeric/range are qualified headless, timing not equivalent.',
    'Full-text Claim FTS is new Facta profile; legacy literal inquiry compared separately.',
    '25,000 here refers to role incidences. Native 25,000-mark corpus measured by native-reference-benchmark.mjs; no million-scale probe.',
    'Facta rebuild is full derived rebuild; legacy schema has no equivalent unified projection rebuild. No claimed comparison.',
    'Measurements are single-machine disposable fixtures; warm distributions and first read after owner reopen, OS disk cache not purged.'];
  console.log('FACTA_BENCHMARK_JSON '+JSON.stringify(output));
}finally{facta?.close();legacy?.close();rmSync(workspace,{recursive:true,force:true});}
