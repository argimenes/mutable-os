/** Compare the mounted stock Palette with an independent Native Ink presentation
 * in the same Chrome run. The fixture serves its inline host only to this test page.
 *
 * Glossary
 * [Witness](../../../ontology/glossary.md#term-witness) — scoped source and observed result.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

/** Read the ordered, visible controls and checked state from a mounted Palette. */
export function readPaletteControls(panel, stateAttribute) {
  return panel.getByRole('group').evaluateAll((rows, state) => rows.map(row => ({
    id: row.dataset.contextControl,
    label: row.getAttribute('aria-label'),
    actions: Array.from(row.querySelectorAll('button'), button => ({
      id: button.dataset.contextControl,
      label: button.getAttribute('aria-label'),
      checked: button.getAttribute(state),
    })),
  })), stateAttribute);
}

const inlineHost = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Palette I qualification</title>
  <link rel="stylesheet" href="/style.css">
  <style>
    body { padding: 32px; }
    main { display: grid; grid-template-columns: minmax(340px, 1fr) minmax(250px, 340px); align-items: start; gap: 22px; }
    #source-layout, #inline-witness section { background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 16px; }
    #reading { height: 350px; overflow: auto; background: var(--paper); }
    #inline-witness h2 { margin-block: 0 12px; font: 21px Georgia, serif; }
    #inline-witness [role="group"] { margin-block: 8px; }
    #inline-witness button[aria-pressed="true"] { background: var(--control-hover); border-color: var(--focus); }
    #witness-tools { display: flex; gap: 7px; margin-block: 14px; }
  </style>
  <h1>Independent Palette witness</h1>
  <main>
    <div id="source-layout"><h2>Context.ink</h2><div id="reading" class="folio"></div></div>
    <div id="inline-witness"></div>
  </main>
  <div id="witness-tools">
    <button id="present">Present Palette</button><button id="undo">Undo</button>
    <button id="edit-peer">Edit peer</button><button id="hide">Toggle source visibility</button>
    <button id="retire">Retire source presentation</button><button id="outside">Outside focus</button>
  </div>
  <output id="observation" hidden></output>
  <script type="module" src="/palette-host.js"></script>
</html>`;

/** Use the same Chrome instance and original native fixture bytes. Compare the
 * six buttons, then check exact application and refusals against the real lease. */
export async function qualifyIndependentPalette(browser, fixture, stockControls, artifacts) {
  const { outputFiles: [bundle] } = await build({
    entryPoints: [fileURLToPath(new URL('./palette-host.mjs', import.meta.url))],
    bundle: true, write: false, format: 'esm', platform: 'browser', conditions: ['browser'],
  });
  const css = await readFile(new URL('../../mutable/style.css', import.meta.url), 'utf8');
  const page = await browser.newPage({ viewport: { width: 1080, height: 680 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(7500);
  try {
    const origin = 'http://127.0.0.1:33333';
    await page.route(origin + '/**', route => {
      const pathname = new URL(route.request().url()).pathname;
      if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: inlineHost });
      if (pathname === '/style.css') return route.fulfill({ contentType: 'text/css', body: css });
      if (pathname === '/palette-host.js') return route.fulfill({ contentType: 'text/javascript', body: bundle.text });
      if (pathname === '/native-fixture.json') return route.fulfill({ json: fixture });
      return route.fulfill({ status: 404 });
    });
    await page.goto(origin);
    const source = page.locator(`[data-block="${fixture.sourceRef.id}"] .flow`).first();
    const peer = page.locator(`[data-block="${fixture.peerRef.id}"] .flow`).first();
    const button = name => page.locator('#witness-tools').getByRole('button', { name, exact: true });
    const panel = page.getByRole('region', { name: 'Palette witness' });
    const center = panel.getByRole('button', { name: 'Align center', exact: true });
    const dismiss = panel.getByRole('button', { name: 'Close Palette witness', exact: true });
    const observe = async () => JSON.parse(await page.locator('#observation').textContent());
    const open = async () => {
      await source.focus();
      await page.keyboard.press('Home');
      await page.keyboard.press('Shift+End');
      await button('Present Palette').evaluate(element => element.click());
      await center.waitFor();
    };
    await open();
    const inlineControls = await readPaletteControls(panel, 'aria-pressed');
    assert.deepEqual(inlineControls, stockControls);
    if (artifacts) await page.screenshot({ path: path.join(artifacts, 'palette-inline.png') });
    const before = await observe();
    assert.equal(before.oldestUndoableRevision, null);
    assert.equal(before.dirty, false);
    await peer.focus();
    await center.evaluate(element => element.click());
    await panel.waitFor({ state: 'detached' });
    const after = await observe();
    assert.equal(after.revision, before.revision + 1);
    assert.equal(after.dirty, true);
    assert.deepEqual([after.sourceAlignment, after.peerAlignment], ['center', 'left']);
    assert.ok(await peer.evaluate(element => element === document.activeElement));
    await button('Undo').click();
    const undone = await observe();
    assert.equal(undone.oldestUndoableRevision, null);
    assert.equal(undone.dirty, false);
    assert.deepEqual([undone.sourceAlignment, undone.peerAlignment], ['left', 'left']);

    async function refuseCenter(message) {
      const current = await observe();
      await center.click();
      await panel.getByRole('status').filter({ hasText: message }).waitFor();
      assert.deepEqual(await observe(), current);
    }
    await open();
    const beforeClose = await observe();
    await button('Outside focus').focus();
    const releasedCenter = await center.elementHandle();
    await dismiss.evaluate(element => element.click());
    await panel.waitFor({ state: 'detached' });
    assert.ok(await button('Outside focus').evaluate(element => element === document.activeElement));
    await releasedCenter.evaluate(element => element.click());
    assert.ok(await button('Outside focus').evaluate(element => element === document.activeElement));
    assert.deepEqual(await observe(), beforeClose);
    await releasedCenter.dispose();

    await open();
    await button('Edit peer').click();
    await refuseCenter('Source changed');
    await dismiss.click();
    await open();
    await button('Toggle source visibility').click();
    assert.equal(await source.isVisible(), false);
    assert.equal(await source.count(), 1);
    await refuseCenter('invoking Text is no longer visible');
    await dismiss.click();
    await button('Toggle source visibility').click();
    await open();
    await button('Retire source presentation').click();
    await source.waitFor({ state: 'detached' });
    await refuseCenter('Invoking occurrence closed');
    await dismiss.click();
    assert.deepEqual(errors, []);
    return { inlineControls, before, after, undone,
      staleRefused: true, hiddenRefused: true, retiredRefused: true, outsideFocusPreserved: true };
  } catch (error) {
    if (errors.length) throw new Error(errors.join('\n'), { cause: error });
    throw error;
  } finally { await page.close(); }
}
