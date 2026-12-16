/** Reuse the stock browser fixture pattern and run the approved Viewport I concerns.
 * Glossary: [Witness](../../../ontology/glossary.md#term-witness) is the observed browser result.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const { outputFiles } = await build({ entryPoints: [fileURLToPath(new URL('./journey.mjs', import.meta.url))],
  bundle: true, format: 'esm', write: false });
const html = await readFile(new URL('../../mutable/index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../../mutable/style.css', import.meta.url), 'utf8');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1140, height: 570 } });
  const faults = [];
  page.on('pageerror', error => faults.push(error.message));
  await page.route('http://127.0.0.1:33768/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ body: html, contentType: 'text/html' });
    if (path === '/app.js') return route.fulfill({ body: outputFiles[0].text, contentType: 'text/javascript' });
    if (path === '/style.css') return route.fulfill({ body: css, contentType: 'text/css' });
    return route.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://127.0.0.1:33768');
  await page.evaluate(async () => {
    window.fixture = await import('/app.js');
    await window.fixture.setup();
  });
  const settle = () => page.evaluate(async () => {
    for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
  });
  const pane = () => page.locator('.folio:visible').last();
  const ids = locator => locator.locator('[data-block]').evaluateAll(rows => rows.map(row => row.dataset.block));
  const native = (key, block) => page.evaluate(([key, block]) => window.fixture.readNative(key, block), [key, block]);
  const scrollTo = async (locator, top) => {
    await locator.evaluate((node, top) => { node.scrollTop = top; }, top);
    await settle();
  };
  const samples = [];
  for (const size of [64, 128]) {
    await page.evaluate(size => window.fixture.openFixture('size' + size + '.ink', size), size);
    await settle();
    const presented = pane();
    const initial = await ids(presented);
    const changes = await presented.evaluateHandle(root => {
      const added = new Set(), removed = new Set();
      function record(records) {
        for (const change of records) {
          if (change.type !== 'childList') continue;
          for (const [nodes, visited] of [[change.addedNodes, added], [change.removedNodes, removed]])
            for (const node of nodes) if (node instanceof HTMLElement && node.dataset.block) visited.add(node);
        }
      }
      const observer = new MutationObserver(record);
      observer.observe(root, { childList: true, subtree: true });
      return { finish() {
        record(observer.takeRecords());
        observer.disconnect();
        return { attached: [...added].filter(node => !removed.has(node)).length,
          detached: [...removed].filter(node => !added.has(node)).length,
          transientOrMoved: [...added].filter(node => removed.has(node)).length };
      } };
    });
    const box = await presented.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 760);
    await page.waitForFunction(() => [...document.querySelectorAll('.folio')]
      .filter(node => node.clientHeight).at(-1).scrollTop > 700);
    await settle();
    const after = await ids(presented);
    const observed = await changes.evaluate(probe => probe.finish());
    await changes.dispose();
    samples.push({ size, initial, after, hoisted: after.filter(id => !initial.includes(id)).length,
      unhoisted: initial.filter(id => !after.includes(id)).length, observed });
  }
  console.log(JSON.stringify({ browser: browser.version(), demand: samples, faults }, null, 2));
  assert.deepEqual(faults, []);
  assert.ok(samples.every(row => row.initial.length < row.size && row.hoisted > 0 && row.unhoisted > 0),
    'stock scrolling must hoist and unhoist a demand window');
  assert.equal(samples[0].initial.length, samples[1].initial.length);
  assert.equal(samples[0].hoisted, samples[1].hoisted);
  assert.equal(samples[0].unhoisted, samples[1].unhoisted);
  assert.deepEqual(samples[0].observed, samples[1].observed);
  assert.ok(samples.every(row => row.observed.transientOrMoved === 0));

  // Start at a hoisted forward edge without letting focus scroll ahead.
  // Chrome's ordinary ArrowRight must resolve and raise the logical successor.
  const presented = pane();
  const edge = (await ids(presented)).at(-1);
  const successor = 'p' + (Number(edge.slice(1)) + 1);
  assert.equal(await presented.locator('[data-block="' + successor + '"]').count(), 0);
  await presented.locator('[data-block="' + edge + '"] .flow').evaluate(flow => {
    flow.focus({ preventScroll: true });
    const text = flow.lastChild;
    document.getSelection().setBaseAndExtent(text, text.length, text, text.length);
  });
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(id => document.activeElement?.closest('[data-block]')?.dataset.block === id, successor);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.press('Shift+ArrowLeft');
  const directed = await page.evaluate(() => {
    const selection = document.getSelection();
    return { anchor: selection.anchorOffset, head: selection.focusOffset, text: selection.toString() };
  });
  assert.deepEqual(directed, { anchor: 2, head: 0, text: 'Pa' });
  await page.keyboard.insertText('XY');
  const edited = await native('size128.ink', successor);
  assert.equal(edited.text, 'XYragraph ' + successor.slice(1) + ' sample');
  await page.evaluate(id => window.fixture.replay('size128.ink', 'undo', id), successor);
  assert.equal((await native('size128.ink', successor)).text, 'Paragraph ' + successor.slice(1) + ' sample');

  const focused = presented.locator('[data-block="' + successor + '"] .flow');
  const focusHandle = await focused.elementHandle();
  await scrollTo(presented, 60 * 44);
  assert.equal(await focusHandle.evaluate(node => node.isConnected && document.activeElement === node), true);
  const unmounted = 'p90';
  assert.equal(await presented.locator('[data-block="' + unmounted + '"]').count(), 0);
  await page.evaluate(id => window.fixture.nativeEdit('size128.ink', id, 'Headless '), unmounted);
  await scrollTo(presented, 90 * 44);
  assert.equal(await presented.locator('[data-block="' + unmounted + '"] .flow').textContent(), 'Headless Paragraph 90 sample');
  console.log(JSON.stringify({ navigation: { edge, successor, directed, pinned: true, offscreenEdit: unmounted } }, null, 2));

  await page.evaluate(() => window.fixture.openFixture('source.ink', 1));
  await page.evaluate(() => window.fixture.openFixture('receiving.ink', 72, true));
  await settle();
  const receiver = pane();
  const binding = await native('receiving.ink', 'p23');
  const marked = await native('receiving.ink', 'p22');
  await scrollTo(receiver, 23 * 44);
  const echo = receiver.locator('[data-block="p23"] .block-binding-body .flow');
  const mark = receiver.locator('[data-block="p22"] .flow');
  assert.equal(await echo.textContent(), 'Paragraph 0 sample');
  const markedNode = await mark.elementHandle();
  const extentText = node => {
    const ranges = CSS.highlights.get('trial-red');
    return [...(ranges ?? [])].find(range => node.contains(range.startContainer))?.toString();
  };
  assert.equal(await markedNode.evaluate(extentText), 'Paragraph');
  const first = (await page.evaluate(() => window.fixture.echoes())).at(-1);
  assert.ok(first && !first.retired);
  await scrollTo(receiver, 0);
  assert.equal(await markedNode.evaluate(node => node.isConnected), false);
  assert.equal(await markedNode.evaluate(extentText), undefined);
  assert.equal(await echo.count(), 0);
  assert.equal((await page.evaluate(() => window.fixture.echoes())).find(e => e.id === first.id).retired, true);
  assert.deepEqual(await native('receiving.ink', 'p23'), binding);
  assert.deepEqual(await native('receiving.ink', 'p22'), marked);
  await page.evaluate(() => window.fixture.nativeEdit('source.ink', 'p0', 'Originator '));
  assert.equal((await native('source.ink', 'p0')).dirty, true);
  await scrollTo(receiver, 23 * 44);
  assert.equal(await echo.textContent(), 'Originator Paragraph 0 sample');
  assert.equal(await mark.evaluate(extentText), 'Paragraph');
  const next = (await page.evaluate(() => window.fixture.echoes())).at(-1);
  assert.ok(next && next.id !== first.id && !next.retired);
  assert.deepEqual(await native('receiving.ink', 'p23'), binding);
  assert.deepEqual(await native('receiving.ink', 'p22'), marked);
  assert.deepEqual(faults, []);
  console.log(JSON.stringify({ lifetime: { markRetired: true, sourceEditFollowed: true,
    freshEcho: true, receiverRevision: binding.revision, receiverDirty: binding.dirty, faults } }, null, 2));

  // Keep one exact native input row while repeated wheel events open and close
  // an interior gap. Observe removal/addition of the wrapper, even in one task.
  await page.evaluate(() => window.fixture.openFixture('varied.ink', 52, false, true));
  await settle();
  const varied = pane();
  const tall = varied.locator('[data-viewport-row][data-block="p4"] .flow');
  await tall.waitFor();
  const retained = await tall.evaluateHandle(flow => {
    const row = flow.closest('[data-viewport-row]');
    const role = row.parentElement;
    const scroll = flow.closest('.folio');
    flow.focus({ preventScroll: true });
    const first = document.createTreeWalker(flow, NodeFilter.SHOW_TEXT).nextNode();
    document.getSelection().collapse(first, 1);
    scroll.scrollTop += row.getBoundingClientRect().top - scroll.getBoundingClientRect().top - 75;
    let moves = 0, peak = 0, reversal = 0, sawInterior = false, closedInterior = false;
    let minimumHeight = Infinity;
    let previous;
    const observer = new MutationObserver(readMutations);
    observer.observe(role, { childList: true });
    function readMutations(records) {
      for (const change of records)
        if ([...change.addedNodes, ...change.removedNodes].includes(row)) moves++;
    }
    function sample(checkDirection = true) {
      const top = scroll.getBoundingClientRect().top + scroll.clientTop;
      const rows = Array.from(role.querySelectorAll(':scope > [data-viewport-row]'));
      peak = Math.max(peak, rows.length);
      const visible = new Map();
      for (const child of rows) {
        const rect = child.getBoundingClientRect();
        minimumHeight = Math.min(minimumHeight, rect.height);
        if (rect.bottom > top && rect.top < top + scroll.clientHeight) visible.set(child, rect.top - top);
      }
      if (previous && checkDirection) for (const [child, edge] of visible)
        if (previous.has(child)) reversal = Math.max(reversal, edge - previous.get(child));
      previous = visible;
      const gap = row.nextElementSibling;
      const interior = gap?.getAttribute('aria-hidden') === 'true' &&
        !!gap.nextElementSibling?.hasAttribute('data-viewport-row');
      if (interior) sawInterior = true;
      else if (sawInterior) closedInterior = true;
    }
    function caret() {
      const selection = document.getSelection();
      const gap = selection.getRangeAt(0).cloneRange();
      const line = gap.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
      gap.setStart(flow, 0);
      return { offset: gap.toString().length, top: scroll.scrollTop, line,
        content: line + scroll.scrollTop, sameNode: selection.focusNode === first,
        focused: document.activeElement === flow };
    }
    return { sample, caret, placeAtLastVisibleLine() {
      const range = document.createRange();
      range.selectNodeContents(flow);
      const bounds = scroll.getBoundingClientRect();
      const bottom = bounds.top + scroll.clientTop + scroll.clientHeight;
      const lines = Array.from(range.getClientRects()).filter(rect => rect.width > 10);
      const line = lines.filter(rect => rect.top >= bounds.top && rect.bottom <= bottom + 0.25).at(-1);
      if (!line || !lines.some(rect => rect.top >= line.bottom)) throw Error('Need a next line inside the same Block');
      const point = document.caretRangeFromPoint(line.left + 10, (line.top + line.bottom) / 2);
      if (!point || point.startContainer !== first) throw Error('Keyboard seed missed the native Text');
      document.getSelection().collapse(point.startContainer, point.startOffset);
      return caret();
    }, witnessWheel() {
      const selection = document.getSelection();
      // The fixture's shortest sampled row is positive. Allow two partial
      // boundary rows plus the one disjoint input pin outside 180px overscan.
      const bound = Math.ceil((scroll.clientHeight + 360) / minimumHeight) + 3;
      return { peak, bound, reversal, sawInterior, closedInterior, sameCaret: selection.focusNode === first &&
        selection.focusOffset === 1 };
    }, finish() {
      readMutations(observer.takeRecords());
      observer.disconnect();
      return { moves, attached: row.isConnected, sameFocus: document.activeElement === flow };
    } };
  });
  await settle();
  await retained.evaluate(probe => probe.sample());
  const variedBox = await varied.boundingBox();
  await page.mouse.move(variedBox.x + variedBox.width / 2, variedBox.y + variedBox.height / 2);
  for (let turn = 0; turn < 15; turn++) {
    await page.mouse.wheel(0, 164);
    await settle();
    await retained.evaluate(probe => probe.sample());
  }
  await settle();
  await retained.evaluate(probe => probe.sample());
  for (let turn = 0; turn < 15; turn++) {
    await page.mouse.wheel(0, -164);
    await settle();
    await retained.evaluate(probe => probe.sample(false));
  }
  const wheel = await retained.evaluate(probe => probe.witnessWheel());
  const keys = [await retained.evaluate(probe => probe.placeAtLastVisibleLine())];
  for (let turn = 0; turn < 10; turn++) {
    await page.keyboard.press('ArrowDown');
    await settle();
    keys.push(await retained.evaluate(probe => probe.caret()));
  }
  await settle();
  const settledKey = await retained.evaluate(probe => probe.caret());
  const occurrence = { ...wheel, ...await retained.evaluate(probe => probe.finish()) };
  await retained.dispose();
  console.log(JSON.stringify({ retainedOccurrence: occurrence, nativeArrowDown: { keys, settledKey } }, null, 2));
  assert.equal(occurrence.moves, 0, 'viewport demand must not physically move a retained source row');
  assert.ok(occurrence.sawInterior && occurrence.closedInterior && occurrence.attached &&
    occurrence.sameFocus && occurrence.sameCaret);
  assert.ok(occurrence.reversal <= 2 && occurrence.peak <= occurrence.bound);
  assert.ok(keys.every(key => key.sameNode && key.focused));
  assert.ok(keys.slice(1).every((key, index) => key.offset > keys[index].offset &&
    key.content > keys[index].content && key.line < variedBox.height));
  assert.ok(keys.at(-1).top > keys[0].top);
  assert.deepEqual(settledKey, keys.at(-1));

  // Idle geometry already includes the actual growth by the time it is
  // measured. The visible row must be put back once, with no delayed replay.
  await tall.evaluate(flow => {
    const row = flow.closest('[data-viewport-row]');
    const scroll = flow.closest('.folio');
    scroll.scrollTop += row.getBoundingClientRect().top - scroll.getBoundingClientRect().top + 18;
  });
  await settle();
  const idle = await tall.evaluateHandle(flow => {
    const row = flow.closest('[data-viewport-row]');
    const pane = flow.closest('.folio');
    const previous = pane.querySelector('[data-viewport-row][data-block="p3"]');
    if (!previous) throw Error('Need a mounted preceding row for the idle witness');
    return { sample() {
      return { edge: row.getBoundingClientRect().top - pane.getBoundingClientRect().top,
        top: pane.scrollTop, precedingHeight: previous.getBoundingClientRect().height,
        sameAnchor: pane.querySelector('[data-viewport-row][data-block="p4"]') === row };
    } };
  });
  const beforeIdle = await idle.evaluate(probe => probe.sample());
  const liveIdle = await idle.evaluate(probe => {
    window.fixture.nativeEdit('varied.ink', 'p3', 'Added line one\nAdded line two\nAdded line three\n');
    return probe.sample();
  });
  await settle();
  await settle();
  const afterIdle = await idle.evaluate(probe => probe.sample());
  await settle();
  const settledIdle = await idle.evaluate(probe => probe.sample());
  await idle.dispose();
  console.log(JSON.stringify({ idleAnchor: { beforeIdle, liveIdle, afterIdle, settledIdle } }, null, 2));
  assert.ok(liveIdle.precedingHeight - beforeIdle.precedingHeight > 20);
  assert.ok(afterIdle.sameAnchor && Math.abs(afterIdle.edge - beforeIdle.edge) <= 2);
  assert.ok(Math.abs(afterIdle.top - liveIdle.top - (liveIdle.edge - beforeIdle.edge)) <= 2);
  assert.deepEqual(settledIdle, afterIdle);
} finally {
  await browser.close();
}
