// Real Mutable desktop and native storage routers, with a disposable letter and a pending index.
import assert from 'node:assert/strict';
import {createHash, randomUUID} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {paragraphFixture} from './qualify-scrollspace.mjs';

export async function qualify({page,url,root,source,output,newSpace,browser}) {
  const id = randomUUID, edge = b => ({kind:'owned',placementId:id(),target:{kind:'local',blockId:b.id}});
  const letter = JSON.parse(paragraphFixture(await readFile(source), 35));
  const [doc,...paragraphs] = letter.document.blocks;
  delete letter.valueEncoding; // Fixture builds plain authored bags using the v1 legacy reader.
  doc.type='document-block';
  const target = paragraphs[23], waypoint = id(), anchor = id();
  const tabText = {...structuredClone(paragraphs[0]),id:id(),inline:[{kind:'text',text:'Compare the date and place in the closing passage.'}],properties:{}};
  const tab = {type:'sticky-tab-block',id:id(),properties:{metadata:{text:'Reading notes',backgroundColor:'#bdd0bb'}},children:[edge(tabText)]};
  const row = {type:'sticky-tab-row-block',id:id(),properties:{},children:[edge(tab)]};
  doc.children.push(edge(row));
  doc.properties.linkedAnnotations = {[anchor]:{id:anchor,type:'portal/passage'}};
  target.properties.standoffProperties.push({id:id(),annotationId:anchor,type:'portal/passage',start:5,end:22,
    metadata:{researchWaypoints:[waypoint]}});
  letter.document.blocks.push(row,tab,tabText);
  const file='Bologna letter.ink', bytes=Buffer.from(JSON.stringify(letter));
  await writeFile(path.join(root,file),bytes);
  await writeFile(path.join(root,waypoint+'.waypoint'),JSON.stringify({kind:'waypoint',version:1,id:waypoint,
    title:'Bologna passage',description:'',retired:false,target:{kind:'passage',documentId:letter.resourceId,blockId:target.id,anchorId:anchor}}));
  const spaces=['Reading','Comparison'].map(name=>newSpace(name,letter.resourceId,'letters/'+file));
  // Give the source one binding in the fixture directory.
  const {unlink}=await import('node:fs/promises'); await unlink(source);
  for(const s of spaces)await writeFile(path.join(root,s.title+'.scroll'),JSON.stringify(s));
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(new URL('/',url).href,{waitUntil:'domcontentloaded'});
  await page.locator('[data-desktop-application="scrollspace"]').dblclick();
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
  await page.mouse.move(start.x+start.width/2,start.y-86,{steps:12});await page.mouse.up();await frame();
  const partial=await a.evaluate(e=>e.offsetHeight);
  assert(partial<initial-50 && partial>100, JSON.stringify({partial,initial,start,hit:await page.evaluate(r=>document.elementFromPoint(r.x+r.width/2,r.y+5)?.outerHTML.slice(0,240),start),style:await a.getAttribute('style'),state:await a.getAttribute('data-exposure')}));
  await shot('01-partial');
  await switchTo('Comparison');assert.equal(await b.getAttribute('data-exposure'),'full');
  await switchTo('Reading');assert.equal(await a.evaluate(e=>e.offsetHeight),partial);
  await roll.press('Home');await a.locator('.space-local').waitFor({state:'detached'});
  assert.equal(await a.locator('.reactive-standoff-flow').count(),0);
  const tabButton=a.getByRole('button',{name:'Reading notes',exact:true});
  await tabButton.click();await a.getByText('Compare the date and place in the closing passage.').first().waitFor();
  assert.equal(await a.getAttribute('data-exposure'),'furled');await shot('02-furled-tab');
  await a.getByRole('button',{name:'Close document tab'}).click();
  const ribbon=a.getByRole('button',{name:'Follow ribbon · Bologna passage',exact:true});
  await ribbon.click();await page.waitForFunction(()=>document.activeElement?.classList.contains('space-local'));
  const focused=await page.evaluate(()=>({editing:document.activeElement.isContentEditable,selection:window.getSelection().toString()}));
  assert.deepEqual(focused,{editing:false,selection:''});
  const marker=a.locator('[data-block-id="'+target.id+'"]').first();
  await marker.waitFor();
  assert(await marker.evaluate(e=>{const box=e.getBoundingClientRect(),clip=e.closest('.space-local').getBoundingClientRect();return box.bottom>clip.top && box.top<clip.bottom;}));
  await shot('03-ribbon');
  await a.getByRole('button',{name:'Return to preceding reading'}).click();assert.equal(await a.getAttribute('data-exposure'),'furled');
  await action('Apply paperweight');assert(await a.getByRole('button',{name:'Move Scroll'}).isDisabled());
  await roll.press('Enter');assert.equal(await a.evaluate(e=>e.offsetHeight),partial);assert.deepEqual(await pos(),origin);
  await shot('04-weighted');
  await cdp.send('Page.stopScreencast');
  if(frames.length>1)await sharp(frames.map(f=>f[1]),{join:{animated:true}}).webp({quality:72,delay:frames.map((f,i)=>i+1<frames.length?Math.max(20,Math.min(1300,Math.round((frames[i+1][0]-f[0])*1000))):1000)}).toFile(path.join(output,'material-navigation.webp'));
  await switchTo('Comparison');
  const text=b.locator('[data-block-id="'+target.id+'"] .reactive-standoff-flow').first();
  await text.click();await text.press('Home');const original=await text.innerText();
  await page.keyboard.insertText('X');assert.notEqual(await text.innerText(),original);
  await switchTo('Reading');await ribbon.click();await page.waitForFunction(()=>document.activeElement?.classList.contains('space-local'));
  await a.getByRole('button',{name:'Return to preceding reading'}).click();
  await switchTo('Comparison');await text.click();await text.press('Meta+z');assert.equal(await text.innerText(),original);
  await switchTo('Reading');await roll.press('Home');await button('Undo Change surface exposure').click();
  assert.equal(await a.getAttribute('data-exposure'),'partial');await button('Redo Change surface exposure').click();
  assert.equal(await a.getAttribute('data-exposure'),'furled');
  await button('Save options').click();await button('Save Space').click();
  await page.waitForFunction(()=>document.querySelector('.scroll-save-status')?.getAttribute('data-space-dirty')==='false');
  const disk=JSON.parse(await readFile(path.join(root,'Reading.scroll')));
  assert.equal(disk.schemaVersion,9);assert.equal(disk.surfaces[0].id,spaces[0].principalOccurrenceId);
  assert.equal(disk.surfaces[0].weighted,true);assert.equal(disk.surfaces[0].exposure.furled,true);
  await button('Space menu').click();await button('Close Space').click();await open('Reading');
  assert.equal(await a.getAttribute('data-exposure'),'furled');await roll.press('Enter');
  assert.equal(await a.evaluate(e=>e.offsetHeight),partial);
  assert.deepEqual(await readFile(path.join(root,file)),bytes);
  assert.deepEqual(errors,[]);
  await writeFile(path.join(output,'desktop.json'),JSON.stringify({browser:browser.version(),partialHeight:partial,
    fullWindowHeight:initial,space:disk.spaceId,occurrence:disk.surfaces[0].id,exposure:disk.surfaces[0].exposure,
    sourceHash:createHash('sha256').update(bytes).digest('hex'),focus:focused,frames:frames.length,errors},null,2));
}
