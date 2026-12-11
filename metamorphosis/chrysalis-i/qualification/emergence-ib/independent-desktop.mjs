/** Drive the shipped local Desktop in Chrome using visible controls and default input
 * handling. File reads provide independent source, persistence and restart oracles.
 * The test owns its two disposable Cabinets, editor selections and server processes.
 *
 * Glossary
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — ordinary directory containing .mutable.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — independent mounted view of an edition.
 * [Adoption](../../../ontology/glossary.md#concept-adoption) — verified creation of a writable Cabinet copy.
 */
import { randomUUID } from 'node:crypto';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import os from 'node:os';

const repo = fileURLToPath(new URL('../../../../', import.meta.url));
const pkg = path.join(repo,'metamorphosis/chrysalis-i');
const evidence = process.env.MUTABLE_EVIDENCE ?? path.join(repo,'metamorphosis/verification/emergence-ib/evidence');
const sources = path.join(repo,'metamorphosis/verification/emergence-ia/specimens');
const {chromium} = createRequire(path.join(repo,'atlas-viewer/package.json'))('playwright-core');
const temp = await fs.mkdtemp(path.join(os.tmpdir(),'independent-desktop-'));
const firstCabinet = path.join(temp,'Letters'), secondCabinet=path.join(temp,'Diaries');
const originalNative = path.join(sources,'michelangelo/converted.ink');
const originalExternal = path.join(temp,'External diary.ink');
const member = path.join(firstCabinet,'Letter.ink');
// Journeys count user-visible assertions recorded by this execution. Storage requests
// count /file calls during the selected ordinary input only, excluding opens and Saves.
const results = {engine:'', journeys:[], browserErrors:[], storageRequestsDuringTyping:null};
const browser = await chromium.launch({channel:'chrome',headless:true});
results.engine = browser.version();
let server, context, page;

/** Boot a fresh filesystem host on an OS-selected port with exactly the fixture grants. */
async function launchDesktop() {
  server = spawn(process.execPath,['--experimental-strip-types',path.join(pkg,'mutable/server.mjs'),
    '--cabinet',firstCabinet,'--cabinet',secondCabinet,'--external',originalExternal],
    {env:{...process.env,MUTABLE_PORT:'0'},stdio:['ignore','pipe','inherit']});
  const lines = createInterface({input:server.stdout});
  const [line] = await once(lines,'line',{signal:AbortSignal.timeout(12000)});
  lines.close();
  const url = line.match(/http:\/\/\S+/)?.[0];
  assert.ok(url, 'Expected a launch URL');
  context = await browser.newContext({viewport:{width:1510,height:990}});
  page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on('pageerror',error=>results.browserErrors.push(error.message));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelector('#notice')?.textContent.includes('Cabinet open'));
}

/** Close the browser session before terminating its disposable host, including failures. */
async function closeDesktop() {
  await context?.close();
  context=undefined;
  if(server && server.exitCode===null && !server.signalCode) {
    const exit=once(server,'exit');server.kill('SIGTERM');await exit;
  }
  server=undefined;
}

/** Use the visible titlebar to distinguish application windows from launcher buttons. */
function windowNamed(title) {
  return page.locator('.pane:has(> .titlebar strong:text-is("'+title+'"))');
}
function button(scope,name) {return scope.getByRole('button',{name,exact:true});}
function activeFlow(flint) {return flint.locator('article.folio:visible .flow').first();}

/** Wait for user-visible status or content without invoking any internal application API. */
async function waitForText(locator,text) {
  await locator.filter({hasText:text}).first().waitFor();
}
/** Complete the application's own modal naming prompt. */
async function acceptFilename(name) {
  const dialog=page.getByRole('dialog');await dialog.getByRole('textbox').fill(name);
  await button(dialog,'Continue').click();
}
/** Use a real DOM selection collapsed at the first editable boundary for keyboard insertion. */
async function selectStart(flow) {
  await flow.evaluate(node=>{
    node.focus();const range=document.createRange();range.selectNodeContents(node);range.collapse(true);
    const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
  });
}
/** Continue independent workflows after a failure and retain the visible diagnostic. */
async function recordJourney(name,exercise) {
  try {await exercise();results.journeys.push({name,passed:true});}
  catch(error) {
    const status=page&&!page.isClosed()?await page.locator('#notice').innerText().catch(()=>''):'';
    results.journeys.push({name,passed:false,error:error.message,status});
    console.error('Journey failed',name,status,error.message);
    for(const title of ['LER','Minimap','Scry','Cardex','Cabinet']){
      const close=button(windowNamed(title),'Close '+title);
      if(await close.count())await close.click({timeout:1000}).catch(()=>{});
    }
  }
}
try {
  await Promise.all([fs.mkdir(path.join(firstCabinet,'.mutable'),{recursive:true}),fs.mkdir(path.join(secondCabinet,'.mutable'),{recursive:true})]);
  const knowledge = openCabinetKnowledge(firstCabinet);
  try {
    knowledge.write({ id: randomUUID(), operationId: randomUUID(), expected: null,
      fields: { name: 'Michelangelo browser specimen' } });
    knowledge.deliverAudit();
  } finally { knowledge.close(); }
  await fs.copyFile(originalNative,member);
  await fs.copyFile(path.join(sources,'landucci/source.ink'),originalExternal);
  await fs.writeFile(path.join(firstCabinet,'Protected.ink'),'{"format":"older-unqualified","value":"retain"}');
  const originalBytes=await fs.readFile(member),externalBytes=await fs.readFile(originalExternal);
  const edition=JSON.parse(originalBytes),first=edition.relations.find(r=>r.order===0).object.id;
  const firstText=edition.blocks.find(b=>b.id===first).data.text;
  await launchDesktop();
  let flint=windowNamed('Flint').first();
  await recordJourney('Protected source explains refusal and leaves original bytes intact',async()=>{
    await flint.getByTitle('Protected.ink',{exact:true}).click();
    const d=page.getByRole('dialog');await waitForText(d,'Protected source');
    await button(d,'Close').click();
    assert.equal(await fs.readFile(path.join(firstCabinet,'Protected.ink'),'utf8'),'{"format":"older-unqualified","value":"retain"}');
    assert.equal(await flint.locator('.tabbar button').count(),0);
  });
  await recordJourney('Native keyboard edit, local work, dirty-close veto, Undo/Redo and manual Save',async()=>{
    await flint.getByTitle('Letter.ink',{exact:true}).click();
    const flow=activeFlow(flint);await flow.waitFor();
    assert.equal(await flow.textContent(),firstText);
    const requests=[];const watch=req=>{if(req.url().endsWith('/file'))requests.push(req.postDataJSON().op);};
    page.on('request',watch);
    await selectStart(flow);await page.keyboard.insertText('★');
    await waitForText(flint.locator('.tabbar'),'•');
    assert.equal(await flow.textContent(),'★'+firstText);
    assert.deepEqual(await fs.readFile(member),originalBytes);
    page.off('request',watch);results.storageRequestsDuringTyping=requests;
    assert.deepEqual(requests,[]);
    await button(flint,'Close tab').click();
    await button(page.getByRole('dialog'),'Keep editing').click();
    await button(flint,'Undo').click();assert.equal(await flow.textContent(),firstText);
    await button(flint,'Redo').click();assert.equal(await flow.textContent(),'★'+firstText);
    await flow.focus();await page.keyboard.press('Control+s');await waitForText(page.locator('#notice'),'Saved Letter.ink');
    const saved=JSON.parse(await fs.readFile(member));assert.equal(saved.blocks.find(b=>b.id===first).data.text,'★'+firstText);
  });
  await recordJourney('Second occurrence shares edits and survives sibling release',async()=>{
    await button(flint,'New Window').click();
    const second=windowNamed('Flint').nth(1);const flow=activeFlow(second);await flow.waitFor();
    await selectStart(flow);await page.keyboard.insertText('◇');
    assert.equal(await activeFlow(flint).textContent(),'◇★'+firstText);
    await button(second,'Close Flint').click();
    await second.waitFor({state:'detached'});
    assert.equal(await activeFlow(flint).textContent(),'◇★'+firstText);
    await button(flint,'Save').click();await waitForText(page.locator('#notice'),'Saved Letter.ink');
  });
  await recordJourney('LER entity groups, filtering, occurrence navigation and Minimap scrolling',async()=>{
    await button(flint,'LER').click();const ler=windowNamed('LER');
    await ler.locator('.group-title').first().waitFor();
    const group=ler.locator('.group-title').first();
    const existing=await group.elementHandle();
    const flow=activeFlow(flint);await selectStart(flow);await page.keyboard.insertText('!');
    assert.equal(await existing.evaluate(n=>n.isConnected),true,'A text edit rebuilt LER membership');
    await button(flint,'Undo').click();
    const name=(await group.innerText()).split(' · ')[0];
    await ler.getByLabel('Filter entities').fill(name);
    await group.click();const occurrence=ler.locator('.mention').first();
    await occurrence.waitFor();const quoted=await occurrence.textContent();await occurrence.click();
    assert.equal(await page.evaluate(()=>getSelection().toString()),quoted);
    await button(ler,'Close LER').click();
    await button(flint,'Minimap').click();const map=windowNamed('Minimap');
    assert.equal(await map.locator('.map-row').count(),12);
    const overview=flint.locator('article.folio:visible');
    await map.locator('.map-row').first().click();
    await page.waitForFunction(()=>document.querySelector('article.folio').scrollTop<20);
    await map.locator('.map-row').last().click();
    await page.waitForFunction(()=>{const f=document.querySelector('article.folio');return f.scrollTop>f.scrollHeight-f.clientHeight-40;});
    // The shared coordinator publishes the marker in a paint phase after scrolling.
    await page.waitForFunction(()=>{const f=document.querySelector('article.folio'),indicator=document.querySelector('.viewport-indicator');
      return Math.abs(parseFloat(indicator.style.top)-100*f.scrollTop/f.scrollHeight)<0.01;
    });
    results.overview=await overview.evaluate(f=>({blocks:f.querySelectorAll('.flow').length,scroll:f.scrollTop,
      viewport:f.clientHeight,content:f.scrollHeight,indicator:document.querySelector('.viewport-indicator').style.cssText}));
    await button(map,'Close Minimap').click();
  });
  await recordJourney('Keyboard Scry invocation, literal occurrence search, entity lookup and Escape',async()=>{
    const flow=activeFlow(flint);await selectStart(flow);await page.keyboard.press('Control+k');
    const scry=windowNamed('Scry'), query=scry.getByLabel('Scry command');
    await query.fill('*'+firstText.split(/\s/).filter(Boolean)[0]);
    await scry.locator('.query-results button').first().waitFor();
    await button(scry,'Select all matches').click();
    await query.fill('@Michelangelo');await scry.locator('.query-results button').first().waitFor();
    await query.press('ArrowDown');await query.press('Enter');await query.press('Escape');
    await scry.waitFor({state:'detached'});
    assert.equal(await flow.evaluate(node=>document.activeElement===node),true);
  });
  await recordJourney('Cardex create, exact inspection and revision-checked edit visible in Scry',async()=>{
    await button(page.locator('#launcher'),'Cardex').click();
    const card = windowNamed('Cardex');
    const name = card.getByLabel('name',{exact:true});
    await button(card,'New record').click();
    await name.fill('Independent Archivist');
    await button(card,'Apply changes').click();
    await card.getByRole('status').filter({hasText:'Entity saved'}).waitFor();
    await card.getByLabel('Search records').fill('Independent Archivist');
    const row = card.locator('.record-row').filter({hasText:'Independent Archivist'});
    await row.click();
    await card.getByRole('heading',{name:'Record details'}).waitFor();
    await name.fill('Cabinet Archivist');
    await button(card,'Apply changes').click();
    await card.getByRole('status').filter({hasText:'Entity saved'}).waitFor();
    await button(card,'Close Cardex').click();
    const flow=activeFlow(flint);
    await selectStart(flow);
    await page.keyboard.press('Control+k');
    const scry=windowNamed('Scry'), query=scry.getByLabel('Scry command');
    await query.fill('@Cabinet Archivist');
    await scry.locator('.query-results button').filter({hasText:'Cabinet Archivist'}).waitFor();
    await query.press('Escape');
    await scry.waitFor({state:'detached'});
  });
  await recordJourney('External legacy work, collision refusal, verified Adoption and byte-identical source',async()=>{
    await button(flint,'Open external').click();await button(windowNamed('Cabinet'),'External diary.ink').click();
    await waitForText(flint.locator('.fidelity'),'Working copy');
    const flow=activeFlow(flint);const initial=await flow.textContent();await selectStart(flow);await page.keyboard.insertText('✎');
    await button(flint,'Copy to Cabinet').click();await acceptFilename('Letter.ink');
    await waitForText(page.locator('#notice'),'Destination exists');
    assert.equal(await flow.textContent(),'✎'+initial);
    await button(flint,'Copy to Cabinet').click();await acceptFilename('Adopted.ink');
    await waitForText(page.locator('#notice'),'Verified Cabinet copy');
    const saved=JSON.parse(await fs.readFile(path.join(firstCabinet,'Adopted.ink')));
    assert.ok(saved.blocks.some(b=>b.data.text==='✎'+initial));
    assert.deepEqual(await fs.readFile(originalExternal),externalBytes);
    assert.equal(await flint.locator('.tabbar button').count(),2);
  });
  let savedWindowBounds;
  await recordJourney('Pointer drag and resize update Window geometry',async()=>{
    const title=flint.locator('.titlebar'),resize=flint.locator('.resize');
    const before=await flint.boundingBox();
    const bar=await title.boundingBox();await page.mouse.move(bar.x+90,bar.y+11);await page.mouse.down();
    await page.mouse.move(bar.x+117,bar.y+24,{steps:4});await page.mouse.up();
    const handle=await resize.boundingBox();await page.mouse.move(handle.x+3,handle.y+3);await page.mouse.down();
    await page.mouse.move(handle.x-38,handle.y-27,{steps:4});await page.mouse.up();
    savedWindowBounds=await flint.boundingBox();
    assert.equal(savedWindowBounds.x,before.x+27);assert.equal(savedWindowBounds.y,before.y+13);
    assert.equal(savedWindowBounds.width,before.width-41);assert.equal(savedWindowBounds.height,before.height-30);
  });
  await recordJourney('Workspace restore across host and browser restart',async()=>{
    await button(page,'Save Workspace').click();await waitForText(page.locator('#notice'),'Workspace saved');
    await closeDesktop();await launchDesktop();
    flint=windowNamed('Flint').first();
    assert.deepEqual(await flint.boundingBox(),savedWindowBounds);
    await button(flint.locator('.tabbar'),'Letter.ink').click();
    assert.equal(await activeFlow(flint).textContent(),'◇★'+firstText);
    await button(flint.locator('.tabbar'),'Adopted.ink').click();
    await page.screenshot({path:path.join(evidence,'independent-desktop-restart.png')});
  });
  await recordJourney('Cabinet switch isolates Documents and restores original workspace',async()=>{
    await page.locator('#cabinet-menu').click();await button(windowNamed('Cabinet'),'Diaries').click();
    await waitForText(page.locator('#notice'),'Cabinet open · Diaries');
    assert.equal(await windowNamed('Flint').locator('.tabbar button').count(),0);
    await page.locator('#cabinet-menu').click();await button(windowNamed('Cabinet'),'Letters').click();
    await waitForText(page.locator('#notice'),'Cabinet open · Letters');
    await button(windowNamed('Flint').first().locator('.tabbar'),'Letter.ink').waitFor();
  });
  assert.deepEqual(results.browserErrors,[]);
  assert.ok(results.journeys.every(journey=>journey.passed),'A browser journey failed · consult independent-desktop-result.json');
} finally {
  if(page && !page.isClosed() && results.journeys.at(-1)?.passed===false)await page.screenshot({path:path.join(evidence,'independent-desktop-failure.png')}).catch(()=>{});
  await fs.writeFile(path.join(evidence,'independent-desktop-result.json'),JSON.stringify(results,null,2)+'\n');
  await closeDesktop();await browser.close();await fs.rm(temp,{recursive:true,force:true});
}
