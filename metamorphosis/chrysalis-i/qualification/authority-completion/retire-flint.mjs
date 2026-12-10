/** Run the actual bundled Flint against a Cabinet whose previous arrangement contains
 * an unavailable native resource and a never-adopted historical Window route. Move
 * files aside only in this test's temporary Cabinet. A fresh browser/process supplies
 * a cold recovery oracle independent of in-memory instance or Window counts.
 *
 * Glossary
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — chosen temporary local directory.
 * [Workspace](../../../ontology/glossary.md#term-workspace-layout) — canonical route and placement graph.
 * [Window](../../../ontology/glossary.md#term-window-pane) — the visible Desktop surface the test closes.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import * as fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import {
  applicationRegistry,
  createResolver,
  openWorkspace,
} from '@metamorphosis/chrysalis-i1/application';
import { localFolder } from '@metamorphosis/chrysalis-i1/folder';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import {
  closeOrdinaryCleanFlint,
  decideUnresolvedClose,
  suspendCabinetWithOfflineMembers,
  witnessUnpublishedClosure,
} from '../emergence-ic1/application-closure.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(path.join(root, '../../atlas-viewer/package.json'))(
  'playwright-core',
);
const cabinet = await fs.mkdtemp(path.join(os.tmpdir(), 'authority-completion-flint-'));
const system = path.join(cabinet, '.mutable'),
  desktopFile = path.join(system, 'desktop.json');
const names = ['Live.ink', 'Missing.ink', 'Historical.ink', 'Neighbour.ink'];
const original = new Map(),
  routeIds = new Map();
const definition = 'mutable/flint@1',
  retiring = 'retiring-instance',
  neighbour = 'neighbour-instance';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const report = {
  browser: browser.version(),
  pages: [],
  missing: [],
  afterClose: [],
  afterRecovery: [],
};

/** Build both supported forms of canonical participation, save both files, and then
 * make two previously acknowledged native Documents unavailable without deleting either. */
async function createMixedCabinet() {
  await fs.mkdir(system);
  const media = mediaServices(),
    registry = applicationRegistry();
  const resolver = createResolver({ ...media, storage: await localFolder(cabinet) });
  const workspace = await openWorkspace(await localFolder(system), 'workspace.json', media);
  registry.register(definition, async ({ key }) => ({
    resource: await resolver.create(key, { text: 'Edition ' + key }),
    present: () => () => {},
  }));
  for (const name of names) {
    const session = await registry.start(definition, { key: name });
    await session.resource.save();
    const id =
      name === 'Historical.ink'
        ? workspace.add(session)
        : workspace.addResourceRoute(
            { id: name === 'Neighbour.ink' ? neighbour : retiring, definition },
            session.resource,
          );
    routeIds.set(name, id);
    original.set(name, await fs.readFile(path.join(cabinet, name)));
    session.close();
  }
  await workspace.save();
  const group = (id, routes, x, z) => ({
    id,
    definition,
    routes,
    bounds: { x, y: 70, width: 590, height: 560, z },
    state: { version: 1, tabs: [], active: undefined },
  });
  const layout = {
    schema: 2,
    instances: [
      group(neighbour, [routeIds.get('Neighbour.ink')], 730, 1),
      group(
        retiring,
        names.slice(0, 3).map((n) => routeIds.get(n)),
        30,
        2,
      ),
    ],
  };
  await fs.writeFile(desktopFile, JSON.stringify(layout));
  for (const name of ['Missing.ink', 'Historical.ink'])
    await fs.rename(path.join(cabinet, name), path.join(cabinet, name + '.offline'));
}
/** Boot the shipped server on a fresh loopback port and load the ordinary launcher.
 * Each visit has a fresh browser context, so only acknowledged files survive it. */
async function visit(exercise) {
  const server = spawn(
    process.execPath,
    ['--experimental-strip-types', path.join(root, 'mutable/server.mjs'), '--cabinet', cabinet],
    { env: { ...process.env, MUTABLE_PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] },
  );
  const lines = createInterface({ input: server.stdout });
  const context = await browser.newContext({ viewport: { width: 1470, height: 880 } });
  try {
    const [launch] = await once(lines, 'line', { signal: AbortSignal.timeout(10000) });
    const page = await context.newPage();
    const faults = [];
    page.on('pageerror', (e) => faults.push(e.message));
    page.setDefaultTimeout(6000);
    await page.goto(launch.match(/http:\/\/\S+/)[0]);
    await page.waitForFunction(() =>
      document.querySelector('#notice')?.textContent.includes('Cabinet open'),
    );
    await exercise(page);
    assert.deepEqual(faults, []);
    report.pages.push({ exceptions: faults });
  } finally {
    await context.close();
    lines.close();
    if (server.exitCode === null && !server.signalCode) {
      const end = once(server, 'exit');
      server.kill();
      await end;
    }
  }
}
/** Wait for the conditional Desktop write and its visible acknowledgement before reading the two storage oracles. */
async function saveWorkspace(page) {
  const acknowledgement = page.waitForResponse((response) => {
    if (!response.url().endsWith('/file') || response.request().method() !== 'POST') return false;
    const body = response.request().postDataJSON();
    return body?.op === 'system-write' && body.key === 'desktop.json' && response.ok();
  });
  await page.getByRole('button', { name: 'Save Workspace', exact: true }).click();
  await acknowledgement;
  await page.waitForFunction(() =>
    document.querySelector('#notice')?.textContent.includes('Workspace saved'),
  );
}
async function canonicalNames() {
  const workspace = await openWorkspace(
    await localFolder(system),
    'workspace.json',
    mediaServices(),
  );
  return workspace.routes.map((r) => r.key).sort();
}
/** Read the known fixture filenames through each tab's accessible name. Flint also
 * displays route status inside a button, outside its name. Count every button so an
 * unexpected filename, duplicate occurrence or unexplained tab cannot pass recovery. */
async function readOpenFilenames(page) {
  const tabbars = page.locator('.tabbar');
  const observed = [];
  for (const filename of names) {
    const count = await tabbars.getByRole('button', { name: filename, exact: true }).count();
    for (let index = 0; index < count; index++) observed.push(filename);
  }
  assert.equal(observed.length, await tabbars.getByRole('button').count(), 'Unrecognised tab');
  return observed.sort();
}
/** Exercise both answers to the last dirty writer's Application guard. This
 * visit ends without a further Save Workspace, so the next cold start must recover
 * the last published arrangement and the original manually saved Document. */
async function checkDirtyFlintClosure(page) {
  // The displayed filename acquires a dirty marker after input.
  const target = page.locator('.pane').filter({
    has: page.locator('.tabbar').getByRole('button', { name: /^Neighbour\.ink(?: •)?$/ }),
  });
  const flow = target.locator('article.folio:visible .flow').first();
  await flow.press('End');
  await page.keyboard.insertText(' UNSAVED');
  assert.match(await flow.textContent(), / UNSAVED/);
  await checkConcurrentSiblingRelease(page, target);
  const close = target.getByRole('button', { name: 'Close Flint', exact: true });
  await close.click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Keep editing', exact: true }).click();
  assert.match(await flow.textContent(), / UNSAVED/);
  await close.click();
  await dialog.getByRole('button', { name: 'Discard', exact: true }).click();
  await target.waitFor({ state: 'detached' });
  assert.deepEqual(await readOpenFilenames(page), ['Live.ink']);
  assert.deepEqual(await fs.readFile(path.join(cabinet, 'Neighbour.ink')), original.get('Neighbour.ink'));
  report.dirtyClosure = { keptEditsOnVeto: true, authoredBytesPreservedAfterDiscard: true };
}
/** Duplicate the dirty Document, then request Application closure and release the
 * sibling tab in the same turn. Each button uses the real provider. The host awaits
 * guard approval between observing the sibling and retiring the original writer.
 * The surviving pane must still own the edited bytes and be able to veto a retry. */
async function checkConcurrentSiblingRelease(page, originalPane) {
  await originalPane.getByRole('button', { name: 'New Window', exact: true }).click();
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.tabbar button')].filter((button) =>
      button.textContent.includes('Neighbour.ink •'),
    ).length === 2,
  );
  const released = await page.evaluate(async () => {
    const [original, sibling] = [...document.querySelectorAll('.pane')].filter((pane) =>
      pane.querySelector('.tabbar button')?.textContent.includes('Neighbour.ink'),
    );
    original.querySelector('button[aria-label="Close Flint"]').click();
    [...sibling.querySelectorAll('button')].find((button) => button.textContent === 'Close tab').click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    return { originalMounted: original.isConnected, siblingTabCount: sibling.querySelectorAll('.tabbar button').length };
  });
  assert.deepEqual(released, { originalMounted: true, siblingTabCount: 0 },
    'The sibling may relinquish its tab while the original keeps the last dirty writer');
  assert.equal(await page.getByRole('dialog').count(), 0);
  assert.equal(await page.getByRole('button', { name: 'Neighbour.ink •', exact: true }).count(), 1,
    'Concurrent closure must preserve the last dirty tab');
  assert.match(await originalPane.locator('article.folio:visible .flow').first().textContent(), / UNSAVED/);
  // The duplicate Window remains in front after closing its tab. Close that clean
  // shell so the next real pointer click reaches the original Window's title bar.
  const emptySibling = page.locator('.pane').filter({
    has: page.locator('.tabbar'), hasNot: page.locator('.tabbar button'),
  });
  await emptySibling.getByRole('button', { name: 'Close Flint', exact: true }).click();
  await emptySibling.waitFor({ state: 'detached' });
  report.concurrentSiblingReleaseKeptEdits = true;
}
/** Locate the same reader across a dirty-marker change. Each fixture file has one
 * displayed tab except during the deliberately duplicated-neighbour race above. */
function paneForFile(page, name) {
  return page.locator('.pane').filter({ has: page.locator('.tabbar button', { hasText: name }) });
}

try {
  await createMixedCabinet();
  const filesDuringClosure = [
    '.mutable/workspace.json', '.mutable/desktop.json', 'Live.ink', 'Neighbour.ink',
    'Missing.ink.offline', 'Historical.ink.offline',
  ];
  report.decisions = [];
  await visit(async (page) => {
    assert.deepEqual(await readOpenFilenames(page), ['Live.ink', 'Neighbour.ink']);
    const target = paneForFile(page, 'Live.ink');
    report.cleanClosure = await witnessUnpublishedClosure(page, cabinet, filesDuringClosure, async () => {
      await closeOrdinaryCleanFlint(page, paneForFile(page, 'Neighbour.ink'));
      report.decisions.push(await decideUnresolvedClose(page, target, { dirty: false, approve: false }));
    });
  });
  await visit(async (page) => {
    assert.deepEqual(await readOpenFilenames(page), ['Live.ink', 'Neighbour.ink']);
    await suspendCabinetWithOfflineMembers(page);
    report.missing = await canonicalNames();
    assert.deepEqual(report.missing, [...names].sort());
  });
  await visit(async (page) => {
    await checkDirtyFlintClosure(page);
    const target = paneForFile(page, 'Live.ink'), flow = target.locator('article.folio:visible .flow').first();
    await flow.press('End');
    await page.keyboard.insertText(' UNPUBLISHED');
    assert.match(await flow.textContent(), / UNPUBLISHED/);
    report.dirtyAndUnavailable = await witnessUnpublishedClosure(page, cabinet, filesDuringClosure, async () => {
      report.decisions.push(await decideUnresolvedClose(page, target, { dirty: true, approve: false }));
      report.decisions.push(await decideUnresolvedClose(page, target, { dirty: true, approve: true }));
    });
  });
  await visit(async (page) => {
    assert.deepEqual(await readOpenFilenames(page), ['Live.ink', 'Neighbour.ink']);
    const target = paneForFile(page, 'Live.ink');
    assert.doesNotMatch(await target.locator('article.folio:visible .flow').first().textContent(), /UNPUBLISHED/);
    report.approvedCleanClosure = await witnessUnpublishedClosure(page, cabinet, filesDuringClosure, async () => {
      report.decisions.push(await decideUnresolvedClose(page, target, { dirty: false, approve: true }));
    });
    await saveWorkspace(page);
    const arrangement = JSON.parse(await fs.readFile(desktopFile, 'utf8'));
    assert.equal(
      arrangement.instances.some((r) => r.id === retiring),
      false,
    );
    report.afterClose = await canonicalNames();
  });
  for (const name of ['Missing.ink', 'Historical.ink'])
    await fs.rename(path.join(cabinet, name + '.offline'), path.join(cabinet, name));
  await visit(async (page) => {
    report.afterRecovery = await readOpenFilenames(page);
    await saveWorkspace(page);
    const arrangement = JSON.parse(await fs.readFile(desktopFile, 'utf8'));
    report.recoveredInstances = arrangement.instances.map((r) => r.id).sort();
  });
  for (const name of names)
    assert.deepEqual(await fs.readFile(path.join(cabinet, name)), original.get(name));
  report.authoredFileCount = names.length;
  console.log(JSON.stringify(report, null, 2));
  assert.deepEqual(report.afterClose, ['Neighbour.ink']);
  assert.deepEqual(report.afterRecovery, ['Neighbour.ink']);
  assert.deepEqual(report.recoveredInstances, [neighbour]);
} finally {
  await browser.close();
  await fs.rm(cabinet, { recursive: true, force: true });
}
