/** Observe the real opt-in laboratory, real edition and Cabinet providers.
 * The screenshot and counters describe this exact disposable Cabinet.
 *
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) — an
 * independently mounted view. [Cabinet](../../../ontology/glossary.md#concept-cabinet)
 * defines durable semantic identity for Knowledge returned to that view.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { openFoundation } from '../../../../src/knowledge-sqlite/foundation.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';

const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(path.join(pkg, '../../atlas-viewer/package.json'))('playwright-core');
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'mutable-semantex-browser-'));
const output = path.resolve(process.argv[2] ?? root);
await fs.mkdir(output, { recursive: true });
const cabinet = path.join(root, 'cabinet');
const alternateCabinet = path.join(root, 'alternate');
const reactivation = process.env.SEMANTEX_CABINET_REACTIVATION === '1';
const filename = 'Michelangelo.ink';
const source = path.join(cabinet, filename);
const iiC = process.env.SEMANTEX_IIC === '1';
const iiB = iiC || process.env.SEMANTEX_IIB === '1';
const title = iiC ? 'LER · Semantex II-C' : iiB ? 'LER · Semantex II-B' : 'LER · Semantex';
const absentGraph = process.env.SEMANTEX_ABSENT_GRAPH === '1';
const constructive = process.env.SEMANTEX_PRIMITIVES === '1';
const qualifyRekey = process.env.SEMANTEX_CABINET_REKEY === '1';
const florence = '671ee7e7-ae1b-4a5a-9591-b40203d5108f';
let server;
let browser;

function panel(page, title) {
  return page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: new RegExp('^' + title + '$') }) });
}
function launch(page, title) {
  return page.locator('#launcher').getByRole('button', { name: title, exact: true }).click();
}
function measureOpen(page, title, ready) {
  const began = performance.now();
  return launch(page, title).then(() => ready.waitFor()).then(() => Math.round(performance.now() - began));
}
const errors = [];
const requests = [];
let holdReferences;
let holdReaderAdmission;
let holdInspection;
let holdDirectory;
let addOfflineFailure = false;

try {
  await fs.mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  await fs.mkdir(path.join(cabinet, 'first', 'stale-child'), { recursive: true });
  await fs.mkdir(path.join(cabinet, 'second', 'current-child'), { recursive: true });
  const store = openCabinetKnowledge(cabinet);
  const record = store.write({ id: florence, operationId: randomUUID(), expected: null, fields: { name: 'Florence', description: 'City in Tuscany' } }).record;
  const siena = store.write({ id: randomUUID(), operationId: randomUUID(), expected: null,
    fields: { name: 'Siena' } }).record;
  const retired = store.write({
    id: randomUUID(), operationId: randomUUID(), expected: null, fields: { name: 'Retired witness' },
  }).record;
  store.deliverAudit();
  store.close();
  const maintenance = openFoundation({ vault: cabinet });
  try {
    maintenance.cardex({ op: 'delete', id: retired.id, confirmation: retired.id,
      expected: retired.revision, operationId: randomUUID() });
    maintenance.deliverAudit();
  } finally { maintenance.close(); }
  const specimen = await fs.readFile(new URL('../../../verification/emergence-ib/specimens/michelangelo-primary/native.ink', import.meta.url));
  const image = JSON.parse(specimen);
  const example = image.standoff.find(property => property.value === florence);
  assert.ok(example);
  const foreign = { ...record.target, cabinet: randomUUID() };
  const oldSource = randomUUID();
  const otherProperties = [foreign, oldSource, retired.target].map(value => ({
    ...example, id: randomUUID(), value,
    segments: example.segments.map(segment => ({ ...segment, id: randomUUID() })),
  }));
  image.standoff.push(...otherProperties);
  const bytes = JSON.stringify(image);
  await fs.writeFile(source, bytes);

  if (reactivation) {
    await fs.mkdir(path.join(alternateCabinet, '.mutable'), { recursive: true });
    await fs.mkdir(path.join(alternateCabinet, 'alternate-only'));
    const alternate = openCabinetKnowledge(alternateCabinet);
    alternate.write({ id: florence, operationId: randomUUID(), expected: null, fields: { name: 'Florence elsewhere' } });
    alternate.deliverAudit();
    alternate.close();
  }
  const command = ['--experimental-strip-types', path.join(pkg, 'mutable/server.mjs'), '--cabinet', cabinet];
  if (reactivation) command.push('--cabinet', alternateCabinet);
  server = spawn(process.execPath, command, {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(root, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: server.stdout });
  const [line] = await once(lines, 'line');
  lines.close();
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1550, height: 930 } });
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/file', async route => {
    const request = route.request().postDataJSON();
    requests.push(request);
    if (holdReaderAdmission && request.op === 'knowledge-acquire') {
      const gate = holdReaderAdmission;
      gate.arrived.resolve();
      await gate.deliver.promise;
      return route.continue();
    }
    if (addOfflineFailure && ['knowledge-acquire', 'knowledge-status'].includes(request.op))
      return route.fulfill({ status: 400, json: { error: 'Knowledge unavailable in the witness' } });
    if (holdInspection && request.op === 'knowledge-inspect' && request.recordId === holdInspection.id) {
      const gate = holdInspection;
      holdInspection = undefined;
      const response = await route.fetch();
      gate.arrived.resolve();
      await gate.deliver.promise;
      await route.fulfill({ response }).catch(() => {});
      gate.released.resolve();
      return;
    }
    if (holdDirectory && request.op === 'list' && request.key === 'first') {
      const gate = holdDirectory;
      holdDirectory = undefined;
      const response = await route.fetch();
      gate.arrived.resolve();
      await gate.deliver.promise;
      await route.fulfill({ response }).catch(() => {});
      gate.released.resolve();
      return;
    }
    if (holdReferences && request.op === 'knowledge-references') {
      const gate = holdReferences;
      holdReferences = undefined;
      const response = await route.fetch();
      gate.arrived.resolve();
      await gate.deliver.promise;
      await route.fulfill({ response }).catch(() => {});
      return;
    }
    await route.continue();
  });
  // The production host serves the HTML asset at exactly "/". Attach the
  // laboratory layout after document creation, before its entry module runs.
  await page.addInitScript(({ absentGraph, readerRetirement, reactivation }) => {
    const search = absentGraph ? '/?compare=1&measure=1&without-graph=1' : '/?compare=1&measure=1';
    const retire = readerRetirement ? '&reader-retirement-witness=1' : '';
    const switchCabinet = reactivation ? '&cabinet-reactivation-witness=1' : '';
    history.replaceState(null, '', search + retire + switchCabinet + location.hash);
  }, { absentGraph, readerRetirement: process.env.SEMANTEX_READER_RETIREMENT === '1', reactivation });
  await page.goto(line.match(/http:\/\/\S+/)[0]);
  const flint = panel(page, 'Flint');
  await flint.locator('.tree button').filter({ hasText: filename }).click();
  const flow = flint.locator('.folio:visible .flow[contenteditable]').filter({ hasText: 'You ask me in your letter' }).first();
  await flow.waitFor();
  if (qualifyRekey) {
    await qualifyCabinetRekey(page, flint, record.target, bytes);
  } else if (reactivation) {
    await qualifyCabinetReactivation(page, siena.id, bytes);
  } else if (constructive) {
    await qualifyConstructiveReads(page, flint, siena.id, bytes);
  } else if (absentGraph) {
    await qualifyAbsentGraph(page, flint, requests);
    if (iiB) await qualifyDirectory(page);
  } else {
    await qualifyOnline(page, flint, { example, image, bytes });
    if (iiB) await qualifyDirectory(page);
  }
  await page.close();
} finally {
  await browser?.close();
  if (server?.exitCode === null && server.signalCode === null) {
    const exited = once(server, 'exit');
    server.kill();
    await exited;
  }
  await fs.rm(root, { recursive: true, force: true });
}

/** Admit the real Graph reader after an unresolved local row has already opened.
 * The native edition assigns the qualified identity; the view preserves the
 * open intent and current excerpts on the exact replacement row.
 */
async function qualifyCabinetRekey(page, flint, target, bytes) {
  const ler = panel(page, title);
  const beforeKey = entityReferenceKey(florence);
  const afterKey = entityReferenceKey(target);
  const old = ler.locator('[data-reference=' + JSON.stringify(beforeKey) + ']');
  const successor = ler.locator('.mention-group').filter({
    has: page.locator('button.group-title').filter({ hasText: /^Florence · [0-9]+$/ }),
  });
  const gate = { arrived: Promise.withResolvers(), deliver: Promise.withResolvers() };
  holdReaderAdmission = gate;
  await launch(page, title);
  try {
    await Promise.race([gate.arrived.promise, page.waitForTimeout(5000).then(() => {
      throw Error('The Cabinet reader did not reach native acquisition');
    })]);
    await old.locator('.group-title').press('Enter');
    await old.locator('.mention').first().waitFor();
    assert.equal(await old.getAttribute('data-expanded'), 'true');
    await old.evaluate(node => { window.rowBeforeQualification = node; });
  } finally {
    holdReaderAdmission = undefined;
    gate.deliver.resolve();
  }
  await old.waitFor({ state: 'detached' });
  await successor.getByRole('button', { name: /^Florence · [0-9]+$/ }).waitFor();
  await successor.locator('.mention').first().waitFor();
  // A qualified key starts with a NUL separator. Inspect it from the live
  // element because CSS attribute selectors cannot address that character.
  assert.equal(await successor.getAttribute('data-reference'), afterKey);
  assert.equal(await successor.getAttribute('data-expanded'), 'true');
  assert.ok(await successor.evaluate(node => node !== window.rowBeforeQualification && !window.rowBeforeQualification.isConnected));
  assert.equal(await flint.locator('.tabbar .current').filter({ hasText: '•' }).count(), 0);
  assert.equal(await fs.readFile(source, 'utf8'), bytes);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ nativeReaderAdmission: true, beforeKey, afterKey,
    expandedAndExcerptsSurvived: true, freshRootForQualifiedIdentity: true, authoredBytesPreserved: true }));
}

/** Exercise the same source with no Graph resident registered at all. */
async function qualifyAbsentGraph(page, flint, requests) {
  const ler = panel(page, title);
  for (let run = 0; run < 2; run++) {
    await launch(page, title);
    await ler.getByText('Graph Gateway unavailable', { exact: true }).waitFor();
    assert.ok(await ler.locator('.mention-group').count() > 0);
    await ler.locator('.group-title').first().press('Enter');
    await ler.locator('.mention').first().press('Enter');
    const active = await page.evaluate(() => window.semantexQualification);
    assert.equal(active.membership, 1);
    assert.ok(active.excerpts > 0);
    assert.equal(active.knowledge, 0);
    assert.equal(await page.evaluate(() => document.activeElement.closest('.pane').querySelector('.titlebar strong').textContent), 'Flint');
    assert.equal(await flint.locator('.tabbar .current').filter({ hasText: '•' }).count(), 0);
    await ler.getByRole('button', { name: 'Close ' + title }).press('Enter');
    await page.waitForFunction(() => window.semantexQualification.membership === 0 && window.semantexQualification.excerpts === 0);
  }
  assert.equal(requests.filter(request => request.op.startsWith('knowledge-')).length, 0);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ absentGraph: true, localNavigation: true, reopened: true, knowledgeRequests: 0 }));
}

async function qualifyOnline(page, flint, { example, image, bytes }) {
  const legacy = panel(page, 'LER');
  const experimental = panel(page, title);
  const florenceHeading = pane => pane.getByRole('button', { name: /^Florence · [0-9]+$/ });
  const legacyMs = await measureOpen(page, 'LER', florenceHeading(legacy));
  const experimentalMs = await measureOpen(page, title, florenceHeading(experimental));
  await experimental.getByText('Reference belongs to another Cabinet', { exact: true }).waitFor();
  await experimental.getByText('Retired Entity', { exact: true }).waitFor();
  await legacy.getByLabel('Filter entities').fill('Florence');
  await experimental.getByLabel('Filter entities').fill('Florence');
  await florenceHeading(experimental).click();
  await experimental.locator('.mention').first().waitFor();
  assert.ok(await page.evaluate(() => window.semantexQualification.excerpts > 0));
  await experimental.getByLabel('Filter entities').fill('unrelated');
  await page.waitForFunction(() => window.semantexQualification.excerpts === 0);
  await experimental.getByLabel('Filter entities').fill('Florence');
  await experimental.locator('.mention').first().waitFor();
  assert.ok(await page.evaluate(() => window.semantexQualification.excerpts > 0));
  await experimental.getByText(/City in Tuscany/).waitFor();
  await fs.writeFile(path.join(output, 'side-by-side-meta.json'), JSON.stringify({ viewport: [1550, 930], Chrome: browser.version() }) + '\n');
  await page.screenshot({ path: path.join(output, 'side-by-side.png') });
  await experimental.locator('.mention').first().click();
  assert.equal(await page.evaluate(() => document.activeElement.closest('.pane').querySelector('.titlebar strong').textContent), 'Flint');
  await experimental.getByLabel('Filter entities').fill('');
  const byName = experimental.getByLabel('Sort entities');
  await florenceHeading(experimental).focus();
  await byName.evaluate(node => {
    node.value = 'Name';
    node.dispatchEvent(new Event('change', { bubbles: true }));
  });
  assert.equal(await florenceHeading(experimental).evaluate(node => document.activeElement === node), true);

  await launch(page, 'Mention Summary · Semantex');
  const summary = panel(page, 'Mention Summary · Semantex');
  await summary.getByText(/reference groups · .* mentions/).waitFor();
  await summary.getByRole('button', { name: 'Close Mention Summary · Semantex' }).click();

  const barrier = { arrived: Promise.withResolvers(), deliver: Promise.withResolvers() };
  holdReferences = barrier;
  await launch(page, title);
  await barrier.arrived.promise;
  assert.equal(await experimental.count(), 2);
  assert.equal(await page.evaluate(() => window.semantexQualification.membership), 2);
  const first = experimental.first(), second = experimental.last();
  await second.getByLabel('Filter entities').fill('anything absent');
  assert.equal(await second.locator('.mention-group').count(), 0);
  await florenceHeading(first).waitFor();
  await second.getByRole('button', { name: 'Close ' + title }).click();
  barrier.deliver.resolve();
  await second.waitFor({ state: 'visible' }); // the remaining occurrence is now both first and last
  assert.equal(await experimental.count(), 1);
  assert.equal(await page.evaluate(() => window.semantexQualification.membership), 1);
  await florenceHeading(experimental).waitFor();
  assert.equal(await experimental.getByLabel('Filter entities').inputValue(), '');
  await florenceHeading(legacy).waitFor();

  await experimental.getByLabel('Same-entity Resonance').check();
  // The stock checkbox reads the shared edition state at mount. Reopen it
  // to test that boundary and separately test Ink after all LER views retire.
  const closeLegacy = () => legacy.getByRole('button', { name: 'Close LER' }).click();
  await closeLegacy();
  await legacy.waitFor({ state: 'detached' });
  await launch(page, 'LER');
  assert.equal(await legacy.getByLabel('Same-entity Resonance').isChecked(), true);
  await experimental.getByRole('button', { name: 'Close ' + title }).click();
  await closeLegacy();
  const inkPoint = await flint.locator('.folio:not([hidden]) .flow').filter({ hasText: 'From Florence' }).first()
    .evaluate(flow => {
      const text = document.createTreeWalker(flow, NodeFilter.SHOW_TEXT);
      for (let node = text.nextNode(); node; node = text.nextNode()) {
        const start = node.data.indexOf('Florence');
        if (start < 0) continue;
        const range = document.createRange();
        range.setStart(node, start);
        range.setEnd(node, start + 1);
        const box = range.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
      }
    });
  assert.ok(inkPoint);
  await page.mouse.move(inkPoint.x, inkPoint.y);
  await page.waitForFunction(() => document.querySelectorAll(
    '.folio:not([hidden]) g.ink-emphasised[data-renderer="mutable/entity-reference@1"]',
  ).length >= 2);
  await page.waitForFunction(() => {
    const counters = window.semantexQualification;
    return counters.membership === 0 && counters.excerpts === 0 && counters.knowledge === 0;
  });
  const afterClose = await page.evaluate(() => window.semantexQualification);
  addOfflineFailure = true;
  await launch(page, title);
  await experimental.getByText(/Cabinet Knowledge unavailable|Knowledge unavailable in the witness/).first().waitFor();
  const offlineHeading = experimental.getByRole('button', { name: new RegExp('^' + florence + ' ·') });
  assert.equal(await offlineHeading.count(), 2);
  const scalarCount = example.value === florence ? image.standoff.filter(row => row.value === florence)
    .reduce((total, row) => total + row.segments.length, 0) : 0;
  await experimental.getByRole('button', { name: florence + ' · ' + scalarCount, exact: true }).click();
  await experimental.locator('.mention').first().click();
  assert.equal(await experimental.getByText('Unresolved reference', { exact: true }).count(), 0);
  assert.equal(await flint.locator('.tabbar .current').filter({ hasText: '•' }).count(), 0);
  assert.equal(await fs.readFile(source, 'utf8'), bytes);
  assert.deepEqual(errors, []);
  const acquisitions = requests.filter(row => row.op === 'knowledge-acquire').length;
  const releases = requests.filter(row => row.op === 'knowledge-release').length;
  console.log(JSON.stringify({
    chrome: browser.version(), coldMountMilliseconds: { legacy: legacyMs, semantex: experimentalMs },
    mountedAlongsideLegacy: true, independentFilter: true, lateResponseAfterPeerClose: true,
    focusSurvivedReorder: true, offlineNavigation: true, sourceAndDirtyStatePreserved: true,
    foreignIdentityDistinct: true, inkResonanceAfterFinalLER: true, afterClose, retiredDiagnostic: true, summaryUsedRealEdition: true, graphTicketRequests: { acquisitions, releases },
  }, null, 2));
}

/** Switch the actual resource activation while old read windows stay mounted.
 * Retain a late real Graph reply, then select the exact same UUID under B and A2. */
async function qualifyCabinetReactivation(page, pendingId, bytes) {
  const title = 'Exact Entity · Semantex';
  const borrowers = panel(page, title);
  const directoryTitle = 'Cabinet Directory · Semantex';
  const directories = panel(page, directoryTitle);
  const display = (reader, label) => reader.getByText(label, { exact: true }).waitFor();
  const select = (reader, id) => reader.getByLabel('Exact Entity ID').fill(id);
  async function switchTo(name) {
    await page.evaluate(name => window.semantexSelectCabinet(name), name);
  }

  await launch(page, title);
  await select(borrowers.first(), florence);
  await display(borrowers.first(), 'Current Entity · Florence');
  await launch(page, directoryTitle);
  await directories.first().getByText(/Michelangelo\.ink/).waitFor();
  await launch(page, title);
  const late = { id: pendingId, arrived: Promise.withResolvers(), deliver: Promise.withResolvers(), released: Promise.withResolvers() };
  holdInspection = late;
  await select(borrowers.last(), pendingId);
  await late.arrived.promise;
  try {
    await switchTo('alternate');
    await display(borrowers.first(), 'Entity reader retired');
    await display(borrowers.last(), 'Entity reader retired');
    await display(directories.first(), 'Directory reader retired');
  } finally { late.deliver.resolve(); }
  await late.released.promise;
  assert.equal(await borrowers.getByText('Current Entity · Siena', { exact: true }).count(), 0);
  await launch(page, title);
  await select(borrowers.last(), florence);
  await display(borrowers.last(), 'Current Entity · Florence elsewhere');
  await launch(page, directoryTitle);
  await display(directories.last(), 'alternate-only');
  await switchTo('cabinet');
  await display(borrowers.last(), 'Entity reader retired');
  await display(directories.last(), 'Directory reader retired');
  await launch(page, title);
  await select(borrowers.last(), florence);
  await display(borrowers.last(), 'Current Entity · Florence');
  await select(borrowers.last(), '');
  await display(borrowers.last(), 'No exact Entity selected');
  assert.equal(await borrowers.getByText('Entity reader retired', { exact: true }).count(), 3);
  assert.equal(await fs.readFile(source, 'utf8'), bytes);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ realCabinetActivations: ['A1', 'B', 'A2'], heldReplyExcluded: true,
    exactSameGuidDifferentCabinets: true, retiredDirectoryStatus: true, explicitClear: true, sourcePreserved: true }));
}

/** Read two real directories through the Document Gateway. Hold a successful
 * earlier HTTP response until the newer directory becomes current. */
async function qualifyDirectory(page) {
  const directoryTitle = 'Cabinet Directory · Semantex';
  const directory = panel(page, directoryTitle);
  const operations = requests.length;
  await launch(page, directoryTitle);
  const pathField = directory.getByLabel('Cabinet-relative directory');
  await directory.getByText(/Michelangelo\.ink/).waitFor();
  const earlier = { arrived: Promise.withResolvers(), deliver: Promise.withResolvers(), released: Promise.withResolvers() };
  holdDirectory = earlier;
  await pathField.fill('first');
  await earlier.arrived.promise;
  try {
    await pathField.fill('second');
    await directory.getByText('current-child', { exact: true }).waitFor();
  } finally { earlier.deliver.resolve(); }
  await earlier.released.promise;
  assert.equal(await directory.getByText('stale-child', { exact: true }).count(), 0);
  const refusal = page.waitForResponse(response => {
    const operation = response.request().postDataJSON();
    return new URL(response.url()).pathname === '/file' && operation?.op === 'list' && operation.key === '../';
  });
  await pathField.fill('../');
  assert.equal((await refusal).ok(), false, 'The native directory authority refused traversal');
  await directory.getByRole('status').last().filter({ hasText: /path|outside|permission|relative/i }).waitFor();
  assert.equal(await directory.getByText('Directory is empty', { exact: true }).count(), 0);
  await directory.getByRole('button', { name: 'Close ' + directoryTitle }).press('Enter');
  await directory.waitFor({ state: 'detached' });
  await launch(page, directoryTitle);
  assert.equal(await pathField.inputValue(), '');
  await directory.getByText(/Michelangelo\.ink/).waitFor();
  const work = requests.slice(operations);
  assert.equal(work.filter(row => row.op.startsWith('knowledge-')).length, 0);
  assert.ok(work.some(row => row.op === 'list' && row.key === 'second'));
  console.log(JSON.stringify({ actualDocumentGatewayList: true, earlierResponseExcluded: true,
    nativePathRefusal: true, reopenedFresh: true, knowledgeRequests: 0 }));
}

/** Exercise distinct generated owners over the actual Graph transport. Hold
 * a real earlier response after it has been read from SQLite. */
async function qualifyConstructiveReads(page, flint, laterId, bytes) {
  const lerTitle = 'LER · Semantex II-A';
  const exactTitle = 'Exact Entity · Semantex';
  const ler = panel(page, lerTitle);
  const exact = panel(page, exactTitle);
  await launch(page, lerTitle);
  const row = ler.getByRole('button', { name: /^Florence · [0-9]+$/ });
  await row.press('Enter');
  await ler.getByText('Current Entity · Florence', { exact: true }).waitFor();
  await ler.getByLabel('Filter entities').fill('Florence');
  assert.equal(await ler.getByLabel('Filter entities').inputValue(), 'Florence');
  await launch(page, exactTitle);
  const recordId = exact.getByLabel('Exact Entity ID');
  const createBarrier = id => ({
    id, arrived: Promise.withResolvers(), deliver: Promise.withResolvers(), released: Promise.withResolvers(),
  });
  const stale = createBarrier(florence);
  holdInspection = stale;
  await recordId.fill(florence);
  await stale.arrived.promise;
  try {
    await recordId.fill(laterId);
    await exact.getByText('Current Entity · Siena', { exact: true }).waitFor();
  } finally { stale.deliver.resolve(); }
  await stale.released.promise;
  assert.equal(await exact.getByText('Current Entity · Florence', { exact: true }).count(), 0);
  await ler.getByText('Current Entity · Florence', { exact: true }).waitFor();

  const closing = createBarrier(florence);
  holdInspection = closing;
  await recordId.fill(florence);
  await closing.arrived.promise;
  try {
    await exact.getByRole('button', { name: 'Close ' + exactTitle }).press('Enter');
    await exact.waitFor({ state: 'detached' });
  } finally { closing.deliver.resolve(); }
  await closing.released.promise;
  await launch(page, exactTitle);
  assert.equal(await recordId.inputValue(), '');
  await exact.getByText('No exact Entity selected', { exact: true }).waitFor();
  await ler.getByText('Current Entity · Florence', { exact: true }).waitFor();
  assert.equal(await ler.getByLabel('Filter entities').inputValue(), 'Florence');
  if (process.env.SEMANTEX_READER_RETIREMENT === '1') {
    await recordId.fill(laterId);
    await exact.getByText('Current Entity · Siena', { exact: true }).waitFor();
    const state = await page.evaluate(() => {
      window.semantexWithdrawExactReader();
      return [...document.querySelectorAll('[role="status"]')].map(node => node.textContent);
    });
    console.log(JSON.stringify({ readerWithdrawn: true, statusesAtWithdrawal: state }));
    assert.equal(state.includes('Current Entity · Siena'), false, 'retired Graph result remains current');
    await ler.getByText('Current Entity · Florence', { exact: true }).waitFor();
    assert.equal(await exact.isVisible(), true);
    await recordId.fill(florence);
    await exact.getByText('Entity reader retired', { exact: true }).waitFor();
    await exact.getByRole('button', { name: 'Close ' + exactTitle }).press('Enter');
    await exact.waitFor({ state: 'detached' });
    await launch(page, exactTitle);
    await recordId.fill(laterId);
    await exact.getByText('Current Entity · Siena', { exact: true }).waitFor();
    const pending = createBarrier(florence);
    holdInspection = pending;
    await recordId.fill(florence);
    await pending.arrived.promise;
    try {
      await page.evaluate(() => window.semantexWithdrawExactReader());
      await exact.getByText('Entity reader retired', { exact: true }).waitFor();
    } finally { pending.deliver.resolve(); }
    await pending.released.promise;
    assert.equal(await exact.getByText('Current Entity · Florence', { exact: true }).count(), 0);
    await ler.getByText('Current Entity · Florence', { exact: true }).waitFor();
  }
  assert.equal(await flint.locator('.tabbar .current').filter({ hasText: '•' }).count(), 0);
  assert.equal(await fs.readFile(source, 'utf8'), bytes);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ chrome: browser.version(), twoRealConsumers: true, explicitLocalState: true,
    supersededReadExcluded: true, closedReadExcluded: true, reopenedFresh: true, sourcePreserved: true,
    exactRequests: requests.filter(item => item.op === 'knowledge-inspect' && item.kind === 'entities').length }, null, 2));
}
