/**
 * Exercise both leaf manifestations in a real browser backed by an isolated edition II vault.
 * The journey checks page-domain agreement, progress feedback, canonical selection, manual save and bounded work while Flint edits a visible frame.
 *
 * Glossary
 * [Navigation intent](../../../metamorphosis/ontology/glossary.md#term-navigation-intent) — Permission for the leaf handling a user gesture to publish navigation updates to its partner.
 * [Page progress](../../../metamorphosis/ontology/glossary.md#term-page-progress) — The scroll offset as a fraction of the currently displayed page’s scrollable viewport height.
 * [Snapshot counter](../../../metamorphosis/ontology/glossary.md#term-snapshot-counter) — The number of full document snapshots observed during the typing workload.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdtemp, rm, writeFile, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve as startSpreadStudyServer } from './serve.mjs';
import { corpus } from '../corpus.mjs';
const here = fileURLToPath(new URL('.', import.meta.url));
const evidence = path.join(here, 'evidence');
const vault = await mkdtemp(path.join(tmpdir(), 'folio-ii-check-'));
const server = await startSpreadStudyServer({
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
    width: 1480,
    height: 780,
  },
});
const errors = [];
const apiRequests = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => d.accept());
page.on('request', (r) => {
  if (r.url().includes('/api/')) {
    apiRequests.push(new URL(r.url()).pathname);
  }
});
const observations = {
  browser: browser.version(),
};
const waitForTwoAnimationFrames = () =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const findButtonByName = (name) =>
  page.getByRole('button', {
    name,
    exact: true,
  });
const mode = page.getByLabel('Navigation binding');
const left = page.getByLabel('Original PDF page');
const right = page.getByLabel('Mutable Folio page');
const waitForOriginalTextLayer = () =>
  page.waitForFunction(
    () =>
      document.querySelector('[data-leaf=left] .textLayer span') &&
      !document.querySelector('[data-leaf=left] output'),
  );
/**
 * Navigate to the requested paper and wait until both the publication session and composed page are observable.
 */
async function openAndAwaitSpread(paper = 'bert') {
  await page.goto(server.url + '?paper=' + paper, {
    waitUntil: 'commit',
  });
  await page.waitForFunction(() => window.folioII?.metrics.openMs, undefined, {
    timeout: 120000,
  });
}
const readDocumentRevisions = () =>
  page.evaluate(() =>
    [folioII.publication, folioII.layout].map((s) => s.editor.repository.state.revision),
  );
/**
 * Change a one-based page via its reader control and wait for the selected value to settle.
 */
async function selectPage(widget, number) {
  await widget.selectOption(String(number));
  await waitForTwoAnimationFrames();
}
/**
 * Wait for a specific control value after navigation delivery.
 */
async function waitForSelectedValue(widgetLabel, value) {
  await page.waitForFunction(
    ({ name, value }) =>
      document.querySelector('select[aria-label="' + name + '"]')?.value === value,
    {
      name: await widgetLabel.getAttribute('aria-label'),
      value: String(value),
    },
  );
}
const clickSaveSpread = async () => {
  await page
    .getByRole('button', {
      name: /^Save spread/,
    })
    .click();
  await page.waitForFunction(() => !folioII.layouts.isDirty(folioII.layoutId));
};
/**
 * Instrument snapshot and projection work on the live editor used by this browser journey.
 */
async function installWorkCounters() {
  await page.evaluate(() => {
    if (folioII.work) {
      return;
    }
    const work = (folioII.work = {
      /** Calls to the wrapped repository snapshot methods on either document. */
      snapshots: 0,
      /** Calls to build on a wrapped projection of either document. */
      builds: 0,
      /** Invocations of the wrapped repository commit methods. */
      commits: 0,
      /** Number of MutationRecords delivered for observed Explorer row subtrees. */
      explorerMutations: 0,
    });
    for (const s of [folioII.layout, folioII.publication]) {
      const e = s.editor;
      for (const [obj, name, counter] of [
        [e.repository, 'snapshot', 'snapshots'],
        [e.repository, 'commit', 'commits'],
        ...[...e.projections.values()].map((p) => [p, 'build', 'builds']),
      ]) {
        const orig = obj[name];
        obj[name] = function (...args) {
          work[counter]++;
          return orig.apply(this, args);
        };
      }
    }
    const observer = new MutationObserver((rows) => {
      work.explorerMutations += rows.length;
    });
    folioII.observeExplorer = () => {
      const rows = [...document.querySelectorAll('.flint-tree-document')];
      for (const row of rows) {
        observer.observe(row, {
          attributes: true,
          subtree: true,
          childList: true,
          characterData: true,
        });
      }
      return rows.length;
    };
  });
}
const work = () =>
  page.evaluate(() => ({
    ...folioII.work,
  }));
const findLeafViewport = (side) => page.locator('[data-leaf=' + side + '] .folio-viewport');
const readLeafScrollFraction = (side) =>
  findLeafViewport(side).evaluate((el) => el.scrollTop / (el.scrollHeight - el.clientHeight));
const waitMilliseconds = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  await openAndAwaitSpread();
  observations.mount = await page.evaluate(() => ({
    renderMs: folioII.metrics.mountMs,
    openToSecondFrameMs: folioII.metrics.openMs,
  }));
  assert.equal(await left.count(), 0);
  assert.equal(
    apiRequests.some((p) => p.startsWith('/api/assets/')),
    false,
  );
  await page.screenshot({
    path: path.join(evidence, 'initial.png'),
  });
  let t = performance.now();
  await findButtonByName('Reveal left leaf').click();
  await waitForOriginalTextLayer();
  observations.firstRevealMs = performance.now() - t;
  assert.equal(await page.evaluate(() => folioII.metrics.live), 2);
  await mode.selectOption('navigation/page');
  await clickSaveSpread();
  await installWorkCounters();
  let before = await readDocumentRevisions();
  apiRequests.length = 0;
  const sweep = server.knowledge.metrics.sweeps;
  await selectPage(left, 3);
  await waitForSelectedValue(right, 3);
  await waitForOriginalTextLayer();
  await page.locator('.folio-sheet img').evaluate((img) => img.decode());
  await page.screenshot({
    path: path.join(evidence, 'figure-spread.png'),
  });
  const fig = await page.evaluate(() => ({
    caption: document.querySelector('[data-frame*="p3-b2-0"]').textContent.slice(0, 90),
    image: document.querySelector('.folio-sheet img').naturalWidth,
    text: document.querySelector('.folio-sheet').innerText,
  }));
  assert.equal(fig.image, 608);
  assert.match(fig.caption, /Figure 1/);
  assert.ok(!fig.text.includes('NSP Mask LM'));
  await page
    .getByText('Figure labels', {
      exact: true,
    })
    .click();
  assert.match(await page.locator('.composed-figure details p').first().innerText(), /NSP Mask LM/);
  await page
    .getByText('Figure labels', {
      exact: true,
    })
    .click();
  await selectPage(right, 2);
  await waitForSelectedValue(left, 2);
  await waitForOriginalTextLayer();
  const continued = await page.locator('[data-frame*="p1-b15-0-ii-part1"]').textContent();
  assert.match(continued, /^word based only/);
  await selectPage(right, 1);
  await waitForSelectedValue(left, 1);
  await waitForOriginalTextLayer();
  assert.match(
    await page.locator('[data-frame*="p1-b15-0-ii-part1"]').textContent(),
    /of the masked\s*$/,
  );
  assert.deepEqual(await readDocumentRevisions(), before);
  assert.deepEqual(await work(), {
    snapshots: 0,
    builds: 0,
    commits: 0,
    explorerMutations: 0,
  });
  assert.deepEqual(
    apiRequests.filter((route) => !route.startsWith('/api/assets/')),
    [],
  );
  observations.pageAssetReads = apiRequests.length;
  assert.equal(server.knowledge.metrics.sweeps, sweep);
  await mode.selectOption('');
  await clickSaveSpread();
  await selectPage(left, 3);
  await waitForOriginalTextLayer();
  assert.equal(await right.inputValue(), '1');
  await mode.selectOption('navigation/progress');
  await clickSaveSpread();
  before = await readDocumentRevisions();
  const baseWork = await work();
  apiRequests.length = 0;
  const base = await page.evaluate(() => ({
    ...folioII.metrics,
  }));
  // Use real Chromium wheel input. Reverse before hitting either end of the independent scroll ranges.
  await findLeafViewport('left').hover();
  t = performance.now();
  for (let i = 0; i < 48; i++) {
    await page.mouse.wheel(0, i % 16 < 8 ? 11 : -11);
  }
  await waitForTwoAnimationFrames();
  await waitMilliseconds(100);
  await waitForTwoAnimationFrames();
  const after = await page.evaluate(() => ({
    ...folioII.metrics,
  }));
  observations.scroll = {
    durationMs: performance.now() - t,
    wheels: 48,
    published: after.published - base.published,
    received: after.received - base.received,
    receiverMs: after.deliveryMs - base.deliveryMs,
  };
  assert.ok(observations.scroll.received > 8);
  assert.ok(
    observations.scroll.received <= observations.scroll.published &&
      observations.scroll.published <= observations.scroll.wheels,
  );
  assert.ok(
    Math.abs((await readLeafScrollFraction('right')) - (await readLeafScrollFraction('left'))) <
      0.025,
  );
  // Race gestures within a frame. A delayed scroll event from the previous side must lose ownership.
  await page.evaluate(() => {
    const l = document.querySelector('[data-leaf=left] .folio-viewport');
    const r = document.querySelector('[data-leaf=right] .folio-viewport');
    l.dispatchEvent(
      new WheelEvent('wheel', {
        bubbles: true,
      }),
    );
    l.scrollTop = 40;
    l.dispatchEvent(new Event('scroll'));
    r.dispatchEvent(
      new WheelEvent('wheel', {
        bubbles: true,
      }),
    );
    r.scrollTop = (r.scrollHeight - r.clientHeight) * 0.72;
    r.dispatchEvent(new Event('scroll'));
  });
  await waitForTwoAnimationFrames();
  await waitMilliseconds(90);
  assert.ok(Math.abs((await readLeafScrollFraction('left')) - 0.72) < 0.025);
  const settled = await page.evaluate(() => folioII.metrics.received);
  await waitMilliseconds(100);
  assert.equal(await page.evaluate(() => folioII.metrics.received), settled);
  assert.deepEqual(await work(), baseWork);
  assert.deepEqual(await readDocumentRevisions(), before);
  assert.deepEqual(apiRequests, []);
  assert.equal(server.knowledge.metrics.sweeps, sweep);
  assert.deepEqual(
    await page.evaluate(() => [
      folioII.native.isDirty(folioII.id),
      folioII.layouts.isDirty(folioII.layoutId),
    ]),
    [false, false],
  );
  observations.navigation = {
    apiRequests: apiRequests.length,
    repositoryCommits: 0,
    snapshots: 0,
    projectionBuilds: 0,
    graphSweeps: 0,
    delayedEchoes: 0,
  };
  const prior = await readLeafScrollFraction('left');
  await findButtonByName('Collapse left leaf').click();
  assert.equal(await left.count(), 0);
  assert.equal(await page.evaluate(() => folioII.metrics.live), 1);
  t = performance.now();
  await findButtonByName('Reveal left leaf').click();
  await waitForOriginalTextLayer();
  observations.repeatRevealMs = performance.now() - t;
  assert.equal(await left.inputValue(), '3');
  assert.ok(Math.abs((await readLeafScrollFraction('left')) - prior) < 0.025);
  await findButtonByName('Collapse right leaf').click();
  assert.equal(await right.count(), 0);
  await findButtonByName('Reveal right leaf').click();
  const gutter = page.getByRole('separator', {
    name: 'Leaf width',
  });
  const box = await gutter.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 74, box.y + 20, {
    steps: 8,
  });
  await page.mouse.up();
  const dragged = Number(await gutter.getAttribute('aria-valuenow'));
  assert.ok(dragged >= 54 && dragged <= 56);
  await gutter.focus();
  await page.keyboard.press('ArrowRight');
  const authored = Number(await gutter.getAttribute('aria-valuenow'));
  assert.equal(authored, dragged + 5);
  await findButtonByName('Remember open leaves').click();
  await gutter.focus();
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+s' : 'Control+s');
  await page.waitForFunction(() => !folioII.layouts.isDirty(folioII.layoutId));
  await findButtonByName('Open Flint').click();
  const titleId = await page.locator('.composed-frame').first().getAttribute('data-frame');
  const block = page.locator('.folio-flint [data-block-id="' + titleId + '"]');
  const flow = block.locator('.reactive-standoff-flow');
  await flow.waitFor({
    state: 'attached',
  });
  await page.locator('.flint-tree-document').first().waitFor();
  observations.explorerRows = await page.evaluate(() => folioII.observeExplorer());
  assert.ok(observations.explorerRows > 0);
  const withExplorer = await work();
  await findLeafViewport('right').hover();
  await page.mouse.wheel(0, 40);
  await waitForTwoAnimationFrames();
  assert.deepEqual(await work(), withExplorer);
  /**
   * Focus the mounted Flint flow and set its scalar selection before dispatching real input.
   */
  async function selection(start, end) {
    await flow.evaluate(
      (el, [anchor, head]) => {
        const e = folioII.publication.editor;
        const m = e.mounts.get(e.mounts.resolveElement(el).nodeKey);
        m.focus();
        m.restoreInlineSelection({
          anchor,
          head,
        });
      },
      [start, end],
    );
  }
  const title = await flow.textContent();
  await selection(0, 0);
  const following = page.locator('.composed-frame').nth(1);
  const top = await following.evaluate((e) => e.offsetTop);
  await page.keyboard.insertText('Longer publication heading '.repeat(16));
  await waitForTwoAnimationFrames();
  const moved = await following.evaluate((e) => e.offsetTop);
  const gap = await page
    .locator('.composed-frame')
    .first()
    .evaluate((el) => {
      const next = document.querySelectorAll('.composed-frame')[1];
      return next.getBoundingClientRect().top - el.getBoundingClientRect().bottom;
    });
  assert.ok(moved > top && gap >= -1);
  observations.reflow = {
    followingFrameMovedPx: moved - top,
    gapPx: gap,
  };
  await page.evaluate(() => folioII.publication.editor.repository.undo());
  assert.equal(await flow.textContent(), title);
  const continuedId = await page
    .locator('[data-frame*="p1-b15-0-ii-part1"]')
    .getAttribute('data-frame');
  const sharedFlow = page.locator(
    '.folio-flint [data-block-id="' + continuedId + '"] .reactive-standoff-flow',
  );
  const whole = await sharedFlow.textContent();
  await sharedFlow.evaluate((el) => {
    const e = folioII.publication.editor;
    const m = e.mounts.resolveElement(el).handle;
    m.focus();
    m.restoreInlineSelection({
      anchor: 0,
      head: 0,
    });
  });
  await page.keyboard.insertText('Edited: ');
  await waitForTwoAnimationFrames();
  const firstHalf = await page.locator('[data-frame="' + continuedId + '"]').textContent();
  await selectPage(right, 2);
  const secondHalf = await page.locator('[data-frame="' + continuedId + '"]').textContent();
  assert.equal(firstHalf + secondHalf, 'Edited: ' + whole);
  observations.multiFrameEdit = true;
  await page.evaluate(() => folioII.publication.editor.repository.undo());
  await selectPage(right, 1);
  await selection(0, 4);
  await findButtonByName('Bind selection to BERT').click();
  await page.waitForFunction(() => document.querySelector('.composed-frame [data-entity]'));
  const bound = await page.locator('.composed-frame [data-entity]').innerText();
  assert.equal(bound, 'BERT');
  await block.locator('svg [stroke="purple"]').first().waitFor({
    state: 'attached',
  });
  await findButtonByName('Collapse left leaf').click();
  await page.screenshot({
    path: path.join(evidence, 'entity-flint-folio.png'),
  });
  await findButtonByName('Reveal left leaf').click();
  await waitForOriginalTextLayer();
  observations.entity = {
    name: bound,
    id: await page.locator('.composed-frame [data-entity]').getAttribute('data-entity'),
  };
  observations.typing = [];
  for (const pdf of ['expanded', 'collapsed']) {
    if (pdf === 'collapsed') {
      await findButtonByName('Collapse left leaf').click();
    }
    await selection(4, 4);
    await waitForTwoAnimationFrames();
    const w = await work();
    apiRequests.length = 0;
    await page.evaluate(() => {
      folioII.metrics.record = true;
      folioII.metrics.frameReads = [];
    });
    const times = [];
    for (const letter of 'abcdefghijkl') {
      t = performance.now();
      await page.keyboard.insertText(letter);
      times.push(performance.now() - t);
    }
    await waitForTwoAnimationFrames();
    assert.ok(
      (await page.locator('[data-frame="' + titleId + '"]').textContent()).startsWith(
        'BERTabcdefghijkl',
      ),
    );
    const m = await page.evaluate(() => {
      folioII.metrics.record = false;
      return [...new Set(folioII.metrics.frameReads)];
    });
    const final = await work();
    assert.equal(m.length, 1);
    assert.equal(final.snapshots, w.snapshots);
    assert.equal(final.builds, w.builds);
    assert.deepEqual(apiRequests, []);
    observations.typing.push({
      pdf,
      samples: times.length,
      driverMedianMs: times.sort((a, b) => a - b)[6],
      driverMaxMs: times.at(-1),
      affectedContents: m.length,
      snapshots: 0,
      projectionBuilds: 0,
      apiRequests: 0,
    });
    await page.evaluate((original) => {
      const e = folioII.publication.editor;
      const m = e.mounts.resolveElement(document.activeElement).handle;
      for (let i = 0; i < 12 && m.captureText() !== original; i++) {
        e.repository.undo();
      }
    }, title);
    assert.equal(await flow.textContent(), title);
  }
  await page.evaluate(() => folioII.publication.editor.repository.redo());
  const edited = await flow.textContent();
  assert.notEqual(edited, title);
  await selection(0, 0);
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+s' : 'Control+s');
  await page.waitForFunction(() => !folioII.native.isDirty(folioII.id));
  assert.ok(!(await readdir(vault)).some((f) => f.endsWith('.md')));
  const bytes = await readFile(path.join(vault, 'bert.ink'));
  const wire = JSON.parse(bytes);
  assert.equal(
    wire.document.blocks
      .find((b) => b.id === titleId)
      .properties.standoffProperties.find((p) => p.type === 'codex/entity-reference').value,
    observations.entity.id,
  );
  const graph = await server.knowledge.entityLookup({
    vault: path.basename(vault),
    request: {
      op: 'get',
      id: observations.entity.id,
    },
  });
  assert.equal(graph.entity.name, 'BERT');
  const original = wire.document.blocks[0].properties.metadata.folio.original;
  const response = await fetch(
    new URL(
      '/api/assets/' + original.assetId + '/content?cavernId=' + original.cavernId,
      server.url,
    ),
  );
  assert.equal(
    createHash('sha256')
      .update(Buffer.from(await response.arrayBuffer()))
      .digest('hex'),
    corpus[2].sha256,
  );
  await openAndAwaitSpread();
  await waitForOriginalTextLayer();
  assert.equal(Number(await gutter.getAttribute('aria-valuenow')), authored);
  assert.equal(await mode.inputValue(), 'navigation/progress');
  assert.equal(await left.inputValue(), '1');
  assert.equal(await page.locator('[data-frame="' + titleId + '"]').textContent(), edited);
  assert.equal(
    await page.locator('.composed-frame [data-entity]').getAttribute('data-entity'),
    observations.entity.id,
  );
  await findButtonByName('Open Flint').click();
  await block.locator('svg [stroke="purple"]').first().waitFor({
    state: 'attached',
  });
  observations.saveOpen = {
    layout: true,
    editedText: true,
    entity: true,
    originalSha256: corpus[2].sha256,
    transientPageReset: true,
  };
  // An explicitly reordered Mutable edition loses its matching page domain. Progress stays available.
  await page.evaluate(() => {
    const { publication, id } = folioII;
    const e = publication.editor;
    const n = Object.values(publication.projection.state.nodes).find((n) => n.payload.id === id);
    const metadata = e.repository.readState().contents[n.contentKey].payload.metadata;
    const pages = [...metadata.folio.pages];
    [pages[0], pages[1]] = [pages[1], pages[0]];
    e.commands.setPayloadField(
      n.key,
      'metadata',
      {
        ...metadata,
        folio: {
          ...metadata.folio,
          pages,
        },
      },
      'Reorder demonstration pages',
    );
  });
  assert.ok(await mode.locator('option[value="navigation/page"]').evaluate((o) => o.disabled));
  assert.ok(await mode.locator('option[value="navigation/progress"]').evaluate((o) => !o.disabled));
  await page.evaluate(() => folioII.publication.editor.repository.undo());
  assert.ok(await mode.locator('option[value="navigation/page"]').evaluate((o) => !o.disabled));
  observations.divergentPagination = true;
  await findButtonByName('Collapse left leaf').click();
  await findButtonByName('Reveal left leaf').click();
  await findButtonByName('Collapse left leaf').click();
  await waitMilliseconds(120);
  assert.equal(await page.locator('[data-leaf=left] canvas').count(), 0);
  assert.equal(await page.evaluate(() => folioII.metrics.live), 1);
  observations.abortOnCollapse = true;
  for (const paper of corpus.slice(0, 2)) {
    await openAndAwaitSpread(paper.id);
    assert.equal(await right.locator('option').count(), paper.id === 'corner' ? 2 : 9);
    assert.ok((await page.locator('.composed-frame').count()) > 0);
  }
  assert.deepEqual(errors, []);
  observations.browserErrors = errors;
  await writeFile(
    path.join(evidence, 'browser.json'),
    JSON.stringify(observations, null, 2) + '\n',
  );
  console.log(JSON.stringify(observations, null, 2));
} finally {
  await browser.close();
  await server.close();
  await rm(vault, {
    recursive: true,
    force: true,
  });
}
