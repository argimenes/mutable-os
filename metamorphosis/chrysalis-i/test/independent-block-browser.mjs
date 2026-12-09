/**
 * Qualify rich search results in real Chromium through package exports. The Node side
 * owns an immutable edition. The browser can only issue row-key reads. It has no Document
 * resource, mutation port or filesystem binding.
 *
 * Glossary
 * [Highlight](../../ontology/glossary.md#term-highlight) — native set of DOM ranges painted with a registered style.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — independently mounted result with its own abort lifetime.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { createRegistry } from '@metamorphosis/chrysalis-i1';
import { installFoundation, types } from '@metamorphosis/chrysalis-i1/foundation';
import { indexSavedTextBlocks, newDocument } from '@metamorphosis/chrysalis-i1/application';

const packageRoot = fileURLToPath(new URL('../', import.meta.url));
const { chromium } = createRequire(new URL('../../../atlas-viewer/package.json', import.meta.url))(
  'playwright-core',
);
const registry = createRegistry();
installFoundation(registry);
const saved = newDocument('scholar', 'A🌿 scholarly passage.');
saved.standoff.push({
  id: 'citation',
  type: types.red,
  value: { name: 'source' },
  meta: {},
  segments: [{ id: 'extent', block: 'text', anchor: { kind: 'range', start: 0, end: 10 } }],
});
const rows = new Map();
await indexSavedTextBlocks(JSON.stringify(saved), registry, {
  async write(key, json) {
    rows.set(key, json);
  },
});
const bundle = await build({
  stdin: {
    resolveDir: packageRoot,
    contents: `
    import { createRegistry } from '@metamorphosis/chrysalis-i1';
    import { createViews } from '@metamorphosis/chrysalis-i1/html';
    import { installFoundation } from '@metamorphosis/chrysalis-i1/foundation';
    import { installFoundationViews } from '@metamorphosis/chrysalis-i1/foundation/html';
    import { presentSearchResult } from './qualification/i5/rich-result.mjs';
    const registry = createRegistry();
    installFoundation(registry);
    const views = createViews();
    installFoundationViews(views, registry);
    window.present = (host, interval) => presentSearchResult({
      reader: {read: window.readRow}, views, hit: { ref: {owner:'scholar', id:'text'}, revision: 0, interval },
      host, signal: new AbortController().signal,
    });
  `,
  },
  write: false,
  bundle: true,
  platform: 'browser',
  format: 'iife',
  logLevel: 'silent',
});
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  let rowReads = 0;
  await page.exposeFunction('readRow', (key) => {
    rowReads++;
    return rows.get(key);
  });
  await page.setContent(
    '<style>::highlight(trial-red){background-color:rgb(200,100,10)}</style><section id="one"></section><section id="two"></section>',
  );
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const observation = await page.evaluate(async () => {
    const first = document.querySelector('#one');
    const second = document.querySelector('#two');
    const releaseFirst = await window.present(first);
    const releaseSecond = await window.present(second, { start: 1, end: 5 });
    const group = CSS.highlights.get('trial-red');
    const seen = {
      rendered: [first.textContent, second.textContent],
      nativeRanges: [...group].map((range) => range.toString()),
      visible: [...group].every((range) => range.getBoundingClientRect().width > 0),
      colour: getComputedStyle(second.firstChild, '::highlight(trial-red)').backgroundColor,
      editable: second.firstChild.isContentEditable,
    };
    releaseFirst();
    seen.remaining = [...group].map((range) => range.toString());
    releaseSecond();
    seen.released =
      CSS.highlights.size === 0 && !first.childNodes.length && !second.childNodes.length;
    return seen;
  });
  assert.deepEqual(observation, {
    rendered: ['A🌿 scholarly passage.', '🌿 sc'],
    nativeRanges: ['A🌿 scholar', '🌿 sc'],
    colour: 'rgb(200, 100, 10)',
    visible: true,
    editable: false,
    remaining: ['🌿 sc'],
    released: true,
  });
  assert.equal(rowReads, 6);
  console.log(
    JSON.stringify(
      { browser: browser.version(), node: process.version, rowReads, ...observation },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
