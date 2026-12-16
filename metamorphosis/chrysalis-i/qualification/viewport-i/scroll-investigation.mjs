/** Collect short Flint scroll traces against a disposable copy of the bundled
 * Michelangelo letter. All source probes modify only the test browser response.
 *
 * Glossary
 * [Viewport](../../../ontology/glossary.md#term-viewport) — the native folio scrollport.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — one mounted row or Text.
 * [Witness](../../../ontology/glossary.md#term-witness) — an observation at a pinned executable.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { copyFile, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const buildFile = new URL('../../mutable/build.mjs', import.meta.url);
const specimen = new URL('../../../verification/emergence-ib/specimens/michelangelo-primary/native.ink', import.meta.url);
const filename = 'Michelangelo letter.ink';
const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const scratch = await mkdtemp(path.join(tmpdir(), 'flint-scroll-investigation-'));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const modes = process.argv.slice(2);
const qualify = modes.length === 1 && modes[0] === '--qualify';
const runs = qualify ? ['stock'] : modes.length ? modes : ['stock', 'observed', 'no-write', 'preserve-tail'];
assert.ok(runs.every(mode => ['stock', 'observed', 'no-write', 'preserve-tail'].includes(mode)));

/** Run the existing stock build with its output redirected outside the checkout. */
async function buildStockAssets() {
  const stock = await readFile(buildFile, 'utf8');
  assert.ok(stock.includes("out = root + 'dist/mutable/'"));
  const assets = path.join(scratch, 'assets') + '/';
  const source = stock.replaceAll('import.meta.url', JSON.stringify(buildFile.href))
    .replace("out = root + 'dist/mutable/'", 'out = ' + JSON.stringify(assets));
  const result = spawnSync(process.execPath, ['--input-type=module', '-'], {
    cwd: root, input: source, encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  return assets;
}

/** Edit the delivered JavaScript only for named viewport and caret breakpoints.
 * Each replacement identifies one emitted decision site and fails on drift. */
function instrumentBundle(stock, mode) {
  if (mode === 'stock') return stock;
  let source = stock;
  function replace(needle, replacement) {
    assert.equal(source.split(needle).length, 2, needle);
    source = source.replace(needle, replacement);
  }
  const applied = mode !== 'no-write';
  replace('work.framesFlushed++;', 'work.framesFlushed++; globalThis.scrollInvestigation.cadence++;');
  replace('const before = extents.offset(anchor);', `const before = extents.offset(anchor);
    const traced = globalThis.scrollInvestigation;
    const changes = traced.owns(scroll) ? [] : undefined;`);
  replace('extents.measure(index, height2);', `changes?.push([index, extents.offset(index + 1) - extents.offset(index), height2]);
      extents.measure(index, height2);`);
  replace('    frame.enqueue("layout", reconcileKey, () => {\n      reconcileWindow();\n      if (correction && Math.abs(scroll.scrollTop - scrollTop) < 1) scroll.scrollTop = scrollTop + correction;\n    });', `    traced.record(scroll, 'measure', { scrollTop, visibleStart, anchor, before, after: extents.offset(anchor), correction,
      start, window: [windowStart, windowEnd], changes,
      pins: [...new Set([...inputPins, requested, readingPosition])].map(key => ordinals.get(key)).filter(n => n !== undefined) });
    frame.enqueue("layout", reconcileKey, () => {
      const watched = traced.owns(scroll);
      if (watched) traced.record(scroll, 'layout-before', { snapshot: traced.snapshot(), measuredTop: scrollTop, correction });
      reconcileWindow();
      const eligible = !!correction && Math.abs(scroll.scrollTop - scrollTop) < 1;
      if (watched) traced.record(scroll, 'reconciled', { snapshot: traced.snapshot(), eligible });
      if (eligible && ${applied}) scroll.scrollTop = scrollTop + correction;
      if (watched && correction) traced.record(scroll, 'correction', { amount: correction,
        disposition: eligible ? ${JSON.stringify(applied ? 'applied' : 'suppressed')} : 'guard-refused',
        snapshot: traced.snapshot() });
    });`);
  replace('resize.observe(row.element);', `resize.observe(row.element);
          globalThis.scrollInvestigation.record(scroll, 'mount', { ordinal: index });`);
  replace('    mounted.delete(key);\n    measurements.delete(key);', `    globalThis.scrollInvestigation.record(scroll, 'unmount', { ordinal: ordinals.get(key) });
    mounted.delete(key);
    measurements.delete(key);`);
  replace('      if (node.parentNode !== flow || node.nextSibling !== before) {\n        if (node.isConnected', `      if (node.parentNode !== flow || node.nextSibling !== before) {
        const tracer = globalThis.scrollInvestigation;
        const carriesCaret = tracer.owns(scroll) && node.contains(doc.activeElement);
        if (carriesCaret) tracer.record(scroll, 'focused-move-before', {
          ordinal: ordinals.get(node.dataset.viewportRow), snapshot: tracer.snapshot(),
          method: node.isConnected && flow.isConnected && typeof flow.moveBefore === 'function' ? 'moveBefore' : 'insertBefore'
        });
        if (node.isConnected`);
  replace('        else flow.insertBefore(node, before);\n      }\n      before = node;', `        else flow.insertBefore(node, before);
        if (carriesCaret) tracer.record(scroll, 'focused-move-after', {
          ordinal: ordinals.get(node.dataset.viewportRow), snapshot: tracer.snapshot()
        });
      }
      before = node;`);
  if (mode === 'preserve-tail') {
    // Keep the existing terminal spacer in its slot when a leading gap appears.
    // This only discriminates the reorder mechanism in this fixture.
    replace('let preceding = 0, gapCount = 0;', 'let preceding = 0, gapCount = 0;\n    const usedSpacers = new Set();');
    replace('const spacer = spacers[gapCount] ?? doc.createElement("div");\n      if (!spacers[gapCount]) {\n        spacer.setAttribute("aria-hidden", "true");\n        spacers.push(spacer);\n      }\n      gapCount++;', `const slot = end === children.length ? 0 : ++gapCount;
      const spacer = spacers[slot] ?? doc.createElement("div");
      spacer.setAttribute('aria-hidden', 'true');
      spacers[slot] = spacer;
      usedSpacers.add(spacer);`);
    replace('for (const spare of spacers.splice(gapCount)) spare.remove();',
      'for (const spare of spacers) if (spare && !usedSpacers.has(spare)) spare.remove();');
  }
  replace('      if (height2 > 0) measurements.set(key, height2);', `      if (height2 > 0) {
        measurements.set(key, height2);
        globalThis.scrollInvestigation.record(scroll, 'resize', { ordinal: ordinals.get(key), height: height2 });
      }`);
  replace('scrollport.scrollTop += scrollBy;', `globalThis.scrollInvestigation.record(scrollport, 'caret-scroll', { top: scrollport.scrollTop, delta: scrollBy });
      scrollport.scrollTop += scrollBy;`);
  replace('surface.scrollIntoView({ block: "nearest" });', `globalThis.scrollInvestigation.record(scrollport, 'caret-reveal-empty', {});
        surface.scrollIntoView({ block: "nearest" });`);
  replace('      requested = key;\n      reconcileWindow();', `      globalThis.scrollInvestigation.record(scroll, 'explicit-reveal', { ordinal: ordinals.get(key) });
      requested = key;
      reconcileWindow();`);
  return source;
}

/** Keep viewport-local input and frame samples for one short capture.
 * Coordinates are CSS pixels from the pane; caret offsets are live UTF-16 units. */
function installCapture() {
  let pane, order, events, start, controller, handle, dropped;
  const cap = 2000;
  const round = value => Math.round(value * 100) / 100;
  const ordinal = node => {
    const element = node?.nodeType === 1 ? node : node?.parentElement;
    const key = element?.closest('[data-viewport-row]')?.dataset.viewportRow;
    return key ? order.get(JSON.parse(key)[1]) : undefined;
  };
  function snapshot() {
    const bounds = pane.getBoundingClientRect();
    const top = bounds.top + pane.clientTop, bottom = top + pane.clientHeight;
    const role = pane.querySelector('[data-block-viewport]');
    const rows = [], gaps = [];
    for (const child of role.children) {
      if (!child.dataset.viewportRow) { gaps.push(round(parseFloat(child.style.height))); continue; }
      const rect = child.getBoundingClientRect();
      rows.push([ordinal(child), round(rect.top - top), round(rect.height)]);
    }
    const first = rows.find(([, y, height]) => y < bottom - top && y + height > 0);
    const selected = document.getSelection(), node = selected?.focusNode;
    const text = node?.parentElement?.closest('.flow');
    let caret;
    if (node && text && pane.contains(text)) {
      const marker = document.createRange();
      marker.setStart(node, selected.focusOffset);
      marker.collapse(true);
      const caretTop = marker.getBoundingClientRect().top;
      marker.setStart(text, 0);
      caret = [ordinal(text), marker.toString().length, round(caretTop - top), ordinal(document.activeElement)];
    }
    return { top: round(pane.scrollTop), height: pane.scrollHeight, client: pane.clientHeight,
      roleTop: round(role.getBoundingClientRect().top - top), first, rows, gaps, caret };
  }
  const probe = {
    cadence: 0,
    owns(scroll) { return !!events && scroll === pane; },
    snapshot,
    record(scroll, kind, detail) {
      if (!probe.owns(scroll)) return;
      if (events.length >= cap) { dropped++; return; }
      events.push({ ms: round(performance.now() - start), frame: probe.cadence, kind, ...detail });
    },
    start(ids) {
      pane = document.querySelector('.folio');
      order = new Map(ids.map((id, index) => [id, index]));
      events = [];
      start = performance.now();
      dropped = 0;
      controller = new AbortController();
      for (const kind of ['wheel', 'keydown', 'scroll', 'focusin', 'scrollend']) {
        pane.addEventListener(kind, event => probe.record(pane, kind, {
          dy: event.deltaY, key: event.key, trusted: event.isTrusted,
          ...(kind === 'focusin' ? { target: ordinal(event.target) } : {}),
          ...(['scroll', 'keydown', 'scrollend'].includes(kind) ? { snapshot: snapshot() } : {}),
        }), { passive: true, capture: true, signal: controller.signal });
      }
      function sample() {
        probe.record(pane, 'paint-sample', { snapshot: snapshot() });
        if (events.length < cap) handle = requestAnimationFrame(sample);
      }
      sample();
    },
    stop() {
      controller.abort();
      cancelAnimationFrame(handle);
      const result = { events, dropped };
      events = undefined;
      return result;
    },
  };
  globalThis.scrollInvestigation = probe;
}

/** Focus a real native caret near the lower visible edge of the main paragraph.
 * Seed geometry before recording. No authored edit or custom key handler. */
async function placeCaret(page, blockId, keyEdge) {
  return page.locator(`[data-block="${blockId}"] .flow`).evaluate(async (flow, edge) => {
    const pane = flow.closest('.folio');
    flow.focus({ preventScroll: true });
    // Same seed coordinate in both arms. At these offsets the preceding rows
    // are still mounted, so viewport reconciliation cannot change our seed.
    pane.scrollTop = edge ? 68 : 106;
    for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
    const bounds = pane.getBoundingClientRect();
    const bottom = bounds.top + pane.clientTop + pane.clientHeight;
    const range = document.createRange();
    range.selectNodeContents(flow);
    const lines = [...range.getClientRects()];
    const line = edge
      ? lines.filter(rect => rect.top > bounds.top && rect.bottom <= bottom + 0.25 && rect.width > 10).at(-1)
      : lines.find(rect => rect.top > bounds.top && rect.bottom < bottom && rect.width > 10);
    if (!line) throw Error('No visible line of the original paragraph');
    const point = document.caretRangeFromPoint(line.left + 10, (line.top + line.bottom) / 2);
    if (!point || !flow.contains(point.startContainer)) throw Error('Native caret missed its source paragraph');
    document.getSelection().collapse(point.startContainer, point.startOffset);
    return { lineTop: line.top - bounds.top, lineBottom: line.bottom - bounds.top,
      paneHeight: pane.clientHeight, moreInBlock: lines.some(rect => rect.top > line.top + 2) };
  }, keyEdge);
}

/** Run the two reported entry paths with disposable Chromium input. A stock
 * server process owns only the copied Cabinet and its temporary settings. */
async function runBrowser(browser, assets, stock, mode, input, ids, paragraph) {
  const location = path.join(scratch, mode + '-' + input);
  const cabinet = path.join(location, 'Cabinet');
  await mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  await copyFile(specimen, path.join(cabinet, filename));
  const pageErrors = [], serverMessages = [];
  const server = spawn(process.execPath, ['--experimental-strip-types', 'mutable/server.mjs', '--cabinet', cabinet], {
    cwd: root, env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(location, 'settings') },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stderr.on('data', bytes => serverMessages.push(bytes.toString()));
  const lines = createInterface({ input: server.stdout });
  let page;
  try {
    const [line] = await once(lines, 'line');
    const url = line.match(/http:\/\/\S+/)?.[0];
    assert.ok(url);
    page = await browser.newPage({ viewport: { width: 1350, height: 690 } });
    page.on('pageerror', error => pageErrors.push(error.message));
    const delivered = instrumentBundle(stock, mode);
    // The stock server admits the Document and serves the session. Use only the
    // isolated stock build's static assets in this browser, never the live demo's dist.
    await page.route(new URL(url).origin + '/**', async route => {
      const pathname = new URL(route.request().url()).pathname;
      if (route.request().method() !== 'GET') return route.continue();
      if (pathname === '/app.js') return route.fulfill({ contentType: 'text/javascript', body: delivered });
      if (pathname === '/' || /\.(css|png)$/.test(pathname)) {
        const asset = pathname === '/' ? 'index.html' : path.basename(pathname);
        return route.fulfill({ path: path.join(assets, asset) });
      }
      return route.continue();
    });
    await page.addInitScript(installCapture);
    await page.goto(url);
    await page.getByRole('button', { name: /Michelangelo letter\.ink/ }).click();
    const pane = page.locator('.folio');
    await pane.locator(`[data-block="${paragraph}"] .flow`).waitFor();
    const origin = await placeCaret(page, paragraph, input === 'arrow');
    await page.evaluate(ids => globalThis.scrollInvestigation.start(ids), ids);
    const box = await pane.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    for (const delta of [48, 68, 88, 115, 112, 84, 60, 40, 24, 16]) {
      if (input === 'wheel') await page.mouse.wheel(0, delta);
      else await page.keyboard.press('ArrowDown');
      await page.evaluate(() => new Promise(requestAnimationFrame));
    }
    await page.evaluate(async () => {
      for (let i = 0; i < 12; i++) await new Promise(requestAnimationFrame);
    });
    const trace = await page.evaluate(() => globalThis.scrollInvestigation.stop());
    assert.equal(trace.dropped, 0);
    assert.equal(trace.events[0].snapshot.top, input === 'arrow' ? 68 : 106, 'same starting scroll coordinate');
    assert.equal(origin.moreInBlock, true, 'the seed caret must have more text below it in this Block');
    assert.equal(digest(await readFile(path.join(cabinet, filename))), digest(await readFile(specimen)));
    return { mode, input, origin, pageErrors, serverMessages, ...trace };
  } finally {
    await page?.close();
    lines.close();
    if (server.exitCode === null) {
      const exit = once(server, 'exit');
      server.kill();
      await exit;
    }
  }
}

/** Check paint observations from the unchanged stock executable. Adjacent
 * samples compare only shared visible rows in pane-relative CSS pixels. */
function qualifyStockReading(result) {
  assert.deepEqual(result.pageErrors, []);
  const frames = result.events.filter(event => event.kind === 'paint-sample').map(event => event.snapshot);
  const first = frames[0], last = frames.at(-1);
  assert.ok(first && last && last.top > first.top + 150, 'the reported input must advance the reading edge');
  assert.ok(frames.every(frame => frame.caret?.[0] === 4 && frame.caret[3] === 4));
  let backwardsEdge = 0;
  for (let i = 1; i < frames.length; i++) {
    const previous = frames[i - 1], current = frames[i];
    assert.ok(current.caret[1] >= previous.caret[1], 'native caret must never reverse within Block 4');
    const visible = new Map(previous.rows.filter(([, y, height]) => y < previous.client && y + height > 0));
    for (const [ordinal, y, height] of current.rows) {
      if (visible.has(ordinal) && y < current.client && y + height > 0)
        backwardsEdge = Math.max(backwardsEdge, y - visible.get(ordinal));
    }
  }
  assert.ok(backwardsEdge <= 2);
  if (result.input === 'wheel') assert.ok(frames.every(frame => frame.caret[1] === first.caret[1]));
  else assert.ok(last.caret[1] > first.caret[1] && last.caret[2] < last.client);
  for (const sample of frames.slice(-6)) assert.deepEqual(sample, last, 'the reading edge and caret must settle');
  return { firstTop: first.top, lastTop: last.top, firstCaret: first.caret[1], lastCaret: last.caret[1],
    backwardsEdge, peakRows: Math.max(...frames.map(frame => frame.rows.length)) };
}

let browser;
try {
  const assets = await buildStockAssets();
  const stock = await readFile(path.join(assets, 'app.js'), 'utf8');
  const bytes = await readFile(specimen);
  const document = JSON.parse(bytes);
  const ids = document.relations.filter(r => r.subject === document.root && r.kind === 'owned')
    .sort((a, b) => a.order - b.order).map(r => r.object.id);
  const paragraph = ids[4];
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const results = [];
  for (const mode of runs) for (const input of ['wheel', 'arrow'])
    results.push(await runBrowser(browser, assets, stock, mode, input, ids, paragraph));
  if (qualify) for (const result of results) result.qualification = qualifyStockReading(result);
  console.log(JSON.stringify({ browser: browser.version(), node: process.version, device: 'synthetic Chromium input',
    viewport: { width: 1350, height: 690 }, assetSha256: digest(stock), specimenSha256: digest(bytes),
    paragraphOrdinal: 4, results }, null, 2));
} finally {
  await browser?.close();
  await rm(scratch, { recursive: true, force: true });
}
