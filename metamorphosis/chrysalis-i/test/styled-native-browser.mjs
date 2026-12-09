/** Check the actual registered Text view with crossing native font runs in Chrome.
 * The driver uses a fresh document and releases both native and authoring resources.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — the one mounted Text view.
 * [UTF-16 gap](../../ontology/glossary.md#term-utf16-unit) — cumulative code-unit boundary for the independent DOM oracle.
 * [IME](../../ontology/glossary.md#term-ime) — the native draft sequence submitted through Chromium's input method.
 */
import assert from 'node:assert/strict';

/** Use the normal demo, built-in registrations, native input and synchronous writer.
 * A test-only DOM walk independently locates UTF-16 boundaries across styled runs.
 * Only this oracle walks the full surface. Neither SDK navigation nor typing uses it. */
export async function qualifyStyledNativeEditing(page, serverUrl) {
  await page.goto(serverUrl + '/prototypes/i1.html?i1=0');
  const original = await page.evaluate(async () => {
    const { start } = await import('/prototypes/i1.js');
    const trial = start(document.querySelector('#workspace'));
    const flow = document.querySelector('.flow');
    const editor = trial.editor;
    const text = editor.read();
    function locate(unit) {
      const walker = document.createTreeWalker(flow, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        if (unit <= node.length) return [node, unit];
        unit -= node.length;
      }
      throw Error('No native boundary for styled text');
    }
    window.styledWitness = {
      select(anchor, head) {
        flow.focus();
        getSelection().setBaseAndExtent(...locate(anchor), ...locate(head));
      },
      revision: () => editor.revision,
      source: () => editor.read(),
      close: () => trial.dispose(),
    };
    editor.dispatch({ kind: 'annotate', type: 'core/bold@1', start: 2, end: 11 }, editor.revision);
    editor.dispatch(
      { kind: 'annotate', type: 'core/italic@1', start: 7, end: 19 },
      editor.revision,
    );
    return text;
  });
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.flow span')].some(
      (node) =>
        getComputedStyle(node).fontWeight === '700' &&
        getComputedStyle(node).fontStyle === 'italic',
    ),
  );
  const rangeText = await page.evaluate(() => [...CSS.highlights.get('trial-red')][0].toString());
  assert.equal(rangeText, original.slice(4, 17));
  await page.evaluate(() => window.styledWitness.select(14, 4));
  const clipboard = await page.evaluate(() => {
    const flow = document.querySelector('.flow');
    const data = new DataTransfer();
    flow.dispatchEvent(
      new ClipboardEvent('copy', { clipboardData: data, bubbles: true, cancelable: true }),
    );
    const copied = data.getData('text/plain');
    flow.dispatchEvent(
      new ClipboardEvent('cut', { clipboardData: data, bubbles: true, cancelable: true }),
    );
    return { copied, cut: window.styledWitness.source() };
  });
  assert.equal(clipboard.copied, original.slice(4, 14));
  assert.equal(clipboard.cut, original.slice(0, 4) + original.slice(14));
  await page.keyboard.press('Meta+z');
  assert.equal(await page.evaluate(() => window.styledWitness.source()), original);
  await page.evaluate(() => window.styledWitness.select(9, 9));
  const before = await page.evaluate(() => window.styledWitness.revision());
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.imeSetComposition', { text: 'に', selectionStart: 1, selectionEnd: 1 });
  await cdp.send('Input.imeSetComposition', { text: '日本', selectionStart: 2, selectionEnd: 2 });
  assert.equal(await page.evaluate(() => window.styledWitness.revision()), before);
  await cdp.send('Input.insertText', { text: '日本' });
  const committed = await page.evaluate(() => window.styledWitness.source());
  assert.equal(committed, original.slice(0, 9) + '日本' + original.slice(9));
  await page.keyboard.press('Meta+z');
  const restored = await page.evaluate(() => window.styledWitness.source());
  assert.equal(restored, original);
  await cdp.detach();
  await page.evaluate(() => window.styledWitness.close());
  return {
    crossingFontStyles: true,
    legacyRange: rangeText,
    clipboard: clipboard.copied,
    imeCommit: committed,
    undoRestored: restored === original,
  };
}
