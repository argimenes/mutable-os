/** Drive authored interactions from a mounted laboratory occurrence in Chromium. The
 * desktop runner supplies the browser, filename dialog, directed selection and disk
 * access. Visible focus, DOM state, observed network requests and explicit saved JSON give
 * independent checks of invocation behavior. */

/**
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — One mounted view of the active document.
 * [Tool scope](../../ontology/glossary.md#term-tool-scope) — Temporary input routing for a palette, search or menu.
 * [Captured invocation](../../ontology/glossary.md#term-captured-invocation) — The target and selection against which a tool was opened.
 * [Caret](../../ontology/glossary.md#concept-selection) — The browser focus offset in the active text node, measured in UTF-16 units.
 */

import assert from 'node:assert/strict';

/** Open an Interaction document and exercise traversal, split/history, tool scopes and
 * invocation cancellation through real gestures. Use the active occurrence’s caret and the
 * peer’s content to distinguish focus ownership from shared durable edits. */
export async function qualifyInteractions({
  page,
  submitFilenameDialog,
  setDirectedUtf16Selection,
  readSavedJson,
}) {
  const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
  await submitFilenameDialog('Interaction Laboratory', 'Interaction.ink');
  const pane = page.locator('.pane').first();
  const locateBlockTextbox = (id, host = pane) =>
    host.locator('[data-block="' + id + '"] .flow').first();
  const pressKey = (keystroke) => page.keyboard.press(keystroke);
  /** Wait for the expected focused Block and, when supplied, its native UTF-16 focus
   * offset. This observes the mounted occurrence after queued focus effects. */
  const assertCaretAtUtf16Gap = (id, unitGap) =>
    page.waitForFunction(
      ({ id, gap: unitGap }) =>
        document.activeElement?.closest('[data-block]')?.dataset.block === id &&
        (unitGap === undefined || getSelection().focusOffset === unitGap),
      { id, gap: unitGap },
    );
  const panel = page.getByRole('dialog');
  // Each string is the expected Block ID in physical down-arrow order for this nested List.
  // Caret checks use the UTF-16 offset observed in the mounted text; a missing offset
  // requests identity-only verification.
  const route = [
    'list-before',
    'bank-text',
    'reeds-text',
    'stem-text',
    'silt-text',
    'estuary-text',
    'list-after',
  ];
  await setDirectedUtf16Selection(locateBlockTextbox(route[0]), 2, 2);
  for (const id of route.slice(1)) {
    await pressKey('ArrowDown');
    await assertCaretAtUtf16Gap(id, 2);
  }
  for (const id of route.slice(0, -1).reverse()) {
    await pressKey('ArrowUp');
    await assertCaretAtUtf16Gap(id, 2);
  }
  await setDirectedUtf16Selection(locateBlockTextbox('estuary-text'), 3, 3);
  await pressKey('Enter');
  const splitId = await page.evaluate(
    () => document.activeElement.closest('[data-block]').dataset.block,
  );
  assert.equal(await locateBlockTextbox(splitId).textContent(), 'uary');
  await assertCaretAtUtf16Gap(splitId, 0);
  await pressKey(modifier + '+z');
  await assertCaretAtUtf16Gap('estuary-text', 3);
  await pressKey(modifier + '+Shift+z');
  await assertCaretAtUtf16Gap(splitId, 0);
  await pressKey(modifier + '+z');
  await assertCaretAtUtf16Gap('estuary-text', 3);
  await setDirectedUtf16Selection(locateBlockTextbox('reeds-text'), 2, 2);
  await pressKey('Shift+Tab');
  await assertCaretAtUtf16Gap('reeds-text', 2);
  const getOwningBlockId = (id) =>
    pane
      .locator('[data-block="' + id + '"]')
      .evaluate((el) => el.parentElement.closest('[data-block]').dataset.block);
  assert.equal(await getOwningBlockId('reeds'), 'itinerary');
  assert.equal(await getOwningBlockId('silt'), 'samples');
  await pressKey(modifier + '+z');
  assert.equal(await getOwningBlockId('reeds'), 'features');
  await setDirectedUtf16Selection(locateBlockTextbox('reeds-text'), 2, 2);
  await locateBlockTextbox('reeds-text').click({ button: 'right' });
  await panel.getByRole('button', { name: 'Outdent items' }).click();
  assert.equal(await getOwningBlockId('reeds'), 'itinerary');
  await setDirectedUtf16Selection(locateBlockTextbox('reeds-text'), 1, 1);
  await pressKey(modifier + '+z');
  await setDirectedUtf16Selection(locateBlockTextbox('reeds-text'), 2, 2);
  await pressKey(modifier + '+/');
  await panel.getByRole('textbox').fill('promote');
  await pressKey('Enter');
  assert.equal(await getOwningBlockId('reeds'), 'itinerary');
  await pane.locator('[data-block="sequence"] h3').first().click({ button: 'right' });
  await panel.getByRole('button', { name: 'Append Text Block' }).waitFor();
  await pressKey('Escape');
  await setDirectedUtf16Selection(locateBlockTextbox('opening'), 0, 0);
  await pressKey('/');
  await panel.getByRole('textbox').fill('grid 3');
  await pressKey('Enter');
  await pane.locator('.grid-cells .flow').first().waitFor();
  assert.equal(await pane.locator('.grid-cells .flow').count(), 3);
  await pane.locator('.grid-cells .flow').first().click({ button: 'right' });
  assert(await panel.getByRole('button', { name: 'Mark cell text' }).isDisabled());
  await pressKey('Escape');
  for (const name of ['Red', 'Blue']) {
    await setDirectedUtf16Selection(locateBlockTextbox('opening'), 0, 5);
    await pane
      .locator('[data-block="opening"]')
      .getByRole('button', { name: 'Mark ' + name })
      .click();
  }
  await setDirectedUtf16Selection(locateBlockTextbox('opening'), 1, 2);
  await pressKey(modifier + '+/');
  await panel.getByRole('textbox').fill('delete');
  assert.equal(await panel.locator('.interaction-results button').count(), 3);
  await pressKey('Enter');
  await panel.getByText(/Choose a specific operation/).waitFor();
  await pressKey('Escape');
  await pressKey(modifier + '+z');
  await pressKey(modifier + '+z');
  await setDirectedUtf16Selection(locateBlockTextbox('opening'), 0, 0);
  await pressKey('/');
  await pressKey('/');
  assert.match(await locateBlockTextbox('opening').textContent(), /^\/Dodgson/);
  await pressKey(modifier + '+z');
  await pane.getByRole('button', { name: 'New view', exact: true }).click();
  const peer = page.locator('.pane').last();
  await setDirectedUtf16Selection(locateBlockTextbox('opening'), 1, 3);
  await locateBlockTextbox('opening').dispatchEvent('contextmenu', { clientX: 0, clientY: 0 });
  const menuCommand = panel.getByRole('button', { name: 'Delete selected text' });
  await menuCommand.waitFor();
  await setDirectedUtf16Selection(locateBlockTextbox('opening', peer), 0, 0);
  await page.keyboard.insertText('X');
  await menuCommand.click();
  await panel.getByText(/Source changed/).waitFor();
  await panel.getByRole('button', { name: 'Close interaction' }).click();
  await setDirectedUtf16Selection(locateBlockTextbox('opening'), 1, 8);
  await pressKey(modifier + '+Shift+e');
  const search = panel.getByRole('textbox');
  const observedRequests = [];
  const recordRequestUrl = (request) => observedRequests.push(request.url());
  page.on('request', recordRequestUrl);
  await search.fill('Carroll');
  await search.dispatchEvent('keydown', { key: 'ArrowDown', isComposing: true });
  assert.equal(await panel.locator('[aria-current="true"]').textContent(), 'Lewis Carroll');
  await panel.getByRole('button', { name: 'Lewis Carroll' }).click({ button: 'right' });
  await panel.getByRole('menu').getByRole('button', { name: 'Mark matching passages' }).waitFor();
  await pressKey('Escape');
  await pressKey('ArrowDown');
  assert.equal(await search.evaluate((el) => document.activeElement === el), true);
  assert.equal(await page.evaluate(() => CSS.highlights.get('chrysalis-preview')?.size), 2);
  assert.deepEqual(observedRequests, []);
  page.off('request', recordRequestUrl);
  await setDirectedUtf16Selection(locateBlockTextbox('opening', peer), 0, 0);
  await page.keyboard.insertText('Y');
  assert.equal(await page.evaluate(() => CSS.highlights.has('chrysalis-preview')), false);
  await search.focus();
  await pressKey('Enter');
  await panel.getByText(/Refresh matches before applying/).waitFor();
  await panel.getByRole('button', { name: 'Refresh matches', exact: true }).click();
  await pressKey('Enter');
  await panel.getByText(/Marked matching passages/).waitFor();
  await peer.locator('li.trial-red').nth(1).waitFor();
  assert.equal(await peer.locator('li.trial-red').count(), 2);
  assert.equal(await search.evaluate((el) => document.activeElement === el), true);
  await pressKey('Escape');
  await assertCaretAtUtf16Gap('opening');
  await pressKey(modifier + '+z');
  await peer.locator('li.trial-red').first().waitFor({ state: 'detached' });
  await setDirectedUtf16Selection(locateBlockTextbox('opening'), 2, 9);
  await pressKey(modifier + '+Shift+e');
  await panel.getByRole('combobox').selectOption('Notebook');
  await search.fill('Dodgson');
  await peer.getByRole('button', { name: 'Close', exact: true }).dispatchEvent('click');
  await panel.getByRole('button', { name: 'Charles Dodgson' }).waitFor();
  await pane.getByRole('button', { name: 'New view', exact: true }).dispatchEvent('click');
  await page.locator('.pane').nth(1).waitFor();
  await search.fill('Carroll');
  await pane.getByRole('button', { name: 'Close', exact: true }).dispatchEvent('click');
  await panel.waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => CSS.highlights.has('chrysalis-preview')), false);
  await peer.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByText(/Saved Interaction.ink/).waitFor();
  const file = await readSavedJson('Interaction.ink');
  assert(file.blocks.some((b) => b.type === 'core/grid@1' && b.data.columns === 3));
  assert.equal(file.standoff.length, 0);
  console.log(
    'Interaction laboratory passed in Chrome with recursive vertical traversal, three Outdent modalities, Grid creation, literal slash, peer invalidation, collective marks, focus and teardown.',
  );
}
