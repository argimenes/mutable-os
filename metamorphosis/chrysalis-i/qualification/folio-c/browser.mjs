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
import { readEntityStandoffSources } from '../../../../src/knowledge-sqlite/native-standoff.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const Database = createRequire(import.meta.url)('better-sqlite3');
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'folio-c-'));
const cabinet = path.join(root, 'Cabinet'), key = 'Letter.ink';
const evidence = new URL('../../../verification/folio-spatial-fidelity-i/evidence/',import.meta.url);
const reviewed = process.argv.includes('--review');
let initial = await fs.readFile(new URL('initial.ink',evidence),'utf8');
const image = JSON.parse(initial);
const filename = path.join(cabinet,key);
const block = image.blocks.find(b=>b.data.text?.includes('Landucci'));
if (reviewed) {
  block.data.text += ' Landucci.';
  initial = JSON.stringify(image);
}
const lost = process.argv.includes("--lost");
const creation = lost || process.argv.includes("--create");
let creationEvidence;
let intended = randomUUID();
const bulk = process.argv.includes('--bulk');
const missing = randomUUID();
const probability = bulk || process.argv.includes('--probability');
const lorenzo = Array.from({length:5},()=>randomUUID());
const legacy = {id:randomUUID(),type:editionProperties.entityReference,value:intended,meta:{},
  segments:[{id:randomUUID(),block:block.id,anchor:{kind:'range',start:0,end:8}}]};
if (probability) {
  block.data.text = block.data.text.replace('𐌰 Landucci','𐌰 Lorenzo');
  image.standoff[0].segments[0].anchor.end--;
  image.standoff.push(legacy);
  if (bulk) image.standoff.push({...legacy,id:'absent',value:missing,
    meta:{'mutable/epistemic@1':{nomination:'UNDECIDED'}},
    segments:[{...legacy.segments[0],id:'absent-part'}]});
  initial = JSON.stringify(image);
}
const distribution=process.argv.includes('--distribution');
const references=process.argv.includes('--references');
const marco=randomUUID();
function fixtureReference(value,intervals,meta={}) {
  return {id:randomUUID(),type:editionProperties.entityReference,value,meta,
    segments:intervals.map(([start,end])=>({id:randomUUID(),block:block.id,anchor:{kind:'range',start,end}}))};
}
const later=fixtureReference(intended,[[48,56]]);
const alternate=fixtureReference(marco,[[48,56]],{'mutable/epistemic@1':{nomination:'UNDECIDED',certainty:'POSSIBLE'}});
const split=fixtureReference(missing,[[34,56]]);
const multiple=fixtureReference(marco,[[9,14],[57,62]]);
const blue={...fixtureReference('#73b7dd',[[0,8]]),type:'ink/range-background@1'};
const historical={...fixtureReference(true,[[0,8]]),type:'ink/legacy-source-highlight@1'};
const emphasis={...fixtureReference(true,[[0,8]]),type:'core/italic@1'};
const point=fixtureReference(randomUUID(),[[0,1]]);
if (distribution || references) {
  if (distribution) {
    point.segments[0].anchor={kind:'point',at:1,affinity:'after'};
    multiple.segments[1].anchor={kind:'range',start:19,end:26};
    image.standoff.push(point);
  } else image.standoff.push(blue,historical,emphasis);
  image.schema=2;
  image.standoff.push(legacy,later,alternate,split,multiple);
  image.standoff.forEach((p,order)=>{
    Object.assign(p,{order,owner:{kind:'block',block:block.id}});
    p.segments.forEach((segment,index)=>segment.order=index);
  });
  initial=JSON.stringify(image);
}
let identity;

/** Copy the approved continuation, extending only the II text. Use the existing Alias fixture
 * seam once before opening the Cabinet. No import or new extraction. */
async function seed() {
  const asset = image.blocks.find(b=>b.type==='folio/source@1').data.path;
  await fs.mkdir(path.dirname(path.join(cabinet,asset)),{recursive:true});
  await fs.copyFile(new URL('Letter.pdf',evidence),path.join(cabinet,asset));
  await fs.writeFile(filename,initial);
  const graph = openCabinetKnowledge(cabinet,{managed:true});
  try {
    identity = graph.cabinet;
    if (probability) for (const [i,id] of lorenzo.entries())
      graph.write({id,operationId:randomUUID(),expected:null,fields:{name:'Lorenzo '+(i+1),type:'Person'}});
    for (const [id,name] of [[intended,'Luca Landucci'],[marco,'Marco Landucci']])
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
    assert.deepEqual(snapshot,count ? [[probability?'Lorenzo':'Landucci',String(count),'italic']] : []);
  };
  async function selectContinuation() {
    await frame.evaluate((node,end)=>{
      const walk=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
      const locate=offset=>{
        walk.currentNode=node;
        for(let part=walk.nextNode();part;part=walk.nextNode()){
          if(offset<=part.length)return [part,offset];
          offset-=part.length;
        }
      };
      document.getSelection().setBaseAndExtent(...locate(end),...locate(6));
    },reviewed||probability?13:14);
    await app.locator('.folio-cue[data-capture]').waitFor();
  }
  async function invoke() {
    await selectContinuation();
    assert.equal(await command('Scry').count(),1,'stored continuation needs Scry');
    await command('Scry').click();
    await query.waitFor();
    assert.equal(await query.inputValue(),probability?'Lorenzo':reviewed?'Landucc':'Landucci');
    assert.ok(await panel.getByRole('radio',{name:'Linked Text'}).isChecked());
    assert.ok(await policy.isChecked());
    assert.equal(await panel.getByText(/Create Entity|Complete and Link/).count(),0);
  }
  /** II exercises the same stored route with one extra unchecked occurrence.
   * Hold the owner's consent read so an equal-count substitution happens
   * before admission, then explicitly reselect the intended pair. */
  async function exerciseReview() {
    const button = name=>panel.getByRole('button',{name,exact:true});
    const quote = panel.locator('.scry-source');
    assert.equal(await button('Expand').count(),1,'adjustment requires Expand');
    await button('Expand').click();
    assert.equal(await query.inputValue(),'Landucci');
    await query.fill('Luca');
    await button('Compress').click();
    assert.equal(await quote.textContent(),'Landucc');
    assert.equal(await query.inputValue(),'Luca');
    await choose('Word');
    await button('Expand').click();
    assert.equal(await quote.textContent(),'Landucci');
    assert.equal(await query.inputValue(),'Luca');
    await button('Reset').click();
    assert.equal(await query.inputValue(),'Landucci');
    for (let i=0;i<3;i++) await button('Move start left').click();
    assert.equal(await quote.textContent(),'On 𐌰 Landucci');
    assert.match(await panel.locator('.scry-outcome').textContent(),/boundary/);
    await choose('Character');
    for (let i=0;i<5;i++)
      await button('Move start right').click();
    assert.equal(await query.inputValue(),'Landucci');
    await choose('Name');
    await row.filter({hasText:'Luca Landucci'}).click();
    await button('Review other mentions').click();
    const original = panel.locator('.scry-original input');
    const hits = panel.locator('.scry-mention-rows input');
    assert.ok(await original.isChecked());
    assert.equal(await hits.count(),0);
    await panel.getByRole('textbox',{name:'Mention text'}).press('Enter');
    await hits.nth(1).waitFor();
    assert.equal(await hits.count(),2);
    assert.deepEqual(await hits.evaluateAll(rows=>rows.map(r=>r.checked)),[false,false]);
    assert.match(await hits.first().getAttribute('aria-label'),/0–8/);
    // Preview the mounted unchecked addition before inspecting the
    // off-page occurrence. Both retain the same adjusted quote.
    await panel.locator('.scry-mention-rows button').nth(1).click();
    const highlighted = name=>page.evaluate(key=>Array.from(CSS.highlights.get(key)??[],r=>r.toString()),name);
    assert.deepEqual(await highlighted('folio-review'),['Landucci']);
    assert.deepEqual(await highlighted('folio-quote'),['Landucci']);
    await panel.locator('.scry-mention-rows button').first().click();
    assert.match(await panel.locator('.scry-context').textContent(),/Excerpt only/);
    assert.equal(await frame.getAttribute('data-start'),'43');
    assert.deepEqual(await highlighted('folio-review'),[]);
    await hits.first().check();
    const submit = button('Link 2 mentions to Luca Landucci');
    const held = Promise.withResolvers();
    const resume = Promise.withResolvers();
    const intercept = async route=>{
      const request = route.request().postDataJSON();
      if (request.op==='knowledge-search' && request.query?.canonical?.consent) {
        held.resolve();
        await resume.promise;
      }
      await route.continue();
    };
    await page.route('**/file',intercept);
    await submit.click();
    try {
      await Promise.race([held.promise,pause(5000).then(()=>assert.fail('Missing consent request'))]);
      await hits.first().uncheck();
      await hits.nth(1).check();
    } finally { resume.resolve(); }
    await panel.locator('.scry-outcome').filter({hasText:/changed/}).waitFor();
    await page.unroute('**/file',intercept);
    assert.ok(await command('Save').isDisabled());
    await inspect(0);
    await policy.uncheck();
    assert.equal(await panel.locator('.scry-mention input:checked').count(),0);
    await policy.check();
    await original.check();
    await hits.first().check();
    await submit.click();
    await panel.waitFor({state:'detached'});
    assert.deepEqual(await highlighted('folio-quote'),[]);
    await inspect(1);
    await command('Undo').click();
    await inspect(0);
    await command('Redo').click();
    await inspect(1);
  }
  /** Exercise independent effects. Only the second mode withholds a real
   * commit reply until the original frame and Scry presentation retire. */
  async function exerciseCreation() {
    const button = name=>panel.getByRole('button',{name,exact:true});
    const attempts = [];
    const committed = Promise.withResolvers(), release = Promise.withResolvers();
    const name = 'Florentine witness III';
    const db = new Database(path.join(cabinet,'.mutable','mutable.db'),{readonly:true});
    const canonical = ()=>db.prepare('SELECT guid FROM Entity WHERE name=?').pluck().all(name);
    await page.route('**/file',async route=>{
      const body = route.request().postDataJSON();
      if (body.op==='knowledge-search' && JSON.stringify(body.query).includes('IncompleteZero')) {
        const response = await route.fetch();
        return route.fulfill({response,json:{...await response.json(),unresolved:1}});
      }
      if (body.op!=='knowledge-write') return route.continue();
      attempts.push(body);
      if (attempts.length===1)
        return route.fulfill({status:409,json:{error:'Pre-effect refusal',code:'refused'}});
      if (lost && attempts.length===2) {
        const response = await route.fetch();
        assert.ok(response.ok(),await response.text());
        committed.resolve();
        await release.promise;
        return route.fulfill({status:503,json:{error:'Lost receipt',code:'uncertain'}});
      }
      return route.continue();
    });
    await choose('Name');
    await row.nth(1).waitFor();
    const shortcut = panel.locator('button').filter({hasText:/Create “.*and Link/});
    assert.equal(await shortcut.isVisible(),false);
    await button('Create').click();
    await panel.getByLabel('Preferred name').fill(name);
    await button('Back to Entity search').click();
    assert.equal(attempts.length,0);
    await button('Create').click();
    await panel.getByLabel('Preferred name').fill(name);
    await button('Create and Link').click();
    await panel.locator('.scry-outcome').filter({hasText:'Entity not created'}).waitFor();
    assert.deepEqual(canonical(),[]);
    await inspect(0);
    await button('Back to Entity search').click();
    await query.fill('IncompleteZero');
    await panel.getByText(/Partial or unknown coverage/).waitFor();
    assert.equal(await shortcut.isVisible(),false);
    await query.press('Enter');
    assert.equal(attempts.length,1);
    await query.fill(name);
    await shortcut.waitFor();
    for (const flag of ['repeat','isComposing'])
      await query.dispatchEvent('keydown',{key:'Enter',[flag]:true,bubbles:true});
    assert.equal(attempts.length,1);
    await query.fill('Landucci');
    assert.equal(await shortcut.isVisible(),false);
    await row.nth(1).waitFor();
    await query.fill(name);
    await shortcut.waitFor();
    await query.press('Enter');
    if (lost) {
      await Promise.race([committed.promise,pause(10000).then(()=>{throw Error('No committed request');})]);
      await command('Previous Reconstruction page').click();
      await panel.waitFor({state:'detached'});
      release.resolve();
      await command('Next Reconstruction page').click();
      await inspect(0);
      await invoke();
      await button('Retry submitted creation').waitFor();
      assert.equal(attempts.length,2);
      await button('Retry submitted creation').click();
      await button('Use created Entity').waitFor();
      assert.deepEqual(attempts[1].change,attempts[2].change);
      assert.equal(attempts[1].origin,attempts[2].origin);
      await inspect(0);
      await button('Use created Entity').click();
      await button('Link').click();
    }
    await panel.waitFor({state:'detached'});
    assert.equal(attempts.length,lost?3:2);
    intended = attempts[1].change.id;
    assert.equal(attempts[1].change.expected,null);
    assert.ok(attempts[1].change.operationId && attempts[1].origin);
    assert.equal(attempts[1].change.fields.name,name);
    creationEvidence = {lost,attempts:attempts.length,operation:attempts[1].change.operationId,
      zero:'incomplete, IME, repeat and changed query withheld, complete accepted',preEffect:'refused without Link',canonical:canonical(),replay:'0 → 1, same canonical Entity'};
    assert.deepEqual(canonical(),[intended]);
    await inspect(1);
    for (const [action,count] of [['Undo',0],['Redo',1]]) {
      await command(action).click();
      await inspect(count);
      assert.deepEqual(canonical(),[intended]);
    }
    db.close();
  }
  /** Compare native identity with the actual acknowledged saved projection.
   * This one fixture uses one Segment per Property, allowing the Entity,
   * Property and linked extent totals to be independently checked. */
  async function exerciseProbability() {
    const button = name=>panel.getByRole('button',{name,exact:true});
    const disclosure = panel.locator('.scry-references').filter({hasText:'Inspect references'});
    const status = disclosure.locator('.scry-coverage');
    const entries = disclosure.locator('fieldset');
    const db = new Database(path.join(cabinet,'.mutable','mutable.db'),{readonly:true});
    const evidence = [];
    const chosen = i=>disclosure.locator('[data-target="'+lorenzo[i]+'"]');
    const qualified = property=>property.meta['mutable/epistemic@1'];
    const candidates = doc=>doc.standoff.filter(p=>lorenzo.includes(p.value?.id));
    // Retirement can require explicit wire rank and ownership in schema 2.
    // Compare native identity independently of the codec's sparse defaults.
    const identities = doc=>candidates(doc).map(({id,segments,value})=>({
      id,value,segments:segments.map(({id,block,anchor})=>({id,block,anchor})),
    }));
    async function select(i) {
      await choose('Name');
      await row.filter({hasText:'Lorenzo '+(i+1)}).click();
    }
    async function reveal(count) {
      await disclosure.locator('summary').click();
      await status.filter({hasText:count+' of '+count+' intersecting'}).waitFor();
      assert.equal(await entries.count(),count);
    }
    async function lookup(n) {
      await choose('Opened Document');
      await panel.locator('.scry-results .scry-coverage').filter({hasText:new RegExp('^'+n+' matching')}).waitFor();
      assert.equal(await row.count(),n);
    }
    async function decision(i,label,certainty) {
      const item = chosen(i);
      if (certainty) await item.getByLabel('Certainty').selectOption(certainty);
      await item.getByRole('button',{name:label,exact:true}).click();
      await panel.waitFor({state:'detached'});
    }
    async function saveSnapshot(nominated,total) {
      await command('Save').click();
      await app.locator('.folio-status').filter({hasText:'Saved '+key}).waitFor();
      const bytes = await fs.readFile(filename,'utf8');
      const doc = JSON.parse(bytes);
      const token = createHash('sha256').update(bytes).digest('hex');
      const head = db.prepare('SELECT generation FROM NativeStandoffSource WHERE document=?').pluck();
      for (let step=0;step<200 && head.get(doc.owner)!==token;step++) await pause(20);
      assert.equal(head.get(doc.owner),token);
      const projected = db.prepare('SELECT original,targetEntityGuid,isEntityReference FROM NativeStandoffProperty WHERE document=?').all(doc.owner);
      const targets = projected.filter(r=>r.isEntityReference).map(r=>r.targetEntityGuid).sort();
      assert.deepEqual(targets,[intended,...lorenzo.slice(0,nominated)].sort());
      assert.equal(db.prepare('SELECT count(*) FROM NativeLinkedExtent WHERE document=?').pluck().get(doc.owner),nominated+1);
      for (const [index,id] of lorenzo.entries()) {
        const sources = readEntityStandoffSources(db,id,0);
        assert.equal(sources.native.length,index<nominated?1:0);
        assert.equal(sources.more,false);
      }
      assert.equal(candidates(doc).length,total);
      for (const p of doc.standoff)
        assert.deepEqual(JSON.parse(projected.find(r=>JSON.parse(r.original).id===p.id).original),p);
      evidence.push({token,targets,cardexLorenzoSources:nominated,authored:total,bytes:Buffer.byteLength(bytes)});
      return doc;
    }
    await inspect(0);
    if (bulk) {
      await choose('Name');
      await row.nth(4).waitFor();
      await panel.getByText('Elect candidates',{exact:true}).click();
      const choices = panel.locator('details').filter({hasText:'Elect candidates'});
      assert.equal(await choices.locator('input:checked').count(),0);
      for (let i=0;i<5;i++) await choices.getByLabel('Lorenzo '+(i+1)).check();
      await button('Retain undecided (5)').click();
      await panel.waitFor({state:'detached'});
      await command('Undo').click();
      await invoke();
      await reveal(0);
      await button('Cancel').click();
      await panel.waitFor({state:'detached'});
      await command('Redo').click();
    } else for (let i=0;i<5;i++) {
      if (i) await invoke();
      await select(i);
      await button('Retain undecided').click();
      await panel.waitFor({state:'detached'});
      await inspect(0);
    }
    assert.deepEqual(writes,[]);
    assert.equal(await fs.readFile(filename,'utf8'),initial);
    await invoke();
    await lookup(0);
    await reveal(5);
    await disclosure.getByLabel('Reference source').selectOption('saved');
    await status.filter({hasText:'Save first'}).waitFor();
    await disclosure.getByLabel('Reference source').selectOption('live');
    await status.filter({hasText:'Live · 5 of 5'}).waitFor();
    assert.equal(await entries.locator('p').filter({hasText:/^UNDECIDED/}).count(),5);
    await button('Cancel').click();
    await panel.waitFor({state:'detached'});
    const retained = await saveSnapshot(0,5);
    assert.ok(candidates(retained).every(p=>qualified(p).nomination==='UNDECIDED'));
    await invoke();
    await select(0);
    await panel.getByText(/already retained/).waitFor();
    await reveal(5);
    await disclosure.getByLabel('Selected Entity only').check();
    await status.filter({hasText:'1 of 5'}).waitFor();
    assert.equal(await entries.first().getAttribute('data-target'),lorenzo[0]);
    assert.ok(await button('Link').isDisabled());
    await policy.uncheck();
    await button('Link').click();
    await panel.waitFor({state:'detached'});
    await inspect(1);
    await invoke();
    await reveal(6);
    assert.equal(await entries.locator('p').filter({hasText:/^UNDECIDED/}).count(),5);
    await button('Cancel').click();
    await panel.waitFor({state:'detached'});
    await command('Undo').click();
    await inspect(0);
    await invoke();
    await reveal(5);
    await decision(0,'Nominate');
    await inspect(1);
    const nominated = await saveSnapshot(1,5);
    assert.deepEqual(identities(nominated),identities(retained));
    await invoke();
    await lookup(1);
    await reveal(5);
    if (bulk) {
      await disclosure.getByLabel('Reference source').selectOption('document');
      await status.filter({hasText:'7 of 7 Document'}).waitFor();
      assert.equal(await disclosure.locator('[data-property="absent"] q').innerText(),'Landucci');
      assert.equal(await chosen(0).locator('q').innerText(),'Lorenzo');
      const selectDecision = (id,value)=>disclosure.locator('[data-target="'+id+'"]')
        .getByLabel('Set decision').selectOption(value);
      await selectDecision(lorenzo[0],'POSSIBLE');
      await selectDecision(lorenzo[1],'NOMINATED');
      await selectDecision(lorenzo[4],'reject');
      await selectDecision(missing,'reject');
      await button('Apply decisions (4)').click();
      await panel.waitFor({state:'detached'});
      await inspect(2);
      for (const [action,n] of [['Undo',7],['Redo',5]]) {
        await command(action).click();
        await inspect(n===7?1:2);
        await invoke();
        await reveal(n-1-(n===7?1:0));
        await disclosure.getByLabel('Reference source').selectOption('document');
        await status.filter({hasText:n+' of '+n+' Document'}).waitFor();
        assert.equal(await disclosure.locator('[data-property="absent"]').count(),n===7?1:0);
        for (const prop of candidates(nominated).slice(0,n===7?5:4))
          assert.equal(await disclosure.locator('[data-property="'+prop.id+'"]').count(),1);
        await button('Cancel').click();
        await panel.waitFor({state:'detached'});
      }
    } else {
      await decision(0,'Apply certainty','POSSIBLE');
      await invoke();
      await reveal(5);
      await chosen(0).filter({hasText:'NOMINATED · POSSIBLE'}).waitFor();
      await decision(1,'Nominate');
      await inspect(2);
      await invoke();
      await reveal(5);
      await decision(4,'Reject');
      for (const [action,n] of [['Undo',5],['Redo',4]]) {
        await command(action).click();
        await invoke();
        await reveal(n);
        await button('Cancel').click();
        await panel.waitFor({state:'detached'});
      }
    }
    const saved = await saveSnapshot(2,4);
    if (bulk) {
      assert.ok(!saved.standoff.some(p=>p.id==='absent'));
      assert.deepEqual(candidates(saved).slice(2).map(p=>p.meta),candidates(retained).slice(2,4).map(p=>p.meta));
      for (const p of candidates(saved)) {
        assert.deepEqual(p.owner,{kind:'block',block:block.id});
        assert.equal(p.order,retained.standoff.findIndex(old=>old.id===p.id));
      }
    }
    assert.deepEqual(identities(saved),identities(retained).slice(0,4));
    assert.deepEqual(qualified(candidates(saved)[0]),{certainty:'POSSIBLE'});
    assert.deepEqual(saved.standoff.find(p=>p.id===legacy.id).value,intended);
    for (const [i,p] of candidates(saved).entries()) {
      assert.deepEqual(p.value,{family:'entities',namespace:'mutable/cabinet-knowledge@1',id:lorenzo[i],cabinet:identity});
      assert.equal(p.segments[0].block,block.id);
      assert.deepEqual(p.segments[0].anchor,{kind:'range',start:48,end:55});
    }
    await invoke();
    await panel.locator('.scry-results .scry-coverage').filter({hasText:/^2 matching/}).waitFor();
    assert.equal(await row.count(),2);
    await lookup(2);
    await reveal(4);
    for (const origin of ['live','saved']) {
      await disclosure.getByLabel('Reference source').selectOption(origin);
      await status.filter({hasText:(origin==='live'?'Live':'Saved')+' · 4 of 4'}).waitFor();
      for (const filter of ['UNDECIDED','NOMINATED','all']) {
        await disclosure.getByLabel('Reference status').selectOption(filter);
        await status.filter({hasText:(filter==='all'?4:2)+' of 4'}).waitFor();
        if (filter!=='all') assert.equal(await entries.locator('p').filter({hasText:filter}).count(),2);
      }
    }
    await button('Cancel').click();
    await panel.waitFor({state:'detached'});
    assert.deepEqual(writes,[key,key,key]);
    assert.equal(db.prepare('SELECT count(*) FROM Entity').pluck().get(),7);
    db.close();
    return {evidence,...(bulk && {retainedInOneAction:5,documentReplay:[5,7,5],missing,
      mixed:['POSSIBLE','NOMINATED','reject fifth','reject absent']}),retained:identities(retained),final:candidates(saved),
      override:'six separate Properties, five unchanged undecided, Undo',liveLinkedEntities:[0,1,2],
      rejectReplay:[4,5,4],filters:'live and saved 2 nominated + 2 undecided'};
  }
  /** One live References journey. Identical words and coincident styling
   * make lexical lookup, clipped totals and accidental style deletion visible. */
  async function exerciseReferences() {
    const drawer=app.locator('.folio-references');
    const focus=drawer.locator('.folio-focus');
    const targets=drawer.locator('.folio-targets button');
    const find=id=>targets.filter({hasText:id});
    const mode=drawer.getByLabel('Reference qualification');
    const original=app.locator('[aria-label="Original"] .folio-bar span');
    const ink=page.locator('article.folio:visible [stroke*="ink-entity"]');
    const colour=page.locator('article.folio:visible [data-renderer="ink/range-background@1"] path');
    await ink.first().waitFor({state:'attached'});
    const before=await ink.count();
    assert.ok(await drawer.isHidden());
    await command('References').click();
    await find(intended).filter({hasText:'Luca Landucci'}).waitFor();
    await find(marco).filter({hasText:'Marco Landucci'}).waitFor();
    await find(missing).filter({hasText:'Entity unavailable'}).waitFor();
    const labels=await targets.allTextContents();
    assert.equal(labels.length,3);
    assert.equal(await focus.textContent(),'');
    await find(marco).filter({hasText:'1 Mention · 1 undecided'}).click();
    assert.equal(await command('Remove reference').count(),0);
    await drawer.getByLabel('Reference part').selectOption('1');
    assert.equal(await command('Remove reference').count(),0);
    await find(missing).filter({hasText:'1 Mention'}).click();
    assert.equal(await focus.getByRole('button',{name:/Reveal/}).count(),2);
    await command('Remove reference').click();
    await command('Confirm removal').click();
    await find(missing).waitFor({state:'detached'});
    await command('Undo').click();
    await find(missing).waitFor();
    const locations=[];
    async function locate(action,number,property) {
      await command(action).click();
      await focus.getByText('Showing page '+number).waitFor();
      assert.ok((await focus.textContent()).includes(property.id));
      const observation=await app.evaluate(root=>{
        const ranges=[...CSS.highlights.get('folio-focus')];
        const range=ranges[0],node=range.startContainer.parentElement.closest('[data-passage]');
        const box=range.getBoundingClientRect(),desk=node.closest('.folio-desk').getBoundingClientRect();
        return {owner:root.querySelector('.folio-spread').dataset.owner,frame:node.dataset.frame,
          block:node.dataset.passage,start:Number(node.dataset.start),text:range.toString(),ranges:ranges.length,
          width:box.width,height:box.height,visible:box.top<desk.bottom && box.bottom>desk.top};
      });
      const page=image.blocks.find(b=>b.data.pages).data.pages[number-1];
      assert.ok(page.frames.some(f=>f.id===observation.frame));
      assert.equal(observation.owner,image.owner);
      assert.equal(observation.block,block.id);
      assert.equal(observation.text,'Landucci');
      assert.equal(observation.ranges,1);
      assert.ok(observation.width>0 && observation.height>0 && observation.visible);
      assert.equal(await original.innerText(),'1 / 2');
      locations.push({property:property.id,number,...observation});
    }
    await find(intended).filter({hasText:'2 Mentions'}).click();
    await locate('Reveal · p. 1',1,legacy);
    await locate('Next',2,later);
    await locate('Next',1,legacy);
    await locate('Previous',2,later);
    await mode.selectOption('UNDECIDED');
    await find(marco).click();
    await focus.getByText(/UNDECIDED · POSSIBLE/).waitFor();
    await locate('Reveal · p. 2',2,alternate);
    assert.ok(await command('Undo').isDisabled());
    assert.deepEqual(writes,[]);
    await mode.selectOption('NOMINATED');
    await invoke();
    const disclosure=panel.locator('.scry-references').filter({hasText:'Inspect references'});
    await disclosure.locator('summary').click();
    await disclosure.getByLabel('Reference source').selectOption('document');
    const field=property=>disclosure.locator('[data-property="'+property.id+'"]');
    const wording=[];
    for (const property of [legacy,later,alternate,multiple]) {
      const quotes=await field(property).locator('q').allTextContents();
      assert.deepEqual(quotes,property.segments.map(({anchor:a})=>Array.from(block.data.text).slice(a.start,a.end).join('')));
      const locations=await field(property).innerText();
      for (const {anchor:a} of property.segments) assert.ok(locations.includes('['+a.start+', '+a.end+')'));
      wording.push({property:property.id,quotes,locations});
    }
    await field(alternate).getByLabel('Set decision').selectOption('NOMINATED');
    await disclosure.getByRole('button',{name:'Apply decisions (1)'}).click();
    await panel.waitFor({state:'detached'});
    await find(marco).filter({hasText:'2 Mentions · 0 undecided'}).waitFor();
    await find(intended).click();
    await locate('Next',2,later);
    await command('Remove reference').click();
    await command('Confirm removal').click();
    await find(intended).filter({hasText:'1 Mention'}).waitFor();
    await command('Undo').click();
    await find(intended).filter({hasText:'2 Mentions'}).waitFor();
    await command('Clear focus').click();
    await command('Close').click();
    assert.equal(await page.evaluate(()=>CSS.highlights.get('folio-focus')?.size??0),0);
    const paint=frame.locator('[data-highlight]');
    async function highlight(label) {
      await selectContinuation();
      await command('Highlight').click();
      await command(label).click();
    }
    await command('Previous Reconstruction page').click();
    await paint.evaluate(node=>document.getSelection().selectAllChildren(node));
    await app.locator('.folio-cue[data-capture]').waitFor();
    await command('Highlight').click();
    const preview=await app.locator('.folio-highlight q').evaluate(node=>node.style.backgroundColor);
    assert.equal(preview,'rgb(115, 183, 221)');
    await command('Remove highlight').click();
    await paint.waitFor({state:'detached'});
    await command('Undo').click();
    await paint.waitFor();
    assert.equal(await paint.getAttribute('data-highlight'),blue.value);
    await command('Next Reconstruction page').click();
    await highlight('Apply highlight');
    await paint.waitFor();
    assert.equal(await paint.innerText(),'Landucci');
    assert.equal(await paint.evaluate(node=>node.style.fontStyle),'italic');
    await highlight('Remove highlight');
    await paint.waitFor({state:'detached'});
    await command('Undo').click();
    await paint.waitFor();
    assert.equal(await fs.readFile(filename,'utf8'),initial);
    assert.deepEqual(writes,[]);
    await command('Save').click();
    await app.locator('.folio-status').filter({hasText:'Saved '+key}).waitFor();
    const bytes=await fs.readFile(filename,'utf8'),saved=JSON.parse(bytes);
    assert.deepEqual(saved.blocks.map(b=>b.data),image.blocks.map(b=>b.data));
    assert.equal(saved.standoff.length,image.standoff.length+1);
    for (const property of image.standoff) {
      const expected=structuredClone(property);
      if (property===alternate) delete expected.meta['mutable/epistemic@1'].nomination;
      assert.deepEqual(saved.standoff.find(p=>p.id===property.id),expected);
    }
    const mark=saved.standoff.find(p=>p.type==='ink/range-background@1' && p.id!==blue.id);
    assert.equal(mark.value,'#ffe69a');
    assert.equal(mark.segments.length,1);
    assert.equal(mark.segments[0].block,block.id);
    assert.deepEqual(mark.segments[0].anchor,{kind:'range',start:48,end:56});
    const opened=page.waitForResponse(r=>r.url().endsWith('/file') &&
      r.request().postDataJSON()?.op==='read-document-source' && r.request().postDataJSON().key===key);
    await command('Edit in Flint').click();
    await tabs.nth(1).waitFor();
    const proof=await (await opened).json();
    assert.equal(proof.bytes,bytes);
    assert.equal(proof.owner,image.owner);
    await colour.nth(1).waitFor({state:'attached'});
    const fresh=await colour.count();
    await tabs.first().click();
    await flow.waitFor();
    assert.equal(await flow.textContent(),originalFlint);
    await ink.nth(before-1).waitFor({state:'attached'});
    assert.equal(await ink.count(),before);
    assert.equal(await colour.count(),1);
    assert.deepEqual(writes,[key]);
    assert.ok(!graph.includes('knowledge-write'));
    assert.deepEqual(errors,[]);
    return {labels,locations,originalPage:1,qualifiedMentions:[1,2],multiPartRemoval:false,
      unavailableUndo:split,restored:later,highlight:mark,saved:proof.token,writes,graphWrites:0,
      earlierFlintInk:before,wording,preview,restoredBackground:blue,legacyHighlight:historical,earlierBackgrounds:1,freshBackgrounds:fresh};
  }
  /** Drive real controls and measure native DOM Range requests only during
   * this journey. The product carries no measurement counters or test port. */
  async function exerciseDistribution() {
    const drawer=app.locator('.folio-references');
    const controls=drawer.locator('.folio-distribution');
    const choices=controls.locator('.folio-pages button');
    const target=id=>drawer.locator('.folio-targets button').filter({hasText:id});
    const desk=app.locator('[aria-label="Reconstruction page"]');
    const zoom=app.getByLabel('Reconstruction zoom');
    const paths=app.locator('.folio-threads path');
    const original=app.locator('[aria-label="Original"] .folio-bar span');
    const ink=page.locator('article.folio:visible [stroke*="ink-entity"]');
    await ink.first().waitFor({state:'attached'});
    const before=await ink.count();
    const settle=()=>page.evaluate(()=>new Promise(resolve=>{
      let n=5;
      function frame(){if (--n) requestAnimationFrame(frame);else resolve();}
      requestAnimationFrame(frame);
    }));
    const reads=()=>page.evaluate(()=>window.fragmentReads.length);
    await command('References').click();
    await target(marco).filter({hasText:'Marco Landucci'}).waitFor();
    await target(missing).filter({hasText:'Entity unavailable'}).waitFor();
    assert.equal(await controls.locator('[aria-pressed=false]').count(),6);
    const ordinary=await target(marco).innerText();
    assert.ok(ordinary.includes('1 Mention · 1 undecided'));
    await target(missing).click();
    await command('Spine').click();
    const splitPages=await choices.allTextContents();
    assert.deepEqual(splitPages,['Page 1 · 1 Mention','Page 2 · 1 Mention']);
    assert.match(await controls.innerText(),/1 nominated in Document/);
    await target(point.value).click();
    assert.match(await controls.innerText(),/Incomplete placement/);
    assert.ok((await choices.allTextContents()).every(label=>label.includes('unknown')));
    await target(marco).click();
    const multiPages=await choices.allTextContents();
    assert.deepEqual(multiPages,['Page 1 · 1 Mention','Page 2 · 0 Mentions']);
    await command('Minimap').click();
    assert.equal(await controls.locator('.folio-diagram .mentioned').count(),1);
    await command('Gallery').click();
    assert.equal(await controls.locator('.Gallery .folio-diagram').count(),2);
    await command('With mentions').click();
    assert.equal(await choices.count(),1);
    await drawer.getByLabel('Reference part').selectOption('1');
    await command('Reveal · p. 1').click();
    await drawer.getByText('Showing page 1').waitFor();
    const part=await page.evaluate(()=>[...CSS.highlights.get('folio-focus')].map(r=>r.toString()));
    assert.deepEqual(part,['colours']);
    await command('Next Reconstruction page').click();
    await command('Spotlight').click();
    assert.ok(await frame.evaluate(n=>n.classList.contains('folio-dim')));
    await selectContinuation();
    assert.equal(await page.evaluate(()=>document.getSelection().toString()),'Landucci');
    await command('Spotlight').click();
    await target(intended).click();
    await choices.nth(0).click();
    assert.equal(await original.innerText(),'1 / 2');
    await command('Gallery').click();
    await settle();
    await page.evaluate(()=>{
      const read=Range.prototype.getClientRects;
      window.fragmentReads=[];
      Range.prototype.getClientRects=function(){
        const result=read.call(this);
        const node=this.startContainer.parentElement?.closest('[data-passage]');
        if (node) window.fragmentReads.push({frame:node.dataset.frame,wording:this.toString(),
          fragments:[...result].map(r=>[r.left,r.top,r.right,r.bottom])});
        return result;
      };
    });
    await zoom.selectOption('125');
    await settle();
    assert.equal(await reads(),0);
    const locations=[];
    async function observeConnection(expected) {
      await target(intended).scrollIntoViewIfNeeded();
      await paths.first().waitFor({state:'attached'});
      await settle();
      assert.equal(await paths.count(),1);
      const proof=await paths.first().evaluate(path=>{
        const stage=path.closest('.folio-spread');
        const bounds=stage.getBoundingClientRect();
        const frame=stage.querySelector('[data-frame]');
        const row=stage.querySelector('.folio-targets [aria-pressed=true]');
        const edge=path.getPointAtLength(0),tip=path.getPointAtLength(path.getTotalLength());
        const box=row.getBoundingClientRect();
        const hit=window.fragmentReads.at(-1);
        const end=[tip.x+bounds.left,tip.y+bounds.top];
        return {...path.dataset,actualFrame:frame.dataset.frame,block:frame.dataset.passage,
          actualOwner:stage.dataset.owner,target:row.textContent,edge:[edge.x,edge.y],tip:[tip.x,tip.y],
          rowAtEdge:Math.abs(edge.x+bounds.left-box.left)<1 && edge.y+bounds.top>=box.top && edge.y+bounds.top<=box.bottom,
          rangeAtTip:hit.fragments.some(([left,top,right,bottom])=>right>left && bottom>top &&
            Math.abs(end[0]-right)<1 && end[1]>=top && end[1]<=bottom),hit};
      });
      assert.equal(proof.owner,image.owner);
      assert.equal(proof.actualOwner,image.owner);
      assert.equal(proof.property,expected.id);
      assert.equal(proof.block,block.id);
      assert.equal(proof.frame,proof.actualFrame);
      assert.equal(proof.frame,proof.hit.frame);
      assert.equal(proof.hit.wording,'Landucci');
      assert.equal(Number(proof.start),expected.segments[0].anchor.start);
      assert.equal(Number(proof.end),expected.segments[0].anchor.end);
      assert.ok(proof.target.includes(intended));
      assert.ok(proof.rowAtEdge && proof.rangeAtTip,JSON.stringify(proof));
      locations.push(proof);
    }
    await command('Threads').click();
    await observeConnection(legacy);
    await command('Next Reconstruction page').click();
    await observeConnection(later);
    assert.notEqual(locations[0].generation,locations[1].generation);
    const prior=await reads();
    assert.equal(prior,2,'one measured interval for each mount');
    await zoom.selectOption('200');
    await settle();
    assert.ok(await reads()>prior);
    const measured=await reads();
    assert.equal(measured,prior+1,'one invalidated interval after zoom');
    const curve=await paths.first().getAttribute('d');
    await desk.evaluate(node=>node.scrollBy(0,24));
    await settle();
    assert.notEqual(await paths.first().getAttribute('d'),curve);
    assert.equal(await reads(),measured);
    await desk.evaluate(node=>node.scrollTop=node.scrollHeight);
    await settle();
    assert.equal(await paths.count(),0);
    await desk.evaluate(node=>node.scrollTop=0);
    await settle();
    assert.equal(await paths.count(),1);
    assert.equal(await reads(),measured);
    await drawer.getByLabel('Filter entities').fill('Marco');
    await settle();
    assert.equal(await paths.count(),0);
    await drawer.getByLabel('Filter entities').fill('');
    await target(intended).click();
    await command('Threads').click();
    await paths.first().waitFor({state:'attached'});
    await command('Threads').click();
    const off=await reads();
    await desk.evaluate(node=>node.scrollBy(0,30));
    await zoom.selectOption('100');
    await settle();
    assert.equal(await reads(),off);
    assert.equal(await app.locator('.folio-threads').count(),0);
    assert.ok(await command('Undo').isDisabled());
    assert.equal(await original.innerText(),'1 / 2');
    assert.equal(await fs.readFile(filename,'utf8'),initial);
    await target(marco).click();
    await command('Spine').click();
    await invoke();
    const inspection=panel.locator('.scry-references').filter({hasText:'Inspect references'});
    await inspection.locator('summary').click();
    await inspection.locator('[data-property="'+alternate.id+'"]').getByRole('button',{name:'Nominate',exact:true}).click();
    await panel.waitFor({state:'detached'});
    await controls.getByText(/2 nominated in Document/).waitFor();
    const nominated=await choices.allTextContents();
    assert.deepEqual(nominated,splitPages);
    await command('Undo').click();
    await controls.getByText(/1 nominated in Document/).waitFor();
    assert.deepEqual(await choices.allTextContents(),multiPages);
    await command('Close').click();
    assert.ok(await command('Undo').isDisabled());
    // This journey opens no second Flint tab. Inspect the same still
    // mounted original behind Folio without sending a click through it.
    assert.equal(await tabs.count(),1);
    await flow.waitFor();
    assert.equal(await flow.textContent(),originalFlint);
    assert.equal(await ink.count(),before);
    assert.equal(await fs.readFile(filename,'utf8'),initial);
    assert.deepEqual(writes,[]);
    assert.ok(!graph.includes('knowledge-write'));
    assert.deepEqual(errors,[]);
    return {ordinary,split:split.id,splitPages,multiPages,part,nominated,undone:multiPages,
      point:'incomplete, neither page claimed zero',locations,rangeReads:{off:0,beforeZoom:prior,
        afterZoom:measured,additionalOnScroll:0,additionalAfterDisable:0},
      originalPage:1,history:'empty before nomination and after Undo',earlierFlint:before,writes,graphWrites:0};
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
  if (distribution) return exerciseDistribution();
  if (references) return exerciseReferences();
  await command('Next Reconstruction page').click();
  await invoke();
  let probabilityEvidence;
  if (probability) probabilityEvidence = await exerciseProbability();
  else if (creation) await exerciseCreation();
  else if (reviewed) await exerciseReview();
  else {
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
  }
  if (!probability) {
    assert.deepEqual(writes,[]);
    assert.equal(await fs.readFile(filename,'utf8'),initial);
    await command('Save').click();
    await app.locator('.folio-status').filter({hasText:'Saved '+key}).waitFor();
  }
  const saved = JSON.parse(await fs.readFile(filename,'utf8'));
  const links = doc=>doc.standoff.filter(h=>h.type===editionProperties.entityReference);
  const properties = links(saved).sort((a,b)=>a.segments[0].anchor.start-b.segments[0].anchor.start);
  if (!probability) {
    const expected = reviewed ? [0,48] : [48];
    assert.equal(properties.length,expected.length);
    assert.equal(new Set(properties.map(p=>p.id)).size,expected.length);
    assert.equal(new Set(properties.map(p=>p.segments[0].id)).size,expected.length);
    for (const [index,property] of properties.entries()) {
      const start = expected[index];
      assert.deepEqual(property.value,{family:'entities',namespace:'mutable/cabinet-knowledge@1',id:intended,cabinet:identity});
      assert.ok(property.id && property.segments[0].id);
      assert.equal(property.segments.length,1);
      assert.equal(property.segments[0].block,block.id);
      assert.deepEqual(property.segments[0].anchor,{kind:'range',start,end:start+8});
    }
    assert.deepEqual(saved.standoff.filter(h=>!links(saved).includes(h)),image.standoff);
    assert.deepEqual(saved.blocks.map(b=>b.data),image.blocks.map(b=>b.data));
  }
  await command('Previous Reconstruction page').click();
  if (reviewed || probability) assert.deepEqual(await marks.allTextContents(),['Landucci']);
  else await inspect(0);
  // Open while Folio remains mounted. The fresh Flint acquisition must
  // acknowledge this exact native image, including both authored IDs.
  const ink = page.locator('article.folio:visible [stroke*="ink-entity"]');
  if (probability) await ink.first().waitFor({state:'attached'});
  const previousInk = await ink.count();
  if (!probability) assert.equal(previousInk,0);
  const opened = page.waitForResponse(r=>r.url().endsWith('/file') &&
    r.request().postDataJSON()?.op==='read-document-source' && r.request().postDataJSON().key===key);
  await command('Edit in Flint').click();
  await tabs.nth(1).waitFor();
  const proof = await (await opened).json();
  assert.equal(proof.token,createHash('sha256').update(await fs.readFile(filename)).digest('hex'));
  assert.equal(proof.owner,image.owner);
  assert.equal(proof.kind,'native');
  assert.deepEqual(links(JSON.parse(proof.bytes)),links(saved));
  await ink.first().waitFor({state:'attached'});
  if (probability) {
    await ink.nth(previousInk*3-1).waitFor({state:'attached'});
    assert.equal(await ink.count(),previousInk*3);
    probabilityEvidence.flintInkPaths = [previousInk,await ink.count()];
  }
  await tabs.first().click();
  await flow.waitFor();
  assert.equal(await flow.textContent(),originalFlint);
  if (probability) await ink.nth(previousInk-1).waitFor({state:'attached'});
  assert.equal(await ink.count(),previousInk);
  if (!probability) assert.deepEqual(writes,[key]);
  assert.ok(graph.includes('knowledge-search'));
  assert.equal(graph.includes('knowledge-write'),creation);
  assert.deepEqual(errors,[]);
  if (creation) return {creationEvidence,properties,writes,earlierFlint:"unchanged",freshFlint:"exact native image and ink"};
  if (probability) return {probabilityEvidence,writes,graphWrites:0,earlierFlint:'original ink and text',freshFlint:'native identities and new ink'};
  if (reviewed) return {owner:saved.owner,properties,knowledge:[...new Set(graph)],writes,
    adjustment:'backwards, Character, Word, independent query, Reset, frame refusal',
    find:'pinned second, checked first, unchecked third, off-page excerpt',
    preview:'mounted hit and pinned quote, released on withdrawal',sameCountSwap:'refused during consent',policyChange:'checks cleared',replay:'one Undo and Redo',
    earlierFlint:'unchanged',freshFlint:'equal native IDs, targets and extents, rendered Entity ink'};
  return {owner:saved.owner, property:properties[0], fields:['Name × 2','Alias','Opened Document Linked Text'],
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
    page.setDefaultTimeout(7000);
    if (probability || references || distribution) page.on('pageerror',error=>console.error(error.message));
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
