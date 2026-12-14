/** Drive the actual stock CARDex workflow through a disposable native Cabinet.
 * Keep the normal Search, recorded-history and unrelated Ink work observations
 * separate. Canonical outcomes are checked through a second SQLite connection.
 *
 * Glossary
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — a selected local store and source directory.
 * [Qualification](../../../ontology/glossary.md#term-qualification) — a bounded observation at a named revision.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { createResolver } from '../../application/index.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { localFolder } from '../../host/folder.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const workspace = await mkdtemp(join(tmpdir(), 'inquiry-browser-'));
const cabinet = join(workspace, 'Research');
let server, browser, page, db;
try {
  await mkdir(join(cabinet, '.mutable'), { recursive: true });
  const knowledge = openCabinetKnowledge(cabinet);
  const actor = { id: crypto.randomUUID(), name: 'Seed author', createdUtc: new Date().toISOString() };
  const participation = { actor, check() {}, checkOrigin() {} };
  const seedIds = [];
  try {
    for (let i = 0; i < 17; i++) {
      const id = '10000000-0000-4000-8000-' + String(i).padStart(12, '0');
      const name = i < 2 ? 'Evidence peer' : 'Evidence ' + i;
      knowledge.write({ id, operationId: crypto.randomUUID(), expected: null, fields: { name, type: 'Concept' } }, () => {}, participation);
      seedIds.push(id);
    }
    knowledge.deliverAudit();
  } finally { knowledge.close(); }
  const resolver = createResolver({ ...mediaServices(), storage: await localFolder(cabinet) });
  const document = await resolver.create('Independent.ink', { text: 'Ordinary unrelated Ink.' });
  await document.save();
  document.close();

  db = new Database(join(cabinet, '.mutable', 'mutable.db'), { readonly: true });
  server = spawn(process.execPath, ['--experimental-strip-types',
    fileURLToPath(new URL('../../mutable/server.mjs', import.meta.url)), '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: join(workspace, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const output = createInterface({ input: server.stdout });
  const [line] = await once(output, 'line');
  output.close();
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1620, height: 1020 } });
  page.setDefaultTimeout(7000);
  const operations = [], errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (request.url().endsWith('/file') && request.postData()) operations.push(request.postDataJSON().op);
  });
  await page.goto(line.match(/http:\/\/\S+/)[0]);

  const panel = title => page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: new RegExp('^' + title + '$') }) });
  const cardex = panel('Cardex'), flint = panel('Flint').first();
  const click = (where, name) => where.getByRole('button', { name, exact: typeof name === 'string' }).click();
  await flint.locator('.tree button').filter({ hasText: 'Independent.ink' }).click();
  const flow = flint.locator('.folio:visible .flow').filter({ hasText: 'Ordinary unrelated Ink.' });
  await flow.waitFor();
  await click(page.locator('#launcher'), 'Cardex');
  await cardex.getByLabel('Search records').fill('evidence');
  await cardex.getByRole('button', { name: /^Evidence 10/ }).waitFor();
  assert.equal(db.prepare('SELECT count(*) FROM Query').pluck().get(), 0);
  await click(cardex, 'Search');
  await cardex.getByText('Search recorded · 17 Entities.', { exact: false }).waitFor();
  const original = db.prepare('SELECT guid,actorGuid,firstIssuedAt,name FROM Query').get();
  assert.equal(original.actorGuid, null);
  assert.match(original.name, /^Entity Search · \d{4}-\d{2}-\d{2}/);
  assert.deepEqual(db.prepare('SELECT entityGuid FROM QueryResultMember ORDER BY entityGuid').pluck().all(), seedIds);
  assert.equal(await page.getByRole('dialog').count(), 0);

  await click(cardex, 'Open recorded Query');
  await cardex.getByText('17 recorded Entities', { exact: true }).waitFor();
  await cardex.getByLabel('Query name').fill('Archive reading');
  await click(cardex, 'Rename Query');
  await cardex.getByRole('heading', { name: 'Archive reading', exact: true }).waitFor();
  await click(cardex, 'Entities');
  await cardex.getByLabel('Search records').fill('ＥＶＩＤＥＮＣＥ');
  await cardex.getByLabel('Search records').press('Enter');
  await cardex.getByText('Search recorded · 17 Entities.', { exact: false }).waitFor();
  assert.deepEqual(db.prepare('SELECT guid,firstIssuedAt,name FROM Query').all(),
    [{ guid: original.guid, firstIssuedAt: original.firstIssuedAt, name: 'Archive reading' }]);
  assert.equal(db.prepare('SELECT count(*) FROM QueryExecution').pluck().get(), 2);

  await click(cardex, 'Open recorded Query');
  const results = cardex.getByRole('region', { name: 'Recorded Entity results' });
  await click(results, 'Next result page');
  await click(results, 'Previous result page');
  await click(results, 'Evidence peer · ' + seedIds[1]);
  await cardex.locator('.record-form small').getByText(seedIds[1], { exact: true }).waitFor();
  await cardex.getByText('Recorded Query membership', { exact: true }).click();
  const beforeRead = operations.filter(op => op === 'knowledge-inquiry-write').length;
  await click(cardex, /^Archive reading · current/);
  await cardex.getByText('17 recorded Entities', { exact: true }).waitFor();
  await click(cardex.getByRole('region', { name: 'Execution history' }), /Historical/);
  await cardex.getByText(/^Historical · current · evaluated/).first().waitFor();
  assert.equal(operations.filter(op => op === 'knowledge-inquiry-write').length, beforeRead);
  await click(cardex, 'Run / Refresh Query');
  await cardex.getByText('Query execution recorded.', { exact: true }).waitFor();
  assert.equal(db.prepare('SELECT count(*) FROM QueryExecution').pluck().get(), 3);
  await page.waitForFunction(() => document.querySelectorAll('section[aria-label="Execution history"] button').length === 3);

  const knowledgeCount = () => operations.filter(op => op.startsWith('knowledge-')).length;
  const beforeTyping = knowledgeCount();
  const observer = await cardex.locator('.record-form').evaluateHandle(node => {
    let count = 0;
    const watch = new MutationObserver(records => { count += records.length; });
    watch.observe(node, { subtree: true, attributes: true, childList: true, characterData: true });
    return async () => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      count += watch.takeRecords().length;
      watch.disconnect();
      return count;
    };
  });
  await flow.focus();
  await page.keyboard.press('End');
  await page.keyboard.insertText(' Outside Inquiry.');
  await flow.filter({ hasText: 'Outside Inquiry.' }).waitFor();
  const mutations = await observer.evaluate(read => read());
  await observer.dispose();
  assert.equal(mutations, 0);
  assert.equal(knowledgeCount(), beforeTyping);
  assert.equal(db.prepare('SELECT count(*) FROM QueryExecution').pluck().get(), 3);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ browser: browser.version(), returnedExactEntity: seedIds[1], anonymous: true,
    memberCount: seedIds.length, executionCount: 3, peekingWrites: 0,
    unrelatedTypingKnowledgeRequests: 0, unrelatedTypingQueryIo: 0, unrelatedTypingDetailMutations: mutations }, null, 2));
} catch (error) {
  if (page) console.error(await page.locator('body').innerText().catch(() => ''));
  throw error;
} finally {
  db?.close();
  await browser?.close();
  if (server && server.exitCode === null) { const exited = once(server, 'exit'); server.kill(); await exited; }
  await rm(workspace, { recursive: true, force: true });
}
