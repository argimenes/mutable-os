/** Q1. Exercise one disposable born-digital publication in the real Desktop.
 * --serve keeps a separate specimen open for authorial play.
 * Glossary. [Cabinet](../../../ontology/glossary.md#concept-cabinet) is the local scope.
 * [Scalar gaps](../../../ontology/glossary.md#term-text-gap) count Unicode scalars
 * from zero within one native passage. Never derive expected offsets from a hit. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, rm, readFile, writeFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { createResolver, newDocument } from '../../application/index.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { localFolder } from '../../host/folder.mjs';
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
  const storage = await localFolder(cabinet);
  const seed = newDocument(crypto.randomUUID(), 'An ordinary letter referring to Workshop.pdf');
  const ordinary = await createResolver({...mediaServices(),storage}).create('Ordinary.ink',{seed});
  await ordinary.save();
  ordinary.close();
  const args = ['--experimental-strip-types','mutable/server.mjs','--cabinet',cabinet];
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
  }
} catch(error) {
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
