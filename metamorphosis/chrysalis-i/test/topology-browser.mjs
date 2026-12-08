/** Verify nested navigation, visible ordering and independent placement state in the
 * mounted topology laboratory. The test inspects DOM focus and saved relationships and
 * restarts the desktop. getPage resolves the active Chrome page after that restart. */

/**
 * Glossary
 * Lane — A particular role of a composite, such as one side of a margin layout.
 * Peer — A second occurrence of the same semantic document.
 * Soft wrap — A visual line break with no newline in the stored text.
 * Logical forward — Reading-order progression that may point left on screen in right-to-left
 * text.
 */

import assert from 'node:assert/strict';

/** Create the topology fixture through the desktop, drive physical key navigation and
 * edits, inspect both occurrences, then reconstruct the saved document. Helper offsets are
 * native UTF-16 gaps. */
export async function qualifyTopology({ getPage, named, select, disk, restart }) {
  await named('Block Topology Laboratory', 'Topology.ink');
  const pane = () => getPage().locator('.pane').first();
  const block = (id) => pane().locator('[data-block="' + id + '"]');
  const field = (id) => block(id).locator('.flow');
  const click = (label) => pane().getByRole('button', { name: label, exact: true }).click();
  /** Wait for the focused Block and optional DOM focus offset. An ID check alone would miss
   * a lost desired column or a caret placed inside the wrong scalar. */
  const assertCaret = async (id, unitGap) => {
    await getPage().waitForFunction(
      ({ id, gap: unitGap }) =>
        document.activeElement?.closest('[data-block]')?.dataset.block === id &&
        (unitGap === undefined || getSelection().focusOffset === unitGap),
      { id, gap: unitGap },
      { timeout: 2500 },
    );
  };
  const key = (key) => getPage().keyboard.press(key);
  const placeCaret = async (id, unit) => {
    const textbox = field(id);
    const unitGap = unit ?? (await textbox.textContent()).length;
    await select(textbox, unitGap, unitGap);
  };
  /** Read immediate rendered sequence children in DOM order, providing a presentation-side
   * check separate from persisted relationship ordering. */
  const visibleOrder = () =>
    block('sequence')
      .locator(':scope > section > div:first-of-type > [data-block]')
      .evaluateAll((els) => els.map((e) => e.dataset.block));
  await placeCaret('opening');
  await key('ArrowRight');
  await assertCaret('excerpt-text', 0);
  await placeCaret('tab-intro');
  assert.equal(await block('grid').count(), 0);
  await key('ArrowRight');
  await assertCaret('north-west', 0);
  assert.equal(await block('tab-intro').count(), 0);
  await placeCaret('north-west');
  await key('ArrowRight');
  await assertCaret('upper', 0);
  await placeCaret('upper', 3);
  await key('ArrowDown');
  await assertCaret('south-east', 3);
  await key('ArrowUp');
  await assertCaret('lower', 3);
  await placeCaret('lower');
  await key('ArrowRight');
  await assertCaret('lower');
  await click('Next area');
  await assertCaret('central-a', 0);
  await click('Left margin');
  await assertCaret('note-a', 0);
  await key('ArrowLeft');
  await assertCaret('note-a', 0);
  // Force a soft wrap in existing text. The first Down stays native on the Text;
  // only the second Down, on the last visual line, transfers to the next Block.
  const note = field('note-a');
  const originalStyle = await note.evaluate((el) => {
    const style = el.style.cssText;
    el.style.font = '16px/20px monospace';
    el.style.inlineSize = '5ch';
    return style;
  });
  await placeCaret('note-a', 1);
  await key('ArrowDown');
  await assertCaret('note-a');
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
  await assertCaret('note-b', secondLine);
  await placeCaret('note-b', 1);
  await key('ArrowUp');
  await assertCaret('note-a', 1);
  await key('ArrowUp');
  await assertCaret('note-a', 1);
  await note.evaluate((el, style) => {
    el.style.cssText = style;
  }, originalStyle);
  await placeCaret('note-b');
  await key('ArrowDown');
  await assertCaret('note-b', 'Reeds visible'.length);
  await placeCaret('note-a');
  await key('ArrowRight');
  await assertCaret('note-b', 0);
  await placeCaret('note-b');
  await key('ArrowRight');
  await assertCaret('note-b');
  await placeCaret('shell-text');
  await key('ArrowRight');
  await assertCaret('shell-text', 'Shell fragments'.length);
  await click('Central Document');
  await assertCaret('central-a', 0);
  await placeCaret('central-a', 3);
  await click('Grid');
  await assertCaret('lower');
  await click('Margins');
  await assertCaret('central-a', 3);
  await click('Passage');
  await assertCaret('tab-intro');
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
    await placeCaret(id);
    await key('ArrowRight');
    await assertCaret(itinerary[i + 1], 0);
  }
  for (let i = itinerary.length - 1; i > 0; i--) {
    await placeCaret(itinerary[i], 0);
    await key('ArrowLeft');
    await assertCaret(itinerary[i - 1], (await field(itinerary[i - 1]).textContent()).length);
  }
  await block('sequence').getByRole('button', { name: 'Move first Block to end' }).click();
  assert.deepEqual(await visibleOrder(), ['quote', 'opening']);
  await placeCaret('opening', 0);
  const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
  await key(modifier + '+z');
  assert.deepEqual(await visibleOrder(), ['opening', 'quote']);
  await key(modifier + '+Shift+z');
  assert.deepEqual(await visibleOrder(), ['quote', 'opening']);
  // A peer occurrence has its own active tab.
  await click('New view');
  const peer = getPage().locator('.pane').last();
  await peer.getByRole('button', { name: 'Grid', exact: true }).click();
  assert.equal(await block('grid').count(), 0);
  assert.equal(await peer.locator('[data-block="grid"]').count(), 1);
  await peer.getByRole('button', { name: 'Close', exact: true }).click();
  await placeCaret('opening');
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
  await placeCaret('stem-text');
  await key('ArrowRight');
  await assertCaret('silt-text', 0);
  assert.deepEqual(await visibleOrder(), ['quote', 'opening']);
  assert.equal(await field('opening').textContent(), 'At the river mouth 🌊');
  assert.equal(await block('grid').count(), 0);
  await click('Grid');
  await assertCaret('north-west');
  // Logical forward is physical left for this Hebrew passage. The emoji occupies two UTF-16 units.
  await field('excerpt-text').evaluate((el) => {
    el.dir = 'rtl';
  });
  await field('excerpt-text').fill('אב🙂ג');
  await placeCaret('excerpt-text');
  await key('ArrowLeft');
  await assertCaret('opening', 0);
  console.log(
    'Topology laboratory passed in Chrome, including mounted focus, isolated margins, peer tabs, structural history and a cold host/browser restart.',
  );
}
