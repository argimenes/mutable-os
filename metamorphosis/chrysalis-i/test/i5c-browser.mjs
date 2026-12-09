/** Drive the same qualification page a human opens. Compare its SVG with fresh Chromium
 * Range measurements; compare the change in cumulative port counters after frames settle.
 * The unrelated-data control opens a second isolated Document and repeats the operation.
 *
 * Glossary
 * [Coherence](../../ontology/glossary.md#term-publication) — consumers observe a fully installed generation.
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — measured work for fixed visible data as unmounted data grows.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one visual presentation and its local resources.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { inspectSharedFrameCadence } from './i5c-browser-cadence.mjs';
import { exerciseRendererLifetimes } from './i5c-browser-lifetimes.mjs';
import { inspectProofGeometry } from './i5c-browser-oracle.mjs';

const { chromium } = createRequire(new URL('../../../atlas-viewer/package.json', import.meta.url))(
  'playwright-core',
);
const packageRoot = fileURLToPath(new URL('../', import.meta.url));
const directory = await mkdtemp(path.join(tmpdir(), 'chrysalis-geometry-'));
const server = spawn(process.execPath, ['host/server.mjs', directory], {
  cwd: packageRoot,
  env: { ...process.env, CHRYSALIS_PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
let browser;
/** Wait for geometry, font observation and bounded lane convergence. Three identical
 * readings on separate frames distinguish quiescence from merely requesting a callback. */
async function drain(page) {
  return page.evaluate(async () => {
    const lab = await (await import('/geometry-lab.js')).laboratory;
    await document.fonts.ready;
    let previous = '',
      stable = 0;
    for (let frame = 0; frame < 30; frame++) {
      await new Promise(requestAnimationFrame);
      const counts = Object.fromEntries([...lab.ports].map(([id, port]) => [id, port.metrics()]));
      const state = JSON.stringify(counts);
      stable = state === previous ? stable + 1 : 0;
      if (stable === 3) return counts;
      previous = state;
    }
    throw Error('Occurrence cadence failed to become quiescent');
  });
}
const difference = (after, before) =>
  Object.fromEntries(Object.keys(after).map((key) => [key, after[key] - before[key]]));
async function browserOracle(page, id) {
  const sample = await page.evaluate(inspectProofGeometry, { mountId: id });
  assert.deepEqual(
    sample.failures,
    [],
    id + ' differs from fresh Chromium layout: ' + JSON.stringify(sample.failures.slice(0, 3)),
  );
  assert(sample.compared + sample.points > 0, 'Missing ' + id + ' drawing');
  delete sample.failures;
  return sample;
}
/** Fail a missing cadence callback explicitly, then let the outer cleanup close Chrome.
 * The deadline is a harness guard. Only native frame counts establish bounded work. */
async function runBrowserProbe(page, probe) {
  let timer;
  try {
    return await Promise.race([
      page.evaluate(probe),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error('Browser probe timed out: ' + probe.name)), 20000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
async function openLab(url, unrelated) {
  const page = await browser.newPage({ viewport: { width: 1460, height: 1050 } });
  await page.goto(url + '/geometry-lab?unrelated=' + unrelated);
  await page.evaluate(async () => {
    await (
      await import('/geometry-lab.js')
    ).laboratory;
    document.querySelector('details').open = true;
  });
  const counts = await drain(page);
  assert(
    counts.first && counts.second && counts.excerpt,
    'Expected ordinary live and detached inspection ports',
  );
  return page;
}
async function measureLocalInsert(page) {
  const before = await drain(page);
  await page.evaluate(async () => {
    const lab = await (await import('/geometry-lab.js')).laboratory;
    const editor = lab.resource.editor(lab.resource.first);
    editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'Ink. ' }, editor.revision);
  });
  const after = await drain(page);
  assert.deepEqual(after.excerpt, before.excerpt);
  return {
    first: difference(after.first, before.first),
    second: difference(after.second, before.second),
  };
}
try {
  const [bytes] = await once(server.stdout, 'data');
  const url = String(bytes).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
  assert(url, 'Missing local desktop URL');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await openLab(url, 0);
  const report = { browser: browser.version(), node: process.version, geometry: [] };
  for (const id of ['first', 'second', 'excerpt', 'other', 'empty'])
    report.geometry.push(await browserOracle(page, id));
  assert(report.geometry[0].wrapped > 0 && report.geometry[0].bidi === 1);
  assert(report.geometry.find((sample) => sample.mountId === 'excerpt').clipped > 0);
  if (process.env.I5C_SCREENSHOT) {
    await page.locator('#inspect').click();
    await page.screenshot({ path: process.env.I5C_SCREENSHOT, fullPage: true });
  }
  const temporalPage = await openLab(url, 0);
  report.temporal = await runBrowserProbe(temporalPage, inspectSharedFrameCadence);
  await temporalPage.close();
  const lifecyclePage = await openLab(url, 0);
  report.lifetimes = await runBrowserProbe(lifecyclePage, exerciseRendererLifetimes);
  await lifecyclePage.close();
  const shared = await drain(page);
  assert(shared.first.cacheHits > 0);
  const readControl = await measureLocalInsert(page);
  await browserOracle(page, 'first');
  const large = await openLab(url, 256);
  const readLarge = await measureLocalInsert(large);
  assert.deepEqual(
    readControl,
    readLarge,
    'Adding 256 unrelated annotated Blocks changed visible edit work',
  );
  await large.close();
  report.localInsert = { unrelatedBlocks: [0, 256], ...readControl };

  let before = await drain(page);
  await page.evaluate(async () => {
    const lab = await (await import('/geometry-lab.js')).laboratory;
    lab.setStroke('#315b61');
    lab.setStroke('#994120');
    lab.setStroke('#813620');
  });
  let after = await drain(page);
  const paint = difference(after.first, before.first);
  assert.equal(paint.framesScheduled, 1);
  assert.equal(paint.measurementPasses, 0);
  assert.equal(paint.layoutReads, 0);
  assert(paint.rendererUpdates > 0);
  assert.equal(paint.svgCreated, 0);
  assert.equal(paint.svgRemoved, 0);
  assert(paint.svgUpdated > 0);
  report.paintOnly = paint;

  before = after;
  await page.evaluate(async () => {
    const lab = await (await import('/geometry-lab.js')).laboratory;
    lab.setSize(25);
    lab.setSize(23);
    lab.setWidth(280);
    lab.setWidth(245);
  });
  after = await drain(page);
  assert.deepEqual(
    after.second,
    before.second,
    'A sibling occurrence remeasured on a local override',
  );
  const resize = difference(after.first, before.first);
  assert(resize.measurementPasses > 0 && resize.measurementPasses < 5);
  report.resize = resize;
  await browserOracle(page, 'first');

  before = after;
  await page.evaluate(() => {
    const h = document.getElementById('first');
    h.style.transformOrigin = '0 0';
    h.style.transform = 'translate(7px,6px) scale(1.12)';
    window.scrollBy(0, 125);
  });
  after = await drain(page);
  report.transformed = difference(after.first, before.first);
  assert.equal(report.transformed.measurementPasses, 0);
  assert.equal(report.transformed.layoutReads, 0);
  await browserOracle(page, 'first');

  // Non-Latin text and wrapped extents survive replay, cold refresh and native input.
  const native = page.locator('#second .flow');
  const beforeNative = await native.textContent();
  await native.focus();
  await page.keyboard.press('Control+Home');
  await page.keyboard.type('X');
  await drain(page);
  const content = await page.evaluate(async () => {
    const lab = await (await import('/geometry-lab.js')).laboratory;
    return {
      source: lab.resource.editor(lab.resource.first).read(),
      a: document.querySelector('#first .flow').textContent,
      b: document.querySelector('#second .flow').textContent,
      saved: lab.excerpt.text,
    };
  });
  assert.equal(content.source.length, beforeNative.length + 1);
  assert(content.source.includes('X'));
  assert.equal(content.source, content.a);
  assert.equal(content.source, content.b);
  assert(!content.saved.startsWith('X'));
  await page.locator('#undo').click();
  await drain(page);
  assert.equal(await native.textContent(), beforeNative);
  await page.locator('#redo').click();
  await drain(page);
  assert.equal(await native.textContent(), content.source);
  await browserOracle(page, 'second');
  await page.locator('#retire').click();
  await drain(page);
  assert.equal(await page.locator('#first g[data-property="5"]').count(), 0);
  assert.equal(await page.locator('#excerpt g[data-property="p5"]').count(), 1);
  await page.locator('#undo').click();
  await drain(page);
  assert.equal(await page.locator('#first g[data-property="5"]').count(), 1);
  await page.evaluate(async () => {
    const lab = await (await import('/geometry-lab.js')).laboratory;
    await lab.refreshExcerpt();
  });
  await drain(page);
  await browserOracle(page, 'excerpt');
  report.detached = await page.evaluate(async () => {
    const lab = await (await import('/geometry-lab.js')).laboratory;
    return { edition: lab.editionRevision, keyedReads: lab.sourceRowsRead };
  });

  console.log(JSON.stringify(report, null, 2));
} finally {
  if (browser) await browser.close();
  const done = once(server, 'exit');
  server.kill();
  await done;
  await rm(directory, { recursive: true, force: true });
}
