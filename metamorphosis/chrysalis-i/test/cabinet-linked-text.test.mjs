/** Follow actual native saves into the Cabinet reader and verify exact linked
 * wording, qualified occurrence provenance and pending-generation withdrawal.
 * Glossary: [Text gap](../../ontology/glossary.md#term-text-gap) — zero-based saved Block scalar boundary.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { createDesktopFileService } from '../mutable/cabinet-service.mjs';
import { newDocument } from '../application/profile.mts';
import { cabinetKnowledgeTarget } from '../media/knowledge-reference.mjs';

/** Wait for the actual asynchronously published generation in a disposable Cabinet. */
async function eventually(read, accepts) {
  for (let attempt=0; attempt<200; attempt++) {
    const value=await read();
    if (accepts(value)) return value;
    await wait(20);
  }
  throw Error('Native publication did not settle');
}

test('Cabinet Linked Text observes exact saved extents and withholds pending generations', async t => {
  const folder=await fs.mkdtemp(path.join(os.tmpdir(),'cabinet-linked-text-'));
  await fs.mkdir(path.join(folder,'.mutable'));
  let holdPublication, entered;
  const service=createDesktopFileService([{kind:'cabinet',location:folder}],undefined,{
    beforeNativeCommit: async attempt=>{if(attempt.key==='A.ink' && holdPublication){entered();await holdPublication;}},
    observeNativeIndex:event=>{if(event.stage==='deferred')console.log(JSON.stringify(event));}
  });
  t.after(async()=>{service.releaseSession();await fs.rm(folder,{recursive:true,force:true});});
  const [choice]=await service({op:'choices'});
  const {id:root}=await service({op:'activate',choice:choice.id,mode:'open'});
  const {ticket,cabinet}=await service({op:'knowledge-acquire',root,role:'reader'});
  const a=randomUUID(),b=randomUUID();
  const document=(id,word,target)=>{
    const image=newDocument(id,`${word} ${word} raw only`);
    image.standoff.push({id:'p',type:'mutable/entity-reference@1',meta:{},
      value:cabinetKnowledgeTarget(cabinet,'entities',target),segments:[{id:'segment',block:'text',anchor:{kind:'range',start:0,end:[...word].length}}]});
    return image;
  };
  const first=document(randomUUID(),'the Emperor',a), second=document(randomUUID(),'the Emperor',b);
  const save=(key,image,expected=null)=>service({op:'replace',root,key,expected,bytes:JSON.stringify(image)});
  const ready=(image,token)=>eventually(()=>service({op:'saved-block',root,ref:{owner:image.owner,id:'text'},expectedToken:token}),v=>v.edition.status==='current');
  first.standoff.push({...first.standoff[0],id:'p-repeat',segments:[{id:'segment-repeat',block:'text',anchor:{kind:'range',start:12,end:23}}]});
  const ra=await save('A.ink',first),rb=await save('B.ink',second);
  await ready(first,ra.token);await ready(second,rb.token);
  const search=(term,exact=true)=>service({op:'knowledge-saved-linked-text',root,ticket,cabinet,query:{kind:'search',term,exact}});
  const result=await eventually(()=>search('the emperor'),v=>v.coverage.state==='complete');
  assert.equal(result.next,undefined);
  assert.deepEqual(result.groups.map(g=>g.target.id).sort(),[a,b].sort());
  assert.equal(result.groups.reduce((n,g)=>n+g.count,0),3);
  const group=result.groups.find(g=>g.target.id===a);
  const example=await service({op:'knowledge-saved-linked-text',root,ticket,cabinet,query:{kind:'example',term:'the emperor',exact:true,observation:result.observation,target:group.target,address:group.examples[0]}});
  assert.equal(example.wording,'the Emperor');
  assert.deepEqual([example.extent.owner,example.extent.generation,example.extent.property,example.extent.segment,example.extent.start,example.extent.end],[first.owner,ra.token,'p','segment',0,11]);
  assert.equal((await search('raw only',false)).groups.length,0);
  let release;
  holdPublication=new Promise(resolve=>{release=resolve;});
  const blocked=new Promise(resolve=>{entered=resolve;});
  const changed=document(first.owner,'the Empress',a);
  const rc=await save('A.ink',changed,ra.token);
  await blocked;
  let latestReceipt;
  const latest=document(first.owner,'the Sovereign',a);
  try {
    const partial=await search('the emperor');
    assert.equal(partial.coverage.state,'partial');
    assert.deepEqual(partial.groups.map(g=>g.target.id),[b]);
    assert.equal((await search('the empress')).groups.length,0);
    await assert.rejects(()=>service({op:'knowledge-saved-linked-text',root,ticket,cabinet,query:{kind:'check',observation:result.observation}}),error=>error.code==='changed');
    latestReceipt=await save('A.ink',latest,rc.token);
  } finally {release();holdPublication=undefined;}
  await ready(latest,latestReceipt.token);
  const current=await eventually(()=>search('the sovereign'),v=>v.coverage.state==='complete');
  assert.deepEqual(current.groups.map(g=>g.target.id),[a]);
  assert.equal((await search('the emperor')).groups.length,1);
  assert.equal((await search('the empress')).groups.length,0);
  assert.equal((await service({op:'saved-block',root,ref:{owner:first.owner,id:'text'},expectedToken:rc.token})).block,undefined);
  // Change only the qualification of the same Property. The ordinary
  // posting must retire, then return under uncertain nomination.
  const mark = latest.standoff[0];
  const field = 'mutable/epistemic@1';
  let generation = latestReceipt.token;
  for (const [qualification,count,coverage] of [
    [{nomination:'UNDECIDED'},0,'complete'],
    [{certainty:'UNRECOGNISED'},0,'partial'],
    [{certainty:'POSSIBLE'},1,'complete'],
  ]) {
    mark.meta = {[field]:qualification};
    generation = (await save('A.ink',latest,generation)).token;
    await ready(latest,generation);
    const observed = await search('the sovereign');
    assert.equal(observed.coverage.state,coverage);
    assert.equal(observed.groups.length,count);
  }
  const unsupported=document(randomUUID(),'unqualified',randomUUID());
  unsupported.standoff[0].value=cabinetKnowledgeTarget(randomUUID(),'entities',randomUUID());
  unsupported.standoff.push({id:'point',type:'mutable/entity-reference@1',meta:{},value:cabinetKnowledgeTarget(cabinet,'entities',a),segments:[{id:'point-seg',block:'text',anchor:{kind:'point',at:0,affinity:'before'}}]});
  unsupported.standoff.push({id:'multi',type:'mutable/entity-reference@1',meta:{},value:cabinetKnowledgeTarget(cabinet,'entities',a),segments:[{id:'multi-a',block:'text',anchor:{kind:'range',start:0,end:1}},{id:'multi-b',block:'text',anchor:{kind:'range',start:1,end:2}}]});
  unsupported.schema=2;
  unsupported.standoff=unsupported.standoff.map((row,order)=>({...row,owner:{kind:'document'},order}));
  const unsupportedReceipt=await save('Unsupported.ink',unsupported);await ready(unsupported,unsupportedReceipt.token);
  const positive=await search('the sovereign');assert.equal(positive.coverage.state,'partial');assert.equal(positive.coverage.omittedReferences,3);assert.equal(positive.groups[0].target.id,a);
  const zero=await search('unqualified');assert.equal(zero.coverage.state,'partial');assert.equal(zero.groups.length,0);
});

/** Drive finite physical candidate continuation across a large real saved
 * generation, with authored scalar wording as the independent oracle. */
test('saved candidate windows preserve complete occurrence counts, exact Unicode and literal Contains', async t=>{
  const folder=await fs.mkdtemp(path.join(os.tmpdir(),'cabinet-linked-scale-'));
  await fs.mkdir(path.join(folder,'.mutable'));
  const stages=[];
  const service=createDesktopFileService([{kind:'cabinet',location:folder}],undefined,{observeNativeIndex:event=>stages.push(event)});
  t.after(async()=>{service.releaseSession();await fs.rm(folder,{recursive:true,force:true});});
  const [choice]=await service({op:'choices'});
  const {id:root}=await service({op:'activate',choice:choice.id,mode:'open'});
  const {ticket,cabinet}=await service({op:'knowledge-acquire',root,role:'reader'});
  const target=cabinetKnowledgeTarget(cabinet,'entities',randomUUID());
  const count=25000, words=['the Emperor','Cafe\u0301','ＦＦＦ meter%_','ΟΣ','𐀀'];
  const fragments=[],expected=new Map(),image=newDocument(randomUUID());
  let offset=511;fragments.push(' '.repeat(offset));
  for(let i=0;i<count;i++){
    const word=i===0?'e\u0301':i===1?'a'.repeat(100001)+' the Emperor':words[i%words.length];
    const end=offset+[...word].length;
    image.standoff.push({id:`p${i}`,type:'mutable/entity-reference@1',meta:{},value:target,segments:[{id:`s${i}`,block:'text',anchor:{kind:'range',start:offset,end}}]});
    fragments.push(word,' ');expected.set(`p${i}`,word.normalize('NFKC').toLowerCase());offset=end+1;
  }
  image.blocks.find(block=>block.id==='text').data.text=fragments.join('')+'raw only';
  const started=performance.now();
  const receipt=await service({op:'replace',root,key:'Scale.ink',expected:null,bytes:JSON.stringify(image)});
  const ackMs=performance.now()-started;
  await eventually(()=>service({op:'saved-block',root,ref:{owner:image.owner,id:'text'},expectedToken:receipt.token,interval:{start:0,end:2}}),v=>v.edition.status==='current');
  const readyMs=performance.now()-started;
  const results=[];
  for(const [term,exact] of [['the emperor',true],['the emperor',false],['raw only',false],['é',true],['meter%_',false],['ος',true],['a',false]]){
    const start=performance.now(),expectedCount=[...expected.values()].filter(key=>exact?key===term:key.includes(term)).length;
    let observation,after,visited=0,examined=0,physicalPages=0,maxBatchMs=0,matched=0,windows=0,wireBytes=0;
    do{
      const result=await service({op:'knowledge-saved-linked-text',root,ticket,cabinet,query:{kind:'search',term,exact,observation,after,interest:'scale'}});
      assert.equal(result.coverage.state,'complete');
      observation=result.observation;after=result.next;visited+=result.visited;examined+=result.examined;physicalPages+=result.physicalPages;maxBatchMs=Math.max(maxBatchMs,result.maxBatchMs);windows++;wireBytes+=Buffer.byteLength(JSON.stringify(result));
      assert.ok(result.visited<=2048);assert.ok(result.groups.length<=128);
      for(const group of result.groups){assert.equal(group.target.id,target.id);matched+=group.count;for(const address of group.examples)assert.ok(exact?expected.get(address.property)===term:expected.get(address.property).includes(term));}
    }while(after);
    assert.equal(matched,expectedCount);
    if(!exact)assert.equal(visited,count);
    results.push({term,exact,matched,visited,examined,physicalPages,maxBatchMs,windows,wireBytes,elapsedMs:performance.now()-start});
  }
  const longObservation=await service({op:'knowledge-saved-linked-text',root,ticket,cabinet,query:{kind:'search',term:'the emperor',exact:false,interest:'scale'}});
  const address={owner:image.owner,property:'p1',generation:receipt.token};
  const readExample=start=>service({op:'knowledge-saved-linked-text',root,ticket,cabinet,query:{kind:'example',term:'the emperor',exact:false,observation:longObservation.observation,target,address,...(start===undefined?{}:{start})}});
  const preview=await readExample();assert.equal(preview.wording,'a'.repeat(160));assert.equal(preview.clipped,true);
  const continuation=await readExample(preview.nextStart);assert.equal(continuation.wording,'a'.repeat(4096));assert.equal(continuation.clipped,true);
  const ending=await readExample(preview.extent.end-11);assert.equal(ending.wording,'the Emperor');assert.equal(ending.clipped,false);
  let admissionChecks=0;
  await assert.rejects(service({op:'knowledge-saved-linked-text',root,ticket,cabinet,query:{kind:'search',term:'raw only',exact:false,interest:'scale'}},()=>{
    if(++admissionChecks===8)throw Object.assign(Error('Controlled request retirement'),{code:'unavailable'});
  }),error=>error.code==='unavailable');
  assert.equal(admissionChecks,8);
  const {default:Database}=await import('better-sqlite3');
  const db=new Database(path.join(folder,'.mutable','mutable.db'),{readonly:true});
  let allocated;
  try{allocated=db.prepare("SELECT name,sum(pgsize) AS bytes FROM dbstat WHERE name IN ('NativeLinkedExtent','IX_NativeLinkedExtent_Exact') GROUP BY name").all();}finally{db.close();}
  const walBytes=(await fs.stat(path.join(folder,'.mutable','mutable.db-wal')).catch(()=>({size:0}))).size;
  console.log(JSON.stringify({scenario:'saved-scale',count,ackMs,readyMs,stages,results,admissionChecks,allocated,walBytes,longDisclosure:{previewScalars:160,continuationScalars:4096,endScalars:11}}));
});

/** Migration 18 heads can establish linked keys from exact indexed scalar pages
 * without reading the closed source or repeating native publication. */
test('verified legacy heads backfill through the same admitted owner and recover without rereading files',async t=>{
  const {default:Database}=await import('better-sqlite3');
  const {migrate,migrations}=await import('../../../src/knowledge-sqlite/schema.mjs');
  const {createHash}=await import('node:crypto');
  const {projectAdmittedStandoff}=await import('../host/saved-standoff.mjs');
  const folder=await fs.mkdtemp(path.join(os.tmpdir(),'cabinet-linked-migration-'));
  await fs.mkdir(path.join(folder,'.mutable'));
  const cabinet=randomUUID(),target=cabinetKnowledgeTarget(cabinet,'entities',randomUUID()),image=newDocument(randomUUID(),'e\u0301 linked');
  image.standoff.push({id:'p',type:'mutable/entity-reference@1',meta:{},value:target,segments:[{id:'s',block:'text',anchor:{kind:'range',start:0,end:2}}]});
  const bytes=JSON.stringify(image),token=createHash('sha256').update(bytes).digest('hex');
  await fs.writeFile(path.join(folder,'Legacy.ink'),bytes);
  const filename=path.join(folder,'.mutable','mutable.db');
  const db=new Database(filename),audit=new Database(path.join(folder,'.mutable','audit.db'));
  try{
    migrate(db,'mutable',{fresh:true,vaultGuid:cabinet,steps:migrations.mutable.slice(0,-1)});migrate(audit,'audit',{fresh:true,vaultGuid:cabinet});
    const projected=projectAdmittedStandoff(image,cabinet,new Map([['text',9]]),true);
    db.prepare('INSERT INTO NativeStandoffSource(document,path,generation,title,rangeOmissions,root,revision,profile,wireSchema) VALUES(?,?,?,?,?,?,?,?,?)').run(image.owner,'Legacy.ink',token,null,0,image.root,image.rev,1,image.schema);
    db.prepare('INSERT INTO NativeBlock(document,block,type,descriptor,descriptorInput,contextInput,textHash,scalarLength,postingHash) VALUES(?,?,?,?,?,?,?,?,?)').run(image.owner,'text','core/text@1','{}','descriptor','context','hash',9,'posting');
    db.prepare('INSERT INTO NativeTextPage VALUES(?,?,?,?)').run(image.owner,'text',0,'e\u0301 linked');
    for(const row of projected.rows)db.prepare('INSERT INTO NativeStandoffProperty(document,property,typename,sourceOrder,isEntityReference,targetEntityGuid,actorGuid,block,startGap,endGap,original,fingerprint) VALUES(@document,@property,@typename,@sourceOrder,@isEntityReference,@targetEntityGuid,@actorGuid,@block,@startGap,@endGap,@original,@fingerprint)').run({...row,document:image.owner,fingerprint:'fixture'});
    db.prepare('UPDATE NativeCorpusCoverage SET established=1 WHERE singleton=1').run();
  }finally{audit.close();db.close();}
  const stages=[];
  const service=createDesktopFileService([{kind:'cabinet',location:folder}],undefined,{observeNativeIndex:event=>stages.push(event)});
  t.after(async()=>{service.releaseSession();await fs.rm(folder,{recursive:true,force:true});});
  const [choice]=await service({op:'choices'});
  const {id:root}=await service({op:'activate',choice:choice.id,mode:'open'});
  const {ticket}=await service({op:'knowledge-acquire',root,role:'reader'});
  const query=()=>service({op:'knowledge-saved-linked-text',root,ticket,cabinet,query:{kind:'search',term:'é',exact:true,interest:'migration'}});
  const first=await query();assert.equal(first.coverage.state,'partial');assert.equal(first.groups.length,0);
  const recovered=await eventually(async()=>{try{return await query();}catch(error){if(error.code==='changed')return {};throw error;}},v=>v.coverage?.state==='complete');
  assert.equal(recovered.groups[0].count,1);assert.equal(recovered.groups[0].examples[0].generation,token);
  assert.equal(stages.filter(event=>event.stage==='linked-backfill').length,1);
  assert.ok(!stages.some(event=>['file-recovery','enumeration','preparation','publication'].includes(event.stage)));
  console.log(JSON.stringify({scenario:'legacy-linked-backfill',stages,scope:recovered.coverage}));
});

/** Inject failure after actual native/derived writes but before commitment. */
test('one native delta atomically rolls back linked keys and updates only the changed extent',async()=>{
  const {default:Database}=await import('better-sqlite3');
  const {migrate}=await import('../../../src/knowledge-sqlite/schema.mjs');
  const {prepareNativeDocumentDelta}=await import('../host/native-index-projection.mjs');
  const {commitNativeDocumentDelta}=await import('../../../src/knowledge-sqlite/native-block-index.mjs');
  const {mediaServices}=await import('../media/convert.mjs');
  const db=new Database(':memory:');
  try{
    migrate(db,'mutable',{fresh:true});
    const cabinet=randomUUID(),image=newDocument(randomUUID(),'alpha beta'),target=cabinetKnowledgeTarget(cabinet,'entities',randomUUID());
    for(const [id,start,end] of [['a',0,5],['b',6,10]])image.standoff.push({id,type:'mutable/entity-reference@1',meta:{},value:target,segments:[{id:id+'-segment',block:'text',anchor:{kind:'range',start,end}}]});
    const prepare=(token)=>prepareNativeDocumentDelta(db,{image,key:'Atomic.ink',token,cabinet},mediaServices().registry);
    const before=prepare('old');commitNativeDocumentDelta(db,before,()=>{});
    image.blocks.find(x=>x.id==='text').data.text='gamma beta';image.rev++;
    const delta=prepare('new');assert.deepEqual(delta.linked.write,[{property:'a',wordingKey:'gamma'}]);
    let checks=0;
    assert.throws(()=>commitNativeDocumentDelta(db,delta,()=>{if(++checks===2)throw Error('controlled rollback');}),/controlled rollback/);
    const keys=()=>db.prepare('SELECT property,wordingKey FROM NativeLinkedExtent ORDER BY property').all();
    assert.deepEqual(keys(),[{property:'a',wordingKey:'alpha'},{property:'b',wordingKey:'beta'}]);
    assert.equal(db.prepare('SELECT generation FROM NativeStandoffSource').get().generation,'old');
    const committed=commitNativeDocumentDelta(db,delta,()=>{});assert.equal(committed.linkedWrites,1);
    assert.deepEqual(keys(),[{property:'a',wordingKey:'gamma'},{property:'b',wordingKey:'beta'}]);
    assert.equal(db.prepare('SELECT generation FROM NativeStandoffSource').get().generation,'new');
  }finally{db.close();}
});
