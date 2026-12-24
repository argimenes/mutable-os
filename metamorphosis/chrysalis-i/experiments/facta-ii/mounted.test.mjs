/** Actual mounted stock CARDex reader plus native owner command witness.
 * Disposable server uses Facta only; browser actions are real SDK calls.
 * Glossary: ../../../ontology/glossary.md#term-qualification.
 */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(new URL('../../../../atlas-viewer/package.json',import.meta.url))('playwright-core');
const root=await mkdtemp(join(tmpdir(),'facta-mounted-'));
let server,browser,page;
try{
  server=spawn(process.execPath,['--experimental-strip-types',fileURLToPath(new URL('./server.mjs',import.meta.url)),'--new',root],{stdio:['ignore','pipe','inherit']});
  const lines=createInterface({input:server.stdout});const [line]=await once(lines,'line');lines.close();
  browser=await chromium.launch({channel:'chrome',headless:true});page=await browser.newPage({viewport:{width:1620,height:1040}});
  page.setDefaultTimeout(8000);
  const errors=[],operations=[];page.on('pageerror',error=>errors.push(error.message));page.on('request',request=>{if(request.url().endsWith('/rpc')&&request.postData())operations.push(request.postDataJSON());});
  await page.goto(line.match(/http:\/\/\S+/)[0]);
  const cardex=page.locator('#cardex'),native=page.locator('#native'),inquiry=page.locator('#inquiry');
  await cardex.getByLabel('Find Entity').fill('Andrea');
  await cardex.getByRole('button',{name:/^Andrea del Verrocchio/}).click();
  await cardex.getByRole('region',{name:'Traits'}).getByRole('button',{name:/Renaissance painter/}).waitFor();
  await cardex.getByRole('region',{name:'Relations'}).getByRole('button',{name:/studied with/}).waitFor();
  await cardex.getByRole('region',{name:'Claims'}).getByRole('button',{name:/Illustrative studio/}).click();
  await cardex.getByRole('heading',{name:'Illustrative studio study'}).waitFor();
  await cardex.getByRole('button',{name:'Back to Entity',exact:true}).click();
  await cardex.getByRole('tab',{name:'Mentions'}).click();
  await cardex.getByRole('tabpanel').getByText('Illustrative notes.ink',{exact:true}).waitFor();
  await cardex.getByRole('tab',{name:'Documents'}).click();
  await cardex.getByRole('tabpanel').getByText(/1 mention/).waitFor();
  await cardex.getByRole('tab',{name:'Overview'}).click();
  const original=await native.locator('pre').innerText();
  await native.getByLabel('Start scalar gap').fill('0');await native.getByLabel('End scalar gap').fill('0');
  await native.getByLabel('Replacement').fill('X');
  await native.getByRole('button',{name:'Apply local edit'}).click();
  await native.getByText(/Unsaved/).waitFor();
  await native.getByRole('button',{name:'Undo',exact:true}).click();
  await page.waitForFunction(text=>document.querySelector('#native pre').textContent===text,original);
  assert.equal(await native.locator('pre').innerText(),original);
  await native.getByRole('button',{name:'Redo',exact:true}).click();
  await page.waitForFunction(text=>document.querySelector('#native pre').textContent===text,'X'+original);
  await native.getByRole('button',{name:'Save to Facta'}).click();
  await native.getByText(/Saved in facta.db/).waitFor();
  const reopening=page.waitForResponse(response=>response.url().endsWith('/rpc')&&response.request().postDataJSON().op==='native'&&response.request().postDataJSON().request.kind==='reopen');
  await native.getByRole('button',{name:'Reopen saved Document'}).click();
  await reopening;
  assert.equal(await native.locator('pre').innerText(),'X'+original);
  await inquiry.getByRole('button',{name:'Search',exact:true}).click();
  await inquiry.getByText(/Read-only bounded query/).waitFor();
  assert.match(await inquiry.locator('pre').innerText(),/datapoint/);
  await inquiry.getByRole('button',{name:'Record query'}).click();await inquiry.getByText(/Recorded independent Query execution/).waitFor();
  assert.deepEqual(errors,[]);
  assert.ok((await readdir(root)).every(name=>/^facta\.db(?:-shm|-wal)?$/.test(name)));
  if(process.env.FACTA_SCREENSHOT)await page.screenshot({path:process.env.FACTA_SCREENSHOT});
  console.log(JSON.stringify({browser:browser.version(),actualStockCardex:true,actualNativeOwner:true,sourceTab:true,manualSave:true,readOnlyQuery:true,
    recordedQuery:true,files:await readdir(root),operations:operations.map(row=>row.op)},null,2));
}catch(error){if(page)console.error(await page.locator('body').innerText().catch(()=>''));throw error;}
finally{await browser?.close();if(server&&server.exitCode===null){const exited=once(server,'exit');server.kill();await exited;}await rm(root,{recursive:true,force:true});}
