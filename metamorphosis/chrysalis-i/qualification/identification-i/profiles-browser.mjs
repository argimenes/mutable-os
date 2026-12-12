/** Qualify Profile defaults, the live writer and process reopening through
 * production Flint and CARDex in disposable storage.
 * Glossary. [User Profile](../../../ontology/glossary.md#concept-user-profile) — local preference set associated with a durable Actor.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import Database from 'better-sqlite3';

const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(path.join(pkg, '../../atlas-viewer/package.json'))('playwright-core');
const temporary = await fs.mkdtemp(path.join(os.tmpdir(), 'identification-browser-'));
const cabinet = path.join(temporary, 'cabinet'), settings = path.join(temporary, 'settings');
const filename = 'Michelangelo.ink';
let server, browser;

async function startHost() {
  server = spawn(process.execPath, ['--experimental-strip-types', path.join(pkg, 'mutable/server.mjs'), '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: settings }, stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: server.stdout });
  const [line] = await once(lines, 'line');
  lines.close();
  return line.match(/http:\/\/\S+/)[0];
}

async function stopHost() {
  if (!server || server.exitCode !== null || server.signalCode !== null) return;
  const done = once(server, 'exit');
  server.kill();
  await done;
}

try {
  await fs.mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  const bytes = await fs.readFile(new URL('../../../verification/emergence-ib/specimens/michelangelo-primary/native.ink', import.meta.url));
  await fs.writeFile(path.join(cabinet, filename), bytes);
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1540, height: 970 } });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    const send = window.fetch.bind(window);
    window.requests = [];
    window.fetch = async (url, options) => {
      const body = options?.body && JSON.parse(options.body);
      if (body) requests.push(body);
      if (body?.op === 'knowledge-write' && window.holdWrite) {
        window.holdWrite = false;
        await new Promise(resolve => { window.resumeWrite = resolve; });
      }
      const response = await send(url, options);
      if (body?.op === 'identity-select' && response.ok && window.dropProfileAcknowledgement) {
        window.dropProfileAcknowledgement = false;
        throw Error('Qualification dropped a committed Profile selection acknowledgement');
      }
      if (body?.op === 'knowledge-write' && response.ok && window.dropAcknowledgement) {
        window.dropAcknowledgement = false;
        const receipt = await response.clone().json();
        // Use the already-admitted role in this disposable Desktop to submit
        // a separate, later edit. CARDex receives neither this response nor a
        // substituted acknowledgement for its original operation.
        window.advanceEntity = async () => {
          const sendBody = request => send(url, { ...options, body: JSON.stringify(request) });
          const active = await (await sendBody({ op: 'identity-read' })).json();
          const later = await sendBody({
            ...body, participation: active.participation, origin: active.participation,
            change: { id: receipt.id, operationId: crypto.randomUUID(), expected: receipt.revision,
              fields: { name: 'Later authorised revision' } },
          });
          return { status: later.status, record: await later.json() };
        };
        throw Error('Qualification dropped a committed response');
      }
      return response;
    };
  });
  await page.goto(await startHost());
  const panel = title => page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: new RegExp('^' + title + '$') }) });
  const menus = page.locator('#local-profile');
  const active = menus.getByLabel('Active Profile', { exact: true });
  const appearance = page.getByLabel('Appearance', { exact: true });
  const typography = menus.getByLabel('Profile typography', { exact: true });
  const theme = async (name, count) => page.waitForFunction(({ name, count }) =>
    [...document.querySelectorAll('.pane .flow[contenteditable]')].filter(flow =>
      (getComputedStyle(flow).fontFamily.includes('Palatino') ? 'Venetian' : 'Contemporary') === name).length >= count,
  { name, count });
  const menuOpen = () => menus.evaluate(node => node.open);
  const toggleMenu = () => menus.locator('summary').click();
  async function selectProfile(name) {
    if (!(await menuOpen())) await toggleMenu();
    await active.selectOption({ label: name });
    await menus.locator('small').filter({ hasText: name.split(' · ')[1] }).waitFor();
  }
  async function createProfile(name, actor) {
    await menus.getByLabel('New Profile name', { exact: true }).fill(name);
    await menus.getByLabel('Declared Actor name', { exact: true }).fill(actor);
    await menus.getByRole('button', { name: 'Create Profile' }).click();
    await active.locator('option').filter({ hasText: name + ' · ' + actor }).waitFor({ state: 'attached' });
  }

  await panel('Flint').locator('.tree button').filter({ hasText: filename }).click();
  await panel('Flint').locator('.flow[contenteditable]').first().waitFor();
  await toggleMenu();
  await createProfile('First Profile', 'First Actor');
  await createProfile('Second Profile', 'Second Actor');
  await selectProfile('First Profile · First Actor');
  await typography.selectOption('edition/venetian@1');
  await theme('Venetian', 1);
  await toggleMenu();
  await appearance.selectOption('studio/slate@1');
  await page.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() === '#f3f7fa');
  await panel('Flint').getByRole('button', { name: 'New Window', exact: true }).click();
  const readers = panel('Flint');
  await readers.nth(1).getByRole('button', { name: 'Venetian', exact: true }).click();
  await page.evaluate(() => {
    window.originalPanes = [...document.querySelectorAll('.pane')];
    window.originalFlows = originalPanes.map(pane => pane.querySelector('.flow[contenteditable]'));
    window.originalText = originalFlows.map(flow => flow.textContent);
    window.watchParticipation = requests.length;
  });
  await page.evaluate(() => { window.dropProfileAcknowledgement = true; });
  await selectProfile('Second Profile · Second Actor');
  assert.deepEqual(await page.evaluate(() => requests.slice(watchParticipation).map(request => request.op).filter(op => op.startsWith('identity-'))),
    ['identity-select', 'identity-read']);
  await typography.selectOption('edition/contemporary@1');
  await page.waitForFunction(() => {
    const fonts = originalFlows.map(flow => getComputedStyle(flow).fontFamily);
    return fonts[0].includes('system-ui') && fonts[1].includes('Palatino');
  });
  assert.equal(await appearance.inputValue(), '');
  assert.equal(await page.evaluate(() => originalPanes.every((pane, index) =>
    [...document.querySelectorAll('.pane')][index] === pane &&
    originalFlows[index] === pane.querySelector('.flow[contenteditable]') &&
    originalFlows[index].textContent === originalText[index])), true);
  assert.equal(await page.locator('.tabbar .current').filter({ hasText: '•' }).count(), 0);
  assert.deepEqual(await fs.readFile(path.join(cabinet, filename)), bytes);
  assert.equal(await page.evaluate(() => requests.slice(watchParticipation).filter(request => request.op.startsWith('knowledge-')).length), 0);

  await selectProfile('First Profile · First Actor');
  const firstActor = JSON.parse(await fs.readFile(path.join(settings, 'profiles.json'), 'utf8')).actors[0];
  await menus.getByLabel('Profile name', { exact: true }).fill('Renamed Profile');
  await menus.getByRole('button', { name: 'Rename Profile', exact: true }).click();
  await active.locator('option').filter({ hasText: 'Renamed Profile · First Actor' }).waitFor({ state: 'attached' });
  await toggleMenu();
  await page.locator('#launcher').getByRole('button', { name: 'Cardex', exact: true }).click();
  const cardex = panel('Cardex');
  const add = () => cardex.getByRole('button', { name: 'New record', exact: true }).click();
  const apply = () => cardex.getByRole('button', { name: 'Apply changes', exact: true }).click();
  const status = text => cardex.getByRole('status').filter({ hasText: text }).waitFor();
  await add();
  await cardex.getByLabel('name', { exact: true }).fill('Attributed creation');
  await page.evaluate(() => { window.dropAcknowledgement = true; });
  await apply();
  await status('acknowledgement lost');
  await selectProfile('Second Profile · Second Actor');
  await toggleMenu();
  const later = await page.evaluate(() => window.advanceEntity());
  assert.equal(later.status, 200, JSON.stringify(later.record));
  await cardex.getByRole('button', { name: 'Retry submitted operation' }).click();
  await status('original outcome confirmed');
  await page.waitForFunction(() => document.querySelector('.record-form [aria-label="name"]')?.value === 'Later authorised revision');
  const committed = await page.evaluate(() => requests.filter(request => request.op === 'knowledge-write'));
  assert.equal(committed.length, 2);
  assert.deepEqual(committed[0].change, committed[1].change);
  assert.equal(committed[0].origin, committed[1].origin);
  assert.notEqual(committed[0].participation, committed[1].participation);

  await selectProfile('Renamed Profile · First Actor');
  await toggleMenu();
  await add();
  await cardex.getByLabel('name', { exact: true }).fill('Refused after retirement');
  await page.evaluate(() => { window.holdWrite = true; });
  await apply();
  await page.waitForFunction(() => !!window.resumeWrite);
  await selectProfile('Second Profile · Second Actor');
  await selectProfile('Renamed Profile · First Actor');
  await toggleMenu();
  await page.evaluate(() => window.resumeWrite());
  await status('Participation retired');

  // Read canonical attribution independently of both the browser and its receipt.
  const current = new Database(path.join(cabinet, '.mutable', 'mutable.db'), { readonly: true });
  const audit = new Database(path.join(cabinet, '.mutable', 'audit.db'), { readonly: true });
  try {
    const entities = current.prepare('SELECT name,createdByActorGuid,revision FROM Entity').all();
    assert.deepEqual(entities, [{ name: 'Later authorised revision', createdByActorGuid: firstActor.id, revision: 1 }]);
    const original = JSON.parse(audit.prepare('SELECT attributes FROM AuditMutation WHERE guid=?')
      .get(committed[0].change.operationId).attributes).receipt;
    assert.equal(original.result.entity.name, 'Attributed creation');
    assert.equal(audit.prepare('SELECT actorGuid FROM AuditMutation WHERE guid=?').get(committed[0].change.operationId).actorGuid, firstActor.id);
  } finally { current.close(); audit.close(); }
  assert.deepEqual(await fs.readFile(path.join(cabinet, filename)), bytes);
  assert.deepEqual(errors, []);

  await page.close();
  await stopHost();
  const reopened = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await reopened.goto(await startHost());
  const selected = reopened.locator('#local-profile');
  await selected.locator('summary').click();
  assert.equal(await selected.getByLabel('Profile name', { exact: true }).inputValue(), 'Renamed Profile');
  assert.equal(await selected.getByLabel('Profile typography', { exact: true }).inputValue(), 'edition/venetian@1');
  assert.equal(await reopened.getByLabel('Appearance', { exact: true }).inputValue(), 'studio/slate@1');
  await selected.getByText(firstActor.id, { exact: false }).waitFor();
  console.log(JSON.stringify({
    chrome: browser.version(), profileRenameAndStartup: true, authoredBytesPreserved: true,
    independentReadings: true, applicationPanesPreserved: true, profileSwitchKnowledgeRequests: 0,
    committedUnderOriginalActor: firstActor.id, receiptRecoveredAcrossProfileSwitch: true, profileAcknowledgementRecovered: true,
    pendingWriteRefusedAfterReselection: true, laterRevisionShownAfterReceiptRecovery: true, errors,
  }, null, 2));
} finally {
  await browser?.close();
  await stopHost();
  await fs.rm(temporary, { recursive: true, force: true });
}
