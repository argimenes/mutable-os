/** Q1. Exercise one disposable born-digital publication in the real Desktop.
 * --serve keeps a separate specimen open for authorial play.
 * Glossary. [Cabinet](../../../ontology/glossary.md#concept-cabinet) is the local scope.
 * [Scalar gaps](../../../ontology/glossary.md#term-text-gap) count Unicode scalars
 * from zero within one native passage. Never derive expected offsets from a hit. */
import { createResolver } from '../../application/index.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { localFolder } from '../../host/folder.mjs';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, rm, readFile, writeFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { prepareLetter, lines } from './letter.mjs';
import { createLocalIdentity } from '../../host/local-identity.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';

const base = await mkdtemp(join(tmpdir(), 'folio-play-'));
const cabinet = join(base, 'Florentine correspondence');
const settings = join(base, 'settings');
const serve = process.argv.includes('--serve');
let browser, server, page;
try {
  await mkdir(join(cabinet, '.mutable'), {recursive:true});
  await mkdir(settings);
  const identity = await createLocalIdentity(await localFolder(settings));
  const result = await identity.request({op:'identity-create',name:'Florentine studies',actorName:'Journal editor'});
  await identity.request({op:'identity-select', profileId:result.profiles[0].id});
  const store = openCabinetKnowledge(cabinet);
  const speaker = store.write({id:crypto.randomUUID(),operationId:crypto.randomUUID(),expected:null,
    fields:{name:'Luca Landucci',type:'Person',description:'Florentine diarist'}},()=>{},
    identity.captureWrite(identity.read().participation)).record;
  store.deliverAudit();
  store.close();
  identity.close();
  const selected = await prepareLetter(base,cabinet);
  const args = ['--experimental-strip-types','mutable/server.mjs','--cabinet',cabinet,'--external',selected];
  server = spawn(process.execPath,args,{env:{...process.env,MUTABLE_PORT:'0',MUTABLE_SETTINGS_DIR:settings},stdio:['ignore','pipe','inherit']});
  const [line] = await once(createInterface({input:server.stdout}),'line');
  if (serve) {
    console.log(base,line);
    await once(server,'exit');
  } else {
    const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json',import.meta.url))('playwright-core');
    browser = await chromium.launch({channel:'chrome',headless:true});
    page = await browser.newPage({viewport:{width:1480,height:960}});
    page.setDefaultTimeout(5500);
    page.on('pageerror', error=>console.error(error.message));
    await page.goto(line.match(/http:\/\/\S+/)[0]);
    await page.locator('.pane .titlebar strong').filter({hasText:/^Flint$/}).waitFor();
    const entries = await page.locator('#launcher button').allTextContents();
    console.log(JSON.stringify({chrome:browser.version(),entries}));
    assert.ok(entries.includes('Folio'),'Desktop must offer the Folio Application');
    await witness(speaker,selected);
  }
} catch(error) {
  if(page) console.error((await page.locator('body').innerText()).slice(-600));
  if(page && process.env.PIVOT_SCREEN) await page.screenshot({path:process.env.PIVOT_SCREEN});
  throw error;
} finally {
  await browser?.close();
  if(server && server.exitCode===null && !server.signalCode){
    server.kill();
    await once(server,'exit');
  }
  if(!serve) await rm(base,{recursive:true});
}

/** Observe the same publication first in preview, then as shared native
 * content and finally from disk. Expectations come from the letter writer. */
async function witness(speaker,selected) {
  const report = data=>console.log(JSON.stringify(data));
  // Cumulative Desktop POST operation names during Q1. Excludes asset
  // GETs and never retains tickets, contents or launch credentials.
  const operations = [];
  page.on('request',req=>{
    if (req.method()==='POST') {
      const op = req.postDataJSON()?.op;
      if (op) operations.push(op);
    }
  });
  const folder = process.env.FOLIO_EVIDENCE;
  const app = page.locator('.folio-app');
  const button = name=>app.getByRole('button',{name,exact:true});
  const launch = ()=>page.locator('#launcher button').filter({hasText:'Folio'}).click();
  const status = pattern=>app.locator('.folio-status').filter({hasText:pattern}).waitFor({timeout:12000});
  const path = join(cabinet,'Workshop.ink');
  const disk = async()=>JSON.parse(await readFile(path,'utf8'));
  async function open(name) {
    await button('Open Folio Document').click();
    await button(name).click();
  }
  async function identity() {
    return app.evaluate(node=>({
      ...node.querySelector('.folio-spread').dataset,
      leaves:Array.from(node.querySelectorAll('[data-leaf]'),leaf=>leaf.dataset.leaf),
    }));
  }
  async function secondPage() {
    await button('Link pages').click();
    await button('Next Reconstruction page').click();
    await app.locator('canvas[aria-label="Original page 2"]').waitFor();
  }
  await launch();
  await open('Ordinary.ink');
  await status(/Not a supported/);
  assert.equal(await app.locator('.folio-spread').count(),0);
  const before = (await readdir(cabinet)).sort();
  await button('Import PDF').click();
  await button('Workshop.pdf').click();
  await status(/Unsaved preview/);
  await app.locator('canvas').waitFor();
  const preview = await identity();
  assert.deepEqual((await readdir(cabinet)).sort(),before);
  report({ordinary:'refused',preview,unpublished:true,warnings:await app.locator('.folio-status').innerText()});
  page.once('dialog',dialog=>dialog.accept('Workshop.ink'));
  await button('Save').click();
  await status(/Independent page/);
  const file = await disk();
  const texts = file.blocks.filter(block=>block.type==='core/text@1');
  const source = file.blocks.find(block=>block.type==='folio/source@1').data;
  const original = await readFile(selected);
  if (folder) {
    await mkdir(join(folder,'Folio-'+file.owner),{recursive:true});
    await writeFile(join(folder,source.path),original);
  }
  assert.deepEqual(await readFile(join(cabinet,source.path)),original);
  assert.equal(file.owner,preview.owner);
  report({source,bytes:original.length,texts:texts.map(block=>block.data.text),fields:Object.keys(file)});
  assert.deepEqual(texts.map(block=>block.data.text),lines.flatMap(([title,...body])=>[title,body.join(' ')]));
  await page.getByRole('button',{name:'Close Folio',exact:true}).click();
  await launch();
  await open('Workshop.ink');
  await status(/Independent page/);
  assert.deepEqual(await identity(),preview);
  await secondPage();
  const passage = app.locator('[data-passage]').filter({hasText:lines[1][1]});
  const offset = lines[1][1].indexOf('Landucci');
  const start = Array.from(lines[1][1].slice(0,offset)).length;
  const end = start+8;
  const block = texts[3].id;
  const leaf = file.blocks.find(b=>b.id===preview.leaves[1]);
  const ordered = leaf.data.pages.flatMap(p=>p.frames.map(f=>f.block));
  assert.deepEqual(ordered,texts.map(b=>b.id));
  assert.equal(file.standoff.length,0);
  assert.equal(start+1,offset);
  const address = leaf.data.pages[1].frames.find(f=>f.block===block);
  await passage.evaluate((node,i)=>getSelection().setBaseAndExtent(node.firstChild,i,node.firstChild,i+8),offset);
  const cue = app.locator('[data-capture]');
  const selection = JSON.parse(await cue.getAttribute('data-capture'));
  assert.deepEqual(selection.ranges,[{block,start,end,frame:address.id}]);
  assert.equal(selection.owner,file.owner);
  assert.equal(selection.page,leaf.data.pages[1].id);
  if (folder) await app.screenshot({path:join(folder,'spread.png')});
  const mark = operations.length;
  await button('Fold original').click();
  await button('Reveal original').click();
  await app.locator('canvas').waitFor();
  assert.deepEqual(await disk(),file);
  report({selection,fold:operations.slice(mark)});
  assert.ok(!operations.slice(mark).some(op=>op.startsWith('knowledge-')));
  await button('Edit in Flint').click();
  const flow = page.locator('.folio:visible [data-block="'+block+'"] .flow');
  await flow.waitFor();
  assert.deepEqual(await page.locator('.folio:visible .flow').allTextContents(),
    texts.map(b=>b.data.text));
  await flow.focus();
  await flow.evaluate((element,i)=>{
    const walker = document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
    function point(offset) {
      walker.currentNode = element;
      let node = walker.nextNode();
      while(offset>node.length){ offset-=node.length; node=walker.nextNode(); }
      return [node,offset];
    }
    getSelection().setBaseAndExtent(...point(i),...point(i+8));
  },offset);
  await page.keyboard.press('Shift+F10');
  await page.getByRole('menuitem',{name:'Link to Entity…',exact:true}).click();
  const panel = page.locator('.scry-passage');
  await panel.getByRole('radio',{name:'Name',exact:true}).check();
  await panel.locator('.scry-candidate').filter({hasText:'Luca Landucci'}).dblclick();
  await panel.waitFor({state:'hidden'});
  report({target:speaker.target});
  const flint = page.locator('.pane').filter({has:flow});
  const dirty = flint.getByText('Workshop.ink •',{exact:true});
  await dirty.waitFor();
  // Inspect the live authored identity via the existing read-only Pivot.
  const point = await flow.evaluate((node,offset)=>{
    const walker = document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
    let text = walker.nextNode();
    while(offset>=text.length){ offset-=text.length; text=walker.nextNode(); }
    const glyph = document.createRange();
    glyph.setStart(text,offset);
    glyph.setEnd(text,offset+1);
    const rect = glyph.getBoundingClientRect();
    return {x:rect.x+rect.width/2,y:rect.y+rect.height/2};
  },offset+2);
  await page.mouse.click(point.x,point.y,{button:'right'});
  await page.getByRole('menuitem',{name:'Unfold Pivot'}).click();
  const pivot = flint.locator('.pivot');
  await pivot.getByText('Luca Landucci',{exact:true}).waitFor();
  const binding = await pivot.evaluate(node=>({property:node.dataset.property,segment:node.dataset.segment}));
  assert.ok(binding.property && binding.segment);
  await pivot.getByRole('button',{name:'Close',exact:true}).click();
  report({binding});
  await flow.focus();
  await flow.evaluate(node=>getSelection().collapse(node,node.childNodes.length));
  // Count the mounted Folio projection writes, excluding Flint's own DOM.
  await app.locator('.folio-paper').evaluate(sheet=>{
    window.changedPassages = [];
    new MutationObserver(records=>{
      for (const record of records) window.changedPassages.push(record.target.dataset?.passage);
    }).observe(sheet,{subtree:true,childList:true,characterData:true});
  });
  const editMark = operations.length;
  const correction = ' Both were dated.';
  await page.keyboard.insertText(correction);
  await passage.filter({hasText:correction.trim()}).waitFor();
  const updated = texts[3].data.text+correction;
  assert.equal(await passage.textContent(),updated);
  assert.equal(await passage.getAttribute('data-end'),String(Array.from(updated).length));
  assert.equal(await passage.getAttribute('data-frame'),address.id);
  assert.equal(await app.locator('.folio-warning:visible').count(),0);
  await app.locator('canvas[aria-label="Original page 2"]').waitFor();
  assert.deepEqual(await disk(),file);
  const changed = await page.evaluate(()=>window.changedPassages);
  const work = operations.slice(editMark);
  report({correction,changed,work,dirty:await dirty.isVisible(),automaticSave:false});
  assert.deepEqual(changed,[block]);
  assert.ok(!work.some(op=>/knowledge-|save/.test(op)));
  const reader = page.locator('.pane').filter({has:app});
  await reader.locator('.titlebar strong').dispatchEvent('pointerdown',{bubbles:true});
  if (folder) await app.screenshot({path:join(folder,'edited.png')});
  await flint.locator('.titlebar strong').dispatchEvent('pointerdown',{bubbles:true});
  await flow.focus();
  await page.keyboard.press('Meta+z');
  await passage.filter({hasText:correction.trim()}).waitFor({state:'hidden'});
  assert.equal(await passage.textContent(),texts[3].data.text);
  assert.equal(await passage.getAttribute('data-end'),String(Array.from(texts[3].data.text).length));
  assert.deepEqual(await identity(),preview);
  await flint.getByRole('button',{name:'Save',exact:true}).click();
  await dirty.waitFor({state:'hidden'});
  const saved = await disk();
  report({saved:saved.standoff,operations:operations.slice(editMark)});
  assert.equal(saved.standoff.length,1);
  const [hit] = saved.standoff;
  assert.equal(hit.type,'mutable/entity-reference@1');
  assert.deepEqual(hit.value,speaker.target);
  assert.equal(hit.id,binding.property);
  assert.equal(hit.segments.length,1);
  const [segment] = hit.segments;
  // The first freshly allocated Segment has a numeric session handle.
  // The native codec gives it the stable wire spelling s<handle>.
  assert.equal(segment.id,'s'+binding.segment);
  assert.equal(segment.block,block);
  assert.deepEqual(segment.anchor,{kind:'range',start,end});
  assert.equal(saved.owner,file.owner);
  if (folder) await writeFile(join(folder,'Workshop.ink'),await readFile(path));
  assert.equal(saved.blocks.find(b=>b.id===block).data.text,texts[3].data.text);
  await page.getByRole('button',{name:'Close Flint',exact:true}).click();
  await page.getByRole('button',{name:'Close Folio',exact:true}).click();
  await page.locator('.folio-app').waitFor({state:'detached'});
  const resolver = createResolver({...mediaServices(),storage:await localFolder(cabinet)});
  const cold = await resolver.open('Workshop.ink');
  try {
    assert.equal(cold.owner,file.owner);
    const handle = cold.semantics.handleForAuthoredId(binding.property);
    const property = cold.semantics.property(handle);
    assert.deepEqual(property.value,speaker.target);
    assert.deepEqual(property.segments[0].anchor,segment.anchor);
    assert.equal(property.segments[0].block,block);
    assert.equal('s'+property.segments[0].id,segment.id);
    assert.equal(cold.semantics.query(texts[1].id,{kind:'at',at:2}).length,0);
    assert.deepEqual(await readFile(join(cabinet,source.path)),original);
    report({cold:cold.owner,block,firstUnbound:texts[1].id,binding,sourcePreserved:true,undo:true});
  } finally { cold.close(); }
}
