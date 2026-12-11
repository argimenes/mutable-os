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
import { extractHistoricalKnowledge, specimens } from '../persistence-iia/historical-extract.mjs';

const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(path.join(pkg, '../../atlas-viewer/package.json'))('playwright-core');
const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'emergence-iia-'));
const cabinet = path.join(directory, 'cabinet'), settings = path.join(directory, 'settings');
const filename = 'Michelangelo.ink';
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
  const fixture = JSON.parse(native);
  const unrelatedBlock = fixture.blocks.find(block => block.type === 'core/text@1').id;
  for (let index = 0; index < additional; index++) {
    const id = randomUUID();
    fixture.standoff.push({ id, type: 'mutable/entity-reference@1', order: fixture.standoff.length,
      owner: { kind: 'block', block: unrelatedBlock }, value: 'Unqualified witness ' + index, meta: {},
      segments: [{ id: 'segment/' + id, block: unrelatedBlock, order: 0, anchor: { kind: 'range', start: 0, end: 1 } }],
    });
  }
  const original = additional ? Buffer.from(JSON.stringify(fixture)) : native;
  const peer = await fs.readFile(new URL('../../../verification/emergence-ib/specimens/landucci-primary/native.ink', import.meta.url));
  const historical = extractHistoricalKnowledge(process.argv[2], cabinet);
  await fs.writeFile(path.join(cabinet, filename), original);
  await fs.writeFile(path.join(cabinet, 'Landucci.ink'), peer);
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1540, height: 960 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.stack));
  await page.addInitScript(() => {
    const send = window.fetch.bind(window);
    window.calls = [];
    window.cleanupFailures = [];
    addEventListener('error', event => {
      if (event.error instanceof AggregateError)
        cleanupFailures.push(...event.error.errors.map(reason => reason.stack ?? String(reason)));
    });
    window.fetch = async (url, options) => {
      const body = options?.body && JSON.parse(options.body);
      if (body) calls.push(body.op);
      if (body?.op === 'knowledge-references' && window.holdNext) {
        window.holdNext = false;
        await new Promise(resolve => { window.resumeReference = resolve; });
      }
      return send(url, options);
    };
  });
  await page.goto(await launchHost());
  const flint = panel(page, 'Flint'), ler = panel(page, 'LER'), scry = panel(page, 'Scry');
  const documentButton = name => flint.locator('.tree button').filter({ hasText: name });
  await documentButton(filename).click();
  const flow = flint.locator('.folio:visible .flow[contenteditable]').filter({ hasText: 'You ask me in your letter' }).first();
  const query = scry.getByLabel('Scry command');
  const group = ler.locator('.mention-group').filter({ has: page.getByRole('button', { name: /^Florence · [0-9]+$/ }) });
  const count = n => group.getByRole('button', { name: 'Florence · ' + n, exact: true }).waitFor();
  const link = () => group.getByRole('button', { name: 'Link selection to Florence' }).click();
  const brush = () => group.getByRole('button', { name: 'Semantic Brush for Florence' }).click();
  const painting = ler.getByText(/Painting references to Florence/);

  // Establish the first qualified group through the existing Scry command.
  await selectText(flow, phrases[0]);
  await page.keyboard.press('Control+k');
  await query.fill('@Florence');
  await scry.getByRole('button', { name: 'Florence', exact: true }).click();
  await scry.getByRole('button', { name: 'Link passages', exact: true }).click();
  await query.waitFor({ state: 'detached' });

  await selectText(flow, phrases[1], true);
  await launcher(page, 'LER').click();
  await count(1);
  await group.getByRole('button', { name: 'Florence · 1', exact: true }).click();
  assert.equal(await page.evaluate(() => document.activeElement.closest('.pane').querySelector('.titlebar strong').textContent), 'LER');
  await link();
  await count(2);
  assert.equal(await page.evaluate(() => getSelection().direction), 'backward');
  await group.getByRole('button', { name: 'Florence · 2', exact: true }).click();
  if (await group.locator('.mention').count() === 0)
    await group.getByRole('button', { name: 'Florence · 2', exact: true }).click();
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
      retainedRows: prior.filter(node => node.isConnected).length, totalRows: prior.length,
    };
  });
  assert.equal(typing.fileRequests, 0);
  assert.equal(typing.rowChanges, 0);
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

  await group.getByRole('button', { name: 'Inspect Florence in CARDex' }).click();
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
  assert.ok(expandedCount > 5);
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
  await page.close();
  await stopHost();

  const reopened = await browser.newPage();
  await reopened.goto(await launchHost());
  await panel(reopened, 'Flint').locator('.tree button').filter({ hasText: filename }).click();
  await launcher(reopened, 'LER').click();
  await panel(reopened, 'LER').getByRole('button', { name: 'Florence · ' + expandedCount, exact: true }).waitFor();
  console.log(JSON.stringify({ chrome: browser.version(), ...evidence, coldReopen: true }, null, 2));
} finally {
  await browser?.close();
  await stopHost();
  await fs.rm(directory, { recursive: true, force: true });
}
