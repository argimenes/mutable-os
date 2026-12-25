/** One mounted fidelity journey. Retain the disposable directory for
 * evidence review. --serve leaves a separate Cabinet available for play.
 * Glossary. [Scalar gaps](../../../ontology/glossary.md#term-text-gap) count
 * from T's beginning. [Frame](../../../ontology/glossary.md#term-layout-frame)
 * geometry uses displayed PDF points from the page top left. */
import { localFolder } from '../../host/folder.mjs';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { makeSource, prepareKnown, T, recipe } from './letter.mjs';
import { createLocalIdentity } from '../../host/local-identity.mjs';
import { displayCuts } from '../../extensions/folio-cuts.mjs';

const base = await mkdtemp(join(tmpdir(), 'fidelity-'));
console.log(base);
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
  identity.close();
  const selected = join(base,'Letter.pdf');
  // An isolated replay can use the exact previous input bytes. The
  // range-only phase never invokes the importer.
  const bytes = process.env.FOLIO_SOURCE ? await readFile(process.env.FOLIO_SOURCE) : await makeSource(base);
  if (process.env.FOLIO_SOURCE) await writeFile(selected,bytes);
  const known = await prepareKnown(cabinet,bytes);
  await writeFile(join(base,'initial.ink'),JSON.stringify(known));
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
    await witness(known,bytes);
  }
} catch(error) {
  if(page) console.error((await page.locator('body').innerText()).slice(-600));
  throw error;
} finally {
  await browser?.close();
  if(server && server.exitCode===null && !server.signalCode){
    server.kill();
    await once(server,'exit');
  }
}

async function witness(known,bytes) {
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
  const folder = base;
  const app = page.locator('.folio-app');
  const button = name=>app.getByRole('button',{name,exact:true});
  const launch = ()=>page.locator('#launcher button').filter({hasText:'Folio'}).click();
  const status = pattern=>app.locator('.folio-status').filter({hasText:pattern}).waitFor({timeout:12000});
  const path = join(cabinet,'Known.ink');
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
  if (!process.argv.includes('--ranges-only')) {
    await button('Import PDF').click();
    await button('Letter.pdf').click();
    await status(/Unsaved preview/);
    await app.locator('canvas').waitFor();
    report({browser:browser.version(),warnings:await app.locator('.folio-status').innerText()});
    await app.screenshot({path:join(folder,'unedited.png')});
    const geometry = await app.evaluate(node=>{
      const sheet = node.querySelector('.folio-paper').getBoundingClientRect();
      const scale = sheet.width/480;
      const boxes = Array.from(node.querySelectorAll('[data-passage]'),frame=>{
        const rect = frame.getBoundingClientRect();
        return [rect.x-sheet.x,rect.y-sheet.y,rect.width,rect.height].map(n=>+(n/scale).toFixed(2));
      });
      return {boxes,original:node.querySelector('canvas').getBoundingClientRect().width,reading:sheet.width};
    });
    report({geometry});
    page.once('dialog',dialog=>dialog.accept('Letter.ink'));
    await button('Save').click();
    await status(/Independent page/);
    const imported = JSON.parse(await readFile(join(cabinet,'Letter.ink'),'utf8'));
    const source = imported.blocks.find(b=>b.type==='folio/source@1').data;
    assert.deepEqual(await readFile(join(cabinet,source.path)),bytes);
    const native = imported.blocks.filter(b=>b.type==='core/text@1');
    const frames = imported.blocks.find(b=>b.data.pages).data.pages.flatMap(p=>p.frames);
    report({order:native.map(b=>b.data.text),styles:imported.standoff.map(s=>s.type)});
    assert.deepEqual(frames.map(f=>f.block),native.map(b=>b.id));
    assert.ok(frames.every(f=>f.range==='whole'));
    assert.equal(native.map(b=>b.data.text).join(' '),recipe.map(r=>r[0]).join(' '));
    assert.equal(operations.filter(op=>op==='folio-import').length,1);
    for (const [i,type] of [[1,'core/bold@1'],[2,'core/italic@1']]) {
      assert.equal(native[i].data.text,recipe[i][0]);
      assert.ok(imported.standoff.some(p=>p.type===type && p.segments[0].block===native[i].id));
    }
  }
  if (process.argv.includes('--import-only')) return;
  await open('Known.ink');
  await status(/Independent page/);
  const pages = known.blocks.find(b=>b.data.pages).data.pages;
  const block = pages[0].frames[0].block;
  const passage = app.locator('[data-passage="'+block+'"]');
  const first = T.slice(0,43), second = T.slice(43);
  const prefix = 'New ';
  const italic = passage.locator('span[style*="italic"]');
  async function checkSlice(number,from,to,text) {
    await passage.waitFor();
    assert.equal(await passage.getAttribute('data-frame'),pages[number-1].frames[0].id);
    assert.equal(await passage.getAttribute('data-start'),String(from));
    assert.equal(await passage.getAttribute('data-end'),String(to));
    assert.equal(await passage.textContent(),text);
    assert.equal((await identity()).owner,known.owner);
  }
  async function selectName(start) {
    await passage.evaluate(node=>{
      const text = node.querySelector('span').firstChild;
      getSelection().setBaseAndExtent(text,6,text,14);
    });
    const cue = app.locator('[data-capture]');
    await cue.waitFor();
    const capture = JSON.parse(await cue.getAttribute('data-capture'));
    assert.equal(capture.owner,known.owner);
    assert.equal(capture.page,pages[1].id);
    assert.deepEqual(capture.ranges,[{block,frame:pages[1].frames[0].id,start,end:start+8}]);
    assert.equal(await page.evaluate(()=>getSelection().toString()),'Landucci');
    report({capture});
  }
  await checkSlice(1,0,43,first);
  assert.equal(await italic.textContent(),first.slice(34));
  await secondPage();
  await checkSlice(2,43,70,second);
  assert.equal(await italic.textContent(),'On 𐌰 Landucci');
  await selectName(48);
  const zoom = app.getByLabel('Reconstruction zoom');
  await zoom.selectOption('125');
  await checkSlice(2,43,70,second);
  await zoom.selectOption('100');
  await button('Edit in Flint').click();
  const flow = page.locator('.folio:visible [data-block="'+block+'"] .flow');
  await flow.waitFor();
  assert.deepEqual(await page.locator('.folio:visible .flow').allTextContents(),[T]);
  const flint = page.locator('.pane').filter({has:flow});
  const dirty = flint.getByText('Known.ink •',{exact:true});
  await flow.focus();
  await flow.evaluate(node=>getSelection().collapse(node,node.childNodes.length));
  const height = async()=>(await passage.boundingBox()).height;
  const before = await height();
  await app.locator('.folio-paper').evaluate(sheet=>{
    window.changes = [];
    new MutationObserver(records=>{
      for (const record of records) window.changes.push(record.target.dataset?.frame);
    }).observe(sheet,{subtree:true,childList:true,characterData:true});
  });
  const mark = operations.length;
  const correction = ' The entry was dated in May.';
  await page.keyboard.insertText(correction);
  await passage.filter({hasText:correction.trim()}).waitFor();
  await checkSlice(2,43,70+correction.length,second+correction);
  await dirty.waitFor();
  const after = await height();
  assert.ok(after>before);
  const changed = await page.evaluate(()=>window.changes);
  const work = operations.slice(mark);
  report({before,after,changed,work});
  assert.deepEqual(changed,[pages[1].frames[0].id]);
  assert.ok(!work.some(op=>/knowledge-|save/.test(op)));
  assert.deepEqual(await disk(),known);
  const reader = page.locator('.pane').filter({has:app});
  await reader.locator('.titlebar strong').dispatchEvent('pointerdown',{bubbles:true});
  await app.screenshot({path:join(base,'edited.png')});
  await flint.locator('.titlebar strong').dispatchEvent('pointerdown',{bubbles:true});
  await flow.focus();
  await page.keyboard.press('Meta+z');
  await passage.filter({hasText:correction.trim()}).waitFor({state:'hidden'});
  await checkSlice(2,43,70,second);
  await flow.evaluate(node=>getSelection().collapse(node,0));
  await page.keyboard.insertText(prefix);
  await dirty.waitFor();
  await checkSlice(2,47,74,second);
  assert.equal(await flow.textContent(),prefix+T);
  assert.deepEqual(await disk(),known);
  await reader.locator('.titlebar strong').dispatchEvent('pointerdown',{bubbles:true});
  await selectName(52);
  await button('Previous Reconstruction page').click();
  await checkSlice(1,0,47,prefix+first);
  await flint.locator('.titlebar strong').dispatchEvent('pointerdown',{bubbles:true});
  await flint.getByRole('button',{name:'Save',exact:true}).click();
  await dirty.waitFor({state:'hidden'});
  const saved = await disk();
  assert.deepEqual(saved.blocks.find(b=>b.data.pages).data.pages,pages);
  assert.equal(saved.blocks.find(b=>b.id===block).data.text,prefix+T);
  await page.getByRole('button',{name:'Close Flint',exact:true}).click();
  await page.getByRole('button',{name:'Close Folio',exact:true}).click();
  await app.waitFor({state:'detached'});
  await page.reload();
  await page.locator('#launcher button').filter({hasText:'Folio'}).waitFor();
  await page.locator('.folio-app, .pane .titlebar strong').first().waitFor();
  if (!await app.count()) await launch();
  await reader.locator('.titlebar strong').dispatchEvent('pointerdown',{bubbles:true});
  await open('Known.ink');
  await status(/Independent page/);
  await checkSlice(1,0,47,prefix+first);
  await secondPage();
  await checkSlice(2,47,74,second);
  await selectName(52);
  const token = 'abcdefghijkl𐌰́mnopqrstuvwx';
  const fallback = displayCuts(token,[13]);
  assert.deepEqual(fallback,[0,12,26]);
  report({known:known.owner,block,first:pages[0].frames[0].id,second:pages[1].frames[0].id,
    preferred:43,initial:[0,43,70],undo:true,edited:[0,47,74],cold:[0,47,74],fallback});
}
