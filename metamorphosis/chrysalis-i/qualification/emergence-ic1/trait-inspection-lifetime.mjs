/** Exercise a deliberately late catalogue result against real modal dialogs. One reader
 * closes its dialog; another retires its Text surface. An independent active occurrence
 * remains entitled to display its own result. No Cabinet or graph service is required.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — one mounted reading with its own lifetime.
 * [Trait](../../../ontology/glossary.md#concept-trait) — the attributed Claim selected for inspection.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const { outputFiles } = await build({
  entryPoints: [pkg + 'extensions/edition-scholarly-inspection.mjs'],
  bundle: true, write: false, format: 'iife', globalName: 'inspection', platform: 'browser',
});
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  await page.setContent('<main><article></article><article></article></main>');
  await page.addScriptTag({ content: outputFiles[0].text });
  const result = await page.evaluate(async () => {
    const panes = document.querySelectorAll('article');
    const target = '79120191-ed02-4504-8dae-034d3a13ee39';
    const same = { header: { id: 1, type: 'mutable/trait-reference@1', value: target } };
    const attempts = [];
    for (const dispose of ['close', 'retire']) {
      const first = new AbortController();
      const second = new AbortController();
      const delayed = Promise.withResolvers();
      const value = { id: target, type: 'Trait', name: 'obsolete' };
      inspection.openScholarlyInspection(panes[0], [same, same], first.signal, () => delayed.promise);
      const staleDialog = panes[0].querySelector('dialog');
      const row = staleDialog.querySelector('p');
      const originalText = row.textContent;
      const visibleRows = staleDialog.querySelectorAll('p').length;
      if (dispose === 'close') staleDialog.querySelector('button').click();
      else first.abort();
      inspection.openScholarlyInspection(panes[1], [same], second.signal, () => ({ ...value, name: 'current' }));
      delayed.resolve(value);
      // Let both promise continuations and native close events finish before observing.
      await new Promise((finish) => requestAnimationFrame(() => requestAnimationFrame(finish)));
      const active = panes[1].querySelector('dialog');
      attempts.push({
        dispose, duplicateSegmentsShown: visibleRows, obsoleteAttached: staleDialog.isConnected,
        obsoleteChanged: originalText !== row.textContent, activeOpen: active.open,
        activeLabel: active.querySelector('p').textContent,
      });
      second.abort();
      first.abort();
    }
    const synchronous = new AbortController();
    let readerEntries = 0;
    inspection.openScholarlyInspection(panes[0], [
      same, { header: { ...same.header, id: 2 } },
    ], synchronous.signal, () => {
      readerEntries++;
      synchronous.abort();
      return { id: target, name: 'retiring', type: 'Trait' };
    });
    await new Promise((finish) => requestAnimationFrame(finish));
    return { attempts, readerEntries, retainedDialogs: panes[0].querySelectorAll('dialog').length };
  });
  assert.equal(result.readerEntries, 1);
  assert.equal(result.retainedDialogs, 0);
  for (const observation of result.attempts) {
    assert.equal(observation.duplicateSegmentsShown, 1);
    assert.equal(observation.obsoleteAttached, false);
    assert.equal(observation.obsoleteChanged, false);
    assert.equal(observation.activeOpen, true);
    assert.match(observation.activeLabel, /Trait · current · 79120191/);
  }
  console.log(JSON.stringify({ browser: browser.version(), observations: result }, null, 2));
} finally {
  await browser.close();
}
