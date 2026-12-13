/** Drive two production Flint presentations over one Document while the
 * disposable Cabinet's Knowledge store is unavailable.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) is one independent mounted presentation of a shared writer.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { createResolver } from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { cabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { localFolder } from '../../host/folder.mjs';

const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(path.join(pkg, '../../atlas-viewer/package.json'))('playwright-core');
const home = await fs.mkdtemp(path.join(os.tmpdir(), 'mutable-iii-b-browser-'));
const root = path.join(home, 'Cabinet');
const filename = 'Shared.ink';
const id = randomUUID();
const originalText = 'An authored passage with local references.';
const expectedText = originalText + ' New edit.';
let browser, server;
const diagnoseClose = process.env.REALIGNMENT_CLOSE_DIAGNOSTIC === '1';
const closeTrace = [];
let diagnosticPage;

/** Seed valid native authored references and a separate deliberately
 * unavailable Knowledge store. No product or research files are modified. */
async function prepareCabinet() {
  const system = path.join(root, '.mutable');
  await fs.mkdir(system, { recursive: true });
  const resolver = createResolver({ ...mediaServices(), storage: await localFolder(root) });
  const lease = await resolver.create(filename, { text: originalText });
  for (const [start, value] of [[0, id], [3, cabinetKnowledgeTarget(randomUUID(), 'entities', id)]]) {
    lease.semantics.dispatch({
      kind: 'createProperty', owner: { kind: 'document' }, type: 'mutable/entity-reference@1', value,
      segments: [{ block: lease.first.id, anchor: { kind: 'range', start, end: start + 2 } }],
    }, lease.revision);
  }
  await lease.save();
  lease.close();
  await fs.writeFile(path.join(system, 'mutable.db'), 'Unusable Knowledge fixture');
  return JSON.parse(await fs.readFile(path.join(root, filename), 'utf8'));
}

function childURL() {
  server = spawn(process.execPath, ['--experimental-strip-types', path.join(pkg, 'mutable/server.mjs'), '--cabinet', root], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(home, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: server.stdout });
  return once(lines, 'line').then(([line]) => {
    lines.close();
    const url = line.match(/http:\/\/127\.0\.0\.1:\d+\/#\S+/)?.[0];
    assert.ok(url, 'Expected a launch URL from this isolated host');
    return url;
  });
}

try {
  const original = await prepareCabinet();
  const requests = [];
  const errors = [];
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1560, height: 960 } });
  page.setDefaultTimeout(12000);
  diagnosticPage = page;
  if (diagnoseClose) page.on('response', response => {
    const request = response.request();
    if (new URL(request.url()).pathname === '/file') {
      const op = request.postDataJSON()?.op;
      if (['write', 'replace', 'release', 'release-root'].includes(op))
        closeTrace.push({ event: 'file response', op, status: response.status() });
    }
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/file') requests.push(request.postDataJSON()?.op);
  });
  await page.goto(await childURL());
  const app = name => page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: new RegExp('^' + name + '$') }) });
  const readers = app('Flint');
  const edition = pane => pane.locator('.flow[contenteditable]').filter({ hasText: 'An authored passage' }).first();
  const first = readers.first();
  const selectFile = () => first.locator('.tree button').filter({ hasText: filename }).click();
  await selectFile();
  await edition(first).waitFor();
  await page.locator('#launcher').getByRole('button', { name: 'LER', exact: true }).click();
  await app('LER').getByText(/unavailable/i).first().waitFor();
  assert.equal(await first.locator('.tabbar .current').filter({ hasText: '•' }).count(), 0);
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(root, filename), 'utf8')), original);
  await app('LER').getByRole('button', { name: 'Close LER', exact: true }).click();
  await first.getByRole('button', { name: 'New Window', exact: true }).click();
  const peer = readers.nth(1);
  await edition(peer).waitFor();
  await peer.getByRole('button', { name: 'Venetian', exact: true }).click();
  await page.waitForFunction(() => {
    const flows = [...document.querySelectorAll('.pane .flow[contenteditable]')];
    return flows.length === 2 &&
      !getComputedStyle(flows[0]).fontFamily.includes('Palatino') &&
      getComputedStyle(flows[1]).fontFamily.includes('Palatino');
  });
  const before = requests.length;
  await edition(peer).focus();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' New edit.');
  await edition(first).filter({ hasText: expectedText }).waitFor();
  await page.keyboard.press('Control+z');
  assert.equal(await edition(peer).textContent(), originalText);
  await page.keyboard.press('Control+Shift+z');
  assert.equal(await edition(first).textContent(), expectedText);
  assert.equal(await page.evaluate(() => document.activeElement?.closest('.pane') ===
    [...document.querySelectorAll('.pane')].filter(p => p.querySelector('.flow'))[1]), true);
  assert.deepEqual(requests.slice(before).filter(op => op.startsWith('knowledge-')), []);
  await page.keyboard.press('Control+s');
  await peer.locator('.tabbar .current').filter({ hasText: '•' }).waitFor({ state: 'hidden' });
  if (diagnoseClose) {
    await page.getByText('Saved ' + filename, { exact: true }).waitFor();
    closeTrace.push({ event: 'Save acknowledgement', visible: 'Saved ' + filename,
      dirtyTabs: await peer.locator('.tabbar .current').filter({ hasText: '•' }).count() });
  }
  const saved = JSON.parse(await fs.readFile(path.join(root, filename), 'utf8'));
  assert.deepEqual(saved.standoff.map(row => row.value), original.standoff.map(row => row.value));
  assert.equal(saved.blocks[1].data.text, expectedText);
  if (diagnoseClose) closeTrace.push({ event: 'Request to close peer Window', visiblePanes: await readers.count() });
  await peer.getByRole('button', { name: 'Close Flint', exact: true }).click();
  // The Close action awaits host disposition. The surviving pane can already
  // be rendered under its peer while that disposition is still pending.
  await peer.waitFor({ state: 'detached' });
  if (diagnoseClose) closeTrace.push({ event: 'Peer Window disposed', remainingPanes: await readers.count() });
  await edition(first).waitFor();
  if (diagnoseClose) closeTrace.push({ event: 'Request to close surviving tab' });
  await first.getByRole('button', { name: 'Close tab', exact: true }).click();
  if (diagnoseClose) {
    await first.locator('.tabbar button').filter({ hasText: filename }).waitFor({ state: 'detached' });
    closeTrace.push({ event: 'Surviving tab disposed' });
  }
  await selectFile();
  assert.equal(await edition(first).textContent(), expectedText);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(JSON.stringify({ chrome: browser.version(), unavailableKnowledge: true,
    authoredValuesPreserved: true, independentlyStyledSharedOccurrences: true,
    independentBrowserFocus: true, sharedEditUndoRedo: true, knowledgeCallsWhileEditing: 0,
    savedAndReopened: true, diagnosticsDidNotDirtyOrPersist: true,
    ...(diagnoseClose && { closeTrace }) }, null, 2));
} catch (error) {
  if (diagnoseClose) {
    const state = await diagnosticPage?.evaluate(() => ({
      notice: document.querySelector('#notice')?.textContent,
      dialogs: [...document.querySelectorAll('dialog[open]')].map(dialog => dialog.textContent),
      tabs: [...document.querySelectorAll('.tabbar .current')].map(tab => tab.textContent),
    })).catch(() => undefined);
    console.log(JSON.stringify({ outcome: 'failed', closeTrace, state, error: String(error).split('\n')[0] }, null, 2));
  }
  throw error;
} finally {
  if (server?.exitCode === null && server.signalCode === null) {
    const exited = once(server, 'exit');
    server.kill();
    await exited;
  }
  await browser?.close();
  await fs.rm(home, { recursive: true, force: true });
}
