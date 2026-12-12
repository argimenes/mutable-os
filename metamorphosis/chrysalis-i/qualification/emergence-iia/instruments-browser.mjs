/** Exercise shipping Flint, LER, Scry and CARDex on disposable historical data.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) — the pane which owns each selection and input frame.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import Database from 'better-sqlite3';
import { cabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { extractHistoricalKnowledge, specimens } from '../persistence-iia/historical-extract.mjs';

const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(path.join(pkg, '../../atlas-viewer/package.json'))('playwright-core');
const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'emergence-iia-'));
const cabinet = path.join(directory, 'cabinet'), settings = path.join(directory, 'settings');
const filename = 'Michelangelo.ink';
// The isolated Semantex laboratory reuses exactly these gestures and counters.
const lerTitle = process.env.INSTRUMENT_LER_NAME ?? 'LER';
const evidence = {};
let server, browser;

async function launchHost() {
  server = spawn(process.execPath, ['--experimental-strip-types', path.join(pkg, 'mutable/server.mjs'), '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: settings }, stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: server.stdout });
  const [line] = await once(lines, 'line'); lines.close();
  return line.match(/http:\/\/\S+/)[0];
}
async function stopHost() {
  if (!server || server.exitCode !== null || server.signalCode !== null) return;
  const done = once(server, 'exit'); server.kill(); await done;
}

/** Place a real browser selection across native inline runs in one Block.
 * Use keyboard gestures afterward to qualify selection refinement and editing. */
async function selectText(flow, phrase, backward = false) {
  await flow.evaluate((element, { text, backward }) => {
    element.focus();
    const start = element.textContent.indexOf(text);
    if (start < 0) throw Error('Passage not found: ' + text);
    const nodes = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node);
    function address(offset) {
      for (const node of nodes) {
        if (offset <= node.length) return [node, offset];
        offset -= node.length;
      }
      throw Error('Selection outside the Block');
    }
    const first = address(start), last = address(start + text.length);
    getSelection().setBaseAndExtent(...(backward ? last : first), ...(backward ? first : last));
  }, { text: phrase, backward });
}
const phrases = ['You', 'ask', 'me', 'your', 'letter'];
const panel = (page, title) => page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: new RegExp('^' + title + '$') }) });
const launcher = (page, application) => page.locator('#launcher').getByRole('button', { name: application, exact: true });

try {
  const native = await fs.readFile(new URL('../../../verification/emergence-ib/specimens/michelangelo-primary/native.ink', import.meta.url));
  const additional = Number(process.env.INSTRUMENT_UNRELATED_MENTIONS ?? 0);
  const qualifiedGroups = process.env.INSTRUMENT_QUALIFIED_GROUPS === '1';
  const fixture = JSON.parse(native);
  // The corrected projection counts pre-existing scalar Florence Properties
  // in the same row as the newly linked extents.
  const originalFlorence = fixture.standoff.filter(row => row.value === specimens.florence)
    .reduce((total,row) => total + row.segments.length,0);
  const historical = extractHistoricalKnowledge(process.argv[2], cabinet);
  const db = new Database(path.join(cabinet, '.mutable', 'mutable.db'), { fileMustExist: true });
  const cabinetId = db.prepare("SELECT value FROM SchemaInfo WHERE key='vaultGuid'").pluck().get();
  const insert = db.prepare('INSERT INTO Entity(guid,name,nameKey) VALUES(?,?,?)');
  const unrelatedBlock = fixture.blocks.find(block => block.type === 'core/text@1').id;
  try {
    db.transaction(() => {
      for (let index = 0; index < additional; index++) {
        const id = randomUUID(), name = 'Unrelated witness ' + index;
        const target = qualifiedGroups ? cabinetKnowledgeTarget(cabinetId, 'entities', randomUUID()) : name;
        if (qualifiedGroups) insert.run(target.id, name, name.toLowerCase());
        fixture.standoff.push({ id, type: 'mutable/entity-reference@1', order: fixture.standoff.length,
          owner: { kind: 'block', block: unrelatedBlock }, value: target, meta: {},
          segments: [{ id: 'segment/' + id, block: unrelatedBlock, order: 0, anchor: { kind: 'range', start: 0, end: 1 } }],
        });
      }
    })();
  } finally { db.close(); }
  const original = additional ? Buffer.from(JSON.stringify(fixture)) : native;
  const peer = await fs.readFile(new URL('../../../verification/emergence-ib/specimens/landucci-primary/native.ink', import.meta.url));
  await fs.writeFile(path.join(cabinet, filename), original);
  await fs.writeFile(path.join(cabinet, 'Landucci.ink'), peer);
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1540, height: 960 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => { errors.push(error.stack); console.error(error.stack); });
  await page.addInitScript(measure => {
    if (measure) {
      const locationWithMetrics = new URL(location.href);
      locationWithMetrics.searchParams.set('measure', '1');
      history.replaceState(null, '', locationWithMetrics);
    }
    const send = window.fetch.bind(window);
    window.calls = [];
    window.referenceBatches = [];
    window.referenceIdentities = [];
    window.cleanupFailures = [];
    addEventListener('error', event => {
      if (event.error instanceof AggregateError)
        cleanupFailures.push(...event.error.errors.map(reason => reason.stack ?? String(reason)));
    });
    window.fetch = async (url, options) => {
      const body = options?.body && JSON.parse(options.body);
      if (body) calls.push(body.op);
      if (body?.op === 'knowledge-references') {
        referenceBatches.push(body.ids.length);
        referenceIdentities.push(...body.ids);
      }
      if (body?.op === 'knowledge-references' && window.holdNext) {
        window.holdNext = false;
        await new Promise(resolve => { window.resumeReference = resolve; });
      }
      return send(url, options);
    };
  }, lerTitle !== 'LER');
  await page.goto(await launchHost());
  const flint = panel(page, 'Flint'), ler = panel(page, lerTitle), scry = panel(page, 'Scry');
  const documentButton = name => flint.locator('.tree button').filter({ hasText: name });
  await documentButton(filename).click();
  const flow = flint.locator('.folio:visible .flow[contenteditable]').filter({ hasText: 'You ask me in your letter' }).first();
  const query = scry.getByLabel('Scry command');
  const group = ler.locator('.mention-group').filter({ has: page.getByRole('button', { name: /^Florence · [0-9]+$/ }) });
  const florenceButton = n => group.getByRole('button', { name: 'Florence · ' + (originalFlorence + n), exact: true });
  const count = n => florenceButton(n).waitFor();
  // The optional laboratory may overlap Flint. Use the existing
  // keyboard-activation convention for those exact named controls.
  const activateLER = button => lerTitle === 'LER' ? button.click() : button.press('Enter');
  const link = () => activateLER(group.getByRole('button', { name: 'Link selection to Florence' }));
  const brush = () => activateLER(group.getByRole('button', { name: 'Semantic Brush for Florence' }));
  const painting = ler.getByText(/Painting references to Florence/);

  // Establish the first qualified group through the existing Scry command.
  await selectText(flow, phrases[0]);
  await page.keyboard.press('Control+k');
  await query.fill('@Florence');
  await scry.getByRole('button', { name: 'Florence', exact: true }).click();
  await scry.getByRole('button', { name: 'Link passages', exact: true }).click();
  await query.waitFor({ state: 'detached' });

  await selectText(flow, phrases[1], true);
  await launcher(page, lerTitle).click();
  try {
    await count(1);
    if (qualifiedGroups) await ler.getByRole('button', {name: 'Unrelated witness 0 · 1', exact: true}).waitFor();
  } catch (error) {
    console.error(JSON.stringify({ stage: 'initial qualified rows', additional, launcher: lerTitle,
      rows: await ler.locator('.mention-group').count(),
      status: await ler.getByRole('status').allTextContents(),
      transport: await page.evaluate(() => ({ operations: calls.slice(-24), referenceBatches })),
      pageErrors: errors }));
    throw error;
  }
  const initialReferenceBatches = await page.evaluate(() => referenceBatches.slice());
  await page.evaluate(() => {
    const list = document.querySelector('.group-list');
    window.beforeMembership = [...list.children].filter(node => !node.textContent.includes('Florence · '));
    window.startMembership = referenceBatches.length;
    window.workBeforeMembership = window.semantexQualification && { ...window.semantexQualification };
    window.startIdentities = referenceIdentities.length;
    window.membershipMutations = [];
    window.measureMembership = new MutationObserver(records => {
      for (const record of records) {
        const group = record.target.closest?.('.mention-group');
        const addedRows = [...record.addedNodes].filter(node => node.matches?.('.mention-group'));
        const removedRows = [...record.removedNodes].filter(node => node.matches?.('.mention-group'));
        const unrelated = [...addedRows, ...removedRows].filter(node =>
          !node.querySelector('.group-title')?.textContent.includes('Florence · ')).length;
        membershipMutations.push({ title: group?.querySelector('.group-title').textContent,
          added: addedRows.length, removed: removedRows.length, unrelated });
      }
    });
    measureMembership.observe(list, { childList: true, subtree: true });
  });
  await activateLER(florenceButton(1));
  assert.equal(await page.evaluate(() => document.activeElement.closest('.pane').querySelector('.titlebar strong').textContent), lerTitle);
  await link();
  await count(2);
  assert.equal(await page.evaluate(() => getSelection().direction), 'backward');
  await activateLER(florenceButton(2));
  if (await group.locator('.mention').count() === 0 && await florenceButton(2).getAttribute('aria-expanded') === 'false')
    await activateLER(florenceButton(2));
  assert.ok((await group.locator('.mention').allTextContents()).includes(phrases[1]));
  assert.deepEqual(await fs.readFile(path.join(cabinet, filename)), original);
  await flow.focus();
  await page.keyboard.press('Control+z'); await count(1);
  await page.keyboard.press('Control+Shift+z'); await count(2);
  evidence.linkAfterFocusTransfer = true;

  await brush();
  await painting.waitFor();
  await ler.getByLabel('Filter entities').focus();
  await page.keyboard.press('Enter');
  await painting.waitFor();
  await count(2);
  await selectText(flow, phrases[2]);
  await page.keyboard.press('Shift+ArrowRight');
  const refined = await page.evaluate(() => getSelection().toString());
  assert.notEqual(refined, phrases[2]);
  await count(2);
  await page.keyboard.press('Enter');
  await count(3);
  await page.keyboard.press('ArrowRight');
  const unchanged = await flow.textContent();
  await page.keyboard.press('Enter');
  await count(3);
  assert.equal(await flow.textContent(), unchanged);

  await selectText(flow, phrases[3]);
  const composing = await flow.evaluate(element => {
    element.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    const native = element.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Enter', bubbles: true, cancelable: true, isComposing: true,
    }));
    element.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '' }));
    return native;
  });
  assert.equal(composing, true);
  await count(3);
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await count(4);
  await selectText(flow, phrases[4]);
  await page.keyboard.press('Enter');
  await count(5);
  await painting.waitFor();
  for (const n of [4, 3, 2]) { await page.keyboard.press('Control+z'); await count(n); }
  for (const n of [3, 4, 5]) { await page.keyboard.press('Control+Shift+z'); await count(n); }
  const membership = await page.evaluate(() => {
    measureMembership.disconnect();
    const work = window.semantexQualification;
    const prior = window.workBeforeMembership;
    return {
      controllerWork: work && prior ? {
        rowVisits: work.rowVisits - prior.rowVisits,
        orderComparisons: work.orderComparisons - prior.orderComparisons,
        affectedPlacements: work.affectedPlacements - prior.affectedPlacements,
        copiedRowReferences: work.copiedRowReferences - prior.copiedRowReferences,
        membershipScopeChange: work.membership - prior.membership,
        knowledgeScopeChange: work.knowledge - prior.knowledge,
      } : undefined,
      buckets: beforeMembership.length,
      recreated: beforeMembership.filter(node => !node.isConnected).length,
      batches: referenceBatches.slice(startMembership),
      identities: [...new Set(referenceIdentities.slice(startIdentities))],
      rowInsertions: membershipMutations.reduce((n, change) => n + change.added, 0),
      rowRemovals: membershipMutations.reduce((n, change) => n + change.removed, 0),
      unrelatedRowMoves: membershipMutations.reduce((n, change) => n + change.unrelated, 0),
      unrelatedContentChanges: membershipMutations.filter(change => change.title && !change.title.startsWith('Florence ·')).length,
    };
  });
  if (qualifiedGroups) {
    assert.equal(membership.recreated, 0, JSON.stringify(membership));
    assert.ok(membership.batches.every(size => size === 1), JSON.stringify(membership));
    assert.deepEqual(membership.identities, [specimens.florence]);
    assert.equal(membership.unrelatedContentChanges, 0);
  }
  evidence.membership = { qualified: qualifiedGroups, additional, initialReferenceBatches, ...membership };
  evidence.brush = { refined, independentUndoAndRedo: 3, imeDelegated: true, repeatedKeySuppressed: true };

  // The armed brush observes no ordinary text changes. Scale unrelated groups in
  // a different Block and count file/Knowledge requests and mutations in LER.
  await selectText(flow, phrases[0]);
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => document.querySelector('[aria-label="Link selection to Florence"]')?.disabled);
  const beforeTyping = await flow.textContent();
  await page.evaluate(() => {
    const list = document.querySelector('.group-list');
    window.nodesBeforeTyping = [...list.children];
    window.startedTyping = calls.length;
    window.workBeforeTyping = window.semantexQualification && { ...window.semantexQualification };
    window.rowChanges = 0;
    window.observeTyping = new MutationObserver(changes => { window.rowChanges += changes.length; });
    observeTyping.observe(list, { childList: true, subtree: true, attributes: true, characterData: true });
  });
  for (let index = 0; index < 12; index++) await page.keyboard.insertText('x');
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const typing = await page.evaluate(() => {
    observeTyping.disconnect();
    const prior = nodesBeforeTyping;
    return {
      fileRequests: calls.length - startedTyping, rowChanges,
      controllerRowVisits: window.semantexQualification && window.semantexQualification.rowVisits - window.workBeforeTyping.rowVisits,
      controllerComparisons: window.semantexQualification && window.semantexQualification.orderComparisons - window.workBeforeTyping.orderComparisons,
      retainedRows: prior.filter(node => node.isConnected).length, totalRows: prior.length,
    };
  });
  assert.equal(typing.fileRequests, 0);
  assert.equal(typing.rowChanges, 0);
  assert.equal(typing.controllerRowVisits ?? 0, 0);
  assert.equal(typing.controllerComparisons ?? 0, 0);
  assert.equal(typing.retainedRows, typing.totalRows);
  assert.notEqual(await flow.textContent(), beforeTyping);
  await page.keyboard.press('Control+z');
  assert.equal(await flow.textContent(), beforeTyping);
  evidence.typingWithBrush = { additional, edits: 12, ...typing };

  // Keep the frame active but replace its current selection while the request is held.
  await selectText(flow, phrases[0]);
  await page.evaluate(() => { window.holdNext = true; delete window.resumeReference; });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !!window.resumeReference);
  await page.keyboard.press('Shift+ArrowRight');
  await page.evaluate(() => window.resumeReference());
  await page.locator('#notice').getByText('The confirmed selection changed. Select text and try again.').waitFor();
  await count(5);
  evidence.changedSelectionRefused = true;

  await selectText(flow, phrases[0]);
  await page.evaluate(() => { window.holdNext = true; delete window.resumeReference; });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !!window.resumeReference);
  await page.keyboard.press('Escape');
  await painting.waitFor({ state: 'detached' });
  await page.evaluate(() => window.resumeReference());
  await count(5);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.waitForFunction(text =>
    [...document.querySelectorAll('.folio .flow')].some(node => node.textContent.includes(text) && node.textContent.includes('\n')),
  'ask me in your letter');
  await page.keyboard.press('Control+z');
  await count(5);
  evidence.cancelDuringValidationAndOrdinaryEnter = true;

  await activateLER(group.getByRole('button', { name: 'Inspect Florence in CARDex' }));
  const cardex = panel(page, 'Cardex');
  await cardex.locator('.record-form small').filter({ hasText: specimens.florence }).waitFor();
  await cardex.getByRole('button', { name: 'Document', exact: true }).click();
  // CARDex and LER can overlap. Address the same LER action by keyboard
  // while the receiving Application is already installed and visible.
  await group.getByRole('button', { name: 'Inspect Florence in CARDex' }).focus();
  await page.keyboard.press('Enter');
  await cardex.locator('.record-form small').filter({ hasText: specimens.florence }).waitFor();
  assert.equal(await cardex.count(), 1);
  await cardex.getByRole('button', { name: 'Close Cardex' }).click();
  evidence.qualifiedCardex = specimens.florence;

  await selectText(flow, phrases[1]);
  await page.keyboard.press('Control+k');
  await query.fill('*letter');
  await scry.getByRole('button', { name: /¶ .*letter/ }).first().waitFor();
  await scry.getByText('1 passage(s)', { exact: true }).waitFor();
  await query.fill('/expand');
  await scry.getByRole('button', { name: 'Expand to all matching passages' }).click();
  await query.fill('@Florence');
  await scry.getByRole('button', { name: 'Florence', exact: true }).click();
  await scry.getByRole('button', { name: 'Link passages', exact: true }).click();
  await query.waitFor({ state: 'detached' });
  const expandedCount = Number((await group.locator('.group-title').textContent()).split(' · ')[1]);
  assert.ok(expandedCount > originalFlorence + 5);
  evidence.scrySelectedCurrentTerm = true;
  // The expanded ranges are checked directly in the acknowledged native image.
  await flow.focus();
  await page.keyboard.press('Control+s');
  await page.waitForFunction(() => !document.querySelector('.tabbar .current')?.textContent.includes('•'));
  const saved = JSON.parse(await fs.readFile(path.join(cabinet, filename), 'utf8'));
  const qualified = saved.standoff.filter(row => row.value?.id === specimens.florence && row.value.cabinet === historical.cabinet);
  assert.equal(qualified.length, 6);
  for (const mark of qualified.at(-1).segments) {
    const text = saved.blocks.find(block => block.id === mark.block).data.text;
    assert.equal(Array.from(text).slice(mark.anchor.start, mark.anchor.end).join(''), 'letter');
  }
  evidence.savedQualifiedReferences = qualified.length;

  await brush();
  await painting.waitFor();
  await selectText(flow, phrases[1]);
  await page.evaluate(() => { window.holdNext = true; delete window.resumeReference; });
  await link();
  await page.waitForFunction(() => !!window.resumeReference);
  await flint.getByRole('button', { name: 'Close tab', exact: true }).click();
  await ler.waitFor({ state: 'detached' });
  await documentButton('Landucci.ink').click();
  await page.evaluate(() => window.resumeReference());
  const other = flint.locator('.folio:visible .flow[contenteditable]').first();
  await other.focus();
  await page.keyboard.press('End');
  const peerText = await other.textContent();
  await page.keyboard.press('Enter');
  assert.notEqual(await other.textContent(), peerText);
  await page.keyboard.press('Control+z');
  assert.deepEqual(await fs.readFile(path.join(cabinet, 'Landucci.ink')), peer);
  assert.equal(await flint.locator('.tabbar .current').filter({ hasText: '•' }).count(), 0);
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(cabinet, filename), 'utf8')), saved);
  evidence.retiredOccurrence = true;
  assert.deepEqual(await page.evaluate(() => cleanupFailures), []);
  assert.deepEqual(errors, []);
  await page.getByRole('button', { name: 'Save Workspace', exact: true }).click();
  await page.locator('#notice').getByText('Workspace saved', { exact: true }).waitFor();
  await page.close();
  await stopHost();

  const reopened = await browser.newPage({ viewport: { width: 1540, height: 960 } });
  const reopenErrors = [];
  reopened.on('pageerror', error => reopenErrors.push(error.message));
  await reopened.goto(await launchHost());
  // The previous workspace can restore an instrument for its saved source.
  // Explicitly reopen it after selecting the Document this witness measures.
  const restoredLER = panel(reopened, lerTitle);
  if (await restoredLER.count()) {
    await restoredLER.getByRole('button', { name: 'Close ' + lerTitle }).click();
    await restoredLER.waitFor({state:'detached'});
  }
  await panel(reopened, 'Flint').locator('.tree button').filter({ hasText: filename }).click();
  await panel(reopened, 'Flint').locator('.tabbar .current').filter({ hasText: filename }).waitFor();
  await reopened.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  // Deliver one click to the current launcher node after workspace restoration.
  // The shell replaces the navigation nodes when a publication is selected.
  if (!await restoredLER.count()) await launcher(reopened, lerTitle).evaluate(button => button.click());
  try {
    // Address the exact heading during cold reopen. The earlier workload
    // already verifies its public button role.
    await restoredLER.locator('button.group-title')
      .filter({ hasText: new RegExp('^Florence · ' + expandedCount + '$') }).waitFor({ timeout: 10000 });
  } catch (error) {
    const rows = await panel(reopened, lerTitle).locator('.group-title').allTextContents();
    const panes = await reopened.locator('.titlebar strong').allTextContents();
    const instrument = await restoredLER.locator('.instrument').allTextContents();
    console.error(JSON.stringify({ notice: await reopened.locator('#notice').textContent(),
      panes, instrument: instrument.map(text => text.slice(0,200)), reopenErrors,
      rows: rows.length, sample: rows.slice(0, 10), expected: expandedCount, evidence }));
    throw error;
  }
  console.log(JSON.stringify({ chrome: browser.version(), ...evidence, coldReopen: true }, null, 2));
} finally {
  await browser?.close();
  await stopHost();
  await fs.rm(directory, { recursive: true, force: true });
}
