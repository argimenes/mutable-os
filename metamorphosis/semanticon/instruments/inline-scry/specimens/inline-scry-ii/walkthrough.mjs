/** One real browser journey for L2-1–5. Use the I host/seed/actual publisher
 * and control only exact native range setup and real HTTP response delivery.
 * Glossary: ../../../../../ontology/glossary.md#term-witness;
 * #concept-cabinet; #term-revision; #term-uncertain-write.
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { createRequire } from 'node:module';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { seedDisposableCabinet,prose } from './seed.mjs';
import { editionProperties } from '../../../../../chrysalis-i/media/vocabulary.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.INLINE_PLAYWRIGHT||'playwright-core');
const out=resolve(process.argv[2]??'.');
await import('./build.mjs');
const scratch=await mkdtemp(join(tmpdir(),'inline-scry-ii-observe-'));
const fixture=await seedDisposableCabinet(scratch);
const file=join(fixture.cabinet,fixture.filename);
const seedBytes=await readFile(file);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const entry=fileURLToPath(new URL('../../../../../chrysalis-i/mutable/server.mjs',import.meta.url));
const server=spawn(process.execPath,['--experimental-strip-types',entry,'--cabinet',fixture.cabinet],
  {env:{...process.env,MUTABLE_PORT:'0',MUTABLE_SETTINGS_DIR:join(scratch,'settings')},stdio:['ignore','pipe','inherit']});
let browser;
const rows=[],requests=[],pageErrors=[],heldResponses=[];
const holds=new Map(),openHolds=new Set(),origins=new Map();
/** Set a controlled observation seam for one real owner response. No mock
 * data, no raw Graph access from the editor. An uncertain simulation drops
 * the genuine committed response rather than manufacturing a success. */
function holdResponse(op,delivery='release'){
  const entered=Promise.withResolvers(),release=Promise.withResolvers();
  const hold={entered,release,delivery};
  holds.set(op,hold);openHolds.add(hold);
  return hold;
}
try{
  const output=createInterface({input:server.stdout});
  const [line]=await once(output,'line');
  const url=line.match(/http:\/\/\S+/)[0];
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--disk-cache-size=1048576','--disable-background-networking']});
  const page=await browser.newPage({viewport:{width:1280,height:950}});
  page.on('pageerror',error=>pageErrors.push(error.message));
  page.on('request',request=>{
    if(request.method()==='POST'&&new URL(request.url()).pathname==='/file'){
      const body=request.postDataJSON();
      let change;
      if(body.op==='knowledge-write'){
        const {id,operationId,expected,fields}=body.change;
        const seen=origins.has(operationId);
        const sameOrigin=seen?origins.get(operationId)===body.origin:undefined;
        if(!seen)origins.set(operationId,body.origin);
        change={id,operationId,expected,fields,retry:seen,sameOrigin};
      }
      // Never retain the opaque participation/launch/ticket credential.
      requests.push({op:body.op,...(change&&{change})});
    }
  });
  await page.route('**/file',async route=>{
    const req=route.request();
    if(req.method()!=='POST')return route.continue();
    const body=req.postDataJSON(),hold=holds.get(body.op);
    if(!hold)return route.continue();
    holds.delete(body.op);
    const response=await route.fetch();
    const result=await response.json();
    const observed={op:body.op,status:response.status(),delivery:hold.delivery,
      outcome:body.op==='knowledge-write'?{id:result.id,name:result.name,target:result.target}:{
        total:result.total,rows:result.rows?.length}};
    heldResponses.push(observed);
    hold.entered.resolve(observed);
    await hold.release.promise;
    openHolds.delete(hold);
    try {
      if(hold.delivery==='drop')await route.abort('failed');
      else await route.fulfill({response});
    }catch(error){observed.deliveryError=String(error.message??error);}
  });
  await page.goto(url);
  await page.waitForFunction(()=>window.inlineScryII?.ready);
  const state=()=>page.evaluate(()=>window.inlineScryII.snapshot());
  const select=async(start,end=start)=>{await page.evaluate(([a,b])=>window.inlineScryII.setSelection(a,b),[start,end]);await page.waitForTimeout(35);};
  const press=key=>page.keyboard.press(key);
  const refMarks=v=>v.properties.filter(p=>p.property.type===editionProperties.entityReference);
  const pageReady=()=>page.waitForFunction(()=>{const a=window.inlineScryII.snapshot().active;return a&&!a.pagePending;});
  const waitCompletion=count=>page.waitForFunction(n=>window.inlineScryII.snapshot().completionReceipts.length>=n,count);
  const waitRecovery=phase=>page.waitForFunction(p=>window.inlineScryII.snapshot().creationRecovery?.phase===p,phase);
  /** Controlled initial range; actual delivered pair keys admit the source. */
  const wrap=async(word,opener='[',last=false,wait=true)=>{
    const v=await state(),i=last?v.text.lastIndexOf(word):v.text.indexOf(word);
    if(i<0)throw Error('Missing fixture phrase '+word);
    await select(i,i+word.length);await page.keyboard.type(opener.repeat(2),{delay:35});
    if(wait)await pageReady();
    return await state();
  };
  const sample=async(label,check)=>{
    await page.waitForTimeout(65);const v=await state();
    let ok;try{ok=Boolean(check(v))&&v.text===v.projected&&!v.errors.length;}catch{ok=false;}
    rows.push({label,ok,observation:v});
    console.log(ok?'PASS':'FAIL',label,v.revision,v.active?.phrase,v.status);
    if(!ok){console.log(JSON.stringify({active:v.active,recovery:v.creationRecovery,revision:v.revision,nativeWriterCount:v.nativeWriterCount,errors:v.errors,projected:v.text===v.projected,status:v.status,writeCount:writes().length}));throw Error('Observation failed: '+label);}
    return v;
  };
  const writes=()=>requests.filter(r=>r.op==='knowledge-write');
  const exactReads=()=>requests.filter(r=>r.op==='knowledge-references').length;
  const sameNative=(a,b)=>a.text===b.text&&a.revision===b.revision&&a.nativeWriterCount===b.nativeWriterCount&&
    JSON.stringify(a.properties)===JSON.stringify(b.properties);
  const initial=await state();
  let before=await wrap('Florentine painter');
  await press('Enter');await waitCompletion(1);
  const square=await sample('L2-1 direct existing square uses admitted qualified candidate',v=>!v.active&&v.revision===initial.revision+1&&
    v.text===prose.replace('Florentine painter','Leonardo da Vinci')&&refMarks(v).length===1&&
    v.completionReceipts[0].entity.id===fixture.painter.id&&v.completionReceipts[0].replacement==='Leonardo da Vinci'&&
    exactReads()===0&&writes().length===0&&v.label===before.label);
  before=await wrap('Florentine painter','(');await select(0);await press('Enter');await waitCompletion(2);
  const round=await sample('L2-1 direct existing round links ACMS with caret elsewhere',v=>v.text===square.text&&v.revision===square.revision+1&&
    v.selection.head.unit===0&&refMarks(v).length===2&&v.completionReceipts[1].entity.id===fixture.painter.id&&
    !v.completionReceipts[1].publication.splice&&exactReads()===0&&writes().length===0);
  // Blank/empty source never creates, even with deliberate force gesture.
  await select(round.text.length);await page.keyboard.type('[[',{delay:35});await press('Enter');await press('Meta+Enter');
  await sample('L2-2 empty source both Enter gestures DN',v=>sameNative(v,round)&&v.active?.phrase===''&&
    v.active.pageStatus==='blank'&&writes().length===0&&v.lastClaim.includes('DN'));
  await press('Escape');
  // Real successful search held at delivery, not fabricated zero-result.
  const searchHold=holdResponse('knowledge-search');
  before=await wrap('Amber Lantern','[',false,false);
  await searchHold.entered.promise;
  await press('Enter');
  await sample('L2-2 pending plain Enter DN before actual page arrival',v=>sameNative(v,round)&&v.active.pageStatus==='pending'&&writes().length===0&&v.lastClaim.includes('DN'));
  searchHold.release.resolve();await pageReady();
  before=await sample('L2-2 actual settled successful total zero',v=>sameNative(v,round)&&v.active.pageStatus==='settled'&&v.active.total===0&&!v.active.nomination&&writes().length===0);
  await page.screenshot({path:join(out,'preview.png'),fullPage:true});
  await press('Enter');await waitCompletion(3);
  const amber=await sample('L2-2 square zero-result Create and Link preserves wording',v=>v.text===round.text&&v.revision===round.revision+1&&
    writes().length===1&&writes()[0].change.fields.name==='Amber Lantern'&&writes()[0].change.expected===null&&
    v.completionReceipts[2].entity.id===writes()[0].change.id&&!v.completionReceipts[2].publication.splice&&
    v.completionReceipts[2].property.segments[0].anchor.start===before.active.start&&v.completionReceipts[2].property.segments[0].anchor.end===before.active.end&&
    v.creationRecovery===null&&!v.active&&exactReads()===0);
  // Existing same-name page, deliberate force creation in the other variant.
  before=await wrap('Leonardo da Vinci','(',true);
  const forceHold=holdResponse('knowledge-write');
  await press('Meta+Enter');await forceHold.entered.promise;
  await press('Meta+Enter');await press('Enter');
  await sample('L2-3 actual same-name creation pending; repeats DN',v=>sameNative(v,amber)&&v.active.pendingSelection&&
    v.creationRecovery?.phase==='pending'&&writes().length===2&&v.active.total===2&&v.lastClaim.includes('DN'));
  forceHold.release.resolve();await waitCompletion(4);
  const forced=await sample('L2-3 Command+Enter creates distinct same-name Entity and round Link',v=>v.text===amber.text&&v.revision===amber.revision+1&&
    writes().length===2&&writes()[1].change.fields.name==='Leonardo da Vinci'&&
    ![fixture.painter.id,fixture.archivist.id].includes(writes()[1].change.id)&&
    v.completionReceipts[3].entity.id===writes()[1].change.id&&v.completionReceipts[3].replacement===null&&
    v.selectionIntents.at(-1).delimiter==='round'&&!v.active&&exactReads()===0);
  // Force creation while a genuine search is still pending. Its actual
  // accepted receipt is then held while the original source is withdrawn.
  const violetSearch=holdResponse('knowledge-search');
  before=await wrap('Violet Compass','[',false,false);
  await violetSearch.entered.promise;
  const pendingForce=await state();
  const violetWrite=holdResponse('knowledge-write');
  await press('Meta+Enter');await violetWrite.entered.promise;
  await sample('L2-4 force creation during pending real search',v=>sameNative(v,forced)&&
    pendingForce.active.pageStatus==='pending'&&v.active.pendingSelection&&v.creationRecovery?.phase==='pending'&&writes().length===3);
  await press('Escape');violetSearch.release.resolve();
  await sample('L2-4 Escape withdraws source without closing editor or cancelling receipt',v=>sameNative(v,forced)&&
    !v.active&&v.creationRecovery?.phase==='pending'&&v.selectionIntents.at(-1).outcome.includes('withdrawn'));
  violetWrite.release.resolve();await waitRecovery('confirmed');
  const recovered=await sample('L2-4 confirmed receipt survives source withdrawal, no stale Link',v=>sameNative(v,forced)&&
    v.creationRecovery.target.id===writes()[2].change.id&&v.completionReceipts.length===4&&!v.active);
  before=await wrap('Violet Compass','(',true);
  await page.getByRole('button',{name:'Link recovered Entity',exact:true}).click();await waitCompletion(5);
  const violet=await sample('L2-4 fresh explicit recovered Link annotates new captured source',v=>v.text===recovered.text&&
    v.revision===recovered.revision+1&&v.completionReceipts[4].entity.id===writes()[2].change.id&&
    v.completionReceipts[4].property.segments[0].anchor.start===before.active.start&&
    v.completionReceipts[4].replacement===null&&!v.creationRecovery&&writes().length===3&&exactReads()===0);
  // Actual host commit; drop its response so the ordinary uncertain path
  // retains the immutable request. Explicit retry must recover that same ID.
  before=await wrap('Silver Sextant','[');
  const uncertain=holdResponse('knowledge-write','drop');await press('Enter');await uncertain.entered.promise;uncertain.release.resolve();
  await waitRecovery('unconfirmed');
  const held=await sample('L2-4 committed host response lost; exact uncertain request retained',v=>sameNative(v,violet)&&
    writes().length===4&&v.creationRecovery.request.id===writes()[3].change.id&&v.creationRecovery.request.operationId===writes()[3].change.operationId&&
    v.completionReceipts.length===5);
  await page.getByRole('button',{name:'Retry submitted creation',exact:true}).click();await waitRecovery('confirmed');
  await sample('L2-4 explicit retry same immutable operation and origin; no automatic Link',v=>sameNative(v,held)&&
    writes().length===5&&writes()[4].change.retry&&writes()[4].change.sameOrigin&&
    writes()[4].change.id===writes()[3].change.id&&writes()[4].change.operationId===writes()[3].change.operationId&&
    v.creationRecovery.target.id===writes()[3].change.id&&v.completionReceipts.length===5&&v.active.pageStatus==='obsolete');
  await page.screenshot({path:join(out,'recovery-preview.png'),fullPage:true});
  await page.getByRole('button',{name:'Link recovered Entity',exact:true}).click();await waitCompletion(6);
  const silver=await sample('L2-4 fresh recovered Link after uncertain retry',v=>v.text===held.text&&v.revision===held.revision+1&&
    v.completionReceipts[5].entity.id===writes()[3].change.id&&!v.creationRecovery&&writes().length===5&&exactReads()===0);
  await press('Meta+z');
  const undone=await sample('L2-5 native Undo only removes newly authored reference',v=>v.text===silver.text&&refMarks(v).length===5&&
    v.revision===silver.revision+1&&!v.active&&writes().length===5);
  await wrap('Silver Sextant');
  await sample('L2-5 explicit actual search after native Undo finds created Entity',v=>sameNative(v,undone)&&
    v.active.total===1&&v.active.nomination===writes()[3].change.id);
  await press('Escape');await press('Meta+Shift+z');
  const redone=await sample('L2-5 native Redo restores same reference, no ACM or Graph write',v=>v.text===silver.text&&
    JSON.stringify(v.properties)===JSON.stringify(silver.properties)&&!v.active&&writes().length===5&&exactReads()===0);
  const unchangedBytes=await readFile(file);
  const searchesBeforeSave=requests.filter(r=>r.op==='knowledge-search').length;
  await sample('L2-5 native work dirty; no implicit Save before explicit file action',v=>hash(unchangedBytes)===hash(seedBytes)&&v.dirty&&v.saveCount===0);
  await page.getByRole('button',{name:'Save .ink',exact:true}).click();
  await page.waitForFunction(()=>window.inlineScryII.snapshot().saveCount===1&&!window.inlineScryII.snapshot().dirty);
  const savedBytes=await readFile(file),saved=JSON.parse(savedBytes);
  const storedReferences=saved.standoff.filter(p=>p.type===editionProperties.entityReference);
  const savedText=saved.blocks.find(b=>b.id===fixture.block).data.text;
  const savedState=await sample('L2-5 actual file Save stores all six qualified references and unchanged create wording',v=>
    saved.owner===v.owner&&savedText===v.text&&storedReferences.length===6&&!v.dirty&&v.saveCount===1&&
    storedReferences.every(p=>p.value.cabinet===fixture.painter.target.cabinet)&&
    !savedText.includes('[[')&&!savedText.includes('((')&&requests.filter(r=>r.op==='knowledge-search').length===searchesBeforeSave&&exactReads()===0);
  await page.getByRole('button',{name:'Reopen saved',exact:true}).click();
  await page.waitForFunction(epoch=>window.inlineScryII.ready&&window.inlineScryII.snapshot().epoch!==epoch,savedState.epoch);
  await sample('L2-5 cold reopen exact native file text and qualified ranges',v=>v.owner===savedState.owner&&
    v.epoch!==savedState.epoch&&v.text===savedState.text&&!v.dirty&&!v.active&&refMarks(v).length===6&&
    JSON.stringify(refMarks(v).map(p=>[p.mark.start,p.mark.end,p.property.value]))===JSON.stringify(refMarks(savedState).map(p=>[p.mark.start,p.mark.end,p.property.value])));
  const otherMutations=requests.filter(r=>/^knowledge-(confirm-reference|commit-claim|standoff-write|inquiry-write)$/.test(r.op));
  if(otherMutations.length||exactReads()||pageErrors.length)throw Error('Unexpected Graph mutation/read or page error');
  await page.screenshot({path:join(out,'linked-preview.png'),fullPage:true});
  await writeFile(join(out,'saved.ink'),savedBytes);
  await writeFile(join(out,'walkthrough.json'),JSON.stringify({browser:await browser.version(),platform:process.platform,headless:true,
    setup:'Actual disposable Cabinet and existing authenticated creator/reader and native lease; controlled range setup and actual HTTP response delay/drop; trusted Chrome gestures.',
    fixture:{owner:fixture.owner,block:fixture.block,seedEntityWrites:fixture.seedEntityWrites,declaredActor:fixture.declaredActor,painter:fixture.painter,archivist:fixture.archivist},
    seedHash:hash(seedBytes),savedHash:hash(savedBytes),heldResponses,requests,otherMutations,pageErrors,rows},null,2));
  console.log('RESULT',rows.length,'/',rows.length,'exact reads',exactReads(),'create/retry writes',writes().length,'other Graph mutations',otherMutations.length,'page errors',pageErrors.length);
}finally{
  for(const hold of openHolds)hold.release.resolve();
  await browser?.close();
  server.kill();
}
