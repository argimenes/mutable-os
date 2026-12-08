import assert from 'node:assert/strict';

export async function qualifyTopology({ getPage, named, select, disk, restart }) {
  await named('Block Topology Laboratory', 'Topology.ink');
  const pane = () => getPage().locator('.pane').first();
  const block = (id) => pane().locator('[data-block="' + id + '"]');
  const field = (id) => block(id).locator('.flow');
  const click = (label) => pane().getByRole('button', { name: label, exact: true }).click();
  const focused = async (id, gap) => {
    await getPage().waitForFunction(
      ({ id, gap }) =>
        document.activeElement?.closest('[data-block]')?.dataset.block === id &&
        (gap === undefined || getSelection().focusOffset === gap),
      { id, gap },
      { timeout: 2500 },
    );
  };
  const key = (key) => getPage().keyboard.press(key);
  const caret = async (id, unit) => {
    const f = field(id);
    const at = unit ?? (await f.textContent()).length;
    await select(f, at, at);
  };
  const order = () =>
    block('sequence')
      .locator(':scope > section > div:first-of-type > [data-block]')
      .evaluateAll((els) => els.map((e) => e.dataset.block));
  await caret('opening');
  await key('ArrowRight');
  await focused('excerpt-text', 0);
  await caret('tab-intro');
  assert.equal(await block('grid').count(), 0);
  await key('ArrowRight');
  await focused('north-west', 0);
  assert.equal(await block('tab-intro').count(), 0);
  await caret('north-west');
  await key('ArrowRight');
  await focused('upper', 0);
  await caret('upper', 3);
  await key('ArrowDown');
  await focused('south-east', 3);
  await key('ArrowUp');
  await focused('lower', 3);
  await caret('lower');
  await key('ArrowRight');
  await focused('lower');
  await click('Next area');
  await focused('central-a', 0);
  await click('Left margin');
  await focused('note-a', 0);
  await key('ArrowLeft');
  await focused('note-a', 0);
  // Force a soft wrap in existing text. The first Down stays native on the Text;
  // only the second Down, on the last visual line, transfers to the next Block.
  const note = field('note-a');
  const originalStyle = await note.evaluate((el) => {
    const style = el.style.cssText;
    el.style.font = '16px/20px monospace';
    el.style.inlineSize = '5ch';
    return style;
  });
  await caret('note-a', 1);
  await key('ArrowDown');
  await focused('note-a');
  const secondLine = await note.evaluate((el) => {
    const selection = getSelection();
    const start = document.createRange();
    start.setStart(el.firstChild, 1);
    start.collapse(true);
    if (selection.getRangeAt(0).getBoundingClientRect().top <= start.getBoundingClientRect().top)
      throw Error('Down did not reach the wrapped line');
    return selection.focusOffset;
  });
  await key('ArrowDown');
  await focused('note-b', secondLine);
  await caret('note-b', 1);
  await key('ArrowUp');
  await focused('note-a', 1);
  await key('ArrowUp');
  await focused('note-a', 1);
  await note.evaluate((el, style) => {
    el.style.cssText = style;
  }, originalStyle);
  await caret('note-b');
  await key('ArrowDown');
  await focused('note-b', 'Reeds visible'.length);
  await caret('note-a');
  await key('ArrowRight');
  await focused('note-b', 0);
  await caret('note-b');
  await key('ArrowRight');
  await focused('note-b');
  await caret('shell-text');
  await key('ArrowRight');
  await focused('shell-text', 'Shell fragments'.length);
  await click('Central Document');
  await focused('central-a', 0);
  await caret('central-a', 3);
  await click('Grid');
  await focused('lower');
  await click('Margins');
  await focused('central-a', 3);
  await click('Passage');
  await focused('tab-intro');
  const itinerary = [
    'list-before',
    'bank-text',
    'reeds-text',
    'stem-text',
    'silt-text',
    'estuary-text',
    'list-after',
  ];
  for (const [i, id] of itinerary.slice(0, -1).entries()) {
    await caret(id);
    await key('ArrowRight');
    await focused(itinerary[i + 1], 0);
  }
  for (let i = itinerary.length - 1; i > 0; i--) {
    await caret(itinerary[i], 0);
    await key('ArrowLeft');
    await focused(itinerary[i - 1], (await field(itinerary[i - 1]).textContent()).length);
  }
  await block('sequence').getByRole('button', { name: 'Move first Block to end' }).click();
  assert.deepEqual(await order(), ['quote', 'opening']);
  await caret('opening', 0);
  const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
  await key(modifier + '+z');
  assert.deepEqual(await order(), ['opening', 'quote']);
  await key(modifier + '+Shift+z');
  assert.deepEqual(await order(), ['quote', 'opening']);
  // A peer occurrence has its own active tab.
  await click('New view');
  const peer = getPage().locator('.pane').last();
  await peer.getByRole('button', { name: 'Grid', exact: true }).click();
  assert.equal(await block('grid').count(), 0);
  assert.equal(await peer.locator('[data-block="grid"]').count(), 1);
  await peer.getByRole('button', { name: 'Close', exact: true }).click();
  await caret('opening');
  await block('tabs').evaluate((el) => {
    let changes = 0;
    const counted = new MutationObserver((records) => {
      changes += records.length;
    });
    counted.observe(el, { subtree: true, attributes: true, characterData: true, childList: true });
    window.topologyChanges = () => {
      changes += counted.takeRecords().length;
      counted.disconnect();
      return changes;
    };
  });
  await getPage().keyboard.insertText(' 🌊');
  assert.equal(await getPage().evaluate(() => window.topologyChanges()), 0);
  await key(modifier + '+s');
  await getPage()
    .getByText(/Saved Topology.ink at revision/)
    .waitFor();
  await getPage().getByRole('button', { name: 'Save Workspace', exact: true }).click();
  await getPage().getByText('Workspace saved.', { exact: true }).waitFor();
  const saved = await disk('Topology.ink');
  assert.equal(saved.blocks.find((b) => b.id === 'opening').data.text, 'At the river mouth 🌊');
  assert.equal(saved.relations.find((e) => e.id === 'owns-opening').order, 1);
  await restart();
  await field('opening').waitFor();
  assert.equal(
    await block('samples').locator('[data-block="stem-text"] .flow').textContent(),
    'Stem sample',
  );
  await caret('stem-text');
  await key('ArrowRight');
  await focused('silt-text', 0);
  assert.deepEqual(await order(), ['quote', 'opening']);
  assert.equal(await field('opening').textContent(), 'At the river mouth 🌊');
  assert.equal(await block('grid').count(), 0);
  await click('Grid');
  await focused('north-west');
  // Logical forward is physical left for this Hebrew passage. The emoji occupies two UTF-16 units.
  await field('excerpt-text').evaluate((el) => {
    el.dir = 'rtl';
  });
  await field('excerpt-text').fill('אב🙂ג');
  await caret('excerpt-text');
  await key('ArrowLeft');
  await focused('opening', 0);
  console.log(
    'Topology laboratory passed in Chrome, including mounted focus, isolated margins, peer tabs, structural history and a cold host/browser restart.',
  );
}
