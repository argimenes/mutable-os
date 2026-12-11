/** Exercise the ordinary Desktop under Chrome. Record screen pixels, animation
 * progression and native range reads on real scholarly media. A disposable
 * demonstration Document exercises Cabinet Knowledge across application boundaries.
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — one reading pane with its own mounted geometry.
 * [Segment](../../../ontology/glossary.md#term-segment) — one identified extent of a Property.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import names from '../../mutable/knowledge-fixture.json' with { type: 'json' };
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
const pkg = fileURLToPath(new URL('../../', import.meta.url)),
  evidence = process.env.MUTABLE_EVIDENCE ?? fileURLToPath(
    new URL('../../../verification/emergence-ib/evidence/', import.meta.url),
  );
const { chromium } = createRequire(path.join(pkg, '../../atlas-viewer/package.json'))(
  'playwright-core',
);
const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'reading-'));
await fs.mkdir(path.join(temp, '.mutable'));
// Establish only the historical names for this disposable browser specimen.
const knowledge = openCabinetKnowledge(temp);
try {
  for (const { id, name, type } of names.entities)
    knowledge.write({ id, operationId: randomUUID(), expected: null, fields: { name, ...(type ? { type } : {}) } });
  knowledge.deliverAudit();
} finally { knowledge.close(); }
await fs.copyFile(
  new URL('../../../verification/emergence-ib/specimens/michelangelo-primary/native.ink', import.meta.url),
  path.join(temp, 'Michelangelo · 1524.ink'),
);
const host = spawn(
  process.execPath,
  ['--experimental-strip-types', path.join(pkg, 'mutable/server.mjs'), '--cabinet', temp],
  { env: { ...process.env, MUTABLE_PORT: 0 }, stdio: ['ignore', 'pipe', 'inherit'] },
);
const lines = createInterface({ input: host.stdout }),
  [line] = await once(lines, 'line');
lines.close();
const browser = await chromium.launch({ channel: 'chrome' }),
  context = await browser.newContext({
    viewport: { width: 1500, height: 920 },
    recordVideo: { dir: temp, size: { width: 1500, height: 920 } },
  }),
  page = await context.newPage();
const facts = { chrome: browser.version(), errors: [] },
  video = page.video();
page.on('pageerror', (e) => facts.errors.push(e.message));
page.setDefaultTimeout(8000);
const panel = (n) =>
  page
    .locator('.pane')
    .filter({ has: page.locator('.titlebar strong', { hasText: new RegExp('^' + n + '$') }) });
const button = (scope, name) => scope.getByRole('button', { name, exact: true });
const click = (scope, name) => button(scope, name).click();
const shot = async (name) => page.screenshot({ path: path.join(evidence, name + '.png') });
const flint = panel('Flint'),
  ler = panel('LER'),
  scry = panel('Scry'),
  cardex = panel('Cardex');
try {
  await page.goto(line.match(/http:\/\/\S+/)[0], { waitUntil: 'domcontentloaded' });
  const opened = Date.now();
  await flint.locator('.tree button').filter({ hasText: 'Michelangelo' }).click();
  await page.waitForSelector('path.ink-active', { state: 'attached' });
  facts.mountThroughFirstInkMs = Date.now() - opened;
  await page.waitForTimeout(350);
  await shot('flint-reading');
  await click(flint, 'LER');
  await ler.locator('.group-title').first().waitFor();
  await shot('ler-reading');
  // Install measurement counters after first layout and all native projections have settled.
  await page.evaluate(() => {
    window.rangeReads = 0;
    for (const k of ['getClientRects', 'getBoundingClientRect']) {
      const original = Range.prototype[k];
      Range.prototype[k] = function (...args) {
        window.rangeReads++;
        return original.apply(this, args);
      };
    }
  });
  const group = ler.locator('.mention-group').first();
  await page.mouse.move(12, 8);
  await page.waitForTimeout(320);
  const series = page.evaluate(async () => {
    const samples = [],
      start = performance.now(),
      initial = window.rangeReads;
    const identity = new Set(document.querySelectorAll('.ink-active'));
    for (let i = 0; i < 55; i++) {
      await new Promise(requestAnimationFrame);
      const n = document.querySelector('.ink-emphasised .ink-active');
      samples.push({
        ms: Math.round(performance.now() - start),
        clip: n ? getComputedStyle(n).clipPath : null,
        opacity: n ? getComputedStyle(n).opacity : null,
      });
    }
    return {
      samples,
      nativeRangeReads: window.rangeReads - initial,
      retained: [...document.querySelectorAll('.ink-active')].every((p) => identity.has(p)),
      paths: identity.size,
    };
  });
  await group.hover();
  facts.activation = await series;
  assert.ok(new Set(facts.activation.samples.map((v) => v.clip).filter(Boolean)).size > 2);
  assert.equal(facts.activation.nativeRangeReads, 0);
  assert.ok(facts.activation.retained);
  await shot('ler-resonance');
  const fade = page.evaluate(async () => {
    const p = document.querySelector('.ink-emphasised .ink-active'),
      values = [];
    for (let i = 0; i < 30; i++) {
      await new Promise(requestAnimationFrame);
      values.push(Number(getComputedStyle(p).opacity));
    }
    return values;
  });
  await page.mouse.move(8, 8);
  facts.fade = await fade;
  assert.ok(facts.fade.some((v) => v > 0 && v < 1));
  assert.equal(facts.fade.at(-1), 0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await group.hover();
  facts.reduced = await page
    .locator('.ink-emphasised .ink-active')
    .first()
    .evaluate((p) => ({
      animation: getComputedStyle(p).animationName,
      opacity: getComputedStyle(p).opacity,
    }));
  assert.equal(facts.reduced.animation, 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await click(ler, 'Close LER');
  await click(flint, 'Minimap');
  await page.waitForSelector('.map-row svg path', { state: 'attached' });
  await shot('minimap');
  await click(panel('Minimap'), 'Close Minimap');
  // The live editor sees the real DOM event. Count all host requests and unrelated
  // semantic or file-row mutations through the following rendered frames.
  await click(flint, 'LER');
  await ler.locator('.group-title').first().waitFor();
  const notices = [];
  const onRequest = (r) => {
    if (r.url().endsWith('/file')) notices.push(r.postDataJSON()?.op ?? r.method());
  };
  page.on('request', onRequest);
  await page.evaluate(() => {
    const rows = document.querySelector('.group-list'),
      tree = document.querySelector('.tree'),
      flow = document.querySelector('.folio .flow');
    let observerRecords = 0;
    const obs = new MutationObserver((r) => (observerRecords += r.length));
    for (const n of [rows, tree])
      obs.observe(n, { subtree: true, childList: true, characterData: true, attributes: true });
    flow.focus();
    const range = document.createRange();
    range.selectNodeContents(flow);
    range.collapse(true);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    const times = [];
    flow.addEventListener(
      'beforeinput',
      () => {
        const start = performance.now();
        queueMicrotask(() => times.push(performance.now() - start));
      },
      { capture: true },
    );
    window.finishTyping = () => {
      obs.disconnect();
      return {
        eventMilliseconds: times,
        unrelatedRowMutations: observerRecords,
        edited: flow.textContent.startsWith('xxxxxxxxxxxx'),
      };
    };
  });
  const inputRoundTrips = [];
  for (let i = 0; i < 12; i++) {
    const begin = performance.now();
    await page.keyboard.insertText('x');
    inputRoundTrips.push(performance.now() - begin);
  }
  await page.evaluate(
    () => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))),
  );
  facts.typing = await page.evaluate(() => window.finishTyping());
  page.off('request', onRequest);
  facts.typing.fileRequests = notices.length;
  facts.typing.knowledgeRequests = notices.filter(operation => operation.startsWith('knowledge-')).length;
  facts.typing.driverRoundTripMs = inputRoundTrips;
  assert.equal(facts.typing.fileRequests, 0);
  assert.equal(facts.typing.knowledgeRequests, 0);
  assert.equal(facts.typing.unrelatedRowMutations, 0);
  assert.ok(facts.typing.edited);
  await click(ler, 'Close LER');
  // Use an actual long passage in this disposable edition to qualify overlapping
  // lanes and one semantic object spanning several physical lines.
  const longText = flint
    .locator('.folio:visible .flow')
    .filter({ hasText: 'You ask me in your letter' })
    .first();
  await longText.evaluate((n) => {
    n.focus();
    const walker = document.createTreeWalker(n, NodeFilter.SHOW_TEXT),
      range = document.createRange();
    let node = walker.nextNode(),
      remaining = 240;
    range.setStart(node, 0);
    while (node.length < remaining) {
      remaining -= node.length;
      node = walker.nextNode();
    }
    range.setEnd(node, remaining);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
  });
  await page.keyboard.press('Control+k');
  await scry.getByLabel('Scry command').fill('@Florence');
  await scry.locator('.query-results button').first().click();
  await click(scry, 'Link passages');
  await scry.waitFor({ state: 'detached' });
  await page.waitForFunction(() =>
    [...document.querySelectorAll('g[data-property]')].some(
      (g) => g.querySelectorAll('.ink-active').length >= 3,
    ),
  );
  await longText.evaluate((n) => {
    n.scrollIntoView({ block: 'start' });
    n.focus();
    const r = document.createRange(),
      node = document.createTreeWalker(n, NodeFilter.SHOW_TEXT).nextNode();
    r.setStart(node, 1);
    r.collapse(true);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
  });
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(240);
  facts.multiline = await page.evaluate(() => {
    const g = [...document.querySelectorAll('.ink-emphasised')].find(
      (g) => g.querySelectorAll('.ink-active').length >= 3,
    );
    return g
      ? [...g.querySelectorAll('.ink-active')].map((p) => ({
          path: p.getAttribute('d'),
          timing: p.getAttribute('style'),
        }))
      : [];
  });
  assert.ok(facts.multiline.length >= 3);
  await shot('multiline-overlap');
  const tap = await longText.evaluate((n) => {
    const r = document.createRange();
    const text = document.createTreeWalker(n, NodeFilter.SHOW_TEXT).nextNode();
    r.setStart(text, 1);
    r.setEnd(text, 2);
    const box = r.getBoundingClientRect();
    n.blur();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  });
  const physical = await context.newCDPSession(page);
  await physical.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await physical.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [tap] });
  await physical.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.ink-emphasised')].some(
      (g) => g.querySelectorAll('.ink-active').length >= 3,
    ),
  );
  facts.emulatedTouch = 'Tap over text activated the multiline Property';
  await physical.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await physical.detach();

  await click(flint, 'New Window');
  const peers = page
    .locator('.pane')
    .filter({ has: page.locator('.titlebar strong', { hasText: /^Flint$/ }) });
  const duplicate = peers.nth(1);
  await duplicate.locator('.ink-base').first().waitFor({ state: 'attached' });
  const corner = await duplicate.locator('.resize').boundingBox();
  await page.mouse.move(corner.x + 8, corner.y + 8);
  await page.mouse.down();
  await page.mouse.move(corner.x - 280, corner.y - 60, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(250);
  facts.peerWidths = await peers
    .locator('.folio:visible .flow')
    .evaluateAll((nodes) => [
      ...new Set(nodes.map((el) => Math.round(el.getBoundingClientRect().width))),
    ]);
  assert.equal(facts.peerWidths.length, 2);
  await click(duplicate, 'Minimap');
  await page.waitForSelector('.map-row svg path', { state: 'attached' });
  await click(panel('Minimap'), 'Close Minimap');
  await click(duplicate, 'Close Flint');
  assert.equal(await peers.count(), 1);
  await page.locator('#cabinet-menu').click();
  await click(panel('Cabinet'), 'Open demonstration Document');
  await flint.locator('.edition-title').filter({ hasText: 'Demonstration' }).waitFor();
  await click(page.locator('#launcher'), 'Cardex');
  await click(cardex, 'New record');
  await cardex.getByLabel('name', { exact: true }).fill('Reading witness');
  await click(cardex, 'Apply changes');
  await cardex.getByRole('status').filter({ hasText: 'Entity saved' }).waitFor();
  const demo = flint.locator('.folio:visible .flow').first();
  await demo.evaluate((n) => {
    n.focus();
    const r = document.createRange(),
      text = document.createTreeWalker(n, NodeFilter.SHOW_TEXT).nextNode();
    r.setStart(text, 0);
    r.setEnd(text, 8);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
  });
  await page.keyboard.press('Control+k');
  const query = scry.getByLabel('Scry command');
  assert.equal(await query.inputValue(), '*Florence');
  await scry.locator('.query-results button').first().waitFor();
  await click(scry, 'Select all matches');
  await query.fill('@Reading witness');
  await click(scry, 'Reading witness');
  await click(scry, 'Link passages');
  await scry.waitFor({ state: 'detached' });
  await click(flint, 'LER');
  await button(ler, 'Reading witness · 2').waitFor();
  await click(ler, 'Reading witness · 2');
  assert.equal(await ler.locator('.mention').count(), 2);
  await shot('collective-annotation');
  await click(page.locator('#launcher'), 'Cardex');
  await cardex.getByLabel('Search records').fill('Reading witness');
  await cardex.locator('.record-row').first().click();
  await cardex.getByLabel('name', { exact: true }).fill('Renamed witness');
  await click(cardex, 'Apply changes');
  await cardex.getByRole('status').filter({ hasText: 'Entity saved' }).waitFor();
  await button(ler, 'Renamed witness · 2').waitFor();
  await shot('cardex-entity');
  await click(cardex, 'Close Cardex');
  await demo.evaluate((n) => {
    n.focus();
    const r = document.createRange(),
      node = document.createTreeWalker(n, NodeFilter.SHOW_TEXT).nextNode();
    r.setStart(node, 2);
    r.collapse(true);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
  });
  await page.keyboard.insertText('x');
  await button(ler, 'Flxorence').waitFor();
  await click(flint, 'Undo');
  await ler.locator('.mention').filter({ hasText: 'Florence' }).first().waitFor();
  facts.expandedSnippet = 'Relevant text changed in the expanded LER row';
  await click(flint, 'Undo');
  await button(ler, 'Renamed witness · 2').waitFor({ state: 'detached' });
  await click(flint, 'Redo');
  await button(ler, 'Renamed witness · 2').waitFor();
  facts.collective = 'Two extents, one Undo/Redo, Cardex rename reached LER';
  assert.deepEqual(facts.errors, []);
} catch (error) {
  await shot('reading-last-state');
  console.error(await page.locator('#notice').textContent());
  throw error;
} finally {
  await context.close();
  await fs.copyFile(await video.path(), path.join(evidence, 'scholarly-reading.webm'));
  await browser.close();
  host.kill();
  await fs.rm(temp, { recursive: true, force: true });
  await fs.writeFile(path.join(evidence, 'reading.json'), JSON.stringify(facts, null, 2) + '\n');
}
