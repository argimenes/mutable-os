/** Restore an ordinary Cabinet containing a deliberately stale I-B Desktop arrangement.
 * The independent oracle obtains route identities from the Workspace SDK and checks the
 * browser's actual presentations and the next files on disk. Every generated resource,
 * running browser and host process belongs to this one invocation.
 *
 * Glossary
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — selected filesystem directory with a private system directory.
 * [Placement](../../../ontology/glossary.md#term-placement) — persisted, identified route to one resource occurrence.
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import {
  applicationRegistry,
  createResolver,
  openWorkspace,
} from '@metamorphosis/chrysalis-i1/application';
import { localFolder } from '@metamorphosis/chrysalis-i1/folder';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';

const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(path.join(pkg, '../../atlas-viewer/package.json'))(
  'playwright-core',
);
const cabinet = await fs.mkdtemp(path.join(os.tmpdir(), 'sovereignty-restoration-'));
const system = path.join(cabinet, '.mutable');
const report = { pages: [], controls: [] };
const baseline = process.argv.includes('--baseline');
const editionNames = ['Listed.ink', 'Missing-from-layout.ink'];
const bytes = new Map();
const browser = await chromium.launch({ channel: 'chrome' });
report.browser = browser.version();

/** Produce two actual saved SDK Documents and independent Window routes. Publishing
 * an arrangement containing only the first simulates a successful Workspace write
 * followed by an interrupted Desktop write at I-B. */
async function writeLegacyCabinet() {
  await fs.mkdir(system);
  const services = mediaServices();
  const resolver = createResolver({ ...services, storage: await localFolder(cabinet) });
  const workspace = await openWorkspace(await localFolder(system), 'workspace.json', services);
  const registry = applicationRegistry();
  registry.register('mutable/flint@1', async ({ key }) => ({
    resource: await resolver.create(key, { text: 'Original edition ' + key }),
    present: () => () => {},
  }));
  const routes = [];
  for (const key of editionNames) {
    const session = await registry.start('mutable/flint@1', { key });
    await session.resource.save();
    routes.push(workspace.add(session));
    session.close();
    bytes.set(key, await fs.readFile(path.join(cabinet, key)));
  }
  await workspace.save();
  const layout = {
    windows: [
      {
        bounds: workspace.windows[0].bounds,
        tabs: [{ id: routes[0], scroll: 0 }],
        active: routes[0],
      },
    ],
    tools: [],
    active: 0,
  };
  await fs.writeFile(path.join(system, 'desktop.json'), JSON.stringify(layout));
  return routes;
}

/** Give one clean host and browser session the same Cabinet. The callback observes GUI
 * controls only. Terminating the process after a page closes preserves the test's files. */
async function visitDesktop(exercise) {
  const server = spawn(
    process.execPath,
    ['--experimental-strip-types', path.join(pkg, 'mutable/server.mjs'), '--cabinet', cabinet],
    { env: { ...process.env, MUTABLE_PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] },
  );
  const lines = createInterface({ input: server.stdout });
  let context;
  try {
    const [launch] = await once(lines, 'line', { signal: AbortSignal.timeout(15000) });
    context = await browser.newContext({ viewport: { width: 1510, height: 990 } });
    const page = await context.newPage();
    page.setDefaultTimeout(7500);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(launch.match(/http:\/\/\S+/)[0], { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() =>
      document.querySelector('#notice')?.textContent.includes('Cabinet open'),
    );
    await exercise(page);
    assert.deepEqual(errors, []);
    report.pages.push({ exceptions: errors });
  } finally {
    lines.close();
    await context?.close();
    if (server.exitCode === null && !server.signalCode) {
      const exit = once(server, 'exit');
      server.kill();
      await exit;
    }
  }
}

/** Capture the newly published shell files through an explicit user action. The
 * success notice is the observable acknowledgement for both writes. */
async function saveWorkspace(page) {
  await page.getByRole('button', { name: 'Save Workspace', exact: true }).click();
  await page.waitForFunction(() =>
    document.querySelector('#notice')?.textContent.includes('Workspace saved'),
  );
}

const file = path.join(system, 'desktop.json');
try {
  const routes = await writeLegacyCabinet();
  await visitDesktop(async (page) => {
    // Tab names identify the opened resources. Route status has its own accessible
    // description and may also have visible text inside the same button.
    const expectedTitles = baseline ? [editionNames[0]] : editionNames;
    const tabbar = page.locator('.tabbar');
    assert.equal(await tabbar.getByRole('button').count(), expectedTitles.length);
    const labels = [];
    for (const title of expectedTitles) {
      const tab = tabbar.getByRole('button', { name: title, exact: true });
      assert.equal(await tab.count(), 1, 'Expected one recovered tab for ' + title);
      labels.push(await tab.innerText());
    }
    report.controls.push({ legacyVisible: labels, canonicalRoutes: routes.length });
    if (!baseline) await saveWorkspace(page);
  });
  if (!baseline) {
    const migrated = JSON.parse(await fs.readFile(file, 'utf8'));
    assert.equal(migrated.schema, 2);
    const claims = migrated.instances.flatMap((r) => r.routes ?? []);
    for (const id of routes)
      assert.equal(
        claims.filter((x) => x === id).length,
        1,
        'Each valid route must have exactly one saved claimant',
      );
    // Issue a fresh canonical resource session from an independent provider. Its
    // saved claim stays authoritative even though the production catalogue lacks it.
    const offlineKey = 'independent/unknown-window@9',
      services = mediaServices();
    const workspace = await openWorkspace(await localFolder(system), 'workspace.json', services);
    const resolver = createResolver({ ...services, storage: await localFolder(cabinet) });
    const registry = applicationRegistry();
    registry.register(offlineKey, async () => ({
      resource: await resolver.open(editionNames[1]),
      present: () => () => {},
    }));
    const offlineSession = await registry.start(offlineKey, {});
    const offlineRoute = workspace.add(offlineSession);
    await workspace.save();
    offlineSession.close();
    const reserved = {
      id: 'independent-offline-instance',
      definition: offlineKey,
      state: { version: 11, unknown: { lines: ['preserve', null, 42] } },
      routes: [offlineRoute],
    };
    // The prior grant belongs to the absent provider. The opaque provider state
    // intentionally does not use any structure known to the Desktop.
    migrated.instances.push(reserved);
    await fs.writeFile(file, JSON.stringify(migrated));
    await visitDesktop(saveWorkspace);
    const resaved = JSON.parse(await fs.readFile(file, 'utf8'));
    const actual = resaved.instances.find((row) => row.id === reserved.id);
    assert.deepEqual(actual, reserved);
    assert.equal(
      resaved.instances.flatMap((r) => r.routes ?? []).filter((id) => id === offlineRoute).length,
      1,
      'A present provider silently annexed an unavailable provider route',
    );
    report.controls.push({
      dormantDefinition: actual.definition,
      retainedRouteCount: actual.routes.length,
    });
    for (const [name, original] of bytes)
      assert.deepEqual(await fs.readFile(path.join(cabinet, name)), original);
  }
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
  await fs.rm(cabinet, { recursive: true, force: true });
}
