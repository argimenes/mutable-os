/** Observe native file operations through stock Flint on disposable Cabinets.
 * The parse probe records Document objects. Debugger conditions count runtime
 * construction separately from the local browser clocks and HTTP observations.
 * Glossary. [Witness](../../../ontology/glossary.md#term-witness) — scoped observation.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — one mounted view.
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';
import { createRequire } from 'node:module';
import { createHash, randomUUID } from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';

const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const Database = createRequire(import.meta.url)('better-sqlite3');
const baseline = process.argv.includes('--baseline');
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'native-document-loading-i-'));
const cabinet = path.join(root, 'Cabinet');
const specimens = new URL('../../../verification/emergence-ib/specimens/', import.meta.url);
const bundle = await fs.readFile(path.join(pkg, 'dist/mutable/app.js'), 'utf8');
const bundleLines = bundle.split('\n');
const constructionLine = bundleLines.findIndex(line => /^function reconstruct\(/.test(line));
const admissionLine = bundleLines.findIndex(line => /^function parseFile\(/.test(line));
const reconstructedLine = bundleLines.findIndex((line, index) =>
  index > constructionLine && line === '  return {' && bundleLines[index + 1]?.trim() === 'wire,');
assert.ok(constructionLine >= 0 && admissionLine >= 0 && reconstructedLine >= 0);

const report = { baseline, head: process.env.LOADING_WITNESS_REVISION, fixtures: {}, cases: {} };
const digest = value => createHash('sha256').update(value).digest('hex');
const notice = page => page.locator('#notice');
const selection = (page, key) => page.locator('.tree button').filter({ hasText: key });
const tabs = page => page.locator('.tabbar').getByRole('button');
const flow = page => page.locator('article.folio:visible .flow').first();
const button = (page, name) => page.getByRole('button', { name, exact: true });
let browser;

/** Give each visit a separate local server session. Capture completed response
 * bodies and native operations only for the selected key. */
async function visit(exercise) {
  const trace = path.join(root, randomUUID() + '.ndjson');
  await fs.writeFile(trace, '');
  const readHostTrace = async () => (await fs.readFile(trace, 'utf8')).trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
  const preload = fileURLToPath(new URL('host-witness.mjs', import.meta.url));
  const server = spawn(process.execPath, ['--experimental-strip-types', '--import', preload,
    path.join(pkg, 'mutable/server.mjs'), '--cabinet', cabinet], {
    env: {
      ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(root, 'settings'),
      LOADING_WITNESS_TRACE: trace, LOADING_WITNESS_CABINET: cabinet,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: server.stdout });
  let context;
  try {
    const [announcement] = await once(lines, 'line', { signal: AbortSignal.timeout(15000) });
    const launch = announcement.match(/http:\/\/\S+/)[0];
    context = await browser.newContext({ viewport: { width: 1510, height: 990 } });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [], responses = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (!response.url().endsWith('/file')) return;
      const { op, key } = response.request().postDataJSON();
      responses.push({ op, key, status: response.status(), body: response.body() });
    });
    await page.addInitScript(() => {
      window.loadingWitness = { parses: 0, parseMs: 0, reconstructions: 0, reconstructionMs: 0, admissions: 0 };
      const original = JSON.parse;
      JSON.parse = function (...args) {
        const start = performance.now();
        const value = original.apply(this, args);
        if (value?.kind === 'document' && Array.isArray(value.blocks)) {
          window.loadingWitness.parses++;
          window.loadingWitness.parseMs += performance.now() - start;
        }
        return value;
      };
    });
    const debuggerSession = await context.newCDPSession(page);
    await debuggerSession.send('Debugger.enable');
    const breakpoints = [
      [admissionLine, 'kind === "document" && globalThis.loadingWitness.admissions++'],
      [constructionLine, 'globalThis.loadingWitness.reconstructions++, globalThis.loadingReconstructionStart = performance.now()'],
      [reconstructedLine, 'globalThis.loadingWitness.reconstructionMs += performance.now() - globalThis.loadingReconstructionStart'],
    ];
    for (const [lineNumber, effect] of breakpoints) {
      await debuggerSession.send('Debugger.setBreakpointByUrl', {
        lineNumber, url: new URL('/app.js', launch).href,
        condition: `(${effect}, false)`,
      });
    }
    const openedAt = performance.now();
    await page.goto(launch, { waitUntil: 'domcontentloaded' });
    await notice(page).filter({ hasText: 'Cabinet open' }).waitFor();
    await exercise({ page, responses, readHostTrace, openedAt });
    assert.deepEqual(errors, []);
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

/** Count the complete source image separately from its JSON envelope. Body
 * lengths charge UTF-8 payload bytes before browser-side decoding. */
async function documentResponses(responses, key) {
  return Promise.all(responses.filter(entry => entry.key === key).map(async ({ op, status, body }) => {
    const raw = await body;
    const decoded = JSON.parse(raw);
    const image = decoded?.bytes ?? decoded?.text ?? decoded?.selection?.text;
    return { op, status, envelopeBytes: raw.length, sourceBytes: typeof image === 'string' ? Buffer.byteLength(image) : 0, token: decoded?.token };
  }));
}

/** Open via the visible Explorer and wait for an independently counted tab.
 * The DOM readiness proxy includes instrumentation and automation overhead. */
async function openExplorer({ page, responses, readHostTrace }, key) {
  const expectedTabs = await tabs(page).count() + 1;
  const before = await page.evaluate(() => ({ ...window.loadingWitness }));
  const responseStart = responses.length;
  const hostStart = (await readHostTrace()).length;
  const start = performance.now();
  await selection(page, key).click();
  await page.waitForFunction(count => document.querySelectorAll('.tabbar button').length === count, expectedTabs);
  await flow(page).waitFor();
  const firstVisibleMs = performance.now() - start;
  const after = await page.evaluate(() => window.loadingWitness);
  return {
    counts: Object.fromEntries(Object.entries(after).map(([key, value]) => [key, value - before[key]])),
    firstVisibleMs,
    requests: await documentResponses(responses.slice(responseStart), key),
    host: (await readHostTrace()).slice(hostStart).filter(row =>
      row.key === key || row.kind === 'parse' && row.owner === report.fixtures[key]?.owner),
  };
}

function checkCold(result, baselineParses, baselineAdmissions, baselineRuntimes, baselineReads) {
  const imageTransfers = result.requests.filter(row => row.sourceBytes);
  assert.equal(imageTransfers.length, baseline ? baselineReads : 1);
  assert.equal(result.host.filter(row => row.kind === 'read').length, imageTransfers.length);
  assert.equal(result.counts.parses, baseline ? baselineParses : 1);
  assert.equal(result.counts.admissions, baseline ? baselineAdmissions : 1);
  assert.equal(result.counts.reconstructions, baseline ? baselineRuntimes : 1);
}

/** Read the saved model, not a DOM serialization. Compare exact authored
 * opaque fields and Standoff through the candidate's capture and receipt. */
async function readNativeFile(key) {
  const bytes = await fs.readFile(path.join(cabinet, key));
  return { bytes, file: JSON.parse(bytes), token: digest(bytes) };
}

/** Wait for the authorized index publisher to acknowledge the expected owner
 * and token pairs. SQL reads observe completion without reopening any source. */
async function waitForPublishedNativeGenerations(generations) {
  const reader = new Database(path.join(cabinet, '.mutable', 'mutable.db'), { readonly: true });
  try {
    const head = reader.prepare('SELECT generation FROM NativeStandoffSource WHERE document = ?');
    const coverage = reader.prepare('SELECT established FROM NativeCorpusCoverage WHERE singleton = 1');
    const expires = performance.now() + 12000;
    while (performance.now() < expires) {
      if (coverage.get()?.established && generations.every(({ owner, sha256 }) =>
        head.get(owner)?.generation === sha256)) return;
      await pause(25);
    }
    assert.fail('Native Cabinet fixture publication did not settle');
  } finally { reader.close(); }
}

try {
  await fs.mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  for (const [key, fixture] of [['Small.ink', 'landucci-expanded'], ['Large.ink', 'landucci-primary']]) {
    const bytes = await fs.readFile(new URL(fixture + '/native.ink', specimens));
    await fs.writeFile(path.join(cabinet, key), bytes);
    const file = JSON.parse(bytes);
    report.fixtures[key] = { bytes: bytes.length, blocks: file.blocks.length, owner: file.owner, root: file.root, sha256: digest(bytes) };
  }
  const native = await readNativeFile('Small.ink');
  const graph = openCabinetKnowledge(cabinet, { managed: true });
  const entity = randomUUID();
  try {
    graph.write({ id: entity, operationId: randomUUID(), expected: null, fields: { name: 'Independent actor evidence' } });
  } finally { graph.close(); }
  const broken = native.bytes.toString().replace(/"rev"\s*:\s*0/, '"rev":-0');
  assert.ok(broken.includes('"rev":-0'));
  browser = await chromium.launch({ channel: 'chrome' });
  report.chrome = browser.version();
  await visit(async session => {
    const { page, responses } = session;
    await button(page, 'Cardex').click();
    await waitForPublishedNativeGenerations(Object.values(report.fixtures));
    await button(page, 'Close Cardex').click();
    const small = await openExplorer(session, 'Small.ink');
    checkCold(small, 5, 3, 2, 2);
    const resident = await openExplorer(session, 'Small.ink');
    assert.equal(resident.requests.filter(row => row.sourceBytes).length, baseline ? 1 : 0);
    assert.equal(resident.host.filter(row => row.kind === 'read').length, baseline ? 1 : 0);
    assert.equal(resident.host.filter(row => row.kind === 'handle').length, 1);
    assert.equal(resident.counts.parses, baseline ? 3 : 0);
    assert.equal(resident.counts.reconstructions, baseline ? 1 : 0);
    report.cases.explorer = { small, resident };
    await button(page, 'Close tab').click();
    const large = await openExplorer(session, 'Large.ink');
    checkCold(large, 5, 3, 2, 2);
    report.cases.explorer.large = large;
    await fs.writeFile(path.join(cabinet, 'Protected.ink'), broken);
    await fs.copyFile(new URL('landucci-expanded/source.ink', specimens), path.join(cabinet, 'Portable.ink'));
    await button(page, '↻').click();
    const protectedStart = responses.length;
    await selection(page, 'Protected.ink').click();
    const protectedDialog = page.locator('dialog[open]').filter({ hasText: 'Signed zero' });
    await protectedDialog.waitFor();
    await protectedDialog.getByRole('button', { name: 'Close', exact: true }).click();
    report.cases.protected = await documentResponses(responses.slice(protectedStart), 'Protected.ink');
    assert.equal(await tabs(page).count(), 2);
    const portableOpen = await openExplorer(session, 'Portable.ink');
    report.cases.portable = portableOpen;
    assert.equal(portableOpen.requests.filter(row => row.sourceBytes).length, 1);
    await button(page, 'Close tab').click();
    await fs.unlink(path.join(cabinet, 'Protected.ink'));
    await fs.unlink(path.join(cabinet, 'Portable.ink'));
    await button(page, 'Save Workspace').click();
    await notice(page).filter({ hasText: 'Workspace saved' }).waitFor();
  });
  let edited;
  await visit(async session => {
    const { page, responses, openedAt, readHostTrace } = session;
    await page.waitForFunction(() => document.querySelectorAll('.tabbar button').length === 2);
    await flow(page).waitFor();
    const workspaceVisibleMs = performance.now() - openedAt;
    const counts = await page.evaluate(() => window.loadingWitness);
    const restored = Object.fromEntries(await Promise.all(['Small.ink', 'Large.ink'].map(async key =>
      [key, await documentResponses(responses, key)])));
    const host = await readHostTrace();
    for (const [key, requests] of Object.entries(restored)) {
      assert.equal(requests.filter(row => row.sourceBytes).length, 1);
      assert.equal(requests.find(row => row.sourceBytes).token, report.fixtures[key].sha256);
      assert.equal(host.filter(row => row.kind === 'read' && row.key === key &&
        row.caller !== 'index-publication').length, 1, JSON.stringify(host));
    }
    assert.deepEqual([counts.parses, counts.admissions, counts.reconstructions], [baseline ? 4 : 2, 2, 2]);
    report.cases.restored = { counts, requests: restored, workspaceVisibleMs, host };
    await flow(page).press('End');
    await page.keyboard.insertText(' Loading qualification');
    const saveStart = responses.length;
    const saveHostStart = (await readHostTrace()).length;
    await button(page, 'Save').click();
    await notice(page).filter({ hasText: 'Saved Large.ink' }).waitFor();
    const stored = await readNativeFile('Large.ink');
    const original = JSON.parse(await fs.readFile(new URL('landucci-primary/native.ink', specimens)));
    assert.equal(stored.file.owner, original.owner);
    assert.equal(stored.file.root, original.root);
    assert.ok(stored.file.blocks.some(block => block.data.text?.includes(' Loading qualification')));
    assert.deepEqual(stored.file.standoff.map(({ id, type, value, meta }) => ({ id, type, value, meta })),
      original.standoff.map(({ id, type, value, meta }) => ({ id, type, value, meta })));
    const request = responses.slice(saveStart).find(response => response.op === 'replace');
    assert.equal(JSON.parse(await request.body).token, stored.token);
    const operations = responses.slice(saveStart).map(({ op }) => op);
    await waitForPublishedNativeGenerations([{ owner: stored.file.owner, sha256: stored.token }]);
    const reads = (await readHostTrace()).slice(saveHostStart).filter(row => row.kind === 'read' && row.key === 'Large.ink');
    assert.equal(reads.length, 1, JSON.stringify(reads));
    assert.equal(reads[0].bytes, report.fixtures['Large.ink'].bytes);
    assert.equal(reads[0].caller, 'bound-file');
    edited = stored;
    report.cases.save = { bytes: stored.bytes.length, token: stored.token, operations, predecessorRead: reads[0], publishedExactToken: true };
    await flow(page).press('End');
    await page.keyboard.insertText(' Discarded after captured Save');
    await button(page, 'Close tab').click();
    await button(page, 'Discard').click();
    assert.equal((await readNativeFile('Large.ink')).token, stored.token);
    report.cases.save.discardPreservedToken = true;
  });
  await visit(async ({ page, responses, readHostTrace }) => {
    await flow(page).waitFor();
    assert.equal((await readNativeFile('Large.ink')).token, edited.token);
    assert.equal((await documentResponses(responses, 'Large.ink')).find(row => row.sourceBytes)?.token, edited.token);
    if (baseline) return;
    const small = await openExplorer({ page, responses, readHostTrace }, 'Small.ink');
    assert.equal(small.requests.filter(row => row.sourceBytes).length, 0);
    // Same exact file, new change time. The first offer must read the image,
    // and a subsequent offer can reuse the renewed slot observation.
    await fs.utimes(path.join(cabinet, 'Small.ink'), new Date(1560000000000), new Date(1560000000000));
    const exact = await openExplorer({ page, responses, readHostTrace }, 'Small.ink');
    assert.equal(exact.requests.filter(row => row.sourceBytes).length, 1);
    assert.equal(exact.counts.parses, 0);
    const renewed = await openExplorer({ page, responses, readHostTrace }, 'Small.ink');
    assert.equal(renewed.requests.filter(row => row.sourceBytes).length, 0);
    await flow(page).press('End');
    await page.keyboard.insertText(' Unpublished resident edit');
    const expectedTabs = await tabs(page).count();
    await fs.writeFile(path.join(cabinet, 'Small.ink'), native.bytes.toString() + '\n');
    const generationStart = responses.length;
    await selection(page, 'Small.ink').click();
    await notice(page).filter({ hasText: 'different saved generation' }).waitFor();
    assert.equal(await tabs(page).count(), expectedTabs);
    const changedGeneration = await documentResponses(responses.slice(generationStart), 'Small.ink');
    const replacement = JSON.parse(native.bytes);
    replacement.owner = randomUUID();
    for (const relation of replacement.relations) {
      if (relation.object.owner === native.file.owner) relation.object.owner = replacement.owner;
    }
    await fs.writeFile(path.join(cabinet, 'Small.ink'), JSON.stringify(replacement));
    const before = responses.length;
    await selection(page, 'Small.ink').click();
    await notice(page).filter({ hasText: 'different Document' }).waitFor();
    assert.equal(await tabs(page).count(), expectedTabs);
    assert.match(await flow(page).textContent(), /Unpublished resident edit/);
    report.cases.fallback = { exact, renewed, changedGeneration, conflict: await documentResponses(responses.slice(before), 'Small.ink') };
  });
  const reopened = openCabinetKnowledge(cabinet, { managed: true });
  try { assert.equal(reopened.inspect('entities', entity).record.name, 'Independent actor evidence'); }
  finally { reopened.close(); }
  report.independentGraphPreserved = true;
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser?.close();
  await fs.rm(root, { recursive: true, force: true });
}
