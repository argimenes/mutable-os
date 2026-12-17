/** Run the stock Annotation Dial authoring and coherence journeys in a disposable Cabinet.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) identifies a single native mount.
 * [Text gap](../../../ontology/glossary.md#term-text-gap) is counted in ASCII scalars in this fixture.
 * [Qualification](../../../ontology/glossary.md#term-qualification) is scoped evidence at the executable revision.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { createResolver } from '../../application/index.mjs';
import { localFolder } from '../../host/folder.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { editionProperties } from '../../media/vocabulary.mjs';
import { types } from '../../extensions/foundation.ts';
import { qualifyWordResponsiveDial } from './word-responsive.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const root = await mkdtemp(path.join(tmpdir(), 'mutable-annotation-dial-'));
const cabinet = path.join(root, 'Cabinet');
const filename = 'Dial.ink';
const loneStrokeFile = 'Sole stroke.ink';
const artifacts = process.env.DIAL_ARTIFACTS;
const baseline = process.argv.includes('--baseline');
const prefix = 'Correspondence\nA note for the cabinet\nWritten in winter\nThe author writes, ';
const selected = 'Wide Mannerisms reveal musical manuscripts';
const passage = prefix + selected + ' during the winter when seven letters reached the archivist.' +
  '\n' + Array.from({ length: 18 }, (_, i) => 'Archive note ' + (i + 1) + '.').join('\n');
const left = prefix.length;
const right = left + selected.length;
let server, browser;

/** Lay exact, overlapping and unrelated authored styles on real native source extents. */
async function writeFixture() {
  await mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  const resolver = createResolver({ ...mediaServices(), storage: await localFolder(cabinet) });
  const lease = await resolver.create(filename, { text: passage });
  const block = lease.first;
  function mark(type, start, end) {
    lease.semantics.dispatch({ kind: 'createProperty', type, value: true,
      owner: { kind: 'block', block: block.id },
      segments: [{ block: block.id, anchor: { kind: 'range', start, end } }],
    }, lease.revision);
  }
  mark(editionProperties.italics, left, right);
  mark(editionProperties.italics, left + 5, left + 10);
  mark(types.underlineBlue, left, right);
  mark(types.underlineRed, left + 5, left + 16);
  mark(types.underlineRed, left + 7, left + 18);
  mark(types.underlineRed, left + 9, left + 20);
  await lease.save();
  lease.close();
  const loneStroke = await resolver.create(loneStrokeFile, { text: passage });
  loneStroke.semantics.dispatch({
    kind: 'createProperty', type: types.underlineBlue, value: true,
    owner: { kind: 'block', block: loneStroke.first.id },
    segments: [{ block: loneStroke.first.id, anchor: { kind: 'range', start: left, end: right } }],
  }, loneStroke.revision);
  await loneStroke.save();
  loneStroke.close();
  return block.id;
}

/** Install a directed native selection using the real rendered Text nodes. The ASCII
 * fixture's Block scalar gaps coincide with the concatenated DOM UTF-16 gaps. */
async function selectText(flow, range) {
  await flow.focus();
  await flow.evaluate((element, { anchor, head }) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    function endpoint(gap) {
      walker.currentNode = element;
      let remaining = gap;
      for (let text; (text = walker.nextNode()); ) {
        if (remaining <= text.length) return [text, remaining];
        remaining -= text.length;
      }
      throw Error('Outside fixture');
    }
    getSelection().setBaseAndExtent(...endpoint(anchor), ...endpoint(head));
  }, range);
}

/** Observe actual rendered typography and stroke paths through the stock DOM. Counters
 * refer to this fixture's mounted source only; bounding boxes are observation reads. */
async function renderedText(flow) {
  return flow.evaluate((element, { left, right }) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    function endpoint(gap) {
      walker.currentNode = element;
      let remaining = gap;
      for (let text; (text = walker.nextNode()); ) {
        if (remaining <= text.length) return [text, remaining];
        remaining -= text.length;
      }
      throw Error('Fixture gap was not rendered');
    }
    function style(gap) {
      const [text] = endpoint(gap);
      const metrics = getComputedStyle(text.parentElement);
      return [metrics.fontWeight, metrics.fontStyle];
    }
    const range = document.createRange();
    range.setStart(...endpoint(left));
    range.setEnd(...endpoint(right));
    // Compare shape in the occurrence's coordinates. Selection focus and scroll
    // anchoring may translate the entire TextBlock without changing its geometry.
    const origin = element.getBoundingClientRect();
    const rects = [...range.getClientRects()].map(rect =>
      [rect.x - origin.x, rect.y - origin.y, rect.width, rect.height]);
    const paths = [...element.parentElement.querySelectorAll('.standoff-drawing path')]
      .map(path => [path.getAttribute('stroke'), path.getAttribute('d')]).sort();
    return { text: element.textContent, installedGutter: element.style.lineHeight,
      spacing: getComputedStyle(element).lineHeight, rects, paths,
      startStyle: style(left + 1), overlapStyle: style(left + 7) };
  }, { left, right });
}

/** Wait for the bounded local Layout/Measure/Paint and one possible gutter repair.
 * Frame count is a settlement allowance, not an elapsed-time measurement. */
async function settle(page) {
  await page.evaluate(async () => {
    for (let turn = 0; turn < 6; turn++) await new Promise(requestAnimationFrame);
  });
}

/** Use Chrome's existing page counters with no added production instrumentation.
 * These deltas include any browser work in the matched interval. */
async function closedTyping(page, flow, requests) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  async function counters() {
    const { metrics } = await cdp.send('Performance.getMetrics');
    return Object.fromEntries(metrics.filter(({ name }) =>
      name === 'LayoutCount' || name === 'RecalcStyleCount').map(({ name, value }) => [name, value]));
  }
  await selectText(flow, { anchor: right, head: right });
  await settle(page);
  const start = await counters();
  const requestCount = requests.length;
  await page.keyboard.type('xyz');
  await settle(page);
  const end = await counters();
  assert.equal(await page.getByRole('menu', { name: 'Annotation Dial', exact: true }).count(), 0);
  assert.equal(requests.length, requestCount);
  await cdp.detach();
  return { inputCharacters: 3, dialMounts: 0, nonGetRequests: 0,
    pageLayouts: end.LayoutCount - start.LayoutCount,
    pageStyleRecalculations: end.RecalcStyleCount - start.RecalcStyleCount };
}

async function saveEvidence(name, value) {
  if (!artifacts) return;
  await mkdir(artifacts, { recursive: true });
  await writeFile(path.join(artifacts, name), JSON.stringify(value, null, 2) + '\n');
}

try {
  const block = await writeFixture();
  if (artifacts) await mkdir(artifacts, { recursive: true });
  const serverEntry = process.env.DIAL_BASELINE_CHRYSALIS
    ? path.join(process.env.DIAL_BASELINE_CHRYSALIS, 'mutable/server.mjs')
    : fileURLToPath(new URL('../../mutable/server.mjs', import.meta.url));
  server = spawn(process.execPath, ['--experimental-strip-types', serverEntry, '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(root, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const output = createInterface({ input: server.stdout });
  const [line] = await once(output, 'line');
  output.close();
  browser = await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--disk-cache-size=1048576', '--media-cache-size=1048576', '--disable-component-update'],
  });
  const page = await browser.newPage({ viewport: { width: 1550, height: 1000 } });
  page.setDefaultTimeout(6000);
  const errors = [];
  const requests = [];
  page.on('request', request => {
    if (request.method() !== 'GET') requests.push(new URL(request.url()).pathname);
  });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(line.match(/http:\/\/\S+/)[0]);
  const flint = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Flint$/ }) });
  const menu = page.getByRole('menu', { name: 'Context menu', exact: true });
  const option = name => menu.getByRole('menuitem', { name, exact: true });
  const visibleFlows = flint.locator(`.folio:visible [data-block="${block}"] .flow`);
  const flow = visibleFlows.first();
  try {
    await flint.locator('.tree button').filter({ hasText: filename }).click();
  } catch (error) {
    console.error('Stock startup:', await page.locator('body').innerText(), errors);
    throw error;
  }
  await flow.waitFor();
  // Size the actual Flint Window so the selected native run is near a wrap
  // boundary. This is fixture setup, not a replacement renderer or product hook.
  const initialWidth = await flow.evaluate(node => node.clientWidth);
  await flint.evaluate((win, difference) => { win.style.width = (win.offsetWidth + difference) + 'px'; },
    584 - initialWidth);
  await settle(page);
  await selectText(flow, { anchor: right, head: left });
  await page.keyboard.press('Shift+F10');
  await menu.waitFor();
  if (baseline) {
    assert.equal(await option('Annotation Dial…').count(), 0);
    await option('Palette').click();
    const palette = page.getByRole('menu', { name: 'Palette', exact: true });
    await palette.getByRole('menuitemcheckbox', { name: 'Italic' }).waitFor();
    assert.deepEqual(errors, []);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    const closed = await closedTyping(page, flow, requests);
    await saveEvidence('baseline.json', { browser: browser.version(), stockPalette: true, dialOpener: false, closed });
    console.log('Baseline: selected-text menu and formatting Palette available, Dial opener absent.');
  } else if (!process.argv.includes('--fixed')) {
    await page.keyboard.press('Escape');
    const { screenshots, ...result } = await qualifyWordResponsiveDial({
      page, flint, flow, menu, initialRange: { anchor: right, head: left },
      artifacts, selectText, renderedText, settle,
    });
    assert.deepEqual(errors, []);
    const version = browser.version();
    await browser.close();
    browser = undefined;
    await saveEvidence('proportional.json', { browser: version, ...result });
    for (const { name, bytes } of screenshots)
      await writeFile(path.join(artifacts, name), bytes);
    console.log('Stock word-responsive Dial and detached Cell Run contract passed.');
  } else {
    const dial = page.getByRole('menu', { name: 'Annotation Dial', exact: true });
    const action = name => dial.getByRole('menuitemcheckbox', { name, exact: true });
    const command = name => flint.getByRole('button', { name, exact: true });
    async function reveal() {
      await option('Annotation Dial…').click();
      await dial.waitFor();
      assert.deepEqual(await dial.locator('[role="menuitemcheckbox"]').evaluateAll(nodes =>
        nodes.map(node => node.getAttribute('aria-label'))), ['Bold', 'Italic', 'Underline']);
    }
    async function openDial(source = flow) {
      await selectText(source, { anchor: right, head: left });
      await page.keyboard.press('Shift+F10');
      await reveal();
    }
    async function pointerAt(name) {
      const box = await action(name).boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await settle(page);
      return box;
    }
    /** Read the independently rendered native selection head and the actual clip
     * shared by the invoking Text scrollport, Flint Window and viewport. */
    async function readDialPlacementInputs(source) {
      return source.evaluate(element => {
        const selection = getSelection();
        const caret = document.createRange();
        caret.setStart(selection.focusNode, selection.focusOffset);
        caret.collapse(true);
        const box = caret.getBoundingClientRect();
        const pane = element.closest('.folio').getBoundingClientRect();
        const win = element.closest('.pane').getBoundingClientRect();
        return {
          head: { x: box.x + box.width / 2, y: box.y + box.height / 2 },
          bounds: { left: Math.max(0, pane.left, win.left), top: Math.max(0, pane.top, win.top),
            right: Math.min(pane.right, win.right, document.documentElement.clientWidth),
            bottom: Math.min(pane.bottom, win.bottom, document.documentElement.clientHeight) },
        };
      });
    }
    /** Observe the actual ring, buttons and hit map. Distances use viewport CSS pixels. */
    async function readDialGeometry() {
      return dial.evaluate(node => {
        const ring = node.getBoundingClientRect();
        const x = ring.x + ring.width / 2;
        const y = ring.y + ring.height / 2;
        const aperture = Number.parseFloat(getComputedStyle(node).getPropertyValue('--dial-aperture-radius'));
        const surfacePaint = getComputedStyle(node, '::before').backgroundImage;
        return { ring: { x: ring.x, y: ring.y, width: ring.width, height: ring.height },
          apertureRadius: Number.isFinite(aperture) ? aperture : null, surfacePaint,
          centreIsNeutral: document.elementFromPoint(x, y) === node,
          buttons: [...node.querySelectorAll('button')].map(button => {
            const box = button.getBoundingClientRect();
            const buttonX = box.x + box.width / 2;
            const buttonY = box.y + box.height / 2;
            const hit = document.elementFromPoint(buttonX, buttonY);
            return { label: button.getAttribute('aria-label'), x: buttonX, y: buttonY,
              width: box.width, height: box.height, centreHitsButton: button.contains(hit) };
          }) };
      });
    }
    function assertDialFit(geometry, inputs, diameter, aperture) {
      const { ring, buttons } = geometry;
      const { head, bounds } = inputs;
      const radius = diameter / 2;
      assert.equal(ring.width, diameter, 'chosen diameter at the exact native head');
      assert.equal(ring.height, diameter);
      assert.ok(Math.abs(ring.x + radius - head.x) <= 1);
      assert.ok(Math.abs(ring.y + radius - head.y) <= 1);
      assert.ok(ring.x >= bounds.left && ring.x + ring.width <= bounds.right);
      assert.ok(ring.y >= bounds.top && ring.y + ring.height <= bounds.bottom);
      assert.equal(geometry.apertureRadius, aperture / 2);
      const clearStop = new RegExp(`(?:transparent|rgba\\(0, 0, 0, 0\\)) ${aperture / 2 - 1}px`);
      assert.match(geometry.surfacePaint, clearStop);
      assert.equal(geometry.centreIsNeutral, true);
      for (const button of buttons) {
        assert.equal(button.width, 38);
        assert.equal(button.height, 38);
        assert.equal(button.centreHitsButton, true);
        assert.ok(Math.hypot(button.x - head.x, button.y - head.y) + 19 <= radius + 0.1);
      }
    }
    const tab = flint.locator('.tabbar .current');
    const disk = path.join(cabinet, filename);
    const originalWire = await readFile(disk, 'utf8');
    const requestsBefore = requests.length;
    await settle(page);
    const authored = await renderedText(flow);
    assert.equal(authored.overlapStyle[1], 'italic');
    assert.equal(authored.paths.some(([stroke]) => stroke === 'blue'), true);
    const preferredInputs = await readDialPlacementInputs(flow);
    await reveal();
    const preferred = await readDialGeometry();
    const held = preferred.ring;
    const capturedHead = preferredInputs.head;
    assertDialFit(preferred, preferredInputs, 288, 208);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowUp');
    assert.equal(await action('Bold').evaluate(element => element === document.activeElement), true);
    await page.keyboard.press('ArrowLeft');
    assert.equal(await action('Underline').evaluate(element => element === document.activeElement), true);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await settle(page);
    const omittedItalic = await renderedText(flow);
    assert.equal(omittedItalic.startStyle[1], 'normal');
    assert.equal(omittedItalic.overlapStyle[1], 'italic');
    await page.keyboard.press('ArrowLeft');
    await settle(page);
    const bold = await renderedText(flow);
    assert.equal(bold.startStyle[0], '700');
    assert.notDeepEqual([...new Set(bold.rects.map(rect => rect[1]))],
      [...new Set(authored.rects.map(rect => rect[1]))], 'Bold genuinely wraps the selected interval');
    assert.notDeepEqual(bold.paths, authored.paths);
    assert.deepEqual(await readDialGeometry(), preferred);
    if (artifacts) await page.screenshot({ path: path.join(artifacts, 'stock-preferred.png') });
    await pointerAt('Underline');
    const omittedUnderline = await renderedText(flow);
    await page.keyboard.press('ArrowRight');
    await settle(page);
    assert.deepEqual(await renderedText(flow), bold);
    await pointerAt('Italic');
    assert.deepEqual(await renderedText(flow), omittedItalic);
    await pointerAt('Underline');
    assert.equal(omittedUnderline.paths.some(([stroke]) => stroke === 'blue'), false);
    assert.equal(omittedUnderline.paths.some(([stroke]) => stroke === 'red'), true);
    await page.mouse.move(held.x + held.width / 2, held.y + held.height / 2);
    await settle(page);
    assert.deepEqual(await dial.boundingBox(), held);
    assert.deepEqual(await renderedText(flow), authored);
    await page.keyboard.press('Escape');
    await dial.waitFor({ state: 'hidden' });
    assert.deepEqual(await flow.evaluate(element => {
      const selection = getSelection();
      function gapBefore(node, offset) {
        const range = document.createRange();
        range.setStart(element, 0);
        range.setEnd(node, offset);
        return range.toString().length;
      }
      return [document.activeElement === element,
        gapBefore(selection.anchorNode, selection.anchorOffset),
        gapBefore(selection.focusNode, selection.focusOffset)];
    }), [true, right, left]);
    assert.doesNotMatch(await tab.textContent(), /•/);
    assert.equal(requests.length, requestsBefore);
    assert.equal(await readFile(disk, 'utf8'), originalWire);
    const closed = await closedTyping(page, flow, requests);
    await command('Undo').click();
    await settle(page);
    assert.deepEqual(await renderedText(flow), authored);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openDial();
    assert.equal(await dial.evaluate(node => getComputedStyle(node).animationName), 'none');
    await page.keyboard.press('Enter');
    await dial.waitFor({ state: 'hidden' });
    await settle(page);
    assert.equal((await renderedText(flow)).startStyle[0], '700');
    assert.match(await tab.textContent(), /•/);
    await openDial();
    await pointerAt('Bold');
    const omittedBold = await renderedText(flow);
    assert.deepEqual(omittedBold, authored);
    await page.keyboard.press('Escape');
    await dial.waitFor({ state: 'hidden' });
    await settle(page);
    assert.deepEqual(await renderedText(flow), bold);
    await command('Undo').click();
    await settle(page);
    assert.deepEqual(await renderedText(flow), authored);
    assert.doesNotMatch(await tab.textContent(), /•/);
    await openDial();
    await pointerAt('Underline');
    await page.keyboard.press('Escape');
    await dial.waitFor({ state: 'hidden' });
    await command('Redo').click();
    await settle(page);
    assert.equal((await renderedText(flow)).startStyle[0], '700');
    await command('Undo').click();

    await selectText(flow, { anchor: right, head: left });
    const pointerRect = await flow.evaluate(element => [...getSelection().getRangeAt(0).getClientRects()]
      .find(rect => rect.width > 15 && element.contains(getSelection().anchorNode)).toJSON());
    await page.mouse.click(pointerRect.x + pointerRect.width / 2,
      pointerRect.y + pointerRect.height / 2, { button: 'right' });
    await reveal();
    await action('Underline').click();
    await dial.waitFor({ state: 'hidden' });
    await settle(page);
    const redOnly = await renderedText(flow);
    assert.equal(redOnly.paths.some(([stroke]) => stroke === 'blue'), false);
    await openDial();
    await pointerAt('Underline');
    const previewAdded = await renderedText(flow);
    assert.equal(previewAdded.paths.some(([stroke]) => stroke === 'blue'), true);
    await page.keyboard.press('Escape');
    await dial.waitFor({ state: 'hidden' });
    await settle(page);
    assert.deepEqual(await renderedText(flow), redOnly);
    await command('Save').click();
    await page.getByText('Saved Dial.ink', { exact: false }).first().waitFor();
    const savedWire = await readFile(disk, 'utf8');
    assert.notEqual(savedWire, originalWire);
    await command('Close tab').click();
    await flow.waitFor({ state: 'hidden' });
    await flint.locator('.tree button').filter({ hasText: filename }).click();
    await flow.waitFor();
    await settle(page);
    assert.equal((await renderedText(flow)).paths.some(([stroke]) => stroke === 'blue'), false);

    const freshAuthored = await renderedText(flow);
    await openDial();
    await pointerAt('Underline');
    const freshRedOnly = await renderedText(flow);
    await page.keyboard.press('Escape');
    await dial.waitFor({ state: 'hidden' });
    await settle(page);
    const freshClear = await renderedText(flow);
    assert.equal(freshClear.paths.some(([stroke]) => stroke === 'blue'), false);
    assert.deepEqual(freshClear, freshAuthored);
    assert.notEqual(freshRedOnly.spacing, freshClear.spacing, 'temporary fourth stroke actually enlarges the gutter');

    await flint.evaluate(win => { win.style.width = '1110px'; });
    const split = flint.getByText('Split view', { exact: true });
    await split.click();
    await command('Split side by side').click();
    const peer = visibleFlows.nth(1);
    await peer.waitFor();
    await settle(page);
    const peerBefore = await renderedText(peer);
    const firstBefore = await renderedText(flow);
    await openDial();
    await pointerAt('Underline');
    assert.equal((await renderedText(flow)).paths.some(([stroke]) => stroke === 'blue'), true);
    assert.deepEqual(await renderedText(peer), peerBefore);
    await page.setViewportSize({ width: 1380, height: 980 });
    await dial.waitFor({ state: 'hidden' });
    await page.setViewportSize({ width: 1550, height: 1000 });
    await settle(page);
    assert.deepEqual(await renderedText(peer), peerBefore);
    assert.deepEqual(await renderedText(flow), firstBefore);

    await openDial();
    await pointerAt('Underline');
    await flow.evaluate(element => { element.closest('.folio').scrollTop += 120; });
    await dial.waitFor({ state: 'hidden' });
    await flow.evaluate(element => { element.closest('.folio').scrollTop = 0; });
    await settle(page);
    assert.deepEqual(await renderedText(flow), firstBefore);

    await selectText(flow, { anchor: 34, head: 23 });
    const compactInputs = await readDialPlacementInputs(flow);
    const { head, bounds } = compactInputs;
    const clearance = Math.min(head.x - bounds.left, bounds.right - head.x,
      head.y - bounds.top, bounds.bottom - head.y);
    assert.ok(clearance >= 72 && clearance < 144, 'fixture head admits only the compact ring');
    await page.keyboard.press('Shift+F10');
    await reveal();
    const compact = await readDialGeometry();
    assertDialFit(compact, compactInputs, 144, 60);
    await pointerAt('Underline');
    assert.equal((await renderedText(flow)).paths.some(([stroke]) => stroke === 'blue'), true);
    assert.deepEqual(await readDialGeometry(), compact);
    if (artifacts) await page.screenshot({ path: path.join(artifacts, 'stock-compact.png') });
    await page.mouse.move(head.x, head.y);
    await settle(page);
    assert.deepEqual(await readDialGeometry(), compact);
    assert.deepEqual(await renderedText(flow), firstBefore);
    await page.keyboard.press('Escape');
    await dial.waitFor({ state: 'hidden' });

    await selectText(flow, { anchor: 13, head: 0 });
    const tightInputs = await readDialPlacementInputs(flow);
    await page.keyboard.press('Shift+F10');
    await option('Annotation Dial…').click();
    await menu.getByText(/More room is needed|selection head is unavailable/).waitFor();
    await option('Palette').waitFor();
    assert.equal(await dial.count(), 0);
    const fallback = await menu.boundingBox();
    assert.ok(Math.min(tightInputs.head.x - tightInputs.bounds.left,
      tightInputs.head.y - tightInputs.bounds.top) < 72);
    assert.ok(fallback.y >= 0 && fallback.y + fallback.height <= page.viewportSize().height);
    if (artifacts) await page.screenshot({ path: path.join(artifacts, 'stock-constrained.png') });
    await page.keyboard.press('Escape');

    await openDial();
    await pointerAt('Underline');
    await peer.click();
    await dial.waitFor({ state: 'hidden' });
    await selectText(peer, { anchor: right, head: right });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.imeSetComposition', { text: '試', selectionStart: 1, selectionEnd: 1 });
    await page.keyboard.press('Shift+F10');
    assert.equal(await dial.count(), 0);
    await cdp.send('Input.imeSetComposition', { text: '', selectionStart: 0, selectionEnd: 0 });
    await cdp.detach();
    await page.keyboard.type('xyz');
    await settle(page);
    assert.match((await renderedText(peer)).text, /manuscriptsxyz during/);
    await openDial();
    await pointerAt('Bold');
    // Invoke the ordinary stock Undo without moving focus away first, so the
    // owner revision rather than outside focus must retire the preview.
    await command('Undo').evaluate(control => control.click());
    await dial.waitFor({ state: 'hidden' });
    await settle(page);
    assert.deepEqual(await renderedText(peer), peerBefore);

    await openDial();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');
    await dial.waitFor({ state: 'hidden' });
    await settle(page);
    assert.deepEqual(await renderedText(flow), firstBefore);

    await openDial();
    await pointerAt('Bold');
    await command('Annotations…').click();
    await dial.waitFor({ state: 'hidden' });
    await page.keyboard.press('Escape');
    await settle(page);
    assert.equal((await renderedText(flow)).paths.some(([stroke]) => stroke === 'blue'), false);
    assert.equal(await readFile(disk, 'utf8'), savedWire);

    await openDial();
    await pointerAt('Underline');
    await command('Close tab').evaluate(control => control.click());
    await dial.waitFor({ state: 'hidden' });
    await flow.waitFor({ state: 'hidden' });
    await flint.locator('.tree button').filter({ hasText: loneStrokeFile }).click();
    await flow.waitFor();
    // Tighten only the test's native Text line height to discriminate the
    // final-stroke rule even when Classic normally has ample half-leading.
    await flow.evaluate(node => { node.style.lineHeight = '1.15'; });
    await flint.evaluate(win => { win.style.width = (win.offsetWidth - 8) + 'px'; });
    await settle(page);
    const loneBefore = await renderedText(flow);
    assert.equal(loneBefore.paths.every(([stroke]) => stroke === 'blue'), true);
    assert.match(loneBefore.installedGutter, /^calc/);
    await openDial();
    await pointerAt('Underline');
    const loneOmission = await renderedText(flow);
    assert.deepEqual(loneOmission.paths, []);
    assert.equal(loneOmission.installedGutter, '1.15');
    await page.keyboard.press('Escape');
    await dial.waitFor({ state: 'hidden' });
    await settle(page);
    assert.deepEqual(await renderedText(flow), loneBefore);
    assert.deepEqual(errors, []);
    await saveEvidence('stock.json', {
      browser: browser.version(), reducedMotion: true,
      placement: { preferredInputs, preferred, compactInputs, compact, clearance, tightInputs, fallback },
      familyA: { held, capturedHead, authored, omittedItalic, bold, omittedBold, omittedUnderline, redOnly, previewAdded,
        pointerAndKeyboardEntry: true, cancelledWithoutRequests: true, redoSurvivedCancellation: true, manualSaveAndReopen: true, freshRedOnly, freshClear },
      familyB: { firstBefore, peerBefore, peerIsolation: true, resizeWithdrawal: true,
        nativeCompositionAndTyping: true, closed, sourceHandoff: true, competingDrawerWithdrawal: true,
        narrowFallback: true, scrollWithdrawal: true, independentUndo: true, retiredTab: true,
        interruptedPreview: true, loneBefore, loneOmission },
      pagesWithoutErrors: true,
    });
    console.log('Stock Annotation Dial contextual authoring and coherence controls passed.');
  }
} finally {
  await browser?.close();
  server?.kill();
  if (server && server.exitCode === null && server.signalCode === null) await once(server, 'exit');
  await rm(root, { recursive: true, force: true });
}
