/** Exercise one disposable Flint document using the accepted Loading host
 * preload, browser parse counter and debugger locations. Hold delivery of the
 * real Save receipt at /file to distinguish the saved capture from later input.
 * Glossary. [Epoch](../../../ontology/glossary.md#term-epoch) — one writer lifetime.
 * [Witness](../../../ontology/glossary.md#term-witness) — bounded observation.
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const pkg = new URL('../../../chrysalis-i/', import.meta.url);
const key = 'Small.ink';
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'mutable-cache-wire-'));
const cabinet = path.join(root, 'Cabinet');
const trace = path.join(root, 'host.ndjson');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const report = {};
const holdSave = Promise.withResolvers(), saved = Promise.withResolvers();
let browser, server, lines;

try {
  await fs.mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  await fs.writeFile(trace, '');
  const file = path.join(cabinet, key);
  const original = await fs.readFile(new URL('../../emergence-ib/specimens/landucci-expanded/native.ink', import.meta.url));
  await fs.writeFile(file, original);
  const bundle = (await fs.readFile(new URL('dist/mutable/app.js', pkg), 'utf8')).split('\n');
  const reconstruct = bundle.findIndex(line => /^function reconstruct\(/.test(line));
  const admitted = bundle.findIndex(line => /^function parseFile\(/.test(line));
  // Count native admission and reconstruction here. The companion SDK
  // witness obtains exact writer identities from the delivered leases.
  assert.ok([admitted, reconstruct].every(line => line >= 0));
  const preload = new URL('qualification/native-document-loading-i/host-witness.mjs', pkg);
  server = spawn(process.execPath, ['--experimental-strip-types', '--import', fileURLToPath(preload),
    fileURLToPath(new URL('mutable/server.mjs', pkg)), '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(root, 'settings'),
      LOADING_WITNESS_TRACE: trace, LOADING_WITNESS_CABINET: cabinet },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  lines = createInterface({ input: server.stdout });
  const [announcement] = await once(lines, 'line', { signal: AbortSignal.timeout(15000) });
  const launch = announcement.match(/http:\/\/\S+/)[0];
  browser = await chromium.launch({ channel: 'chrome' });
  report.chrome = browser.version();
  const context = await browser.newContext({ viewport: { width: 1510, height: 990 } });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const errors = [], responses = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (!response.url().endsWith('/file')) return;
    const request = response.request().postDataJSON();
    responses.push({ request, status: response.status(), body: response.body() });
  });
  const notice = text => page.locator('#notice').filter({ hasText: text }).waitFor();
  const button = name => page.getByRole('button', { name, exact: true });
  const tabs = page.locator('.tabbar button');
  const flow = page.locator('article.folio:visible .flow').first();
  await page.addInitScript(() => {
    window.loadingWitness = { parses: 0, admissions: 0, reconstructions: 0 };
    const parse = JSON.parse;
    JSON.parse = function (...args) {
      const value = parse.apply(this, args);
      if (value?.kind === 'document' && Array.isArray(value.blocks)) window.loadingWitness.parses++;
      return value;
    };
  });
  const debuggerSession = await context.newCDPSession(page);
  await debuggerSession.send('Debugger.enable');
  for (const [lineNumber, effect] of [
    [admitted, 'kind === "document" && globalThis.loadingWitness.admissions++'],
    [reconstruct, 'globalThis.loadingWitness.reconstructions++'],

  ]) await debuggerSession.send('Debugger.setBreakpointByUrl', {
    lineNumber, url: new URL('/app.js', launch).href, condition: `(${effect}, false)`,
  });
  await page.goto(launch, { waitUntil: 'domcontentloaded' });
  await notice('Cabinet open');

  async function hostTrace() {
    return (await fs.readFile(trace, 'utf8')).trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
  }

  /** Charge browser admission, source body and checked host work to just this
   * Explorer action. Background index reads use a different caller label. */
  async function open() {
    const before = await page.evaluate(() => window.loadingWitness);
    const start = responses.length, hostStart = (await hostTrace()).length;
    const tabCount = await tabs.count() + 1;
    await page.locator('.tree button').filter({ hasText: key }).click();
    await page.waitForFunction(count => document.querySelectorAll('.tabbar button').length === count, tabCount);
    await flow.waitFor();
    const after = await page.evaluate(() => window.loadingWitness);
    const host = (await hostTrace()).slice(hostStart);
    const requests = await Promise.all(responses.slice(start).filter(r => r.request.key === key &&
      r.request.op === 'read-document-source').map(async r => {
      const bytes = await r.body;
      const body = JSON.parse(bytes);
      return { kind: body.kind, token: body.token, offered: r.request.previousToken,
        residentObservation: r.request.observation !== undefined,
        bodyBytes: Buffer.byteLength(body.bytes ?? ''), envelopeBytes: bytes.length };
    }));
    return { tabCount, requests, checkedReads: host.filter(r => r.key === key && r.caller === 'checked-handle').length,
      hostAdmissions: host.filter(r => r.kind === 'parse' && r.caller === 'checked-admission').length,
      parses: after.parses - before.parses, admissions: after.admissions - before.admissions,
      reconstructions: after.reconstructions - before.reconstructions };
  }

  report.cold = await open();
  report.resident = await open();
  assert.deepEqual([report.cold.checkedReads, report.cold.hostAdmissions, report.cold.admissions,
    report.cold.reconstructions, report.cold.requests[0].bodyBytes], [1, 1, 1, 1, original.length]);
  assert.deepEqual([report.resident.tabCount, report.resident.checkedReads, report.resident.hostAdmissions,
    report.resident.admissions, report.resident.reconstructions, report.resident.requests[0].kind], [2, 0, 0, 0, 0, 'unchanged']);
  await button('Close tab').click();
  assert.equal(await tabs.count(), 1);

  await flow.press('End');
  await page.keyboard.insertText(' Qualified capture A');
  const saveRequestStart = responses.length, saveHostStart = (await hostTrace()).length;
  await page.route('**/file', async route => {
    const request = route.request().postDataJSON();
    if (request.op !== 'replace' || request.key !== key) return route.continue();
    const receipt = await route.fetch();
    saved.resolve({ request, receipt: await receipt.json() });
    await holdSave.promise;
    await route.fulfill({ response: receipt });
  });
  await button('Save').click();
  const { request, receipt } = await Promise.race([saved.promise, new Promise((_, reject) =>
    setTimeout(() => reject(Error('Native receipt did not arrive')), 12000).unref())]);
  const installedA = await fs.readFile(file);
  assert.equal(installedA.toString(), request.bytes);
  assert.equal(digest(installedA), receipt.token);
  assert.match(installedA.toString(), /Qualified capture A/);
  await flow.press('End');
  await page.keyboard.insertText(' Newer dirty B');
  assert.match(await flow.textContent(), /Newer dirty B/);
  assert.doesNotMatch(installedA.toString(), /Newer dirty B/);
  holdSave.resolve();
  await notice('Saved Small.ink');
  const reads = (await hostTrace()).slice(saveHostStart).filter(e => e.kind === 'read' && e.key === key);
  assert.equal(reads.filter(e => e.caller === 'bound-file').length, 1);
  assert.equal(reads.filter(e => e.caller === 'checked-handle').length, 0);
  const operations = responses.slice(saveRequestStart).map(r => r.request.op);
  assert.equal(operations.filter(op => op === 'replace').length, 1);
  report.save = { token: receipt.token, bytes: installedA.length, operations, reads,
    dirtyBVisibleBeforeReceiptDelivery: true, estimatedCaptureCharge: 3 * request.bytes.length + 256 };

  await button('Close tab').click();
  await button('Discard').click();
  await page.waitForFunction(() => !document.querySelector('.tabbar button'));
  assert.equal(digest(await fs.readFile(file)), receipt.token);
  report.warm = await open();
  assert.match(await flow.textContent(), /Qualified capture A/);
  assert.doesNotMatch(await flow.textContent(), /Newer dirty B/);
  assert.deepEqual([report.warm.checkedReads, report.warm.hostAdmissions, report.warm.admissions,
    report.warm.reconstructions, report.warm.requests[0].kind, report.warm.requests[0].bodyBytes], [1, 1, 1, 1, 'exact-wire', 0]);
  assert.equal(report.warm.requests[0].offered, receipt.token);
  assert.equal(report.warm.requests[0].token, receipt.token);

  await button('Close tab').click();
  await page.waitForFunction(() => !document.querySelector('.tabbar button'));
  const changed = Buffer.concat([installedA, Buffer.from('\n')]);
  await fs.writeFile(file, changed);
  report.mismatch = await open();
  assert.equal(report.mismatch.requests.length, 1);
  assert.equal(report.mismatch.requests[0].offered, receipt.token);
  assert.equal(report.mismatch.requests[0].token, digest(changed));
  assert.equal(report.mismatch.requests[0].bodyBytes, changed.length);
  assert.deepEqual([report.mismatch.checkedReads, report.mismatch.hostAdmissions,
    report.mismatch.admissions, report.mismatch.reconstructions], [1, 1, 1, 1]);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify(report, null, 2));
} finally {
  holdSave.resolve();
  await browser?.close();
  lines?.close();
  if (server && server.exitCode === null && !server.signalCode) {
    const exit = once(server, 'exit');
    server.kill();
    await exit;
  }
  await fs.rm(root, { recursive: true, force: true });
}
