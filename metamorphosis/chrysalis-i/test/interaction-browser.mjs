import assert from 'node:assert/strict';

export async function qualifyInteractions({ page, named, select, disk }) {
  const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
  await named('Interaction Laboratory', 'Interaction.ink');
  const pane = page.locator('.pane').first();
  const flow = (id, host = pane) => host.locator('[data-block="' + id + '"] .flow').first();
  const key = (k) => page.keyboard.press(k);
  const focused = (id, gap) =>
    page.waitForFunction(
      ({ id, gap }) =>
        document.activeElement?.closest('[data-block]')?.dataset.block === id &&
        (gap === undefined || getSelection().focusOffset === gap),
      { id, gap },
    );
  const panel = page.getByRole('dialog');
  const route = [
    'list-before',
    'bank-text',
    'reeds-text',
    'stem-text',
    'silt-text',
    'estuary-text',
    'list-after',
  ];
  await select(flow(route[0]), 2, 2);
  for (const id of route.slice(1)) {
    await key('ArrowDown');
    await focused(id, 2);
  }
  for (const id of route.slice(0, -1).reverse()) {
    await key('ArrowUp');
    await focused(id, 2);
  }
  await select(flow('estuary-text'), 3, 3);
  await key('Enter');
  const splitId = await page.evaluate(
    () => document.activeElement.closest('[data-block]').dataset.block,
  );
  assert.equal(await flow(splitId).textContent(), 'uary');
  await focused(splitId, 0);
  await key(modifier + '+z');
  await focused('estuary-text', 3);
  await key(modifier + '+Shift+z');
  await focused(splitId, 0);
  await key(modifier + '+z');
  await focused('estuary-text', 3);
  await select(flow('reeds-text'), 2, 2);
  await key('Shift+Tab');
  await focused('reeds-text', 2);
  const parent = (id) =>
    pane
      .locator('[data-block="' + id + '"]')
      .evaluate((el) => el.parentElement.closest('[data-block]').dataset.block);
  assert.equal(await parent('reeds'), 'itinerary');
  assert.equal(await parent('silt'), 'samples');
  await key(modifier + '+z');
  assert.equal(await parent('reeds'), 'features');
  await select(flow('reeds-text'), 2, 2);
  await flow('reeds-text').click({ button: 'right' });
  await panel.getByRole('button', { name: 'Outdent items' }).click();
  assert.equal(await parent('reeds'), 'itinerary');
  await select(flow('reeds-text'), 1, 1);
  await key(modifier + '+z');
  await select(flow('reeds-text'), 2, 2);
  await key(modifier + '+/');
  await panel.getByRole('textbox').fill('promote');
  await key('Enter');
  assert.equal(await parent('reeds'), 'itinerary');
  await pane.locator('[data-block="sequence"] h3').first().click({ button: 'right' });
  await panel.getByRole('button', { name: 'Append Text Block' }).waitFor();
  await key('Escape');
  await select(flow('opening'), 0, 0);
  await key('/');
  await panel.getByRole('textbox').fill('grid 3');
  await key('Enter');
  await pane.locator('.grid-cells .flow').first().waitFor();
  assert.equal(await pane.locator('.grid-cells .flow').count(), 3);
  await pane.locator('.grid-cells .flow').first().click({ button: 'right' });
  assert(await panel.getByRole('button', { name: 'Mark cell text' }).isDisabled());
  await key('Escape');
  for (const name of ['Red', 'Blue']) {
    await select(flow('opening'), 0, 5);
    await pane
      .locator('[data-block="opening"]')
      .getByRole('button', { name: 'Mark ' + name })
      .click();
  }
  await select(flow('opening'), 1, 2);
  await key(modifier + '+/');
  await panel.getByRole('textbox').fill('delete');
  assert.equal(await panel.locator('.interaction-results button').count(), 3);
  await key('Enter');
  await panel.getByText(/Choose a specific operation/).waitFor();
  await key('Escape');
  await key(modifier + '+z');
  await key(modifier + '+z');
  await select(flow('opening'), 0, 0);
  await key('/');
  await key('/');
  assert.match(await flow('opening').textContent(), /^\/Dodgson/);
  await key(modifier + '+z');
  await pane.getByRole('button', { name: 'New view', exact: true }).click();
  const peer = page.locator('.pane').last();
  await select(flow('opening'), 1, 3);
  await flow('opening').dispatchEvent('contextmenu', { clientX: 0, clientY: 0 });
  const menuCommand = panel.getByRole('button', { name: 'Delete selected text' });
  await menuCommand.waitFor();
  await select(flow('opening', peer), 0, 0);
  await page.keyboard.insertText('X');
  await menuCommand.click();
  await panel.getByText(/Source changed/).waitFor();
  await panel.getByRole('button', { name: 'Close interaction' }).click();
  await select(flow('opening'), 1, 8);
  await key(modifier + '+Shift+e');
  const search = panel.getByRole('textbox');
  const io = [];
  const countRequests = (req) => io.push(req.url());
  page.on('request', countRequests);
  await search.fill('Carroll');
  await search.dispatchEvent('keydown', { key: 'ArrowDown', isComposing: true });
  assert.equal(await panel.locator('[aria-current="true"]').textContent(), 'Lewis Carroll');
  await panel.getByRole('button', { name: 'Lewis Carroll' }).click({ button: 'right' });
  await panel.getByRole('menu').getByRole('button', { name: 'Mark matching passages' }).waitFor();
  await key('Escape');
  await key('ArrowDown');
  assert.equal(await search.evaluate((el) => document.activeElement === el), true);
  assert.equal(await page.evaluate(() => CSS.highlights.get('chrysalis-preview')?.size), 2);
  assert.deepEqual(io, []);
  page.off('request', countRequests);
  await select(flow('opening', peer), 0, 0);
  await page.keyboard.insertText('Y');
  assert.equal(await page.evaluate(() => CSS.highlights.has('chrysalis-preview')), false);
  await search.focus();
  await key('Enter');
  await panel.getByText(/Refresh matches before applying/).waitFor();
  await panel.getByRole('button', { name: 'Refresh matches', exact: true }).click();
  await key('Enter');
  await panel.getByText(/Marked matching passages/).waitFor();
  await peer.locator('li.trial-red').nth(1).waitFor();
  assert.equal(await peer.locator('li.trial-red').count(), 2);
  assert.equal(await search.evaluate((el) => document.activeElement === el), true);
  await key('Escape');
  await focused('opening');
  await key(modifier + '+z');
  await peer.locator('li.trial-red').first().waitFor({ state: 'detached' });
  await select(flow('opening'), 2, 9);
  await key(modifier + '+Shift+e');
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
  const file = await disk('Interaction.ink');
  assert(file.blocks.some((b) => b.type === 'core/grid@1' && b.data.columns === 3));
  assert.equal(file.standoff.length, 0);
  console.log(
    'Interaction laboratory passed in Chrome with recursive vertical traversal, three Outdent modalities, Grid creation, literal slash, peer invalidation, collective marks, focus and teardown.',
  );
}
