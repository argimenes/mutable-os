/** Run the CSS and editor journeys without building or opening Flint.
 * Glossary. [Text gap](../../../ontology/glossary.md#term-text-gap) counts
 * preceding scalars. The browser helper takes DOM UTF-16 gaps. */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { openReview } from './review.mjs';
import { inspectIndependentEditors } from './journey.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))(
  'playwright-core',
);
/** Select in the real rendered cells, including reverse direction. */
async function select(flow, a, b = a) {
  await flow.evaluate(
    (node, [a, b]) => {
      node.focus();
      function gap(pos) {
        const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) {
          const n = w.currentNode;
          if (pos <= n.length) return [n, pos];
          pos -= n.length;
        }
        throw Error('Missing source gap');
      }
      document.getSelection().setBaseAndExtent(...gap(a), ...gap(b));
    },
    [a, b],
  );
  await flow.page().evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
}
const browser = await chromium.launch({ channel: 'chrome' });
try {
  console.log('Chrome', browser.version());
  const page = await browser.newPage();
  page.on('console', event => console.log(event.text()));
  const bundle = await build({
    entryPoints: [fileURLToPath(new URL('assets.mjs', import.meta.url))],
    bundle: true, write: false, format: 'iife',
  });
  await page.evaluate(bundle.outputFiles[0].text);
  console.log('PASS scoped CSS parity, isolation, shared leases, refusal, release and disposal');
  const review = await openReview();
  try {
    const sample = await browser.newPage();
    sample.setDefaultTimeout(4500);
    await inspectIndependentEditors(sample, review.url, select);
  } finally {
    review.close();
  }
} finally {
  await browser.close();
}
