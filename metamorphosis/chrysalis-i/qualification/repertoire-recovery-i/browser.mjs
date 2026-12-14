/** Two stock Desktop journeys on disposable byte-identical copies of the approved
 * Masque specimens. The fixture exercises load and unavailable outcomes without
 * fetching the remote image from its publisher. Native file assertions read actual Cabinet output.
 *
 * Glossary
 * [Adoption](../../../ontology/glossary.md#concept-adoption) — verified new native file from an explicitly selected source.
 * [Qualification](../../../ontology/glossary.md#term-qualification) — evidence scoped to the executable exercised.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import { copyFile, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const root = await mkdtemp(path.join(tmpdir(), 'mutable-masque-'));
const cabinet = path.join(root, 'Cabinet');
const source = new URL('../../../../vaults/imported/documents/', import.meta.url);
const tabbed = ['Tabbed.ink', 'edgar-allan-poe/masque-of-the-red-death-%5B1c48f303%5D.ink',
  '2b8f2d68e44165080060c27f8f1e6c5b886d2f450c3710dc2b6c6c6188d508bd'];
const linear = ['Linear.ink', 'misc/poe_masque-of-the-red-death.ink',
  'fd53ec2dccd36089a7c05705bd3d8446f1953a9959160cd555fbc54849f54879'];
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const load = async filename => JSON.parse(await readFile(path.join(cabinet, filename), 'utf8'));
let server;
let browser;
const observations = {};
const errors = [];

async function startStock() {
  const entry = fileURLToPath(new URL('../../mutable/server.mjs', import.meta.url));
  server = spawn(process.execPath, ['--experimental-strip-types', entry, '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(root, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: server.stdout });
  const [listening] = await once(lines, 'line');
  lines.close();
  return listening.match(/http:\/\/\S+/)[0];
}

async function stopStock() {
  if (!server || server.exitCode !== null || server.signalCode !== null) return;
  const ended = once(server, 'exit');
  server.kill();
  await ended;
}

/** Assert data not intentionally edited by the journey, including local identity,
 * ordered memberships, scalar coordinates and original authored Property payloads. */
function traceInitialOwnership(legacy, native) {
  const blocks = new Map(native.blocks.map(block => [block.id, block]));
  const headers = new Map(native.standoff.map(header => [header.id, header]));
  assert.equal(native.owner, legacy.resourceId);
  assert.equal(blocks.size, legacy.document.blocks.length);
  for (const original of legacy.document.blocks) {
    const converted = blocks.get(original.id);
    assert.ok(converted);
    assert.deepEqual(native.relations.filter(edge => edge.subject === original.id)
      .sort((left, right) => left.order - right.order)
      .map(edge => [edge.id, edge.object.id]), (original.children ?? [])
      .map(edge => [edge.placementId, edge.target.blockId]));
    if (original.inline) assert.equal(converted.data.text, original.inline.map(atom => atom.text).join(''));
    for (const mark of original.properties.standoffProperties ?? []) {
      const header = headers.get(mark.id);
      assert.equal(header.value, mark.value ?? null);
      assert.equal(header.segments[0].block, original.id);
      assert.deepEqual(header.segments[0].anchor, { kind: 'range', start: mark.start, end: mark.end + 1 });
      if (mark.metadata) assert.deepEqual(header.meta.authored.metadata, mark.metadata);
    }
    for (const property of original.properties.blockProperties ?? [])
      assert.deepEqual(converted.properties.find(item => item.id === property.id)?.meta.source, property);
  }
}

function flintOf(page) {
  return page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Flint$/ }) }).first();
}
const button = (scope, label) => scope.getByRole('button', { name: label, exact: true });
const cabinetFile = (flint, name) => flint.locator(`.tree button[title="${name}"]`);
async function saveNative(page, flint, name) {
  const response = page.waitForResponse(response => response.url().endsWith('/file') &&
    response.request().postDataJSON()?.op === 'replace');
  await button(flint, 'Save').click();
  assert.equal((await response).status(), 200);
  await page.getByText('Saved ' + name, { exact: true }).first().waitFor();
  return load(name);
}

/** Find a live editor by its exact persistent Block and append one typed string.
 * The test can then distinguish Undo and Redo from the acknowledged Save. */
async function typeInBlock(page, flint, id, text) {
  const flow = flint.locator(`.folio:visible [data-block="${id}"] .flow[contenteditable]`);
  await flow.focus();
  await flow.evaluate(element => {
    const range = element.ownerDocument.createRange();
    range.selectNodeContents(element);
    range.collapse(false);
    const selection = element.ownerDocument.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  });
  await page.keyboard.insertText(text);
}

async function authoring(flint) {
  const panel = flint.locator('details').filter({ has: flint.page().getByText('Ink authoring', { exact: true }) });
  if (await panel.getAttribute('open') === null)
    await panel.locator('summary').click();
  await panel.getByLabel('Ink Block', { exact: true }).waitFor().catch(async error => {
    console.error('Ink panel state', await panel.evaluate(element => [element.open, element.querySelector('output').textContent, element.querySelector('select')?.labels[0]?.textContent.slice(0, 40)]));
    throw error;
  });
  return panel;
}
async function choose(panel, target) {
  await panel.getByLabel('Ink Block', { exact: true }).selectOption(target);
}
async function insert(panel, type, url) {
  await panel.getByLabel('New Block type').selectOption({ label: type });
  if (url) await panel.getByLabel('New image URL', { exact: true }).fill(url);
  await button(panel, 'Insert Block').click();
  assert.equal(await panel.locator('output').textContent(), 'Ink edit applied');
}

try {
  await mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  for (const [filename, locator, expected] of [tabbed, linear]) {
    const original = new URL(locator, source);
    assert.equal(digest(await readFile(original)), expected);
    await copyFile(original, path.join(cabinet, filename));
  }
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  for (const [filename, , fingerprint] of [tabbed, linear]) {
    const nativeName = filename.replace('.ink', '.chrysalis.ink');
    const legacy = await load(filename);
    const address = await startStock();
    const page = await browser.newPage({ viewport: { width: 1620, height: 1050 } });
    page.setDefaultTimeout(10000);
    page.on('pageerror', error => errors.push(error.message));
    const imageRequests = [];
    await page.route(/^https?:\/\/upload\.wikimedia\.org\//, route => {
      imageRequests.push(route.request().url());
      if (!route.request().url().includes('/wikipedia/')) return route.abort();
      return route.fulfill({ contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="black"/></svg>' });
    });
    const initial = await page.goto(address);
    const policy = initial.headers()['content-security-policy'];
    assert.match(policy, /(?:^|; )img-src 'self' http: https:(?:;|$)/);
    assert.match(policy, /(?:^|; )script-src 'self' 'unsafe-eval'(?:;|$)/);
    const flint = flintOf(page);
    const originalButton = cabinetFile(flint, filename);
    await originalButton.click();
    await flint.getByText(/Working copy/).first().waitFor();
    if (filename === tabbed[0]) {
      await flint.getByRole('tab', { name: 'Wikipedia' }).waitFor();
      assert.equal(await flint.getByRole('tab', { name: 'Wikipedia' }).getAttribute('aria-selected'), 'true');
      await flint.locator('.folio:visible figure[data-ink-block="ink/image@1"] img').first().waitFor();
      assert.equal(await flint.locator('.folio:visible figure[data-ink-block="ink/image@1"] img').first()
        .evaluate(image => image.naturalWidth), 8);
      assert.ok(imageRequests.some(url => url.includes('/wikipedia/')));
      await flint.getByText(/Initialis settings retained/).first().waitFor();
      await flint.getByRole('tab', { name: 'Default' }).click();
      assert.equal(await flint.getByRole('tab', { name: 'Default' }).getAttribute('aria-selected'), 'true');
    }
    await button(flint, 'Copy to Cabinet').click();
    await button(page.getByRole('dialog'), 'Continue').click();
    await page.getByText('Verified Cabinet copy · ' + nativeName, { exact: true }).first().waitFor().catch(async error => {
      console.error('Adoption status', await page.locator('#status, [role=status], .tabbar button, dialog label').allTextContents());
      throw error;
    });
    const converted = await load(nativeName);
    traceInitialOwnership(legacy, converted);
    assert.equal(digest(await readFile(path.join(cabinet, filename))), fingerprint);
    const oldText = filename === tabbed[0]
      ? legacy.document.blocks.find(block => block.id === '09e0fe09-a956-407d-a25c-70f99294ae79')
      : legacy.document.blocks.find(block => block.inline?.[0]?.text?.length > 2);
    if (filename === tabbed[0]) await flint.getByRole('tab', { name: 'Wikipedia' }).click();
    const suffix = ' [qualified edit]';
    await typeInBlock(page, flint, oldText.id, suffix);
    await button(flint, 'Undo').click();
    await button(flint, 'Redo').click();

    const panel = await authoring(flint);
    await choose(panel, converted.root);
    if (filename === tabbed[0]) {
      await insert(panel, 'Container');
      await insert(panel, 'Tab row');
      await insert(panel, 'Grid');
      await insert(panel, 'Image', 'https://upload.wikimedia.org/mutable-repertoire-missing.png');
    } else {
      await insert(panel, 'Text');
    }
    let saved = await saveNative(page, flint, nativeName);
    assert.match(saved.blocks.find(block => block.id === oldText.id).data.text, /\[qualified edit\]/);
    const originalIds = new Set(converted.blocks.map(block => block.id));
    const added = saved.blocks.filter(block => !originalIds.has(block.id));
    assert.ok(added.length);
    if (filename === tabbed[0]) {
      const newTab = added.find(block => block.type === 'ink/tab@1');
      const row = added.find(block => block.type === 'ink/grid-row@1');
      const grid = added.find(block => block.type === 'ink/grid@1');
      const createdImage = added.find(block => block.type === 'ink/image@1');
      const newTabs = added.find(block => block.type === 'ink/tab-row@1');
      await choose(panel, row.id);
      await insert(panel, 'Grid cell');
      await choose(panel, grid.id);
      await insert(panel, 'Grid row');
      await choose(panel, newTab.id);
      await insert(panel, 'Page');
      await choose(panel, newTabs.id);
      await insert(panel, 'Tab');
      await choose(panel, saved.root);
      await insert(panel, 'Grid');
      await insert(panel, 'Tab row');
      await insert(panel, 'Image', 'http://upload.wikimedia.org/not-loaded-tombstone.png');
      const expanded = await saveNative(page, flint, nativeName);
      const secondGroup = expanded.blocks.filter(block => !saved.blocks.some(previous => previous.id === block.id));
      for (const type of ['ink/tab@1', 'ink/grid@1', 'ink/grid-row@1', 'ink/grid-cell@1', 'ink/page@1', 'ink/tab-row@1', 'ink/image@1']) {
        const options = await panel.getByLabel('Ink Block', { exact: true }).locator('option').evaluateAll(nodes => nodes.map(node => node.value));
        const extra = secondGroup.find(block => block.type === type && options.includes(block.id));
        assert.ok(extra, `new ${type} remains an independent deletable member`);
        await choose(panel, extra.id);
        await button(panel, 'Delete Block and owned content').click();
        assert.equal(await panel.locator('output').textContent(), 'Ink edit applied');
      }
      await choose(panel, createdImage.id);
      await panel.getByLabel('Image source', { exact: true }).fill('http://upload.wikimedia.org/another-unavailable.png');
      const missingRequests = () => imageRequests.filter(url => url.endsWith('/another-unavailable.png')).length;
      const beforeMissing = missingRequests();
      await button(panel, 'Apply image source').click();
      const missing = flint.locator('figure').filter({ hasText: 'another-unavailable' });
      await flint.getByText(/Image unavailable.*another-unavailable/).waitFor();
      assert.equal(await missing.locator('img').getAttribute('src'), 'http://upload.wikimedia.org/another-unavailable.png');
      assert.equal(missingRequests(), beforeMissing + 1);
      await choose(panel, newTab.id);
      await panel.getByLabel('Tab label').fill('New section');
      await panel.getByLabel('Open this tab by default').check();
      await button(panel, 'Apply tab settings').click();
      const cell = added.find(block => block.type === 'ink/grid-cell@1');
      await choose(panel, cell.id);
      await panel.getByLabel('Cell width', { exact: true }).fill('47%');
      await button(panel, 'Apply cell width').click();
      await flint.getByRole('tab', { name: 'New section' }).click();
    }
    await choose(panel, oldText.id);
    await panel.getByLabel('Heading size', { exact: true }).fill('h3');
    await button(panel, 'Apply heading size').click();
    const latest = added.find(block => block.type === (filename === tabbed[0] ? 'core/container@1' : 'core/text@1'));
    if (filename === linear[0]) {
      const flow = flint.locator(`.folio:visible [data-block="${oldText.id}"] .flow[contenteditable]`);
      await flow.focus();
      await flow.evaluate(element => {
        const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const text = walker.nextNode();
        const range = element.ownerDocument.createRange();
        range.setStart(text, 0);
        range.setEnd(text, 1);
        element.ownerDocument.getSelection().removeAllRanges();
        element.ownerDocument.getSelection().addRange(range);
      });
      await panel.getByLabel('New range mark').selectOption({ label: 'Foreground colour' });
      await button(panel, 'Mark selected text').click();
      assert.equal(await panel.locator('output').textContent(), 'Ink edit applied');
      await flow.locator('span[style*="color: red"]').first().waitFor();
      const marks = panel.getByLabel('Existing range mark');
      const foreground = await marks.locator('option').filter({ hasText: /^Foreground colour / }).getAttribute('value');
      await marks.selectOption(foreground);
      await panel.getByLabel('Foreground', { exact: true }).fill('blue');
      await button(panel, 'Apply foreground to mark').click();
      await flow.locator('span[style*="color: blue"]').first().waitFor();
      assert.equal(await panel.getByLabel('Existing range mark').inputValue(), foreground);
      await button(panel, 'Remove range mark').click();
      await flow.locator('span[style*="color: blue"]').waitFor({ state: 'detached' });
      for (const label of ['Italic', 'Source highlight']) {
        const existing = panel.getByLabel('Existing range mark').locator('option');
        const before = await existing.evaluateAll(nodes => nodes.map(node => node.value));
        await flow.focus();
        await page.keyboard.press('Home');
        await page.keyboard.press('Shift+ArrowRight');
        await panel.getByLabel('New range mark').selectOption({ label });
        await button(panel, 'Mark selected text').click();
        assert.equal(await panel.locator('output').textContent(), 'Ink edit applied');
        const after = await existing.evaluateAll(nodes => nodes.map(node => node.value));
        const added = after.filter(value => !before.includes(value));
        assert.equal(added.length, 1);
        await panel.getByLabel('Existing range mark').selectOption(added[0]);
        await button(panel, 'Remove range mark').click();
        assert.deepEqual(await existing.evaluateAll(nodes => nodes.map(node => node.value)), before);
      }
    }
    await choose(panel, latest.id);
    await button(panel, 'Delete Block and owned content').click();
    assert.equal(await panel.locator('output').textContent(), 'Ink edit applied');
    saved = await saveNative(page, flint, nativeName);
    assert.deepEqual(saved.standoff.map(mark => mark.id).sort(), converted.standoff.map(mark => mark.id).sort());
    assert.ok(!saved.blocks.some(block => block.id === latest.id));
    assert.ok(saved.blocks.find(block => block.id === oldText.id).properties.some(
      property => property.type === 'ink/heading-size@1' && property.value === 'h3'));
    await button(flint, 'Close tab').click();
    await page.close();
    await stopStock();

    const restarted = await startStock();
    const reopened = await browser.newPage({ viewport: { width: 1620, height: 1050 } });
    reopened.on('pageerror', error => errors.push(error.message));
    await reopened.route(/^https?:\/\/upload\.wikimedia\.org\//, route => route.abort());
    await reopened.goto(restarted);
    await cabinetFile(flintOf(reopened), nativeName).click();
    await flintOf(reopened).locator('.folio:visible .flow').first().waitFor();
    if (filename === tabbed[0]) {
      await flintOf(reopened).getByRole('tab', { name: 'New section' }).waitFor();
      assert.equal(await flintOf(reopened).getByRole('tab', { name: 'New section' }).getAttribute('aria-selected'), 'true');
    }
    assert.deepEqual(await load(nativeName), saved);
    assert.equal(digest(await readFile(path.join(cabinet, filename))), fingerprint);
    observations[filename] = { owner: saved.owner, convertedBlocks: converted.blocks.length,
      convertedMarks: converted.standoff.length, created: added.length, removed: latest.type,
      nativeSaveAndColdReload: true, sourceUnchanged: true,
      ...(filename === tabbed[0]
        ? { remoteImageOutcomes: ['HTTPS rendered on mount with fixture bytes', 'HTTP loaded on locator change and disclosed as unavailable'], authoredTabDefault: true }
        : { rangeForeground: ['created', 'changed', 'removed'], italicAndHighlight: ['created', 'removed'] }) };
    await reopened.close();
    await stopStock();
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ browser: browser.version(), observations, errors }, null, 2));
} finally {
  await browser?.close();
  await stopStock();
  await rm(root, { force: true, recursive: true });
}
