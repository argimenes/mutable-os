/** Run an independent provider in the actual browser Desktop. The test composition
 * installs only the collation tool and serves the SDK bundle in an isolated browser
 * context. Keyboard input and pointer focus travel through their usual DOM adapters.
 *
 * Glossary
 * [Definition](../../../ontology/glossary.md#term-definition) — the provider installed by this independent composition.
 * [Window](../../../ontology/glossary.md#term-window-pane) — the shell-owned frame around one collation tool.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { qualifyCabinetSwitch } from './cabinet-switch-browser.mjs';

const packageRoot = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(
  new URL('../../../../atlas-viewer/package.json', import.meta.url),
)('playwright-core');
const { outputFiles } = await build({
  absWorkingDir: packageRoot,
  stdin: {
    resolveDir: packageRoot,
    sourcefile: 'independent-composition.mjs',
    contents: `
      import { startDesktop } from '@metamorphosis/chrysalis-i1/desktop/browser';
      import { createCollationTally } from './qualification/sovereignty/collation-tally.mts';
      await startDesktop({definitions: [createCollationTally()]});
    `,
  },
  bundle: true,
  write: false,
  format: 'esm',
});

const html = await readFile(new URL('../../mutable/index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../../mutable/style.css', import.meta.url), 'utf8');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 850 } });
  page.setDefaultTimeout(5000);
  const errors = [],
    fileRequests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  // Supply shell assets only. An accidental attempt to acquire or save a Document
  // becomes observable even when the shell catches the resulting request failure.
  await page.route('http://127.0.0.1:33333/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: html });
    if (path === '/app.js')
      return route.fulfill({ contentType: 'text/javascript', body: outputFiles[0].text });
    if (path === '/style.css') return route.fulfill({ contentType: 'text/css', body: css });
    if (path.startsWith('/file') || path.startsWith('/session')) fileRequests.push(path);
    return route.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://127.0.0.1:33333/');
  const launcher = page
    .locator('#launcher')
    .getByRole('button', { name: 'Collation tally', exact: true });
  const outputs = page.locator('output[aria-label="Sheets collated"]');
  await launcher.click();
  await outputs.nth(0).waitFor();
  await page.keyboard.press('Control+Shift+y');
  await page.waitForFunction(() => document.querySelector('output').value === '1');
  await launcher.click();
  await outputs.nth(1).waitFor();
  await page.keyboard.press('Control+Shift+y');
  await page.keyboard.press('Control+Shift+y');
  assert.deepEqual(await outputs.evaluateAll((nodes) => nodes.map((n) => n.value)), ['1', '2']);
  // Click outside the overlap by bringing the first Window forward via its own
  // visible title bar. The two bodies and keyboard bindings remain independent.
  await page
    .locator('.pane')
    .nth(1)
    .locator('.titlebar')
    .first()
    .dragTo(page.locator('#desk'), {
      targetPosition: { x: 800, y: 180 },
      sourcePosition: { x: 30, y: 10 },
    });
  await outputs.nth(0).click();
  await page.keyboard.press('Control+Shift+y');
  assert.deepEqual(await outputs.evaluateAll((nodes) => nodes.map((n) => n.value)), ['2', '2']);
  await page.locator('.pane').nth(0).getByRole('button', { name: 'Close Collation tally' }).click();
  await page.waitForFunction(() => document.querySelectorAll('output').length === 1);
  await outputs.first().click();
  await page.keyboard.press('Control+Shift+y');
  assert.equal(await outputs.first().evaluate((n) => n.value), '3');
  assert.deepEqual(fileRequests, []);
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify(
      {
        browser: browser.version(),
        provider: 'collation/sheet-tally@1',
        independentlyFocusedCounts: [2, 2],
        survivingCount: 3,
        fileRequests,
        errors,
        cabinetSwitch: await qualifyCabinetSwitch(browser, html, css),
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
