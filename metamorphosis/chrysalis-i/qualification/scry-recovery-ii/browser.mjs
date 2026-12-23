/** Exercise the two approved stock Scry journeys through the disposable Cabinet
 * and HTTP/CDP observation seams used by Scry I and the residency qualification.
 * Glossary. [Text gap](../../../ontology/glossary.md#term-text-gap) is a scalar
 * boundary in the native Block. Fixture selection through the DOM uses UTF-16.
 * [Publication](../../../ontology/glossary.md#term-publication) is observed after
 * the actual native commit and separately from the file Save. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as pause } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { createResolver } from '../../application/index.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { localFolder } from '../../host/folder.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import { editionProperties } from '../../media/vocabulary.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const scratch = await mkdtemp(join(tmpdir(), 'scry-workstation-'));
const cabinet = join(scratch, 'Cabinet');
const baselineRoot=process.env.SCRY_BASELINE_ROOT;
const entry = baselineRoot ? join(baselineRoot,'metamorphosis/chrysalis-i/mutable/server.mjs') : fileURLToPath(new URL('../../mutable/server.mjs', import.meta.url));
const bundle = baselineRoot ? join(baselineRoot,'metamorphosis/chrysalis-i/dist/mutable/app.js') : fileURLToPath(new URL('../../dist/mutable/app.js', import.meta.url));
const filename = 'Correspondence.ink';
const file = join(cabinet, filename);
const artifacts = process.env.SCRY_ARTIFACTS;
const run = process.argv[2] ?? 'both';
const prose = 'Correspondence\nA note for the Cabinet\n\nThe archivist writes that he waited through the storm.\n' +
  'A later letter mentions the painter. Cafe\u0301 noir is offered.\nThe third letter identifies the collector.\n' +
  'A fresh note credits the donor and the recipient together across a long sentence that wraps in this edition.\n' +
  'The final leaf describes the reader. The index names the witness.';
const peerText = 'A separate edition reports an unrelated passage for input focus.';
let server, browser, page, releaseHeld;

function scalarGap(text, unit) { return [...text.slice(0, unit)].length; }

/** Construct the same native and canonical fixture forms as Phase I. The
 * imported alias is seeded directly in this disposable database before open. */
async function seed() {
  await mkdir(join(cabinet, '.mutable'), { recursive: true });
  const graph = openCabinetKnowledge(cabinet);
  const actor = { id: crypto.randomUUID(), name: 'Fixture author', createdUtc: new Date().toISOString() };
  const grant = { actor, check() {}, checkOrigin() {} };
  const make = (name, type, description) => graph.write({
    id: crypto.randomUUID(), operationId: crypto.randomUUID(), expected: null,
    fields: { name, type, description },
  }, () => {}, grant).record;
  let painter, archivist, botanist, density, plain;
  const cabinetId = graph.cabinet;
  const largeTargets = [];
  let orderFixture = [];
  try {
    painter = make('Leonardo', 'Person', 'Florentine painter and inventor');
    archivist = make('Leonardo', 'Person', 'Milanese archivist and witness');
    botanist = make('Botanist', 'Person', 'One Entity already referenced in the saved passage.');
    if (run !== '2') {
      for (let index = 1; index <= 20; index++)
        make('Leonardo folio ' + String(index).padStart(2, '0'), 'Manuscript', 'Cabinet paging fixture');
    }
    if (run === 'b') {
      density = make('Density fixture ' + 'long preferred name '.repeat(19), 'Person','A long description '.repeat(25));
      plain = make('Density fixture plain', 'Person', '');
    }
    graph.deliverAudit();
  } finally { graph.close(); }
  const db = new Database(join(cabinet, '.mutable', 'mutable.db'));
  try {
    db.prepare('INSERT INTO EntityAlias(guid,entityGuid,alias,aliasKey,origin) VALUES (?,?,?,?,?)')
      .run(crypto.randomUUID(), painter.id, 'Léonard', 'léonard', 'imported');
    if(run==='inline'){
      const insert=db.prepare('INSERT INTO EntityAlias(guid,entityGuid,alias,aliasKey,origin) VALUES (?,?,?,?,?)');
      insert.run(crypto.randomUUID(),painter.id,'the painter','the painter','imported');
      insert.run(crypto.randomUUID(),archivist.id,'the collector','the collector','imported');
      insert.run(crypto.randomUUID(),painter.id,'the reader','the reader','imported');
    }
    if (run === 'large') {
      // Disposable qualification fixture only: create distinct canonical
      // records in one transaction before opening the actual host.
      const insert = db.prepare('INSERT INTO Entity(guid,name,nameKey,typename,createdUtc) VALUES(?,?,?,?,?)');
      db.transaction(() => {
        for (let index = 1; index <= 2101; index++) {
          const id = crypto.randomUUID();
          const name = 'Bulk entity ' + String(index).padStart(4, '0');
          const date = index % 13 === 0 ? null : new Date(Date.UTC(2024, 0, 1 + ((index * 137) % 83))).toISOString();
          insert.run(id, name, name.toLowerCase(), 'Person', date);
          largeTargets.push({ cabinet: cabinetId, namespace: 'mutable/cabinet-knowledge@1', family: 'entities', id });
        }
      })();
    }
    if (run === 'mature') {
      const update = db.prepare('UPDATE Entity SET createdUtc=? WHERE guid=?');
      const names = db.prepare("SELECT guid FROM Entity WHERE nameKey LIKE 'leonardo%' ORDER BY guid").all();
      names.forEach((row,index) => update.run(index===0 ? null : index===1 ? '2024-01-01T24:00:00.000Z' :
        new Date(Date.UTC(2024,0,1+((index*7)%11))).toISOString(),row.guid));
    }
    orderFixture = db.prepare("SELECT guid AS id,nameKey,createdUtc FROM Entity WHERE nameKey LIKE ?").all(run==='large'?'bulk entity%':'leonardo%');
  } finally { db.close(); }

  const repository = createResolver({ ...mediaServices(), storage: await localFolder(cabinet) });
  const edition = await repository.create(filename, { text: prose });
  const peer = await repository.create('Peer.ink', { text: peerText });
  const block = edition.first.id, peerBlock = peer.first.id;
  for (const value of largeTargets) edition.semantics.dispatch({
    kind: 'createProperty', owner: { kind: 'document' }, type: editionProperties.entityReference, value,
    segments: [{ block, anchor: { kind: 'range', start: 0, end: 'Correspondence'.length } }],
  }, edition.revision);
  if (run === 'mature') edition.semantics.dispatch({
    kind:'createProperty', owner:{kind:'document'},type:editionProperties.entityReference,value:botanist.target,
    segments:['the painter','the donor'].map(wording=>({block,anchor:{kind:'range',start:scalarGap(prose,prose.indexOf(wording)),end:scalarGap(prose,prose.indexOf(wording)+wording.length)}})),
  },edition.revision);
  if(run==='linked'||run==='mature'||run==='b'){
    const wording='unrelated passage';
    peer.semantics.dispatch({kind:'createProperty',owner:{kind:'document'},type:editionProperties.entityReference,value:archivist.target,
      segments:[{block:peerBlock,anchor:{kind:'range',start:scalarGap(peerText,peerText.indexOf(wording)),end:scalarGap(peerText,peerText.indexOf(wording)+wording.length)}}]},peer.revision);
  }
  if (run === 'b') {
    const densityText = 'ZQ alpha ZQ gamma';
    const densityDocument = await repository.create('Density.ink',{text:densityText});
    for (const wording of ['ZQ alpha','ZQ gamma']) {
      const start = densityText.indexOf(wording);
      densityDocument.semantics.dispatch({kind:'createProperty',owner:{kind:'document'},type:editionProperties.entityReference,
        value:density.target,segments:[{block:densityDocument.first.id,anchor:{kind:'range',start,end:start+wording.length}}]},densityDocument.revision);
    }
    await densityDocument.save();
    densityDocument.close();
    // Distinct occurrence identities with repeated and distinct original text.
    for (const wording of ['unrelated passage', 'separate edition']) {
      const start = scalarGap(peerText, peerText.indexOf(wording));
      peer.semantics.dispatch({
        kind:'createProperty', owner:{kind:'document'}, type:editionProperties.entityReference,
        value:archivist.target, segments:[{block:peerBlock,anchor:{kind:'range',start,end:start+[...wording].length}}],
      },peer.revision);
    }
  }
  await edition.save();
  await peer.save();
  if(run==='inline'){
    const unrelated=Number(process.env.IEL_UNRELATED??0);
    for(let i=0;i<unrelated;i++){
      const item=await repository.create('Unrelated '+i+'.ink',{text:'Unrelated document '+i+' has independent text and no Entity references.'});
      await item.save();item.close();
    }
  }
  edition.close();
  peer.close();
  return { block, peerBlock, painter, archivist, botanist, actor, orderFixture, cabinetId, density, plain };
}

/** Select one source extent by reconstructing actual browser direction on its
 * flow. The DOM walker counts UTF-16 units and preserves a backwards selection. */
async function select(flow, label) {
  await flow.focus();
  return flow.evaluate((element, label) => {
    const start = element.textContent.indexOf(label);
    if (start < 0) throw Error('Fixture source absent: ' + label);
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const endpoint = at => {
      walker.currentNode = element;
      for (let node; (node = walker.nextNode()); ) {
        if (at <= node.length) return [node, at];
        at -= node.length;
      }
      throw Error('Fixture extent exceeds the flow');
    };
    getSelection().setBaseAndExtent(...endpoint(start + label.length), ...endpoint(start));
    const selection = getSelection();
    const range = selection.getRangeAt(0);
    return {
      reversed: selection.anchorNode === range.endContainer && selection.anchorOffset === range.endOffset,
      lines: new Set([...range.getClientRects()].filter(box => box.width > 0).map(box => box.top)).size,
    };
  }, label);
}

const fixture = await seed();
const results = { executable: process.env.SCRY_EXECUTABLE ?? null };
try {
  if (artifacts) await mkdir(artifacts, { recursive: true });
  server = spawn(process.execPath, ['--experimental-strip-types', entry, '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: join(scratch, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const output = createInterface({ input: server.stdout });
  const [line] = await once(output, 'line');
  output.close();
  const url = line.match(/http:\/\/\S+/)[0];
  browser = await chromium.launch({ channel: 'chrome', headless: true,
    args: ['--disk-cache-size=1048576', '--media-cache-size=1048576', '--disable-component-update'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  page = await context.newPage();
  page.setDefaultTimeout(7000);
  results.browser = await browser.version();
  const errors = [], requests = [];
  const memberReads = [], fieldReads = [], requestSizes=[];
  page.on('pageerror', error => {errors.push(error.message);console.error(error.stack);});
  page.on('request', request => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/file') {
      const body = request.postDataJSON();
      requests.push(body.op);
      requestSizes.push({op:body.op,bytes:Buffer.byteLength(request.postData()??'')});
      if (body.op === 'knowledge-search' || body.op === 'knowledge-saved-linked-text')
        fieldReads.push({op:body.op,query:body.query??null,term:body.term??null,exact:body.exact??null});
      if (body.op === 'knowledge-search' && body.query?.canonical?.members)
        memberReads.push({ keys: body.query.canonical.members.length, bytes: Buffer.byteLength(request.postData() ?? ''), rankOnly: Boolean(body.query.canonical.rankOnly), consent: Boolean(body.query.canonical.consent), sort: body.query.canonical.orderBy, direction: body.query.canonical.direction });
    }
  });
  let creation, consentGate, inlineSearchGate, partialSearchTerm, beforeObservedCreation, failSearch = false;
  await page.route('**/file', async route => {
    const request = route.request();
    if (request.method() !== 'POST') return route.continue();
    const body = request.postDataJSON();
    if(body.op==='knowledge-search'&&partialSearchTerm&&body.query?.term===partialSearchTerm&&!body.query?.canonical?.consent){
      partialSearchTerm=undefined;
      const response=await route.fetch(),result=await response.json();
      return route.fulfill({response,json:{...result,unresolved:1}});
    }
    if (body.op==='knowledge-search'&&inlineSearchGate&&body.query?.term===inlineSearchGate.term&&!body.query?.canonical?.consent) {
      const gate=inlineSearchGate;inlineSearchGate=undefined;
      gate.entered();await new Promise(resolve=>{gate.release=resolve;});
      return route.continue().catch(()=>undefined);
    }
    if (body.op === 'knowledge-search' && failSearch) {
      failSearch = false;
      return route.abort('failed');
    }
    if (body.op === 'knowledge-search' && body.query?.canonical?.consent && consentGate) {
      const gate = consentGate;
      consentGate = undefined;
      if (gate.beforeOwner) {
        gate.entered();
        await new Promise(resolve => { gate.release = resolve; });
        return route.continue().catch(()=>undefined);
      }
      const response = await route.fetch();
      gate.entered();
      await new Promise(resolve => { gate.release = resolve; });
      return route.fulfill({response}).catch(()=>undefined);
    }
    // Inject one authentic, independently attributed canonical write after
    // the Inline observation, before its original write reaches the owner.
    if (body.op === 'knowledge-write' && beforeObservedCreation && body.change?.zeroObservation) {
      const intervene = beforeObservedCreation;
      beforeObservedCreation = undefined;
      const change = { id: crypto.randomUUID(), operationId: crypto.randomUUID(), expected: null,
        fields: { name: intervene.name } };
      const response = await route.fetch({ postData: { ...body, change } });
      assert.ok(response.ok(), await response.text());
      intervene.record = await response.json();
      intervene.originalId = body.change.id;
      return route.continue();
    }
    if (body.op === 'knowledge-write' && creation) {
      const response = await route.fetch();
      creation(await response.json());
      creation = undefined;
      await new Promise(resolve => { releaseHeld = resolve; });
      return route.fulfill({ response });
    }
    return route.continue();
  });
  const bundleLines = (await readFile(bundle, 'utf8')).split('\n');
  const headerLine = bundleLines.findIndex(line => line.includes('const traversal = lease.semantics.openHeaderTraversal(type, revision)'));
  assert.ok(headerLine > 0);
  await page.addInitScript(() => { window.scryHeaderPasses = 0; window.scryWordingPasses = 0; window.ielWork={whole:0,range:0,replace:0,surround:0}; });
  const debuggerSession = await context.newCDPSession(page);
  await debuggerSession.send('Debugger.enable');
  if(run==='inline'){
    for(const [key,source] of [['whole','  readWholeText() {'],['range','  readScalarRange(start, end) {'],['replace','  prepareTextReplacement(start, end, inserted) {'],['surround','  prepareSurroundSplices(splices) {']]){
      const lineNumber=bundleLines.findIndex(line=>line===source);
      if(lineNumber>=0)await debuggerSession.send('Debugger.setBreakpointByUrl',{
        lineNumber:lineNumber+1,url:new URL('/app.js',url).href,condition:'(globalThis.ielWork.'+key+'++,false)',
      });
    }
  }
  // Same non-pausing conditional breakpoint seam as the residency witness.
  const membershipLine = bundleLines.findIndex(line => line.includes('async function acquireMembership('));
  assert.ok(membershipLine > 0);
  await debuggerSession.send('Debugger.setBreakpointByUrl', {
    lineNumber: membershipLine + 1, url: new URL('/app.js', url).href,
    condition: '(globalThis.scryHeaderPasses++, false)',
  });

  const wordingLine = bundleLines.findIndex(line => line.includes('async function matchWording('));
  assert.ok(wordingLine > 0);
  await debuggerSession.send('Debugger.setBreakpointByUrl', {
    lineNumber: wordingLine + 1, url: new URL('/app.js', url).href,
    condition: '(globalThis.scryWordingPasses++, false)',
  });
  await page.goto(url);
  const flint = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Flint$/ }) });
  const tree = name => flint.locator('.tree button').filter({ hasText: name });
  const flow = block => flint.locator('.folio:visible [data-block="' + block + '"] .flow').first();
  const source = flow(fixture.block);
  const scry = page.getByRole('dialog', { name: 'Entity Linking Window', exact: true });
  const menu = page.getByRole('menu', { name: 'Context menu', exact: true });
  const notice = page.locator('#notice');
  await notice.evaluate(node => {
    window.scrySaveReceipts = 0;
    new MutationObserver(() => {
      if (node.textContent === 'Saved Correspondence.ink') window.scrySaveReceipts++;
    }).observe(node, { childList: true });
  });
  const query = scry.getByRole('searchbox', { name: 'Find Entity' });
  const radio = label => scry.getByRole('radio', { name: label, exact: true });
  const button = (label, scope = scry) => scope.getByRole('button', { name: label, exact: true });
  const candidate = label => scry.getByRole('button').filter({ hasText: label }).first();
  await tree(filename).click();
  await source.waitFor();

  async function open(label, editor = source) {
    const selected = await select(editor, label);
    await page.keyboard.press('Shift+F10');
    await menu.getByRole('menuitem', { name: 'Link to Entity…', exact: true }).click();
    await scry.waitFor();
    assert.equal(await scry.locator('.scry-source').textContent(), label);
    // Earlier journeys intentionally exercise canonical retrieval. Select its
    // explicit field now that the approved initial field is Linked Text.
    if (run !== 'b') {
      assert.equal(await radio('Linked Text').isChecked(), true);
      await radio('Name').click();
    }
    return selected;
  }
  async function cancel() {
    await button('Cancel').click();
    await scry.waitFor({ state: 'hidden' });
  }
  // Record real conservative SQL stamp refusals and require a fresh explicit
  // selection and confirmation. A retry is an observed outcome, not a pass of
  // the original gesture. No automated product write is introduced.
  const consentRetries = [];
  async function linkAndObserve(label) {
    const nominated = scry.locator('.scry-candidate[aria-pressed="true"]');
    const key = await nominated.first().getAttribute('data-id');
    const success = notice.getByText(label, { exact: true });
    for (let attempt = 0; attempt < 3; attempt++) {
      await button('Link').click();
      const linked = await Promise.race([scry.waitFor({state:'hidden'}).then(()=>true), button('Retry search').waitFor().then(()=>false)]);
      if (linked) { await success.waitFor(); return; }
      consentRetries.push({label, attempt: attempt+1, outcome: await scry.locator('.scry-outcome').textContent()});
      await button('Retry search').click();
      await scry.locator('.scry-candidate[data-id="' + key + '"]').click();
    }
    assert.fail('Consent retry did not settle');
  }
  async function save() {
    const before = await page.evaluate(() => window.scrySaveReceipts);
    const response = page.waitForResponse(value => new URL(value.url()).pathname === '/file' &&
      value.request().method() === 'POST' && value.request().postDataJSON().op === 'replace' &&
      value.request().postDataJSON().key === filename);
    await button('Save', flint).click();
    assert.ok((await response).ok());
    await page.waitForFunction(count => window.scrySaveReceipts > count, before);
    return JSON.parse(await readFile(file, 'utf8'));
  }
  async function screenshot(name) {
    if (artifacts) await page.screenshot({ path: join(artifacts, name) });
  }
  function references(image) {
    return image.standoff?.filter(mark => mark.type === editionProperties.entityReference) ?? [];
  }
  /** Read the pinned derived observation through the existing SQLite witness
   * seam. Wait only for the exact native bytes acknowledged by the prior Save. */
  async function indexedMembers(owner, token) {
    const database = new Database(join(cabinet, '.mutable', 'mutable.db'), { readonly: true });
    try {
      const deadline = Date.now() + 12000;
      do {
        const current = database.prepare('SELECT generation FROM NativeStandoffSource WHERE document=?').get(owner);
        if (current?.generation === token) {
          const rows = database.prepare(`SELECT original -> '$.value' AS value FROM NativeStandoffProperty
            WHERE document=? AND isEntityReference=1 ORDER BY property`).all(owner);
          return [...new Set(rows.map(row => JSON.parse(row.value).id))].sort();
        }
        await pause(25);
      } while (Date.now() < deadline);
      assert.fail('Exact saved membership generation did not publish.');
    } finally { database.close(); }
  }

  /** Compare actual visible result IDs against a fixture oracle for scalar
   * UTF-8 ordering and canonical ISO insertion order. */
  function orderOracle(sort, descending) {
    const validDate = value => {
      if (!value) return null;
      const date = new Date(value);
      return Number.isFinite(+date) && date.toISOString() === value ? value : null;
    };
    const compare = (a,b) => Buffer.compare(Buffer.from(a),Buffer.from(b));
    return [...fixture.orderFixture].sort((left,right) => {
      const a = sort === 'created' ? validDate(left.createdUtc) : left.nameKey;
      const b = sort === 'created' ? validDate(right.createdUtc) : right.nameKey;
      if (a===null && b!==null) return 1;
      if (b===null && a!==null) return -1;
      return (descending?-1:1)*compare(a??'',b??'') || compare(left.id,right.id);
    }).map(row=>row.id);
  }
  const visibleIds = () => scry.locator('.scry-candidate').evaluateAll(rows=>rows.map(row=>row.dataset.id));
  const pageRetries = [];
  async function verifyTwoPages(sort, descending, count) {
    const expected = orderOracle(sort,descending);
    async function waitIds(ids) {
      return page.waitForFunction(expectedIds => {
        const rows = [...document.querySelectorAll('.scry-candidate')].map(row=>row.dataset.id);
        if (rows.join()===expectedIds.join()) return 'page';
        const retry = [...document.querySelectorAll('.scry-paging button')].find(button=>button.textContent==='Retry search');
        return retry && !retry.hidden && !retry.parentElement.hidden ? 'retry' : false;
      },ids).then(handle=>handle.jsonValue());
    }
    for(let attempt=0;attempt<3;attempt++){
      const first = await waitIds(expected.slice(0,20));
      if(first==='page'){
        assert.deepEqual(await visibleIds(),expected.slice(0,20));
        await button('Next page').click();
        const second = await waitIds(expected.slice(20,40));
        if(second==='page'){
          assert.deepEqual(await visibleIds(),expected.slice(20,40));
          assert.ok((await scry.locator('.scry-coverage[role=status]').textContent()).includes(String(count)));
          await button('Previous page').click();
          if(await waitIds(expected.slice(0,20))==='page') return;
        }
      }
      pageRetries.push({sort,descending,attempt:attempt+1});
      await button('Retry search').click();
    }
    assert.fail('Changed page did not settle after explicit retry');
  }

  if (run === 'inline') {
    const inline = page.getByRole('dialog',{name:'Inline Entity Linking'});
    const nativeText=()=>source.evaluate(element=>[...element.childNodes].filter(node=>!(node instanceof HTMLElement&&node.classList.contains('inline-scry-marker'))).map(node=>node.textContent).join(''));
    const writes=()=>requests.filter(op=>op==='knowledge-write').length;
    async function pair(wording,opener) {
      await select(source,wording);
      await page.keyboard.type(opener);
      await inline.waitFor();
      assert.equal(await source.locator('.inline-scry-marker').count(),2);
    }
    const retries=[];
    async function enterWithRetry(expected) {
      for(let attempt=0;attempt<3;attempt++){
        await page.keyboard.press('Enter');
        const result=await Promise.race([
          inline.waitFor({state:'hidden'}).then(()=>true),
          inline.getByText(/changed.*Retry search/i).waitFor().then(()=>false),
        ]);
        if(result)return;
        retries.push({expected,attempt:attempt+1});
        await inline.getByRole('button',{name:'Retry search',exact:true}).click();
        await inline.getByText(expected,{exact:true}).waitFor();
      }
      assert.fail('Inline action never settled after explicit Retry');
    }
    const original=await readFile(file);
    // Actual ordinary closed-tool typing workload, with independent Cabinet
    // growth. No saved/native search, snapshot or repository demand triggered.
    await select(source,'the witness');await page.keyboard.press('ArrowRight');
    const closedBegin=requests.length,closedTime=performance.now();
    const closedCounters=await page.evaluate(()=>({...window.ielWork}));
    for(const char of 'abcdefghij')await page.keyboard.insertText(char);
    assert.ok((await nativeText()).includes('the witnessabcdefghij'));
    const closedElapsed=performance.now()-closedTime;
    const closedAfter=await page.evaluate(()=>({...window.ielWork}));
    const closedWork=Object.fromEntries(Object.keys(closedCounters).map(key=>[key,closedAfter[key]-closedCounters[key]]));
    assert.deepEqual(requests.slice(closedBegin).filter(op=>op.startsWith('knowledge-')||op==='read-document-source'||op==='replace'),[]);
    await page.keyboard.press('Meta+z');assert.equal(await nativeText(),prose);
    if(process.env.IEL_CLOSED_ONLY==='1'){
      results.inlineClosed={elapsedMs:closedElapsed,work:closedWork,unrelated:Number(process.env.IEL_UNRELATED??0),knowledgeRequests:0};
    }else{
    await pair('the painter','[[');
    assert.equal(await nativeText(),prose);
    const painterRow=inline.locator('.inline-scry-results button[aria-pressed="true"]');
    await painterRow.filter({hasText:'Florentine painter and inventor'}).waitFor();
    const positiveBegin=requestSizes.length,positiveTime=performance.now();
    await page.keyboard.press('Enter');
    await inline.waitFor({state:'hidden'});
    const stableSelection={elapsedMs:performance.now()-positiveTime,requests:requestSizes.slice(positiveBegin)};
    assert.equal(stableSelection.requests.filter(r=>r.op==='knowledge-references').length,1);
    assert.equal(stableSelection.requests.filter(r=>r.op==='knowledge-search').length,1);
    const completed=prose.replace('the painter','Leonardo');
    assert.equal(await nativeText(),completed);
    assert.deepEqual(await readFile(file),original);
    await pair('the collector','((');
    await inline.locator('.inline-scry-results button[aria-pressed="true"]').filter({hasText:'Milanese archivist and witness'}).waitFor();
    if(process.env.SI_WITNESS==='1'){
      const unrelatedEntity=new Database(join(cabinet,'.mutable','mutable.db'));
      try{unrelatedEntity.prepare('UPDATE Entity SET description=?,revision=revision+1 WHERE guid=?').run('Updated independent fixture',fixture.botanist.id);}
      finally{unrelatedEntity.close();}
    }
    await page.keyboard.press('Enter');await inline.waitFor({state:'hidden'});
    assert.equal(await nativeText(),completed);
    const linked=await save();
    assert.deepEqual(references(linked).map(mark=>mark.value.id).sort(),[fixture.painter.id,fixture.archivist.id].sort());
    await pair('the donor','[[');
    await inline.getByText('0 matching Entities',{exact:true}).waitFor();
    const beforeCreate=writes();
    const nonmatching = process.env.SI_WITNESS === '1' ? {name:'Independent canonical change'} : undefined;
    beforeObservedCreation = nonmatching;
    if(nonmatching){await page.keyboard.press('Enter');await inline.waitFor({state:'hidden'});}
    else await enterWithRetry('0 matching Entities');
    if(nonmatching)assert.ok(nonmatching.record?.id);
    assert.equal(writes(),beforeCreate+1);assert.equal(await nativeText(),completed);
    const pendingRead={term:'Leonardo',entered:undefined,release:undefined};
    const readArrival=new Promise(resolve=>{pendingRead.entered=resolve;});
    inlineSearchGate=pendingRead;
    await pair('Leonardo','((');
    await readArrival;
    await page.keyboard.press('Enter');assert.equal(writes(),beforeCreate+1);assert.equal(await nativeText(),completed);
    await inline.getByRole('button',{name:'Create and Link · ⌘Enter',exact:true}).waitFor();
    await page.waitForFunction(()=>[...document.querySelectorAll('.inline-scry-drawer button')].some(button=>button.textContent==='Create and Link · ⌘Enter'&&!button.disabled));
    await page.keyboard.press('Meta+Enter');await inline.waitFor({state:'hidden'});
    pendingRead.release();
    assert.equal(writes(),beforeCreate+2);
    assert.equal(await nativeText(),completed);
    await pair('the reader','[[');
    await page.keyboard.press('Escape');await inline.waitFor({state:'hidden'});
    assert.equal(await nativeText(),completed);
    await pair('the reader','[[');
    await source.locator('.inline-scry-marker').last().evaluate(marker=>{
      const range=document.createRange();range.setStartBefore(marker);range.collapse(true);
      getSelection().removeAllRanges();getSelection().addRange(range);
    });
    await page.keyboard.type(']]');await inline.waitFor({state:'hidden'});
    const literal=completed.replace('the reader','[[the reader]]');
    assert.equal(await nativeText(),literal);
    await button('Undo',flint).click();assert.equal(await nativeText(),completed);
    await button('Redo',flint).click();assert.equal(await nativeText(),literal);
    assert.equal(await inline.count(),0);
    await button('Undo',flint).click();assert.equal(await nativeText(),completed);
    await select(source,'the witness');await page.keyboard.press('ArrowRight');
    await page.keyboard.type('[');await page.keyboard.press('Escape');
    assert.equal(await nativeText(),completed.replace('the witness','the witness['));
    await button('Undo',flint).click();assert.equal(await nativeText(),completed);
    assert.equal(await inline.count(),0);
    // Active source edits outside the captured wording must preserve the
    // query and renew only the exact local occurrence.
    await pair('the reader','[[');
    await inline.locator('.inline-scry-results button[aria-pressed="true"]').waitFor();
    const activeBegin=requests.length,activeTime=performance.now();
    const activeBefore=await page.evaluate(()=>({...window.ielWork}));
    await select(source,'the witness');await page.keyboard.press('ArrowRight');
    await page.keyboard.insertText('X');assert.equal(await inline.isVisible(),true);
    await page.keyboard.press('Meta+z');assert.equal(await nativeText(),completed);
    await page.keyboard.press('Meta+Shift+z');assert.ok((await nativeText()).includes('the witnessX'));
    await page.keyboard.press('Meta+z');assert.equal(await nativeText(),completed);
    const activeElapsed=performance.now()-activeTime;
    const activeAfter=await page.evaluate(()=>({...window.ielWork}));
    const activeWork=Object.fromEntries(Object.keys(activeBefore).map(key=>[key,activeAfter[key]-activeBefore[key]]));
    assert.deepEqual(requests.slice(activeBegin).filter(op=>op.startsWith('knowledge-')),[]);
    // Held exact action is withdrawn by a same-Block edit even when the
    // query/page remains eligible and looks identical.
    const inlineHeld={entered:undefined,release:undefined,beforeOwner:false};
    const inlineArrival=new Promise(resolve=>{inlineHeld.entered=resolve;});
    consentGate=inlineHeld;
    const invalidateBegin=requestSizes.length,invalidateTime=performance.now();
    await page.keyboard.press('Enter');await inlineArrival;
    await select(source,'the witness');await page.keyboard.press('ArrowRight');await page.keyboard.insertText('Y');
    inlineHeld.release();await inline.waitFor();await page.keyboard.press('Meta+z');
    await page.keyboard.press('Escape');await inline.waitFor({state:'hidden'});
    assert.equal(await nativeText(),completed);
    const invalidatedSelection={elapsedMs:performance.now()-invalidateTime,requests:requestSizes.slice(invalidateBegin)};
    // Word/Character endpoint motion, native presentation and exact cancellation.
    await pair('Caf','[[');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+ArrowRight');
    const capture=()=>source.evaluate(element=>{
      const [open,close]=element.querySelectorAll('.inline-scry-marker');
      const range=document.createRange();range.setStartAfter(open);range.setEndBefore(close);return range.toString();
    });
    assert.equal(await capture(),'Cafe\u0301');
    await page.keyboard.press('Shift+ArrowLeft');assert.equal(await capture(),'Caf');
    await page.keyboard.press('Meta+Shift+ArrowLeft');assert.equal(await capture(),' Caf');
    await page.keyboard.press('Meta+Shift+ArrowRight');assert.equal(await capture(),'Caf');
    await page.keyboard.press('Escape');await inline.waitFor({state:'hidden'});
    assert.equal(await nativeText(),completed);
    // Native punctuation input pasting as a string and undo do not invoke a pair.
    await select(source,'the witness');await page.keyboard.press('ArrowRight');
    await source.evaluate(element=>{
      const data=new DataTransfer();data.setData('text/plain','[[');
      element.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}));
    });
    assert.equal(await inline.count(),0);assert.ok((await nativeText()).includes('the witness[['));
    await page.keyboard.press('Meta+z');assert.equal(await nativeText(),completed);
    // Physical lone punctuation is installed by the real manual Save path.
    await select(source,'the witness');await page.keyboard.press('ArrowRight');await page.keyboard.type('[');
    const pendingSaved=await save();
    const pendingText=pendingSaved.blocks.find(block=>block.id===fixture.block).data.text;
    assert.ok(pendingText.includes('the witness['));assert.equal(await inline.count(),0);
    await button('Undo',flint).click();
    assert.equal(await nativeText(),completed);
    // A completed creation receiver is independent of the canceled source.
    await pair('the recipient','((');
    await inline.getByText('0 matching Entities',{exact:true}).waitFor();
    const ack=new Promise(resolve=>{creation=resolve;});
    await page.keyboard.press('Enter');const createReceipt=await ack;assert.ok(createReceipt.id);
    await page.keyboard.press('Escape');await inline.waitFor({state:'hidden'});
    releaseHeld();
    await pair('the witness','((');
    await inline.getByRole('button',{name:'Link recovered Entity'}).waitFor();
    await inline.getByRole('button',{name:'Link recovered Entity'}).click();
    await inline.waitFor({state:'hidden'});
    assert.equal(await nativeText(),completed);
    const finalSaved=await save();
    assert.ok(references(finalSaved).some(mark=>mark.value.id===createReceipt.id));
    // Actual new physical opener at word start, mid-word suffix and empty
    // point; plain Enter at empty capture and outward seam deletion.
    await select(source,'the reader');await page.keyboard.press('ArrowLeft');await page.keyboard.type('[[');
    await inline.waitFor();assert.equal(await capture(),'the');
    await page.keyboard.press('Backspace');await inline.waitFor({state:'hidden'});
    assert.equal(await nativeText(),completed);
    await select(source,'reader');await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowRight');await page.keyboard.type('((');
    await inline.waitFor();assert.equal(await capture(),'eader');
    await page.keyboard.press('Escape');await inline.waitFor({state:'hidden'});
    await select(source,'the witness');await page.keyboard.press('End');await page.keyboard.type('[[');
    await inline.waitFor();assert.equal(await capture(),'');
    const beforeEmpty=writes();
    await page.keyboard.press('Enter');assert.equal(writes(),beforeEmpty);assert.equal(await nativeText(),completed);
    await page.keyboard.press('Escape');await inline.waitFor({state:'hidden'});
    // Browser delivered physical pending mismatch and actual IME composition.
    await select(source,'the witness');await page.keyboard.press('ArrowRight');await page.keyboard.type('[x');
    assert.ok((await nativeText()).includes('the witness[x'));assert.equal(await inline.count(),0);
    await page.keyboard.press('Meta+z');await page.keyboard.press('Meta+z');assert.equal(await nativeText(),completed);
    const inlineIme=await context.newCDPSession(page);
    await select(source,'the witness');await page.keyboard.press('ArrowRight');
    await inlineIme.send('Input.imeSetComposition',{text:'[[',selectionStart:2,selectionEnd:2});
    await inlineIme.send('Input.insertText',{text:'[['});
    assert.equal(await inline.count(),0);assert.ok((await nativeText()).includes('the witness[['));
    await page.keyboard.press('Meta+z');assert.equal(await nativeText(),completed);
    // Actual current canonical page: automatic first nomination, physical
    // digit/arrow and paging changes remain read-only.
    await pair('Leonardo','((');
    await inline.locator('.inline-scry-results button').first().waitFor();
    const navWrites=writes();
    const firstPageLabels=await inline.locator('.inline-scry-results button').allTextContents();
    await page.keyboard.press('Control+Digit2');
    assert.equal(await inline.locator('.inline-scry-results button').nth(1).getAttribute('aria-pressed'),'true');
    await page.keyboard.press('ArrowUp');
    assert.equal(await inline.locator('.inline-scry-results button').first().getAttribute('aria-pressed'),'true');
    await page.keyboard.press('Control+ArrowRight');
    await inline.locator('.inline-scry-results button').first().filter({hasText:/folio/}).waitFor();
    await page.keyboard.press('Control+ArrowLeft');
    await page.waitForFunction(expected=>JSON.stringify([...document.querySelectorAll('.inline-scry-results button')].map(row=>row.textContent))===JSON.stringify(expected),firstPageLabels);
    assert.equal(writes(),navWrites);
    await page.keyboard.press('Escape');await inline.waitFor({state:'hidden'});
    // Owner failure and an explicit partial-zero fixture cannot dispatch Enter.
    failSearch=true;await pair('the recipient','[[');
    await page.waitForFunction(()=>{const t=document.querySelector('.inline-scry-drawer p');return t&&!/Searching|Opening/.test(t.textContent);});
    await page.keyboard.press('Enter');assert.equal(writes(),navWrites);
    await page.keyboard.press('Escape');await inline.waitFor({state:'hidden'});
    partialSearchTerm='the witness';await pair('the witness','[[');
    await inline.getByText(/0 matching Entities.*Partial coverage/).waitFor();
    await page.keyboard.press('Enter');assert.equal(writes(),navWrites);
    await page.keyboard.press('Escape');await inline.waitFor({state:'hidden'});
    let changedZero;
    if(process.env.SI_WITNESS==='1'){
      await pair('the recipient','((');
      await inline.getByText('0 matching Entities',{exact:true}).waitFor();
      changedZero={name:'the recipient'};beforeObservedCreation=changedZero;
      await page.keyboard.press('Enter');
      await inline.getByText('Entity matches changed. Choose the current result.',{exact:true}).waitFor();
      const nominee=inline.locator('.inline-scry-results button[aria-pressed="true"]');
      await nominee.filter({hasText:'the recipient'}).waitFor();
      const actual=new Database(join(cabinet,'.mutable','mutable.db'));
      try{assert.equal(actual.prepare('SELECT count(*) FROM Entity WHERE guid=?').pluck().get(changedZero.originalId),0);}
      finally{actual.close();}
      assert.equal(await nativeText(),completed);
      await page.keyboard.press('Enter');await inline.waitFor({state:'hidden'});
      assert.equal(await nativeText(),completed);
    }
    // Actual canonical rename between displayed nomination and explicit action.
    await pair('the reader','[[');
    await inline.locator('.inline-scry-results button[aria-pressed="true"]').waitFor();
    const renameDb=new Database(join(cabinet,'.mutable','mutable.db'));
    try{renameDb.prepare('UPDATE Entity SET name=?,nameKey=?,revision=revision+1 WHERE guid=?').run('Leonardo Renamed','leonardo renamed',fixture.painter.id);}
    finally{renameDb.close();}
    await page.keyboard.press('Enter');
    await inline.getByText('Preferred wording changed. Confirm the current result.',{exact:true}).waitFor();
    assert.equal(await nativeText(),completed);
    await inline.locator('.inline-scry-results button[aria-pressed="true"]').filter({hasText:'Leonardo Renamed'}).waitFor();
    await page.keyboard.press('Enter');await inline.waitFor({state:'hidden'});
    assert.equal(await nativeText(),completed.replace('the reader','Leonardo Renamed'));
    await button('Undo',flint).click();assert.equal(await nativeText(),completed);
    results.inline={...(nonmatching&&{nonmatchingCanonicalCreation:true,matchingCreationRefused:!!changedZero?.record}),closedWork,activeWork,freshWordSuffixEmpty:true,actualImeNoInvocation:true,physicalPendingMismatch:true,physicalCtrlPaging:true,pendingPlainEnterRefused:true,failedAndPartialZeroRefused:true,squareNameDriftRequiresFresh:true,retries,activeRebaseUndoRedo:true,invalidatedSelection,stableSelection,closedElapsed,activeElapsed,unrelated:Number(process.env.IEL_UNRELATED??0),nativePasteNoInvocation:true,pendingSaved:true,receiptRecovery:true,wordCharacterMotion:true,literalClose:true,physicalPendingEscape:true,positiveSquare:true,positiveRound:true,zeroEnter:true,forceEnter:true,cancelNative:true,actualGraphWrites:writes(),fieldReads};
    }
  }
  if (run === 'b') {
    // Compare the mounted presentation and actual qualified routes using the
    // independent persisted fixture identities. The old default fails here.
    await open('the painter');
    assert.equal(await radio('Linked Text').isChecked(), true, 'Linked Text is the initial eligible field');
    const before = requests.length;
    const boundary = scry.getByRole('group',{name:'Boundary unit'});
    assert.deepEqual(await boundary.getByRole('radio').evaluateAll(options=>options.map(option=>option.parentElement.textContent)), ['Word','Character']);
    assert.equal(await radio('Character').isChecked(), true);
    const controls = ['Expand','Compress','Move start left','Move start right'];
    for (const label of controls) assert.equal(await button(label).count(),1);
    const queryBox = await query.boundingBox(), createBox = await button('Create').boundingBox();
    assert.ok(createBox.x >= queryBox.x + queryBox.width - 1 && Math.abs(createBox.y-queryBox.y)<8);
    await query.fill('held independent');
    await button('Expand').click();
    assert.equal(await scry.locator('.scry-source').textContent(),'the painter.');
    await button('Compress').click();
    await button('Move start left').click();
    assert.equal(await scry.locator('.scry-source').textContent(),' the painter');
    await button('Move start right').click();
    assert.equal(await query.inputValue(),'held independent');
    await radio('Word').click();
    await button('Expand').click();
    assert.equal(await scry.locator('.scry-source').textContent(),'the painter. Cafe\u0301');
    await button('Compress').click();
    await button('Move start left').click();
    await button('Move start right').click();
    const adjusted = await scry.locator('.scry-source').textContent();
    await button('Reset').click();
    assert.equal(await query.inputValue(),adjusted);
    assert.equal(await radio('Linked Text').isChecked(),true);
    await radio('Name').click();
    await radio('Exact').click();
    await query.fill('Botanist');
    await candidate('Botanist').waitFor();
    assert.deepEqual(await visibleIds(),[fixture.botanist.id]);
    await radio('Contains').click();
    await query.fill('Botan');
    await candidate('Botanist').waitFor();
    assert.deepEqual(await visibleIds(),[fixture.botanist.id]);
    await radio('Exact').click();
    await radio('Alias').click();
    await query.fill('Léonard');
    await candidate('Leonardo').waitFor();
    assert.deepEqual(await visibleIds(),[fixture.painter.id]);
    await candidate('Leonardo').click();
    await button('Details').click();
    await scry.getByText('Alias (imported): Léonard',{exact:true}).waitFor();
    await button('Close Details').click();
    await radio('Contains').click();
    await query.fill('Léon');
    await candidate('Leonardo').waitFor();
    assert.deepEqual(await visibleIds(),[fixture.painter.id]);
    await radio('Name').click();
    await query.fill('Density fixture');
    const longRow=scry.locator('.scry-candidate[data-id="'+fixture.density.id+'"]');
    const plainRow=scry.locator('.scry-candidate[data-id="'+fixture.plain.id+'"]');
    await longRow.waitFor();await plainRow.waitFor();
    assert.equal(await plainRow.locator(':scope > *').count(),1);
    assert.equal(await longRow.locator(':scope > *').count(),2);
    assert.ok(await longRow.evaluate(row=>[...row.children].every(c=>c.scrollWidth>c.clientWidth && getComputedStyle(c).textOverflow==='ellipsis')));
    await radio('Linked Text').click();
    await query.fill('ZQ');
    await scry.getByText(/1 matching Entity · 2 matching saved ranges/).waitFor();
    assert.deepEqual(await visibleIds(),[fixture.density.id]);
    const originalWording=await longRow.locator('.scry-linked-wording').textContent();
    assert.ok(originalWording.includes('ZQ alpha')&&originalWording.includes('ZQ gamma'));
    assert.equal(await longRow.locator(':scope > *').count(),3);
    await page.setViewportSize({width:550,height:680});
    await longRow.scrollIntoViewIfNeeded();
    assert.ok(await longRow.evaluate(row=>[...row.children].every(c=>getComputedStyle(c).whiteSpace==='nowrap')));
    await screenshot('refinement-b-density-compact.png');
    await page.setViewportSize({width:1440,height:950});
    await radio('Exact').click();
    await query.fill('the witness');
    await scry.getByText(/0 matching Entities · 0 matching saved ranges/).waitFor();
    await query.fill('unrelated passage');
    await scry.getByText(/1 matching Entity · 2 matching saved ranges/).waitFor();
    assert.deepEqual(await visibleIds(),[fixture.archivist.id]);
    await radio('Contains').click();
    await query.fill('e');
    await scry.getByText(/1 matching Entity · 3 matching saved ranges/).waitFor();
    const row = scry.locator('.scry-candidate');
    assert.deepEqual(await visibleIds(),[fixture.archivist.id]);
    assert.ok(await row.evaluate(r=>r.children.length<=3 && [...r.children].every(c=>getComputedStyle(c).whiteSpace==='nowrap')));
    await row.click();
    await button('Details').click();
    await scry.getByText('Linked Text · 3 matching saved ranges',{exact:true}).waitFor();
    await scry.getByText(/Saved Peer.ink · Document/).first().waitFor();
    await button('Close Details').click();
    await screenshot('refinement-b-wide.png');
    await page.setViewportSize({width:550,height:680});
    await row.scrollIntoViewIfNeeded();
    assert.ok(await row.evaluate(r=>r.children.length<=3 && [...r.children].every(c=>getComputedStyle(c).whiteSpace==='nowrap')));
    await screenshot('refinement-b-compact.png');
    await page.setViewportSize({width:1440,height:950});
    const savedBefore = await readFile(file);
    // A detached row still carrying the same identity cannot link after a
    // replacement query. A current double-click can, through the same consent.
    const detached = await row.elementHandle();
    await query.fill('the witness');
    await scry.getByText(/0 matching Entities · 0 matching saved ranges/).waitFor();
    await detached.evaluate(element=>element.dispatchEvent(new MouseEvent('dblclick',{bubbles:true})));
    assert.equal(await scry.isVisible(),true);
    await query.fill('e');
    await scry.getByText(/1 matching Entity · 3 matching saved ranges/).waitFor();
    const held = {entered:undefined,release:undefined,beforeOwner:false};
    const arrival = new Promise(resolve=>{held.entered=resolve;});
    consentGate=held;
    await row.dblclick();
    await arrival;
    const consentCount=memberReads.filter(read=>read.consent).length;
    await row.dblclick();
    assert.equal(memberReads.filter(read=>read.consent).length,consentCount);
    await query.fill('the witness');
    held.release();
    await scry.getByText(/0 matching Entities · 0 matching saved ranges/).waitFor();
    assert.equal(await scry.isVisible(),true);
    assert.deepEqual(await readFile(file),savedBefore);
    await query.fill('e');
    await scry.getByText(/1 matching Entity · 3 matching saved ranges/).waitFor();
    const sourceGate={entered:undefined,release:undefined,beforeOwner:false};
    const sourceArrival=new Promise(resolve=>{sourceGate.entered=resolve;});
    consentGate=sourceGate;
    await row.dblclick();
    await sourceArrival;
    await select(source,'the witness');
    await page.keyboard.press('End');
    await page.keyboard.insertText('X');
    await scry.waitFor({state:'hidden'});
    sourceGate.release();
    await button('Undo',flint).click();
    assert.equal(await source.textContent(),prose);
    await open(adjusted);
    await query.fill('e');
    await scry.getByText(/1 matching Entity · 3 matching saved ranges/).waitFor();
    await row.dblclick();
    await scry.waitFor({state:'hidden'});
    await notice.getByText('Passage linked to Leonardo',{exact:true}).waitFor();
    assert.deepEqual(await readFile(file),savedBefore);
    const image = await save();
    assert.equal(references(image).length,1);
    assert.equal(references(image)[0].value.id,fixture.archivist.id);
    await button('Undo',flint).click();
    assert.equal(references(await save()).length,0);
    await button('Redo',flint).click();
    const finalImage = await save();
    assert.equal(references(finalImage).length,1);
    const ref = references(finalImage)[0];
    const range = ref.segments[0].anchor;
    const savedWording = [...prose].slice(range.start,range.end).join('');
    const beforeClosed = requests.length;
    await select(source,'the painter');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.insertText('X');
    const liveWording = savedWording.replace('the painter','tXhe painter');
    assert.ok((await source.textContent()).includes('tXhe painter'));
    assert.deepEqual(requests.slice(beforeClosed).filter(op=>op.startsWith('knowledge-')),[]);
    await open('the collector');
    await radio('Opened Document').click();
    await radio('Exact').click();
    await query.fill(liveWording);
    await candidate('Leonardo').waitFor();
    assert.deepEqual(await visibleIds(),[fixture.archivist.id]);
    await radio('Cabinet').click();
    await scry.getByText(/0 matching Entities · 0 matching saved ranges/).waitFor();
    await query.fill(savedWording);
    await scry.getByText(/1 matching Entity · 1 matching saved range/).waitFor();
    await cancel();
    await button('Undo',flint).click();
    const savedToken = createHash('sha256').update(await readFile(file)).digest('hex');
    assert.deepEqual(await indexedMembers(finalImage.owner,savedToken),[fixture.archivist.id]);
    // Restart the actual host with the same Cabinet; no browser cache is an
    // oracle for the new host query. Verify original DB and qualified identity.
    await page.goto('about:blank');
    const stopped = once(server,'exit');
    server.kill();
    await stopped;
    server = spawn(process.execPath,['--experimental-strip-types',entry,'--cabinet',cabinet],{
      env:{...process.env,MUTABLE_PORT:'0',MUTABLE_SETTINGS_DIR:join(scratch,'settings')},stdio:['ignore','pipe','inherit'],
    });
    const restarted = createInterface({input:server.stdout});
    const [restartLine] = await once(restarted,'line');
    restarted.close();
    const restartUrl = restartLine.match(/http:\/\/\S+/)[0];
    await page.goto(restartUrl);
    await tree(filename).click();
    await source.waitFor();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await select(source,'the collector');
    await button('Link to Entity…',flint).click();
    await scry.waitFor();
    await radio('Exact').click();
    await query.fill('unrelated passage');
    await scry.getByText(/1 matching Entity · 2 matching saved ranges/).waitFor();
    assert.deepEqual(await visibleIds(),[fixture.archivist.id]);
    await row.click();
    await button('Details').click();
    await scry.getByText(new RegExp(fixture.cabinetId)).first().waitFor();
    await button('Close Details').click();
    await radio('Name').click();
    await query.fill('Botanist');
    await candidate('Botanist').waitFor();
    assert.deepEqual(await visibleIds(),[fixture.botanist.id]);
    await radio('Alias').click();
    await query.fill('Léonard');
    await candidate('Leonardo').waitFor();
    assert.deepEqual(await visibleIds(),[fixture.painter.id]);
    await cancel();
    // Fixture-only capability absence at the actual mounted presenter entry:
    // retain the real reader and all of its canonical routes, omit only the
    // optional saved reader capability for this invocation.
    const entryLine = bundleLines.findIndex(line=>line.includes('const { signal, knowledge, recovery } = access;'));
    assert.ok(entryLine>0);
    const absent = await debuggerSession.send('Debugger.setBreakpointByUrl',{
      lineNumber:entryLine,url:new URL('/app.js',restartUrl).href,
      condition:'(access = {...access, knowledge: {...access.knowledge, savedLinkedText: undefined}}, false)',
    });
    await select(source,'the collector');
    await button('Link to Entity…',flint).click();
    await scry.waitFor();
    assert.equal(await radio('Name').isChecked(),true);
    assert.equal(await radio('Linked Text').isDisabled(),true);
    await scry.getByText(/Linked Text is available in Opened Document/).waitFor();
    await query.fill('Botanist');
    await candidate('Botanist').waitFor();
    assert.deepEqual(await visibleIds(),[fixture.botanist.id]);
    await radio('Opened Document').click();
    assert.equal(await radio('Linked Text').isEnabled(),true);
    await radio('Linked Text').click();
    await radio('Cabinet').click();
    assert.equal(await radio('Name').isChecked(),true);
    await cancel();
    await debuggerSession.send('Debugger.removeBreakpoint',{breakpointId:absent.breakpointId});
    results.refinementB={initialLinkedText:true,allEndpointControls:true,reset:true,canonicalName:fixture.botanist.id,canonicalAlias:fixture.painter.id,
      closedSavedTarget:fixture.archivist.id,cabinet:fixture.cabinetId,rawExcluded:true,actualHostRestart:true,optionalReaderAbsentFixture:true,liveVersusSaved:true,detachedAndHeldConsentRefused:true,duplicateBusyConsentRefused:true,sourceWithdrawalRefused:true,closedTypingKnowledgeRequests:0,threeLineRows:true,longAndMissingDescriptionRows:true,distinctWordingExamples:true,distinctExtentCount:3,oneDoubleClickEffect:true,undoRedo:true,
      fieldReads,actualRequestCounts:requests.slice(before).reduce((counts,op)=>(counts[op]=(counts[op]??0)+1,counts),{})};
  }
  if (run === 'toolbar') {
    const link = button('Link to Entity…', flint);
    const beforeRefusal = requests.length;
    await link.click();
    await notice.getByText('Select text in this Flint document first.', { exact: true }).waitFor();
    assert.equal(await scry.count(), 0);
    assert.equal(requests.length, beforeRefusal);
    await select(source, 'he waited');
    await link.click();
    await scry.waitFor();
    assert.equal(await scry.locator('.scry-source').textContent(), 'he waited');
    await radio('Name').click();
    await query.fill('Leonardo');
    await candidate('Florentine painter and inventor').click();
    await screenshot('toolbar-entity-link.png');
    await linkAndObserve('Passage linked to Leonardo');
    await scry.waitFor({ state: 'hidden' });
    await button('Undo', flint).click();
    assert.ok(!references(await save()).some(mark => mark.value.id === fixture.painter.id));
    await button('Redo', flint).click();
    await select(source, 'the painter');
    await link.focus();
    await page.keyboard.press('Enter');
    await scry.waitFor();
    assert.equal(await scry.locator('.scry-source').textContent(), 'the painter');
    await cancel();
    await flint.locator('summary').filter({ hasText: /^Split view$/ }).click();
    await button('Split side by side', flint).click();
    const secondPane = flint.locator('.folio:visible').nth(1);
    await select(secondPane.locator('[data-block="' + fixture.block + '"] .flow'), 'the collector');
    await link.click();
    await scry.waitFor();
    assert.equal(await scry.locator('.scry-source').textContent(), 'the collector');
    await cancel();
    const saved = await save();
    assert.ok(references(saved).some(mark => mark.value.id === fixture.painter.id));
    results.toolbar = { refusesEmptySelection: true, pointer: true, keyboard: true,
      directWindow: true, activeSplitPane: true, undoRedo: true, savedMention: true, emptySelectionRequests: 0 };
  }
  if (run === 'large') {
    await open('the painter');
    const started = performance.now();
    await radio('Opened Document').click();
    await query.fill('');
    for(let attempt=0;attempt<3;attempt++){
      const settled=await Promise.race([scry.getByText('2101 entities found in the Opened Document',{exact:false}).waitFor().then(()=>true),button('Retry search').waitFor().then(()=>false)]);
      if(settled)break;
      pageRetries.push({phase:'initial live membership',attempt:attempt+1});await button('Retry search').click();
    }
    await scry.getByText('2101 entities found in the Opened Document', { exact: false }).waitFor();
    await candidate('Bulk entity 0001').waitFor();
    await button('Next page').click();
    await candidate('Bulk entity 0021').waitFor();
    await button('Previous page').click();
    await candidate('Bulk entity 0001').waitFor();
    const blankMs = performance.now() - started;
    assert.equal(await page.evaluate(()=>window.scryWordingPasses),0);
    await radio('Linked Text').click();
    await radio('Exact').click();
    await query.fill('Correspondence');
    await scry.getByText('2101 matching entities found in the Opened Document', { exact: false }).waitFor();
    const orderPhases = [];
    for (const [dimension, label] of [['name','By name'],['created','By date added']]) {
      await radio(label).click();
      for (const [descending,direction] of [[false,'Ascending'],[true,'Descending']]) {
        const start = performance.now(), before = memberReads.length;
        await radio(direction).click();
        await verifyTwoPages(dimension,descending,2101);
        orderPhases.push({dimension,direction,elapsedMs:performance.now()-start,requests:memberReads.length-before});
      }
    }
    assert.ok(memberReads.every(read => read.keys <= 100));
    assert.equal(await page.evaluate(() => window.scryHeaderPasses), 1);
    results.large = { blankMs, total: 2101, physicalRequests: memberReads.length,
      maxMembers: Math.max(...memberReads.map(read => read.keys)),
      maxBytes: Math.max(...memberReads.map(read => read.bytes)), nativeAcquisitions: 1, blankWordingAcquisitions: 0, orderPhases };
    await screenshot('large-live-membership.png');
    const savedStart=performance.now();
    await radio('Cabinet').click();
    await scry.getByText(/2101 matching Entities · 2101 matching saved ranges/).waitFor();
    results.large.savedInitialMs=performance.now()-savedStart;
    const savedOrderPhases=[];
    for(const [dimension,label] of [['name','By name'],['created','By date added']]){
      await radio(label).click();
      for(const [descending,direction] of [[false,'Ascending'],[true,'Descending']]){
        const start=performance.now(),before=memberReads.length;
        await radio(direction).click();
        await verifyTwoPages(dimension,descending,2101);
        savedOrderPhases.push({dimension,direction,elapsedMs:performance.now()-start,requests:memberReads.length-before});
      }
    }
    results.large.savedOrderPhases=savedOrderPhases;
    await screenshot('large-cabinet-linked.png');
    await cancel();
  }
  if (run === 'linked') {
    // The stock failure is discriminating: a legitimate Name link must succeed
    // first, then the new field must find its exact authored unsaved wording.
    const before = await readFile(file);
    const journeyStart = performance.now();
    await open('he waited');
    await radio('Word').click();
    await button('Compress').click();
    await radio('Character').click();
    await button('Compress').click();
    assert.equal(await scry.locator('.scry-source').textContent(), 'he');
    const beforeBlank = requests.filter(op => op === 'knowledge-search').length;
    await query.fill('');
    await scry.getByText('Enter words to search Cabinet Entities.').waitFor();
    await pause(40);
    assert.equal(requests.filter(op => op === 'knowledge-search').length, beforeBlank);
    await query.fill('Leonardo');
    await candidate('Florentine painter and inventor').click();
    await linkAndObserve('Passage linked to Leonardo');
    await scry.waitFor({ state: 'hidden' });
    assert.deepEqual(await readFile(file), before);
    // Actual editor insertion inside the linked native range, before Save.
    const savedReadsBeforeTyping=requests.filter(op=>op==='knowledge-saved-linked-text').length;
    await select(source, 'he waited');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.insertText('X');
    assert.ok((await source.textContent()).includes('hXe waited'));
    assert.equal(requests.filter(op=>op==='knowledge-saved-linked-text').length,savedReadsBeforeTyping);
    await open('the painter');
    await radio('Opened Document').click();
    await radio('Linked Text').click();
    await radio('Exact').click();
    await query.fill('hXe');
    await candidate('Florentine painter and inventor').waitFor();
    assert.deepEqual(await readFile(file), before);
    await cancel();
    await button('Undo', flint).click();
    assert.equal(await source.textContent(), prose);
    // Same linked wording can independently refer to a different canonical homonym.
    await open('he waited');
    await radio('Word').click();
    await button('Compress').click();
    await radio('Character').click();
    await button('Compress').click();
    assert.equal(await scry.locator('.scry-source').textContent(), 'he');
    await query.fill('Leonardo');
    await candidate('Milanese archivist and witness').click();
    await linkAndObserve('Passage linked to Leonardo');
    await scry.waitFor({ state: 'hidden' });
    await open('the painter');
    await radio('Opened Document').click();
    const fields = await scry.getByRole('group', { name: 'Field', exact: true }).getByRole('radio').evaluateAll(options => options.map(option => option.value));
    assert.ok(fields.includes('linked-text'), 'Linked Text field is missing after a successful actual Name Link');
    await radio('Linked Text').click();
    await radio('Exact').click();
    await query.fill('the witness');
    await scry.getByText('0 matching entities found in the Opened Document', { exact: false }).waitFor();
    await query.fill('he');
    await candidate('Florentine painter and inventor').waitFor();
    await candidate('Milanese archivist and witness').waitFor();
    await scry.getByText('2 matching entities found in the Opened Document', { exact: false }).waitFor();
    assert.equal(await scry.locator('.scry-source').textContent(), 'the painter');
    await radio('Cabinet').click();
    await scry.getByText(/0 matching Entities · 0 matching saved ranges/).waitFor();
    assert.equal(await scry.locator('.scry-candidate').count(),0);
    await query.fill('unrelated passage');
    await candidate('Milanese archivist and witness').waitFor();
    await scry.getByText(/1 matching Entity · 1 matching saved range/).waitFor();
    await candidate('Milanese archivist and witness').click();
    await button('Details').click();
    await scry.getByText(/Saved Peer.ink · Document/).waitFor();
    await button('Close Details').click();
    await query.fill('he');
    await radio('Opened Document').click();
    await candidate('Florentine painter and inventor').waitFor();
    await screenshot('linked-text-wide.png');
    await page.setViewportSize({ width: 550, height: 680 });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await candidate('Florentine painter and inventor').scrollIntoViewIfNeeded();
    await candidate('Florentine painter and inventor').click();
    assert.equal(await button('Link').isEnabled(), true);
    await screenshot('linked-text-compact.png');
    await page.setViewportSize({ width: 1440, height: 950 });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await candidate('Florentine painter and inventor').click();
    await linkAndObserve('Passage linked to Leonardo');
    await scry.waitFor({ state: 'hidden' });
    assert.equal(await source.textContent(), prose);
    const saved = await save();
    assert.equal(references(saved).length, 3);
    assert.deepEqual(references(saved).map(mark => mark.value.id).sort(), [fixture.painter.id, fixture.painter.id, fixture.archivist.id].sort());
    const savedPhrases = references(saved).map(mark => {
      const anchor = mark.segments[0].anchor;
      return [...prose].slice(anchor.start, anchor.end).join('');
    });
    assert.deepEqual(savedPhrases.sort(), ['he', 'he', 'the painter']);
    const savedToken = createHash('sha256').update(await readFile(file)).digest('hex');
    assert.deepEqual(await indexedMembers(saved.owner, savedToken), [fixture.painter.id, fixture.archivist.id].sort());
    await open('the collector');
    await radio('Linked Text').click();
    await radio('Exact').click();
    const savedSearchStart=performance.now();
    await query.fill('he');
    await scry.getByText(/2 matching Entities · 2 matching saved ranges/).waitFor();
    const savedSearchMs=performance.now()-savedSearchStart;
    await candidate('Florentine painter and inventor').click();
    await button('Details').click();
    await scry.getByText(/Saved Correspondence.ink · Document/).waitFor();
    await screenshot('cabinet-linked-details.png');
    await button('Close Details').click();
    // Deliberately change independent canonical observation while the exact
    // saved-row consent request has not reached its owner. No stale Link.
    const savedGate={entered:undefined,release:undefined,beforeOwner:true};
    const savedArrival=new Promise(resolve=>{savedGate.entered=resolve;});consentGate=savedGate;
    await button('Link').click();await savedArrival;
    const independentDb=new Database(join(cabinet,'.mutable','mutable.db'));
    try{independentDb.prepare('UPDATE Entity SET description=? WHERE guid=?').run('Changed independent canonical observation',fixture.botanist.id);}finally{independentDb.close();}
    savedGate.release();await button('Retry search').waitFor();assert.equal(await scry.isVisible(),true);
    await button('Retry search').click();await candidate('Florentine painter and inventor').click();
    await linkAndObserve('Passage linked to Leonardo');
    await scry.waitFor({state:'hidden'});
    await button('Undo',flint).click();
    await open('the donor');
    await radio('Linked Text').click();await radio('Exact').click();
    await query.fill('Unrecorded saved name');
    await scry.getByText(/0 matching Entities · 0 matching saved ranges/).waitFor();
    await scry.getByRole('button',{name:'Create “Unrecorded saved name” and Link'}).waitFor();
    await query.press('Enter');
    await notice.getByText('Entity created and passage linked',{exact:true}).waitFor();
    await scry.waitFor({state:'hidden'});await button('Undo',flint).click();
    await flint.getByText('Split view', { exact: true }).click();
    await button('Split side by side', flint).click();
    const occurrences = flint.locator('.folio:visible [data-block="' + fixture.block + '"] .flow');
    await page.waitForFunction(count => document.querySelectorAll('.folio:not([hidden]) [data-block] .flow').length >= count, 2);
    assert.ok(await occurrences.count() >= 2);
    await open('the painter');
    await radio('Opened Document').click();
    await radio('Linked Text').click();
    await radio('Exact').click();
    await query.fill('he');
    await scry.getByText('2 matching entities found in the Opened Document', { exact: false }).waitFor();
    for (const candidateRow of await scry.locator('.scry-candidate').all()) {
      await candidateRow.click();
      await button('Details').click();
      await scry.getByText('Linked Text · 1 matching range',{exact:true}).waitFor();
      await button('Close Details').click();
    }
    await cancel();
    results.linked = { unsaved: true, editedWording: true, separateIdentities: true, independentSource: true, actualRepeatedPresentations: true, blankCabinetNoSearch: true, savedClosedDocument:true, savedSearchMs, savedExplicitLink:true, savedChangedCanonicalConsentRefused:true, savedCompleteZeroCreation:true, savedToken, journeyMs: performance.now() - journeyStart, memberReads };
  }
  if (run === 'mature') {
    const searchCount = () => requests.filter(op=>op==='knowledge-search').length;
    const writeCount = () => requests.filter(op=>op==='knowledge-write').length;
    const nominee = scry.locator('.scry-candidate[aria-pressed="true"]');
    const candidateRows = scry.locator('.scry-candidate');
    await open('the painter');
    await query.fill('Leonardo');
    await scry.getByText('22 matching entities found in the Cabinet', {exact:false}).waitFor();
    const defaults = await scry.locator('.scry-toolbar .scry-choice').evaluateAll(groups=>groups.map(group=>({
      name:group.querySelector('legend').textContent, values:[...group.querySelectorAll('label')].map(label=>label.textContent),
      checked:group.querySelector('input:checked').parentElement.textContent,
    })));
    assert.deepEqual(defaults.map(group=>group.checked),['Cabinet','Name','Contains','By name','Ascending']);
    await screenshot('mature-defaults.png');
    for (const [dimension,label] of [['name','By name'],['created','By date added']]) {
      await radio(label).click();
      for (const [descending,direction] of [[false,'Ascending'],[true,'Descending']]) {
        await radio(direction).click();
        await verifyTwoPages(dimension,descending,22);
      }
    }
    await radio('By date added').click();
    await button('Next page').click();
    const unknownId = orderOracle('created',true).at(-1);
    await scry.locator('.scry-candidate[data-id="'+unknownId+'"]').click();
    await button('Details').click();
    await scry.getByText('Date added unknown',{exact:true}).waitFor();
    await button('Close Details').click();
    await screenshot('mature-date-unknown.png');
    await button('Previous page').click();
    await radio('By name').click();
    await radio('Ascending').click();
    await page.waitForFunction(()=>document.activeElement?.getAttribute('type')==='search');
    await candidateRows.nth(19).waitFor();
    const beforeNavigation = searchCount(), beforeWrites = writeCount();
    await page.keyboard.press('ArrowDown');
    assert.equal(await nominee.getAttribute('data-id'),await candidateRows.first().getAttribute('data-id'));
    await page.keyboard.press('ArrowDown');
    assert.equal(await nominee.getAttribute('data-id'),await candidateRows.nth(1).getAttribute('data-id'));
    await candidateRows.nth(4).focus();
    await page.keyboard.press('ArrowDown');
    assert.equal(await nominee.getAttribute('data-id'),await candidateRows.nth(5).getAttribute('data-id'));
    assert.equal(await candidateRows.nth(5).evaluate(row=>row===document.activeElement),true);
    await candidateRows.nth(3).focus();
    await page.keyboard.press('Enter');
    assert.equal(await nominee.getAttribute('data-id'),await candidateRows.nth(3).getAttribute('data-id'));
    assert.equal(searchCount(),beforeNavigation); assert.equal(writeCount(),beforeWrites);
    await radio('Ascending').focus();
    await page.keyboard.press('ArrowDown');
    assert.equal(await radio('Descending').isChecked(),true);
    assert.equal(await nominee.count(),0);
    await page.keyboard.press('Enter');
    assert.equal(await query.evaluate(row=>row===document.activeElement),true);
    await query.press('Enter');
    assert.equal(await nominee.count(),0);
    assert.equal(writeCount(),beforeWrites);
    // A whitespace-edged zero must not silently trim into a creation, and
    // failed queries have no trustworthy zero even with query Enter.
    await query.fill('  Unrecorded whitespace  ');
    await scry.getByText('0 matching entities found in the Cabinet',{exact:false}).waitFor();
    assert.equal(await scry.getByRole('button',{name:/Create “/}).count(),0);
    await query.press('Enter');
    assert.equal(writeCount(),beforeWrites);
    failSearch = true;
    await query.fill('Unrecorded failed search');
    await button('Retry search').waitFor();
    assert.equal(await scry.getByRole('button',{name:/Create “/}).count(),0);
    await query.press('Enter');
    assert.equal(writeCount(),beforeWrites);
    await query.fill('Leonardo');
    await candidateRows.first().waitFor();
    // A fresh in-flight singleton response must not use a changed gesture.
    await candidateRows.first().click();
    const held = {entered:undefined,release:undefined,beforeOwner:false};
    const arrival = new Promise(resolve=>{held.entered=resolve;});
    consentGate=held;
    await button('Link').click();
    await arrival;
    await query.fill('No such target for held consent');
    held.release();
    await scry.getByText('0 matching entities found in the Cabinet',{exact:false}).waitFor();
    assert.equal(await scry.isVisible(),true);
    assert.equal(writeCount(),beforeWrites);
    // A direct shortcut whose owner observation has not started must reject
    // a newer unrelated store mutation. Fixture-only write is independent
    // from the captured native source.
    const zeroGate={entered:undefined,release:undefined,beforeOwner:true};
    const zeroArrival = new Promise(resolve=>{zeroGate.entered=resolve;});
    consentGate=zeroGate;
    await query.press('Enter');
    await zeroArrival;
    const changedDb=new Database(join(cabinet,'.mutable','mutable.db'));
    try { changedDb.prepare('UPDATE Entity SET description=? WHERE guid=?').run('Independent observation',fixture.botanist.id); }
    finally{changedDb.close();}
    zeroGate.release();
    await button('Retry search').waitFor();
    assert.equal(writeCount(),beforeWrites);
    await button('Retry search').click();
    await scry.getByText('0 matching entities found in the Cabinet',{exact:false}).waitFor();
    // Actual direct creation, distinct name and original source.
    await query.fill('Unrecorded preferred name');
    await scry.getByText('0 matching entities found in the Cabinet',{exact:false}).waitFor();
    await screenshot('mature-direct-create.png');
    await query.press('Enter');
    await notice.getByText('Entity created and passage linked',{exact:true}).waitFor();
    await scry.waitFor({state:'hidden'});
    assert.equal(writeCount(),beforeWrites+1);
    await open('the collector');
    await radio('Opened Document').click();
    await radio('Linked Text').click();
    await radio('Exact').click();
    await query.fill('never linked words');
    await scry.getByText(/Observed 0 matching entities/).waitFor();
    assert.equal(await scry.getByRole('button',{name:/Create “/}).count(),0);
    await query.press('Enter');
    assert.equal(writeCount(),beforeWrites+1);
    await query.fill('the painter');
    await candidate('Unrecorded preferred name').waitFor();
    await scry.getByText(/Observed 1 matching entity/).waitFor();
    await candidate('Unrecorded preferred name').click();
    assert.equal(await button('Link').isEnabled(),true);
    await screenshot('mature-linked-partial.png');
    await radio('Cabinet').click();
    await query.fill('never linked words');
    await scry.getByText(/Observed 0 matching Entities · 0 matching saved ranges · Partial coverage/).waitFor();
    assert.equal(await scry.getByRole('button',{name:/Create “/}).count(),0);
    await query.press('Enter');assert.equal(writeCount(),beforeWrites+1);
    await query.fill('unrelated passage');
    await scry.getByText(/Observed 1 matching Entity · 1 matching saved range · Partial coverage/).waitFor();
    await candidate('Milanese archivist and witness').click();assert.equal(await button('Link').isEnabled(),true);
    await linkAndObserve('Passage linked to Leonardo');await scry.waitFor({state:'hidden'});await button('Undo',flint).click();
    // Exercise both approved Enter routes on real native source writes.
    for (const rowFocus of [false,true]) {
      await open('the reader');
      await query.fill('Leonardo');
      await candidateRows.first().waitFor();
      await query.press('ArrowDown');
      const key = await nominee.getAttribute('data-id');
      const label = await nominee.locator('strong').first().textContent();
      for (let attempt=0;attempt<3;attempt++) {
        if(rowFocus) await nominee.focus();
        else await query.focus();
        await page.keyboard.press('Enter');
        const linked=await Promise.race([scry.waitFor({state:'hidden'}).then(()=>true),button('Retry search').waitFor().then(()=>false)]);
        if(linked) {await notice.getByText('Passage linked to '+label,{exact:true}).waitFor();break;}
        consentRetries.push({label:'Keyboard Link '+label,attempt:attempt+1,outcome:await scry.locator('.scry-outcome').textContent()});
        await button('Retry search').click();
        await scry.locator('.scry-candidate[data-id="'+key+'"]').click();
      }
      assert.equal(await scry.isVisible(),false);
      await button('Undo',flint).click();
    }
    // Independent form: multiline description, name Enter submits; query
    // and native selected wording remain independent.
    await open('the donor');
    await button('Create').click();
    await scry.getByLabel('Preferred name').fill('Independently authored name');
    const description=scry.getByLabel('Description (optional)');
    await description.fill('one'); await description.press('Enter'); await description.press('2');
    assert.equal(await description.inputValue(),'one\n2');
    await scry.getByLabel('Preferred name').press('Enter');
    await notice.getByText('Entity created and passage linked',{exact:true}).waitFor();
    assert.equal(writeCount(),beforeWrites+2);
    await button('Undo',flint).click(); await button('Redo',flint).click();
    const matureSaved = await save();
    assert.equal(references(matureSaved).length,3, 'No native effect from superseded/partial gestures or undone keyboard links');
    // Empty native membership has no prior Graph stamp. The direct gesture
    // acquires one empty-member owner observation and then explicitly creates.
    await tree('Peer.ink').click();
    const peer = flow(fixture.peerBlock);
    await peer.filter({hasText:'unrelated passage'}).waitFor();
    await open('unrelated passage',peer);
    await radio('Opened Document').click();
    await radio('Linked Text').click();
    await query.fill('New peer entity');
    await scry.getByText('0 matching entities found in the Opened Document',{exact:false}).waitFor();
    await query.press('Enter');
    await notice.getByText('Entity created and passage linked',{exact:true}).waitFor();
    await scry.waitFor({state:'hidden'});
    assert.equal(writeCount(),beforeWrites+3);
    await open('separate edition',peer);
    await radio('Opened Document').click();
    await radio('Linked Text').click();
    await query.fill('unrelated passage');
    await candidate('New peer entity').waitFor();
    await cancel();
    await tree(filename).click();
    await source.filter({hasText:'The archivist'}).waitFor();
    await page.setViewportSize({width:550,height:680});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await open('The archivist');
    await query.fill('Leonardo');
    await candidateRows.first().scrollIntoViewIfNeeded();
    await candidateRows.first().click();
    const compactBox=await scry.boundingBox(), listBox=await scry.locator('.scry-candidates').boundingBox();
    const rowBox=await candidateRows.first().boundingBox(), linkBox=await button('Link').boundingBox();
    const inspectorBox=await scry.locator('.scry-inspector').boundingBox();
    await screenshot('mature-compact.png');
    assert.ok(rowBox.y>=listBox.y-1 && rowBox.y+rowBox.height<=listBox.y+listBox.height+1);
    assert.ok(linkBox.y+linkBox.height<=compactBox.y+compactBox.height+1);
    assert.ok(listBox.y+listBox.height<=inspectorBox.y+1);
    // Traverse real DOM focus from the first candidate through the list and
    // inspector to the Link action. Focus alone must preserve the nominee.
    const originalNominee=await nominee.getAttribute('data-id');
    let detailsReached=false, linkReached=false, tabSteps=0;
    for(;tabSteps<30;tabSteps++){
      await page.keyboard.press('Tab');
      if(await button('Details').evaluate(control=>control===document.activeElement)) detailsReached=true;
      if(await button('Link').evaluate(control=>control===document.activeElement)){linkReached=true;break;}
    }
    assert.equal(detailsReached,true); assert.equal(linkReached,true);
    assert.equal(await nominee.getAttribute('data-id'),originalNominee);
    await cancel();
    results.mature={defaults,globalOrder:true,queryAndRowNavigation:true,navigationSearchRequests:0,
      radioKeyboard:true,heldConsentRetired:true,unrelatedMutationRefused:true,failedAndWhitespaceZeroRefused:true,staleWrites:0,
      directCreation:true,liveEmptyDirectCreation:true,queryEnterLink:true,rowEnterLink:true,partialZeroRefused:true,partialPositive:true,optionalDetails:true,compact:{compactBox,listBox,rowBox,linkBox,detailsReached,linkReached,tabSteps}};
  }
  if (run !== '2' && run !== 'linked' && run !== 'large' && run !== 'toolbar' && run !== 'mature' && run !== 'b' && run !== 'inline') {
    const beforeClosed = requests.length;
    await select(source, 'the witness');
    await page.keyboard.press('End');
    await page.keyboard.insertText('x');
    await button('Undo', flint).click();
    assert.equal(await source.textContent(), prose);
    assert.equal(await scry.count(), 0);
    assert.deepEqual(requests.slice(beforeClosed).filter(op => op.startsWith('knowledge-')), []);
    assert.equal(await page.evaluate(() => window.scryHeaderPasses), 0);

    assert.equal((await open('Caf')).reversed, true);
    await button('Expand').click();
    assert.equal(await scry.locator('.scry-source').textContent(), 'Cafe\u0301');
    assert.equal(await query.inputValue(), 'Cafe\u0301');
    await query.fill('Leonardo');
    await radio('Word').click();
    await button('Expand').click();
    assert.equal(await scry.locator('.scry-source').textContent(), 'Cafe\u0301 noir');
    assert.equal(await query.inputValue(), 'Leonardo');
    await button('Reset').click();
    assert.equal(await query.inputValue(), 'Cafe\u0301 noir');
    await query.fill('Leonardo');
    await scry.getByText('22 matching entities found in the Cabinet', { exact: false }).waitFor();
    // A conservative current SQL stamp can change during native publication.
    // Reuse the existing oracle with explicit Retry and retain each refusal.
    await verifyTwoPages('name',false,22);
    await candidate('Florentine painter and inventor').waitFor();
    await radio('Alias').click();
    await radio('Exact').click();
    await query.fill('LE\u0301ONARD');
    await candidate('Florentine painter and inventor').waitFor();
    await query.press('ArrowDown');
    assert.equal(await scry.getByRole('button', { name: 'Link', exact: true }).isEnabled(), true);
    assert.equal(await source.textContent(), prose);
    await button('Details').click();
    await scry.getByText('Alias (imported): Léonard',{exact:true}).waitFor();
    await button('Close Details').click();
    await linkAndObserve('Passage linked to Leonardo');
    const pinned = await save();
    assert.equal(references(pinned).length, 1);
    const savedToken = createHash('sha256').update(await readFile(file)).digest('hex');
    assert.deepEqual(await indexedMembers(pinned.owner, savedToken), [fixture.painter.id]);

    await open('the donor');
    await query.fill('Botanist');
    await candidate('Botanist').click();
    await linkAndObserve('Passage linked to Botanist');
    assert.equal(references(JSON.parse(await readFile(file, 'utf8'))).length, 1);
    await open('the painter');
    await radio('Opened Document').click();
    await query.fill('');
    await scry.getByText('2 entities found in the Opened Document', { exact: false }).waitFor();
    assert.equal(await page.evaluate(() => window.scryHeaderPasses), 1);
    assert.deepEqual(await indexedMembers(pinned.owner, savedToken), [fixture.painter.id]);
    await radio('By date added').click();
    await candidate('Botanist').waitFor();
    assert.equal(await page.evaluate(() => window.scryHeaderPasses), 1);
    await screenshot('live-scope.png');

    await query.fill('Leonardo');
    await candidate('Florentine painter and inventor').click();
    await button('Review Completion…').click();
    await scry.getByText('Replace “the painter” with “Leonardo”').waitFor();
    const panel = scry.locator('.scry-replacement');
    assert.equal(await panel.isVisible(), true);
    const fixtureDb = new Database(join(cabinet, '.mutable', 'mutable.db'));
    try {
      fixtureDb.prepare('UPDATE Entity SET name=?,nameKey=?,revision=revision+1 WHERE guid=?')
        .run('Leonardo II', 'leonardo ii', fixture.painter.id);
    } finally { fixtureDb.close(); }
    await button('Complete and Link').click();
    await scry.getByText('Replace “the painter” with “Leonardo II”').waitFor();
    assert.ok((await source.textContent()).includes('mentions the painter.'));
    await screenshot('replacement-review.png');
    await button('Complete and Link').click();
    await button('Retry search').waitFor();
    assert.ok((await source.textContent()).includes('mentions the painter.'));
    await button('Retry search').click();
    await candidate('Florentine painter and inventor').click();
    await button('Review Completion…').click();
    await scry.getByText('Replace “the painter” with “Leonardo II”').waitFor();
    await button('Complete and Link').click();
    await notice.getByText('Passage linked to Leonardo II', { exact: true }).waitFor();
    assert.ok((await source.textContent()).includes('mentions Leonardo II.'));
    await button('Undo', flint).click();
    assert.equal(await source.textContent(), prose);
    await button('Redo', flint).click();
    assert.ok((await source.textContent()).includes('mentions Leonardo II.'));
    const saved = await save();
    assert.equal(references(saved).length, 3);
    const edited = saved.blocks.find(block => block.id === fixture.block).data.text;
    assert.ok(edited.includes('mentions Leonardo II.'));
    const replaced = references(saved).find(item => item.segments.some(segment =>
      segment.anchor.start === scalarGap(edited, edited.indexOf('mentions Leonardo') + 'mentions '.length)));
    assert.equal(replaced.value.id, fixture.painter.id);
    await button('Close tab', flint).click();
    await source.waitFor({ state: 'hidden' });
    await tree(filename).click();
    await source.waitFor();
    assert.equal(await source.textContent(), edited);
    results.sourceAndAuthoring = { reversedSelection: true, nativeGraphemeAndWord: true,
      cabinetMatches: 22, importedAlias: true, refreshedReplacementRequiredConfirmation: true, nativeUndoRedoAndSaveReopen: true,
      liveMembers: 2, pinnedSavedMembers: 1, savedToken, liveObservationPasses: 1, closedKnowledgeRequests: 0 };
  }

  if (run !== '1' && run !== 'linked' && run !== 'large' && run !== 'toolbar' && run !== 'mature' && run !== 'b' && run !== 'inline') {
    const wrapped = await open('the donor and the recipient together across a long sentence that wraps in this edition.');
    assert.ok(wrapped.lines > 1);
    await scry.getByText('0 matching entities found in the Cabinet').waitFor();
    const geometryReads = requests.filter(op => op.startsWith('knowledge-')).length;
    const pane = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Entity Linking Window$/ }) });
    await pane.waitFor();
    const before = await pane.boundingBox();
    const title = await pane.locator('.titlebar').boundingBox();
    await page.mouse.move(title.x + title.width / 2, title.y + title.height / 2);
    await page.mouse.down();
    await page.mouse.move(title.x + title.width / 2 - 30, title.y + title.height / 2 + 12, { steps: 4 });
    await page.mouse.up();
    const moved = await pane.boundingBox();
    assert.notDeepEqual(moved, before);
    const handle = await pane.locator('.resize').boundingBox();
    await page.mouse.move(handle.x + 8, handle.y + 8);
    await page.mouse.down();
    await page.mouse.move(handle.x - 14, handle.y - 18, { steps: 4 });
    await page.mouse.up();
    const resized = await pane.boundingBox();
    assert.notEqual(resized.width, moved.width);
    const resizedTitle = await pane.locator('.titlebar').boundingBox();
    await page.mouse.move(resizedTitle.x + resizedTitle.width / 2, resizedTitle.y + resizedTitle.height / 2);
    await page.mouse.down();
    await page.mouse.move(resizedTitle.x + resizedTitle.width / 2, resizedTitle.y + resizedTitle.height / 2 + 235);
    await page.mouse.up();
    assert.deepEqual(await pane.boundingBox(), resized);
    assert.equal(requests.filter(op => op.startsWith('knowledge-')).length, geometryReads);

    const ime = await context.newCDPSession(page);
    await query.focus();
    await query.fill('');
    await ime.send('Input.imeSetComposition', { text: 'Leon', selectionStart: 4, selectionEnd: 4 });
    await ime.send('Input.insertText', { text: 'Leonardo' });
    // Phase I may have renamed the painter beyond the first canonical page.
    // The archivist is the exact Phase II nominee and exists in both fixtures.
    await candidate('Milanese archivist and witness').waitFor();
    await query.press('ArrowDown');
    await scry.getByRole('button', { name: 'Link', exact: true }).waitFor();
    assert.equal(await source.textContent().then(text => text.includes('the donor and the recipient')), true);
    await button('Commands').click();
    await scry.getByLabel('Designated command').selectOption('link');
    await screenshot('command-confirmation.png');
    // The other editable source owns its own neutral Enter/keypress while
    // Scry stays mounted. Use a real native input in the existing shell page.
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.id = 'independent-scry-control';
      input.setAttribute('aria-label', 'Independent editable focus');
      Object.assign(input.style, { position: 'fixed', top: '0', right: '0', zIndex: '9999' });
      document.body.append(input);
      input.focus();
    });
    const independent = page.getByRole('textbox', { name: 'Independent editable focus' });
    await independent.press('Enter');
    assert.equal(await scry.isVisible(), true);
    await candidate('Milanese archivist and witness').click();
    assert.equal(await candidate('Milanese archivist and witness').getAttribute('aria-pressed'), 'true');
    await scry.getByLabel('Designated command').selectOption('link');
    const commandTarget = button('Command navigation');
    await commandTarget.evaluate(node => node.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true })));
    assert.equal(await scry.isVisible(), true);
    await commandTarget.press('Enter');
    await notice.getByText('Passage linked to Leonardo', { exact: true }).waitFor();
    await open('the collector');
    await page.keyboard.press('Escape');
    await scry.waitFor({ state: 'hidden' });
    assert.ok(await source.evaluate(node => document.activeElement === node));
    assert.equal(await source.evaluate(() => getSelection().toString()), 'the collector');

    await open('the collector');
    await button('Create').click();
    await scry.getByLabel('Preferred name').fill('Retained recipient');
    const committed = new Promise(resolve => { creation = resolve; });
    await button('Create and Link').click();
    const independentReceipt = await committed;
    assert.ok(independentReceipt.id);
    // Change the source while its acknowledgement is held by the existing
    // route seam. Scry must retire and keep the already admitted receiver.
    await select(source, 'the witness');
    await page.keyboard.press('End');
    await page.keyboard.insertText('X');
    await scry.waitFor({ state: 'hidden' });
    releaseHeld();
    await button('Undo', flint).click();
    await open('the reader');
    await scry.getByText(/Entity created · passage not linked · Retained recipient/).waitFor();
    await button('Use created Entity').click();
    await button('Link').click();
    await notice.getByText('Entity created and passage linked', { exact: true }).waitFor();

    await page.setViewportSize({ width: 550, height: 680 });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await open('The archivist');
    assert.equal(await scry.getAttribute('data-compact'), 'true');
    await query.fill('Leonardo');
    await candidate('Milanese archivist and witness').click();
    assert.equal(await button('Link').isEnabled(), true);
    await screenshot('compact-confirmation.png');
    await cancel();
    results.interaction = { hosted: true, moved, resized, nativeIme: true, inactiveKeyboardClaim: true,
      eligiblePointer: true, repeatedEnterRefused: true, focusRestored: true, compact: true,
      receiptSurvivedSourceChange: true, freshLink: true, rejectedUnsafeMove: true,
      measuredSourceLines: wrapped.lines, extraGeometryKnowledgeRequests: 0 };
  }
  results.consentRetries = consentRetries;
  results.pageRetries = pageRetries;
  results.memberReads = memberReads;
  assert.deepEqual(errors, []);
  results.pageErrors = errors;
  if (artifacts) await writeFile(join(artifacts, 'browser.json'), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify(results));
} catch (error) {
  if (page) {
    if (artifacts) await screenshotFailure();
    console.error('Scry witness stopped:', (await page.locator('body').innerText().catch(() => 'unavailable')).slice(-4000));
  }
  throw error;
} finally {
  releaseHeld?.();
  await browser?.close();
  if (server && server.exitCode === null && server.signalCode === null) {
    const stop = once(server, 'exit');
    server.kill();
    await stop;
  }
  await rm(scratch, { recursive: true, force: true });
}

async function screenshotFailure() {
  await page.screenshot({ path: join(artifacts, 'failure.png') }).catch(() => undefined);
}
