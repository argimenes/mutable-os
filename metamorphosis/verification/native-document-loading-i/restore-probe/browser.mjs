/** Prepare one established stock Workspace and restore byte-identical copies
 * from the two pinned checkouts. Diagnostics live outside both executables.
 *
 * Glossary
 * [Witness](../../../ontology/glossary.md#term-witness) — the ordered restore observations below.
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — one disposable copy per observation.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — one restored Flint tab's presentation.
 */
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import * as fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as pause } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { openCabinetKnowledge } from '../../../chrysalis-i/host/cabinet-knowledge.mjs';

const [checkouts, ...options] = process.argv.slice(2);
assert.ok(checkouts, 'Supply the parent of the detached base and candidate worktrees');
const prepareOnly = options.includes('--prepare');
const runRoot = path.resolve(checkouts, 'fixture-and-runs');
const ports = {
  base: '2f1a458cdfa19d577324365b9f96beb16e81399d',
  candidate: '48f82f27c5016e001f9880a93f71d0c71907b907',
};
const preload = fileURLToPath(new URL('host.mjs', import.meta.url));
const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const Database = createRequire(import.meta.url)('better-sqlite3');
const digest = image => createHash('sha256').update(image).digest('hex');
const samples = new URL('../../emergence-ib/specimens/', import.meta.url);
const specimens = { 'Small.ink': 'landucci-expanded', 'Large.ink': 'landucci-primary' };
const systemImages = ['workspace.json', 'desktop.json'];
const expectedNames = Object.keys(specimens);
const seed = path.join(runRoot, 'seed', 'Cabinet');
const indexState = cabinet => path.join(cabinet, '.mutable', 'mutable.db');
const stockPackage = role => path.resolve(checkouts, role, 'metamorphosis/chrysalis-i');
const notice = page => page.locator('#notice');
const flow = page => page.locator('article.folio:visible .flow').first();
const button = (page, name) => page.getByRole('button', { name, exact: true });
const settlement = text => text.trim().split('\n').filter(Boolean).map(line => JSON.parse(line));

/** Capture the two installed native tokens and both ledger tokens. The
 * files originate from the stock preparation and never change during a run. */
async function readFixtureImages(cabinet) {
  const images = { native: {}, arrangement: {} };
  for (const key of expectedNames) {
    const bytes = await fs.readFile(path.join(cabinet, key));
    const { owner, root, blocks } = JSON.parse(bytes);
    images.native[key] = { owner, root, blocks: blocks.length, bytes: bytes.length, token: digest(bytes) };
  }
  for (const key of systemImages) {
    const bytes = await fs.readFile(path.join(cabinet, '.mutable', key));
    const decoded = JSON.parse(bytes);
    images.arrangement[key] = { bytes: bytes.length, token: digest(bytes), decoded };
  }
  return images;
}

/** Inspect derived coverage without asking a running host to touch source
 * files. Include the exact indexed owner, key and generation of both routes. */
function readEstablishedHeads(cabinet) {
  const database = new Database(indexState(cabinet), { readonly: true });
  try {
    const { established, nativeFiles } = database.prepare(
      'SELECT established, nativeFiles FROM NativeCorpusCoverage WHERE singleton = 1').get();
    const heads = database.prepare(
      'SELECT document AS owner, path AS key, generation AS token FROM NativeStandoffSource ORDER BY path').all();
    return { established, nativeFiles, heads };
  } finally { database.close(); }
}

/** Run the stock host for one browser context, then release its local authority
 * before copying a Cabinet or opening another copy with the same saved identity. */
async function visit(browser, { role, cabinet, directory, measured }, exercise) {
  const requestTrace = path.join(directory, 'requests.ndjson');
  const readTrace = path.join(directory, 'reads.ndjson');
  const probes = measured ? ['--import', preload] : [];
  const env = { ...process.env, TMPDIR: runRoot, MUTABLE_PORT: '0',
    MUTABLE_SETTINGS_DIR: path.join(directory, 'settings'), RESTORE_REQUEST_TRACE: requestTrace,
    LOADING_WITNESS_TRACE: readTrace, LOADING_WITNESS_CABINET: cabinet };
  const server = spawn(process.execPath, ['--experimental-strip-types', ...probes,
    path.join(stockPackage(role), 'mutable/server.mjs'), '--cabinet', cabinet], { env, stdio: ['ignore', 'pipe', 'inherit'] });
  const lines = createInterface({ input: server.stdout });
  let context;
  try {
    const [announcement] = await once(lines, 'line', { signal: AbortSignal.timeout(15000) });
    const launch = announcement.match(/http:\/\/\S+/)[0];
    context = await browser.newContext({ viewport: { width: 1510, height: 990 } });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const readTraces = async () => ({
      hostRequests: settlement(await fs.readFile(requestTrace, 'utf8')),
      hostSource: settlement(await fs.readFile(readTrace, 'utf8')),
    });
    const result = await exercise({ page, context, launch, readTraces });
    assert.deepEqual(errors, []);
    return result;
  } finally {
    lines.close();
    await context?.close();
    if (server.exitCode === null && !server.signalCode) {
      const end = once(server, 'exit');
      server.kill();
      await end;
    }
  }
}

/** Establish and save the same two Landucci routes as in the earlier witness.
 * CARDex is used only to finish initial establishment before restore clocks. */
async function prepareWorkspace(browser) {
  await fs.mkdir(path.join(seed, '.mutable'), { recursive: true });
  for (const [key, directory] of Object.entries(specimens)) {
    await fs.copyFile(new URL(directory + '/native.ink', samples), path.join(seed, key));
  }
  openCabinetKnowledge(seed, { managed: true }).close();
  await visit(browser, { role: 'base', cabinet: seed, directory: path.dirname(seed), measured: false }, async ({ page, launch }) => {
    await page.goto(launch, { waitUntil: 'domcontentloaded' });
    await notice(page).filter({ hasText: 'Cabinet open' }).waitFor();
    await button(page, 'Cardex').click();
    const deadline = performance.now() + 12000;
    while (performance.now() < deadline) {
      const state = readEstablishedHeads(seed);
      if (state.established && state.heads.length === expectedNames.length) break;
      await pause(25);
    }
    assert.equal(readEstablishedHeads(seed).established, 1);
    assert.equal(readEstablishedHeads(seed).heads.length, 2);
    await button(page, 'Close Cardex').click();
    for (const key of expectedNames) {
      await page.locator('.tree button').filter({ hasText: key }).click();
      await page.locator('.tabbar button.current').filter({ hasText: key }).waitFor();
      await flow(page).waitFor();
    }
    await button(page, 'Save Workspace').click();
    await notice(page).filter({ hasText: 'Workspace saved' }).waitFor();
  });
}

/** Observe browser stages on the unchanged bundle. The monotonic browser
 * marks use navigation as origin. Debugger expressions return false so stock
 * execution is uninterrupted apart from the instrumentation's own cost. */
async function observeBrowserStages({ page, context, launch }, role) {
  await page.addInitScript(names => {
    const events = window.restoreMarks = [];
    const mark = window.markRestore = (stage, detail = {}) => events.push({ stage, at: performance.now(), ...detail });
    const original = JSON.parse;
    JSON.parse = function (...args) {
      const start = performance.now();
      const value = original.apply(this, args);
      let kind;
      if (value?.kind === 'document' && Array.isArray(value.blocks)) kind = 'native';
      else if (value?.kind === 'workspace') kind = 'workspace';
      else if (value?.schema === 2 && Array.isArray(value.instances)) kind = 'desktop';
      if (kind) mark('json', { kind, owner: value.owner, ms: performance.now() - start });
      return value;
    };
    const seen = new Set();
    new MutationObserver(() => {
      const active = document.querySelector('.tabbar button.current');
      const key = active && names.find(name => active.textContent.startsWith(name));
      if (!key || seen.has(key)) return;
      const mountedFlow = [...document.querySelectorAll('article.folio .flow')].find(node => !node.closest('[hidden]'));
      if (mountedFlow) {
        seen.add(key);
        mark('visible-route', { key, text: mountedFlow.textContent.slice(0, 60) });
      }
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden'] });
  }, expectedNames);
  const lines = (await fs.readFile(path.join(stockPackage(role), 'dist/mutable/app.js'), 'utf8')).split('\n');
  const construction = lines.findIndex(line => /^function reconstruct\(/.test(line));
  const constructed = lines.findIndex((line, i) => i > construction && line === '  return {' && lines[i + 1]?.trim() === 'wire,');
  const marks = [
    [lines.findIndex(line => /^function reconcileArrangement\(/.test(line)), 'markRestore("reconcile-arrangement")'],
    [lines.findIndex(line => line.includes('id: owner, signal } = claim.owner')), 'markRestore("route-reserved", {key: request.route ? claim.record?.key : request.key})'],
    [lines.findIndex(line => /^function parseFile\(/.test(line)), 'kind === "document" && markRestore("admit-native")'],
    [construction, 'markRestore("construct", {owner: file.owner})'],
    [constructed, 'markRestore("constructed", {owner: file.owner})'],
    [lines.findIndex(line => line.includes('const lease = session.resource;')), 'markRestore("deliver-lease", {key})'],
  ];
  const debug = await context.newCDPSession(page);
  await debug.send('Debugger.enable');
  for (const [lineNumber, action] of marks) {
    assert.ok(lineNumber >= 0, action);
    await debug.send('Debugger.setBreakpointByUrl', {
      lineNumber, url: new URL('/app.js', launch).href, condition: `(${action}, false)`,
    });
  }
}

/** Read response evidence outside the measured DOM boundary. Native images
 * are charged by UTF-8 source bytes and independently verified against disk. */
async function readBrowserReplies(responses, timeOrigin, fixture) {
  const result = [];
  for (const response of responses) {
    const request = response.request();
    const { op, key } = request.postDataJSON();
    const raw = await response.body();
    const reply = JSON.parse(raw);
    const timing = request.timing();
    if (key && (op === 'read' || op === 'read-document-source' || op === 'system-read')) {
      const expected = fixture.native[key] ?? fixture.arrangement[key];
      assert.equal(reply.token, expected.token);
      assert.equal(digest(reply.bytes), expected.token);
    }
    const start = timing.startTime - timeOrigin;
    result.push({ op, key, status: response.status(), at: start, responseEnd: start + timing.responseEnd,
      envelopeBytes: raw.length, sourceBytes: typeof reply?.bytes === 'string' ? Buffer.byteLength(reply.bytes) : 0 });
  }
  return result;
}

/** Run one ordinary cold restore with the earlier shell-ready/two-tab DOM
 * boundary and also preserve per-route presentation and stage stamps. */
async function restoreWorkspace(browser, role, id, fixture) {
  const directory = await fs.mkdtemp(path.join(runRoot, id + '-'));
  const cabinet = path.join(directory, 'Cabinet');
  await fs.cp(seed, cabinet, { recursive: true });
  assert.deepEqual(await readFixtureImages(cabinet), fixture.images);
  assert.deepEqual(readEstablishedHeads(cabinet), fixture.index);
  const visitResult = await visit(browser, { role, cabinet, directory, measured: true }, async session => {
    const { page, launch, readTraces } = session;
    const responses = [];
    page.on('response', response => {
      if (response.url().endsWith('/file')) responses.push(response);
    });
    await observeBrowserStages(session, role);
    const start = performance.now();
    await page.goto(launch, { waitUntil: 'domcontentloaded' });
    await notice(page).filter({ hasText: 'Cabinet open' }).waitFor();
    await page.waitForFunction(() => document.querySelectorAll('.tabbar button').length === 2);
    await flow(page).waitFor();
    const visibleMs = performance.now() - start;
    const { marks, timeOrigin, navigation } = await page.evaluate(() =>
      ({ marks: window.restoreMarks, timeOrigin: performance.timeOrigin,
        navigation: performance.getEntriesByType('navigation')[0].toJSON() }));
    const requests = await readBrowserReplies(responses, timeOrigin, fixture.images);
    const { hostRequests, hostSource } = await readTraces();
    const nativeReplies = requests.filter(row => row.op === (role === 'base' ? 'read' : 'read-document-source'));
    assert.deepEqual(nativeReplies.map(row => row.key), expectedNames);
    assert.deepEqual(requests.filter(row => row.op === 'system-read').map(row => row.key), systemImages);
    assert.deepEqual(hostSource.filter(row => row.kind === 'read').map(row => row.key), expectedNames);
    for (const stage of ['visible-route', 'route-reserved', 'deliver-lease']) {
      assert.deepEqual(marks.filter(row => row.stage === stage).map(row => row.key), expectedNames, stage);
    }
    for (const stage of ['admit-native', 'constructed']) assert.equal(marks.filter(row => row.stage === stage).length, 2, stage);
    assert.equal(marks.filter(row => row.stage === 'json' && row.kind === 'native').length, role === 'base' ? 4 : 2);
    return { id, role, visibleMs, navigation: {
      responseEnd: navigation.responseEnd, domContentLoadedEventEnd: navigation.domContentLoadedEventEnd,
    }, marks, requests, hostRequests, hostSource };
  });
  assert.deepEqual(await readFixtureImages(cabinet), fixture.images);
  assert.deepEqual(readEstablishedHeads(cabinet), fixture.index);
  return visitResult;
}

for (const [role, commit] of Object.entries(ports)) {
  const head = execFileSync('git', ['-C', stockPackage(role), 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  assert.equal(head, commit);
}
await fs.mkdir(runRoot, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  if (prepareOnly) {
    await prepareWorkspace(browser);
  } else {
    const fixture = { images: await readFixtureImages(seed), index: readEstablishedHeads(seed) };
    assert.equal(fixture.index.established, 1);
    assert.deepEqual(fixture.index.heads, ['Large.ink', 'Small.ink'].map(key => {
      const { owner, token } = fixture.images.native[key];
      return { owner, key, token };
    }));
    const pairs = [];
    for (const [offset, roles] of [['base', 'candidate'], ['candidate', 'base'], ['base', 'candidate']].entries()) {
      const runs = [];
      for (const role of roles) {
        const id = `pair-${offset + 1}-${role}`;
        const run = await restoreWorkspace(browser, role, id, fixture);
        runs.push(run);
        process.stderr.write(id + ' ' + run.visibleMs.toFixed(1) + ' ms\n');
      }
      pairs.push(runs);
    }
    console.log(JSON.stringify({ ports, chrome: browser.version(), fixture, pairs }, null, 2));
  }
} finally { await browser.close(); }
