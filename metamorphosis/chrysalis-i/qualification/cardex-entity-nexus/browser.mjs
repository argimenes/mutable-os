/** Focused mounted actual-Cabinet witness for the Entity nexus.
 * Glossary: ../../../ontology/glossary.md#term-qualification, #concept-claim.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, readFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import { createResolver } from '../../application/index.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { localFolder } from '../../host/folder.mjs';
const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json',import.meta.url))('playwright-core');
const workspace=await mkdtemp(join(tmpdir(),'cardex-nexus-browser-')), cabinet=join(workspace,'Research');
let server,browser,page,db;
try{
  await mkdir(join(cabinet,'.mutable'),{recursive:true});
  const store=openCabinetKnowledge(cabinet);
  const actor={id:crypto.randomUUID(),name:'Seed author',createdUtc:new Date().toISOString()};
  const participation={actor,check(){},checkOrigin(){}};
  const entity=(name,type)=>store.write({id:crypto.randomUUID(),operationId:crypto.randomUUID(),expected:null,
    fields:{name,type}},()=>{},participation).record;
  const leo=entity('Leonardo','Person'), luca=entity('Luca','Person'), peer=entity('Peer','Person'), concept=entity('Renaissance painter','Concept');
  const incidence=(role,record)=>({id:crypto.randomUUID(),role,target:record.target});
  const claim={cabinet:store.cabinet,id:crypto.randomUUID(),operationId:crypto.randomUUID(),expected:null,kind:'Trait',
    expression:'Renaissance painting',participants:[incidence('Subject',leo),incidence('AccordingTo',luca)],
    qualifiers:[incidence('type-of',concept)]};
  store.commitClaim(claim,()=>{},participation);
  store.deliverAudit();store.close();
  const resolver=createResolver({...mediaServices(),storage:await localFolder(cabinet)});
  const independent=await resolver.create('Independent.ink',{text:'Unrelated authored text.'});
  await independent.save();independent.close();
  db=new Database(join(cabinet,'.mutable','mutable.db'),{readonly:true});
  server=spawn(process.execPath,['--experimental-strip-types',fileURLToPath(new URL('../../mutable/server.mjs',import.meta.url)),'--cabinet',cabinet],
    {env:{...process.env,MUTABLE_PORT:'0',MUTABLE_SETTINGS_DIR:join(workspace,'settings')},stdio:['ignore','pipe','inherit']});
  const output=createInterface({input:server.stdout});
  const [line]=await once(output,'line');output.close();
  browser=await chromium.launch({channel:'chrome',headless:true});
  page=await browser.newPage({viewport:{width:1620,height:1020}});
  page.setDefaultTimeout(7000);
  const errors=[],requests=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{if(request.url().endsWith('/file')&&request.postData())requests.push(request.postDataJSON().op);});
  await page.goto(line.match(/http:\/\/\S+/)[0]);
  const click=(where,name)=>where.getByRole('button',{name,exact:typeof name==='string'}).click();
  const profile=page.locator('#local-profile');
  await profile.locator('summary').click();
  await profile.getByLabel('New Profile name',{exact:true}).fill('Reader');
  await profile.getByLabel('Declared Actor name',{exact:true}).fill('Scholar');
  await click(profile,'Create Profile');
  await profile.getByLabel('Active Profile').selectOption({label:'Reader · Scholar'});
  await profile.locator('summary').click();
  const flint=page.locator('.pane').filter({has:page.locator('.titlebar strong',{hasText:/^Flint$/})}).first();
  await flint.locator('.tree button').filter({hasText:'Independent.ink'}).click();
  const flow=flint.locator('.folio:visible .flow').filter({hasText:'Unrelated authored text.'});
  await flow.waitFor();
  await click(page.locator('#launcher'),'Cardex');
  const cardex=page.locator('.pane').filter({has:page.locator('.titlebar strong',{hasText:/^cardex$/i})});
  await cardex.getByLabel('Find Entity').fill('Leonardo');
  await cardex.getByLabel('Find Entity').press('Enter');
  await cardex.getByRole('button',{name:/^Leonardo/}).waitFor();
  assert.equal(db.prepare('SELECT count(*) FROM Query').pluck().get(),0);
  await cardex.getByRole('radio',{name:'All',exact:true}).check();
  await click(cardex,'Record search');
  await cardex.getByText(/Search recorded · 1 Entities/).waitFor();
  assert.equal(JSON.parse(db.prepare('SELECT definition FROM Query').pluck().get()).profile,'native-entity-search@2');
  await click(cardex,/^Leonardo/);
  const traits=cardex.getByRole('region',{name:'Traits',exact:true});
  await traits.getByRole('button',{name:/Renaissance painting/}).waitFor();
  assert.equal(await cardex.getByRole('region',{name:'Claims',exact:true}).getByRole('button',{name:/Renaissance painting/}).count(),0);
  if(process.env.CARDEX_EVIDENCE_DIR)await cardex.screenshot({path:join(process.env.CARDEX_EVIDENCE_DIR,'entity-nexus.png')});
  await click(traits,'Connect existing');
  const picker=page.locator('dialog.cardex-picker[open]').last();
  await picker.getByRole('button',{name:'Choose Entity',exact:true}).first().click();
  const nested=page.locator('dialog.cardex-picker[open]').last();
  await nested.getByLabel('Find Entity',{exact:true}).fill('Leonardo');
  await click(nested,/^Leonardo/);
  await picker.getByRole('button',{name:'Choose Entity',exact:true}).last().click();
  await page.locator('dialog.cardex-picker[open]').last().getByLabel('Find Entity',{exact:true}).fill('Luca');
  await click(page.locator('dialog.cardex-picker[open]').last(),/^Luca/);
  await click(picker,'Search');
  await picker.getByRole('button',{name:/Renaissance painting/}).waitFor();
  if(process.env.CARDEX_EVIDENCE_DIR)await picker.screenshot({path:join(process.env.CARDEX_EVIDENCE_DIR,'trait-picker.png')});
  await page.keyboard.press('Escape');
  assert.equal(db.prepare('SELECT count(*) FROM Claim').pluck().get(),1);
  const relations=cardex.getByRole('region',{name:'Relations',exact:true});
  const priorWrites=requests.filter(op=>op==='knowledge-write-relationship'||op==='knowledge-commit-claim').length;
  await flow.focus();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' Saved locally.');
  await flow.filter({hasText:'Saved locally.'}).waitFor();
  const saved=page.waitForResponse(response=>response.url().endsWith('/file')&&response.request().postDataJSON()?.op==='replace');
  await page.keyboard.press(process.platform==='darwin'?'Meta+s':'Control+s');
  assert.ok((await saved).ok());
  assert.match(await readFile(join(cabinet,'Independent.ink'),'utf8'),/Saved locally/);
  assert.equal(requests.filter(op=>op==='knowledge-write-relationship'||op==='knowledge-commit-claim').length,priorWrites);
  await click(relations,'New Relation');
  const draft=page.locator('dialog.cardex-picker[open]').last();
  await draft.getByRole('button',{name:'Choose Entity',exact:true}).click();
  await page.locator('dialog.cardex-picker[open]').last().getByLabel('Find Entity',{exact:true}).fill('Peer');
  await click(page.locator('dialog.cardex-picker[open]').last(),/^Peer/);
  await draft.getByLabel('Relationship type',{exact:true}).fill('knows');
  await click(draft,'Create');
  await relations.getByRole('button',{name:/Leonardo → knows → Peer/}).waitFor();
  assert.equal(db.prepare('SELECT count(*) FROM Relationship WHERE sourceEntityGuid=? AND targetEntityGuid=?').pluck().get(leo.id,peer.id),1);
  assert.equal(requests.filter(op=>op==='knowledge-write-relationship').length,1);
  await click(cardex,'Back to Entities');
  await cardex.getByLabel('Find Entity').fill('Peer');
  await click(cardex,/^Peer/);
  const peerTraits=cardex.getByRole('region',{name:'Traits',exact:true});
  await click(peerTraits,'Connect existing');
  await click(page.locator('dialog.cardex-picker[open]').last(),'Browse all');
  await click(page.locator('dialog.cardex-picker[open]').last(),/Renaissance painting/);
  await click(cardex,'Review connection');
  await cardex.getByText(/Adding this Subject shares the existing Trait/).waitFor();
  await click(cardex,'Connect');
  await peerTraits.getByRole('button',{name:/Renaissance painting/}).waitFor();
  assert.equal(db.prepare('SELECT count(*) FROM Claim').pluck().get(),1);
  assert.equal(db.prepare("SELECT count(*) FROM ClaimParticipant WHERE claimGuid=? AND role='Subject'").pluck().get(claim.id),2);
  await click(peerTraits,'New Trait');
  const qualifier=cardex.getByRole('region',{name:'Qualifier',exact:true});
  await click(qualifier,'Choose Entity');
  await page.locator('dialog.cardex-picker[open]').last().getByLabel('Find Entity',{exact:true}).fill('Renaissance');
  await click(page.locator('dialog.cardex-picker[open]').last(),/^Renaissance painter/);
  await cardex.getByLabel('Claim expression').fill('Different attribution');
  await click(cardex,'Create Trait');
  await peerTraits.getByRole('button',{name:/Different attribution/}).waitFor();
  assert.equal(db.prepare('SELECT count(*) FROM Claim').pluck().get(),2);
  assert.equal(db.prepare("SELECT count(*) FROM ClaimParticipant WHERE claimGuid=? AND role='AccordingTo'").pluck().get(claim.id),1);

  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),ordinaryEnterQueryWrites:0,explicitAllQueryWrites:1,
    nestedSelection:true,traitAndClaimSeparated:true,relationshipWrites:1,exactRelationship:true,unrelatedTypingGraphWrites:0,unrelatedNativeSave:true,sharedTraitSubjects:2,distinctTraitCreated:true},null,2));
}catch(error){if(page){console.error(await page.locator('body').innerText().catch(()=>''));console.error(await page.locator('dialog').evaluateAll(ds=>ds.map(d=>({html:d.outerHTML.slice(0,1500),modal:d.matches(':modal')}))).catch(()=>[]));}throw error;}
finally{
  db?.close();await browser?.close();
  if(server&&server.exitCode===null){const exited=once(server,'exit');server.kill();await exited;}
  await rm(workspace,{recursive:true,force:true});
}
