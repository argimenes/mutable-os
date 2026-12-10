/** Verify nested navigation, visible ordering and independent placement state in the
 * mounted topology laboratory. The test inspects DOM focus and saved relationships and
 * restarts the desktop. getPage resolves the active Chrome page after that restart. */

/**
 * Glossary
 * [Lane](../../ontology/glossary.md#term-lane) — A particular role of a composite, such as one side of a margin layout.
 * [Peer](../../ontology/glossary.md#term-peer) — A second occurrence of the same semantic document.
 * [Soft wrap](../../ontology/glossary.md#term-soft-wrap) — A visual line break with no newline in the stored text.
 * [Logical forward](../../ontology/glossary.md#term-logical-forward) — Reading-order progression that may point left on screen in right-to-left
 * text.
 */

import assert from 'node:assert/strict';

/** Create the topology fixture through the desktop, drive physical key navigation and
 * edits, inspect both occurrences, then reconstruct the saved document. Helper offsets are
 * native UTF-16 gaps. */
export async function qualifyTopology({
  getPage,
  submitFilenameDialog,
  setDirectedUtf16Selection,
  readSavedJson,
  restart,
}) {
  await submitFilenameDialog('Block Topology Laboratory', 'Topology.ink');
  const getActivePane = () => getPage().locator('.pane').first();
  const locateBlock = (id) => getActivePane().locator('[data-block="' + id + '"]');
  const locateBlockTextbox = (id) => locateBlock(id).locator('.flow');
  const clickPaneButton = (label) =>
    getActivePane().getByRole('button', { name: label, exact: true }).click();
  /** Wait for the focused Block and optional DOM focus offset. An ID check alone would miss
   * a lost desired column or a caret placed inside the wrong scalar. */
  const assertCaretAtUtf16Gap = async (id, unitGap) => {
    await getPage().waitForFunction(
      ({ id, gap: unitGap }) =>
        document.activeElement?.closest('[data-block]')?.dataset.block === id &&
        (unitGap === undefined || getSelection().focusOffset === unitGap),
      { id, gap: unitGap },
      { timeout: 2500 },
    );
  };
  const pressKey = (keystroke) => getPage().keyboard.press(keystroke);
  // The optional unit is a native UTF-16 gap. Omitting it selects the end of the current
  // textbox. Resolve the pane and field from the current browser page, including after a
  // cold restart.
  const setCaretAtUtf16Gap = async (id, unit) => {
    const textbox = locateBlockTextbox(id);
    const unitGap = unit ?? (await textbox.textContent()).length;
    await setDirectedUtf16Selection(textbox, unitGap, unitGap);
  };
  /** Read immediate rendered sequence children in DOM order, providing a presentation-side
   * check separate from persisted relationship ordering. */
  const readVisibleBlockIds = () =>
    locateBlock('sequence')
      .locator(':scope > section > div:first-of-type > [data-block]')
      .evaluateAll((els) => els.map((e) => e.dataset.block));
  await setCaretAtUtf16Gap('opening');
  await pressKey('ArrowRight');
  await assertCaretAtUtf16Gap('excerpt-text', 0);
  await setCaretAtUtf16Gap('tab-intro');
  assert.equal(await locateBlock('grid').count(), 0);
  // The registered tabs provider materialises exactly one child at a time. The
  // virtual destination and its focus target do not exist before this vertical key.
  await setCaretAtUtf16Gap('tab-intro', 3);
  await pressKey('ArrowDown');
  await assertCaretAtUtf16Gap('north-west', 3);
  assert.equal(await locateBlock('tab-intro').count(), 0);
  await clickPaneButton('Passage');
  await setCaretAtUtf16Gap('tab-intro');
  assert.equal(await locateBlock('grid').count(), 0);
  await pressKey('ArrowRight');
  await assertCaretAtUtf16Gap('north-west', 0);
  assert.equal(await locateBlock('tab-intro').count(), 0);
  await setCaretAtUtf16Gap('north-west');
  await pressKey('ArrowRight');
  await assertCaretAtUtf16Gap('upper', 0);
  await setCaretAtUtf16Gap('upper', 3);
  await pressKey('ArrowDown');
  await assertCaretAtUtf16Gap('south-east', 3);
  await pressKey('ArrowUp');
  await assertCaretAtUtf16Gap('lower', 3);
  await setCaretAtUtf16Gap('lower');
  await pressKey('ArrowRight');
  await assertCaretAtUtf16Gap('lower');
  await clickPaneButton('Next area');
  await assertCaretAtUtf16Gap('central-a', 0);
  await clickPaneButton('Left margin');
  await assertCaretAtUtf16Gap('note-a', 0);
  await pressKey('ArrowLeft');
  await assertCaretAtUtf16Gap('note-a', 0);
  // Force a soft wrap in existing text. The first Down stays native on the Text;
  // only the second Down, on the last visual line, transfers to the next Block.
  const note = locateBlockTextbox('note-a');
  const originalStyle = await note.evaluate((el) => {
    const style = el.style.cssText;
    el.style.font = '16px/20px monospace';
    el.style.inlineSize = '5ch';
    return style;
  });
  await setCaretAtUtf16Gap('note-a', 1);
  await pressKey('ArrowDown');
  await assertCaretAtUtf16Gap('note-a');
  const secondLine = await note.evaluate((el) => {
    const selection = getSelection();
    const start = document.createRange();
    start.setStart(el.firstChild, 1);
    start.collapse(true);
    if (selection.getRangeAt(0).getBoundingClientRect().top <= start.getBoundingClientRect().top)
      throw Error('Down did not reach the wrapped line');
    return selection.focusOffset;
  });
  await pressKey('ArrowDown');
  await assertCaretAtUtf16Gap('note-b', secondLine);
  await setCaretAtUtf16Gap('note-b', 1);
  await pressKey('ArrowUp');
  await assertCaretAtUtf16Gap('note-a', 1);
  await pressKey('ArrowUp');
  await assertCaretAtUtf16Gap('note-a', 1);
  await note.evaluate((el, style) => {
    el.style.cssText = style;
  }, originalStyle);
  await setCaretAtUtf16Gap('note-b');
  await pressKey('ArrowDown');
  await assertCaretAtUtf16Gap('note-b', 'Reeds visible'.length);
  await setCaretAtUtf16Gap('note-a');
  await pressKey('ArrowRight');
  await assertCaretAtUtf16Gap('note-b', 0);
  await setCaretAtUtf16Gap('note-b');
  await pressKey('ArrowRight');
  await assertCaretAtUtf16Gap('note-b');
  await setCaretAtUtf16Gap('shell-text');
  await pressKey('ArrowRight');
  await assertCaretAtUtf16Gap('shell-text', 'Shell fragments'.length);
  await clickPaneButton('Central Document');
  await assertCaretAtUtf16Gap('central-a', 0);
  await setCaretAtUtf16Gap('central-a', 3);
  await clickPaneButton('Grid');
  await assertCaretAtUtf16Gap('lower');
  await clickPaneButton('Margins');
  await assertCaretAtUtf16Gap('central-a', 3);
  await clickPaneButton('Passage');
  await assertCaretAtUtf16Gap('tab-intro');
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
    await setCaretAtUtf16Gap(id);
    await pressKey('ArrowRight');
    await assertCaretAtUtf16Gap(itinerary[i + 1], 0);
  }
  for (let i = itinerary.length - 1; i > 0; i--) {
    await setCaretAtUtf16Gap(itinerary[i], 0);
    await pressKey('ArrowLeft');
    await assertCaretAtUtf16Gap(
      itinerary[i - 1],
      (await locateBlockTextbox(itinerary[i - 1]).textContent()).length,
    );
  }
  await locateBlock('sequence').getByRole('button', { name: 'Move first Block to end' }).click();
  assert.deepEqual(await readVisibleBlockIds(), ['quote', 'opening']);
  await setCaretAtUtf16Gap('opening', 0);
  const modifier = process.platform === 'darwin' ? 'Meta' : 'Control';
  await pressKey(modifier + '+z');
  assert.deepEqual(await readVisibleBlockIds(), ['opening', 'quote']);
  await pressKey(modifier + '+Shift+z');
  assert.deepEqual(await readVisibleBlockIds(), ['quote', 'opening']);
  // A peer occurrence has its own active tab.
  await clickPaneButton('New view');
  const peer = getPage().locator('.pane').last();
  await peer.getByRole('button', { name: 'Grid', exact: true }).click();
  assert.equal(await locateBlock('grid').count(), 0);
  assert.equal(await peer.locator('[data-block="grid"]').count(), 1);
  await peer.getByRole('button', { name: 'Close', exact: true }).click();
  await setCaretAtUtf16Gap('opening');
  await locateBlock('tabs').evaluate((el) => {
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
  await pressKey(modifier + '+s');
  await getPage()
    .getByText(/Saved Topology.ink at revision/)
    .waitFor();
  await getPage().getByRole('button', { name: 'Save Workspace', exact: true }).click();
  await getPage().getByText('Workspace saved.', { exact: true }).waitFor();
  const saved = await readSavedJson('Topology.ink');
  assert.equal(saved.blocks.find((b) => b.id === 'opening').data.text, 'At the river mouth 🌊');
  assert.equal(saved.relations.find((e) => e.id === 'owns-opening').order, 1);
  await restart();
  await locateBlockTextbox('opening').waitFor();
  assert.equal(
    await locateBlock('samples').locator('[data-block="stem-text"] .flow').textContent(),
    'Stem sample',
  );
  await setCaretAtUtf16Gap('stem-text');
  await pressKey('ArrowRight');
  await assertCaretAtUtf16Gap('silt-text', 0);
  assert.deepEqual(await readVisibleBlockIds(), ['quote', 'opening']);
  assert.equal(await locateBlockTextbox('opening').textContent(), 'At the river mouth 🌊');
  assert.equal(await locateBlock('grid').count(), 0);
  await clickPaneButton('Grid');
  await assertCaretAtUtf16Gap('north-west');
  // Logical forward is physical left for this Hebrew passage. The emoji occupies two UTF-16 units.
  await locateBlockTextbox('excerpt-text').evaluate((el) => {
    el.dir = 'rtl';
  });
  await locateBlockTextbox('excerpt-text').fill('אב🙂ג');
  await setCaretAtUtf16Gap('excerpt-text');
  await pressKey('ArrowLeft');
  await assertCaretAtUtf16Gap('opening', 0);
  console.log(
    'Topology laboratory passed in Chrome, including mounted focus, isolated margins, peer tabs, structural history and a cold host/browser restart.',
  );
}
