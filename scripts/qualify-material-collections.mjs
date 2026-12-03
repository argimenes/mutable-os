// Exercise the installed Scroll desktop with the production storage adapters.
import assert from 'node:assert/strict';
import {readFile,writeFile,copyFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {letterFixture} from './qualify-material-exposure.mjs';

export async function qualify({page,url,root,source,output,newSpace,browser}) {
  const {spaces,target,tether,bytes,file}=await letterFixture({root,source,newSpace});
  const study=spaces[0], first=study.surfaces[0], dir='vaults/imported/documents/michelangelo-letters';
  const names=(await readdir(dir)).filter(n=>n.startsWith('1507-') && n.endsWith('.ink') && !n.includes('footnote') && !n.startsWith('1507-01-31')).slice(0,2);
  for(const [i,name] of names.entries()){
    const text=await readFile(path.join(dir,name));
    const filename=name.substring(0,10)+' letter.ink', id='letter-'+i, ref='source-'+i;
    await copyFile(path.join(dir,name),path.join(root,filename));
    study.resources.push({kind:'document',ref,resourceId:JSON.parse(text).resourceId,locationHint:'letters/'+filename});
    study.surfaces.push({...first,id,ref,x:1050+i*900,y:92,z:i+1});
  }
  tether.a={binding:'occurrence',occurrenceId:study.surfaces[1].id};
  tether.b.preferredOccurrenceId=first.id;
  await writeFile(path.join(root,'Reading.scroll'),JSON.stringify(study));
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(new URL('/',url).href,{waitUntil:'domcontentloaded'});
  await page.locator('[data-desktop-application="scrollspace"]').dblclick({timeout:90000});
  const shell=page.getByLabel('Scroll application',{exact:true}), btn=name=>shell.getByRole('button',{name,exact:true});
  await btn('Begin exploring').click();
  const max=page.getByRole('button',{name:'Maximize window',exact:true});if(await max.count())await max.first().click();
  async function open(name){await btn('Library').click();await shell.getByRole('button',{name:new RegExp(name+'\\.scroll')}).first().click();}
  const paper=id=>shell.locator('.space-sheet[data-occurrence="'+id+'"]');
  const sheet=paper(first.id),binding=shell.getByRole('navigation',{name:'Material collection'}),dialog=shell.getByRole('dialog',{name:'Arrange collection'});
  const flow='.reactive-standoff-flow',frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const action=async name=>{await sheet.getByRole('button',{name:'Surface actions'}).click();await btn(name).click();};
  await open('Comparison');await paper(spaces[1].principalOccurrenceId).locator(flow).first().waitFor();
  await open('Reading');await sheet.locator(flow).first().waitFor();
  await action('Expose a reading window');
  await action('Create Stack…');await dialog.getByRole('button',{name:'Cancel'}).click();
  assert.equal(await binding.count(),0);
  const cdp=await page.context().newCDPSession(page),frames=[];
  cdp.on('Page.screencastFrame',f=>{void cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});frames.push([f.metadata.timestamp,Buffer.from(f.data,'base64')]);});
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:72,maxWidth:960,maxHeight:620,everyNthFrame:2});
  await action('Create Stack…');await dialog.getByRole('textbox').fill('Bologna correspondence');
  await dialog.getByRole('checkbox').nth(1).check();await dialog.getByRole('button',{name:'Create Stack',exact:true}).click();
  await binding.getByRole('button',{name:'Bologna correspondence'}).click();
  await dialog.getByRole('checkbox').first().check();await dialog.getByRole('button',{name:'Add selected occurrences'}).click();
  const identity=await sheet.getAttribute('data-collection');
  await binding.getByRole('button',{name:'Browse collection members'}).click();
  await page.waitForFunction(()=>{const t=document.querySelector('.collection-peek p')?.textContent;return t && !['Opening preview…','Source unavailable','No opening passage available'].includes(t);});
  await binding.getByRole('button',{name:'Close preview'}).click();
  const move=sheet.getByRole('button',{name:'Move collection'});await move.press('ArrowRight');
  await frame();await page.screenshot({path:path.join(output,'Stack.png')});
  await action('Apply paperweight');
  assert(await move.isDisabled());
  await sheet.getByRole('button',{name:'Follow ribbon · Lucca payment'}).click();
  const paragraph=sheet.locator('[data-block-id="'+target.id+'"] '+flow).first();
  await paragraph.waitFor();await page.waitForFunction(()=>document.activeElement?.classList.contains('space-local'));
  const original=await paragraph.innerText();await paragraph.click();await page.keyboard.insertText('X');
  const edited=await paragraph.innerText();assert.notEqual(edited,original);
  await binding.getByRole('button',{name:'Next member'}).click();
  await paper('letter-0').locator(flow).first().waitFor();assert.equal(await sheet.count(),0);
  assert(await paper('letter-0').getByRole('button',{name:'Move collection'}).isDisabled());
  await shell.locator('[data-tether-id] circle title').filter({hasText:'Dormant collection member'}).first().waitFor({state:'attached'});
  for (const modality of ['Carousel','Flipbook','Rolodex','Stack']){
    await binding.getByLabel('Collection modality').selectOption(modality);await frame();
    assert.equal(await paper('letter-0').getAttribute('data-collection'),identity);
    if(modality!=='Stack')await page.screenshot({path:path.join(output,modality+'.png')});
  }
  await binding.getByRole('button',{name:'Previous member'}).click();
  await paragraph.waitFor();assert.equal(await paragraph.innerText(),edited);
  async function switchTo(space){await btn('Space menu').click();await shell.getByLabel('Open Space tabs').selectOption(space.spaceId);}
  await switchTo(spaces[1]);
  const other=paper(spaces[1].principalOccurrenceId);
  assert.equal(await other.getAttribute('data-exposure'),'full');
  const otherText=other.locator('[data-block-id="'+target.id+'"] '+flow).first();await otherText.waitFor();
  assert.equal(await otherText.innerText(),edited);await otherText.click();await otherText.press('Meta+z');assert.equal(await otherText.innerText(),original);
  await switchTo(study);await binding.waitFor();
  await binding.getByRole('button',{name:'Bologna correspondence'}).click();
  const rows=dialog.locator('li');await rows.nth(2).getByRole('button',{name:/Move earlier/}).click();
  await rows.nth(2).getByRole('button',{name:'Extract'}).click();
  await btn('Undo Extract member').click();await btn('Redo Extract member').click();
  await btn('Save options').click();await btn('Save Space').click();
  await page.waitForFunction(()=>document.querySelector('.scroll-save-status')?.getAttribute('data-space-dirty')==='false');
  const disk=JSON.parse(await readFile(path.join(root,'Reading.scroll')));
  assert.equal(disk.schemaVersion,10);assert.deepEqual(disk.tethers,[tether]);assert.deepEqual(disk.resources,study.resources);
  assert.deepEqual(disk.collections,[{id:identity,title:'Bologna correspondence',modality:'Stack',members:[first.id,'letter-1'],foreground:first.id}]);
  assert(disk.surfaces.find(s=>s.id===first.id).weighted);
  await btn('Space menu').click();await btn('Close Space').click();await open('Reading');await binding.waitFor();
  assert.equal(await sheet.getAttribute('data-collection'),identity);assert.equal(await sheet.getAttribute('data-exposure'),'partial');
  const portable=await page.evaluate(async manifest=>{
    const {writePortable,readPortable}=await import('/src/features/scrollspace/portable-space.ts');
    const dir=await navigator.storage.getDirectory(),handle=await dir.getFileHandle('Letters.scroll',{create:true});
    const prior=window.showSaveFilePicker;window.showSaveFilePicker=async()=>handle;
    try {const binding=await writePortable(manifest,handle.name);const read=await readPortable(await handle.getFile(),handle);
      return {manifest:read.manifest,verified:binding.hash===read.binding.hash};}finally{window.showSaveFilePicker=prior;}
  },disk);
  assert.deepEqual(portable,{manifest:disk,verified:true});
  // Reopen the exported file via the actual application menu, then Save As a
  // second file. Substitute only the native OS choosers.
  await btn('Space menu').click();await btn('Close Space').click();
  await page.evaluate(async()=>{
    const dir=await navigator.storage.getDirectory();
    const original=await dir.getFileHandle('Letters.scroll'), copy=await dir.getFileHandle('Letters copy.scroll',{create:true});
    window.showOpenFilePicker=async()=>[original];window.showSaveFilePicker=async()=>copy;
  });
  if(!await btn('Open Space…').isVisible())await btn('Space menu').click();
  await btn('Open Space…').click();await binding.waitFor();
  await sheet.locator('[data-block-id="'+target.id+'"] svg path[fill="#e4ba61"]').first().waitFor({state:'attached'});
  const savedOffset=await sheet.locator('.space-local').evaluate(el=>{el.scrollTop+=8;return el.scrollTop;});await frame();
  if(!await btn('Save Space as…').isVisible())await btn('Save options').click();
  await btn('Save Space as…').click();
  await page.waitForFunction(async()=>{const dir=await navigator.storage.getDirectory();
    return (await (await dir.getFileHandle('Letters copy.scroll')).getFile()).size>0;});
  const copy=await page.evaluate(async()=>{
    const dir=await navigator.storage.getDirectory();
    const bytes=await (await (await dir.getFileHandle('Letters copy.scroll')).getFile()).text();
    const original=await (await (await dir.getFileHandle('Letters.scroll')).getFile()).text();
    return {original:JSON.parse(original),manifest:JSON.parse(bytes)};
  });
  const expected=structuredClone(disk);
  expected.surfaces.find(s=>s.id===first.id).exposure.open.offset=savedOffset;
  assert.deepEqual(copy,{original:disk,manifest:expected});
  assert.deepEqual(await readFile(path.join(root,file)),bytes);assert.deepEqual(errors,[]);
  await cdp.send('Page.stopScreencast');
  assert(frames.length>1);
  await sharp(frames.map(f=>f[1]),{join:{animated:true}}).webp({quality:72,delay:frames.map((f,i)=>i+1<frames.length?Math.max(20,Math.min(1200,Math.round((frames[i+1][0]-f[0])*1000))):800)}).toFile(path.join(output,'collection-navigation.webp'));
  await writeFile(path.join(output,'desktop.json'),JSON.stringify({browser:browser.version(),letters:names,collection:disk.collections[0],
    frames:frames.length,sharedEditObserved:true,undoRestoredSource:true,dormantTether:true,paperweight:true,portableVerified:true,portableMenuSaveAs:true,errors},null,2));
}
