/**
 * Exercise the built Atlas through Chrome on an ephemeral loopback port.
 * The journey traverses actual catalogue links, split panes, reading position and both historical prototypes.
 * It needs the cited Academic Codex archive for its source inspection step.
 *
 * Glossary
 * [Pane](../../metamorphosis/ontology/glossary.md#term-atlas-pane) — One independently selected and scrolled set of tabs in the Atlas browser.
 * [Cited source](../../metamorphosis/ontology/glossary.md#term-cited-source) — A repository path linked by a catalogue document, inspected through the local source API.
 * [Fixture](../../metamorphosis/ontology/glossary.md#term-fixture) — A specified input document or temporary workspace used to reproduce the test.
 */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';

// Use a fresh server and browser profile. Requires the local Chrome browser.
const atlasServer = spawn(process.execPath, ['server.mjs'], {
  env: {
    ...process.env,
    PORT: '0',
  },
  stdio: ['ignore', 'pipe', 'inherit'],
});
let browser;
try {
  const [message] = await once(atlasServer.stdout, 'data');
  const serverOrigin = String(message).match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
  });
  const page = await browser.newPage({
    viewport: {
      width: 1440,
      height: 940,
    },
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const openCitation = async (documentId, anchor = '') => {
    await page.goto(
      serverOrigin +
        '/#' +
        new URLSearchParams({
          file: documentId,
          anchor: anchor,
        }),
    );
  };
  await page.goto(serverOrigin);
  await page
    .getByRole('heading', {
      name: 'Workspace overview',
    })
    .waitFor();
  await page.locator('.net-canvas canvas').first().waitFor({
    state: 'attached',
  });
  await page
    .getByRole('button', {
      name: 'Entity hierarchy',
      exact: true,
    })
    .click();
  await page
    .locator('.entity-links button', {
      hasText: 'SHELL',
    })
    .first()
    .click();
  await page
    .getByRole('heading', {
      name: 'Desktop shell',
      exact: true,
    })
    .waitFor();
  assert.ok(
    (await page
      .getByRole('button', {
        name: /RX01/,
      })
      .count()) > 0,
  );
  await page
    .getByRole('button', {
      name: 'Specification maturity',
      exact: true,
    })
    .click();
  await page
    .getByRole('combobox', {
      name: 'Status',
      exact: true,
    })
    .selectOption('X');
  assert.ok((await page.locator('.maturity-table tbody tr').count()) > 0);
  await page
    .getByRole('button', {
      name: 'Read source matrix',
    })
    .click();
  await page
    .getByRole('heading', {
      name: 'Specification coverage',
      exact: true,
    })
    .waitFor();
  await page
    .getByRole('button', {
      name: 'Pin to reading board',
    })
    .click();
  await page
    .getByRole('button', {
      name: 'Reading board',
      exact: true,
    })
    .click();
  const card = page.locator('.board-card').first();
  await card.waitFor();
  const left = (await card.boundingBox()).x;
  await card
    .getByRole('button', {
      name: 'Move Specification coverage',
    })
    .press('ArrowRight');
  await page.waitForFunction(
    (left) => document.querySelector('.board-card').getBoundingClientRect().x > left + 20,
    left,
  );
  const handle = card.locator('.card-handle');
  await handle.click({
    trial: true,
  });
  const start = await handle.boundingBox();
  await page.mouse.move(start.x + 5, start.y + 5);
  await page.mouse.down();
  await page.mouse.move(start.x + 5, start.y + 145, {
    steps: 12,
  });
  await page.mouse.up();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('atlas-v1:board'))[0].y > 0);
  await page.reload();
  await card.waitFor();
  assert.ok(
    await card
      .getByRole('button', {
        name: 'Specification coverage',
        exact: true,
      })
      .isVisible(),
  );
  await page
    .getByRole('button', {
      name: 'Search atlas…',
    })
    .click();
  await page.getByLabel('Search titles and document text').fill('two-repository source inventory');
  await page.locator('.finder-list button').first().click();
  await page
    .getByRole('heading', {
      name: 'Two-repository source inventory and Architectural Witnesses',
    })
    .waitFor();
  const link = page.locator('article a[data-line="27"]').first();
  await link.hover();
  const preview = page.getByLabel('Reference preview');
  await preview.waitFor();
  assert.match(await preview.innerText(), /Academic Codex/);
  await preview
    .getByRole('button', {
      name: 'Open beside',
    })
    .click();
  const pane2 = page.getByRole('region', {
    name: 'Reading pane 2',
  });
  await pane2.locator('.selected-line').waitFor();
  assert.equal(await pane2.locator('.selected-line a').textContent(), '27');
  assert.match(await pane2.locator('.selected-line').innerText(), /BeginForm/);
  const gutter = page.getByRole('separator', {
    name: 'Resize reading panes',
  });
  const firstWidth = (await pane2.boundingBox()).width;
  await gutter.focus();
  await gutter.press('ArrowLeft');
  assert.ok((await pane2.boundingBox()).width > firstWidth);
  await pane2
    .getByRole('button', {
      name: 'Close second pane',
    })
    .click();
  const reader = page.locator('.reading-scroll');
  await reader.evaluate((el) => (el.scrollTop = 1800));
  await page.waitForTimeout(190);
  await page
    .getByRole('tab', {
      name: 'Overview',
      exact: true,
    })
    .click();
  await page
    .getByRole('tab', {
      name: 'Two-repository source inventory and Architectural Witnesses',
    })
    .click();
  assert.ok(Math.abs((await reader.evaluate((el) => el.scrollTop)) - 1800) < 6);
  await page.reload();
  await reader.waitFor();
  assert.ok(Math.abs((await reader.evaluate((el) => el.scrollTop)) - 1800) < 12);
  await openCitation('metamorphosis/archaeology/reference-anchors/INDEX.md', 'a13');
  await page.locator('article [data-anchor="a13"]').waitFor({
    state: 'attached',
  });
  await page
    .locator('tr')
    .filter({
      has: page.locator('[data-anchor="a13"]'),
    })
    .locator('a[data-file]')
    .first()
    .click();
  await page.locator('.source-code').waitFor();
  assert.match(await page.locator('.reader-tools').innerText(), /Mutable/);
  await openCitation('metamorphosis/atlas/knowledge/INDEX.md');
  await page.locator('.diagram-output svg').first().waitFor();
  await page
    .getByRole('button', {
      name: 'Relationship graph',
      exact: true,
    })
    .click();
  await page
    .getByRole('combobox', {
      name: 'Graph focus',
      exact: true,
    })
    .selectOption('metamorphosis/atlas/INDEX.md');
  await page
    .getByRole('heading', {
      name: 'Linked documents',
    })
    .waitFor();
  assert.ok((await page.locator('.graph-view .listing button').count()) > 2);
  await page.setViewportSize({
    width: 390,
    height: 844,
  });
  await page
    .getByRole('button', {
      name: 'Open navigation',
    })
    .click();
  await page
    .locator('nav')
    .getByRole('button', {
      name: 'Document library',
      exact: true,
    })
    .click();
  await page.getByLabel('Filter document list').fill('academic');
  assert.ok((await page.locator('.listing button').count()) > 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.equal(
    (await page.request.get(serverOrigin + '/api/source?file=.env.local')).status(),
    403,
  );
  assert.equal((await page.request.post(serverOrigin + '/api/atlas')).status(), 405);
  await openCitation('metamorphosis/specifications/chrysalis-i/README.md');
  const trialPopup = page.waitForEvent('popup');
  await page
    .getByRole('link', {
      name: 'Open the authorised I1 trial editor',
    })
    .click();
  const trial = await trialPopup;
  await trial
    .getByRole('textbox', {
      name: 'Passage',
    })
    .waitFor();
  assert.equal(await trial.locator('.flow').textContent(), 'The marginal note crosses the fold.');
  await trial.close();
  const prototypePage = page.waitForEvent('popup');
  await page
    .getByRole('link', {
      name: 'Open the two interactive text prototypes',
    })
    .click();
  const demo = await prototypePage;
  demo.on('pageerror', (e) => errors.push(e.message));
  await demo
    .getByText('Second text.', {
      exact: true,
    })
    .first()
    .waitFor();
  await demo.locator('#compact button').click();
  assert.equal(await demo.locator('#first').innerText(), 'Edited text.');
  assert.equal(await demo.locator('#second').innerText(), 'Edited text.');
  await demo.locator('#close').click();
  await demo.locator('#undo').click();
  assert.equal(await demo.locator('#first').innerText(), 'Closed');
  assert.equal(await demo.locator('#second').innerText(), 'Second text.');
  await demo.locator('#redo').click();
  assert.equal(await demo.locator('#second').innerText(), 'Edited text.');
  const red = demo.locator('#cell-text .range-red');
  const blue = demo.locator('#cell-text .range-blue');
  const overlap = demo.locator('#cell-text .range-red.range-blue');
  assert.equal((await red.allTextContents()).join(''), 'bc');
  assert.equal((await blue.allTextContents()).join(''), 'cd');
  assert.equal(await overlap.innerText(), 'c');
  await demo.locator('#cells button').click();
  assert.equal(await demo.locator('#cell-text').innerText(), 'aZde');
  assert.equal(await demo.locator('#ranges').innerText(), 'Blue [2, 2]');
  assert.equal(await red.count(), 0);
  assert.equal(await blue.innerText(), 'd');
  await demo.locator('#reset-cells').click();
  assert.equal(await overlap.innerText(), 'c');
  await demo.close();
  assert.deepEqual(errors, []);
  console.log(
    'Browser checks passed for the local workspace, hierarchy, maturity, full-text search, preview, both source repositories, split resizing, restored reading positions, a persistent draggable board, Mermaid, graph exploration and mobile navigation.',
  );
} finally {
  if (browser) {
    await browser.close();
  }
  atlasServer.kill();
}
