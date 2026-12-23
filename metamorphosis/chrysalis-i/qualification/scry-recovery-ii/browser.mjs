/** Exercise the two approved stock Scry journeys through the disposable Cabinet
 * and HTTP/CDP observation seams used by Scry I and the residency qualification.
 * Glossary. [Text gap](../../../ontology/glossary.md#term-text-gap) is a scalar
 * boundary in the native Block. Fixture selection through the DOM uses UTF-16.
 * [Publication](../../../ontology/glossary.md#term-publication) is observed after
 * the actual native commit and separately from the file Save. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as pause } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { createResolver } from '../../application/index.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { localFolder } from '../../host/folder.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import { editionProperties } from '../../media/vocabulary.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const scratch = await mkdtemp(join(tmpdir(), 'scry-workstation-'));
const cabinet = join(scratch, 'Cabinet');
const entry = fileURLToPath(new URL('../../mutable/server.mjs', import.meta.url));
const bundle = fileURLToPath(new URL('../../dist/mutable/app.js', import.meta.url));
const filename = 'Correspondence.ink';
const file = join(cabinet, filename);
const artifacts = process.env.SCRY_ARTIFACTS;
const run = process.argv[2] ?? 'both';
const prose = 'Correspondence\nA note for the Cabinet\n\nThe archivist writes that he waited through the storm.\n' +
  'A later letter mentions the painter. Cafe\u0301 noir is offered.\nThe third letter identifies the collector.\n' +
  'A fresh note credits the donor and the recipient together across a long sentence that wraps in this edition.\n' +
  'The final leaf describes the reader. The index names the witness.';
const peerText = 'A separate edition reports an unrelated passage for input focus.';
let server, browser, page, releaseHeld;

function scalarGap(text, unit) { return [...text.slice(0, unit)].length; }

/** Construct the same native and canonical fixture forms as Phase I. The
 * imported alias is seeded directly in this disposable database before open. */
async function seed() {
  await mkdir(join(cabinet, '.mutable'), { recursive: true });
  const graph = openCabinetKnowledge(cabinet);
  const actor = { id: crypto.randomUUID(), name: 'Fixture author', createdUtc: new Date().toISOString() };
  const grant = { actor, check() {}, checkOrigin() {} };
  const make = (name, type, description) => graph.write({
    id: crypto.randomUUID(), operationId: crypto.randomUUID(), expected: null,
    fields: { name, type, description },
  }, () => {}, grant).record;
  let painter, archivist, botanist;
  const cabinetId = graph.cabinet;
  const largeTargets = [];
  try {
    painter = make('Leonardo', 'Person', 'Florentine painter and inventor');
    archivist = make('Leonardo', 'Person', 'Milanese archivist and witness');
    botanist = make('Botanist', 'Person', 'One Entity already referenced in the saved passage.');
    if (run !== '2') {
      for (let index = 1; index <= 20; index++)
        make('Leonardo folio ' + String(index).padStart(2, '0'), 'Manuscript', 'Cabinet paging fixture');
    }
    graph.deliverAudit();
  } finally { graph.close(); }
  const db = new Database(join(cabinet, '.mutable', 'mutable.db'));
  try {
    db.prepare('INSERT INTO EntityAlias(guid,entityGuid,alias,aliasKey,origin) VALUES (?,?,?,?,?)')
      .run(crypto.randomUUID(), painter.id, 'Léonard', 'léonard', 'imported');
    if (run === 'large') {
      // Disposable qualification fixture only: create distinct canonical
      // records in one transaction before opening the actual host.
      const insert = db.prepare('INSERT INTO Entity(guid,name,nameKey,typename) VALUES(?,?,?,?)');
      db.transaction(() => {
        for (let index = 1; index <= 2101; index++) {
          const id = crypto.randomUUID();
          const name = 'Bulk entity ' + String(index).padStart(4, '0');
          insert.run(id, name, name.toLowerCase(), 'Person');
          largeTargets.push({ cabinet: cabinetId, namespace: 'mutable/cabinet-knowledge@1', family: 'entities', id });
        }
      })();
    }
  } finally { db.close(); }

  const repository = createResolver({ ...mediaServices(), storage: await localFolder(cabinet) });
  const edition = await repository.create(filename, { text: prose });
  const peer = await repository.create('Peer.ink', { text: peerText });
  const block = edition.first.id, peerBlock = peer.first.id;
  for (const value of largeTargets) edition.semantics.dispatch({
    kind: 'createProperty', owner: { kind: 'document' }, type: editionProperties.entityReference, value,
    segments: [{ block, anchor: { kind: 'range', start: 0, end: 'Correspondence'.length } }],
  }, edition.revision);
  await edition.save();
  await peer.save();
  edition.close();
  peer.close();
  return { block, peerBlock, painter, archivist, botanist, actor };
}

/** Select one source extent by reconstructing actual browser direction on its
 * flow. The DOM walker counts UTF-16 units and preserves a backwards selection. */
async function select(flow, label) {
  await flow.focus();
  return flow.evaluate((element, label) => {
    const start = element.textContent.indexOf(label);
    if (start < 0) throw Error('Fixture source absent: ' + label);
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const endpoint = at => {
      walker.currentNode = element;
      for (let node; (node = walker.nextNode()); ) {
        if (at <= node.length) return [node, at];
        at -= node.length;
      }
      throw Error('Fixture extent exceeds the flow');
    };
    getSelection().setBaseAndExtent(...endpoint(start + label.length), ...endpoint(start));
    const selection = getSelection();
    const range = selection.getRangeAt(0);
    return {
      reversed: selection.anchorNode === range.endContainer && selection.anchorOffset === range.endOffset,
      lines: new Set([...range.getClientRects()].filter(box => box.width > 0).map(box => box.top)).size,
    };
  }, label);
}

const fixture = await seed();
const results = { executable: process.env.SCRY_EXECUTABLE ?? null };
try {
  if (artifacts) await mkdir(artifacts, { recursive: true });
  server = spawn(process.execPath, ['--experimental-strip-types', entry, '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: join(scratch, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const output = createInterface({ input: server.stdout });
  const [line] = await once(output, 'line');
  output.close();
  const url = line.match(/http:\/\/\S+/)[0];
  browser = await chromium.launch({ channel: 'chrome', headless: true,
    args: ['--disk-cache-size=1048576', '--media-cache-size=1048576', '--disable-component-update'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  page = await context.newPage();
  page.setDefaultTimeout(7000);
  results.browser = await browser.version();
  const errors = [], requests = [];
  const memberReads = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/file') {
      const body = request.postDataJSON();
      requests.push(body.op);
      if (body.op === 'knowledge-search' && body.query?.canonical?.members)
        memberReads.push({ keys: body.query.canonical.members.length, bytes: Buffer.byteLength(request.postData() ?? ''), rankOnly: Boolean(body.query.canonical.rankOnly) });
    }
  });
  let creation;
  await page.route('**/file', async route => {
    const request = route.request();
    if (request.method() !== 'POST') return route.continue();
    const body = request.postDataJSON();
    if (body.op === 'knowledge-write' && creation) {
      const response = await route.fetch();
      creation(await response.json());
      creation = undefined;
      await new Promise(resolve => { releaseHeld = resolve; });
      return route.fulfill({ response });
    }
    return route.continue();
  });
  const bundleLines = (await readFile(bundle, 'utf8')).split('\n');
  const headerLine = bundleLines.findIndex(line => line.includes('const traversal = lease.semantics.openHeaderTraversal(type, revision)'));
  assert.ok(headerLine > 0);
  await page.addInitScript(() => { window.scryHeaderPasses = 0; });
  const debuggerSession = await context.newCDPSession(page);
  await debuggerSession.send('Debugger.enable');
  // Same non-pausing conditional breakpoint seam as the residency witness.
  const membershipLine = bundleLines.findIndex(line => line.includes('async function acquireMembership('));
  assert.ok(membershipLine > 0);
  await debuggerSession.send('Debugger.setBreakpointByUrl', {
    lineNumber: membershipLine + 1, url: new URL('/app.js', url).href,
    condition: '(globalThis.scryHeaderPasses++, false)',
  });

  await page.goto(url);
  const flint = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Flint$/ }) });
  const tree = name => flint.locator('.tree button').filter({ hasText: name });
  const flow = block => flint.locator('.folio:visible [data-block="' + block + '"] .flow').first();
  const source = flow(fixture.block);
  const scry = page.getByRole('dialog', { name: 'Entity Linking Window', exact: true });
  const menu = page.getByRole('menu', { name: 'Context menu', exact: true });
  const notice = page.locator('#notice');
  await notice.evaluate(node => {
    window.scrySaveReceipts = 0;
    new MutationObserver(() => {
      if (node.textContent === 'Saved Correspondence.ink') window.scrySaveReceipts++;
    }).observe(node, { childList: true });
  });
  const query = scry.getByRole('searchbox', { name: 'Find Entity' });
  const button = (label, scope = scry) => scope.getByRole('button', { name: label, exact: true });
  const candidate = label => scry.getByRole('button').filter({ hasText: label }).first();
  await tree(filename).click();
  await source.waitFor();

  async function open(label, editor = source) {
    const selected = await select(editor, label);
    await page.keyboard.press('Shift+F10');
    await menu.getByRole('menuitem', { name: 'Link to Entity…', exact: true }).click();
    await scry.waitFor();
    assert.equal(await scry.locator('.scry-source').textContent(), label);
    await query.evaluate(node => node.focus());
    return selected;
  }
  async function cancel() {
    await button('Cancel').click();
    await scry.waitFor({ state: 'hidden' });
  }
  async function save() {
    const before = await page.evaluate(() => window.scrySaveReceipts);
    const response = page.waitForResponse(value => new URL(value.url()).pathname === '/file' &&
      value.request().method() === 'POST' && value.request().postDataJSON().op === 'replace' &&
      value.request().postDataJSON().key === filename);
    await button('Save', flint).click();
    assert.ok((await response).ok());
    await page.waitForFunction(count => window.scrySaveReceipts > count, before);
    return JSON.parse(await readFile(file, 'utf8'));
  }
  async function screenshot(name) {
    if (artifacts) await page.screenshot({ path: join(artifacts, name) });
  }
  function references(image) {
    return image.standoff?.filter(mark => mark.type === editionProperties.entityReference) ?? [];
  }
  /** Read the pinned derived observation through the existing SQLite witness
   * seam. Wait only for the exact native bytes acknowledged by the prior Save. */
  async function indexedMembers(owner, token) {
    const database = new Database(join(cabinet, '.mutable', 'mutable.db'), { readonly: true });
    try {
      const deadline = Date.now() + 12000;
      do {
        const current = database.prepare('SELECT generation FROM NativeStandoffSource WHERE document=?').get(owner);
        if (current?.generation === token) {
          const rows = database.prepare(`SELECT original -> '$.value' AS value FROM NativeStandoffProperty
            WHERE document=? AND isEntityReference=1 ORDER BY property`).all(owner);
          return [...new Set(rows.map(row => JSON.parse(row.value).id))].sort();
        }
        await pause(25);
      } while (Date.now() < deadline);
      assert.fail('Exact saved membership generation did not publish.');
    } finally { database.close(); }
  }

  if (run === 'toolbar') {
    const link = button('Link to Entity…', flint);
    const beforeRefusal = requests.length;
    await link.click();
    await notice.getByText('Select text in this Flint document first.', { exact: true }).waitFor();
    assert.equal(await scry.count(), 0);
    assert.equal(requests.length, beforeRefusal);
    await select(source, 'he waited');
    await link.click();
    await scry.waitFor();
    assert.equal(await scry.locator('.scry-source').textContent(), 'he waited');
    await query.fill('Leonardo');
    await candidate('Florentine painter and inventor').click();
    await screenshot('toolbar-entity-link.png');
    await button('Link').click();
    await notice.getByText('Passage linked to Leonardo', { exact: true }).waitFor();
    await scry.waitFor({ state: 'hidden' });
    await button('Undo', flint).click();
    assert.ok(!references(await save()).some(mark => mark.value.id === fixture.painter.id));
    await button('Redo', flint).click();
    await select(source, 'the painter');
    await link.focus();
    await page.keyboard.press('Enter');
    await scry.waitFor();
    assert.equal(await scry.locator('.scry-source').textContent(), 'the painter');
    await cancel();
    await flint.locator('summary').filter({ hasText: /^Split view$/ }).click();
    await button('Split side by side', flint).click();
    const secondPane = flint.locator('.folio:visible').nth(1);
    await select(secondPane.locator('[data-block="' + fixture.block + '"] .flow'), 'the collector');
    await link.click();
    await scry.waitFor();
    assert.equal(await scry.locator('.scry-source').textContent(), 'the collector');
    await cancel();
    const saved = await save();
    assert.ok(references(saved).some(mark => mark.value.id === fixture.painter.id));
    results.toolbar = { refusesEmptySelection: true, pointer: true, keyboard: true,
      directWindow: true, activeSplitPane: true, undoRedo: true, savedMention: true, emptySelectionRequests: 0 };
  }
  if (run === 'large') {
    await open('the painter');
    const started = performance.now();
    await scry.getByLabel('Scope').selectOption('live');
    await query.fill('');
    await scry.getByText('2101 Opened Document Entities', { exact: false }).waitFor();
    await candidate('Bulk entity 0001').waitFor();
    await button('Next page').click();
    await candidate('Bulk entity 0021').waitFor();
    await button('Previous page').click();
    await candidate('Bulk entity 0001').waitFor();
    const blankMs = performance.now() - started;
    await scry.getByLabel('Field', { exact: true }).selectOption('linked-text');
    await scry.getByLabel('Match', { exact: true }).selectOption('exact');
    await query.fill('Correspondence');
    await scry.getByText('2101 Opened Document matches', { exact: false }).waitFor();
    assert.ok(memberReads.every(read => read.keys <= 100));
    assert.equal(await page.evaluate(() => window.scryHeaderPasses), 1);
    results.large = { blankMs, total: 2101, physicalRequests: memberReads.length,
      maxMembers: Math.max(...memberReads.map(read => read.keys)),
      maxBytes: Math.max(...memberReads.map(read => read.bytes)), nativeAcquisitions: 1 };
    await screenshot('large-live-membership.png');
    await cancel();
  }
  if (run === 'linked') {
    // The stock failure is discriminating: a legitimate Name link must succeed
    // first, then the new field must find its exact authored unsaved wording.
    const before = await readFile(file);
    const journeyStart = performance.now();
    await open('he waited');
    await scry.getByLabel('Boundary unit').selectOption('word');
    await button('Move end previous').click();
    await scry.getByLabel('Boundary unit').selectOption('grapheme');
    await button('Move end previous').click();
    assert.equal(await scry.locator('.scry-source').textContent(), 'he');
    const beforeBlank = requests.filter(op => op === 'knowledge-search').length;
    await query.fill('');
    await scry.getByText('Enter words to search Cabinet Entities.').waitFor();
    await pause(40);
    assert.equal(requests.filter(op => op === 'knowledge-search').length, beforeBlank);
    await query.fill('Leonardo');
    await candidate('Florentine painter and inventor').click();
    await button('Link').click();
    await notice.getByText('Passage linked to Leonardo', { exact: true }).waitFor();
    await scry.waitFor({ state: 'hidden' });
    assert.deepEqual(await readFile(file), before);
    // Actual editor insertion inside the linked native range, before Save.
    await select(source, 'he waited');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.insertText('X');
    assert.ok((await source.textContent()).includes('hXe waited'));
    await open('the painter');
    await scry.getByLabel('Scope').selectOption('live');
    await scry.getByLabel('Field', { exact: true }).selectOption('linked-text');
    await scry.getByLabel('Match', { exact: true }).selectOption('exact');
    await query.fill('hXe');
    await candidate('Florentine painter and inventor').waitFor();
    assert.deepEqual(await readFile(file), before);
    await cancel();
    await button('Undo', flint).click();
    assert.equal(await source.textContent(), prose);
    // Same linked wording can independently refer to a different canonical homonym.
    await open('he waited');
    await scry.getByLabel('Boundary unit').selectOption('word');
    await button('Move end previous').click();
    await scry.getByLabel('Boundary unit').selectOption('grapheme');
    await button('Move end previous').click();
    assert.equal(await scry.locator('.scry-source').textContent(), 'he');
    await query.fill('Leonardo');
    await candidate('Milanese archivist and witness').click();
    await button('Link').click();
    await notice.getByText('Passage linked to Leonardo', { exact: true }).waitFor();
    await scry.waitFor({ state: 'hidden' });
    await open('the painter');
    await scry.getByLabel('Scope').selectOption('live');
    const fields = await scry.getByLabel('Field', { exact: true }).locator('option').evaluateAll(options => options.map(option => option.value));
    assert.ok(fields.includes('linked-text'), 'Linked Text field is missing after a successful actual Name Link');
    await scry.getByLabel('Field', { exact: true }).selectOption('linked-text');
    await scry.getByLabel('Match', { exact: true }).selectOption('exact');
    await query.fill('the witness');
    await scry.getByText('0 Opened Document matches', { exact: false }).waitFor();
    await query.fill('he');
    await candidate('Florentine painter and inventor').waitFor();
    await candidate('Milanese archivist and witness').waitFor();
    await scry.getByText('2 Opened Document matches', { exact: false }).waitFor();
    assert.equal(await scry.locator('.scry-source').textContent(), 'the painter');
    await scry.getByLabel('Scope').selectOption('cabinet');
    await scry.getByText(/Linked Text is available in Opened Document/).waitFor();
    await scry.getByLabel('Scope').selectOption('live');
    await candidate('Florentine painter and inventor').waitFor();
    await screenshot('linked-text-wide.png');
    await page.setViewportSize({ width: 550, height: 680 });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await candidate('Florentine painter and inventor').scrollIntoViewIfNeeded();
    await candidate('Florentine painter and inventor').click();
    assert.equal(await button('Link').isEnabled(), true);
    await screenshot('linked-text-compact.png');
    await page.setViewportSize({ width: 1440, height: 950 });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await candidate('Florentine painter and inventor').click();
    await button('Link').click();
    await notice.getByText('Passage linked to Leonardo', { exact: true }).waitFor();
    await scry.waitFor({ state: 'hidden' });
    assert.equal(await source.textContent(), prose);
    const saved = await save();
    assert.equal(references(saved).length, 3);
    assert.deepEqual(references(saved).map(mark => mark.value.id).sort(), [fixture.painter.id, fixture.painter.id, fixture.archivist.id].sort());
    const savedPhrases = references(saved).map(mark => {
      const anchor = mark.segments[0].anchor;
      return [...prose].slice(anchor.start, anchor.end).join('');
    });
    assert.deepEqual(savedPhrases.sort(), ['he', 'he', 'the painter']);
    const savedToken = createHash('sha256').update(await readFile(file)).digest('hex');
    assert.deepEqual(await indexedMembers(saved.owner, savedToken), [fixture.painter.id, fixture.archivist.id].sort());
    await flint.getByText('Split view', { exact: true }).click();
    await button('Split side by side', flint).click();
    const occurrences = flint.locator('.folio:visible [data-block="' + fixture.block + '"] .flow');
    await page.waitForFunction(count => document.querySelectorAll('.folio:not([hidden]) [data-block] .flow').length >= count, 2);
    assert.ok(await occurrences.count() >= 2);
    await open('the painter');
    await scry.getByLabel('Scope').selectOption('live');
    await scry.getByLabel('Field', { exact: true }).selectOption('linked-text');
    await scry.getByLabel('Match', { exact: true }).selectOption('exact');
    await query.fill('he');
    await scry.getByText('2 Opened Document matches', { exact: false }).waitFor();
    assert.equal(await scry.getByText('Linked Text · 1 matching range', { exact: true }).count(), 2);
    await cancel();
    results.linked = { unsaved: true, editedWording: true, separateIdentities: true, independentSource: true, actualRepeatedPresentations: true, blankCabinetNoSearch: true, savedToken, journeyMs: performance.now() - journeyStart, memberReads };
  }
  if (run !== '2' && run !== 'linked' && run !== 'large' && run !== 'toolbar') {
    const beforeClosed = requests.length;
    await select(source, 'the witness');
    await page.keyboard.press('End');
    await page.keyboard.insertText('x');
    await button('Undo', flint).click();
    assert.equal(await source.textContent(), prose);
    assert.equal(await scry.count(), 0);
    assert.deepEqual(requests.slice(beforeClosed).filter(op => op.startsWith('knowledge-')), []);
    assert.equal(await page.evaluate(() => window.scryHeaderPasses), 0);

    assert.equal((await open('Caf')).reversed, true);
    await button('Move end next').click();
    assert.equal(await scry.locator('.scry-source').textContent(), 'Cafe\u0301');
    assert.equal(await query.inputValue(), 'Cafe\u0301');
    await query.fill('Leonardo');
    await scry.getByLabel('Boundary unit').selectOption('word');
    await button('Move end next').click();
    assert.equal(await scry.locator('.scry-source').textContent(), 'Cafe\u0301 noir');
    assert.equal(await query.inputValue(), 'Leonardo');
    await button('Resume Follow').click();
    assert.equal(await query.inputValue(), 'Cafe\u0301 noir');
    await query.fill('Leonardo');
    await scry.getByText('22 Cabinet matches').waitFor();
    await button('Next page').click();
    await candidate('folio 20').waitFor();
    await button('Previous page').click();
    await candidate('Florentine painter and inventor').waitFor();
    await scry.getByLabel('Field', { exact: true }).selectOption('alias');
    await scry.getByLabel('Match', { exact: true }).selectOption('exact');
    await query.fill('LE\u0301ONARD');
    await candidate('Alias (imported): Léonard').waitFor();
    await query.press('Enter');
    assert.equal(await scry.getByRole('button', { name: 'Link', exact: true }).isEnabled(), true);
    assert.equal(await source.textContent(), prose);
    await button('Details').click();
    await scry.getByRole('button', { name: 'Close Details' }).waitFor();
    await button('Close Details').click();
    await button('Link').click();
    await notice.getByText('Passage linked to Leonardo', { exact: true }).waitFor();
    const pinned = await save();
    assert.equal(references(pinned).length, 1);
    const savedToken = createHash('sha256').update(await readFile(file)).digest('hex');
    assert.deepEqual(await indexedMembers(pinned.owner, savedToken), [fixture.painter.id]);

    await open('the donor');
    await query.fill('Botanist');
    await candidate('Botanist').click();
    await button('Link').click();
    await notice.getByText('Passage linked to Botanist', { exact: true }).waitFor();
    assert.equal(references(JSON.parse(await readFile(file, 'utf8'))).length, 1);
    await open('the painter');
    await scry.getByLabel('Scope').selectOption('live');
    await query.fill('');
    await scry.getByText('2 Opened Document Entities', { exact: false }).waitFor();
    assert.equal(await page.evaluate(() => window.scryHeaderPasses), 1);
    assert.deepEqual(await indexedMembers(pinned.owner, savedToken), [fixture.painter.id]);
    await scry.getByLabel('Order').selectOption('type');
    await candidate('Botanist').waitFor();
    assert.equal(await page.evaluate(() => window.scryHeaderPasses), 1);
    await screenshot('live-scope.png');

    await query.fill('Leonardo');
    await candidate('Florentine painter and inventor').click();
    await button('Review Completion…').click();
    await scry.getByText('Replace “the painter” with “Leonardo”').waitFor();
    const panel = scry.locator('.scry-replacement');
    assert.equal(await panel.isVisible(), true);
    const fixtureDb = new Database(join(cabinet, '.mutable', 'mutable.db'));
    try {
      fixtureDb.prepare('UPDATE Entity SET name=?,nameKey=?,revision=revision+1 WHERE guid=?')
        .run('Leonardo II', 'leonardo ii', fixture.painter.id);
    } finally { fixtureDb.close(); }
    await button('Complete and Link').click();
    await scry.getByText('Replace “the painter” with “Leonardo II”').waitFor();
    assert.ok((await source.textContent()).includes('mentions the painter.'));
    await screenshot('replacement-review.png');
    await button('Complete and Link').click();
    await notice.getByText('Passage linked to Leonardo II', { exact: true }).waitFor();
    assert.ok((await source.textContent()).includes('mentions Leonardo II.'));
    await button('Undo', flint).click();
    assert.equal(await source.textContent(), prose);
    await button('Redo', flint).click();
    assert.ok((await source.textContent()).includes('mentions Leonardo II.'));
    const saved = await save();
    assert.equal(references(saved).length, 3);
    const edited = saved.blocks.find(block => block.id === fixture.block).data.text;
    assert.ok(edited.includes('mentions Leonardo II.'));
    const replaced = references(saved).find(item => item.segments.some(segment =>
      segment.anchor.start === scalarGap(edited, edited.indexOf('mentions Leonardo') + 'mentions '.length)));
    assert.equal(replaced.value.id, fixture.painter.id);
    await button('Close tab', flint).click();
    await source.waitFor({ state: 'hidden' });
    await tree(filename).click();
    await source.waitFor();
    assert.equal(await source.textContent(), edited);
    results.sourceAndAuthoring = { reversedSelection: true, nativeGraphemeAndWord: true,
      cabinetMatches: 22, importedAlias: true, refreshedReplacementRequiredConfirmation: true, nativeUndoRedoAndSaveReopen: true,
      liveMembers: 2, pinnedSavedMembers: 1, savedToken, liveObservationPasses: 1, closedKnowledgeRequests: 0 };
  }

  if (run !== '1' && run !== 'linked' && run !== 'large' && run !== 'toolbar') {
    const wrapped = await open('the donor and the recipient together across a long sentence that wraps in this edition.');
    assert.ok(wrapped.lines > 1);
    await scry.getByText('0 Cabinet matches').waitFor();
    const geometryReads = requests.filter(op => op.startsWith('knowledge-')).length;
    const pane = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Entity Linking Window$/ }) });
    await pane.waitFor();
    const before = await pane.boundingBox();
    const title = await pane.locator('.titlebar').boundingBox();
    await page.mouse.move(title.x + title.width / 2, title.y + title.height / 2);
    await page.mouse.down();
    await page.mouse.move(title.x + title.width / 2 - 30, title.y + title.height / 2 + 12, { steps: 4 });
    await page.mouse.up();
    const moved = await pane.boundingBox();
    assert.notDeepEqual(moved, before);
    const handle = await pane.locator('.resize').boundingBox();
    await page.mouse.move(handle.x + 8, handle.y + 8);
    await page.mouse.down();
    await page.mouse.move(handle.x - 14, handle.y - 18, { steps: 4 });
    await page.mouse.up();
    const resized = await pane.boundingBox();
    assert.notEqual(resized.width, moved.width);
    const resizedTitle = await pane.locator('.titlebar').boundingBox();
    await page.mouse.move(resizedTitle.x + resizedTitle.width / 2, resizedTitle.y + resizedTitle.height / 2);
    await page.mouse.down();
    await page.mouse.move(resizedTitle.x + resizedTitle.width / 2, resizedTitle.y + resizedTitle.height / 2 + 235);
    await page.mouse.up();
    assert.deepEqual(await pane.boundingBox(), resized);
    assert.equal(requests.filter(op => op.startsWith('knowledge-')).length, geometryReads);

    const ime = await context.newCDPSession(page);
    await query.focus();
    await query.fill('');
    await ime.send('Input.imeSetComposition', { text: 'Leon', selectionStart: 4, selectionEnd: 4 });
    await ime.send('Input.insertText', { text: 'Leonardo' });
    // Phase I may have renamed the painter beyond the first canonical page.
    // The archivist is the exact Phase II nominee and exists in both fixtures.
    await candidate('Milanese archivist and witness').waitFor();
    await query.press('Enter');
    await scry.getByRole('button', { name: 'Link', exact: true }).waitFor();
    assert.equal(await source.textContent().then(text => text.includes('the donor and the recipient')), true);
    await button('Command Mode').click();
    await scry.getByLabel('Designated command').selectOption('link');
    await screenshot('command-confirmation.png');
    // The other editable source owns its own neutral Enter/keypress while
    // Scry stays mounted. Use a real native input in the existing shell page.
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.id = 'independent-scry-control';
      input.setAttribute('aria-label', 'Independent editable focus');
      Object.assign(input.style, { position: 'fixed', top: '0', right: '0', zIndex: '9999' });
      document.body.append(input);
      input.focus();
    });
    const independent = page.getByRole('textbox', { name: 'Independent editable focus' });
    await independent.press('Enter');
    assert.equal(await scry.isVisible(), true);
    await candidate('Milanese archivist and witness').click();
    assert.equal(await candidate('Milanese archivist and witness').getAttribute('aria-pressed'), 'true');
    await scry.getByLabel('Designated command').selectOption('link');
    const commandTarget = button('Command navigation');
    await commandTarget.evaluate(node => node.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true })));
    assert.equal(await scry.isVisible(), true);
    await commandTarget.press('Enter');
    await notice.getByText('Passage linked to Leonardo', { exact: true }).waitFor();
    await open('the collector');
    await page.keyboard.press('Escape');
    await scry.waitFor({ state: 'hidden' });
    assert.ok(await source.evaluate(node => document.activeElement === node));
    assert.equal(await source.evaluate(() => getSelection().toString()), 'the collector');

    await open('the collector');
    await button('Create Entity…').click();
    await scry.getByLabel('Preferred name').fill('Retained recipient');
    const committed = new Promise(resolve => { creation = resolve; });
    await button('Create and Link').click();
    const independentReceipt = await committed;
    assert.ok(independentReceipt.id);
    // Change the source while its acknowledgement is held by the existing
    // route seam. Scry must retire and keep the already admitted receiver.
    await select(source, 'the witness');
    await page.keyboard.press('End');
    await page.keyboard.insertText('X');
    await scry.waitFor({ state: 'hidden' });
    releaseHeld();
    await button('Undo', flint).click();
    await open('the reader');
    await scry.getByText(/Entity created · passage not linked · Retained recipient/).waitFor();
    await button('Use created Entity').click();
    await button('Link').click();
    await notice.getByText('Entity created and passage linked', { exact: true }).waitFor();

    await page.setViewportSize({ width: 550, height: 680 });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await open('The archivist');
    assert.equal(await scry.getAttribute('data-compact'), 'true');
    await query.fill('Leonardo');
    await candidate('Milanese archivist and witness').click();
    assert.equal(await button('Link').isEnabled(), true);
    await screenshot('compact-confirmation.png');
    await cancel();
    results.interaction = { hosted: true, moved, resized, nativeIme: true, inactiveKeyboardClaim: true,
      eligiblePointer: true, repeatedEnterRefused: true, focusRestored: true, compact: true,
      receiptSurvivedSourceChange: true, freshLink: true, rejectedUnsafeMove: true,
      measuredSourceLines: wrapped.lines, extraGeometryKnowledgeRequests: 0 };
  }
  assert.deepEqual(errors, []);
  results.pageErrors = errors;
  if (artifacts) await writeFile(join(artifacts, 'browser.json'), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify(results));
} catch (error) {
  if (page) {
    if (artifacts) await screenshotFailure();
    console.error('Scry witness stopped:', (await page.locator('body').innerText().catch(() => 'unavailable')).slice(-4000));
  }
  throw error;
} finally {
  releaseHeld?.();
  await browser?.close();
  if (server && server.exitCode === null && server.signalCode === null) {
    const stop = once(server, 'exit');
    server.kill();
    await stop;
  }
  await rm(scratch, { recursive: true, force: true });
}

async function screenshotFailure() {
  await page.screenshot({ path: join(artifacts, 'failure.png') }).catch(() => undefined);
}
