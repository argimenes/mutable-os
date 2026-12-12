/** Qualify semantic identity and Document autonomy with the production Chrome route.
 * The admitted research Cabinet is opened for reads. All file authoring and
 * Knowledge lifecycle commands use disposable fixtures outside its root.
 *
 * Glossary. [Cabinet](../../../ontology/glossary.md#concept-cabinet) is the scoped local Knowledge authority.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { interpretDocument } from '@metamorphosis/chrysalis-i1/media';
import { openFoundation, restoreSnapshot } from '../../../../src/knowledge-sqlite/foundation.mjs';
import { buildAgentQualificationBrowser } from '../agent-proposals/build.mjs';

const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(path.join(pkg, '../../atlas-viewer/package.json'))('playwright-core');
const research = path.resolve(process.argv[2]);
const recovery = path.resolve(process.argv[3]);
const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'mutable-iib-final-'));
const id = '671ee7e7-ae1b-4a5a-9591-b40203d5108f';
const filename = '1510-10-03-[31a3f553].ink';
const relative = path.join('documents', 'michelangelo-letters', filename);
const evidence = {};
// Reuse the read journey with the separately built Semantex composition.
const lerName = process.env.INSTRUMENT_LER_NAME ?? 'LER';
const readOnlyJourney = process.env.RESEARCH_READ_PHASE_ONLY === '1';
const qualifyStyles = process.env.MUTABLE_AGENT_QUALIFICATION_COMPOSITION === '1';
const generatedReview = process.env.MUTABLE_AGENT_GENERATED_REVIEW === '1';
if (generatedReview && !qualifyStyles) throw Error('Use the explicit Research qualification composition');
const qualificationAsset = path.join(temp, 'agent-qualification.js');
const diagnostic = stage => {
  if (process.env.MUTABLE_CLOSE_DIAGNOSTICS === '1')
    console.error(JSON.stringify({ stage, at: new Date().toISOString(), host: child?.pid }));
};
let child, page, browser;
let sequence = 0;

/** Launch the shipping command on a transient port and retain the whole launch
 * credential in the browser session only. Each stop releases Cabinet leases. */
async function start(cabinet) {
  const settings = path.join(temp, 'settings-' + sequence++);
  const command = readOnlyJourney ? process.execPath : 'npm';
  const argv = readOnlyJourney
    ? ['--experimental-strip-types', path.join(pkg, 'mutable/server.mjs'), '--cabinet', cabinet]
    : ['--prefix', pkg, 'run', 'start:mutable', '--', '--cabinet', cabinet];
  child = spawn(command, argv, {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: settings },
    detached: true, stdio: ['ignore', 'pipe', 'inherit'],
  });
  let url;
  for await (const line of createInterface({ input: child.stdout })) {
    url = line.match(/http:\/\/127\.0\.0\.1:\d+\/#\S+/)?.[0];
    if (url) break;
  }
  assert.ok(url, 'Expected the complete Mutable launch URL');
  child.stdout.resume();
  page = await browser.newPage({viewport:{width:1540,height:950}});
  page.setDefaultTimeout(12000);
  if (qualifyStyles) {
    await page.route('**/app.js', route => route.fulfill({
      path: qualificationAsset,
      contentType: 'application/javascript',
    }));
  }
  page.errors = [];
  page.requests = [];
  page.on('pageerror', error => page.errors.push(error.message));
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/file') page.requests.push(request.postDataJSON());
  });
  await page.goto(url);
}

/** Retire the browser, the npm process and its one production host. */
async function stop() {
  const errors = page?.errors ?? [];
  if (page) {
    diagnostic('page close started');
    await page.close();
    diagnostic('page close finished');
    page = undefined;
  }
  if (child?.exitCode === null && child.signalCode === null) {
    const closed = once(child,'close');
    diagnostic('host close started');
    process.kill(-child.pid,'SIGTERM');
    await closed;
    diagnostic('host close finished');
  }
  child = undefined;
  assert.deepEqual(errors, []);
}
const panel = title => page.locator('.pane').filter({
  has: page.locator('.titlebar strong', {hasText:new RegExp('^' + title + '$')}),
});
const launch = title => page.locator('#launcher').getByRole('button',{name:title,exact:true}).click();
const file = name => panel('Flint').locator('.tree button').filter({hasText:name});
const flow = () => panel('Flint').locator('.folio:visible .flow[contenteditable]').filter({hasText:'Dearest Father'}).first();
const ler = () => panel(lerName);
const group = name => ler().locator('.mention-group').filter({
  has: page.getByRole('button',{name:new RegExp('^' + name + ' · \\d+$')}),
});
const count = (name,n) => group(name).getByRole('button',{name:name+' · '+n,exact:true}).waitFor();

/** Select visible text through native DOM UTF-16 boundaries, including spans
 * split by existing standoff renderers. The ensuing gesture uses real Flint. */
async function selectText(text, last = false) {
  await flow().focus();
  // A reopened edition can still be restoring its caret after the focus
  // gesture. Set the witness selection after that frame has settled.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const selected = await flow().evaluate(async (element, { term, last }) => {
    const offset = last ? element.textContent.lastIndexOf(term) : element.textContent.indexOf(term);
    if (offset < 0) throw Error('Cannot select ' + term);
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    function at(index) {
      for (const node of texts) {
        if (index <= node.length) return [node, index];
        index -= node.length;
      }
      throw Error('Selection outside the passage');
    }
    getSelection().setBaseAndExtent(...at(offset), ...at(offset + term.length));
    // Let Flint's native selection notification settle before the next gesture.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return getSelection().toString();
  }, { term: text, last });
  assert.equal(selected, text, 'Flint should retain the intended passage before Research opens');
}

async function saveDraft(location) {
  const filename = path.basename(location);
  await flow().focus();
  // The same notice can already be visible after a previous manual Save. Wait
  // for the current conditional replacement to be acknowledged before reading.
  const acknowledged = page.waitForResponse(response => {
    if (new URL(response.url()).pathname !== '/file') return false;
    const request = response.request().postDataJSON();
    return request.op === 'replace' && request.key === filename;
  });
  await page.keyboard.press('Control+s');
  assert.equal((await acknowledged).ok(), true);
  await page.locator('#notice').getByText('Saved ' + filename,{exact:true}).waitFor();
  return JSON.parse(await fs.readFile(location,'utf8'));
}

/** Point at one visible scalar span through its rendered DOM range. This uses
 * the existing Ink pointer route after the LER publisher has been closed. */
async function hoverTerm(term) {
  const point = await flow().evaluate((element, text) => {
    const index = element.textContent.indexOf(text);
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let consumed = 0;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (index >= consumed && index < consumed + node.length) {
        const range = document.createRange();
        const start = index - consumed;
        range.setStart(node,start);
        range.setEnd(node,start + 1);
        const rect = range.getBoundingClientRect();
        return {x:rect.x + rect.width / 2,y:rect.y + rect.height / 2};
      }
      consumed += node.length;
    }
    throw Error('Rendered term not found');
  },term);
  await page.mouse.move(point.x,point.y);
}

/** Perform existing canonical CARDex retirement/restoration on the disposable
 * pair between browser sessions. The app never sees a competing SQLite writer. */
function setRetirement(cabinet, op) {
  const store = openFoundation({vault:cabinet});
  try {
    const { entity } = store.cardex({op:'get',id});
    store.cardex({op,id,confirmation:id,expected:entity.revision,operationId:randomUUID()});
    store.deliverAudit();
  } finally { store.close(); }
}

try {
  if (generatedReview) await promisify(execFile)(process.execPath, [
    path.join(pkg, 'experiments/semantex-i/build.mjs'), '--convergence-asset', qualificationAsset,
  ]);
  else if (qualifyStyles) await buildAgentQualificationBrowser(qualificationAsset);
  browser = await chromium.launch({channel:'chrome'});
  const originalFile = path.join(research,relative);
  const original = await fs.readFile(originalFile);
  await start(research);
  await file(/documents$/).click();
  await file(/michelangelo-letters$/).click();
  await file(filename).click();
  await flow().waitFor();
  await launch(lerName);
  try {
    await count('Florence',2);
  } catch (error) {
    console.error(JSON.stringify({ stage: 'initial Research Cabinet membership',
      rows: await ler().locator('.mention-group').count(),
      status: await ler().getByRole('status').allTextContents(),
      operations: page.requests.slice(-24).map(request => request.op),
      pageErrors: page.errors }));
    throw error;
  }
  assert.equal(page.requests.some(request => request.op === 'knowledge-historical-references'),false);
  assert.deepEqual(await fs.readFile(originalFile),original);
  evidence.research = {original:relative,mentions:2,ordinaryHistoricalFileRequests:0,preservedBytes:original.length};
  await stop();

  if (readOnlyJourney) {
    console.log(JSON.stringify({ chrome: browser.version(), readSideOnly: true, ...evidence }, null, 2));
  } else {
    await exerciseResearchAuthoring(original, originalFile);
  }
} catch (error) {
  diagnostic('Research journey failed before cleanup');
  console.error(error.stack ?? error);
  throw error;
} finally {
  try {
    await stop();
  } finally {
    diagnostic('Chrome close started');
    await browser?.close();
    diagnostic('Chrome close finished');
    await fs.rm(temp,{recursive:true,force:true});
  }
}

/**
 * Hold one real Graph response after the host completes it. The caller can
 * retire the Research occurrence before transport delivers the settled value.
 * Release and remove the interception even when the assertion fails.
 */
async function holdResearchResponse(operation, exercise) {
  const arrived = Promise.withResolvers();
  const release = Promise.withResolvers();
  const delivered = Promise.withResolvers();
  let seen = false;
  const intercept = async route => {
    if (seen || route.request().postDataJSON()?.op !== operation) return route.fallback();
    seen = true;
    const response = await route.fetch();
    arrived.resolve();
    await release.promise;
    try { await route.fulfill({ response }); }
    catch { /* Retirement may already have closed the browser request. */ }
    finally { delivered.resolve(); }
  };
  await page.route('**/file', intercept);
  try {
    await exercise({
      reached: () => Promise.race([arrived.promise, page.waitForTimeout(7000).then(() => {
        throw Error('Research did not reach its held native ' + operation + ' response');
      })]),
      async deliver() {
        release.resolve();
        await delivered.promise;
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      },
    });
  } finally {
    release.resolve();
    await page.unroute('**/file', intercept);
  }
}

/** Exercise the authority and full Ink round trip on disposable working copies. */
async function exerciseResearchAuthoring(original, originalFile) {
  const clone = path.join(temp,'Research copy');
  await fs.mkdir(clone);
  restoreSnapshot(recovery,clone);
  const { file: native, report } = await interpretDocument(original);
  assert.ok(native,report.uncertainties.join(' '));
  const originalReferences = native.standoff.filter(row=>row.value === id).map(row=>row.id);
  assert.equal(originalReferences.length,2);
  const nativeFile = path.join(clone,'Witness.ink');
  await fs.writeFile(nativeFile,JSON.stringify(native));
  await start(clone);
  await file('Witness.ink').click();
  await flow().waitFor();
  await launch(lerName);
  await count('Florence',2);

  await selectText('Tuesday');
  await group('Florence').getByRole('button',{name:'Link selection to Florence'}).click();
  await count('Florence',3);
  await group('Florence').getByRole('button',{name:'Semantic Brush for Florence'}).click();
  await selectText('Wednesday');
  await page.keyboard.press('Enter');
  await count('Florence',4);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+z');
  await count('Florence',3);
  await page.keyboard.press('Control+Shift+z');
  await count('Florence',4);

  await selectText('Pope');
  await page.keyboard.press('Control+k');
  await panel('Scry').getByLabel('Scry command').fill('@' + id);
  await panel('Scry').getByRole('button',{name:'Florence',exact:true}).click();
  await panel('Scry').getByRole('button',{name:'Link passages',exact:true}).click();
  await count('Florence',5);
  assert.equal(await group('Florence').count(),1);
  assert.deepEqual(JSON.parse(await fs.readFile(nativeFile,'utf8')),native);
  await flow().focus();
  await page.keyboard.press('End');
  const beforeTyping = page.requests.length;
  await page.keyboard.insertText('x');
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(page.requests.length,beforeTyping);
  const saved = await saveDraft(nativeFile);
  assert.deepEqual(saved.standoff.filter(row=>row.value === id).map(row=>row.id),originalReferences);
  const added = saved.standoff.filter(row=>row.value?.id === id);
  assert.equal(added.length,3);
  assert.ok(added.every(row=>row.value.cabinet === 'b6850bc3-715c-4317-a0be-3da0cd37c024'));

  await group('Florence').getByRole('button',{name:'Inspect Florence in CARDex'}).click();
  const cardex = panel('Cardex');
  await cardex.locator('.record-form small').getByText(id,{exact:true}).waitFor();
  await cardex.getByLabel('Search records').fill(id);
  await cardex.locator('.record-row').filter({hasText:'Florence'}).first().click();
  await cardex.locator('.record-form small').getByText(id,{exact:true}).waitFor();
  const beforeRename = page.requests.length;
  await cardex.getByRole('textbox',{name:'name',exact:true}).fill('Florence witness');
  await cardex.getByRole('button',{name:'Apply changes'}).click();
  await count('Florence witness',5);
  const renameRequests = page.requests.slice(beforeRename).filter(request=>request.op==='knowledge-references');
  assert.deepEqual(renameRequests.map(request=>request.ids),[[id]]);
  assert.deepEqual(JSON.parse(await fs.readFile(nativeFile,'utf8')),saved);
  assert.equal(await panel('Flint').locator('.tabbar .current').filter({hasText:'•'}).count(),0);
  evidence.authoring = { legacy:2, added:3, semanticGroups:1, undoRedo:true, noTypingRequests:true,
    directAndLinkedCardexId:id, renameResolutionBatches:renameRequests.map(request=>request.ids.length), diskUnaffectedByRename:true };
  await cardex.getByRole('button',{name:'Document',exact:true}).click();
  await cardex.locator('.records').getByText(id + ' · b6850bc3-715c-4317-a0be-3da0cd37c024 · 5 local mentions',{exact:true}).waitFor();
  assert.equal(await cardex.locator('.records').getByText(new RegExp('^' + id + '.*local mentions$')).count(),1);
  evidence.authoring.cardexSemanticSummary = {groups:1, mentions:5};
  await cardex.getByRole('button',{name:'Close Cardex',exact:true}).click();
  await ler().getByLabel('Same-entity Resonance').check();
  await ler().getByRole('button',{name:'Close LER',exact:true}).click();
  await hoverTerm('Wednesday');
  await page.waitForFunction(() => document.querySelectorAll(
    '.folio:not([hidden]) g.ink-emphasised[data-renderer="mutable/entity-reference@1"]',
  ).length >= 4);
  evidence.authoring.resonanceAfterLERClosed = true;
  await panel('Flint').getByRole('button',{name:'Close tab',exact:true}).click();
  await page.getByRole('button',{name:'Save Workspace',exact:true}).click();
  await page.locator('#notice').getByText(/Workspace saved/i).waitFor();
  await stop();

  const renamed = path.join(clone,'Relocated witness.ink');
  await fs.rename(nativeFile,renamed);
  setRetirement(clone,'delete');
  await start(clone);
  await file('Relocated witness.ink').click();
  await flow().waitFor();
  await launch(lerName);
  await count('Florence witness',5);
  await group('Florence witness').getByText('Retired Entity',{exact:true}).waitFor();
  assert.deepEqual(JSON.parse(await fs.readFile(renamed,'utf8')),saved);
  assert.equal(await panel('Flint').locator('.tabbar .current').filter({hasText:'•'}).count(),0);
  await stop();
  setRetirement(clone,'restore');
  await start(clone);
  await file('Relocated witness.ink').click();
  await flow().waitFor();
  await launch(lerName);
  await count('Florence witness',5);
  await group('Florence witness').getByText('Resolved',{exact:true}).waitFor();
  assert.deepEqual(JSON.parse(await fs.readFile(renamed,'utf8')),saved);
  assert.equal(await panel('Flint').locator('.tabbar .current').filter({hasText:'•'}).count(),0);
  evidence.continuity = {edited:true,saved:true,relocated:true,reopened:true,retiredAndRestored:true,authoredBytesAndDirtyStatePreserved:true};
  await stop();

  for (const state of ['empty','unavailable']) {
    const root = path.join(temp,state);
    const location = path.join(root,'Detached.ink');
    await fs.mkdir(path.join(root,'.mutable'),{recursive:true});
    if (state==='unavailable') await fs.writeFile(path.join(root,'.mutable','mutable.db'),'Deliberately incompatible storage');
    await fs.writeFile(location,JSON.stringify(native));
    await start(root);
    await file('Detached.ink').click();
    await flow().waitFor();
    await panel('Flint').locator('.standoff-drawing path[stroke="var(--ink-entity)"]').first().waitFor({state:'attached'});
    await launch(lerName);
    const label = state==='empty'?'Unresolved reference':'Target unavailable';
    await ler().getByText(label,{exact:true}).first().waitFor();
    if (state==='unavailable') assert.equal(await ler().getByText('Unresolved reference',{exact:true}).count(),0);
    await flow().focus();
    await page.keyboard.press('End');
    await page.keyboard.insertText('x');
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+Shift+z');
    const changed = await saveDraft(location);
    assert.deepEqual(changed.standoff.filter(row=>row.value === id).map(row=>row.id),originalReferences);
    await panel('Flint').getByRole('button',{name:'Close tab',exact:true}).click();
    await file('Detached.ink').click();
    await flow().waitFor();
    assert.deepEqual(JSON.parse(await fs.readFile(location,'utf8')),changed);
    evidence[state] = { openedEditedSavedReopened:true, lexicalIdsPreserved:true, diagnostic:label };
    await stop();
  }

  const agentFile = path.join(clone,'Agent witness.ink');
  await fs.writeFile(agentFile,JSON.stringify(native));
  await start(clone);
  await file('Agent witness.ink').click();
  await flow().focus();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' Florence witness');
  const beforeProposal = await saveDraft(agentFile);
  const profiles = page.locator('#local-profile');
  const activeProfile = profiles.getByLabel('Active Profile');
  await profiles.locator('summary').click();
  await profiles.getByLabel('New Profile name').fill('Agent witness');
  await profiles.getByLabel('Declared Actor name').fill('Human Reviewer');
  await profiles.getByRole('button', { name:'Create Profile' }).click();
  await activeProfile.getByRole('option', { name:'Agent witness · Human Reviewer' }).waitFor({state:'attached'});
  await activeProfile.selectOption({ label:'Agent witness · Human Reviewer' });
  await profiles.locator('small').filter({hasText:/Locally declared Actor · Human Reviewer/}).waitFor();
  await profiles.locator('summary').click();
  const agent = panel('Research Agent');
  const dirty = () => panel('Flint').locator('.tabbar .current').filter({hasText:'•'});
  const investigate = () => agent.getByRole('button', { name: 'Investigate passage', exact: true }).click();
  async function proposeFlorence() {
    await selectText('Florence witness', true);
    await launch('Research Agent');
    try {
      if (generatedReview) await investigate();
      await agent.getByText('Historical reference assistant suggests Florence witness.', { exact:true }).waitFor();
    } catch (error) {
      console.error(JSON.stringify({ status: await agent.getByRole('status').allTextContents(),
        notices: await page.locator('#notice').allTextContents(), errors: page.errors,
        requestOperations: page.requests.slice(-12).map(request => request.op) }));
      throw error;
    }
  }

  if (generatedReview) {
    await selectText('Florence witness');
    const beforeOpen = page.requests.length;
    await launch('Research Agent');
    await agent.getByRole('button', { name: 'Investigate passage', exact: true }).waitFor();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(page.requests.slice(beforeOpen).filter(request => request.op === 'knowledge-search').length, 0);

    const held = { arrived: Promise.withResolvers(), release: Promise.withResolvers(), delivered: Promise.withResolvers() };
    let intercept = true;
    const delaySearch = async route => {
      const body = route.request().postDataJSON();
      if (!intercept || body?.op !== 'knowledge-search') return route.fallback();
      intercept = false;
      const response = await route.fetch();
      held.arrived.resolve();
      await held.release.promise;
      await route.fulfill({ response }).catch(() => {});
      held.delivered.resolve();
    };
    await page.route('**/file', delaySearch);
    try {
      await investigate();
      await Promise.race([held.arrived.promise, page.waitForTimeout(7000).then(() => { throw Error('Entity search did not reach its native publication boundary'); })]);
      await agent.getByText('Investigating the selected passage…', { exact: true }).waitFor();
      const picker = agent.getByLabel('Research provider');
      await picker.selectOption({ label: 'Structural emphasis assistant' });
      assert.equal(await agent.getByRole('button', { name: 'Apply bold emphasis' }).count(), 0);
      await investigate();
      await agent.getByRole('button', { name: 'Apply bold emphasis' }).waitFor();
      await agent.getByLabel('Captured source passage').getByText('Florence witness', { exact: true }).waitFor();
      held.release.resolve();
      await held.delivered.promise;
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await agent.getByText(/Historical reference assistant suggests/).count(), 0);
      await agent.getByRole('button', { name: 'Apply bold emphasis' }).waitFor();
      assert.equal(await dirty().count(), 0);
      assert.deepEqual(JSON.parse(await fs.readFile(agentFile, 'utf8')), beforeProposal);
      await agent.getByRole('button', { name: 'Reject suggestion' }).click();
      await agent.waitFor({ state: 'detached' });
    } finally {
      held.release.resolve();
      await page.unroute('**/file', delaySearch);
    }
    evidence.explicitInvestigation = { noAutomaticTask: true, selectionAloneIsIdle: true, realSearchSuperseded: true,
      lateResultExcluded: true, sourceQuote: 'Florence witness', successorRejectedWithoutDirtying: true };

    await selectText('Florence witness');
    await launch('Research Agent');
    await holdResearchResponse('knowledge-search', async held => {
      await investigate();
      diagnostic('waiting for native response before explicit task cancellation');
      await held.reached();
      await agent.getByRole('button', { name: 'Cancel investigation' }).click();
      await agent.waitFor({ state: 'detached' });
      await selectText('Florence witness');
      const beforeReopen = page.requests.length;
      await launch('Research Agent');
      await agent.getByRole('button', { name: 'Investigate passage' }).waitFor();
      await held.deliver();
      assert.equal(page.requests.slice(beforeReopen).filter(request => request.op === 'knowledge-search').length, 0);
      assert.equal(await agent.getByRole('button', { name: 'Accept reference' }).count(), 0);
      assert.equal(await dirty().count(), 0);
      assert.deepEqual(JSON.parse(await fs.readFile(agentFile, 'utf8')), beforeProposal);
      await agent.getByRole('button', { name: 'Close Research Agent' }).click();
      await agent.waitFor({ state: 'detached' });
      evidence.cancelledInvestigation = { settledNativeSearch: true, successorIdle: true,
        lateReviewExcluded: true, sourceAndDirtyStatePreserved: true };
    });
  }

  await proposeFlorence();
  const discovered = await agent.getByLabel('Research provider').locator('option').allTextContents();
  assert.deepEqual(discovered, qualifyStyles
    ? ['Historical reference assistant', 'Scholarly emphasis assistant', 'Structural emphasis assistant']
    : ['Historical reference assistant']);
  evidence.providerDiscovery = { composition: generatedReview ? 'semantex qualification' : qualifyStyles ? 'legacy qualification' : 'shipping', labels: discovered };
  await agent.getByRole('button',{name:'Reject suggestion',exact:true}).click();
  await agent.waitFor({state:'hidden'});
  assert.equal(await dirty().count(),0);
  assert.deepEqual(JSON.parse(await fs.readFile(agentFile,'utf8')),beforeProposal);
  await flow().focus();
  await page.keyboard.press('Control+z');
  assert.equal((await flow().textContent()).includes(' Florence witness'), false);
  await page.keyboard.press('Control+Shift+z');
  assert.equal((await flow().textContent()).includes(' Florence witness'), true);
  await dirty().waitFor({state:'hidden'});

  await proposeFlorence();
  await flow().focus();
  await page.keyboard.press('End');
  await page.keyboard.insertText('x');
  await agent.locator('.titlebar strong').click();
  await agent.getByRole('button',{name:'Accept reference',exact:true}).click();
  await agent.getByText(/The passage changed/).waitFor();
  await agent.getByRole('button',{name:'Close Research Agent',exact:true}).click();
  await flow().focus();
  await page.keyboard.press('Control+z');
  await dirty().waitFor({state:'hidden'});

  await proposeFlorence();
  await profiles.locator('summary').click();
  await activeProfile.selectOption({ label: 'No Profile' });
  await profiles.locator('small').filter({ hasText: /Locally declared Actor · Human Reviewer/ }).waitFor({ state: 'hidden' });
  await profiles.locator('summary').click();
  await agent.getByRole('button', { name: 'Accept reference', exact: true }).click();
  await agent.getByText(/Participation changed/).waitFor();
  assert.equal(await dirty().count(), 0);
  await agent.getByRole('button', { name: 'Close Research Agent' }).click();
  await profiles.locator('summary').click();
  await activeProfile.selectOption({ label: 'Agent witness · Human Reviewer' });
  await profiles.locator('small').filter({ hasText: /Locally declared Actor · Human Reviewer/ }).waitFor();
  await profiles.locator('summary').click();

  if (generatedReview) {
    await proposeFlorence();
    const held = { arrived: Promise.withResolvers(), release: Promise.withResolvers() };
    let intercept = true;
    const delayApproval = async route => {
      if (!intercept || route.request().postDataJSON()?.op !== 'knowledge-references') return route.fallback();
      intercept = false;
      const response = await route.fetch();
      held.arrived.resolve();
      await held.release.promise;
      await route.fulfill({ response }).catch(() => {});
    };
    await page.route('**/file', delayApproval);
    try {
      await agent.getByRole('button', { name: 'Accept reference' }).click();
      await Promise.race([held.arrived.promise, page.waitForTimeout(7000).then(() => { throw Error('Native approval lookup did not enter the hold'); })]);
      await profiles.locator('summary').click();
      await activeProfile.selectOption({ label: 'No Profile' });
      await profiles.locator('small').filter({ hasText: /Locally declared Actor · Human Reviewer/ }).waitFor({ state: 'hidden' });
      await profiles.locator('summary').click();
      held.release.resolve();
      await agent.getByText(/Participation changed/).waitFor();
      assert.equal(await dirty().count(), 0);
      assert.deepEqual(JSON.parse(await fs.readFile(agentFile, 'utf8')), beforeProposal);
      await agent.getByRole('button', { name: 'Close Research Agent', exact: true }).click();
      await profiles.locator('summary').click();
      await activeProfile.selectOption({ label: 'Agent witness · Human Reviewer' });
      await profiles.locator('small').filter({ hasText: /Locally declared Actor · Human Reviewer/ }).waitFor();
      await profiles.locator('summary').click();
      evidence.retiredInFlightApproval = { reachedNativeRead: true, retiredDuringRead: true, refused: true,
        sourceAndDirtyStatePreserved: true };
    } finally {
      held.release.resolve();
      await page.unroute('**/file', delayApproval);
    }
  }

  if (generatedReview) {
    const previewCount = () => page.evaluate(() => CSS.highlights.get('chrysalis-preview')?.size ?? 0);
    const beforePreview = await previewCount();
    await proposeFlorence();
    assert.equal(await previewCount(), beforePreview + 1);
    await holdResearchResponse('knowledge-references', async held => {
      await agent.getByRole('button', { name: 'Accept reference' }).click();
      diagnostic('waiting for native response before occurrence retirement');
      await held.reached();
      await agent.getByRole('button', { name: 'Close Research Agent' }).press('Enter');
      await agent.waitFor({ state: 'detached' });
      await held.deliver();
      assert.equal(await previewCount(), beforePreview);
      assert.deepEqual(page.errors, [], 'The retired controller must not invoke preview cleanup through its expired borrow');
      assert.equal(await dirty().count(), 0);
      assert.deepEqual(JSON.parse(await fs.readFile(agentFile, 'utf8')), beforeProposal);
      evidence.closedInFlightApproval = { settledNativeValidation: true, occurrenceRetired: true,
        previewReleasedByEdition: true, pageErrors: 0, sourceAndDirtyStatePreserved: true };
    });
  }

  await proposeFlorence();
  // Exercise a repeat gesture on the same control before the graph recheck returns.
  await agent.getByRole('button',{name:'Accept reference',exact:true}).evaluate(button => {
    button.click();
    button.click();
  });
  await agent.getByText(/Reference added. Approved by Human Reviewer/).waitFor();
  if (generatedReview) {
    await agent.getByText('Proposal origin', { exact: true }).waitFor();
    await agent.getByText('Approving participant', { exact: true }).waitFor();
    await agent.getByText('Authored in Ink. Use Save to persist your edits.', { exact: true }).waitFor();
  }
  await dirty().waitFor();
  assert.deepEqual(JSON.parse(await fs.readFile(agentFile,'utf8')),beforeProposal);
  await agent.getByRole('button',{name:'Close Research Agent',exact:true}).click();
  await flow().focus();
  await page.keyboard.press('Control+z');
  await dirty().waitFor({state:'hidden'});
  await page.keyboard.press('Control+Shift+z');
  await dirty().waitFor();
  const withProposal = await saveDraft(agentFile);
  const accepted = withProposal.standoff.filter(row=>row.value?.id === id);
  assert.equal(accepted.length,1);
  assert.equal(accepted[0].value.cabinet,'b6850bc3-715c-4317-a0be-3da0cd37c024');
  const [{ block, anchor }] = accepted[0].segments;
  const source = withProposal.blocks.find(row => row.id === block);
  assert.equal([...source.data.text].slice(anchor.start,anchor.end).join(''),'Florence witness');
  await panel('Flint').getByRole('button',{name:'Close tab',exact:true}).click();
  await file('Agent witness.ink').click();
  await flow().waitFor();
  await launch(lerName);
  await count('Florence witness',3);
  evidence.agent = { origin:'local exact-label provider', approver:'Human Reviewer',
    rejectedWithoutDirtyingOrUndoEntry:true,
    staleRefused:true, retiredParticipationRefused:true, undoRedo:true, persistedOnlyAfterSave:true, acceptedOnce:true, reopened:true };

  let lastSaved = withProposal;
  const styleCases = qualifyStyles ? [
    { key: 'italic', provider: 'Scholarly emphasis assistant', name: 'Italic', type: 'core/italic@1' },
    { key: 'bold', provider: 'Structural emphasis assistant', name: 'Bold', type: 'core/bold@1' },
  ] : [];
  for (const style of styleCases) {
    await selectText('Florence witness');
    await launch('Research Agent');
    const styleReview = panel('Research Agent');
    const styledStart = page.requests.length;
    await styleReview.getByLabel('Research provider').selectOption({ label: style.provider });
    if (generatedReview) await investigate();
    const apply = styleReview.getByRole('button', { name: 'Apply ' + style.key + ' emphasis' });
    try {
      await apply.waitFor();
    } catch (error) {
      console.error(JSON.stringify({ stage: 'style review ready', provider: style.provider,
        status: await styleReview.getByRole('status').allTextContents(),
        operations: page.requests.slice(styledStart).map(request => request.op), pageErrors: page.errors }));
      throw error;
    }
    assert.equal(await dirty().count(), 0);
    await apply.evaluate(button => { button.click(); button.click(); });
    await styleReview.getByText(style.name + ' emphasis added.', { exact: false }).waitFor();
    await dirty().waitFor();
    assert.deepEqual(JSON.parse(await fs.readFile(agentFile, 'utf8')), lastSaved);
    await flow().focus();
    await page.keyboard.press('Control+z');
    await dirty().waitFor({ state: 'detached' });
    await page.keyboard.press('Control+Shift+z');
    await dirty().waitFor();
    const styled = await saveDraft(agentFile);
    const originallyStyled = new Set(lastSaved.standoff.filter(row => row.type === style.type).map(row => row.id));
    const newStyles = styled.standoff.filter(row => row.type === style.type && !originallyStyled.has(row.id));
    assert.equal(newStyles.length, 1);
    assert.equal(newStyles[0].value, true);
    assert.equal(newStyles[0].segments.length, 1);
    const segment = newStyles[0].segments[0];
    const block = styled.blocks.find(row => row.id === segment.block);
    assert.equal(Array.from(block.data.text).slice(segment.anchor.start, segment.anchor.end).join(''), 'Florence witness');
    assert.equal(page.requests.slice(styledStart).filter(request => request.op.startsWith('knowledge-')).length, 0);
    // The completed review has its own Window disposition. Close it
    // explicitly before opening the next capture, independently of Flint.
    await styleReview.getByRole('button', { name: 'Close Research Agent', exact: true }).press('Enter');
    await styleReview.waitFor({ state: 'detached' });
    await panel('Flint').getByRole('button', { name: 'Close tab', exact: true }).click();
    await file('Agent witness.ink').click();
    await flow().waitFor();
    assert.deepEqual(JSON.parse(await fs.readFile(agentFile, 'utf8')), styled);
    lastSaved = styled;
    evidence.agent[style.key] = { type: style.type, value: true, extent: segment.anchor,
      acceptedOnce: true, undoRedo: true, persistedOnlyAfterSave: true, reopened: true, knowledgeRequests: 0 };
  }
  await stop();

  assert.deepEqual(await fs.readFile(originalFile),original);
  console.log(JSON.stringify({chrome:browser.version(),...evidence},null,2));
}
