/** Trace actual Chrome contextual entrance and release of a Control-primary
 * pointer sequence on a disposable Window fixture. CDP delivery is not a
 * physical trackpad witness. Only the known fixture's source is selected.
 * Glossary: [Occurrence](../../../../../ontology/glossary.md#term-occurrence)
 * lends the current selection; [Viewport](../../../../../ontology/glossary.md#term-viewport)
 * provides CSS-pixel pointer coordinates.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { startDisposableScry } from '../scry-window-i/launch.mjs';
const { chromium } = createRequire(new URL('../../../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const mode = process.argv[2] ?? 'baseline';
const artifacts = fileURLToPath(new URL('evidence/' + mode + '/', import.meta.url));
await mkdir(artifacts, { recursive: true });
const play = await startDisposableScry();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
page.setDefaultTimeout(6000);
const observations = { mode, executable: process.env.SCRY_EXECUTABLE ?? null, chrome: await browser.version(), node: process.version, events: [] };
try {
  await page.goto(play.url);
  const flint = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Flint$/ }) });
  await flint.locator('.tree button').filter({ hasText: play.fixture.filename }).click();
  const flow = flint.locator('.folio:visible [data-block="' + play.fixture.block + '"] .flow').first();
  await flow.waitFor();
  async function select(phrase) {
    await flow.focus();
    return flow.evaluate((element, phrase) => {
      const start = element.textContent.indexOf(phrase);
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      function endpoint(at) {
        walker.currentNode = element;
        for (let node; (node = walker.nextNode());) {
          if (at <= node.length) return [node, at];
          at -= node.length;
        }
        throw Error('Fixture range absent');
      }
      getSelection().setBaseAndExtent(...endpoint(start), ...endpoint(start + phrase.length));
      const box = getSelection().getRangeAt(0).getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    }, phrase);
  }
  await page.evaluate(() => {
    window.elwTrace = [];
    const label = target => target instanceof Element
      ? (target.className + ' ' + (target.getAttribute('aria-label') ?? '')).trim().slice(0, 100)
      : String(target);
    for (const eventName of ['pointerdown','mousedown','contextmenu','pointerup','mouseup','click','focusin','focusout','keydown','keyup']) {
      document.addEventListener(eventName, event => {
        const entry = { type: event.type, button: event.button, ctrl: event.ctrlKey, key: event.key,
          target: label(event.target), active: label(document.activeElement), menu: !!document.querySelector('.context-menu-root'),
          selection: getSelection()?.toString(), trusted: event.isTrusted };
        window.elwTrace.push(entry);
        queueMicrotask(() => { entry.afterMenu = !!document.querySelector('.context-menu-root'); entry.afterFocus = label(document.activeElement); });
      }, true);
    }
  });
  // First inspect the reported toolbar route before any control-click.
  await select('the painter');
  if (mode === 'baseline') {
    await flint.getByRole('button', { name: 'Scry', exact: true }).click();
    const general = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Scry$/ }) });
    await general.waitFor();
    observations.toolbar = { title: await general.locator('.titlebar strong').textContent(),
      initialQuery: await general.locator('input').first().inputValue() };
    await page.screenshot({ path: join(artifacts, 'toolbar-route.png') });
    await general.locator('.titlebar button').last().click();
  } else {
    await flint.getByRole('button', { name: 'Link to Entity…', exact: true }).click();
    const elw = page.getByRole('dialog', { name: 'Entity Linking Window' });
    await elw.waitFor();
    observations.toolbar = { exactSource: await elw.locator('.scry-source').textContent(), initialQuery: await elw.getByRole('searchbox').inputValue() };
    await page.screenshot({ path: join(artifacts, 'toolbar-route.png') });
    await elw.getByRole('button', { name: 'Cancel', exact: true }).click();
    await elw.waitFor({ state: 'hidden' });
    await select('the painter');
    await page.keyboard.press('End');
    await flint.getByRole('button', { name: 'Link to Entity…', exact: true }).click();
    await page.locator('#notice').getByText('Select eligible native text to link to an Entity.').waitFor();
    observations.noRangeRefused = await elw.count() === 0;
  }
  const point = await select('the painter');
  await page.evaluate(() => window.elwTrace = []);
  await page.mouse.move(point.x, point.y);
  await page.keyboard.down('Control');
  await page.mouse.down({ button: 'left' });
  observations.menuAfterPress = await page.locator('.context-menu-root').count();
  await page.mouse.up({ button: 'left' });
  observations.menuAfterRelease = await page.locator('.context-menu-root').count();
  await page.keyboard.up('Control');
  observations.menuAfterControlRelease = await page.locator('.context-menu-root').count();
  observations.events = await page.evaluate(() => window.elwTrace);
  await page.screenshot({ path: join(artifacts, 'control-click.png') });
  // If Chromium did not deliver a contextual event during the platform
  // sequence, record that limit; independently exercise a conventional
  // secondary-click and keyboard entrance on the actual owner.
  if (mode === 'candidate') {
    await page.getByRole('menuitem', { name: 'Link to Entity…', exact: true }).click();
    const elw = page.getByRole('dialog', { name: 'Entity Linking Window' });
    await elw.waitFor();
    observations.contextual = { exactSource: await elw.locator('.scry-source').textContent(), initialQuery: await elw.getByRole('searchbox').inputValue() };
    await elw.getByRole('button', { name: 'Cancel', exact: true }).click();
    await elw.waitFor({ state: 'hidden' });
  } else await page.keyboard.press('Escape');
  const secondary = await select('the painter');
  await page.mouse.click(secondary.x, secondary.y, { button: 'right' });
  observations.secondaryMenu = await page.locator('.context-menu-root').count();
  await page.keyboard.press('Escape');
  await select('the painter');
  await page.keyboard.press('Shift+F10');
  observations.keyboardMenu = await page.locator('.context-menu-root').count();
  await page.keyboard.press('Escape');
  if (mode === 'candidate') {
    assert.deepEqual(observations.toolbar, { exactSource: 'the painter', initialQuery: 'the painter' });
    assert.deepEqual(observations.contextual, observations.toolbar);
    assert.equal(observations.noRangeRefused, true);
    for (const key of ['menuAfterPress', 'menuAfterRelease', 'menuAfterControlRelease', 'secondaryMenu', 'keyboardMenu'])
      assert.equal(observations[key], 1, key);
  }
  console.log(JSON.stringify(observations));
  await writeFile(join(artifacts, 'entry-trace.json'), JSON.stringify(observations, null, 2) + '\n');
} finally {
  await browser.close();
  await play.stop();
  await rm(play.scratch, { recursive: true, force: true });
}
