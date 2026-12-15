/** Run the stock Flint Split View witnesses in Chrome using the Viewport I fixture.
 * Glossary: [Witness](../../../ontology/glossary.md#term-witness) is a reproducible observed result.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('../viewport-i/journey.mjs', import.meta.url))],
  bundle: true, format: 'esm', write: false,
});
const html = await readFile(new URL('../../mutable/index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../../mutable/style.css', import.meta.url), 'utf8');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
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
    await window.fixture.openFixture('split.ink', 96);
  });
  const settle = () => page.evaluate(async () => {
    for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame);
  });
  const toolbar = page.locator('.flint-body .toolbar');
  const menu = toolbar.getByText('Split view', { exact: true });
  const panes = page.locator('.folio:visible');
  const native = block => page.evaluate(block => window.fixture.readNative('split.ink', block), block);
  const command = async name => {
    if (!(await toolbar.locator('details.flint-split-controls').evaluate(node => node.open))) await menu.click();
    await toolbar.getByRole('button', { name, exact: true }).click();
    await settle();
  };
  await settle();
  const initial = await native('p0');
  const initialPanes = await panes.count();
  const splitAvailable = (await menu.count()) === 1;
  console.log(JSON.stringify({ browser: browser.version(), initialPanes, splitAvailable }));
  assert.equal(initialPanes, 1);
  assert.ok(splitAvailable, 'stock Flint must expose split controls for the open Document');
  await command('Split side by side');
  assert.equal(await panes.count(), 2);
  assert.deepEqual(await native('p0'), initial);
  const left = panes.nth(0), right = panes.nth(1);
  const leftBox = await left.boundingBox(), rightBox = await right.boundingBox();
  assert.ok(rightBox.x > leftBox.x && Math.abs(rightBox.y - leftBox.y) < 1);

  const flow = (pane, block) => pane.locator('[data-block="' + block + '"] .flow');
  /** Establish a specific browser position without scrolling. The editing and
   * selection motion under test still use Chromium's actual input dispatch. */
  async function selectNative(target, anchor, head = anchor) {
    await target.evaluate((element, [anchor, head]) => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const positions = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode()) positions.push(node);
      const boundary = offset => {
        for (const node of positions) {
          if (offset <= node.length) return [node, offset];
          offset -= node.length;
        }
        throw Error('Selection outside fixture Text');
      };
      element.focus({ preventScroll: true });
      document.getSelection().setBaseAndExtent(...boundary(anchor), ...boundary(head));
    }, [anchor, head]);
  }
  const readFocus = () => page.evaluate(() => {
    const focus = document.activeElement;
    const pane = focus.closest('.folio');
    const selection = document.getSelection();
    return { active: pane?.hasAttribute('data-active-pane'),
      pane: pane?.getAttribute('aria-label'), block: focus.closest('[data-block]')?.dataset.block,
      anchor: selection.anchorOffset, head: selection.focusOffset, selected: selection.toString() };
  });
  const readScroll = locator => locator.evaluate(node => node.scrollTop);
  const leftText = flow(left, 'p0'), rightText = flow(right, 'p0');
  const originalLeft = await leftText.elementHandle();
  await selectNative(rightText, 5, 2);
  await selectNative(leftText, 0);
  await page.keyboard.insertText('Hi ');
  assert.equal(await leftText.textContent(), 'Hi Paragraph 0 sample');
  assert.equal(await rightText.textContent(), 'Hi Paragraph 0 sample');
  const changed = await native('p0');
  assert.equal(changed.revision, initial.revision + 1);
  assert.equal(changed.dirty, true);
  assert.equal(changed.routes, 1);
  await command('Focus next pane');
  const rebased = await readFocus();
  assert.deepEqual(rebased, { active: true, pane: 'Reading pane 2', block: 'p0',
    anchor: 8, head: 5, selected: 'rag' });
  await page.keyboard.press('Control+z');
  assert.equal(await leftText.textContent(), 'Paragraph 0 sample');
  assert.equal(await rightText.textContent(), 'Paragraph 0 sample');
  await page.keyboard.press('Control+Shift+z');
  assert.equal(await leftText.textContent(), 'Hi Paragraph 0 sample');
  assert.equal(await rightText.textContent(), 'Hi Paragraph 0 sample');
  await selectNative(rightText, 0, 2);
  await toolbar.getByRole('button', { name: 'Bold', exact: true }).click();
  await settle();
  const authored = await native('p0');
  assert.equal(authored.revision, changed.revision + 3);
  assert.deepEqual(authored.standoff, [{ kind: 'range', start: 0, end: 2 }]);
  assert.equal(authored.routes, initial.routes);
  assert.equal(authored.workspaceRoutes, 1);
  assert.equal(authored.epoch, initial.epoch);
  assert.equal(authored.documentWrites, initial.documentWrites);
  for (const text of [leftText, rightText])
    assert.ok(await text.evaluate(node => [...node.querySelectorAll('span')]
      .some(span => span.style.fontWeight === 'bold' && span.textContent === 'Hi')));
  console.log(JSON.stringify({ sharedAuthorship: { edited: changed.revision, afterReplayAndStandoff: authored.revision,
    acquisitions: authored.routes, workspaceRoutes: authored.workspaceRoutes,
    documentWrites: authored.documentWrites, sameEpoch: authored.epoch === initial.epoch, rebased } }));

  const retainedLeftScroll = await readScroll(left);
  await right.evaluate(node => { node.scrollTop = 40 * 44; });
  await settle();
  const keys = pane => pane.locator('[data-block]').evaluateAll(nodes => nodes.map(node => node.dataset.block));
  const leftIds = await keys(left), rightIds = await keys(right);
  assert.equal(await readScroll(left), retainedLeftScroll);
  assert.ok(leftIds.length < 96 && rightIds.length < 96);
  assert.ok(rightIds.filter(id => !leftIds.includes(id)).length > 5);
  assert.ok(rightIds.includes('p0'), 'the last input occurrence stays pinned offscreen');
  assert.equal(await originalLeft.evaluate(node => node.isConnected), true);
  const edge = rightIds.at(-1);
  const next = 'p' + (Number(edge.slice(1)) + 1);
  assert.ok(!rightIds.includes(next));
  await flow(right, edge).evaluate(element => {
    element.focus({ preventScroll: true });
    const text = element.lastChild;
    document.getSelection().setBaseAndExtent(text, text.length, text, text.length);
  });
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(id => document.activeElement.closest('[data-block]')?.dataset.block === id, next);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.press('Shift+ArrowLeft');
  await settle();
  const reading = await readFocus();
  assert.deepEqual(reading, { active: true, pane: 'Reading pane 2', block: next,
    anchor: 2, head: 0, selected: 'Pa' });
  const retainedRightScroll = await readScroll(right);
  await command('Focus next pane');
  assert.equal((await readFocus()).pane, 'Reading pane 1');
  assert.equal(await readScroll(left), retainedLeftScroll);
  assert.equal(await readScroll(right), retainedRightScroll);
  await command('Focus next pane');
  assert.deepEqual(await readFocus(), reading);
  assert.equal(await readScroll(right), retainedRightScroll);
  console.log(JSON.stringify({ independentViewports: { leftMounted: leftIds.length, rightMounted: rightIds.length,
    leftScroll: retainedLeftScroll, rightScroll: retainedRightScroll, edge, next, reading } }));

  const survivor = await leftText.elementHandle();
  const retiring = await flow(right, next).elementHandle();
  await command('Close pane');
  assert.equal(await panes.count(), 1);
  assert.equal(await retiring.evaluate(node => node.isConnected), false);
  assert.equal(await survivor.evaluate(node => node.isConnected), true);
  assert.equal(await readScroll(left), retainedLeftScroll);
  assert.deepEqual(await native('p0'), authored);
  await command('Split above and below');
  const upper = await panes.nth(0).boundingBox(), lower = await panes.nth(1).boundingBox();
  assert.ok(lower.y > upper.y && Math.abs(lower.x - upper.x) < 1);
  await command('Split above and below');
  assert.equal(await panes.count(), 3);
  await command('Split side by side');
  assert.equal(await panes.count(), 4);
  assert.equal(await toolbar.getByRole('button', { name: 'Split side by side', exact: true }).isDisabled(), true);
  for (const locator of await panes.all()) {
    assert.equal(await flow(locator, 'p0').textContent(), 'Hi Paragraph 0 sample');
    assert.ok(await flow(locator, 'p0').evaluate(node => [...node.querySelectorAll('span')]
      .some(span => span.style.fontWeight === 'bold')));
  }
  await command('Close pane');
  await command('Close pane');
  await command('Close pane');
  assert.equal(await panes.count(), 1);
  assert.equal(await survivor.evaluate(node => node.isConnected), true);
  assert.deepEqual(await native('p0'), authored);
  assert.equal(await toolbar.getByRole('button', { name: 'Close pane', exact: true }).isDisabled(), true);
  console.log(JSON.stringify({ independentLifetimes: { columns: true, rows: true,
    peakPanes: 4, survivingOccurrence: true, finalPanes: 1, nativeRevision: authored.revision, faults } }));
  assert.deepEqual(faults, []);
} finally {
  await browser.close();
}
