/** L1-1–5 exploratory actual browser/owner journey. The actual Scry II
 * fixture seed and existing host supply independent read and writer ports.
 * Controlled source positioning and one held real HTTP reader response
 * are distinguished from actual browser input and native installations.
 * Glossary: ../../../../../ontology/glossary.md#term-revision (owner publication);
 * #term-witness (observed execution); #concept-cabinet (disposable store).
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
const scratch=await mkdtemp(join(tmpdir(),'inline-scry-i-observe-'));
const fixture=await seedDisposableCabinet(scratch);
const file=join(fixture.cabinet,fixture.filename);
const seedBytes=await readFile(file);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const entry=fileURLToPath(new URL('../../../../../chrysalis-i/mutable/server.mjs',import.meta.url));
const server=spawn(process.execPath,['--experimental-strip-types',entry,'--cabinet',fixture.cabinet],
  {env:{...process.env,MUTABLE_PORT:'0',MUTABLE_SETTINGS_DIR:join(scratch,'settings')},stdio:['ignore','pipe','inherit']});
let browser;
const rows=[],requests=[],pageErrors=[],heldObservation=[];
let holdNext=false,held,releaseHold;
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
      requests.push({op:body.op,...(body.op==='knowledge-search'?{query:body.query}:{})});
    }
  });
  // Fetch the actual current reference response from the native host and
  // delay only its delivery to the browser. No substitute Entity data.
  await page.route('**/file',async route=>{
    const req=route.request();
    if(req.method()==='POST'&&req.postDataJSON().op==='knowledge-references'&&holdNext){
      holdNext=false;
      const response=await route.fetch();
      const observed={op:'knowledge-references',status:response.status(),body:await response.json()};
      heldObservation.push(observed);
      held.resolve();
      await new Promise(resolve=>{releaseHold=resolve;});
      try{await route.fulfill({response});}catch(error){observed.delivery=String(error.message??error);}
      return;
    }
    await route.continue();
  });
  await page.goto(url);
  await page.waitForFunction(()=>window.inlineScryI?.ready);
  const state=()=>page.evaluate(()=>window.inlineScryI.snapshot());
  const select=async(start,end=start)=>{await page.evaluate(([a,b])=>window.inlineScryI.setSelection(a,b),[start,end]);await page.waitForTimeout(35);};
  const press=key=>page.keyboard.press(key);
  const refMarks=v=>v.properties.filter(p=>p.property.type===editionProperties.entityReference);
  const formatMarks=v=>v.properties.filter(p=>p.property.type!==editionProperties.entityReference);
  const pageReady=()=>page.waitForFunction(()=>{const a=window.inlineScryI.snapshot().active;return a&&!a.pagePending;});
  // The exact range setter is setup; pair admission and every action are actual keys.
  const wrap=async(word,opener='[',last=false)=>{
    const v=await state(),i=last?v.text.lastIndexOf(word):v.text.indexOf(word);
    if(i<0)throw Error('Missing fixture phrase '+word);
    await select(i,i+word.length);await page.keyboard.type(opener.repeat(2),{delay:35});
    await pageReady();
    return await state();
  };
  const waitCompletion=count=>page.waitForFunction(n=>window.inlineScryI.snapshot().completionReceipts.length>=n,count);
  const sample=async(label,check)=>{
    await page.waitForTimeout(65);const v=await state();
    let ok;try{ok=Boolean(check(v))&&v.text===v.projected&&!v.errors.length;}catch{ok=false;}
    rows.push({label,ok,observation:v});
    console.log(ok?'PASS':'FAIL',label,v.revision,v.active?.phrase,v.status);
    if(!ok)throw Error('Observation failed: '+label);
    return v;
  };
  const sameNative=(a,b)=>a.text===b.text&&a.revision===b.revision&&a.dirty===b.dirty&&
    JSON.stringify(a.properties)===JSON.stringify(b.properties)&&a.nativeWriterCount===b.nativeWriterCount;
  const initial=await state();
  let before=await wrap('Leonardo');
  await sample('L1-1 actual page and distinct same-name qualified records',v=>sameNative(v,initial)&&v.active.total===12&&
    v.active.matches.length===10&&v.active.matches.filter(r=>r.name==='Leonardo da Vinci').length===2&&
    v.active.matches.some(r=>r.id===fixture.painter.id)&&v.active.matches.some(r=>r.id===fixture.archivist.id)&&
    v.active.nomination===v.active.matches[0].id&&v.selectionIntents.length===0);
  await press('Control+ArrowRight');await pageReady();
  await sample('L1-1 owner continuation second page',v=>sameNative(v,initial)&&v.active.page===1&&v.active.matches.length===2);
  await press('Control+ArrowLeft');await pageReady();
  await press('Control+Shift+8');
  await sample('L1-1 folded-only case gesture unavailable',v=>sameNative(v,initial)&&v.active.page===0&&v.lastClaim.includes('DN')&&v.status.includes('unavailable'));
  await press('Escape');
  before=await wrap('Florentine painter');
  await sample('L1-1 actual alias lookup nominates qualified painter',v=>sameNative(v,initial)&&v.active.total===1&&
    v.active.nomination===fixture.painter.id&&v.active.matches[0].target.cabinet===fixture.painter.target.cabinet&&v.selectionIntents.length===0);
  await page.screenshot({path:join(out,'preview.png'),fullPage:true});
  await press('Enter');await waitCompletion(1);
  const square=await sample('L1-2 square atomic replacement and exact qualified Property',v=>
    !v.active&&v.label===before.label&&v.revision===before.revision+1&&v.nativeWriterCount===1&&
    v.text===prose.replace('Florentine painter','Leonardo da Vinci')&&refMarks(v).length===1&&
    refMarks(v)[0].property.value.id===fixture.painter.id&&refMarks(v)[0].mark.start===before.active.start&&
    refMarks(v)[0].mark.end===before.active.start+'Leonardo da Vinci'.length&&
    v.completionReceipts[0].receipt.changed&&v.completionReceipts[0].publication.splice.inserted==='Leonardo da Vinci'&&
    formatMarks(v).every((p,i)=>p.property.id===formatMarks(before)[i].property.id)&&
    formatMarks(v)[0].mark.end===formatMarks(before)[0].mark.end-1&&formatMarks(v)[1].mark.start===formatMarks(before)[1].mark.start-1);
  await press('Meta+z');await sample('L1-2 one native Undo restores source and removes reference',v=>
    v.text===before.text&&refMarks(v).length===0&&v.revision===square.revision+1&&v.nativeWriterCount===2&&!v.active&&
    JSON.stringify(v.properties)===JSON.stringify(before.properties));
  await press('Meta+Shift+z');await sample('L1-2 native Redo restores same Property and wording',v=>
    v.text===square.text&&JSON.stringify(v.properties)===JSON.stringify(square.properties)&&v.nativeWriterCount===3&&!v.active);
  before=await wrap('Florentine painter','(');
  await select(0);
  await press('Enter');await waitCompletion(2);
  const round=await sample('L1-3 round links ACMS with caret elsewhere and unchanged text',v=>
    v.text===before.text&&v.revision===before.revision+1&&v.nativeWriterCount===4&&!v.active&&v.label===before.label&&
    refMarks(v).length===2&&refMarks(v).some(p=>p.mark.start===before.active.start&&p.mark.end===before.active.end&&p.property.value.id===fixture.painter.id)&&
    !v.completionReceipts[1].publication.splice&&v.selection.head.unit===0);
  await press('Meta+z');await sample('L1-3 native Undo reference-only',v=>v.text===round.text&&refMarks(v).length===1&&!v.active&&v.nativeWriterCount===5);
  await press('Meta+Shift+z');await sample('L1-3 native Redo reference-only',v=>v.text===round.text&&JSON.stringify(v.properties)===JSON.stringify(round.properties)&&v.nativeWriterCount===6);
  before=await wrap('Leonardo da Vinci','[',true);
  await page.locator('.candidate').filter({hasText:'Florentine painter and inventor'}).click();
  // Hold the actual exact reference read after its response. A changed range
  // must withdraw its original Selection; current query may recover.
  const promise=Promise.withResolvers();held=promise;holdNext=true;
  await press('Enter');await Promise.race([promise.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error('Actual reference response not held')),12000))]);
  await press('Enter');
  const pending=await sample('L1-4 actual reference response held, duplicate Enter DN',v=>sameNative(v,before)&&
    v.active.pendingSelection&&v.selectionIntents.length===3&&v.lastClaim.includes('DN'));
  await press('Shift+ArrowRight');await pageReady();await press('Shift+ArrowLeft');await pageReady();
  releaseHold?.();
  await sample('L1-4 A-to-B-to-A source extent withdraws old Selection, no writer',v=>
    sameNative(v,pending)&&v.active.phrase==='Leonardo da Vinci'&&v.active.rangeIntent===2&&
    !v.active.pendingSelection&&v.completionReceipts.length===2&&v.selectionIntents[2].outcome.includes('withdrawn'));
  await page.locator('.candidate').filter({hasText:'Florentine painter and inventor'}).click();
  await press('Enter');await waitCompletion(3);
  const equal=await sample('L1-4 fresh Selection succeeds; equal square annotation-only',v=>
    v.text===before.text&&v.nativeWriterCount===7&&v.completionReceipts.length===3&&refMarks(v).length===3&&
    v.completionReceipts[2].replacement===null&&!v.completionReceipts[2].publication.splice&&!v.active);
  await wrap('remarkable');await press('Enter');await sample('L1 control no-match Enter DN',v=>sameNative(v,equal)&&v.active.total===0&&v.lastClaim.includes('DN'));
  const outsideBefore=await state();
  await select(0);await page.keyboard.type('X');
  await sample('L1 control ordinary outside edit keeps actual reader query',v=>v.text==='X'+outsideBefore.text&&
    v.active.phrase===outsideBefore.active.phrase&&v.active.pageGeneration===outsideBefore.active.pageGeneration&&
    v.graphRequests['knowledge-search']===outsideBefore.graphRequests['knowledge-search']);
  await press('Meta+z');
  await sample('L1 control native replay rebases live effect through leased History observation',v=>v.text===outsideBefore.text&&
    v.active?.phrase===outsideBefore.active.phrase&&v.active.pageGeneration===outsideBefore.active.pageGeneration&&
    v.graphRequests['knowledge-search']===outsideBefore.graphRequests['knowledge-search']&&v.provenance.includes('retained'));
  await press('Escape');
  const unchangedBytes=await readFile(file);
  await sample('L1-5 linked native work remains dirty until explicit Save',v=>hash(unchangedBytes)===hash(seedBytes)&&v.dirty&&v.saveCount===0);
  await page.getByRole('button',{name:'Save .ink',exact:true}).click();
  await page.waitForFunction(()=>window.inlineScryI.snapshot().saveCount===1&&!window.inlineScryI.snapshot().dirty);
  const savedBytes=await readFile(file),saved=JSON.parse(savedBytes);
  const storedReferences=saved.standoff.filter(p=>p.type===editionProperties.entityReference);
  const savedText=saved.blocks.find(b=>b.id===fixture.block).data.text;
  const savedState=await sample('L1-5 acknowledged actual native file Save',v=>saved.owner===v.owner&&savedText===v.text&&
    storedReferences.length===3&&storedReferences.every(p=>p.value.id===fixture.painter.id&&p.value.cabinet===fixture.painter.target.cabinet)&&
    !v.dirty&&v.saveCount===1&&!savedText.includes('[[')&&!savedText.includes('(('));
  await page.getByRole('button',{name:'Reopen saved',exact:true}).click();
  await page.waitForFunction(epoch=>window.inlineScryI.ready&&window.inlineScryI.snapshot().epoch!==epoch,savedState.epoch);
  await sample('L1-5 cold reopen exact stored owner text and ranges',v=>v.owner===savedState.owner&&v.epoch!==savedState.epoch&&v.text===savedState.text&&
    !v.dirty&&!v.active&&refMarks(v).length===3&&
    JSON.stringify(refMarks(v).map(p=>[p.mark.start,p.mark.end,p.property.value]))===JSON.stringify(refMarks(savedState).map(p=>[p.mark.start,p.mark.end,p.property.value])));
  const mutations=requests.filter(r=>/^knowledge-(write|confirm-reference|commit-claim|standoff-write|inquiry-write)$/.test(r.op));
  if(mutations.length)throw Error('Unexpected Graph mutation');
  if(pageErrors.length)throw Error('Browser page errors: '+pageErrors.join(', '));
  await page.screenshot({path:join(out,'linked-preview.png'),fullPage:true});
  await writeFile(join(out,'saved.ink'),savedBytes);
  await writeFile(join(out,'walkthrough.json'),JSON.stringify({browser:await browser.version(),platform:process.platform,headless:true,
    setup:'Actual disposable Cabinet and registered Graph/Document Gateways. Controlled range setup and one held real response; main gestures trusted Chrome keyboard/pointer.',
    fixture:{owner:fixture.owner,block:fixture.block,seedEntityWrites:fixture.seedEntityWrites,painter:fixture.painter,archivist:fixture.archivist},
    seedHash:hash(seedBytes),savedHash:hash(savedBytes),heldObservation,requests,graphMutations:mutations,pageErrors,rows},null,2));
  console.log('RESULT',rows.length,'/',rows.length,'Graph mutations 0; native owner errors 0; page errors 0');
}finally{
  releaseHold?.();await browser?.close();
  server.kill();
}
