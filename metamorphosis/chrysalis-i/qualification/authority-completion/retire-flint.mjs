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
try {
  await createMixedCabinet();
  await visit(async (page) => {
    const visible = await page.locator('.tabbar button').allTextContents();
    assert.deepEqual(visible.sort(), ['Live.ink', 'Neighbour.ink']);
    await saveWorkspace(page);
    report.missing = await canonicalNames();
    assert.deepEqual(report.missing, [...names].sort());
  });
  await visit(async (page) => {
    const pane = page
      .locator('.pane')
      .filter({ has: page.locator('.tabbar button', { hasText: 'Live.ink' }) });
    await pane.getByRole('button', { name: 'Close Flint', exact: true }).click();
    await pane.waitFor({ state: 'detached' });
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
    report.afterRecovery = (await page.locator('.tabbar button').allTextContents()).sort();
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
