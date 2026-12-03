// Real Mutable desktop and native storage routers, with a disposable letter and a pending index.
import assert from 'node:assert/strict';
import {createHash, randomUUID} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

export async function letterFixture({root,source,newSpace}) {
  const id = randomUUID, edge = b => ({kind:'owned',placementId:id(),target:{kind:'local',blockId:b.id}});
  const originalFile='vaults/imported/documents/michelangelo-letters/1507-01-31-[9d7f3de9].ink';
  const letter=JSON.parse(await readFile(originalFile));
  const doc=letter.document.blocks.find(block=>block.id===letter.document.root.target.blockId);
  delete letter.valueEncoding; // The fixture adds plain authored bags using native v1 admission.
  doc.type='document-block';
  const target=letter.document.blocks.find(block=>block.inline?.some(span=>span.text?.includes('the name of the man in Lucca')));
  const targetText=target.inline.map(span=>span.text??'').join('');
  const quote='the name of the man in Lucca', startAt=targetText.indexOf(quote);
  const waypoint=id(), anchor=id();
  const tabText = {type:'standoff-editor-block',id:id(),inline:[{kind:'text',text:'Compare the Lucca payment with the closing postscript.'}],properties:{}};
  const tab = {type:'sticky-tab-block',id:id(),properties:{metadata:{text:'Reading notes',backgroundColor:'#bdd0bb'}},children:[edge(tabText)]};
  const row = {type:'sticky-tab-row-block',id:id(),properties:{},children:[edge(tab)]};
  doc.children.push(edge(row));
  doc.properties.linkedAnnotations = {[anchor]:{id:anchor,type:'portal/passage'}};
  target.properties.standoffProperties.push({id:id(),annotationId:anchor,type:'portal/passage',start:startAt,end:startAt+quote.length-1,
    metadata:{researchWaypoints:[waypoint]}});
  letter.document.blocks.push(row,tab,tabText);
  const file='Rome letter.ink', bytes=Buffer.from(JSON.stringify(letter));
  await writeFile(path.join(root,file),bytes);
  await writeFile(path.join(root,waypoint+'.waypoint'),JSON.stringify({kind:'waypoint',version:1,id:waypoint,
    title:'Lucca payment',description:'',retired:false,target:{kind:'passage',documentId:letter.resourceId,blockId:target.id,anchorId:anchor}}));
  const spaces=['Reading','Comparison'].map(name=>newSpace(name,letter.resourceId,'letters/'+file));
  const tether={id:id(),a:{binding:'occurrence',occurrenceId:spaces[0].principalOccurrenceId},
    b:{binding:'logical',target:{kind:'passage',documentId:letter.resourceId,blockId:target.id,anchorId:anchor}},
    style:{colour:'#566b74',stroke:'solid',width:2,routing:'curved',marker:'none',font:'system-ui',
      fontSize:14,textColour:'#30434a',align:'middle'},position:0.5,visible:true,label:''};
  spaces[0].schemaVersion=4;spaces[0].tethers=[tether];
  // Give the source one binding in the fixture directory.
  const {unlink}=await import('node:fs/promises'); await unlink(source);
  for (const s of spaces) { s.surfaces[0].x=240; s.surfaces[0].y=92; }
  for(const s of spaces)await writeFile(path.join(root,s.title+'.scroll'),JSON.stringify(s));
  return {spaces,target,quote,tether,bytes,file,originalFile};
}

export async function qualify({page,url,root,source,output,newSpace,browser}) {
  const {spaces,target,quote,tether,bytes,file,originalFile}=await letterFixture({root,source,newSpace});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(new URL('/',url).href,{waitUntil:'domcontentloaded'});
  await page.locator('[data-desktop-application="scrollspace"]').dblclick({timeout:90000});
  const shell=page.getByLabel('Scroll application',{exact:true}), button=name=>shell.getByRole('button',{name,exact:true});
  await button('Begin exploring').click();
  const maximize=page.getByRole('button',{name:'Maximize window',exact:true});
  if(await maximize.count())await maximize.first().click();
  const open=async name=>{
    await button('Library').click();await shell.getByRole('button',{name:new RegExp(name+'\\.scroll')}).first().click();
    await sheet(name).waitFor();
  };
  const sheet=name=>shell.locator('.space-sheet[data-occurrence="'+spaces.find(s=>s.title===name).principalOccurrenceId+'"]');
  const a=sheet('Reading'),b=sheet('Comparison'),roll=a.locator('.material-roll');
  const action=async(name)=>{await a.getByRole('button',{name:'Surface actions',exact:true}).click();await button(name).click();};
  const switchTo=async name=>{
    await button('Space menu').click();
    await shell.getByLabel('Open Space tabs').selectOption(spaces.find(s=>s.title===name).spaceId);
    await sheet(name).waitFor();
  };
  const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const shot=async name=>{await frame();await page.screenshot({path:path.join(output,name+'.png')});};
  await open('Comparison');await b.locator('.reactive-standoff-flow').first().waitFor();
  await open('Reading');await a.locator('.reactive-standoff-flow').first().waitFor();
  await action('Expose a reading window');
  const cdp=await page.context().newCDPSession(page),frames=[];
  cdp.on('Page.screencastFrame',f=>{void cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});if(frames.length<200)frames.push([f.metadata.timestamp,Buffer.from(f.data,'base64')]);});
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:80,maxWidth:960,maxHeight:620,everyNthFrame:2});
  await roll.scrollIntoViewIfNeeded();await frame();
  const start=await roll.boundingBox(), pos=()=>a.evaluate(e=>[e.style.left,e.style.top]);
  const origin=await pos(), initial=await a.evaluate(e=>e.offsetHeight);
  await page.mouse.move(start.x+start.width/2,start.y+5);await page.mouse.down();
  await page.mouse.move(start.x+start.width/2,start.y-86,{steps:12});await frame();assert(await a.evaluate(e=>e.hasAttribute('data-exposing')));await page.mouse.up();await frame();
  const partial=await a.evaluate(e=>e.offsetHeight);
  assert(partial<initial-50 && partial>100, JSON.stringify({partial,initial,start,hit:await page.evaluate(r=>document.elementFromPoint(r.x+r.width/2,r.y+5)?.outerHTML.slice(0,240),start),style:await a.getAttribute('style'),state:await a.getAttribute('data-exposure')}));
  await shot('01-partial');
  await button('Zoom in').click();assert.equal(await a.evaluate(e=>e.offsetHeight),partial);
  await button('Zoom out').click();assert.equal(await a.evaluate(e=>e.offsetHeight),partial);
  const edgeBox=await roll.boundingBox();
  await page.mouse.move(edgeBox.x+edgeBox.width/2,edgeBox.y+5);await page.mouse.down();
  await page.mouse.move(edgeBox.x+edgeBox.width/2,edgeBox.y-40,{steps:4});await frame();
  await page.keyboard.press('Escape');await page.mouse.up();await frame();
  assert.equal(await a.evaluate(e=>e.offsetHeight),partial);
  await button('Undo Change surface exposure').click();assert.equal(await a.evaluate(e=>e.offsetHeight),initial);
  await button('Redo Change surface exposure').click();assert.equal(await a.evaluate(e=>e.offsetHeight),partial);
  const local=a.locator('.space-local');
  const readingOffset=await local.evaluate(e=>{e.scrollTop=174;return e.scrollTop;});await frame();
  assert(readingOffset>0);
  const settledReading=async()=>{
    await a.locator('.reactive-standoff-flow').first().waitFor();
    await page.waitForFunction(offset=>document.querySelector('.space-sheet .space-local')?.scrollTop===offset,readingOffset);
  };
  assert(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches));
  await switchTo('Comparison');assert.equal(await b.getAttribute('data-exposure'),'full');
  await switchTo('Reading');await settledReading();assert.equal(await a.evaluate(e=>e.offsetHeight),partial);
  await roll.press('Home');await a.locator('.space-local').waitFor({state:'detached'});
  assert.equal(await a.locator('.reactive-standoff-flow').count(),0);
  await shell.locator('[data-tether-id="'+tether.id+'"] circle title').filter({hasText:'Concealed passage'}).waitFor({state:'attached'});
  const tabButton=a.getByRole('button',{name:'Reading notes',exact:true});
  await tabButton.click();await a.getByText('Compare the Lucca payment with the closing postscript.').first().waitFor();
  assert.equal(await a.getAttribute('data-exposure'),'furled');await shot('02-furled-tab');
  await a.getByRole('button',{name:'Close document tab'}).click();
  const ribbon=a.getByRole('button',{name:'Follow ribbon · Lucca payment',exact:true});
  await ribbon.click();await page.waitForFunction(()=>document.activeElement?.classList.contains('space-local'));
  const focused=await page.evaluate(()=>({editing:document.activeElement.isContentEditable,selection:window.getSelection().toString()}));
  assert.deepEqual(focused,{editing:false,selection:''});
  const marker=a.locator('[data-block-id="'+target.id+'"]').first();
  await marker.waitFor();
  assert(await marker.evaluate(e=>{const box=e.getBoundingClientRect(),clip=e.closest('.space-local').getBoundingClientRect();return box.bottom>clip.top && box.top<clip.bottom;}));
  await marker.locator('svg path[fill="#e4ba61"]').first().waitFor({state:'attached'});
  await shot('03-ribbon');
  await a.getByRole('button',{name:'Return to preceding reading'}).click();assert.equal(await a.getAttribute('data-exposure'),'furled');
  await action('Apply paperweight');assert(await a.getByRole('button',{name:'Move Scroll'}).isDisabled());
  await roll.press('Enter');assert.equal(await a.evaluate(e=>e.offsetHeight),partial);assert.deepEqual(await pos(),origin);
  await settledReading();
  await shot('04-weighted');
  await cdp.send('Page.stopScreencast');
  if(frames.length>1)await sharp(frames.map(f=>f[1]),{join:{animated:true}}).webp({quality:72,delay:frames.map((f,i)=>i+1<frames.length?Math.max(20,Math.min(1300,Math.round((frames[i+1][0]-f[0])*1000))):1000)}).toFile(path.join(output,'material-navigation.webp'));
  const weightedFlow=a.locator('.reactive-standoff-flow').first(), beforeWeightEdit=await weightedFlow.innerText();
  await weightedFlow.click();await page.keyboard.insertText('W');
  assert.notEqual(await weightedFlow.innerText(),beforeWeightEdit);
  await weightedFlow.press('Meta+z');assert.equal(await weightedFlow.innerText(),beforeWeightEdit);
  assert.deepEqual(await pos(),origin);
  await local.evaluate((e,offset)=>{e.scrollTop=offset;},readingOffset);await frame();
  await switchTo('Comparison');
  const text=b.locator('[data-block-id="'+target.id+'"] .reactive-standoff-flow').first();
  await text.click();await text.press('Home');const original=await text.innerText();
  await cdp.send('Input.imeSetComposition',{text:'文',selectionStart:1,selectionEnd:1});
  // Exercise the material command while the composition still owns the input.
  await b.locator('.material-roll').evaluate(el=>el.click());
  assert.equal(await b.getAttribute('data-exposure'),'full');
  await cdp.send('Input.imeSetComposition',{text:'',selectionStart:0,selectionEnd:0});await frame();
  assert.equal(await text.innerText(),original);
  const inside=await text.evaluate((el,phrase)=>{
    const offset=el.textContent.indexOf(phrase);
    if(offset<0)throw new Error('Missing historical passage');
    let index=offset+5;
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    for(let n=walker.nextNode();n;n=walker.nextNode()){
      if(index<n.length){
        const range=document.createRange();range.setStart(n,index);range.setEnd(n,index+1);
        const box=range.getBoundingClientRect();
        return {x:box.x+box.width/4,y:box.y+box.height/2};
      }
      index-=n.length;
    }
    throw new Error('Passage has no rendered text');
  },quote);
  await page.mouse.click(inside.x,inside.y);await page.keyboard.insertText('X');
  const edited=await text.innerText(), editAt=edited.indexOf('X',original.indexOf(quote));
  assert(editAt>original.indexOf(quote) && editAt<original.indexOf(quote)+quote.length);
  assert.equal(edited.slice(0,editAt)+edited.slice(editAt+1),original);
  await switchTo('Reading');await settledReading();await ribbon.click();await page.waitForFunction(()=>document.activeElement?.classList.contains('space-local'));
  await marker.locator('svg path[fill="#e4ba61"]').first().waitFor({state:'attached'});
  assert((await marker.innerText()).includes(edited.trim()));
  await a.getByRole('button',{name:'Return to preceding reading'}).click();
  await settledReading();await switchTo('Comparison');await text.click();await text.press('Meta+z');assert.equal(await text.innerText(),original);
  await switchTo('Reading');await settledReading();await roll.press('Home');await button('Undo Change surface exposure').click();
  assert.equal(await a.getAttribute('data-exposure'),'partial');await button('Redo Change surface exposure').click();
  assert.equal(await a.getAttribute('data-exposure'),'furled');
  await button('Save options').click();await button('Save Space').click();
  await page.waitForFunction(()=>document.querySelector('.scroll-save-status')?.getAttribute('data-space-dirty')==='false');
  const disk=JSON.parse(await readFile(path.join(root,'Reading.scroll')));
  assert.deepEqual(disk.tethers,[tether]);
  assert.equal(disk.schemaVersion,9);assert.equal(disk.surfaces[0].id,spaces[0].principalOccurrenceId);
  assert.equal(disk.surfaces[0].weighted,true);assert.equal(disk.surfaces[0].exposure.furled,true);
  assert.equal(disk.surfaces[0].exposure.open.offset,readingOffset,'saved resting state');
  await button('Space menu').click();await button('Close Space').click();await open('Reading');
  assert.equal(await a.getAttribute('data-exposure'),'furled');await roll.press('Enter');
  assert.equal(await a.evaluate(e=>e.offsetHeight),partial);
  await a.locator('.reactive-standoff-flow').first().waitFor();await page.waitForFunction(offset=>document.querySelector('.space-sheet .space-local')?.scrollTop===offset,readingOffset);
  const portable=await page.evaluate(async manifest=>{
    const {writePortable,readPortable}=await import('/src/features/scrollspace/portable-space.ts');
    const dir=await navigator.storage.getDirectory(),handle=await dir.getFileHandle('Study.scroll',{create:true});
    const picker=window.showSaveFilePicker;
    window.showSaveFilePicker=async()=>handle;
    try {
      const binding=await writePortable(manifest,handle.name);
      const read=await readPortable(await handle.getFile(),handle);
      return {manifest:read.manifest,hashVerified:read.binding.hash===binding.hash};
    } finally {window.showSaveFilePicker=picker;}
  },disk);
  assert.deepEqual(portable,{manifest:disk,hashVerified:true});
  assert.deepEqual(await readFile(path.join(root,file)),bytes);
  assert.deepEqual(errors,[]);
  await writeFile(path.join(output,'desktop.json'),JSON.stringify({browser:browser.version(),partialHeight:partial,
    fullWindowHeight:initial,space:disk.spaceId,occurrence:disk.surfaces[0].id,exposure:disk.surfaces[0].exposure,
    historicalSource:originalFile,quote,sourceHash:createHash('sha256').update(bytes).digest('hex'),focus:focused,frames:frames.length,readingOffset,portableHashVerified:portable.hashVerified,imeCancelled:true,weightedEditUndone:true,ribbonResolvedAfterPassageEdit:true,errors},null,2));
}

// Compare confirmation methods at the same first editable sheet, and count
// reads on either side of confirmation. Playwright layout checks run separately.
export async function qualifyAcquisitionReads({browser,url,output}) {
  const results=[];
  for (const method of ['Enter','Add selected']) {
    const context=await browser.newContext({viewport:{width:1460,height:950}});
    try {
      const page=await context.newPage();
      await page.addInitScript(()=>{
        const read=Element.prototype.getBoundingClientRect;
        window.layoutLedger={};
        Element.prototype.getBoundingClientRect=function(...args){
          const key=this.closest('.space-sheet')?'paper':this.closest('.scroll-file-browser,[role=dialog]')?'picker':'desktop';
          const bucket=window.layoutLedger;
          bucket[key]=(bucket[key]||0)+1;
          return read.apply(this,args);
        };
      });
      await page.goto(new URL('/',url).href,{waitUntil:'domcontentloaded'});
      const desktop=page.locator('[data-desktop-application=scrollspace]');
      await desktop.dblclick({timeout:90000});
      const shell=page.getByLabel('Scroll application',{exact:true}),button=name=>shell.getByRole('button',{name,exact:true});
      await button('Begin exploring').click();
      const finder=button('Search files').first();
      await finder.waitFor();
      await page.evaluate(()=>{window.layoutLedger={};});
      await finder.evaluate(el=>el.click());
      const field=shell.getByRole('searchbox');
      await shell.getByLabel('Scope').selectOption('descendants');
      await field.fill('Rome letter');
      const row=shell.locator('.scroll-file-row').filter({hasText:'Rome letter.ink'}).first();
      await row.press('Space');
      const search=await page.evaluate(()=>{const prior=window.layoutLedger;window.layoutLedger={};return prior;});
      if(method==='Enter')await row.press('Enter');else await button(method).evaluate(el=>el.click());
      await shell.locator('.space-sheet .reactive-standoff-flow').first().waitFor();
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      results.push({method,search,...await page.evaluate(()=>({confirmation:window.layoutLedger,
        flows:document.querySelectorAll('.space-sheet .reactive-standoff-flow').length}))});
    } finally {await context.close();}
  }
  assert.equal(results[0].flows,results[1].flows);
  await writeFile(path.join(output,'acquisition-layout.json'),JSON.stringify(results,null,2)+'\n');
}
