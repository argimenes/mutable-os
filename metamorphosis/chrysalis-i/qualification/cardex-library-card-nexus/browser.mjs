/** Focused actual-Cabinet witness for the library-card presentation.
 * One bounded fixture establishes identity, roles and saved source membership.
 * The baseline server override runs the same discriminator against the prior
 * qualified executable without changing its running authorial specimen.
 * Glossary: ../../../ontology/glossary.md#term-qualification, #concept-entity.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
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

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const workspace = await mkdtemp(join(tmpdir(), 'cardex-library-browser-'));
const cabinet = join(workspace, 'Florentine correspondence');
let server, browser, page, db;
try {
  await mkdir(join(cabinet, '.mutable'), { recursive: true });
  const store = openCabinetKnowledge(cabinet);
  const actor = { id: crypto.randomUUID(), name: 'Specimen author', createdUtc: new Date().toISOString() };
  const participation = { actor, check() {}, checkOrigin() {} };
  const entity = (name, type, description = '') => store.write({
    id: crypto.randomUUID(), operationId: crypto.randomUUID(), expected: null, fields: { name, type, description },
  }, () => {}, participation).record;
  const andrea = entity('Andrea del Verrocchio', 'Person', 'Florentine sculptor, painter and goldsmith.');
  const leo = entity('Leonardo da Vinci', 'Person');
  const luca = entity('Luca Landucci', 'Person');
  const characteristic = entity('Renaissance painter', 'Concept');
  const florence = entity('Florence', 'Place');
  const empty = entity('Unconnected Entity', 'Person');
  const paged = entity('Paged researcher', 'Person');
  const incidence = (role, record) => ({ id: crypto.randomUUID(), role, target: record.target });
  const claim = (kind, expression, participants, qualifiers) => store.commitClaim({
    cabinet: store.cabinet, id: crypto.randomUUID(), operationId: crypto.randomUUID(),
    expected: null, kind, expression, participants, qualifiers,
  }, () => {}, participation).record;
  claim('Trait', null, [incidence('Subject', andrea)], [incidence('type-of', characteristic)]);
  const statement = claim('Event', 'The painter began work on a study in Florence.',
    [incidence('Subject', leo), incidence('AccordingTo', luca), incidence('Object', florence), incidence('Participant', andrea)], []);
  for(let index=1;index<=9;index++)
    claim('Event','Page control '+String(index).padStart(2,'0'),[incidence('Subject',paged)],[]);
  store.writeRelationship({ cabinet: store.cabinet, id: crypto.randomUUID(),
    operationId: crypto.randomUUID(), expected: null, source: leo.target, target: andrea.target, type: 'studied with' },
  () => {}, participation);
  store.deliverAudit();
  store.close();

  const repository = createResolver({ ...mediaServices(), storage: await localFolder(cabinet) });
  const source = await repository.create('Florentine notes.ink', { text: 'Andrea appears twice in these illustrative notes.' });
  for (const end of [6, 12]) source.semantics.dispatch({
    kind: 'createProperty', type: 'mutable/entity-reference@1',
    owner: { kind: 'document' }, value: andrea.target,
    segments: [{ block: source.first.id, anchor: { kind: 'range', start: 0, end } }],
  }, source.revision);
  await source.save();
  source.close();
  db = new Database(join(cabinet, '.mutable', 'mutable.db'), { readonly: true });

  const serverPath = process.env.CARDEX_BASELINE_SERVER ?? fileURLToPath(new URL('../../mutable/server.mjs', import.meta.url));
  server = spawn(process.execPath, ['--experimental-strip-types', serverPath, '--cabinet', cabinet],
    { env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: join(workspace, 'settings') }, stdio: ['ignore', 'pipe', 'inherit'] });
  const output = createInterface({ input: server.stdout });
  const [line] = await once(output, 'line');
  output.close();
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1620, height: 1020 } });
  page.setDefaultTimeout(7500);
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (request.url().endsWith('/file') && request.postData()) requests.push(request.postDataJSON());
  });
  await page.goto(line.match(/http:\/\/\S+/)[0]);
  const click = (area, name) => area.getByRole('button', { name, exact: typeof name === 'string' }).click();
  const profile = page.locator('#local-profile');
  await profile.locator('summary').click();
  await profile.getByLabel('New Profile name', { exact: true }).fill('Reader');
  await profile.getByLabel('Declared Actor name', { exact: true }).fill('Scholar');
  await click(profile, 'Create Profile');
  await profile.getByLabel('Active Profile').selectOption({ label: 'Reader · Scholar' });
  await profile.locator('summary').click();
  await click(page.locator('#launcher'), 'Cardex');
  const cardex = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^cardex$/i }) });
  await cardex.getByLabel('Find Entity').fill('Andrea');
  await cardex.getByRole('button', { name: /^Andrea del Verrocchio/ }).waitFor();
  await click(cardex, 'Record search');
  await cardex.getByText(/Search recorded · 1 Entities/).waitFor();
  await click(cardex, /^Andrea del Verrocchio/);
  await cardex.getByRole('heading', { name: andrea.name }).waitFor();
  const tabs = cardex.getByRole('tablist', { name: 'Selected Entity views' });
  assert.equal(await tabs.count(), 1, 'Entity card requires the approved local tablist');
  const overview = tabs.getByRole('tab', { name: 'Overview' });
  const mentions = tabs.getByRole('tab', { name: 'Mentions' });
  const documents = tabs.getByRole('tab', { name: 'Documents' });
  const queries = tabs.getByRole('tab', { name: 'Queries' });
  const tabPanel = cardex.getByRole('tabpanel');
  const traits = tabPanel.getByRole('region', { name: 'Traits' });
  const relations = tabPanel.getByRole('region', { name: 'Relations' });
  const claims = tabPanel.getByRole('region', { name: 'Claims' });
  const traitRow = traits.getByRole('button', { name: /Renaissance painter/ });
  const relationRow = relations.getByRole('button', { name: /studied with/ });
  const claimRow = claims.getByRole('button', { name: /began work/ });
  await traitRow.waitFor();
  await relationRow.waitFor();
  await claimRow.waitFor();
  assert.equal(await traitRow.locator('.cardex-role-tag').innerText(), 'Subject');
  assert.equal(await relationRow.locator('.cardex-role-tag').innerText(), 'Incoming');
  assert.equal(await claimRow.locator('.cardex-role-tag').innerText(), 'Participant');
  assert.equal(await cardex.locator('.cardex-cabinet-label').innerText(), 'Florentine correspondence');
  const rail = await cardex.locator('.card-tabs button').allTextContents();
  assert.deepEqual(rail, ['Entities', 'Claims', 'Relationships', 'Traits', 'Document', 'Standoff', 'Queries']);

  // Resize the actual host Window, leaving its independent drag/close controls.
  const handle = await cardex.locator('.resize').boundingBox();
  await page.mouse.move(handle.x + 8, handle.y + 8);
  await page.mouse.down();
  await page.mouse.move(handle.x + 8, handle.y + 228, { steps: 8 });
  await page.mouse.up();
  if (process.env.CARDEX_EVIDENCE_DIR) await cardex.screenshot({ path: join(process.env.CARDEX_EVIDENCE_DIR, 'entity-view-wide.png') });

  const sourceReads = () => requests.filter(request => request.op === 'knowledge-inspect' && request.savedSources).length;
  const connectedReads = () => requests.filter(request => request.op === 'knowledge-cardex-read').length;
  const mutations = () => requests.filter(request => /knowledge-(write|commit|inquiry-write|standoff-write)|^replace$/.test(request.op)).length;
  // The owner establishes the initial local corpus asynchronously. Await
  // the two known fixture marks before measuring the settled page's reuse.
  const deadline=Date.now()+6000;
  while(db.prepare('SELECT count(*) FROM NativeStandoffProperty WHERE targetEntityGuid=?').pluck().get(andrea.id)!==2){
    if(Date.now()>deadline)throw Error('The fixture source index did not establish');
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  const readsBefore = sourceReads(), writesBefore = mutations(), connectedBefore = connectedReads();
  await overview.focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await mentions.evaluate(element => element === document.activeElement), true);
  assert.equal(await overview.getAttribute('aria-selected'), 'true');
  await page.keyboard.press('Enter');
  await mentions.getAttribute('aria-selected');
  await tabPanel.getByText('Florentine notes.ink', { exact: true }).first().waitFor();
  assert.equal(sourceReads() - readsBefore, 1);
  assert.equal(await tabPanel.getByRole('listitem').count(), 2);
  await documents.click();
  await tabPanel.getByText('2 mention(s) on this page', { exact: false }).waitFor();
  assert.equal(await tabPanel.getByRole('listitem').count(), 1);
  assert.equal(sourceReads() - readsBefore, 1, 'Mentions and Documents must share the same settled observation');
  assert.equal(connectedReads(), connectedBefore, 'Hidden Overview does not reload');
  if (process.env.CARDEX_EVIDENCE_DIR) await cardex.screenshot({ path: join(process.env.CARDEX_EVIDENCE_DIR, 'documents-tab.png') });
  await mentions.click();
  await tabPanel.getByRole('listitem').first().waitFor();
  assert.equal(sourceReads() - readsBefore, 1);
  await queries.click();
  await tabPanel.getByText('Queries containing this Entity').waitFor();
  assert.equal(requests.filter(request => request.op === 'knowledge-inquiry-read' && request.query?.kind === 'inverse').length, 1);
  assert.equal(mutations(), writesBefore);

  await overview.click();
  await claimRow.click();
  await cardex.getByRole('heading', { name: statement.expression ?? 'The painter began work on a study in Florence.' }).waitFor();
  await click(cardex, 'Back to Entity');
  await claimRow.waitFor();
  await page.waitForFunction(() => document.activeElement?.dataset.cardexFocus?.startsWith('claims:'));
  assert.equal(await overview.getAttribute('aria-selected'), 'true');
  assert.equal(mutations(), writesBefore);
  await click(traits, 'Connect existing');
  await page.getByRole('dialog', { name: 'Find Traits' }).waitFor();
  await page.keyboard.press('Escape');
  await click(relations, 'Find relation');
  await page.getByRole('dialog', { name: 'Find Relationships' }).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(mutations(), writesBefore);

  const wide = await cardex.boundingBox(), resize = await cardex.locator('.resize').boundingBox();
  await page.mouse.move(resize.x + 8, resize.y + 8);
  await page.mouse.down();
  await page.mouse.move(resize.x + 8 - Math.max(0, wide.width - 590), resize.y + 8, { steps: 8 });
  await page.mouse.up();
  await claimRow.waitFor();
  assert.ok((await cardex.boundingBox()).width < 650);
  assert.equal(await cardex.locator('.pane-body').evaluate(element => element.scrollWidth <= element.clientWidth + 1), true);
  if (process.env.CARDEX_EVIDENCE_DIR) await cardex.screenshot({ path: join(process.env.CARDEX_EVIDENCE_DIR, 'entity-view-narrow.png') });
  await click(cardex, 'Back to Entities');
  await cardex.getByLabel('Find Entity').fill('Unconnected');
  await click(cardex, /^Unconnected Entity/);
  await tabPanel.getByText('No connected Traits').waitFor();
  await tabPanel.getByText('No connected Relations').waitFor();
  await tabPanel.getByText('No connected Claims').waitFor();
  assert.equal(await overview.getAttribute('aria-selected'), 'true');
  assert.equal(mutations(), writesBefore);
  await click(cardex, 'Back to Entities');
  await cardex.getByLabel('Find Entity').fill('Paged researcher');
  await click(cardex, /^Paged researcher/);
  const pagedClaims=tabPanel.getByRole('region',{name:'Claims'});
  await click(pagedClaims,'More Claims');
  const lastClaim=pagedClaims.getByRole('button',{name:/Page control 09/});
  await lastClaim.waitFor();
  // Retain the actual second cursor and scrolled position across exact detail.
  const lower=await cardex.locator('.resize').boundingBox();
  await page.mouse.move(lower.x+8,lower.y+8);await page.mouse.down();
  await page.mouse.move(lower.x+8,lower.y-240,{steps:8});await page.mouse.up();
  await lastClaim.scrollIntoViewIfNeeded();
  const paneBody=cardex.locator('.pane-body');
  const priorScroll=await paneBody.evaluate(body=>body.scrollTop);
  await lastClaim.click();
  await cardex.getByRole('heading',{name:'Page control 09'}).waitFor();
  await click(cardex,'Back to Entity');
  await lastClaim.waitFor();
  await page.waitForFunction(()=>document.activeElement?.dataset.cardexFocus?.startsWith('claims:'));
  assert.equal(await pagedClaims.getByRole('button',{name:/Page control 01/}).count(),0);
  assert.ok(Math.abs(await paneBody.evaluate(body=>body.scrollTop)-priorScroll)<=2);
  assert.equal(mutations(),writesBefore);
  assert.equal(db.prepare('SELECT count(*) FROM Claim').pluck().get(), 11);
  assert.equal(db.prepare('SELECT count(*) FROM Relationship').pluck().get(), 1);
  assert.equal(db.prepare('SELECT count(*) FROM Query').pluck().get(), 1);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ browser: browser.version(), nativeRootLabel: 'Florentine correspondence', tabs: 4,
    sources: { mentions: 2, representedDocuments: 1, ownerReadsWhileSwitching: 1 },
    exactConnectedReturn: true, selectedRowFocus: true, nativeWritesDuringTabNavigation: 0,
    emptySections: 3, retainedSecondPage: true, retainedScrollCssPixels: priorScroll, narrowWidth: (await cardex.boundingBox()).width, wideWidth: wide.width }, null, 2));
} catch (error) {
  if (page) console.error(await page.locator('body').innerText().catch(() => ''));
  throw error;
} finally {
  db?.close();
  await browser?.close();
  if (server && server.exitCode === null) { const exited = once(server, 'exit'); server.kill(); await exited; }
  await rm(workspace, { recursive: true, force: true });
}
