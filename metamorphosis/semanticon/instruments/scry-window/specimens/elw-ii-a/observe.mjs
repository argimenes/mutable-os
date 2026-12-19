/** One bounded real ELW II Refinement A play journey. Reuses the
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
import { startDisposableRefinement } from './launch.mjs';
import { filename, prose } from '../scry-window-i/seed.mjs';
import { linkedFilename, partialFilename } from './seed.mjs';
import { editionProperties } from '../../../../../chrysalis-i/media/vocabulary.mjs';

const { chromium } = createRequire(new URL('../../../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const mode = 'candidate';
const artifacts = fileURLToPath(new URL('evidence/' + mode + '/', import.meta.url));
await mkdir(artifacts, { recursive: true });
let play, browser, page, releaseSearch;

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
  play = await startDisposableRefinement();
  const { fixture, url } = play;
  const linkedFile = join(fixture.cabinet, linkedFilename);
  const initialLinkedBytes = await readFile(linkedFile);
  const assets = new URL('../../../../../chrysalis-i/dist/mutable/', import.meta.url);
  results.bundleSha256 = digest(await readFile(new URL('app.js', assets)));
  results.stylesheetSha256 = digest(await readFile(new URL('style.css', assets)));
  results.fixture = { seedEntityWrites: fixture.seedEntityWrites, linkedOwner: fixture.linkedOwner,
    linkedBlock: fixture.linkedBlock, napoleon: fixture.napoleon.target, augustus: fixture.augustus.target,
    unknownDate: fixture.archivist.target, linkedFileInitialSha256: digest(initialLinkedBytes) };
  browser = await chromium.launch({ channel: 'chrome', headless: true,
    args: ['--disk-cache-size=1048576', '--media-cache-size=1048576', '--disable-component-update'] });
  results.browser = await browser.version();
  results.node = process.version;
  page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  page.setDefaultTimeout(9000);
  const errors = [], requests = [], queryShapes = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (request.method() !== 'POST' || new URL(request.url()).pathname !== '/file') return;
    const body = request.postDataJSON();
    requests.push(body.op);
    if (body.op === 'knowledge-search') {
      const query = body.query;
      queryShapes.push({ term: query.term, limit: query.limit, sort: query.sort,
        field: query.canonical?.field, match: query.canonical?.match, orderBy: query.canonical?.orderBy,
        direction: query.canonical?.direction, members: query.canonical?.members?.length,
        continuation: !!query.canonical?.after });
    }
  });
  let heldSearch, failSearch = false;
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
    return route.continue();
  });
  await page.goto(url);
  const flint = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Flint$/ }) });
  const scry = page.getByRole('dialog', { name: 'Entity Linking Window', exact: true });
  const menu = page.getByRole('menu', { name: 'Context menu', exact: true });
  const notice = page.locator('#notice');
  const query = scry.getByRole('searchbox', { name: 'Find Entity' });
  const button = (label, within = scry) => within.getByRole('button', { name: label, exact: true });
  const radio = label => scry.getByRole('radio', { name: label, exact: true });
  const candidate = label => scry.locator('.scry-candidate').filter({ hasText: label }).first();
  const coverage = scry.locator('.scry-coverage');
  let source = flint.locator('.folio:visible [data-block="text"] .flow').first();
  const passage = () => scry.locator('.scry-source').textContent();
  const count = op => requests.filter(value => value === op).length;
  const knowledgeCount = () => requests.filter(op => op.startsWith('knowledge-')).length;
  const directAction = scry.locator('.scry-creation-actions .scry-confirm');
  async function waitCoverage(wording) {
    await coverage.filter({ hasText: wording }).waitFor();
    return await coverage.textContent();
  }
  async function document(name) {
    await flint.locator('.tree button').filter({ hasText: name }).click();
    const lead = name === linkedFilename ? /^Imperial correspondence/ : name === partialFilename ? /^Partial source/ : /^Correspondence/;
    source = flint.locator('.folio:visible [data-block="text"] .flow').filter({ hasText: lead }).first();
    await source.waitFor();
  }
  async function open(phrase, toolbar = false) {
    assert.equal(await select(source, phrase), phrase);
    if (toolbar) await button('Link to Entity…', flint).click();
    else {
      await page.keyboard.press('Shift+F10');
      await menu.getByRole('menuitem', { name: 'Link to Entity…', exact: true }).click();
    }
    await scry.waitFor();
    assert.equal(await passage(), phrase);
  }
  async function close() {
    await button('Cancel').click();
    await scry.waitFor({ state: 'hidden' });
  }
  async function capture(name) {
    await page.screenshot({ path: join(artifacts, name + '.png') });
    const visibleRows = await scry.locator('.scry-candidates').evaluate(element => {
      const list = element.getBoundingClientRect();
      return [...element.querySelectorAll('.scry-candidate')].filter(row => {
        const box = row.getBoundingClientRect();
        return box.top >= list.top - 1 && box.bottom <= list.bottom + 1;
      }).length;
    });
    observe(name, { bounds: await scry.boundingBox(), source: await passage(), query: await query.inputValue(),
      coverage: await coverage.textContent(), rows: await scry.locator('.scry-candidate').count(), visibleRows,
      knowledgeRequests: knowledgeCount() });
  }
  async function rows() {
    return scry.locator('.scry-candidate').evaluateAll(elements => elements.map(row => ({
      id: row.dataset.id, name: row.querySelector('.scry-candidate-name').textContent,
      evidence: [...row.querySelectorAll('.scry-candidate-match')].map(span => span.textContent),
    })));
  }
  async function collectPages(total, scope) {
    await waitCoverage(`${total} matching entities found in the ${scope}`);
    const first = await rows();
    assert.equal(first.length, 20);
    assert.match(await coverage.textContent(), new RegExp('Showing 20 of ' + total + ' matching entities'));
    await button('Next page').click();
    await waitCoverage('Showing ' + (total - 20) + ' of ' + total + ' matching entities');
    const next = await rows();
    assert.equal(new Set([...first, ...next].map(row => row.id)).size, total);
    return [...first, ...next];
  }
  async function assertNoShortcut() {
    assert.equal(await directAction.isVisible(), false);
    const before = count('knowledge-write');
    await query.press('Enter');
    assert.equal(count('knowledge-write'), before);
  }
  const sortedNames = (items, desc) => {
    const keys = items.map(item => item.name.normalize('NFKC').toLowerCase());
    assert.deepEqual(keys, [...keys].sort((a,b) => desc ? b.localeCompare(a, 'en') : a.localeCompare(b, 'en')));
  };
  const dateKey = row => row.evidence.find(text => text.startsWith('Added '))?.slice(6);
  function assertDates(items, descending) {
    assert.equal(items.at(-1).id, fixture.archivist.id);
    assert.ok(items.at(-1).evidence.includes('Date added unknown'));
    const known = items.slice(0, -1).map(dateKey);
    assert.ok(known.every(Boolean));
    assert.deepEqual(known, [...known].sort((a,b) => descending ? b.localeCompare(a) : a.localeCompare(b)));
  }

  await document(filename);
  await select(source, 'the witness');
  const neutralStart = knowledgeCount();
  await page.keyboard.press('End');
  await page.keyboard.insertText('x');
  await button('Undo', flint).click();
  assert.equal(await source.textContent(), prose);
  assert.equal(knowledgeCount(), neutralStart);
  observe('neutral typing and Undo', { additionalKnowledgeRequests: 0 });

  const activationStarted = performance.now();
  await open('the painter');
  await waitCoverage('0 matching entities found in the Cabinet');
  const activationMs = performance.now() - activationStarted;
  const controls = await scry.locator('.scry-choice').evaluateAll(groups => groups.map(group => ({
    group: group.querySelector('legend').textContent, choices: [...group.querySelectorAll('label')].map(x => x.textContent),
    checked: [...group.querySelectorAll('input')].find(input => input.checked)?.parentElement.textContent,
  })));
  assert.deepEqual(controls, [
    { group:'Scope', choices:['Cabinet','Opened Document'], checked:'Cabinet' },
    { group:'Field', choices:['Name','Link Text','Alias'], checked:'Name' },
    { group:'Match', choices:['Contains','Exact'], checked:'Contains' },
    { group:'Sort', choices:['By name','By date added'], checked:'By name' },
    { group:'Order', choices:['Ascending','Descending'], checked:'Ascending' },
  ]);
  observe('actual radio repertoire and defaults', controls);
  await capture('01-defaults');
  const beforeBlank = knowledgeCount();
  await query.fill('');
  await waitCoverage('Enter a name or choose Alias');
  await assertNoShortcut();
  assert.equal(knowledgeCount(), beforeBlank);
  observe('blank Cabinet', { additionalKnowledgeRequests: 0 });

  await radio('Alias').check();
  await query.fill('painter');
  await waitCoverage('1 matching entity found in the Cabinet');
  assert.match(await candidate('Florentine painter').innerText(), /Alias match: the painter/);
  const beforeCabinetLinkText = knowledgeCount();
  await radio('Link Text').check();
  await waitCoverage('Cabinet saved Link Text search requires a separate capability');
  await assertNoShortcut();
  assert.equal(knowledgeCount(), beforeCabinetLinkText);
  await capture('02-cabinet-link-text-gap');
  await radio('Name').check();
  const searchStarted = performance.now();
  await query.fill('Leonardo');
  await waitCoverage('22 matching entities found in the Cabinet');
  const searchMs = performance.now() - searchStarted;
  const beforeRadio = count('knowledge-write');
  // Native radio arrow behaviour changes direction and cannot nominate/write.
  await radio('Ascending').focus();
  await page.keyboard.press('ArrowRight');
  await waitCoverage('22 matching entities found in the Cabinet');
  assert.equal(await radio('Descending').isChecked(), true);
  assert.equal(await scry.locator('.scry-candidate[aria-pressed="true"]').count(), 0);
  assert.equal(count('knowledge-write'), beforeRadio);
  const namesDesc = await collectPages(22, 'Cabinet');
  sortedNames(namesDesc, true);
  await radio('Ascending').check();
  const namesAsc = await collectPages(22, 'Cabinet');
  sortedNames(namesAsc, false);
  assert.equal(namesAsc.at(0).name, 'Leonardo da Vinci');
  assert.equal(namesDesc.at(-1).name, 'Leonardo da Vinci');
  await radio('By date added').check();
  const datesAsc = await collectPages(22, 'Cabinet');
  assertDates(datesAsc, false);
  await capture('03-date-unknown');
  await radio('Descending').check();
  const datesDesc = await collectPages(22, 'Cabinet');
  assertDates(datesDesc, true);
  observe('canonical paging and sort', { namesAsc, namesDesc, datesAsc, datesDesc });
  await radio('By name').check();
  await radio('Ascending').check();
  await waitCoverage('22 matching entities found in the Cabinet');
  const nominationStarted = performance.now();
  await query.focus();
  await query.press('ArrowDown');
  const nominationMs = performance.now() - nominationStarted;
  assert.equal(await scry.locator('.scry-candidate[aria-pressed="true"]').count(), 1);
  assert.equal(await passage(), 'the painter');
  observe('prior comparable action-to-observation ms', { activationMs, searchMs, nominationMs });
  await capture('04-comparison');
  assert.ok(results.observations.at(-1).value.visibleRows >= 4, 'Hosted comparison retains four complete candidate rows');
  await close();

  // Spot-check the moved optional form entrance and unchanged authorial route.
  await open('Café noir');
  await waitCoverage('0 matching entities found in the Cabinet');
  await button('Create with details…').click();
  const nameField = scry.getByLabel('Preferred name');
  const descriptionField = scry.getByLabel('Description (optional)');
  await nameField.fill('Café noir correspondence');
  await descriptionField.fill('Accent note');
  await descriptionField.press('Enter');
  assert.equal(await descriptionField.inputValue(), 'Accent note\n');
  const optionalWrites = count('knowledge-write');
  await nameField.press('Enter');
  await notice.getByText('Entity created and passage linked', { exact: true }).waitFor();
  assert.equal(count('knowledge-write') - optionalWrites, 1);
  await scry.waitFor({ state: 'hidden' });
  assert.equal(await source.textContent(), prose);
  await button('Undo', flint).click();
  await open('Café noir');
  await query.fill('Café noir correspondence');
  await waitCoverage('1 matching entity found in the Cabinet');
  assert.equal(await source.textContent(), prose);
  await close();
  await button('Redo', flint).click();
  observe('optional description and name Enter, independent native Undo and Redo', {
    graphWrites: 1, EntityStillAvailableAfterUndo: true, wordingPreserved: await source.textContent() === prose
  });

  await document(linkedFilename);
  await open('The visitor', true);
  await radio('Opened Document').check();
  await waitCoverage('0 matching entities found in the Opened Document');
  const firstLinkedStart = performance.now();
  const firstLinkedRequests = count('knowledge-search');
  await radio('Link Text').check();
  await waitCoverage('No matching linked wording in this scope');
  observe('first linked-wording observation, scoped zero', {
    elapsedMs: performance.now() - firstLinkedStart,
    canonicalSearchRequests: count('knowledge-search') - firstLinkedRequests
  });
  const linkQueryStarted = performance.now(), beforeLinkQuery = count('knowledge-search');
  await query.fill('the Emperor');
  await waitCoverage('2 matching entities found in the Opened Document');
  const linkQueryMs = performance.now() - linkQueryStarted;
  const emperor = await rows();
  assert.deepEqual(new Set(emperor.map(row => row.id)), new Set([fixture.napoleon.id, fixture.augustus.id]));
  assert.match(await candidate('Napoleon').innerText(), /Link Text match: the Emperor · 2 linked ranges/);
  assert.match(await candidate('Augustus').innerText(), /Link Text match: the Emperor/);
  assert.equal(await passage(), 'The visitor');
  observe('actual linked wording two distinct targets', { matches: emperor, elapsedMs: linkQueryMs,
    searchRequests: count('knowledge-search') - beforeLinkQuery, source: await passage() });
  await capture('05-actual-link-text');
  await candidate('Napoleon').click();
  await button('Details').click();
  const detailsReady = button('Close Details');
  const detailsRefusal = scry.getByText('Knowledge changed during retrieval. Retry the request.', { exact: true });
  await detailsReady.or(detailsRefusal).waitFor();
  const inspectionRefused = await detailsRefusal.isVisible();
  if (inspectionRefused) {
    assert.equal(await passage(), 'The visitor');
    await button('Details').click();
    await detailsReady.waitFor();
    assert.equal(await detailsRefusal.isVisible(), false);
  }
  observe('exact inspection owner response', { refusedThenRetried: inspectionRefused });
  assert.match(await scry.locator('.scry-detail').innerText(), /2 observed matching linked ranges/);
  assert.match(await scry.locator('.scry-detail').innerText(), new RegExp(fixture.linkedOwner));
  await capture('06-exact-provenance');
  await button('Close Details').click();

  await radio('Exact').check();
  await waitCoverage('2 matching entities found in the Opened Document');
  await query.fill('Emperor');
  await waitCoverage('0 matching entities found in the Opened Document');
  await directAction.waitFor();
  assert.match(await coverage.textContent(), /An Entity with this name may exist/);
  await radio('Contains').check();
  await waitCoverage('2 matching entities found in the Opened Document');
  await query.fill('the consul');
  await waitCoverage('0 matching entities found in the Opened Document');
  assert.equal(await scry.locator('.scry-candidate').count(), 0);
  assert.equal(await directAction.isVisible(), true);
  await query.fill('the Emperor');
  await waitCoverage('2 matching entities found in the Opened Document');
  await radio('Name').check();
  await waitCoverage('0 matching entities found in the Opened Document');
  await radio('Alias').check();
  await waitCoverage('0 matching entities found in the Opened Document');
  await radio('Link Text').check();
  await waitCoverage('2 matching entities found in the Opened Document');
  await query.fill('');
  await waitCoverage('24 matching entities found in the Opened Document');
  await assertNoShortcut();
  observe('blank Opened Document Link Text retains membership browse', queryShapes.at(-1));
  await query.fill('catalogued subject');
  const linkedAsc = await collectPages(22, 'Opened Document');
  sortedNames(linkedAsc, false);
  await radio('Descending').check();
  const linkedDesc = await collectPages(22, 'Opened Document');
  sortedNames(linkedDesc, true);
  await radio('By date added').check();
  const linkedDates = await collectPages(22, 'Opened Document');
  assertDates(linkedDates, true);
  observe('linked target paging and sorting', { linkedAsc, linkedDesc, linkedDates });

  // A held real canonical page cannot author or replace a newer scoped zero.
  const heldPage = new Promise(resolve => { heldSearch = resolve; });
  await query.fill('the Emperor');
  await heldPage;
  await assertNoShortcut();
  await query.fill('No matching linked wording');
  await waitCoverage('0 matching entities found in the Opened Document');
  const beforeRelease = await directAction.innerText();
  releaseSearch();
  await candidate('Napoleon').waitFor({ state: 'hidden' });
  assert.equal(await directAction.innerText(), beforeRelease);
  failSearch = true;
  await query.fill('the Emperor');
  await waitCoverage('Search unavailable');
  await assertNoShortcut();
  await button('Retry search').click();
  await waitCoverage('2 matching entities found in the Opened Document');
  observe('held superseded and failed search', { noAutomaticWrites: true, nextDirectAction: beforeRelease });
  await close();

  await document(partialFilename);
  await open('Partial source');
  await radio('Opened Document').check();
  await radio('Link Text').check();
  await query.fill('divided title');
  await waitCoverage('Partial or unknown coverage');
  await assertNoShortcut();
  assert.equal(await scry.locator('.scry-candidate').count(), 0);
  await capture('07-partial-zero-refusal');
  await query.fill('the Emperor');
  await waitCoverage('At least 1 matching entity discovered');
  await assertNoShortcut();
  assert.equal(await scry.locator('.scry-candidate').count(), 1);
  await capture('08-partial-match');
  await close();

  // Actual unsaved native Link and scalar update through Flint.
  await document(linkedFilename);
  await open('new witness');
  await query.fill('Augustus');
  await waitCoverage('1 matching entity found in the Cabinet');
  await query.focus();
  await query.press('ArrowDown');
  const linkStart = performance.now();
  await query.press('Enter');
  const linked = notice.getByText('Passage linked to Augustus', { exact: true });
  const retry = scry.getByText('Knowledge changed during retrieval. Retry the request.', { exact: true });
  await linked.or(retry).waitFor();
  const exactReadRefused = await retry.isVisible();
  if (exactReadRefused) {
    await button('Link').click();
    await linked.waitFor();
  }
  observe('ordinary Link in current native Document', { elapsedMs: performance.now() - linkStart, exactReadRefused });
  await scry.waitFor({ state: 'hidden' });
  assert.equal(digest(await readFile(linkedFile)), digest(initialLinkedBytes));
  await select(source, 'wit');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.insertText('X');
  assert.match(await source.textContent(), /new witXness/);
  await open('The visitor');
  await radio('Opened Document').check();
  await radio('Link Text').check();
  await radio('Exact').check();
  await query.fill('new witXness');
  await waitCoverage('1 matching entity found in the Opened Document');
  assert.equal((await rows())[0].id, fixture.augustus.id);
  assert.equal(digest(await readFile(linkedFile)), digest(initialLinkedBytes));
  await capture('09-current-unsaved-linked-edit');

  // Deliberate zero under complete, supported Link Text scope. Its new name
  // differs from the actual source wording. Reopen the next source to witness
  // the created Entity's actual new native Link Text.
  await query.fill('Unrecorded preferred name');
  await waitCoverage('0 matching entities found in the Opened Document');
  await directAction.waitFor();
  await capture('10-scope-limited-create');
  const writesBeforeCreate = count('knowledge-write');
  const createStart = performance.now();
  await query.press('Enter');
  await notice.getByText('Entity created and passage linked', { exact: true }).waitFor();
  assert.equal(count('knowledge-write') - writesBeforeCreate, 1);
  await scry.waitFor({ state: 'hidden' });
  observe('direct Link Text zero creation', { elapsedMs: performance.now() - createStart, graphWrites: 1,
    authoredSourcePreserved: (await source.textContent()).includes('The visitor') });
  await open('The reader');
  await radio('Opened Document').check();
  await radio('Link Text').check();
  await radio('Exact').check();
  await query.fill('The visitor');
  await waitCoverage('1 matching entity found in the Opened Document');
  const created = (await rows())[0];
  assert.equal(created.name, 'Unrecorded preferred name');
  assert.match(await candidate(created.name).innerText(), /Link Text match: The visitor/);
  await radio('Alias').check();
  await waitCoverage('0 matching entities found in the Opened Document');
  await close();

  // File durability is independent of Link Text search and canonical creation.
  assert.equal(digest(await readFile(linkedFile)), digest(initialLinkedBytes));
  const saveResponse = page.waitForResponse(response => response.request().method() === 'POST'
    && new URL(response.url()).pathname === '/file' && response.request().postDataJSON().op === 'replace'
    && response.request().postDataJSON().key === linkedFilename);
  await button('Save', flint).click();
  assert.ok((await saveResponse).ok());
  await notice.getByText('Saved Imperial Links.ink', { exact: true }).waitFor();
  const saved = JSON.parse(await readFile(linkedFile));
  const savedText = saved.blocks.find(block => block.id === fixture.linkedBlock).data.text;
  const references = saved.standoff.filter(item => item.type === editionProperties.entityReference);
  assert.equal(references.length, 27);
  const createdLink = references.find(item => item.value.id === created.id);
  assert.ok(createdLink);
  const { start, end } = createdLink.segments[0].anchor;
  assert.equal([...savedText].slice(start, end).join(''), 'The visitor');
  await copyFile(linkedFile, join(artifacts, 'saved-imperial.ink'));
  observe('explicit Save', { qualifiedTarget: createdLink.value, start, end,
    nativeReferenceCount: references.length, sha256: digest(await readFile(linkedFile)) });
  await button('Close tab', flint).click();
  await document(linkedFilename);
  await open('The reader');
  await radio('Opened Document').check();
  await radio('Link Text').check();
  await query.fill('The visitor');
  await waitCoverage('1 matching entity found in the Opened Document');
  assert.equal((await rows())[0].id, created.id);
  await close();

  // Compact accessible controls, nomination and primary action.
  await page.setViewportSize({ width: 550, height: 680 });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await open('The visitor');
  await query.fill('Leonardo');
  await waitCoverage('22 matching entities found in the Cabinet');
  await candidate('Milanese archivist').click();
  const panelBox = await scry.boundingBox(), queryBox = await query.boundingBox(),
    sourceBox = await scry.locator('.scry-source').boundingBox(), linkBox = await button('Link').boundingBox();
  assert.ok(linkBox.y >= panelBox.y && linkBox.y + linkBox.height <= panelBox.y + panelBox.height);
  assert.ok(queryBox.y >= panelBox.y && sourceBox.y >= panelBox.y);
  await capture('11-compact');
  assert.ok(results.observations.at(-1).value.visibleRows >= 1, 'At least one full candidate fits compact results');
  observe('compact source, query and Link', { panelBox, queryBox, sourceBox, linkBox });
  await close();

  assert.deepEqual(errors, []);
  results.pageErrors = errors;
  results.requests = requests.reduce((counts, operation) => {
    counts[operation] = (counts[operation] ?? 0) + 1;
    return counts;
  }, {});
  results.queryShapes = queryShapes;
  await writeFile(join(artifacts, 'observations.json'), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify({ executable: results.executable, observations: results.observations.map(row => row.name),
    requests: results.requests, browser: results.browser }));
} catch (error) {
  await page?.screenshot({ path: join(artifacts, 'failure.png') }).catch(() => undefined);
  if (page) console.error((await page.locator('body').innerText().catch(() => 'unavailable')).slice(-3500));
  throw error;
} finally {
  releaseSearch?.();
  await browser?.close();
  if (play) {
    await play.stop();
    await rm(play.scratch, { recursive: true, force: true });
  }
}
