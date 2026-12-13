/** Drive the stock and optional generated CARDex Standoff views through the
 * actual Desktop, Cabinet writer and persisted native Ink authoring.
 *
 * Glossary
 * [Qualification](../../../ontology/glossary.md#term-qualification) — observation at one executable.
 * [Standoff Property](../../../ontology/glossary.md#concept-standoff-property) — identified authored annotation.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { createRequire } from 'node:module';
import { mkdtemp, mkdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { createResolver } from '../../application/index.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { localFolder } from '../../host/folder.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const workspace = await mkdtemp(path.join(tmpdir(), 'cardex-standoff-browser-'));
const cabinet = path.join(workspace, 'Cabinet');
const laboratory = process.env.CARDEX_STANDOFF_LAB === '1';
const unrelated = process.env.CARDEX_STANDOFF_GROWTH === '1' ? 4 : 0;
let server, browser, page, inspect;
try {
  await mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  const graph = openCabinetKnowledge(cabinet);
  let subject, peer, claim, contrary;
  try {
    const author = { id: crypto.randomUUID(), name: 'Fixture writer', createdUtc: new Date().toISOString() };
    const participation = { actor: author, check() {}, checkOrigin() {} };
    const create = name => graph.write({ id: crypto.randomUUID(), operationId: crypto.randomUUID(), expected: null,
      fields: { name, type: 'Concept' } }, () => {}, participation).record;
    subject = create('A designated referent');
    peer = create('A second referent');
    const writeClaim = expression => graph.commitClaim({
      cabinet: graph.cabinet, id: crypto.randomUUID(), operationId: crypto.randomUUID(),
      expected: null, expression, kind: null, participants: [], qualifiers: [],
    }, () => {}, participation).record;
    claim = writeClaim('Independent interpretation');
    contrary = writeClaim('A competing reading');
    graph.deliverAudit();
  } finally { graph.close(); }
  const repository = createResolver({ ...mediaServices(), storage: await localFolder(cabinet) });
  const source = await repository.create('Witness.ink', { text: 'The authored passage.' });
  for (const [end, target] of [[12, subject.target], [17, peer.target]])
    source.semantics.dispatch({ kind: 'createProperty', type: 'mutable/entity-reference@1',
      owner: { kind: 'document' }, value: target,
      segments: [{ block: source.first.id, anchor: { kind: 'range', start: 0, end } }] }, source.revision);
  await source.save();
  source.close();
  const receiving = await repository.create('Receiver.ink', { text: 'Independent receiving composition.' });
  await receiving.save();
  receiving.close();
  for (let index = 0; index < unrelated; index++) {
    const extra = await repository.create('Unrelated-' + index + '.ink', { text: 'Independent scope ' + index });
    await extra.save();
    extra.close();
  }
  const storedSource = path.join(cabinet, 'Witness.ink');
  const bytes = await readFile(storedSource);
  const authored = JSON.parse(bytes).standoff;
  inspect = new Database(path.join(cabinet, '.mutable', 'mutable.db'), { readonly: true });
  const packageRoot = fileURLToPath(new URL('../../', import.meta.url));
  server = spawn(process.execPath, ['--experimental-strip-types', path.join(packageRoot, 'mutable/server.mjs'), '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(workspace, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const output = createInterface({ input: server.stdout });
  const [line] = await once(output, 'line');
  output.close();
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1620, height: 1020 } });
  page.setDefaultTimeout(8000);
  const errors = [], operations = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (request.url().endsWith('/file') && request.postData()) operations.push(request.postDataJSON().op);
  });
  if (laboratory) await page.addInitScript(() => history.replaceState(null, '', '/?standoff=1' + location.hash));
  await page.goto(line.match(/http:\/\/\S+/)[0]);
  const panel = title => page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: new RegExp('^' + title + '$') }) });
  const control = (area, name) => area.getByRole('button', { name, exact: typeof name === 'string' });
  const profile = page.locator('#local-profile');
  await profile.locator('summary').click();
  await profile.getByLabel('New Profile name', { exact: true }).fill('Reader');
  await profile.getByLabel('Declared Actor name', { exact: true }).fill('Scholar');
  await control(profile, 'Create Profile').click();
  await profile.getByLabel('Active Profile').selectOption({ label: 'Reader · Scholar' });
  await profile.locator('summary').click();
  const flint = panel('Flint').first();
  for (let index = 0; index < unrelated; index++) {
    await flint.locator('.tree button').filter({ hasText: 'Unrelated-' + index + '.ink' }).click();
    await flint.locator('.folio:visible .flow').filter({ hasText: 'Independent scope ' + index }).waitFor();
  }
  await flint.locator('.tree button').filter({ hasText: 'Witness.ink' }).click();
  const flow = flint.locator('.folio:visible .flow').filter({ hasText: 'The authored passage.' });
  await flow.focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+End');

  await control(page.locator('#launcher'), 'Cardex').click();
  const cardex = panel('Cardex');
  await control(cardex, 'Standoff').click();
  await control(cardex, 'Inspect selected Ink annotation').click();
  await control(cardex, new RegExp('Select annotation ' + authored[0].id + ' ·')).click();
  assert.equal(inspect.prepare('SELECT count(*) AS n FROM CardexStandoffMark').get().n, 0);
  await control(cardex, 'Make available in Graph').click();
  await cardex.getByText('Annotation enrolled.', { exact: true }).waitFor();
  const enrolled = inspect.prepare('SELECT guid,propertyId FROM CardexStandoffMark').all();
  assert.equal(enrolled.length, 1);
  assert.equal(enrolled[0].propertyId, authored[0].id);
  /** Drive the two presentations' explicit draft controls through one witness. */
  async function attach(label, role) {
    await control(cardex, 'Add enrichment').click();
    await cardex.getByLabel(laboratory ? 'Association role' : 'Enrichment role').fill(role);
    await cardex.getByLabel(laboratory ? 'Find an existing Entity, Concept or Claim' : 'Find Entity or Claim').fill(label);
    await control(cardex, laboratory ? 'Search Knowledge' : 'Find enrichment target').click();
    await control(cardex, new RegExp('^' + label)).click();
    await control(cardex, laboratory ? 'Commit association' : 'Commit enrichment').click();
    await cardex.getByText('Enrichment committed.', { exact: true }).waitFor();
  }
  await attach('Independent interpretation', 'interprets');
  const relation = inspect.prepare('SELECT * FROM CardexStandoffRelation').get();
  assert.equal(relation.markGuid, enrolled[0].guid);
  assert.equal(relation.targetClaimGuid, claim.id);
  assert.equal(relation.role, 'interprets');
  if (!laboratory) {
    await attach('A competing reading', 'qualifies');
    const second = inspect.prepare('SELECT * FROM CardexStandoffRelation WHERE targetClaimGuid=?').get(contrary.id);
    const edit = () => control(cardex, 'Edit enrichment ' + second.guid).click();
    await edit();
    await cardex.getByLabel('Enrichment role').fill('Abandoned draft');
    await control(cardex, 'Cancel enrichment draft').click();
    assert.equal(inspect.prepare('SELECT role FROM CardexStandoffRelation WHERE guid=?').pluck().get(second.guid), 'qualifies');
    await edit();
    await cardex.getByLabel('Enrichment role').fill('disputes');
    await control(cardex, 'Commit enrichment').click();
    await cardex.getByText('Enrichment committed.', { exact: true }).waitFor();
    assert.equal(inspect.prepare('SELECT role FROM CardexStandoffRelation WHERE guid=?').pluck().get(second.guid), 'disputes');
    await edit();
    await control(cardex, 'Withdraw selected enrichment').click();
    await cardex.getByText('Enrichment committed.', { exact: true }).waitFor();
    assert.deepEqual(inspect.prepare('SELECT guid FROM CardexStandoffRelation').pluck().all(), [relation.guid]);
    assert.equal(inspect.prepare('SELECT expression FROM Claim WHERE guid=?').pluck().get(contrary.id), 'A competing reading');
  }
  assert.deepEqual(await readFile(storedSource), bytes);
  await control(cardex, 'Navigate to exact current mark').click();
  assert.equal(await page.evaluate(() => getSelection()?.toString()), 'The authored');

  await cardex.dispatchEvent('pointerdown');
  await control(cardex, 'Claims').click();
  await cardex.getByLabel('Search records').fill(claim.id);
  await control(cardex, 'Independent interpretation').click();
  await control(cardex, 'Explore enrolled annotations').click();
  await cardex.getByLabel(laboratory ? 'Find marks by' : 'Enrolled annotation query').selectOption('enrichment-target');
  await control(cardex, laboratory ? 'Find marks' : 'Find enrolled annotations').click();
  const result = control(cardex, new RegExp(enrolled[0].guid));
  await result.waitFor();
  await result.click();
  await control(cardex, 'Refresh source observation').click();
  await cardex.getByText('Saved observation refreshed.', { exact: true }).waitFor();

  const before = operations.filter(op => op.startsWith('knowledge-')).length;
  const domWork = await cardex.locator('.record-form').evaluateHandle(node => {
    let writes = 0;
    const observer = new MutationObserver(records => { writes += records.length; });
    observer.observe(node, { subtree: true, childList: true, attributes: true, characterData: true });
    return () => { writes += observer.takeRecords().length; observer.disconnect(); return writes; };
  });
  await flow.focus();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' Unrelated.');
  await flow.filter({ hasText: /Unrelated/ }).waitFor();
  assert.equal(operations.filter(op => op.startsWith('knowledge-')).length, before);
  const unrelatedCardexMutations = await domWork.evaluate(read => read());
  await domWork.dispose();
  assert.equal(unrelatedCardexMutations, 0);
  if (!laboratory) {
    await cardex.dispatchEvent('pointerdown');
    await control(cardex, 'Close Cardex').click();
    await flint.dispatchEvent('pointerdown');
    await control(flint, 'Undo').click();
    await flow.focus();
    const binding = flint.locator('details').filter({ hasText: 'Block binding' });
    await binding.locator('summary').click();
    await control(binding, 'Select source Block').click();
    await binding.getByText('Source Block selected.', { exact: true }).waitFor();
    await flint.locator('.tree button').filter({ hasText: 'Receiver.ink' }).click();
    await flint.locator('.folio:visible .flow').filter({ hasText: 'Independent receiving composition.' }).waitFor();
    await control(binding, 'Insert live binding').click();
    const bound = flint.locator('.folio:visible .block-binding-body .flow');
    await bound.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('Shift+End');
    await control(page.locator('#launcher'), 'Cardex').click();
    await control(cardex, 'Standoff').click();
    await control(cardex, 'Inspect selected Ink annotation').click();
    await control(cardex, new RegExp('Select annotation ' + authored[0].id + ' ·')).click();
    await cardex.getByText('Graph annotation ' + enrolled[0].guid, { exact: true }).waitFor();
    assert.equal(inspect.prepare('SELECT count(*) AS n FROM CardexStandoffMark').get().n, 1);
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ browser: browser.version(), laboratory, exactOverlappingMark: true,
    inspectionLeavesGraphEmpty: true, attributedExistingClaimEnrichment: true, documentBytesIndependent: true,
    exactLiveNavigation: true, boundedInverse: true, savedRefresh: true,
    ...(laboratory ? {} : { transcludedOccurrenceResolvesSameGraphMark: true, distinctClaimRelations: true,
      canceledDraftAndAmendment: true, withdrawalPreservesClaimAndPeer: true }),
    unrelatedOpenDocuments: unrelated, typingKnowledgeRequests: 0, unrelatedCardexMutations }, null, 2));
} catch (error) {
  if (page) console.error(await page.locator('body').innerText().catch(() => ''));
  throw error;
} finally {
  inspect?.close();
  await browser?.close();
  if (server && server.exitCode === null) { const done = once(server,'exit'); server.kill(); await done; }
  await rm(workspace, { recursive: true, force: true });
}
