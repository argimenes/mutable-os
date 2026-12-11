/** Open evidenced Documents through the production Mutable launch and browser.
 * Glossary. [Cabinet](../../../ontology/glossary.md#concept-cabinet) — admitted local root with its own durable Knowledge identity.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(path.join(pkg, '../../atlas-viewer/package.json'))('playwright-core');
const cabinet = path.resolve(process.argv[2]);
const settings = await fs.mkdtemp(path.join(os.tmpdir(), 'emergence-iib-research-'));
const server = spawn('npm', ['--prefix', pkg, 'run', 'start:mutable', '--', '--cabinet', cabinet], {
  env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: settings },
  detached: true, stdio: ['ignore', 'pipe', 'inherit'],
});
const stopped = once(server, 'exit');
let browser;
try {
  const lines = createInterface({ input: server.stdout });
  let url;
  for await (const line of lines) {
    url = line.match(/http:\/\/127\.0\.0\.1:\d+\/#\S+/)?.[0];
    if (url) break;
  }
  assert.ok(url, 'Mutable did not print a launch URL');
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1550, height: 950 } });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.setDefaultTimeout(15000);
  const panel = title => page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: new RegExp('^' + title + '$') }) });
  const explorer = panel('Flint').locator('.tree');
  const button = name => explorer.getByRole('button', { name });
  const launch = name => page.locator('#launcher').getByRole('button', { name, exact: true });
  await page.goto(url);
  await button(/documents$/).click();
  const samples = [
    ['michelangelo-letters', '1510-10-03-[31a3f553].ink'],
    ['luca-landucci_diary', '1466-01-12-[b5105721].ink'],
  ];
  const results = [];
  for (const [corpus, filename] of samples) {
    const location = path.join(cabinet, 'documents', corpus, filename);
    const before = await fs.readFile(location);
    await button(new RegExp(corpus)).click();
    await button(filename).click();
    await panel('Flint').locator('.folio:visible .flow').first().waitFor().catch(async error => { console.error(await page.locator('#notice').textContent()); throw error; });
    await launch('LER').click();
    const ler = panel('LER');
    const florence = ler.getByRole('button', { name: /^Florence · \d+$/ });
    await florence.waitFor();
    await florence.click();
    await ler.getByText(/Verified historical import/).first().waitFor();
    assert.deepEqual(await fs.readFile(location), before);
    results.push({ corpus, filename, resolved: await florence.textContent(), preservedBytes: before.length });
    await ler.getByRole('button', { name: 'Close LER' }).click();
  }
  await launch('Cardex').click();
  await panel('Cardex').getByText('Cabinet Knowledge is available.', { exact: true }).waitFor();
  const search = panel('Cardex').getByLabel('Search records');
  await search.fill('671ee7e7-ae1b-4a5a-9591-b40203d5108f');
  await panel('Cardex').locator('.record-row').filter({ hasText: 'Florence' }).first().waitFor();
  assert.deepEqual(pageErrors, []);
  console.log(JSON.stringify({ chrome: browser.version(), startMutable: true, results }, null, 2));
} finally {
  await browser?.close();
  if (server.exitCode === null && server.signalCode === null) {
    process.kill(-server.pid, 'SIGTERM');
    await stopped;
  }
  await fs.rm(settings, { recursive: true, force: true });
}
