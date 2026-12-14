/** Mount the stock Drawer in a disposable Ink Cabinet. The fixture deliberately
 * combines lexical and qualified marks, a true point, and a cross-region range.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence).
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { newDocument, makeBlock, relation } from '../../application/index.mjs';
import { inkBlocks, inkMarks, inkNoteEdges } from '../../extensions/ink-repertoire.mts';
import { types } from '../../extensions/foundation.ts';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const root = await mkdtemp(path.join(tmpdir(), 'mutable-drawer-'));
const cabinet = path.join(root, 'cabinet');
const artifacts = process.env.AEI_ARTIFACTS;
const measureWork = process.env.AEI_MEASURE === '1';
// Optional Classic checks run inside the stock journey and share its fixture.
const classic = process.env.MUTABLE_CLASSIC === '1';
const file = path.join(cabinet, 'drawer.ink');
const report = {};
const errors = [];
let server, browser;
const sentence = 'The light held before the bend.\nBelow us the e\u0301 River Lune widened into a sheet of pewter. Then we turned.';
const offset = (search) => [...sentence.slice(0, sentence.indexOf(search))].length;
const start = offset('River');
const end = start + 10;
const blockId = 'text';
const pointGap = offset('Then');
const bareGap = offset('we turned');
const fixture = newDocument(crypto.randomUUID(), sentence);
fixture.schema = 2;
const owned = (parent, child, role = 'content', order = 0) =>
  relation(crypto.randomUUID(), 'owned', role, parent, fixture.owner, child, order);
fixture.blocks.push(
  makeBlock('page', inkBlocks.page),
  makeBlock('further', 'core/text@1', { text: 'Another Text Block in the same view.' }),
  makeBlock('notes', inkBlocks.notes),
  makeBlock('footnote', 'core/text@1', { text: 'A source note from the same Page.' }),
);
fixture.relations = [
  owned(fixture.root, 'page'), owned('page', blockId), owned('page', 'further', 'content', 1),
  owned('page', 'notes', inkNoteEdges[1], 2), owned('notes', 'footnote'),
];
const range = (start, end) => ({ kind: 'range', start, end });
function mark(id, type, anchor, value, extra) {
  fixture.standoff.push({ id, type, owner: { kind: 'document' }, value, meta: {},
    segments: [{ id: id + '-piece', block: blockId, anchor }, ...(extra ? [extra] : [])] });
}

try {
  await mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  const store = openCabinetKnowledge(cabinet);
  let river, replacement;
  try {
    const seed = name => store.write({
      id: crypto.randomUUID(), operationId: crypto.randomUUID(), expected: null, fields: { name, type: 'Concept' },
    }).record.target;
    river = seed('River Lune');
    replacement = seed('River Eden');
    store.deliverAudit();
  } finally { store.close(); }
  mark('bold', 'mutable/bold@1', range(start, end), true);
  mark('italic', 'mutable/italics@1', range(start, end), true);
  mark('river', 'mutable/entity-reference@1', range(start, end), river);
  mark('crossing', inkMarks.colour, range(end - 2, end + 5), '#315d47');
  mark('plain-fallback', types.red, range(end - 1, end + 2), true);
  mark('point', inkMarks.note, { kind: 'point', at: pointGap, affinity: 'after' }, 'footnote');
  mark('interior', 'mutable/bold@1', range(offset('e\u0301'), offset('e\u0301') + 1), true);
  mark('shared', 'mutable/italics@1', range(offset('The light'), offset('The light') + 3), true,
    { id: 'shared-other-piece', block: 'further', anchor: range(0, 7) });
  mark('other-reference', 'mutable/entity-reference@1', range(offset('pewter'), offset('pewter') + 6), river);
  if (measureWork) {
    fixture.blocks.push(makeBlock('long', 'core/text@1', { text: 'A river bends beyond the bridge. '.repeat(320) }));
    fixture.relations.push(owned('page', 'long', 'content', 3));
    for (let index = 0; index < 12; index++) {
      fixture.standoff.push({
        id: 'measurement-' + index,
        type: index % 2 ? 'mutable/bold@1' : 'mutable/italics@1',
        owner: { kind: 'block', block: 'long' }, value: true, meta: {},
        segments: [{ id: 'long-range-' + index, block: 'long', anchor: range(index, 150 + index) }],
      });
    }
  }
  await writeFile(file, JSON.stringify(fixture));
  server = spawn(process.execPath, ['--experimental-strip-types',
    fileURLToPath(new URL('../../mutable/server.mjs', import.meta.url)), '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(root, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const [output] = await once(server.stdout, 'data');
  const url = output.toString().match(/http:\/\/\S+/)[0];
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1500, height: 960 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(6000);
  page.on('pageerror', error => errors.push(error.message));
  let fileRequests = 0;
  if (classic) page.on('request', request => { if (new URL(request.url()).pathname === '/file') fileRequests++; });
  await page.goto(url);
  const flint = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Flint$/ }) }).first();
  const drawer = page.getByRole('region', { name: 'Annotations', exact: true });
  const text = (id = blockId) => flint.locator(`.folio:visible [data-block="${id}"] .flow[contenteditable]`).first();
  const button = (name, within = drawer) => within.getByRole('button', { name, exact: typeof name === 'string' });
  const fileButton = flint.locator('.tree button').filter({ hasText: 'drawer.ink' });
  await fileButton.click();
  await text().waitFor();

  /** Move native caret through the rendered runs without flattening the text view. */
  async function caret(scalarGap, id = blockId) {
    const field = text(id);
    await field.focus();
    await field.evaluate((element, gap) => {
      const native = [...element.textContent].slice(0, gap).join('').length;
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let remaining = native;
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (remaining <= node.length) {
          document.getSelection().collapse(node, remaining);
          return;
        }
        remaining -= node.length;
      }
      throw Error('Could not resolve rendered caret');
    }, scalarGap);
  }

  async function open(scalarGap, id) {
    await text(id).waitFor();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await caret(scalarGap, id);
    await button('Annotations…', flint).click();
    await drawer.waitFor();
  }
  async function hide() { await drawer.waitFor({ state: 'detached' }); }
  async function save() {
    const response = page.waitForResponse(result => result.url().endsWith('/file') && result.request().postData()?.includes('"replace"'));
    await button('Save', flint).click();
    assert.equal((await response).status(), 200);
    return JSON.parse(await readFile(file, 'utf8'));
  }
  async function screenshot(name) {
    if (!artifacts) return;
    await mkdir(artifacts, { recursive: true });
    await page.screenshot({ path: path.join(artifacts, name), animations: 'disabled' });
  }
  /** Retire the publishing tab, then reopen through its existing Cabinet route. */
  async function reopen() {
    await button('Close tab', flint).click();
    await text().waitFor({ state: 'detached' });
    await fileButton.waitFor();
    await fileButton.click();
    await text().waitFor();
  }

  if (classic) {
    const first = await text().evaluate(node => ({
      family: getComputedStyle(node).fontFamily,
      size: getComputedStyle(node).fontSize,
      line: getComputedStyle(node).lineHeight,
      paper: getComputedStyle(node).getPropertyValue('--paper').trim(),
      caret: getComputedStyle(node).caretColor,
      selection: getComputedStyle(node, '::selection').backgroundColor,
    }));
    assert.equal(first.paper, '#f8f6f5');
    assert.match(first.family, /Georgia/);
    assert.equal(first.size, '19px');
    assert.equal(first.line, '32.3px');
    assert.equal(first.caret, 'rgb(82, 116, 105)');
    assert.match(first.selection, /^color\(srgb 0\.852/);
    const peers = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Flint$/ }) });
    await button('New Window', flint).click();
    const peer = peers.nth(1);
    const peerText = peer.locator(`.folio:visible [data-block="${blockId}"] .flow[contenteditable]`).first();
    await peerText.waitFor();
    await button('Contemporary', peer).click();
    assert.match(await peerText.evaluate(node => getComputedStyle(node).fontFamily), /system-ui/);
    const paint = await page.locator('#interface-theme').evaluate(async selector => {
      const settle = async () => { for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame); };
      await settle();
      const original = Range.prototype.getClientRects;
      let reads = 0;
      Range.prototype.getClientRects = function () { reads++; return original.call(this); };
      try {
        selector.value = 'studio/slate@1';
        selector.dispatchEvent(new Event('change'));
        await settle();
        return { reads, paper: getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() };
      } finally { Range.prototype.getClientRects = original; }
    });
    assert.deepEqual(paint, { reads: 0, paper: '#f3f7fa' });
    assert.match(await text().evaluate(node => getComputedStyle(node).fontFamily), /Georgia/);
    assert.match(await peerText.evaluate(node => getComputedStyle(node).fontFamily), /system-ui/);
    const profile = page.locator('#local-profile');
    await profile.locator('summary').click();
    await profile.getByLabel('New Profile name', { exact: true }).fill('Classic Reader');
    await profile.getByLabel('Declared Actor name', { exact: true }).fill('Reader');
    await button('Create Profile', profile).click();
    const activeProfile = profile.getByLabel('Active Profile');
    await activeProfile.locator('option').filter({ hasText: 'Classic Reader · Reader' }).waitFor({ state: 'attached' });
    await activeProfile.selectOption({ label: 'Classic Reader · Reader' });
    await profile.getByLabel('Profile typography').selectOption('edition/venetian@1');
    await page.waitForFunction(() => [...document.querySelectorAll('.folio .flow')].some(node => getComputedStyle(node).fontFamily.includes('Palatino')));
    assert.match(await text().evaluate(node => getComputedStyle(node).fontFamily), /Palatino/);
    assert.match(await peerText.evaluate(node => getComputedStyle(node).fontFamily), /system-ui/);
    await activeProfile.selectOption('');
    await page.waitForFunction(() => [...document.querySelectorAll('.folio .flow')].some(node => getComputedStyle(node).fontFamily.includes('Georgia')));
    await profile.locator('summary').click();
    const beforeZoom = await peerText.evaluate(node => node.getBoundingClientRect().height);
    await button('125% text', peer).click();
    assert.ok(await peerText.evaluate(node => node.getBoundingClientRect().height) > beforeZoom);
    assert.equal(await text().evaluate(node => getComputedStyle(node).fontSize), '19px');
    await button('Reading defaults', peer).click();
    assert.match(await peerText.evaluate(node => getComputedStyle(node).fontFamily), /Georgia/);
    await peer.locator('.titlebar .close').click();
    await peer.waitFor({ state: 'detached' });
    assert.equal(await page.locator('style[data-mutable-asset="mutable/classic-reading@1"]').count(), 1);
    await page.locator('#interface-theme').selectOption('');
    assert.equal(await text().evaluate(node => getComputedStyle(node).getPropertyValue('--paper').trim()), first.paper);
    assert.equal(await readFile(file, 'utf8'), JSON.stringify(fixture));
    assert.doesNotMatch(await flint.locator('.tabbar .current').textContent(), /•/);

    await caret(start);
    await page.keyboard.press('Shift+ArrowRight');
    assert.equal(await page.evaluate(() => getSelection().toString()), 'R');
    await screenshot('classic-native-selection.png');
    await caret(start);
    const requestsBeforeTyping = fileRequests;
    await page.evaluate(() => {
      let delivered = 0;
      const observer = new MutationObserver(records => { delivered += records.length; });
      observer.count = () => delivered + observer.takeRecords().length;
      observer.observe(document.head, { childList: true, subtree: true });
      globalThis.__classicTypingObserver = observer;
    });
    await page.keyboard.insertText('x');
    assert.match(await text().textContent(), /xRiver/);
    assert.equal(await page.evaluate(() => {
      const observer = globalThis.__classicTypingObserver;
      const records = observer.count();
      observer.disconnect();
      delete globalThis.__classicTypingObserver;
      return records;
    }), 0);
    assert.equal(await drawer.count(), 0);
    assert.equal(fileRequests, requestsBeforeTyping);
    await button('Undo', flint).click();
    assert.equal(await text().textContent(), sentence);
    await button('Redo', flint).click();
    assert.match(await text().textContent(), /xRiver/);
    await button('Undo', flint).click();
    report.classic = { first, paint, afterMetricChange: 'Peer zoom changed its Text height', profile: 'Venetian applied to default reader; explicit Contemporary retained', typing: 'Native selection, insertion and history. Closed Drawer, zero head asset mutations, zero file requests.' };
  }

  if (measureWork) {
    const settle = () => page.evaluate(() => new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const reset = () => page.evaluate(() => {
      if (!globalThis.__aeiWork) throw Error('Build with the temporary measurement probes described in the review.');
      for (const key of Object.keys(globalThis.__aeiWork)) globalThis.__aeiWork[key] = 0;
    });
    const statistics = () => page.evaluate(() => ({ ...globalThis.__aeiWork }));
    /** Traverse an unchanged sequence of native caret stops with shared frame delivery. */
    const traverse = () => text('long').evaluate(async (element) => {
      const started = performance.now();
      for (let gap = 16; gap < 32; gap++) {
        let remaining = gap;
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          if (remaining <= walker.currentNode.length) {
            document.getSelection().collapse(walker.currentNode, remaining);
            break;
          }
          remaining -= walker.currentNode.length;
        }
        await new Promise(resolve => requestAnimationFrame(resolve));
      }
      return performance.now() - started;
    });
    await caret(15, 'long');
    await settle();
    await reset();
    const closedFollowingMs = await traverse();
    const closedFollowing = await statistics();
    await reset();
    const typingStarted = performance.now();
    await page.keyboard.insertText('x');
    await settle();
    const closedTyping = { elapsedMs: performance.now() - typingStarted, ...await statistics() };
    await open(15, 'long');
    await settle();
    const labels = await drawer.locator('.annotation-mark-label').count();
    await reset();
    const openFollowingMs = await traverse();
    const openFollowing = await statistics();
    await reset();
    const editsStarted = performance.now();
    await button('Move later one character').click();
    await button('Move later one character').click();
    await settle();
    const twoExplicitEdits = { elapsedMs: performance.now() - editsStarted, ...await statistics() };
    await caret(20, 'long');
    await reset();
    await page.keyboard.insertText('y');
    await hide();
    const relevantChange = await statistics();
    assert.ok(labels >= 10);
    for (const activity of [closedFollowing, closedTyping, openFollowing, relevantChange])
      assert.equal(activity.acquisitions, 0);
    assert.equal(twoExplicitEdits.acquisitions, 2);
    console.log(JSON.stringify({
      browser: browser.version(), longTextScalars: [...fixture.blocks.find(block => block.id === 'long').data.text].length, labels, caretSamples: 16,
      closedFollowing: { elapsedMs: closedFollowingMs, ...closedFollowing },
      closedTyping, openFollowing: { elapsedMs: openFollowingMs, ...openFollowing },
      twoExplicitEdits, relevantChange,
    }, null, 2));
  } else {
  // The same caret can enter a third range without extending the invocation.
  await open(start + 1);
  await drawer.locator('.annotation-label-underline').waitFor();
  assert.equal(await button('Bold').locator('.annotation-label-sample').evaluate(node => getComputedStyle(node).fontWeight), '700');
  assert.equal(await button('Italic').locator('.annotation-label-sample').evaluate(node => getComputedStyle(node).fontStyle), 'italic');
  const oldLabel = await button('Bold').elementHandle();
  // Soft-focus the real source, keeping the same document view.
  await caret(end - 1);
  await button('Foreground colour').waitFor();
  assert.equal(await button('Red').locator('svg').count(), 0);
  assert.equal(await button('Bold').evaluate((node, old) => node === old, oldLabel), true);
  await caret(end);
  await drawer.waitFor();
  await caret(end + 1);
  await hide();
  await open(start + 1);
  await caret(1, 'further');
  await hide();
  await open(bareGap);
  await caret(bareGap + 1);
  await hide();
  await caret(start + 1);
  await page.keyboard.press((process.platform === 'darwin' ? 'Meta' : 'Control') + '+/');
  await drawer.waitFor();
  await page.keyboard.press('Escape');
  await hide();
  report.region = 'Original outer gap allowed. Same-Block departure, Block crossing, gap departure and Escape closed.';

  await open(start + 1);
  await button('Entity reference').click();
  await page.waitForFunction(() => document.querySelector('.annotation-drawer')?.dataset.docked === 'false');
  await screenshot('annotation-drawer.png');
  await button('Search for an Entity').click();
  const scry = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Scry$/ }) });
  await scry.waitFor();
  const search = scry.locator('input').first();
  await search.fill('River Eden');
  const eden = scry.getByRole('button', { name: /River Eden/ });
  await eden.first().waitFor();
  await caret(offset('pewter') + 1);
  await eden.first().click();
  const reassigned = await save();
  assert.equal(reassigned.standoff.find(mark => mark.id === 'river').value.id, replacement.id);
  assert.equal(reassigned.standoff.find(mark => mark.id === 'other-reference').value.id, river.id);
  assert.deepEqual(reassigned.standoff.find(mark => mark.id === 'river').segments[0].anchor, range(start, end));
  await open(start + 1);
  await button('Entity reference').click();
  await button('Search for an Entity').click();
  await search.fill('River Lune');
  const lune = scry.getByRole('button', { name: /River Lune/ }).first();
  await lune.waitFor();
  await caret([...sentence].length);
  await page.keyboard.insertText('!');
  await lune.click();
  await page.waitForFunction(() => /originating annotation changed or retired/i.test(document.querySelector('#notice')?.textContent ?? ''));
  assert.equal((await save()).standoff.find(mark => mark.id === 'river').value.id, replacement.id);
  await open(start + 1);
  await button('Entity reference').click();
  await button('Inspect Entity in CARDex').click();
  const cardex = page.locator('.pane').filter({ has: page.locator('.titlebar img[src="/cardex.png"]') });
  await cardex.getByText(/River Eden/).first().waitFor();
  if (classic) {
    await screenshot('classic-cardex.png');
    await cardex.locator('.titlebar .close').click();
  }
  report.entities = 'Scry wrote the original header after the caret moved, refused after an originating revision change, and CARDex opened independently.';

  await open(start + 1);
  await button('Bold').click();
  const move = button('Move later one character');
  await move.click();
  await move.click();
  assert.equal(await button('Bold').getAttribute('aria-pressed'), 'true');
  await button('Extend end').click({ modifiers: ['Shift'] });
  assert.equal(await button('Bold').getAttribute('aria-pressed'), 'true');
  await button('Annotation actions').click();
  await button('Shorten start').click();
  assert.equal(await button('Bold').getAttribute('aria-pressed'), 'true');
  await button('Next word').click();
  assert.equal(await drawer.locator('.annotation-status').textContent(), '', 'Word movement must reach native admission');
  const moved = await save();
  assert.deepEqual(moved.standoff.find(mark => mark.id === 'bold').segments[0].anchor, range(start + 6, end));
  await button('Undo', flint).click();
  assert.notDeepEqual((await save()).standoff.find(mark => mark.id === 'bold').segments[0].anchor, range(start + 6, end));
  await button('Redo', flint).click();
  assert.deepEqual((await save()).standoff.find(mark => mark.id === 'bold').segments[0].anchor, range(start + 6, end));
  await open(offset('e\u0301'));
  await button('Move later one character').click();
  await drawer.getByText(/inside a character/).waitFor();
  await button('Annotation actions').click();
  await button('Edit precise boundaries').click();
  await drawer.getByLabel('Start character gap', { exact: true }).fill(String(offset('e\u0301')));
  await drawer.getByLabel('End character gap (exclusive)', { exact: true }).fill(String(offset('e\u0301') + 1));
  await button('Apply').click();
  await page.keyboard.press('Escape');
  if (await drawer.count()) await page.keyboard.press('Escape');
  await hide();
  assert.deepEqual((await save()).standoff.find(mark => mark.id === 'interior').segments[0].anchor,
    range(offset('e\u0301'), offset('e\u0301') + 2));
  report.ranges = 'Continuous logical movement, Shift-click, labelled boundary action, whole word, history and interior retarget.';

  await open(end + 1);
  await button('Edit annotation value').click();
  const colour = drawer.getByLabel('Foreground colour');
  await colour.focus();
  const composition = await page.context().newCDPSession(page);
  await composition.send('Input.imeSetComposition', { text: '青', selectionStart: 1, selectionEnd: 1 });
  await drawer.waitFor();
  await composition.send('Input.imeSetComposition', { text: '', selectionStart: 0, selectionEnd: 0 });
  await colour.fill('#357957');
  await button('Apply').click();
  assert.equal((await save()).standoff.find(mark => mark.id === 'crossing').value, '#357957');
  await open(offset('The light') + 1);
  await button('Annotation actions').click();
  await drawer.getByLabel('Segment', { exact: true }).selectOption({ label: 'Segment 2' });
  await button('Move later one character').click();
  const shared = (await save()).standoff.find(mark => mark.id === 'shared');
  assert.deepEqual(shared.segments[0].anchor, range(0, 3));
  assert.deepEqual(shared.segments[1].anchor, range(1, 8));
  report.fields = 'Native IME and typed colour Apply. A shared annotation moved only its named second segment.';

  await open(pointGap);
  assert.match(await button(/Note anchor/).textContent(), /†/);
  await button('Move later one character').click();
  await page.keyboard.press('Escape');
  await hide();
  await open(bareGap);
  await button('Add anchor').click();
  await drawer.getByLabel('Link existing note').selectOption('0');
  await button('Apply').click();
  const saved = await save();
  const created = saved.standoff.find(mark => mark.type === inkMarks.note && mark.id !== 'point');
  assert.equal(created.value, 'footnote');
  assert.deepEqual(created.segments[0].anchor, { kind: 'point', at: bareGap, affinity: 'after' });
  assert.equal(saved.standoff.find(mark => mark.id === 'point').segments[0].anchor.at, pointGap + 1);
  await reopen();
  await open(bareGap);
  await button(/Note anchor/).waitFor();
  report.points = 'Created and moved actual zero-width points. Native Save and reopen preserved identity, exact gaps and affinity.';

  await page.keyboard.press('Escape');
  await hide();
  await page.setViewportSize({ width: 620, height: 600 });
  await flint.evaluate(window => {
    window.style.left = '55px';
    window.style.width = '445px';
  });
  await open(start + 1);
  await page.waitForFunction(() => document.querySelector('.annotation-drawer')?.dataset.docked === 'true');
  if (classic) {
    // The original desktop-height window now extends below the browser. Wait
    // for the live dock to be inside the viewport and prove a control is hittable.
    await page.waitForFunction(() => {
      const panel = document.querySelector('.annotation-drawer[data-docked="true"]');
      const close = panel?.querySelector('[aria-label="Close annotations"]');
      if (!close) return false;
      const bounds = panel.getBoundingClientRect();
      const button = close.getBoundingClientRect();
      return bounds.top > 60 && bounds.bottom <= innerHeight - 8 &&
        close.contains(document.elementFromPoint(button.x + button.width / 2, button.y + button.height / 2));
    });
    await button('Close annotations').click({ trial: true });
  }
  const scrollHeight = await flint.locator('.folio:visible').evaluate(node => node.clientHeight);
  await screenshot('annotation-drawer-docked.png');
  await page.keyboard.press('Escape');
  await hide();
  assert.equal(await flint.locator('.folio:visible').evaluate(node => node.clientHeight), scrollHeight);
  report.dock = 'Narrow stock view docked without changing the Text scrollport height.';
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ browser: browser.version(), ...report }, null, 2));
  }
 } catch (error) {
  const pages = browser?.contexts().flatMap(context => context.pages()) ?? [];
  for (const page of pages) {
    console.error('Drawer failure state:', JSON.stringify(await page.evaluate(() => ({
      drawer: document.querySelector('.annotation-drawer')?.textContent,
      docked: document.querySelector('.annotation-drawer')?.dataset.docked,
      notice: document.querySelector('#notice')?.textContent,
      flint: document.querySelector('.flint-body .reader')?.textContent?.slice(0, 240),
      active: document.activeElement?.outerHTML.slice(0, 180),
      focusOffset: document.getSelection()?.focusOffset,
    })).catch(() => ({}))), errors);
  }
  throw error;
} finally {
  await browser?.close();
  if (server && server.exitCode === null && server.signalCode === null) {
    const stopped = once(server, 'exit');
    server.kill();
    await stopped;
  }
  await rm(root, { recursive: true, force: true });
}
