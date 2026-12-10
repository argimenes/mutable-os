/** Run the two-consumer qualification in an actual Chrome page. Installation dependencies
 * are shared with the other browser qualifications. Glossary: [Witness](../../../ontology/glossary.md#term-witness).
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
const { chromium } = createRequire(
  new URL('../../../../atlas-viewer/package.json', import.meta.url),
)('playwright-core');
const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('./journey.mjs', import.meta.url))],
  bundle: true,
  format: 'esm',
  write: false,
});
const html = await readFile(new URL('../../mutable/index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../../mutable/style.css', import.meta.url), 'utf8');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage();
  const faults = [];
  page.on('pageerror', (e) => faults.push(e.message));
  await page.route('http://127.0.0.1:33768/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ body: html, contentType: 'text/html' });
    if (path === '/app.js')
      return route.fulfill({ body: outputFiles[0].text, contentType: 'text/javascript' });
    if (path === '/style.css') return route.fulfill({ body: css, contentType: 'text/css' });
    return route.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://127.0.0.1:33768');
  const result = await page.evaluate(async () => (await import('/app.js')).runJourney());
  assert.equal(result.headless.routes.length, 1);
  assert.equal(typeof result.headless.routes[0], 'string');
  assert.deepEqual([result.headless.mounts, result.headlessPanes, result.windowBlocks], [0, 0, 0]);
  assert.deepEqual(result.before, ['Awaiting route', 'Awaiting route']);
  assert.equal(result.pendingAfterSave, 'Awaiting route');
  assert.deepEqual(result.background, {
    first: 'Route assigned',
    second: 'Awaiting route',
    current: true,
    focus: true,
    selection: true,
    dirtyBefore: true,
    dirtyAfter: true,
  });
  assert.deepEqual(
    [result.held, result.retired, result.retiredStatus],
    [1, true, 'Awaiting route'],
  );
  assert.deepEqual(result.partial, {
    error: 'Fixture refused context',
    cancellations: 1,
    closed: true,
    restored: true,
    buttons: 1,
  });
  assert.deepEqual(
    [result.draftStatus, result.initialAssigned],
    ['Session only', 'Route assigned'],
  );
  assert.equal(typeof result.legacy.savedRoute, 'string');
  assert.deepEqual(
    [result.legacy.label, result.legacy.labelAfterSave, result.legacy.membershipBadges],
    [null, null, 0],
  );
  assert.deepEqual(faults, []);
  console.log(JSON.stringify({ browser: browser.version(), ...result, faults }, null, 2));
} finally {
  await browser.close();
}
