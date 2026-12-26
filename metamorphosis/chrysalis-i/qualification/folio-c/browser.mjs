/** One mounted journey, including a real independent native read in Flint.
 * Glossary. [Text gaps](../../../ontology/glossary.md#term-text-gap) count
 * Unicode scalars from the start of the native Block, exclusive end. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import * as fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as pause } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { editionProperties } from '../../media/vocabulary.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const Database = createRequire(import.meta.url)('better-sqlite3');
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'folio-c-'));
const cabinet = path.join(root, 'Cabinet'), key = 'Letter.ink';
const evidence = new URL('../../../verification/folio-spatial-fidelity-i/evidence/',import.meta.url);
const initial = await fs.readFile(new URL('initial.ink',evidence),'utf8');
const image = JSON.parse(initial);
const filename = path.join(cabinet,key);
const block = image.blocks.find(b=>b.data.text?.includes('Landucci'));
const intended = randomUUID();
let identity;

/** Copy the approved continuation unchanged. Use the existing Alias fixture
 * seam once before opening the Cabinet. No import or new extraction. */
async function seed() {
  const asset = image.blocks.find(b=>b.type==='folio/source@1').data.path;
  await fs.mkdir(path.dirname(path.join(cabinet,asset)),{recursive:true});
  await fs.copyFile(new URL('Letter.pdf',evidence),path.join(cabinet,asset));
  await fs.writeFile(filename,initial);
  const graph = openCabinetKnowledge(cabinet,{managed:true});
  try {
    identity = graph.cabinet;
    for (const [id,name] of [[intended,'Luca Landucci'],[randomUUID(),'Marco Landucci']])
      graph.write({id,operationId:randomUUID(),expected:null,fields:{name,type:'Person'}});
  } finally { graph.close(); }
  const db = new Database(path.join(cabinet,'.mutable','mutable.db'));
  try {
    db.prepare('INSERT INTO EntityAlias(guid,entityGuid,alias,aliasKey,origin) VALUES (?,?,?,?,?)')
      .run(randomUUID(),intended,'Florentine diarist','florentine diarist','imported');
  } finally { db.close(); }
}

/** Link the second spelling backwards across nested emphasis, then replay
 * deliberate multiplicity and compare the next independent Open to Save. */
async function exerciseFolio(page,url) {
  const errors = [], writes = [], graph = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{
    if (!r.url().endsWith('/file')) return;
    const request = r.postDataJSON();
    if (request.op==='replace') writes.push(request.key);
    if (request.op?.startsWith('knowledge-')) graph.push(request.op);
  });
  const app = page.locator('.folio-app');
  const command = name=>app.getByRole('button',{name,exact:true});
  const tabs = page.locator('.tabbar button');
  const flow = page.locator('article.folio:visible .flow').first();
  const panel = page.locator('.scry-passage');
  const query = panel.locator('input[type=search]');
  const row = panel.locator('.scry-candidate');
  const choose = name=>panel.getByRole('radio',{name,exact:true}).check();
  const policy = panel.getByRole('checkbox',{name:'Do not duplicate Links'});
  const frame = app.locator('[data-passage="'+block.id+'"]');
  const marks = frame.locator('.folio-entity');
  const inspect = async count=>{
    const snapshot = await marks.evaluateAll(nodes=>nodes.map(n=>[n.textContent,n.dataset.links,n.style.fontStyle]));
    assert.deepEqual(snapshot,count ? [['Landucci',String(count),'italic']] : []);
  };
  async function invoke() {
    await frame.evaluate(node=>{
      const walk=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
      const locate=offset=>{
        walk.currentNode=node;
        for(let part=walk.nextNode();part;part=walk.nextNode()){
          if(offset<=part.length)return [part,offset];
          offset-=part.length;
        }
      };
      document.getSelection().setBaseAndExtent(...locate(14),...locate(6));
    });
    await app.locator('.folio-cue[data-capture]').waitFor();
    assert.equal(await command('Scry').count(),1,'stored continuation needs Scry');
    await command('Scry').click();
    await query.waitFor();
    assert.equal(await query.inputValue(),'Landucci');
    assert.ok(await panel.getByRole('radio',{name:'Linked Text'}).isChecked());
    assert.ok(await policy.isChecked());
    assert.equal(await panel.getByText(/Review other mentions|Create Entity|Complete and Link/).count(),0);
  }
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#notice').filter({hasText:'Cabinet open'}).waitFor();
  await page.locator('.tree button').filter({hasText:key}).click();
  await flow.waitFor();
  const originalFlint = await flow.textContent();
  assert.equal(originalFlint,block.data.text);
  await page.locator('#launcher button').filter({hasText:'Folio'}).click();
  await command('Open Folio Document').click();
  await command(key).click();
  await command('Next Reconstruction page').click();
  await invoke();
  const unchanged = await frame.evaluateHandle(node=>node.firstChild);
  await choose('Name');
  await row.nth(1).waitFor();
  assert.equal(await row.count(),2);
  assert.equal(await panel.locator('.scry-candidate[aria-pressed=true]').count(),0);
  await choose('Alias');
  await query.fill('diarist');
  const luca = row.filter({hasText:'Luca Landucci'});
  await luca.waitFor();
  assert.equal(await panel.locator('.scry-source').textContent(),'Landucci');
  await luca.press('Enter');
  assert.equal(await luca.getAttribute('aria-pressed'),'true');
  assert.equal(await command('Save').isDisabled(),true);
  await inspect(0);
  assert.ok(await unchanged.evaluate(node=>node.isConnected));
  await query.press('Enter');
  await panel.waitFor({state:'detached'});
  await inspect(1);
  await invoke();
  await choose('Opened Document');
  await luca.waitFor();
  await luca.click();
  const link = panel.getByRole('button',{name:'Link',exact:true});
  if (await link.isEnabled()) await link.click();
  await panel.getByText(/Already linked/).waitFor();
  await inspect(1);
  await policy.uncheck();
  await link.click();
  await panel.waitFor({state:'detached'});
  await inspect(2);
  for (const [action,count] of [['Undo',1],['Redo',2],['Undo',1]]) {
    await command(action).click();
    await inspect(count);
  }
  assert.deepEqual(writes,[]);
  assert.equal(await fs.readFile(filename,'utf8'),initial);
  await command('Save').click();
  await app.locator('.folio-status').filter({hasText:'Saved '+key}).waitFor();
  const saved = JSON.parse(await fs.readFile(filename,'utf8'));
  const links = doc=>doc.standoff.filter(h=>h.type===editionProperties.entityReference);
  assert.equal(links(saved).length,1);
  const [property] = links(saved);
  assert.equal(property.value.family,'entities');
  assert.equal(property.value.namespace,'mutable/cabinet-knowledge@1');
  assert.equal(property.value.id,intended);
  assert.equal(property.value.cabinet,identity);
  assert.ok(property.id && property.segments[0].id);
  assert.equal(property.segments.length,1);
  assert.equal(property.segments[0].block,block.id);
  assert.deepEqual(property.segments[0].anchor,{kind:'range',start:48,end:56});
  assert.deepEqual(saved.standoff.filter(h=>!links(saved).includes(h)),image.standoff);
  assert.deepEqual(saved.blocks.map(b=>b.data),image.blocks.map(b=>b.data));
  await command('Previous Reconstruction page').click();
  await inspect(0);
  // Open while Folio remains mounted. The fresh Flint acquisition must
  // acknowledge this exact native image, including both authored IDs.
  const ink = page.locator('article.folio:visible [stroke*="ink-entity"]');
  assert.equal(await ink.count(),0);
  const opened = page.waitForResponse(r=>r.url().endsWith('/file') &&
    r.request().postDataJSON()?.op==='read-document-source' && r.request().postDataJSON().key===key);
  await command('Edit in Flint').click();
  await tabs.nth(1).waitFor();
  const proof = await (await opened).json();
  assert.equal(proof.token,createHash('sha256').update(await fs.readFile(filename)).digest('hex'));
  assert.equal(proof.owner,image.owner);
  assert.equal(proof.kind,'native');
  assert.deepEqual(links(JSON.parse(proof.bytes)),[property]);
  await ink.first().waitFor({state:'attached'});
  await tabs.first().click();
  await flow.waitFor();
  assert.equal(await flow.textContent(),originalFlint);
  assert.equal(await ink.count(),0);
  assert.deepEqual(writes,[key]);
  assert.ok(graph.includes('knowledge-search'));
  assert.ok(!graph.includes('knowledge-write'));
  assert.deepEqual(errors,[]);
  return {owner:saved.owner, property, fields:['Name × 2','Alias','Opened Document Linked Text'],
    knowledge:[...new Set(graph)],queryRetainedRun:true,selection:'14 → 6 UTF-16 units in continuation',marks:[0,1,1,2,1,2,1],writes,
    earlierFlint:'unchanged',freshFlint:'same native read and rendered Entity underline'};
}
let server, browser;
try {
  await fs.mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  await seed();
  const main = fileURLToPath(new URL('../../mutable/server.mjs', import.meta.url));
  server = spawn(process.execPath, ['--experimental-strip-types', main, '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(root, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: server.stdout });
  const [announcement] = await once(lines, 'line', { signal: AbortSignal.timeout(15000) });
  const url = announcement.match(/http:\/\/\S+/)[0];
  if (process.argv.includes('--play')) {
    console.log('Disposable Cabinet · ' + url + ' · Control-C to stop and remove it');
    await once(process, 'SIGINT');
  } else {
    browser = await chromium.launch({ channel: 'chrome' });
    const page = await browser.newPage({ viewport: { width: 1510, height: 990 } });
    page.setDefaultTimeout(10000);
    console.log(JSON.stringify({ chrome: browser.version(), ...await exerciseFolio(page, url) }, null, 2));
  }
} finally {
  await browser?.close();
  if (server && server.exitCode === null && !server.signalCode) {
    const ended = once(server, 'exit');
    server.kill();
    await ended;
  }
  await fs.rm(root, { recursive: true, force: true });
}
