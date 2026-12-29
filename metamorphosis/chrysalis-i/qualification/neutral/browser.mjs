/** Mounted neutral composition. DOM selections are UTF-16, native marks use scalars.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) is one
 * presentation. A [Text gap](../../../ontology/glossary.md#term-text-gap) counts scalars. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { openCompositionReview } from './review.mjs';
const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))(
  'playwright-core',
);

const server = await openCompositionReview();
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(3500);
const errors = [];
page.on('pageerror', (e) => errors.push(e.stack));
page.on('console', (e) => {
  if (e.type() === 'error') errors.push(e.text());
});
const click = (id) => page.locator('#' + id).click();
const choose = (id) => page.selectOption('#chosen', id);
const field = (id, region = 'primary') => page.locator('#' + region + ' [data-block="' + id + '"] .flow');
const inspect = () => page.evaluate(() => window.inspectGraph());
const domOrder = (region) =>
  page
    .locator('#' + region + ' [data-block="K"] > .composite > div > [data-block]')
    .evaluateAll((nodes) => nodes.map((n) => n.dataset.block).join(''));
/** Set the actual final DOM gap. macOS End can scroll without moving the caret. */
async function placeAtEnd(locator) {
  await locator.evaluate((n) => {
    n.focus();
    const selection = document.getSelection();
    selection.selectAllChildren(n);
    selection.collapseToEnd();
  });
}
async function checkOrder(order, revision) {
  const state = await inspect();
  assert.equal(state.revision, revision);
  assert.equal(state.order.join(''), order);
  for (const region of ['primary', 'observer']) assert.equal(await domOrder(region), order);
  assert.equal(await page.locator('#notice').innerText(), '');
}
try {
  console.log('Chrome', browser.version());
  await page.goto(server.url + '?observe');
  await field('A').waitFor();
  await checkOrder('ABN', 0);
  assert.equal((await inspect()).owner, null);
  assert.ok(await field('A').evaluate((n) => n === document.activeElement));
  assert.equal(await field('C').innerText(), 'Nested text');
  assert.equal(await page.locator('#observer button, #control .flow').count(), 0);
  assert.equal(await field('A', 'observer').getAttribute('contenteditable'), 'false');
  assert.equal(await page.locator('style[data-mutable-asset="foundation/text-focus@1"]').count(), 1);
  console.log('PASS native principal entry, nested N/C, empty independent K2, scoped style and observer');
  await choose('A');
  await click('open');
  const child = field('A', 'child');
  const stale = await child.elementHandle();
  await child.focus();
  await page.keyboard.insertText('a🙂');
  assert.equal(await field('A').innerText(), 'a🙂');
  assert.equal(await field('A', 'observer').innerText(), 'a🙂');
  await field('B').focus();
  await page.keyboard.insertText('two');
  await child.evaluate((n) => {
    n.focus();
    const text = document.createTreeWalker(n, NodeFilter.SHOW_TEXT).nextNode();
    document.getSelection().setBaseAndExtent(text, 3, text, 1);
  });
  await page.locator('#child').getByRole('button', { name: 'Mark Bold' }).click();
  const marks = (await inspect()).marks;
  assert.equal(marks.length, 1);
  assert.deepEqual([marks[0].type, marks[0].start, marks[0].end], ['core/bold@1', 1, 2]);
  await choose('B');
  await click('add');
  await checkOrder('ABXN', 4);
  await choose('B');
  await click('earlier');
  await checkOrder('BAXN', 5);
  await choose('A');
  page.once('dialog', (dialog) => dialog.accept());
  await click('remove');
  await checkOrder('BXN', 6);
  assert.equal(await child.count(), 0);
  console.log(
    'PASS exact six authored effects, shared projection, native Bold [1,2), insertion, movement and retirement',
  );
  await click('back');
  await checkOrder('BAXN', 7);
  assert.deepEqual((await inspect()).marks, marks);
  assert.equal(await field('A').innerText(), 'a🙂');
  await stale.evaluate((n) =>
    n.dispatchEvent(
      new InputEvent('beforeinput', { data: 'late', inputType: 'insertText', cancelable: true }),
    ),
  );
  await choose('A');
  await click('open');
  await page.locator('#child').getByRole('button', { name: 'Undo', exact: true }).click();
  await checkOrder('ABXN', 8);
  assert.equal(await child.innerText(), 'a🙂');
  await click('back');
  await checkOrder('ABN', 9);
  await click('back');
  assert.deepEqual((await inspect()).marks, []);
  await click('back');
  assert.equal(await field('B').textContent(), '');
  assert.equal(await field('A').innerText(), 'a🙂');
  await click('back');
  assert.equal(await child.textContent(), '');
  for (let step = 0; step < 6; step++) await click('next');
  await checkOrder('BXN', 18);
  assert.equal((await inspect()).other, 0);
  console.log('PASS restored A reverses B movement, six Undo and six Redo, stale input excluded');
  await choose('C');
  await page.selectOption('#destination', 'K');
  await click('move');
  await checkOrder('BXNC', 19);
  await click('back');
  await checkOrder('BXN', 20);
  assert.equal(await page.locator('#observer [data-block="N"] .flow').innerText(), 'Nested text');
  await choose('N');
  await click('open');
  await click('toggle');
  assert.equal(await page.locator('#primary .flow').count(), 0);
  await placeAtEnd(field('C', 'child'));
  await page.keyboard.type('!');
  assert.equal(await field('C', 'observer').innerText(), 'Nested text!');
  await click('toggle');
  assert.equal(await field('C').innerText(), 'Nested text!');
  await placeAtEnd(field('B'));
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.activeElement.closest('[data-block]')?.dataset.block === 'X');
  console.log(
    'PASS reparent and inverse, child editing while K closed, remount and native boundary navigation',
  );
  await click('another');
  await page.keyboard.type('peer');
  await page.keyboard.press('Backspace');
  assert.equal(await field('A', 'control').innerText(), 'pee');
  page.once('dialog', (dialog) => dialog.accept());
  await click('dispose');
  assert.equal(
    await page.locator('#primary [data-block],#observer [data-block],#child [data-block]').count(),
    0,
  );
  assert.equal(await field('A', 'control').innerText(), 'pee');
  assert.deepEqual(errors, []);
  console.log('PASS deliberate disposal closes all graph occurrences, separate graph remains editable');
} catch (error) {
  console.error(errors, await page.locator('body').innerText());
  throw error;
} finally {
  await browser.close();
  server.close();
}
