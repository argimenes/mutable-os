/** Drive one stock Flint/Scry journey plus the authorised lost-acknowledgement control.
 * Browser interception holds the real existing HTTP response, after the host has committed.
 * Glossary. [Text gap](../../../ontology/glossary.md#term-text-gap) is an ASCII scalar gap in this fixture.
 * [Uncertain write](../../../ontology/glossary.md#term-uncertain-write) retains the exact operation identity. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { createResolver } from '../../application/index.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { localFolder } from '../../host/folder.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import { editionProperties } from '../../media/vocabulary.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const scratch = await mkdtemp(join(tmpdir(), 'scry-recovery-'));
const cabinet = join(scratch, 'Cabinet');
const filename = 'Correspondence.ink';
const file = join(cabinet, filename);
const artifacts = process.env.SCRY_ARTIFACTS;
const confirmationFitOnly = process.argv.includes('--confirmation-fit');
const text = 'Correspondence\nA note for the Cabinet\n\nThe archivist writes that he waited through the storm.\n' +
  'A later letter mentions the painter.\nThe third letter identifies the collector.\n' +
  'A fresh note credits the donor.\nThe final leaf describes the reader.\nThe index names the witness.';
const results = {};
let server, browser, database, releaseHeldResponse, page;

/** Seed native Ink and two same-name canonical records through the existing owners. */
async function writeFixture() {
  await mkdir(join(cabinet, '.mutable'), { recursive: true });
  const graph = openCabinetKnowledge(cabinet);
  let entity;
  try {
    const actor = { id: crypto.randomUUID(), name: 'Fixture author', createdUtc: new Date().toISOString() };
    function seed(type, description) {
      return graph.write({ id: crypto.randomUUID(), operationId: crypto.randomUUID(), expected: null,
        fields: { name: 'Leonardo', type, description } }, () => {}, { actor, check() {}, checkOrigin() {} }).record;
    }
    entity = seed('Person', 'Florentine painter and inventor');
    seed('Person', 'Milanese archivist and witness');
    graph.deliverAudit();
  } finally { graph.close(); }
  const repository = createResolver({ ...mediaServices(), storage: await localFolder(cabinet) });
  const document = await repository.create(filename, { text });
  const block = document.first.id;
  await document.save();
  document.close();
  return { block, entity };
}

/** Recover the browser-directed selection on the actual occurrence. The native
 * fixture's ASCII positions coincide with DOM UTF-16 units. */
async function selectText(flow, phrase) {
  const start = text.indexOf(phrase);
  assert.notEqual(start, -1);
  const end = start + phrase.length;
  await flow.focus();
  await flow.evaluate((element, { start, end }) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    function endpoint(gap) {
      walker.currentNode = element;
      for (let node; (node = walker.nextNode()); ) {
        if (gap <= node.length) return [node, gap];
        gap -= node.length;
      }
      throw Error('Fixture selection is outside the Text');
    }
    getSelection().setBaseAndExtent(...endpoint(end), ...endpoint(start));
  }, { start, end });
}

function references(image) {
  return image.standoff.filter(row => row.type === editionProperties.entityReference).map(row => {
    const [segment] = row.segments;
    assert.equal(row.segments.length, 1);
    const source = image.blocks.find(block => block.id === segment.block);
    return { id: row.id, target: row.value, phrase: [...source.data.text].slice(segment.anchor.start, segment.anchor.end).join('') };
  });
}

stockJourney: try {
  const fixture = await writeFixture();
  if (artifacts) await mkdir(artifacts, { recursive: true });
  database = new Database(join(cabinet, '.mutable', 'mutable.db'), { readonly: true });
  const entity = id => database.prepare('SELECT guid,name,description FROM Entity WHERE guid=?').get(id);
  const entityCount = name => database.prepare('SELECT count(*) AS n FROM Entity WHERE name=?').get(name).n;
  const serverEntry = fileURLToPath(new URL('../../mutable/server.mjs', import.meta.url));
  server = spawn(process.execPath, ['--experimental-strip-types', serverEntry, '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: join(scratch, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const output = createInterface({ input: server.stdout });
  const [line] = await once(output, 'line');
  output.close();
  browser = await chromium.launch({ channel: 'chrome', headless: true,
    args: ['--disk-cache-size=1048576', '--media-cache-size=1048576', '--disable-component-update'] });
  page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  page.setDefaultTimeout(7000);
  const errors = [];
  const requests = [];
  const writes = [];
  let interception;
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/file')
      requests.push(request.postDataJSON().op);
  });
  await page.route('**/file', async route => {
    const request = route.request();
    if (request.method() !== 'POST') return route.continue();
    const body = request.postDataJSON();
    if (body.op !== 'knowledge-write') return route.continue();
    writes.push({ change: body.change, origin: body.origin, response: undefined });
    const write = writes.at(-1);
    const response = await route.fetch();
    write.response = response.status();
    const pending = interception;
    if (pending && response.ok()) {
      interception = undefined;
      const record = await response.json();
      pending.committed(record);
      if (pending.mode === 'drop') return route.abort('failed');
      await new Promise(resolve => { releaseHeldResponse = resolve; });
    }
    await route.fulfill({ response });
  });
  function intercept(mode) {
    assert.equal(interception, undefined);
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error('Expected Graph acknowledgement was not observed')), 8000);
      interception = { mode, committed(record) { clearTimeout(timeout); resolve(record); } };
    });
  }
  await page.goto(line.match(/http:\/\/\S+/)[0]);
  const flint = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Flint$/ }) });
  const fileButton = flint.locator('.tree button').filter({ hasText: filename });
  const flow = flint.locator('.folio:visible [data-block="' + fixture.block + '"] .flow').first();
  const scry = page.getByRole('dialog', { name: 'Link Entity', exact: true });
  const menu = page.getByRole('menu', { name: 'Context menu', exact: true });
  const query = scry.getByRole('searchbox', { name: 'Find Entity' });
  const button = (label, scope = scry) => scope.getByRole('button', { name: label, exact: true });
  const notice = page.locator('#notice');
  await notice.evaluate(node => {
    window.saveNotices = 0;
    new MutationObserver(() => {
      if (node.textContent === 'Saved Correspondence.ink') window.saveNotices++;
    }).observe(node, { childList: true });
  });
  await fileButton.click();
  await flow.waitFor();
  function equalText(expected) { return flow.textContent().then(actual => assert.equal(actual, expected)); }

  async function openScry(phrase) {
    await selectText(flow, phrase);
    await page.keyboard.press('Shift+F10');
    await menu.getByRole('menuitem', { name: 'Link Entity…', exact: true }).click();
    await scry.waitFor();
    assert.equal(await scry.locator('.scry-source').textContent(), phrase);
    assert.ok(await query.evaluate(node => node === document.activeElement));
  }
  async function beginCreation(phrase, preferredName, description) {
    await openScry(phrase);
    await button('Create Entity…').click();
    await scry.getByLabel('Preferred name').fill(preferredName);
    await scry.getByLabel('Description (optional)').fill(description);
    assert.equal(await scry.locator('.scry-source').textContent(), phrase);
  }
  /** Measure visible button geometry before any activation can scroll the child.
   * Bounds and scroll offsets are viewport CSS pixels in the disposable fixture. */
  async function observeConfirmationFit(label, artifact) {
    const controls = await scry.evaluate(async (panel, label) => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const target = [...panel.querySelectorAll('button')].find(node => node.textContent === label);
      const visible = [...target.parentElement.querySelectorAll('button')];
      const cancel = [...panel.querySelectorAll('button')].find(node => node.textContent === 'Cancel');
      if (!visible.includes(cancel)) visible.push(cancel);
      const pane = panel.getBoundingClientRect();
      const x = pane.left + panel.clientLeft;
      const y = pane.top + panel.clientTop;
      const list = panel.querySelector('.scry-candidates');
      return {
        panel: { top: y, bottom: y + panel.clientHeight, scrollTop: panel.scrollTop,
          scrollHeight: panel.scrollHeight, clientHeight: panel.clientHeight },
        candidateList: { scrollHeight: list.scrollHeight, clientHeight: list.clientHeight },
        controls: visible.map(node => {
          const rect = node.getBoundingClientRect();
          return { name: node.textContent, top: rect.top, bottom: rect.bottom,
            fullyVisible: rect.width > 0 && rect.height > 0 &&
              rect.top >= Math.max(0, y) && rect.bottom <= Math.min(innerHeight, y + panel.clientHeight) &&
              rect.left >= Math.max(0, x) && rect.right <= Math.min(innerWidth, x + panel.clientWidth) };
        }),
      };
    }, label);
    results.confirmationFit ??= {};
    results.confirmationFit[label] = controls;
    if (artifacts) {
      await page.screenshot({ path: join(artifacts, artifact) });
      await writeFile(join(artifacts, 'confirmation-fit.json'), JSON.stringify({
        executable: process.env.SCRY_EXECUTABLE, browser: await browser.version(),
        viewportCssPixels: [1440, 950], ...results,
      }, null, 2) + '\n');
    }
    assert.ok(controls.controls.every(control => control.fullyVisible), JSON.stringify(controls));
  }

  async function save() {
    const before = await page.evaluate(() => window.saveNotices);
    const response = page.waitForResponse(value => new URL(value.url()).pathname === '/file' &&
      value.request().method() === 'POST' && value.request().postDataJSON().op === 'replace' &&
      value.request().postDataJSON().key === filename);
    await button('Save', flint).click();
    assert.ok((await response).ok());
    await page.waitForFunction(count => window.saveNotices > count, before);
    return JSON.parse(await readFile(file, 'utf8'));
  }

  const beforeTyping = requests.length;
  await selectText(flow, 'the witness');
  await page.keyboard.press('End');
  await page.keyboard.insertText('x');
  await button('Undo', flint).click();
  await equalText(text);
  assert.equal(await scry.count(), 0);
  assert.deepEqual(requests.slice(beforeTyping).filter(op => op.startsWith('knowledge-')), []);
  results.closedTyping = { insertedScalars: 1, knowledgeRequests: 0, contextualPanels: 0 };

  await openScry('he waited');
  await page.keyboard.press('Escape');
  await scry.waitFor({ state: 'hidden' });
  assert.ok(await flow.evaluate(node => document.activeElement === node));
  assert.deepEqual(await flow.evaluate(() => {
    const selection = getSelection();
    return { wording: selection.toString(), direction: selection.direction };
  }), { wording: 'he waited', direction: 'backward' });
  await openScry('he waited');
  await query.fill('Leonardo');
  const painter = scry.getByRole('button').filter({ hasText: 'Florentine painter and inventor' });
  await painter.waitFor();
  await scry.getByRole('button').filter({ hasText: 'Milanese archivist and witness' }).waitFor();
  await query.press('Enter');
  assert.equal(await button('Link').isDisabled(), true);
  await painter.click();
  assert.equal(await painter.getAttribute('aria-pressed'), 'true');
  assert.equal(writes.length, 0);
  assert.equal(references(JSON.parse(await readFile(file))).length, 0);
  if (confirmationFitOnly) await observeConfirmationFit('Link', 'existing-link.png');
  else if (artifacts) await page.screenshot({ path: join(artifacts, 'existing-link.png') });
  await button('Link').click();
  await notice.getByText('Passage linked to Leonardo', { exact: true }).waitFor();
  await equalText(text);
  results.existingLink = { detachedHomonyms: 2, search: 'Leonardo', source: 'he waited',
    chosen: fixture.entity.target, directedCancellation: true, explicitConfirmation: true };

  await beginCreation('the painter', 'Isabella of Mantua', 'Patron and correspondent');
  if (confirmationFitOnly) await observeConfirmationFit('Create and Link', 'create-and-link.png');
  else if (artifacts) await page.screenshot({ path: join(artifacts, 'create-and-link.png') });
  await button('Create and Link').click();
  await notice.getByText('Entity created and passage linked', { exact: true }).waitFor();
  const created = writes.at(-1).change.id;
  assert.equal(entity(created).description, 'Patron and correspondent');
  assert.equal(writes.at(-1).change.expected, null);
  if (confirmationFitOnly) {
    await equalText(text);
    const selection = await flow.evaluate(node => ({
      focused: document.activeElement === node, wording: getSelection().toString(),
      direction: getSelection().direction,
    }));
    assert.deepEqual(selection, { focused: true, wording: 'the painter', direction: 'backward' });
    assert.equal(writes.length, 1);
    assert.deepEqual(errors, []);
    results.affectedConfirmation = { explicitLink: true, explicitCreateAndLink: true,
      wordingPreserved: true, directedFocusRestored: true, entityWrites: writes.length, pageErrors: errors };
    if (artifacts) await writeFile(join(artifacts, 'confirmation-fit.json'), JSON.stringify({
      executable: process.env.SCRY_EXECUTABLE, browser: await browser.version(),
      viewportCssPixels: [1440, 950], ...results,
    }, null, 2) + '\n');
    console.log(JSON.stringify(results));
    break stockJourney;
  }
  const linked = references(await save());
  assert.deepEqual(linked.map(value => [value.phrase, value.target.id]), [
    ['he waited', fixture.entity.id], ['the painter', created],
  ]);
  await button('Undo', flint).click();
  assert.equal(entityCount('Isabella of Mantua'), 1);
  assert.deepEqual(references(await save()), linked.slice(0, 1));
  await button('Redo', flint).click();
  assert.deepEqual(references(await save()), linked);
  await button('Close tab', flint).click();
  await flow.waitFor({ state: 'hidden' });
  await fileButton.click();
  await flow.waitFor();
  await equalText(text);
  const reopened = await createResolver({ ...mediaServices(), storage: await localFolder(cabinet) }).open(filename);
  try {
    const native = reopened.semantics.properties(editionProperties.entityReference);
    assert.equal(native.length, linked.length);
    for (const [index, saved] of linked.entries()) {
      const property = native[index];
      assert.deepEqual({ ...property.value }, saved.target);
      const [segment] = property.segments;
      const wording = reopened.editor({ owner: reopened.owner, id: segment.block }).readRange(segment.anchor.start, segment.anchor.end);
      assert.equal(wording, saved.phrase);
    }
  } finally { reopened.close(); }
  results.createAndLink = { confirmed: created, nativeReferences: linked, preservedWording: true,
    undoKeptCanonicalEntity: true, redoRetainedMentionIdentity: true, manualSaveAndReopen: true };

  await beginCreation('the collector', 'Retained recipient', 'Created while the source becomes stale');
  const committed = intercept('hold');
  await button('Create and Link').click();
  const retired = await committed;
  assert.equal(entity(retired.id).name, 'Retained recipient');
  await page.keyboard.press('Escape');
  await scry.waitFor({ state: 'hidden' });
  await flow.press('End');
  await page.keyboard.insertText('!');
  assert.notEqual(await flow.textContent(), text);
  releaseHeldResponse();
  releaseHeldResponse = undefined;
  await button('Undo', flint).click();
  await equalText(text);
  await openScry('the donor');
  await scry.getByText(/Entity created · passage not linked · Retained recipient/).waitFor();
  assert.equal(writes.length, 2);
  await button('Use created Entity').click();
  await button('Link').click();
  await notice.getByText('Entity created and passage linked', { exact: true }).waitFor();
  const afterRetirement = references(await save());
  assert.deepEqual(afterRetirement.map(value => value.phrase), ['he waited', 'the painter', 'the donor']);
  assert.equal(afterRetirement[2].target.id, retired.id);
  assert.equal(entityCount('Retained recipient'), 1);
  results.sourceWithdrawal = { heldConfirmed: retired.id, stalePassage: 'the collector', staleMentions: 0,
    freshPassage: 'the donor', submissions: 1 };

  await beginCreation('the reader', 'Unacknowledged author', 'The ledger receives the operation');
  const losing = intercept('drop');
  await button('Create and Link').click();
  const unacknowledged = await losing;
  await scry.getByText(/Creation unconfirmed · Unacknowledged author/).waitFor();
  await page.keyboard.press('Escape');
  await scry.waitFor({ state: 'hidden' });
  await openScry('the witness');
  await button('Retry submitted creation').click();
  await button('Use created Entity').waitFor();
  assert.equal(entityCount('Unacknowledged author'), 1);
  assert.deepEqual(writes.at(-1).change, writes.at(-2).change);
  assert.equal(writes.at(-1).origin, writes.at(-2).origin);
  assert.deepEqual(references(JSON.parse(await readFile(file))), afterRetirement);
  await button('Use created Entity').click();
  await button('Link').click();
  await notice.getByText('Entity created and passage linked', { exact: true }).waitFor();
  const final = references(await save());
  assert.deepEqual(final.map(value => value.phrase), ['he waited', 'the painter', 'the donor', 'the witness']);
  assert.equal(final[3].target.id, unacknowledged.id);
  await equalText(text);
  assert.deepEqual(errors, []);
  results.lostAcknowledgement = { operationId: writes.at(-1).change.operationId, sameOriginalParticipation: true,
    canonicalEntity: unacknowledged.id, equivalentSubmissions: 2, canonicalRecords: 1, freshExplicitLink: true };
  results.observed = { executable: process.env.SCRY_EXECUTABLE, browser: await browser.version(),
    viewportCssPixels: [1440, 950],
    entityWrites: writes.length, entityWriteResponses: writes.map(value => value.response), pageErrors: errors };
  if (artifacts) await writeFile(join(artifacts, 'browser.json'), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify(results));
} catch (error) {
  if (page) {
    console.error('Stock witness stopped:', await page.locator('body').innerText().catch(() => 'unavailable'));
  }
  throw error;
} finally {
  releaseHeldResponse?.();
  await browser?.close();
  if (server && server.exitCode === null && server.signalCode === null) {
    const stopped = once(server, 'exit');
    server.kill();
    await stopped;
  }
  database?.close();
  await rm(scratch, { recursive: true, force: true });
}
