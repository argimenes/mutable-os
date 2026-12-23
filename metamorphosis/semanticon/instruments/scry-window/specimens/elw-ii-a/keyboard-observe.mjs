/** Witness the historical ELW's real pointer and keyboard handoff between
 * native filters, the query and the result list. A separate disposable
 * Cabinet and Chrome context belong to each run.
 * Glossary: [Entity](../../../../../ontology/glossary.md#concept-entity),
 * [Witness](../../../../../ontology/glossary.md#term-witness).
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { startDisposableRefinement } from './launch.mjs';
import { filename } from '../scry-window-i/seed.mjs';

const { chromium } = createRequire(new URL('../../../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const play = await startDisposableRefinement();
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  const errors = [];
  const requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/file')
      requests.push(request.postDataJSON().op);
  });
  await page.goto(play.url);
  const flint = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Flint$/ }) });
  await flint.locator('.tree button').filter({ hasText: filename }).click();
  const flow = flint.locator('.folio:visible [data-block="text"] .flow').first();
  await flow.focus();
  // Prepare a real reverse DOM selection at UTF-16 boundaries in this known
  // phrase; Flint still captures and admits the exact native scalar extent.
  await flow.evaluate(element => {
    const phrase = 'the painter';
    const start = element.textContent.indexOf(phrase);
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    function endpoint(offset) {
      walker.currentNode = element;
      for (let node; (node = walker.nextNode()); ) {
        if (offset <= node.length) return [node, offset];
        offset -= node.length;
      }
      throw Error('Fixture selection outside the flow');
    }
    getSelection().setBaseAndExtent(...endpoint(start + phrase.length), ...endpoint(start));
  });
  await flint.getByRole('button', { name: 'Link to Entity…', exact: true }).click();
  const elw = page.getByRole('dialog', { name: 'Entity Linking Window' });
  const query = elw.getByRole('searchbox', { name: 'Find Entity' });
  const candidates = elw.locator('.scry-candidate');
  const nominated = elw.locator('.scry-candidate[aria-pressed="true"]');
  const radio = label => elw.getByRole('radio', { name: label, exact: true });
  const link = elw.getByRole('button', { name: 'Link', exact: true });
  const waitResults = async () => {
    await elw.locator('.scry-coverage').filter({ hasText: '22 matching entities found in the Cabinet' }).waitFor();
    await candidates.nth(19).waitFor();
  };
  const focused = locator => locator.evaluate(element => element === document.activeElement);
  const key = locator => locator.getAttribute('data-key');
  const writes = () => requests.filter(op => op === 'knowledge-write').length;
  const searches = () => requests.filter(op => op === 'knowledge-search').length;

  await query.fill('Leonardo');
  await waitResults();
  // Actual pointer selection, with no test-driven focus restoration.
  await radio('Descending').click();
  await waitResults();
  await page.waitForFunction(() => document.activeElement?.getAttribute('type') === 'search', undefined, { timeout: 3000 })
    .catch(() => { throw Error('Pointer filter did not return focus to Find Entity'); });
  const beforeNavigation = searches();
  const beforeWrite = writes();
  await page.keyboard.press('ArrowDown');
  assert.equal(await key(nominated), await key(candidates.first()));
  await page.keyboard.press('ArrowDown');
  assert.equal(await key(nominated), await key(candidates.nth(1)));
  await page.keyboard.press('ArrowUp');
  assert.equal(await key(nominated), await key(candidates.first()));
  assert.equal(await focused(query), true);
  assert.equal(searches(), beforeNavigation);
  assert.equal(writes(), beforeWrite);

  // Native keyboard filter movement changes only that group. Enter hands
  // keyboard focus back to search and never links or creates from a radio.
  await radio('Descending').focus();
  await page.keyboard.press('ArrowUp');
  await waitResults();
  assert.equal(await radio('Ascending').isChecked(), true);
  assert.equal(await focused(radio('Ascending')), true);
  assert.equal(await nominated.count(), 0);
  await page.keyboard.press('Enter');
  assert.equal(await focused(query), true);
  assert.equal(await nominated.count(), 0);
  assert.equal(writes(), beforeWrite);
  // Enter at a positive result with no explicit nominee must prompt.
  await page.keyboard.press('Enter');
  assert.equal(await nominated.count(), 0);
  assert.equal(await link.isEnabled(), false);
  assert.equal(writes(), beforeWrite);

  // Focusing a result itself has no effect. Arrow moves to the adjacent
  // eligible row, nominates it and retains list focus. Enter links only a
  // nominated row (the first Enter on another row just nominates it).
  await candidates.nth(3).focus();
  assert.equal(await nominated.count(), 0);
  const beforeRowNavigation = searches();
  await page.keyboard.press('ArrowDown');
  assert.equal(await focused(candidates.nth(4)), true);
  assert.equal(await key(nominated), await key(candidates.nth(4)));
  await page.keyboard.press('ArrowUp');
  assert.equal(await focused(candidates.nth(3)), true);
  assert.equal(await key(nominated), await key(candidates.nth(3)));
  assert.equal(searches(), beforeRowNavigation);
  assert.equal(writes(), beforeWrite);
  await candidates.nth(2).focus();
  await page.keyboard.press('Enter');
  assert.equal(await key(nominated), await key(candidates.nth(2)));
  assert.equal(await link.isEnabled(), true);
  assert.equal(writes(), beforeWrite);
  const selected = await candidates.nth(2).locator('.scry-candidate-name').textContent();
  await page.keyboard.press('Enter');
  await page.locator('#notice').getByText('Passage linked to ' + selected, { exact: true }).waitFor();
  await elw.waitFor({ state: 'hidden' });
  assert.equal(writes(), beforeWrite);
  assert.equal(errors.length, 0);
  const bundle = await readFile(new URL('../../../../../chrysalis-i/dist/mutable/app.js', import.meta.url));
  console.log(JSON.stringify({ executable: process.env.SCRY_EXECUTABLE ?? null, browser: await browser.version(),
    bundleSha256: createHash('sha256').update(bundle).digest('hex'), pointerFilterReturnsQuery: true,
    queryArrows: true, keyboardRadioNative: true, radioEnterReturnsQuery: true, unnominatedEnterRefused: true,
    rowArrowsKeepFocus: true, rowEnterNominatesThenLinks: true, navigationSearchRequests: 0,
    navigationGraphWrites: 0, linked: selected, errors }, null, 2));
} finally {
  await browser?.close();
  await play.stop();
}
