/** Qualify the two stock menu consumers and admitted contextual authoring against
 * disposable native Document and Knowledge records in the same Cabinet.
 *
 * Glossary
 * [Qualification](../../../ontology/glossary.md#term-qualification) — evidence from the actual stock Desktop.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — the mounted source that owns the captured input.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { createResolver } from '../../application/index.mjs';
import { localFolder } from '../../host/folder.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { inkAddNote, inkInsert } from '../../extensions/ink-repertoire-commands.mts';
import { inkBlocks, inkMarks, inkNoteEdges } from '../../extensions/ink-repertoire.mts';
import { editionProperties } from '../../media/vocabulary.mjs';
import { qualifyIndependentPalette, readPaletteControls } from './palette-browser.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const root = await mkdtemp(path.join(tmpdir(), 'mutable-context-menu-'));
const cabinet = path.join(root, 'Cabinet');
const filename = 'Context.ink';
const button = (scope, name) => scope.getByRole('button', { name, exact: true });
let server, browser;

/** Count calls at the two existing demand boundaries in the disposable browser
 * response only. The stock source and bundle on disk receive no probe hook. */
async function installContextWorkProbe(page) {
  await page.addInitScript(() => { globalThis.__cmiWork = { discoveries: 0, palettePreparations: 0 }; });
  await page.route('**/app.js', async route => {
    const response = await route.fetch();
    let body = await response.text();
    for (const [signature, count] of [
      ['function discoverContextControls(invocation) {', 'discoveries'],
      ['function prepareFlintTextPalette() {', 'palettePreparations'],
    ]) {
      assert.equal(body.split(signature).length, 2, signature);
      body = body.replace(signature, signature + `globalThis.__cmiWork.${count}++;`);
    }
    await route.fulfill({ response, body });
  });
}

/** Seed an exact linked note and its independent peer through the public writer. A real
 * local Knowledge reader subsequently resolves the distinct record identities. */
async function writeFixtures() {
  const storage = await localFolder(cabinet);
  const resolver = createResolver({ ...mediaServices(), storage });
  const lease = await resolver.create(filename, { text: 'Peer passage.' });
  const source = lease.first;
  const dispatch = (target, key, args) => lease.dispatch(target, key, args, { epoch: lease.epoch, revision: lease.revision });
  dispatch(lease.root, inkInsert, { type: inkBlocks.page });
  const page = lease.targets(lease.root, 'content').find(ref => lease.type(ref) === inkBlocks.page);
  const [role] = inkNoteEdges;
  dispatch(page, inkAddNote, { role });
  dispatch(page, inkAddNote, { role });
  const [note, peer] = lease.targets(lease.targets(page, role)[0], 'content');
  for (const [ref, value] of [[note, 'Ordinary note.'], [peer, 'Peer note.']])
    lease.editor(ref).dispatch({ kind: 'replace', start: 0, end: 0, text: value }, lease.revision);
  const [pageSource] = lease.targets(page, 'content');
  lease.editor(pageSource).dispatch({ kind: 'replace', start: 0, end: 0, text: 'Source point stays.' }, lease.revision);
  lease.semantics.dispatch({ kind: 'createProperty', type: inkMarks.note,
    owner: { kind: 'block', block: pageSource.id }, value: note.id,
    segments: [{ block: pageSource.id, anchor: { kind: 'point', at: 0, affinity: 'after' } }],
  }, lease.revision);
  await lease.save();
  lease.close();
  const graph = openCabinetKnowledge(cabinet);
  let target;
  try {
    const actor = { id: crypto.randomUUID(), name: 'Fixture writer', createdUtc: new Date().toISOString() };
    for (const name of ['Exact Knowledge record', 'Other Knowledge record']) {
      const { record } = graph.write({ id: crypto.randomUUID(), operationId: crypto.randomUUID(), expected: null,
        fields: { name, type: 'Concept' } }, () => {}, { actor, check() {}, checkOrigin() {} });
      if (!target) target = record;
    }
    graph.deliverAudit();
  } finally { graph.close(); }
  return { source, pageSource, note, peer, target };
}

try {
  const fixture = await writeFixtures();
  server = spawn(process.execPath, ['--experimental-strip-types',
    fileURLToPath(new URL('../../mutable/server.mjs', import.meta.url)), '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(root, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const output = createInterface({ input: server.stdout });
  const [line] = await once(output, 'line');
  output.close();
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1540, height: 1050 } });
  page.setDefaultTimeout(7500);
  const errors = [];
  if (process.env.CMI_DISCOVERY_PROBE === '1') await installContextWorkProbe(page);
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(line.match(/http:\/\/\S+/)[0]);
  const pane = title => page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: new RegExp('^' + title + '$', 'i') }) }).first();
  const flint = pane('Flint');
  const file = flint.locator('.tree button').filter({ hasText: filename });
  const flow = ref => flint.locator(`.folio:visible [data-block="${ref.id}"] .flow`).first();
  const menu = page.getByRole('menu', { name: 'Context menu', exact: true });
  const menuItem = name => menu.getByRole('menuitem', { name, exact: true });
  const palette = page.getByRole('menu', { name: 'Palette', exact: true });
  await file.click();
  await flow(fixture.source).waitFor();
  const passage = flow(fixture.source);
  const pagePassage = flow(fixture.pageSource);
  const cardex = pane('Cardex');
  const draft = name => page.getByRole('dialog', { name, exact: true });
  const artifacts = process.env.CMI_ARTIFACTS;
  const latestFile = () => readFile(path.join(cabinet, filename), 'utf8');
  const fixtureBytes = await latestFile();

  /** Count actual input-period DOM events attributed to menu presentation and an
   * unrelated view. The optional discovery count comes from a disposable build. */
  async function measureClosedMenuTyping() {
    await button(page.locator('#launcher'), 'Cardex').click();
    await cardex.locator('.record-row').first().waitFor();
    await passage.focus();
    await page.keyboard.press('End');
    const transport = [];
    const countTransport = request => { if (new URL(request.url()).pathname === '/file') transport.push(request.url()); };
    const start = await cardex.locator('.records').evaluateHandle(rows => {
      let rowMutations = 0, mounts = 0, measures = 0, registrations = 0, paletteMounts = 0;
      const observeRows = new MutationObserver(records => { rowMutations += records.length; });
      const observeMenus = new MutationObserver(records => {
        for (const record of records) for (const node of record.addedNodes)
          if (node instanceof Element) {
            if (node.matches('.context-menu-root')) mounts++;
            if (node.matches('.context-menu[aria-label="Palette"]')) paletteMounts++;
          }
      });
      observeRows.observe(rows, { subtree: true, childList: true, attributes: true, characterData: true });
      observeMenus.observe(document.body, { childList: true, subtree: true });
      const rectangle = Element.prototype.getBoundingClientRect;
      const listen = EventTarget.prototype.addEventListener;
      Element.prototype.getBoundingClientRect = function () {
        if (this.matches('.context-menu, .context-menu-root')) measures++;
        return rectangle.call(this);
      };
      EventTarget.prototype.addEventListener = function (...args) {
        if (this instanceof Element && this.closest('.context-menu-root')) registrations++;
        return listen.apply(this, args);
      };
      const before = { ...globalThis.__cmiWork };
      return async () => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        observeRows.disconnect(); observeMenus.disconnect();
        Element.prototype.getBoundingClientRect = rectangle;
        EventTarget.prototype.addEventListener = listen;
        const work = { rowMutations, mounts, measures, registrations, paletteMounts };
        for (const [key, count] of Object.entries(before)) work[key] = globalThis.__cmiWork[key] - count;
        return work;
      };
    });
    page.on('request', countTransport);
    await page.keyboard.insertText('x');
    assert.equal(await passage.textContent(), 'Peer passage.x');
    const work = { ...await start.evaluate(read => read()), fileRequests: transport.length };
    page.off('request', countTransport);
    await start.dispose();
    assert.ok(Object.values(work).every(value => value === 0));
    await button(flint, 'Undo').click();
    return work;
  }

  // Run the same observer and fixture against the unmodified Classic build.
  const typingWork = await measureClosedMenuTyping();
  if (process.env.CMI_BASELINE === '1') {
    console.log(JSON.stringify({ baseline: true, browser: browser.version(), typingWork, errors }));
  } else {
    const row = cardex.locator('.record-row').filter({ hasText: fixture.target.name });
    const priorDiscovery = await page.evaluate(() => globalThis.__cmiWork?.discoveries);
    await row.focus();
    await page.keyboard.press('Shift+F10');
    await menuItem('Inspect record').waitFor();
    assert.deepEqual(await menu.getByRole('menuitem').allTextContents(), ['Inspect record']);
    assert.equal(await page.evaluate(() => globalThis.__cmiWork?.discoveries), priorDiscovery);
    await page.keyboard.press('Escape');
    assert.ok(await row.evaluate(element => element === document.activeElement));
    await row.click({ button: 'right' });
    await menuItem('Inspect record').click();
    await cardex.locator('.record-form').getByText(fixture.target.id, { exact: true }).waitFor();
    await row.click({ button: 'right' });
    await cardex.getByPlaceholder('Search records').click();
    assert.equal(await menu.count(), 0);
    assert.ok(await cardex.getByPlaceholder('Search records').evaluate(element => element === document.activeElement));

    const selectText = async scope => {
      await scope.focus();
      await page.keyboard.press('Home');
      await page.keyboard.press('Shift+End');
    };
    await passage.click({ button: 'right' });
    await menuItem('Delete Ink Block').waitFor();
    assert.deepEqual(await menu.getByRole('menuitem').allTextContents(), ['Delete Ink Block']);
    await page.keyboard.press('Escape');
    const priorPreparations = await page.evaluate(() => globalThis.__cmiWork?.palettePreparations);
    await selectText(passage);
    await page.keyboard.press('Shift+F10');
    const opener = menuItem('Palette');
    await opener.waitFor();
    assert.equal(await opener.getAttribute('data-context-control'), 'ink/text-palette');
    await menuItem('Reference URL…').waitFor();
    await menuItem('Insert').waitFor();
    assert.equal(await page.evaluate(() => globalThis.__cmiWork?.palettePreparations), priorPreparations);
    await opener.focus();
    await page.keyboard.press('ArrowRight');
    const bold = palette.getByRole('menuitemcheckbox', { name: 'Bold' });
    await bold.waitFor();
    const preparationsAfterReveal = await page.evaluate(() => globalThis.__cmiWork?.palettePreparations);
    const palettePreparationsOnReveal = preparationsAfterReveal === undefined ? undefined : preparationsAfterReveal - priorPreparations;
    if (palettePreparationsOnReveal !== undefined) assert.equal(palettePreparationsOnReveal, 1);
    assert.equal(await palette.count(), 1);
    const stockControls = await readPaletteControls(palette, 'aria-checked');
    assert.deepEqual(stockControls.map(row => [row.id, row.actions.map(action => action.id)]), [
      ['ink/text-formatting', ['ink/format-bold', 'ink/format-italic', 'ink/format-underline']],
      ['ink/alignment', ['ink/align-left', 'ink/align-center', 'ink/align-right']],
    ]);
    assert.deepEqual(await flint.getByRole('group', { name: 'Formatting' }).getByRole('button').evaluateAll(nodes =>
      nodes.map(node => node.getAttribute('aria-label'))), ['Bold', 'Italic', 'Underline']);
    await menuItem('Delete Ink Block').waitFor();
    if (artifacts) { await mkdir(artifacts, { recursive: true }); await page.screenshot({ path: path.join(artifacts, 'palette-stock.png') }); }
    await page.keyboard.press('Escape');
    await palette.waitFor({ state: 'detached' });
    assert.ok(await opener.evaluate(element => element === document.activeElement));
    await page.keyboard.press('ArrowRight');
    await bold.click();
    const boldText = passage.locator('b, strong, [style*="bold"]').first();
    await boldText.waitFor();
    await palette.waitFor({ state: 'detached' });
    assert.ok(await passage.evaluate(element => element === document.activeElement));
    assert.equal(await pagePassage.locator('[style*="bold"], b, strong').count(), 0);
    await button(flint, 'Undo').click();
    await boldText.waitFor({ state: 'detached' });
    await button(flint, 'Redo').click();
    await boldText.waitFor();

    // The embedded toolbar still uses the same formatting operation directly.
    await selectText(passage);
    await button(flint.getByRole('group', { name: 'Formatting' }), 'Bold').click();
    await boldText.waitFor({ state: 'detached' });
    await button(flint, 'Undo').click();
    await boldText.waitFor();

    const beforeDraft = await latestFile();
    const openUrl = async () => {
      await selectText(passage);
      await page.keyboard.press('Shift+F10');
      await menuItem('Reference URL…').click();
      await draft('Reference URL…').getByRole('textbox', { name: 'URL' }).waitFor();
    };
    await openUrl();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.imeSetComposition', { text: '試', selectionStart: 1, selectionEnd: 1 });
    await draft('Reference URL…').waitFor();
    await cdp.send('Input.imeSetComposition', { text: '', selectionStart: 0, selectionEnd: 0 });
    await cdp.detach();
    await page.keyboard.press('Escape');
    assert.ok(await menuItem('Reference URL…').evaluate(element => element === document.activeElement));
    await page.keyboard.press('Escape');
    assert.equal(await latestFile(), beforeDraft);
    assert.match(await flint.locator('.tabbar .current').textContent(), /•/);

    await openUrl();
    await draft('Reference URL…').getByRole('textbox', { name: 'URL' }).fill('https://example.org/captured');
    await button(draft('Reference URL…'), 'Apply').click();
    await menu.waitFor({ state: 'detached' });
    await openUrl();
    await draft('Reference URL…').getByRole('textbox', { name: 'URL' }).fill('https://example.org/stale');
    // A programmatic action through the existing Undo route advances the owner
    // while the contextual native field retains physical focus.
    await button(flint, 'Undo').evaluate(control => control.click());
    await button(draft('Reference URL…'), 'Apply').click();
    await draft('Reference URL…').getByRole('status').filter({ hasText: 'Source changed' }).waitFor();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await button(flint, 'Redo').click();

    await pagePassage.focus();
    await page.keyboard.press('End');
    await page.keyboard.press('Shift+F10');
    await menuItem('Link existing note…').click();
    await draft('Link existing note…').getByRole('combobox', { name: 'Note' }).selectOption(fixture.peer.id);
    await draft('Link existing note…').getByRole('combobox', { name: 'Affinity' }).selectOption('before');
    await button(draft('Link existing note…'), 'Apply').click();
    await menu.waitFor({ state: 'detached' });

    const openComposer = async name => {
      await passage.focus();
      await page.keyboard.press('Shift+F10');
      await menuItem('Insert').focus();
      await page.keyboard.press('ArrowRight');
      await page.getByRole('menu', { name: 'Insert', exact: true }).getByRole('menuitem', { name, exact: true }).click();
    };
    await openComposer('Grid…');
    await button(draft('Grid…'), 'Rows 2, columns 3').click();
    await button(draft('Grid…'), 'Insert Grid').click();
    const grids = flint.locator('[data-ink-block="ink/grid@1"]');
    await grids.waitFor();
    await button(flint, 'Undo').click();
    await grids.waitFor({ state: 'detached' });
    await button(flint, 'Redo').click();
    await grids.waitFor();
    await openComposer('Tabs…');
    await draft('Tabs…').getByRole('textbox', { name: 'Tab 1' }).fill('Evidence');
    await button(draft('Tabs…'), 'Create tabs').click();
    await flint.getByRole('tab', { name: 'Evidence', exact: true }).waitFor();
    await button(flint, 'Undo').click();
    await flint.getByRole('tab', { name: 'Evidence', exact: true }).waitFor({ state: 'detached' });
    await button(flint, 'Redo').click();
    await flint.getByRole('tab', { name: 'Evidence', exact: true }).waitFor();

    const replacement = page.waitForResponse(response => response.url().endsWith('/file') && response.request().postDataJSON()?.op === 'replace');
    await button(flint, 'Save').click();
    assert.equal((await replacement).status(), 200);
    const saved = JSON.parse(await latestFile());
    const boldMarks = saved.standoff.filter(mark => mark.type === editionProperties.bold);
    assert.equal(boldMarks.length, 1);
    assert.deepEqual(boldMarks[0].segments.map(({ block, anchor }) => [block, anchor]),
      [[fixture.source.id, { kind: 'range', start: 0, end: Array.from('Peer passage.').length }]]);
    const link = saved.standoff.find(mark => mark.value === 'https://example.org/captured');
    assert.equal(link.segments[0].block, fixture.source.id);
    assert.equal(saved.standoff.find(mark => mark.type === inkMarks.note && mark.value === fixture.peer.id).segments[0].anchor.affinity, 'before');
    await page.reload();
    await flint.getByRole('tab', { name: 'Evidence', exact: true }).waitFor();
    await boldText.waitFor();
    assert.equal(await pagePassage.locator('[style*="bold"], b, strong').count(), 0);
    const constrained = { width: 620, height: 610 };
    await page.setViewportSize(constrained);
    await flint.evaluate(node => { node.style.left = '54px'; node.style.top = '8px'; node.style.width = '500px'; node.style.height = '465px'; });
    await openComposer('Grid…');
    const bounds = await draft('Grid…').boundingBox();
    assert.ok(bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= constrained.width && bounds.y + bounds.height <= constrained.height);
    assert.equal(await menu.isVisible(), false);
    if (artifacts) await page.screenshot({ path: path.join(artifacts, 'context-menu-constrained.png') });
    await button(flint, 'Close tab').evaluate(control => control.click());
    await draft('Grid…').waitFor({ state: 'detached' });
    await menu.waitFor({ state: 'detached' });
    await cardex.locator('.record-row').first().waitFor({ state: 'attached' });
    assert.deepEqual(errors, []);
    const independent = await qualifyIndependentPalette(browser, {
      bytes: fixtureBytes, sourceRef: fixture.source, peerRef: fixture.pageSource, filename,
    }, stockControls, artifacts);
    console.log(JSON.stringify({ browser: browser.version(), explicitCardex: true, hybridFlint: true, nativeIme: true,
      exactBoldAndUrl: true, staleCaptureRefused: true, sourceRetirement: true, existingNoteAffinity: true,
      gridAndTabsHistory: true, manualSaveAndReopen: true, paletteBackFocus: true, palettePreparationsOnReveal,
      paletteMountsOnReveal: 1, stockControls, savedPaletteMark: boldMarks[0], independent, typingWork, errors }, null, 2));
  }
} finally {
  await browser?.close();
  if (server && server.exitCode === null && server.signalCode === null) {
    const exited = once(server, 'exit');
    server.kill();
    await exited;
  }
  await rm(root, { recursive: true, force: true });
}
