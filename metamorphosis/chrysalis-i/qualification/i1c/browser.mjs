import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const atlas = new URL('../../../../atlas-viewer/', import.meta.url),
  require = createRequire(new URL('package.json', atlas));
const { chromium } = require('playwright-core'),
  { build } = require('esbuild');
const bundle = await build({
  entryPoints: [fileURLToPath(new URL('browser-fixture.mjs', import.meta.url))],
  format: 'esm',
  bundle: true,
  write: false,
});
const projectionBundle = await build({
  entryPoints: [fileURLToPath(new URL('../i1d/projection.mjs', import.meta.url))],
  format: 'esm',
  bundle: true,
  write: false,
});
const server = spawn(process.execPath, ['server.mjs'], {
  cwd: fileURLToPath(atlas),
  env: { ...process.env, PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
let browser;
try {
  const [out] = await once(server.stdout, 'data'),
    base = String(out).match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/probe.js', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: bundle.outputFiles[0].text }),
  );
  await page.route('**/projection.js', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: projectionBundle.outputFiles[0].text,
    }),
  );
  await page.goto(base + '/prototypes/i1-solid.html');
  const field = page.getByRole('textbox');
  await field.waitFor();
  assert.equal(await field.textContent(), 'Leonardo da Vinci');
  assert.equal(
    await page.evaluate(() => [...CSS.highlights.get('example-name')][0].toString()),
    'Leonardo',
  );
  await field.focus();
  await field.evaluate((el) => getSelection().collapse(el.firstChild, el.firstChild.length));
  await page.keyboard.insertText('!');
  await page.getByText('Committed revision 2').waitFor();
  await page.getByRole('button', { name: 'Close editor' }).click();
  assert.equal(await field.count(), 0);
  await page.getByText('Append punctuation').click();
  await page.getByText('Committed revision 3').waitFor();
  await page.getByRole('button', { name: 'Open editor' }).click();
  assert.equal(await field.textContent(), 'Leonardo da Vinci!.');
  // Force an actual subscriber failure during native patching.
  await page.evaluate(() => {
    const old = CharacterData.prototype.replaceData;
    CharacterData.prototype.replaceData = function () {
      CharacterData.prototype.replaceData = old;
      throw Error('qualification fault');
    };
  });
  await page.getByText('Append punctuation').click();
  await page.getByRole('alert').waitFor();
  assert.equal(await field.count(), 0);
  await page.getByText('Committed revision 4').waitFor();
  await page.getByText('Close editor').click();
  await page.getByText('Open editor').click();
  assert.equal(await field.textContent(), 'Leonardo da Vinci!..');
  assert.equal(await page.getByRole('alert').count(), 0);
  const lifecycle = await page.evaluate(async () => {
    const { mountHybrid } = await import('/prototypes/i1-solid.js');
    const host = document.createElement('div');
    document.body.append(host);
    const trial = mountHybrid(host);
    const counts = () => ({
      d: trial.runtime.work().deliveries,
      o: trial.runtime.diagnostics().ownerDeliveries,
    });
    const before = counts();
    host.querySelector('.append').click();
    const opened = counts();
    host.querySelector('.toggle').click();
    host.querySelector('.append').click();
    const closed = counts();
    trial.dispose();
    host.remove();
    return {
      open: [opened.d - before.d, opened.o - before.o],
      closed: [closed.d - opened.d, closed.o - opened.o],
      children: host.childNodes.length,
    };
  });
  assert.deepEqual(lifecycle, { open: [1, 2], closed: [0, 1], children: 0 });
  await page.goto(base + '/prototypes/i1.html?i1=0');
  const projection = await page.evaluate(async () => (await import('/projection.js')).projection());
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  async function heap() {
    await cdp.send('HeapProfiler.collectGarbage');
    const { metrics } = await cdp.send('Performance.getMetrics');
    return metrics.find((m) => m.name === 'JSHeapUsedSize').value;
  }
  const rows = [];
  for (const [n, marks, clients] of [
    [10000, 64, 0],
    [10000, 64, 1],
    [10000, 64, 2],
    [100000, 10000, 1],
  ]) {
    const before = await heap();
    await page.evaluate(
      async (args) => {
        window.probe = (await import('/probe.js')).fixture(...args);
      },
      [n, marks, clients],
    );
    const mounted = await heap();
    const row = await page.evaluate(() => window.probe.measure());
    assert(row.coherent);
    const edits = marks === 10000 ? 6 : 30;
    assert.equal(row.count.nativeText, edits * clients);
    assert(row.count.selection <= edits / 2);
    if (marks === 10000) {
      assert.equal(row.count.rangeWrites, 0);
      assert.equal(row.count.captionWrites, 20 * edits);
      assert.equal(row.eligibleMarkUpdates, 0);
      assert.equal(row.propertyLookups, 20 * edits);
      const picker = page.getByRole('combobox', { name: 'Range IDs' });
      await picker.selectOption('499');
      assert.equal(await page.locator('li[data-id]').count(), 20);
      const lastStart = n / 2 + Math.floor((9999 * (n / 2 - 30)) / marks);
      await page
        .getByText('Red · [' + lastStart + ', ' + (lastStart + 30) + ')', { exact: true })
        .waitFor();
    }
    await page.evaluate(() => {
      window.probe.close();
      delete window.probe;
    });
    const released = await heap();
    rows.push({ ...row, retainedBytes: mounted - before, afterRelease: released - before });
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ chrome: browser.version(), lifecycle, projection, rows }, null, 2));
} finally {
  await browser?.close();
  server.kill();
}
