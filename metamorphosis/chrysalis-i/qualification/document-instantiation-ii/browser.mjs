/** Exercise one native Cabinet in stock Flint. Inspect only the toolbar,
 * rendered tabs, native replacement receipts, disk bytes and saved SQLite head.
 *
 * Glossary
 * [Token](../../../ontology/glossary.md#term-token) — the host's SHA-256 digest of saved bytes.
 * [Checkpoint](../../../ontology/glossary.md#term-checkpoint) — local content acknowledged for one editor.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import * as fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as pause } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { newDocument } from '../../application/profile.mts';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const Database = createRequire(import.meta.url)('better-sqlite3');
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'document-instantiation-ii-'));
const cabinet = path.join(root, 'Cabinet'), key = 'Seed.ink';
const image = newDocument(randomUUID(), 'Seed');
const filename = path.join(cabinet, key);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

/** Verify the same authored root and Text in every installed image. */
async function verifyImage(text) {
  const bytes = await fs.readFile(filename);
  const file = JSON.parse(bytes);
  assert.equal(file.owner, image.owner);
  assert.equal(file.root, image.root);
  assert.deepEqual(file.blocks.map(block => block.id), image.blocks.map(block => block.id));
  assert.equal(file.blocks[1].data.text, text);
  return digest(bytes);
}

/** Allow the independent worker to publish after Save. Demand established
 * coverage and the exact generation for this owner and relative file. */
async function verifyDiscovery(token) {
  const db = new Database(path.join(cabinet, '.mutable', 'mutable.db'), { readonly: true });
  try {
    const query = db.prepare('SELECT generation FROM NativeStandoffSource WHERE document = ? AND path = ?');
    const coverage = db.prepare('SELECT established FROM NativeCorpusCoverage WHERE singleton = 1');
    const expires = performance.now() + 12000;
    do {
      if (coverage.get()?.established && query.get(image.owner, key)?.generation === token) return;
      await pause(30);
    } while (performance.now() < expires);
    assert.fail('Saved discovery failed to reach the installed generation');
  } finally { db.close(); }
}

/** Open A and B from Seed. Author and replay in A, cancel close, save A
 * then B. Reopen C and verify B won while A retained its own Undo stack. */
async function exerciseFlint(page, url) {
  const errors = [], writes = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (!response.url().endsWith('/file')) return;
    const request = response.request().postDataJSON();
    if (request.op === 'replace' && request.key === key)
      writes.push({ expected: request.expected, receipt: response.json() });
  });
  const button = name => page.getByRole('button', { name, exact: true });
  const tabs = page.locator('.tabbar button');
  const flow = page.locator('article.folio:visible .flow').first();
  const checkText = async text => assert.equal(await flow.textContent(), text);
  const checkDirty = async (...expected) =>
    assert.deepEqual((await tabs.allTextContents()).map(label => label.includes('•')), expected);
  async function open(count, text) {
    await page.locator('.tree button').filter({ hasText: key }).click();
    await tabs.nth(count - 1).waitFor();
    assert.equal(await tabs.count(), count);
    await checkText(text);
  }
  async function type(suffix) {
    await flow.press('End');
    await page.keyboard.insertText(suffix);
    await checkText('Seed' + suffix);
  }
  async function save(index, predecessor, text) {
    await button('Save').click();
    await page.waitForFunction(i => !document.querySelectorAll('.tabbar button')[i].textContent.includes('•'), index);
    const token = await verifyImage(text);
    assert.equal(writes.length, index + 1);
    assert.equal(writes[index].expected, predecessor);
    assert.equal((await writes[index].receipt).token, token);
    await page.locator('#notice').filter({ hasText: 'Saved ' + key }).waitFor();
    return token;
  }
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.locator('#notice').filter({ hasText: 'Cabinet open' }).waitFor();
  const initial = await verifyImage('Seed');
  await button('Cardex').click();
  await verifyDiscovery(initial);
  await button('Close Cardex').click();
  await open(1, 'Seed');
  await open(2, 'Seed');
  const a = tabs.nth(0), b = tabs.nth(1);
  await a.click();
  await type('a');
  await b.click();
  await checkText('Seed');
  await type('b');
  await a.click();
  await checkText('Seeda');
  await button('Undo').click();
  await checkText('Seed');
  await checkDirty(false, true);
  await button('Redo').click();
  await checkText('Seeda');
  await button('Close tab').click();
  await button('Keep editing').click();
  await checkDirty(true, true);
  assert.equal(writes.length, 0);
  assert.equal(await verifyImage('Seed'), initial);
  const first = await save(0, initial, 'Seeda');
  await checkDirty(false, true);
  await b.click();
  await checkText('Seedb');
  await button('Undo').click();
  await checkText('Seed');
  await button('Redo').click();
  await checkText('Seedb');
  const second = await save(1, first, 'Seedb');
  await checkDirty(false, false);
  await a.click();
  await checkText('Seeda');
  await button('Undo').click();
  await checkText('Seed');
  await checkDirty(true, false);
  await button('Redo').click();
  await checkDirty(false, false);
  await checkText('Seeda');
  await open(3, 'Seedb');
  await checkDirty(false, false, false);
  await verifyDiscovery(second);
  assert.equal(await verifyImage('Seedb'), second);
  assert.equal(writes.length, 2);
  assert.deepEqual(errors, []);
  return { owner: image.owner, block: image.blocks[1].id, initial, first, second,
    localReplay: ['A', 'B', 'A after B Save'], dirtyClose: 'cancelled', nativeWrites: writes.length,
    durable: ['Seeda', 'Seedb'], finalTabs: ['Seeda', 'Seedb', 'Seedb'], discovery: second };
}

let server, browser;
try {
  await fs.mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  await fs.writeFile(filename, JSON.stringify(image));
  openCabinetKnowledge(cabinet, { managed: true }).close();
  const main = fileURLToPath(new URL('../../mutable/server.mjs', import.meta.url));
  server = spawn(process.execPath, ['--experimental-strip-types', main, '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(root, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: server.stdout });
  const [announcement] = await once(lines, 'line', { signal: AbortSignal.timeout(15000) });
  const url = announcement.match(/http:\/\/\S+/)[0];
  if (process.argv.includes('--play')) {
    console.log('Disposable Cabinet · ' + url + ' · Control-C to stop and remove it');
    await once(process, 'SIGINT');
  } else {
    browser = await chromium.launch({ channel: 'chrome' });
    const page = await browser.newPage({ viewport: { width: 1510, height: 990 } });
    page.setDefaultTimeout(10000);
    console.log(JSON.stringify({ chrome: browser.version(), ...await exerciseFlint(page, url) }, null, 2));
  }
} finally {
  await browser?.close();
  if (server && server.exitCode === null && !server.signalCode) {
    const ended = once(server, 'exit');
    server.kill();
    await ended;
  }
  await fs.rm(root, { recursive: true, force: true });
}
