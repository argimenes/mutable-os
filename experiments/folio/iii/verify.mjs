/**
 * Exercise the semantic reader through Chrome in an isolated vault.
 * The journey combines Scry binding, leaf swaps, clipped thread paths, transient navigation, Flint work counters and native save/relocation.
 * Report observations only after the individual assertions pass.
 *
 * Glossary
 * [Scry](../../../metamorphosis/ontology/glossary.md#term-scry) — The panel that searches entities and publication text from a captured selection and binds selected mentions.
 * [Thread](../../../metamorphosis/ontology/glossary.md#term-thread) — A transient SVG connector between mounted endpoints of a logical relationship.
 * [Snapshot counter](../../../metamorphosis/ontology/glossary.md#term-snapshot-counter) — The number of full document snapshots observed during the typing workload.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve as startPublicationStudyServer } from './serve.mjs';
const evidence = fileURLToPath(new URL('./evidence/', import.meta.url));
const vault = await mkdtemp(path.join(tmpdir(), 'folio-semantic-'));
const server = process.env.FOLIO_TEST_URL
  ? {
      url: process.env.FOLIO_TEST_URL,
      close: async () => {},
    }
  : await startPublicationStudyServer({
      port: 0,
      vault,
    });
const browser = await chromium.launch(
  process.env.CHROME_BIN
    ? {
        executablePath: process.env.CHROME_BIN,
      }
    : {
        channel: 'chrome',
      },
);
const page = await browser.newPage({
  viewport: {
    width: 1536,
    height: 960,
  },
});
const errors = [];
const requests = [];
page.setDefaultTimeout(15000);
page.on('pageerror', (e) => {
  errors.push(e.message);
  console.error(e.message);
});
page.on('request', (r) => {
  if (r.url().includes('/api/')) {
    requests.push(new URL(r.url()).pathname);
  }
});
page.on('dialog', (d) => d.accept());
const observations = {
  browser: browser.version(),
};
const findButtonByName = (name) =>
  page.getByRole('button', {
    name,
    exact: true,
  });
const waitForReaderCondition = (f, arg) =>
  page.waitForFunction(f, arg, {
    timeout: 25000,
  });
const waitForTwoAnimationFrames = () =>
  page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
/**
 * Record elapsed driver milliseconds for the named journey step while awaiting its actual completion.
 */
async function measureJourneyStep(name, work) {
  const start = performance.now();
  await work();
  await waitForTwoAnimationFrames();
  observations[name] = Math.round(performance.now() - start);
}
/**
 * Navigate to a native filename and wait for the edition III reader’s instrumentation to become ready.
 */
async function openAndAwaitPublication(file) {
  await page.goto(server.url + '?file=' + file, {
    waitUntil: 'commit',
  });
  await page.waitForFunction(() => window.folioIII?.metrics.openMs, undefined, {
    timeout: 120000,
  });
}
/**
 * Select matching rendered text in the composed page for the next annotation or Scry operation.
 */
async function selectTerm(term) {
  await page.evaluate((term) => {
    for (const s of document.querySelectorAll('.folio-ink > span')) {
      const at = s.textContent.indexOf(term);
      if (at < 0) {
        continue;
      }
      const r = document.createRange();
      r.setStart(s.firstChild, at);
      r.setEnd(s.firstChild, at + term.length);
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
      s.dispatchEvent(
        new PointerEvent('pointerup', {
          bubbles: true,
        }),
      );
      return;
    }
    throw Error('Term unavailable: ' + term);
  }, term);
  assert.equal(await page.evaluate(() => folioIII.selection()?.text), term);
}
/**
 * Measure mounted fragment and inspector bounds in the browser and check that the rendered SVG path endpoints fall inside their visible targets.
 */
async function assertThreadEndpointPositions() {
  await waitForTwoAnimationFrames();
  assert.ok(
    await page.evaluate(() => {
      const svg = document.querySelector('.folio-threads');
      const stage = svg.getBoundingClientRect();
      const heading = document.querySelector('.semantic-inspector h3').getBoundingClientRect();
      const rects = [...document.querySelectorAll('.folio-range-layer path[fill="#79a889"]')].map(
        (p) => p.getBoundingClientRect(),
      );
      const isPointWithinEndpointTolerance = (pathEndpoint, viewportBounds) =>
        pathEndpoint.x + stage.left >= viewportBounds.left - 2 &&
        pathEndpoint.x + stage.left <= viewportBounds.right + 2 &&
        pathEndpoint.y + stage.top >= viewportBounds.top - 2 &&
        pathEndpoint.y + stage.top <= viewportBounds.bottom + 2;
      const paths = [...svg.querySelectorAll('path')];
      return (
        paths.length > 0 &&
        paths.every(
          (path) =>
            isPointWithinEndpointTolerance(path.getPointAtLength(0), heading) &&
            rects.some((r) =>
              isPointWithinEndpointTolerance(path.getPointAtLength(path.getTotalLength()), r),
            ),
        )
      );
    }),
    'Thread endpoints align with the mounted inspector and highlight',
  );
}
const waitForOriginalTextLayer = () =>
  waitForReaderCondition(
    () =>
      document.querySelector('.textLayer span') &&
      !document.querySelector('.folio-pdf')?.parentElement.querySelector('output'),
  );
const saveEvidenceScreenshot = (name) =>
  page.screenshot({
    path: path.join(evidence, name + '.png'),
  });
try {
  await openAndAwaitPublication('bert.ink');
  observations.frameSliceReads = await page.evaluate(async () => {
    const { measureDecoratedFrameReads } = await import('./geometry-work.fixture.mjs');
    return measureDecoratedFrameReads();
  });
  assert.deepEqual(observations.frameSliceReads, [
    { decorations: 0, distinctIntervals: 0, sliceReads: 0, rangeReads: 0 },
    { decorations: 1, distinctIntervals: 1, sliceReads: 1, rangeReads: 1 },
    { decorations: 128, distinctIntervals: 1, sliceReads: 1, rangeReads: 1 },
    { decorations: 128, distinctIntervals: 2, sliceReads: 1, rangeReads: 2 },
  ]);
  observations.openMs = await page.evaluate(() => folioIII.metrics.openMs);
  assert.equal(await page.locator('.folio-pdf').count(), 0);
  await saveEvidenceScreenshot('reader');
  await selectTerm('BERT');
  await findButtonByName('Gloss').click();
  const gloss = page.getByRole('textbox', {
    name: 'Gloss',
  });
  await gloss.fill('note: Spatial annotation qualification');
  await gloss.press('Enter');
  await waitForReaderCondition(() => document.querySelector('[data-gloss]'));
  await selectTerm('BERT');
  await findButtonByName('Scry').click();
  const query = page.getByLabel('Scry query');
  const create = findButtonByName('Create entity from search term');
  const name = 'Scry verification ' + crypto.randomUUID();
  await query.fill('   ');
  assert.ok(await create.isDisabled());
  const beforeCreate = await page.evaluate(() => folioIII.editor.repository.state.revision);
  await query.fill('  ' + name + '  ');
  await create.click();
  await page
    .getByRole('button', {
      name,
      exact: true,
      pressed: true,
    })
    .waitFor();
  assert.ok(await create.isDisabled());
  assert.equal(await page.locator('.folio-scry blockquote').innerText(), 'BERT');
  assert.equal(await page.evaluate(() => folioIII.editor.repository.state.revision), beforeCreate);
  const lookup = await page.request.post(new URL('/api/folio/entity', server.url).href, {
    data: {
      op: 'search',
      query: name,
      stream: 'name',
      match: 'exact',
    },
  });
  assert.deepEqual(
    (await lookup.json()).matches.map((m) => m.name),
    [name],
  );
  await query.fill('Transformers');
  await waitForReaderCondition(() => document.querySelector('.folio-scry li'));
  assert.equal(await page.locator('blockquote').innerText(), 'BERT');
  await query.fill('BERT');
  await waitForReaderCondition(
    () =>
      !Array.from(document.querySelectorAll('button')).find(
        (b) => b.textContent === 'Bind original selection',
      )?.disabled,
  );
  await saveEvidenceScreenshot('scry');
  await measureJourneyStep('singleBindMs', () =>
    findButtonByName('Bind original selection').click(),
  );
  await waitForReaderCondition(() => folioIII.mentions().length === 1);
  await page.evaluate(() => folioIII.editor.repository.undo());
  await waitForReaderCondition(() => folioIII.inventory.state.rows.length === 0);
  await selectTerm('BERT');
  await findButtonByName('Scry').click();
  await findButtonByName('Select all matches').click();
  await measureJourneyStep('multiBindMs', () => findButtonByName('Bind selected mentions').click());
  await waitForReaderCondition(() => folioIII.mentions().length > 2);
  observations.references = await page.evaluate(() => folioIII.mentions().length);
  await measureJourneyStep('manualSaveMs', async () => {
    await page
      .getByRole('button', {
        name: /^Save/,
      })
      .click();
    await waitForReaderCondition(() => !folioIII.native.isDirty(folioIII.id));
  });
  await measureJourneyStep('sourceRevealMs', async () => {
    await findButtonByName('Reveal left leaf').click();
    await waitForOriginalTextLayer();
  });
  await findButtonByName('Collapse left leaf').click();
  await measureJourneyStep('repeatRevealMs', async () => {
    await findButtonByName('Reveal left leaf').click();
    await waitForOriginalTextLayer();
  });
  await page.getByLabel('Navigation binding').selectOption('navigation/page');
  await page.evaluate(() => {
    window.leaves = [...document.querySelectorAll('.spread-leaf')];
    window.sourceCanvas = document.querySelector('.folio-pdf canvas');
    window.sheet = document.querySelector('.folio-sheet');
  });
  await measureJourneyStep('swapMs', () => findButtonByName('Swap Leaves').click());
  assert.ok(
    await page.evaluate(
      () =>
        leaves.every((l, i) => document.querySelectorAll('.spread-leaf')[i] === l) &&
        leaves[0].dataset.leaf === 'right' &&
        sheet === document.querySelector('.folio-sheet') &&
        sourceCanvas === document.querySelector('.folio-pdf canvas'),
    ),
  );
  await page.evaluate(() => folioIII.editor.repository.undo());
  assert.equal(await page.locator('.spread-leaf').first().getAttribute('data-leaf'), 'left');
  await page.evaluate(() => folioIII.editor.repository.redo());
  await findButtonByName('Swap Leaves').click();
  assert.ok(
    await page.evaluate(() => sourceCanvas === document.querySelector('.folio-pdf canvas')),
  );
  const source = page.getByLabel('Original PDF page');
  await source.focus();
  await page.keyboard.press('Tab');
  assert.ok(
    await page.evaluate(() => document.activeElement.closest('.spread-leaf') === leaves[0]),
  );
  await page.getByLabel('Navigation binding').selectOption('navigation/progress');
  await page.setViewportSize({
    width: 1480,
    height: 670,
  });
  await waitForTwoAnimationFrames();
  const workStart = await page.evaluate(() => ({
    ...folioIII.metrics,
  }));
  await page.locator('[data-leaf=left] .folio-viewport').hover();
  await measureJourneyStep('linkedScrollMs', async () => {
    for (let i = 0; i < 24; i++) {
      await page.mouse.wheel(0, i % 12 < 6 ? 18 : -18);
    }
    await waitForTwoAnimationFrames();
  });
  observations.scrollDeliveries = await page.evaluate(
    (n) => folioIII.metrics.received - n,
    workStart.received,
  );
  assert.ok(
    observations.scrollDeliveries > 0,
    JSON.stringify(
      await page
        .locator('.folio-viewport')
        .evaluateAll((v) => v.map((el) => [el.clientHeight, el.scrollHeight, el.scrollTop])),
    ),
  );
  await page.setViewportSize({
    width: 1536,
    height: 960,
  });
  await page.getByLabel('Navigation binding').selectOption('navigation/page');
  await page
    .getByRole('button', {
      name: /^Save/,
    })
    .click();
  await waitForReaderCondition(() => !folioIII.native.isDirty(folioIII.id));
  const revision = await page.evaluate(() => folioIII.editor.repository.state.revision);
  const networkStart = requests.length;
  await findButtonByName('Clear focus').click();
  await measureJourneyStep('focusSpineMinimapMs', () =>
    page.locator('.entity-row').first().click(),
  );
  await measureJourneyStep('referenceMs', () => findButtonByName('Next reference').click());
  await measureJourneyStep('galleryMs', () => findButtonByName('Gallery').click());
  assert.ok((await page.locator('.page-gallery svg').count()) <= 8);
  await findButtonByName('Gallery page 3').click();
  await waitForReaderCondition(
    () => document.querySelector('[aria-label="Original PDF page"]').value === '3',
  );
  await measureJourneyStep('threadsMs', () => findButtonByName('Threads').click());
  await findButtonByName('Spotlight').click();
  await waitForReaderCondition(() => document.querySelector('.folio-sheet img')?.naturalWidth > 0);
  await saveEvidenceScreenshot('semantic-spread');
  await page.getByLabel('Zoom').selectOption('1.25');
  await page.setViewportSize({
    width: 1420,
    height: 920,
  });
  await waitForTwoAnimationFrames();
  await findButtonByName('Spine page 1').click();
  await findButtonByName('Gallery').click();
  await findButtonByName('Next reference').click();
  await waitForTwoAnimationFrames();
  await waitForReaderCondition(() => document.querySelector('.folio-threads path'));
  await assertThreadEndpointPositions();
  observations.visibleThreads = await page.locator('.folio-threads path').count();
  assert.equal(await page.evaluate(() => folioIII.editor.repository.state.revision), revision);
  observations.transientWrites = requests.slice(networkStart).filter((p) => p.includes('save'));
  assert.equal(observations.transientWrites.length, 0);
  await findButtonByName('Swap Leaves').click();
  await assertThreadEndpointPositions();
  await page.evaluate(() => folioIII.editor.repository.undo());
  await assertThreadEndpointPositions();
  await page
    .getByRole('button', {
      name: /^Save/,
    })
    .click();
  await waitForReaderCondition(() => !folioIII.native.isDirty(folioIII.id));
  const transientRevision = await page.evaluate(() => folioIII.editor.repository.state.revision);
  await findButtonByName('Threads').click();
  await waitForTwoAnimationFrames();
  const before = await page.evaluate(() => folioIII.metrics.threadFrames);
  await page.locator('.folio-sheet').hover();
  await page.mouse.wheel(0, 80);
  await waitForTwoAnimationFrames();
  assert.equal(await page.evaluate(() => folioIII.metrics.threadFrames), before);
  assert.equal(
    await page.evaluate(() => folioIII.editor.repository.state.revision),
    transientRevision,
  );
  assert.equal(await page.evaluate(() => folioIII.native.isDirty(folioIII.id)), false);
  await findButtonByName('Open in Flint').click();
  await waitForReaderCondition(() =>
    document.querySelector('.folio-flint .reactive-standoff-flow'),
  );
  observations.flintGloss = await page.locator('.folio-flint .mutable-gloss-anchor').count();
  assert.ok(observations.flintGloss > 0);
  assert.ok((await page.locator('.folio-flint svg [stroke="purple"]').count()) > 0);
  await findButtonByName('Spine page 1').click();
  const titleId = await page.locator('.composed-frame').first().getAttribute('data-frame');
  const flow = page.locator(
    '.folio-flint [data-block-id="' + titleId + '"] .reactive-standoff-flow',
  );
  const original = await flow.textContent();
  await flow.evaluate((el) => {
    const e = folioIII.editor;
    const m = e.mounts.resolveElement(el).handle;
    m.focus();
    m.restoreInlineSelection({
      anchor: 0,
      head: 0,
    });
  });
  await waitForTwoAnimationFrames();
  await page.evaluate(() => {
    const { editor, metrics } = folioIII;
    metrics.record = true;
    metrics.summaryBuilds = 0;
    metrics.frameReads = [];
    metrics.snapshots = 0;
    metrics.builds = 0;
    for (const [obj, fn, count] of [
      [editor.repository, 'snapshot', 'snapshots'],
      ...[...editor.projections.values()].map((p) => [p, 'build', 'builds']),
    ]) {
      const orig = obj[fn];
      obj[fn] = function (...args) {
        metrics[count]++;
        return orig.apply(this, args);
      };
    }
  });
  const requestCountBeforeTyping = requests.length;
  await measureJourneyStep('flintEditsMs', async () => {
    for (const ch of 'folio') {
      await page.keyboard.insertText(ch);
    }
  });
  observations.withFolio = await page.evaluate(() => {
    const m = folioIII.metrics;
    m.record = false;
    return {
      snapshots: m.snapshots,
      builds: m.builds,
      summaryBuilds: m.summaryBuilds,
      readBlocks: new Set(m.frameReads).size,
    };
  });
  assert.deepEqual(observations.withFolio, {
    snapshots: 0,
    builds: 0,
    summaryBuilds: 0,
    readBlocks: 1,
  });
  assert.equal(requests.length, requestCountBeforeTyping);
  assert.equal(await flow.textContent(), 'folio' + original);
  await page.evaluate(() => {
    for (let i = 0; i < 5; i++) {
      folioIII.editor.repository.undo();
    }
  });
  assert.equal(await flow.textContent(), original);
  const parts = await flow.evaluate((el) => {
    const e = folioIII.editor;
    const key = e.mounts.resolveElement(el).nodeKey;
    return [key, e.commands.splitStandoff(key, 8)];
  });
  await page
    .getByRole('button', {
      name: 'Read unplaced content in Flint',
    })
    .waitFor();
  await page.evaluate(([a, b]) => folioIII.editor.commands.joinStandoff(a, b), parts);
  assert.equal(await flow.textContent(), original);
  await findButtonByName('Close Flint').click();
  await page
    .getByRole('button', {
      name: /^Save/,
    })
    .click();
  await waitForReaderCondition(() => !folioIII.native.isDirty(folioIII.id));
  assert.equal(
    await page.evaluate(async () => {
      const { native, id, file } = folioIII;
      const doc = (await native.discoverVault('.')).documents.find((d) => d.resourceId === id);
      const result = await native.relocateVault({
        operationId: crypto.randomUUID(),
        vault: '.',
        kind: 'pair',
        source: file,
        destination: 'relocated-reading.ink',
        baselines: [
          {
            resourceId: id,
            baseline: doc.baseline,
          },
        ],
      });
      return result.phase;
    }),
    'relocated',
  );
  const beforeMove = await page.evaluate(() =>
    folioIII
      .mentions()
      .map((m) => m.id)
      .sort(),
  );
  await openAndAwaitPublication('relocated-reading.ink');
  await page.locator('.entity-row').first().click();
  assert.equal(await page.evaluate(() => folioIII.mentions().length), observations.references);
  assert.deepEqual(
    await page.evaluate(() =>
      folioIII
        .mentions()
        .map((m) => m.id)
        .sort(),
    ),
    beforeMove,
  );
  assert.ok((await page.locator('[data-gloss]').count()) > 0);
  await findButtonByName('Reveal left leaf').click();
  await waitForOriginalTextLayer();
  await findButtonByName('Spine page 3').click();
  await waitForReaderCondition(() => document.querySelector('.folio-sheet img')?.naturalWidth > 0);
  observations.managedFigureWidth = await page
    .locator('.folio-sheet img')
    .first()
    .evaluate((el) => el.naturalWidth);
  assert.deepEqual(errors, []);
  await writeFile(
    path.join(evidence, 'browser.json'),
    JSON.stringify(observations, null, 2) + '\n',
  );
  console.log(observations);
} catch (e) {
  console.error('Last screen', (await page.locator('body').innerText()).slice(-1600));
  throw e;
} finally {
  await browser.close();
  await server.close();
  await rm(vault, {
    recursive: true,
    force: true,
  });
}
