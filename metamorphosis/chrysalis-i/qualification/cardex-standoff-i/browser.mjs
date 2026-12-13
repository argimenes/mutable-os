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
import { mkdtemp, mkdir, readFile, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { createResolver } from '../../application/index.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { localFolder } from '../../host/folder.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import { prepareInverseBrowserSource, qualifyMountedInverse } from './inverse-browser.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const workspace = await mkdtemp(path.join(tmpdir(), 'cardex-standoff-browser-'));
const cabinet = path.join(workspace, 'Cabinet');
const laboratory = process.env.CARDEX_STANDOFF_LAB === '1';
const unrelated = process.env.CARDEX_STANDOFF_GROWTH === '1' ? 4 : 0;
const fidelity = process.env.CARDEX_STANDOFF_FIDELITY === '1';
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
    peer = create('A designated referent');
    const writeClaim = expression => graph.commitClaim({
      cabinet: graph.cabinet, id: crypto.randomUUID(), operationId: crypto.randomUUID(),
      expected: null, expression, kind: null, participants: [], qualifiers: [],
    }, () => {}, participation).record;
    claim = writeClaim('Independent interpretation');
    contrary = writeClaim('A competing reading');
    graph.deliverAudit();
  } finally { graph.close(); }
  const storage = await localFolder(cabinet);
  const repository = createResolver({ ...mediaServices(), storage });
  const source = await repository.create('Witness.ink', {
    text: 'The authored passage.\n' + 'Reading material for the representative scroll.\n'.repeat(65),
  });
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
  const pagingSource = process.env.CARDEX_STANDOFF_PAGING === '1'
    ? await prepareInverseBrowserSource(repository, subject.target, peer.target) : undefined;
  if (pagingSource) pagingSource.binding.token = (await storage.read(pagingSource.binding.key)).token;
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
  let writerRequest;
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (!request.url().endsWith('/file') || !request.postData()) return;
    const { op } = request.postDataJSON();
    operations.push(op);
    if (op === 'knowledge-standoff-write') writerRequest = request;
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
  const choiceList = laboratory && fidelity ? cardex.getByRole('group', { name: 'Overlapping Ink annotations' }) : cardex;
  const peerChoice = control(choiceList, 'Select annotation ' + authored[1].id + ' · ' + peer.id);
  const exactChoice = control(choiceList, 'Select annotation ' + authored[0].id + ' · ' + subject.id);
  await peerChoice.waitFor();
  if (laboratory && fidelity) {
    const previousButton = await exactChoice.elementHandle();
    await peerChoice.click();
    await cardex.getByText('Annotation has no Graph enrolment.', { exact: true }).waitFor();
    assert.equal(await exactChoice.evaluate((button, previous) => button === previous, previousButton), true);
    await previousButton.dispose();
  }
  await exactChoice.click();
  assert.equal(inspect.prepare('SELECT count(*) AS n FROM CardexStandoffMark').get().n, 0);
  await control(cardex, 'Make available in Graph').click();
  await cardex.getByText('Annotation enrolled.', { exact: true }).waitFor();
  const enrolled = inspect.prepare('SELECT guid,propertyId FROM CardexStandoffMark').all();
  assert.equal(enrolled.length, 1);
  assert.equal(enrolled[0].propertyId, authored[0].id);
  if (fidelity) {
    await control(cardex, 'Open authored referent ' + subject.id).click();
    await cardex.locator('.record-form small').getByText(subject.id, { exact: true }).waitFor();
    assert.equal(await cardex.locator('.record-form small').getByText(peer.id, { exact: true }).count(), 0);
    await control(cardex, 'Explore enrolled annotations').click();
    await control(cardex, laboratory ? 'Find marks' : 'Find enrolled annotations').click();
    await control(cardex, new RegExp(enrolled[0].guid)).click();
  }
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
  if (!laboratory || fidelity) {
    await attach('A competing reading', 'qualifies');
    const second = inspect.prepare('SELECT * FROM CardexStandoffRelation WHERE targetClaimGuid=?').get(contrary.id);
    const draftRole = cardex.getByLabel(laboratory ? 'Association role' : 'Enrichment role');
    const edit = () => laboratory
      ? control(cardex.getByRole('listitem').filter({ has: control(page, 'A competing reading') }), 'Edit association').click()
      : control(cardex, 'Edit enrichment ' + second.guid).click();
    await edit();
    await draftRole.fill('Abandoned draft');
    await control(cardex, laboratory ? 'Cancel' : 'Cancel enrichment draft').click();
    assert.equal(inspect.prepare('SELECT role FROM CardexStandoffRelation WHERE guid=?').pluck().get(second.guid), 'qualifies');
    await edit();
    await draftRole.fill('disputes');
    await control(cardex, laboratory ? 'Commit association' : 'Commit enrichment').click();
    await cardex.getByText('Enrichment committed.', { exact: true }).waitFor();
    assert.equal(inspect.prepare('SELECT role FROM CardexStandoffRelation WHERE guid=?').pluck().get(second.guid), 'disputes');
    await edit();
    await control(cardex, laboratory ? 'Withdraw association' : 'Withdraw selected enrichment').click();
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
  const countOperation = (op) => operations.filter(item => item === op).length;
  const refreshBefore = countOperation('knowledge-standoff-refresh');
  const readsBefore = countOperation('knowledge-standoff-read');
  await control(cardex, 'Refresh source observation').click();
  await cardex.getByText('Saved observation refreshed.', { exact: true }).waitFor();
  const explicitRefresh = { nativeRefreshes: countOperation('knowledge-standoff-refresh') - refreshBefore,
    dependentStandoffReads: countOperation('knowledge-standoff-read') - readsBefore };
  assert.deepEqual(explicitRefresh, { nativeRefreshes: 1, dependentStandoffReads: 1 });

  /** Count explicit Knowledge transport and all mutations scoped to the detail
   * subtree. Also observe elapsed browser time through two frames. */
  async function measureUnrelatedAction(run) {
    const knowledgeCount = () => operations.filter(op => op.startsWith('knowledge-')).length;
    const before = knowledgeCount();
    const readsBefore = countOperation('read');
    const domWork = await cardex.locator('.record-form').evaluateHandle(node => {
      const start = performance.now();
      let writes = 0;
      const observer = new MutationObserver(records => { writes += records.length; });
      observer.observe(node, { subtree: true, childList: true, attributes: true, characterData: true });
      return async () => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        writes += observer.takeRecords().length;
        observer.disconnect();
        return { detailMutations: writes, elapsedMs: performance.now() - start };
      };
    });
    await run();
    const observation = await domWork.evaluate(read => read());
    await domWork.dispose();
    const knowledgeRequests = knowledgeCount() - before;
    assert.equal(knowledgeRequests, 0);
    assert.equal(observation.detailMutations, 0);
    const nativeFileReads = countOperation('read') - readsBefore;
    assert.equal(nativeFileReads, 0);
    return { knowledgeRequests, nativeFileReads, ...observation };
  }
  const typing = await measureUnrelatedAction(async () => {
    await flow.focus();
    await page.keyboard.press('End');
    await page.keyboard.insertText(' Unrelated.');
    await flow.filter({ hasText: /Unrelated/ }).waitFor();
  });
  await flint.dispatchEvent('pointerdown');
  const scrollPort = await flow.evaluateHandle(node => {
    for (let parent = node.parentElement; parent; parent = parent.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(parent).overflowY) && parent.scrollHeight > parent.clientHeight)
        return parent;
    }
  });
  assert.ok(await scrollPort.evaluate(node => !!node), 'the mounted Flint flow must have a scrollable ancestor');
  await scrollPort.evaluate(node => { node.scrollTop = 0; });
  const scrolling = await measureUnrelatedAction(() => scrollPort.evaluate(node => node.scrollBy(0, 600)));
  Object.assign(scrolling, await scrollPort.evaluate(node => ({
    container: node.className, scrollTopChange: node.scrollTop, scrollHeight: node.scrollHeight,
  })));
  assert.ok(scrolling.scrollTopChange > 0, 'the mounted Flint flow must actually scroll');
  await scrollPort.evaluate(node => { node.scrollTop = 0; });
  await scrollPort.dispose();

  if (fidelity) {
    await cardex.dispatchEvent('pointerdown');
    const parked = storedSource + '.parked';
    await rename(storedSource, parked);
    await control(cardex, 'Refresh source observation').click();
    await cardex.getByText(/unavailable · Source unavailable/).first().waitFor();
    assert.deepEqual(inspect.prepare('SELECT * FROM CardexStandoffRelation').all(), [relation]);
    await rename(parked, storedSource);
    await control(cardex, 'Refresh source observation').click();
    await cardex.getByText('Saved observation refreshed.', { exact: true }).waitFor();
    const received = Promise.withResolvers(), release = Promise.withResolvers(), completed = Promise.withResolvers();
    const holdDetail = async route => {
      const request = route.request().postDataJSON();
      if (request.op !== 'knowledge-standoff-read' || request.query.kind !== 'record') return route.fallback();
      try {
        const response = await route.fetch();
        assert.equal((await response.json()).id, enrolled[0].guid);
        received.resolve();
        await release.promise;
        await route.fulfill({ response }).catch(() => {});
        completed.resolve();
      } catch (error) { received.reject(error); completed.reject(error); }
    };
    await page.route('**/file', holdDetail);
    await control(cardex, 'Refresh source observation').click();
    await received.promise;
    await control(cardex, 'Claims').click();
    release.resolve();
    await completed.promise;
    await page.unroute('**/file', holdDetail);
    assert.equal(await control(cardex, 'Refresh source observation').count(), 0);
    assert.equal(await cardex.getByText('Saved observation refreshed.', { exact: true }).count(), 0);
    assert.deepEqual(await readFile(storedSource), bytes);
  }
  const paging = pagingSource && await qualifyMountedInverse({ page, cardex, source: pagingSource,
    writerRequest, subject: subject.target, originalMark: enrolled[0].guid });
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
    assert.equal(inspect.prepare('SELECT count(*) AS n FROM CardexStandoffMark WHERE documentGuid=?')
      .get(JSON.parse(bytes).owner).n, 1);
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ browser: browser.version(), laboratory, exactOverlappingMark: true,
    inspectionLeavesGraphEmpty: true, attributedExistingClaimEnrichment: true, documentBytesIndependent: true,
    exactLiveNavigation: true, boundedInverse: true, savedRefresh: true,
    ...(!laboratory && { transcludedOccurrenceResolvesSameGraphMark: true }),
    ...((!laboratory || fidelity) && { distinctClaimRelations: true,
      canceledDraftAndAmendment: true, withdrawalPreservesClaimAndPeer: true }),
    ...(fidelity && { exactAuthoredReferent: subject.id, sameLabelPeer: peer.id, sourceUnavailableThenRestored: true,
      retiredDependentRead: true }),
    unrelatedOpenDocuments: unrelated, typing, scrolling, explicitRefresh, paging }, null, 2));
} catch (error) {
  if (page) console.error(await page.locator('body').innerText().catch(() => ''));
  throw error;
} finally {
  inspect?.close();
  await browser?.close();
  if (server && server.exitCode === null) { const done = once(server,'exit'); server.kill(); await done; }
  await rm(workspace, { recursive: true, force: true });
}
