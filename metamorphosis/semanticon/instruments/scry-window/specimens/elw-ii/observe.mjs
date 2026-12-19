/** One bounded real Entity Linking Window II play journey. Reuses the
 * accepted Phase II DOM selection, stock host, request and held-response seams.
 * Browser input uses trusted CDP delivery except the explicitly prepared
 * backward DOM range. A fixture-only SQLite name change discriminates the
 * existing exact confirmation contract; it is not a new authorial writer.
 * Glossary: [Occurrence](../../../../../ontology/glossary.md#term-occurrence);
 * [Text gap](../../../../../ontology/glossary.md#term-text-gap) (native scalar;
 * DOM selection below uses UTF-16); [Witness](../../../../../ontology/glossary.md#term-witness).
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rm, copyFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { startDisposableScry } from '../scry-window-i/launch.mjs';
import { filename, prose } from '../scry-window-i/seed.mjs';
import { editionProperties } from '../../../../../chrysalis-i/media/vocabulary.mjs';

const { chromium } = createRequire(new URL('../../../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const mode = 'candidate';
const artifacts = fileURLToPath(new URL('evidence/' + mode + '/', import.meta.url));
await mkdir(artifacts, { recursive: true });
let play, browser, page, releaseHeld, releaseSearch;

const results = {
  mode,
  executable: process.env.SCRY_EXECUTABLE ?? null,
  observations: [],
};
const observe = (name, value) => results.observations.push({ name, value });
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

/** Prepare the fixture's reversed actual DOM selection, counting UTF-16 text
 * units from the mounted flow start. The existing occurrence converts to
 * checked scalar gaps. Controls and resulting authoring are real host paths. */
async function select(flow, label) {
  await flow.focus();
  return flow.evaluate((element, phrase) => {
    const start = element.textContent.indexOf(phrase);
    if (start < 0) throw Error('Fixture source absent: ' + phrase);
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    function endpoint(at) {
      walker.currentNode = element;
      for (let node; (node = walker.nextNode()); ) {
        if (at <= node.length) return [node, at];
        at -= node.length;
      }
      throw Error('Fixture extent exceeds native flow');
    }
    getSelection().setBaseAndExtent(...endpoint(start + phrase.length), ...endpoint(start));
    return getSelection().toString();
  }, label);
}

try {
  play = await startDisposableScry();
  const { fixture, url } = play;
  const nativeFile = join(fixture.cabinet, filename);
  const initialBytes = await readFile(nativeFile);
  const assets = new URL('../../../../../chrysalis-i/dist/mutable/', import.meta.url);
  results.bundleSha256 = digest(await readFile(new URL('app.js', assets)));
  results.stylesheetSha256 = digest(await readFile(new URL('style.css', assets)));
  results.fixture = { seedEntityWrites: fixture.seedEntityWrites, block: fixture.block, owner: fixture.owner,
    painter: fixture.painter.target, archivist: fixture.archivist.target, botanist: fixture.botanist.target,
    seedMention: fixture.seedMention, initialNativeSha256: digest(initialBytes) };
  browser = await chromium.launch({ channel: 'chrome', headless: true,
    args: ['--disk-cache-size=1048576', '--media-cache-size=1048576', '--disable-component-update'] });
  results.browser = await browser.version();
  results.node = process.version;
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  page = await context.newPage();
  page.setDefaultTimeout(9000);
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/file')
      requests.push(request.postDataJSON().op);
  });

  let heldCreation, heldSearch, failSearch = false;
  await page.route('**/file', async route => {
    const request = route.request();
    if (request.method() !== 'POST') return route.continue();
    const body = request.postDataJSON();
    if (body.op === 'knowledge-search' && failSearch) {
      failSearch = false;
      return route.abort('failed');
    }
    if (body.op === 'knowledge-search' && heldSearch) {
      const arrived = heldSearch;
      heldSearch = undefined;
      const response = await route.fetch();
      await new Promise(resolve => { releaseSearch = resolve; arrived(); });
      return route.fulfill({ response }).catch(() => undefined);
    }
    if (body.op === 'knowledge-write' && heldCreation) {
      const response = await route.fetch();
      const result = await response.json();
      heldCreation(result);
      heldCreation = undefined;
      await new Promise(resolve => { releaseHeld = resolve; });
      return route.fulfill({ response });
    }
    return route.continue();
  });
  await page.goto(url);
  const flint = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Flint$/ }) });
  const source = flint.locator('.folio:visible [data-block="' + fixture.block + '"] .flow').first();
  const tree = flint.locator('.tree button').filter({ hasText: filename });
  const scry = page.getByRole('dialog', { name: 'Entity Linking Window', exact: true });
  const menu = page.getByRole('menu', { name: 'Context menu', exact: true });
  const notice = page.locator('#notice');
  const query = scry.getByRole('searchbox', { name: 'Find Entity' });
  const button = (label, within = scry) => within.getByRole('button', { name: label, exact: true });
  const row = label => scry.locator('.scry-candidate').filter({ hasText: label }).first();
  const countKnowledge = () => requests.filter(op => op.startsWith('knowledge-')).length;
  const passage = () => scry.locator('.scry-source').textContent();
  async function capture(name) {
    await page.screenshot({ path: join(artifacts, name + '.png') });
    const bounds = await scry.boundingBox();
    const visibleRows = await scry.locator('.scry-candidates').evaluate(element => {
      const list = element.getBoundingClientRect();
      return [...element.querySelectorAll('.scry-candidate')].filter(row => {
        const box = row.getBoundingClientRect();
        return box.top >= list.top - 1 && box.bottom <= list.bottom + 1;
      }).length;
    });
    observe(name, { bounds, compact: await scry.getAttribute('data-compact'),
      hosted: await scry.getAttribute('data-hosted'), source: await passage(),
      query: await query.inputValue(), rows: await scry.locator('.scry-candidate').count(),
      visibleRows, knowledgeRequests: countKnowledge() });
  }
  async function open(phrase) {
    assert.equal(await select(source, phrase), phrase);
    await page.keyboard.press('Shift+F10');
    await menu.getByRole('menuitem', { name: 'Link to Entity…', exact: true }).click();
    await scry.waitFor();
    assert.equal(await passage(), phrase);
    await query.focus();
  }
  async function close() {
    await button('Cancel').click();
    await scry.waitFor({ state: 'hidden' });
  }
  await tree.click();
  await source.waitFor();

  const beforeNeutral = countKnowledge();
  await select(source, 'the witness');
  await page.keyboard.press('End');
  await page.keyboard.insertText('x');
  await button('Undo', flint).click();
  assert.equal(await source.textContent(), prose);
  assert.equal(countKnowledge(), beforeNeutral);
  observe('neutral typing and Undo', { additionalKnowledgeRequests: 0, originalText: true });

  const activationStarted = performance.now();
  await open('the painter');
  await scry.getByText('0 Cabinet matches', { exact: false }).waitFor();
  const activationMs = performance.now() - activationStarted;
  assert.equal(await query.inputValue(), 'the painter');
  assert.equal(await passage(), 'the painter');
  await capture('01-default-name');
  const beforeBlank = countKnowledge();
  await query.fill('');
  await scry.getByText('Enter a name or choose Alias to search the Cabinet.').waitFor();
  assert.equal(countKnowledge(), beforeBlank);
  assert.equal(await scry.locator('.scry-creation-actions .scry-confirm').isVisible(), false);
  await query.press('Enter');
  assert.equal(await passage(), 'the painter');
  observe('blank Cabinet', { additionalKnowledgeRequests: countKnowledge() - beforeBlank, noCreation: true });
  await scry.getByRole('radio', { name: 'Opened Document', exact: true }).check();
  await scry.getByText('1 Opened Document matches', { exact: false }).waitFor();
  await row('Botanist').waitFor();
  await capture('01b-opened-scope');
  await scry.getByRole('radio', { name: 'Cabinet', exact: true }).check();
  await scry.getByRole('radio', { name: 'Alias', exact: true }).check();
  await query.fill('painter');
  await scry.getByText('1 Cabinet matches', { exact: false }).waitFor();
  await row('Florentine painter and inventor').waitFor();
  assert.match(await row('Florentine painter and inventor').innerText(), /Alias match: the painter/);
  await capture('02-alias');
  await scry.getByRole('radio', { name: 'Name', exact: true }).check();
  const searchStarted = performance.now();
  await query.fill('Leonardo');
  await scry.getByText('22 Cabinet matches', { exact: false }).waitFor();
  const searchMs = performance.now() - searchStarted;
  await row('Milanese archivist and witness').waitFor();
  assert.equal(await passage(), 'the painter');
  assert.equal(await scry.locator('.scry-candidate[aria-pressed="true"]').count(), 0);
  await query.press('Enter');
  await scry.getByText('Choose a result with ↑/↓ or click it to nominate.').waitFor();
  assert.equal(await source.textContent(), prose);
  const navigationStarted = performance.now();
  await query.press('ArrowDown');
  assert.equal(await scry.locator('.scry-candidate[aria-pressed="true"]').count(), 1);
  const navigationMs = performance.now() - navigationStarted;
  await capture('03-candidate-comparison');
  await row('Florentine painter and inventor').click();
  assert.equal(await row('Florentine painter and inventor').getAttribute('aria-pressed'), 'true');
  observe('representative action to DOM observation milliseconds', { activationMs, searchMs, navigationMs });
  await button('Details').click();
  await button('Close Details').waitFor();
  await capture('03-exact-details');
  await button('Close Details').click();
  await button('Review Completion…').click();
  await scry.locator('.scry-replacement').waitFor();
  assert.ok((await scry.locator('.scry-replacement').innerText()).includes('Leonardo da Vinci'));
  await capture('04-replacement-preview');

  {
    // One ordinary host resize preserves the exact nominated source and query.
    // The established pointer owner admits a shrinking, still-visible box.
    const hosted = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Entity Linking Window$/ }) });
    const beforeBounds = await hosted.boundingBox();
    const handle = await hosted.locator('.resize').boundingBox();
    const beforeResize = countKnowledge();
    await page.mouse.move(handle.x + 8, handle.y + 8);
    await page.mouse.down();
    await page.mouse.move(handle.x - 14, handle.y - 18, { steps: 4 });
    await page.mouse.up();
    const resized = await hosted.boundingBox();
    assert.ok(resized.width < beforeBounds.width && resized.height < beforeBounds.height);
    assert.equal(await passage(), 'the painter');
    assert.equal(await query.inputValue(), 'Leonardo');
    assert.equal(countKnowledge(), beforeResize);
    observe('hosted resize', { before: beforeBounds, after: resized, additionalKnowledgeRequests: 0 });

    // Controlled real stored-name revision change using the same disposable
    // SQLite seam as the original stock name-drift witness, not UI simulation.
    const fixtureDb = new Database(join(fixture.cabinet, '.mutable', 'mutable.db'));
    try {
      fixtureDb.prepare('UPDATE Entity SET name=?,nameKey=?,revision=revision+1 WHERE guid=?')
        .run('Leonardo II', 'leonardo ii', fixture.painter.id);
    } finally { fixtureDb.close(); }
    await button('Complete and Link').click();
    await scry.getByText('The preferred name changed. Review the new wording and confirm again.', { exact: true }).waitFor();
    assert.ok((await scry.locator('.scry-replacement').innerText()).includes('Leonardo II'));
    assert.equal(await source.textContent(), prose);
    await capture('05-refreshed-exact-name');
    await button('Complete and Link').click();
    await notice.getByText('Passage linked to Leonardo II', { exact: true }).waitFor();
    const afterReplacement = await source.textContent();
    assert.ok(afterReplacement.includes('mentions Leonardo II.'));
    await button('Undo', flint).click();
    assert.equal(await source.textContent(), prose);
    await button('Redo', flint).click();
    assert.equal(await source.textContent(), afterReplacement);
    observe('fresh confirmation and native history', { refusedFirstChange: true, replacement: 'Leonardo II',
      undoRestored: true, redoRestored: true, seedFileUnchanged: digest(await readFile(nativeFile)) === digest(initialBytes) });

    // Direct zero-result creation through keyboard, preserving selected native wording.
    await open('Café noir');
    await scry.getByText('0 Cabinet matches', { exact: false }).waitFor();
    const direct = scry.getByRole('button', { name: 'Create “Café noir” and Link · Enter', exact: true });
    await direct.waitFor();
    await page.waitForFunction(() => !document.querySelector('.scry-creation-actions .scry-confirm')?.disabled);
    // Superseding and failed results are not evidence of zero.
    const zeroWrites = requests.filter(op => op === 'knowledge-write').length;
    const heldPage = new Promise(resolve => { heldSearch = resolve; });
    await query.fill('Delayed search');
    await heldPage;
    assert.equal(await scry.locator('.scry-creation-actions .scry-confirm').isVisible(), false);
    await query.press('Enter');
    assert.equal(requests.filter(op => op === 'knowledge-write').length, zeroWrites);
    await query.fill('Café noir');
    await direct.waitFor();
    releaseSearch();
    const directTerm = await direct.innerText();
    assert.match(directTerm, /Café noir/);
    failSearch = true;
    await query.fill('Unavailable search');
    await scry.getByText('Search unavailable.', { exact: false }).waitFor();
    assert.equal(await scry.locator('.scry-creation-actions .scry-confirm').isVisible(), false);
    await query.press('Enter');
    assert.equal(requests.filter(op => op === 'knowledge-write').length, zeroWrites);
    await query.fill('Café noir');
    await direct.waitFor();
    // Browser-dispatched composition events check the local guard, not OS IME.
    await query.dispatchEvent('compositionstart');
    assert.equal(await direct.isVisible(), false);
    await query.press('Enter');
    assert.equal(requests.filter(op => op === 'knowledge-write').length, zeroWrites);
    await query.dispatchEvent('compositionend');
    await direct.waitFor();
    observe('pending, superseded, failed and composition paths', { additionalWrites: 0, recoveredDirectTerm: directTerm });
    await capture('06-direct-create');
    const beforeDirect = requests.filter(op => op === 'knowledge-write').length;
    const createStarted = performance.now();
    const directCommitted = new Promise(resolve => { heldCreation = resolve; });
    await query.focus();
    await page.keyboard.down('Enter');
    await directCommitted;
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.equal(requests.filter(op => op === 'knowledge-write').length - beforeDirect, 1);
    releaseHeld();
    await notice.getByText('Entity created and passage linked', { exact: true }).waitFor();
    assert.equal(await source.textContent(), afterReplacement);
    observe('direct creation', { elapsedMs: performance.now() - createStarted,
      graphWrites: requests.filter(op => op === 'knowledge-write').length - beforeDirect,
      sourceUnchanged: true });
    // Keyboard nomination and Link are independent from creation.
    await open('the witness');
    await query.fill('Leonardo II');
    await scry.getByText('1 Cabinet matches', { exact: false }).waitFor();
    await query.press('ArrowDown');
    const linkStarted = performance.now();
    await query.press('Enter');
    const linked = notice.getByText('Passage linked to Leonardo II', { exact: true });
    const retry = scry.getByText('Knowledge changed during retrieval. Retry the request.', { exact: true });
    await linked.or(retry).waitFor();
    const exactReadRefused = await retry.isVisible();
    if (exactReadRefused) {
      assert.equal(await source.textContent(), afterReplacement);
      await button('Link').click();
      await linked.waitFor();
    }
    observe('keyboard Link', { elapsedMs: performance.now() - linkStarted, exactReadRefused,
      originalWording: await source.textContent() === afterReplacement });
    await open('the collector');
    await button('Create with details…').click();
    await scry.getByLabel('Preferred name').fill('Retained recipient');
    const committed = new Promise(resolve => { heldCreation = resolve; });
    await scry.getByLabel('Description (optional)').fill('Optional description');
    await scry.getByLabel('Description (optional)').press('Enter');
    assert.equal(await scry.getByLabel('Description (optional)').inputValue(), 'Optional description\n');
    await scry.getByLabel('Preferred name').press('Enter');
    const receipt = await committed;
    assert.ok(receipt.id);
    await select(source, 'the witness');
    await page.keyboard.press('End');
    await page.keyboard.insertText('X');
    await scry.waitFor({ state: 'hidden' });
    releaseHeld();
    await button('Undo', flint).click();
    await open('the reader');
    await scry.getByText(/Entity created · passage not linked · Retained recipient/).waitFor();
    await capture('06-recovered-creation');
    await button('Use created Entity').click();
    assert.ok(await button('Link').isEnabled());
    assert.equal(await source.textContent(), afterReplacement);
    await button('Link').click();
    await notice.getByText('Entity created and passage linked', { exact: true }).waitFor();
    observe('withdrawn source and fresh Link', { confirmedEntity: receipt.id, freshSource: 'the reader',
      noAutomaticNativeWriteOnOldSource: true, nativeWordingPreserved: await source.textContent() === afterReplacement });

    // One separate explicit Save. Verify actual bytes and qualified typed
    // Properties, rather than using the UI success label as persistence proof.
    assert.equal(digest(await readFile(nativeFile)), digest(initialBytes));
    const saveResponse = page.waitForResponse(response => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/file' && response.request().postDataJSON().op === 'replace'
      && response.request().postDataJSON().key === filename);
    await button('Save', flint).click();
    assert.ok((await saveResponse).ok());
    await notice.getByText('Saved Correspondence.ink', { exact: true }).waitFor();
    const savedBytes = await readFile(nativeFile);
    const saved = JSON.parse(savedBytes);
    const mentions = saved.standoff.filter(item => item.type === editionProperties.entityReference);
    assert.equal(mentions.length, 5);
    const created = mentions.find(item => item.value.id !== fixture.botanist.id && item.value.id !== fixture.painter.id && item.value.id !== receipt.id);
    assert.ok(created);
    const savedText = saved.blocks.find(block => block.id === fixture.block).data.text;
    const expectedExtents = new Map([[fixture.botanist.id, 'the botanist'], [fixture.painter.id, 'Leonardo II'],
      [receipt.id, 'the reader'], [created.value.id, 'Café noir']]);
    const extents = mentions.map(item => {
      assert.equal(item.value.cabinet, fixture.painter.target.cabinet);
      assert.equal(item.value.family, 'entities');
      assert.equal(item.segments.length, 1);
      const segment = item.segments[0];
      assert.equal(segment.block, fixture.block);
      const { start, end } = segment.anchor;
      const wording = [...savedText].slice(start, end).join('');
      assert.ok(wording === expectedExtents.get(item.value.id) || (item.value.id === fixture.painter.id && wording === 'the witness'));
      return { target: item.value, start, end, wording };
    });
    await copyFile(nativeFile, join(artifacts, 'saved.ink'));
    observe('explicit manual Save', { sha256: digest(savedBytes), qualifiedTargets: mentions.map(item => item.value),
      nativeExtents: extents, nativeText: savedText });
    await button('Close tab', flint).click();
    await source.waitFor({ state: 'hidden' });
    await tree.click();
    await source.waitFor();
    assert.equal(await source.textContent(), savedText);
    observe('explicit saved reopen', { reopenedWording: true, savedNativeSha256: digest(await readFile(nativeFile)) });

    await closeIfVisible();
    await page.setViewportSize({ width: 550, height: 680 });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await open('The archivist');
    assert.equal(await scry.getAttribute('data-compact'), 'true');
    await query.fill('Leonardo');
    await row('Milanese archivist and witness').click();
    assert.ok(await button('Link').isEnabled());
    const queryBox = await query.boundingBox();
    const sourceBox = await scry.locator('.scry-source').boundingBox();
    const panelBox = await scry.boundingBox();
    const linkBox = await button('Link').boundingBox();
    assert.ok(linkBox.y >= panelBox.y && linkBox.y + linkBox.height <= panelBox.y + panelBox.height);
    assert.ok(queryBox.y >= panelBox.y && sourceBox.y >= panelBox.y);
    observe('compact source, query and Link visible together', { panelBox, queryBox, sourceBox, linkBox });

    await capture('07-compact-confirmation');
    assert.ok(results.observations.at(-1).value.visibleRows >= 1, 'At least one full candidate fits in the compact results');
    await close();
  }

  async function closeIfVisible() {
    if (await scry.isVisible()) await close();
  }
  assert.deepEqual(errors, []);
  results.pageErrors = errors;
  results.requests = requests.reduce((counts, operation) => {
    counts[operation] = (counts[operation] ?? 0) + 1;
    return counts;
  }, {});
  await writeFile(join(artifacts, 'observations.json'), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify(results));
} catch (error) {
  await page?.screenshot({ path: join(artifacts, 'failure.png') }).catch(() => undefined);
  if (page) console.error((await page.locator('body').innerText().catch(() => 'unavailable')).slice(-4000));
  throw error;
} finally {
  releaseHeld?.();
  releaseSearch?.();
  await browser?.close();
  if (play) {
    await play.stop();
    await rm(play.scratch, { recursive: true, force: true });
  }
}
