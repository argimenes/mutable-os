/** Exercise the exact Vincent Price Document in stock Ink and preserve the
 * original bytes. Browser routes stand in for external image/player publishers.
 *
 * Glossary
 * [Adoption](../../../ontology/glossary.md#concept-adoption) — Verified publication of the native Cabinet file.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — One presentation with its own Surface selection.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { copyFile, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const root = await mkdtemp(path.join(tmpdir(), 'mutable-vincent-'));
const cabinet = path.join(root, 'Cabinet');
const originFile = new URL('../../../../vaults/imported/documents/misc/Vincent%20Price/vincent-price.mutable.json', import.meta.url);
const sourceName = 'Vincent.mutable.json';
const nativeName = 'Vincent.mutable.chrysalis.ink';
const fingerprint = 'ff9f3b54465a346d46583ead2e482970dd974f9ac7d51612429bd77da02177f9';
const authoredUrl = 'https://www.youtube.com/watch?v=ZzyYzK94UU4';
const playerId = 'a4833d4a-7a4b-48db-8d4a-dfdf0fc9da48';
const surfaceId = '67d1420e-ef99-436a-b579-3dda2aaf8e6f';
const frontId = '23046ad0-6d84-46ef-aba7-a5b606b18bc6';
const backTextId = '3f8ef097-d41f-4149-9150-c58a36939784';
const pageId = '60a29db7-e95c-4323-acc8-e153d9711b5a';
const taskId = '8bb33c3e-ae86-4673-ba25-c14a2e14d1e8';
const passageId = 'f05fa895-964c-4437-8d2d-99055373a27e';
const retainedId = 'cca46eb4-3110-4d05-8ec9-edf6541946e0';
const errors = [];
const embeds = [];
let server, browser, page;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const file = name => path.join(cabinet, name);
const parse = async name => JSON.parse(await readFile(file(name)));
const button = (within, name) => within.getByRole('button', { name, exact: typeof name === 'string' });
const flintOf = page => page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Flint$/ }) }).first();
const row = (flint, name) => flint.locator('.tree button').filter({ hasText: name });
const block = (flint, id) => flint.locator(`.folio:visible [data-block="${id}"]`);
const flow = (flint, id) => block(flint, id).locator('.flow[contenteditable]').first();

async function stopDesktop() {
  if (!server || server.exitCode !== null || server.signalCode !== null) return;
  const exit = once(server, 'exit');
  server.kill();
  await exit;
}
async function openDesktop() {
  server = spawn(process.execPath, ['--experimental-strip-types',
    fileURLToPath(new URL('../../mutable/server.mjs', import.meta.url)), '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(root, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: server.stdout });
  const [first] = await once(lines, 'line');
  lines.close();
  page = await browser.newPage({ viewport: { width: 1540, height: 1050 } });
  page.setDefaultTimeout(11000);
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://static.wikia.nocookie.net/**', route => route.abort());
  await page.route('https://www.youtube-nocookie.com/**', route => {
    const url = new URL(route.request().url());
    embeds.push(url.pathname);
    if (url.pathname.endsWith('AAAAAAAAAAA')) return route.abort();
    return route.fulfill({ contentType: 'text/html', body: `<!doctype html><main>Controlled video player response</main>
      <script>addEventListener('message', event => {
        if (event.source === parent && JSON.parse(event.data)?.event === 'listening')
          parent.postMessage(JSON.stringify({event:'onReady'}), event.origin);
      });</script>` });
  });
  const reply = await page.goto(first.match(/http:\/\/\S+/)[0]);
  assert.match(reply.headers()['content-security-policy'], /(?:^|; )frame-src https:(?:;|$)/);
  assert.match(reply.headers()['content-security-policy'], /(?:^|; )script-src 'self' 'unsafe-eval'(?:;|$)/);
  return flintOf(page);
}

/** Send an ordinary browser text insertion at one exact editable Block. */
async function typeAtEnd(flint, id, text) {
  const editor = flow(flint, id);
  await editor.focus();
  await editor.evaluate(element => {
    const selection = element.ownerDocument.getSelection();
    selection.selectAllChildren(element);
    selection.collapseToEnd();
  });
  await page.keyboard.insertText(text);
}

async function editPanel(flint) {
  const panel = flint.locator('details').filter({ has: page.getByText('Ink authoring', { exact: true }) });
  if (await panel.getAttribute('open') === null) await panel.locator('summary').click();
  return panel;
}
const choose = (panel, id) => panel.getByLabel('Ink Block', { exact: true }).selectOption(id);
async function apply(panel, caption) {
  await button(panel, caption).click();
  assert.equal(await panel.locator('output').textContent(), 'Ink edit applied', caption);
}
async function insert(panel, label, url) {
  await panel.getByLabel('New Block type', { exact: true }).selectOption({ label });
  if (url) await panel.getByLabel('New video URL').fill(url);
  await apply(panel, 'Insert Block');
}
async function save(flint) {
  const response = page.waitForResponse(response => response.url().endsWith('/file') &&
    response.request().postDataJSON()?.op === 'replace');
  await button(flint, 'Save').click();
  assert.equal((await response).status(), 200);
  return parse(nativeName);
}
const owned = (doc, id) => doc.relations.filter(edge => edge.subject === id && edge.kind === 'owned')
  .map(edge => doc.blocks.find(candidate => candidate.id === edge.object.id));

try {
  const sourceBytes = await readFile(originFile);
  assert.equal(hash(sourceBytes), fingerprint);
  await mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  await copyFile(originFile, file(sourceName));
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  let flint = await openDesktop();
  await row(flint, sourceName).click();
  await flint.getByText(/Working copy/).first().waitFor();
  await button(flint, 'Copy to Cabinet').click();
  await button(page.getByRole('dialog'), 'Continue').click();
  await page.getByText('Verified Cabinet copy · ' + nativeName, { exact: true }).first().waitFor();
  const adopted = await parse(nativeName);
  assert.equal(adopted.owner, JSON.parse(sourceBytes).resourceId);
  assert.equal(await block(flint, pageId).locator('[data-ink-note-edge]:not([hidden])').count(), 4);
  for (const label of ['Headnotes', 'Footnotes', 'Left notes', 'Right notes'])
    await block(flint, pageId).getByRole('heading', { name: label, exact: true }).waitFor();
  await flint.getByText('Ghost Text retained. Authoring and restoration are deferred.', { exact: true }).waitFor();
  const originalGhost = adopted.standoff.find(header => header.value === retainedId);
  assert.equal(originalGhost.segments[0].anchor.at, 337);

  const surface = block(flint, surfaceId);
  await surface.frameLocator('iframe').getByText('Controlled video player response').waitFor();
  await page.waitForFunction(id => document.querySelector(`[data-block="${id}"] figcaption`)?.textContent === '', playerId);
  await button(surface, 'Reverse face').click();
  assert.equal(await surface.locator('iframe').count(), 0);
  assert.equal(await surface.locator('a').filter({ hasText: authoredUrl }).getAttribute('href'), authoredUrl);

  await typeAtEnd(flint, backTextId, ' [reverse edit]');
  await button(flint, 'Undo').click();
  assert.doesNotMatch(await flow(flint, backTextId).textContent(), /reverse edit/);
  await button(flint, 'Redo').click();
  await button(surface, 'Front face').click();
  let panel = await editPanel(flint);
  await choose(panel, frontId);
  await insert(panel, 'Text');
  await choose(panel, playerId);
  await panel.getByLabel('Video source', { exact: true }).fill('https://www.youtube.com/watch?v=AAAAAAAAAAA');
  await apply(panel, 'Apply video source');
  await surface.getByText('Video unavailable or player response unconfirmed', { exact: true }).waitFor();
  await button(surface, 'Reverse face').click();
  const changedLink = 'https://www.youtube.com/watch?v=AAAAAAAAAAA';
  await surface.getByRole('link', { name: changedLink, exact: true }).waitFor();
  await button(surface, 'Front face').click();

  await choose(panel, pageId);
  await panel.getByLabel('Note edge').selectOption({ label: 'Headnotes' });
  await apply(panel, 'Create edge note');
  await choose(panel, pageId);
  await insert(panel, 'Table');
  await choose(panel, pageId);
  await insert(panel, 'List');
  await choose(panel, pageId);
  await insert(panel, 'Surface');
  await choose(panel, pageId);
  await insert(panel, 'Video', 'https://www.youtube.com/watch?v=ZzyYzK94UU4');
  await choose(panel, pageId);
  await insert(panel, 'Resource Information');
  const created = await save(flint);
  const added = created.blocks.filter(candidate => !adopted.blocks.some(previous => previous.id === candidate.id));
  const addedWithType = type => added.find(candidate => candidate.type === type);
  const newNote = added.find(candidate => created.relations.some(edge =>
    edge.object.id === candidate.id && edge.subject === 'cdc5a7f9-6bb7-43fb-9c14-c1c331d08921'));
  const newFrontText = added.find(candidate => created.relations.some(edge =>
    edge.object.id === candidate.id && edge.subject === frontId));
  await typeAtEnd(flint, newFrontText.id, 'Front edit survives reversal.');
  await typeAtEnd(flint, newNote.id, 'Independent headnote');
  await choose(panel, newNote.id);
  await flow(flint, passageId).focus();
  await page.keyboard.press('Home');
  await apply(panel, 'Associate note at caret');
  await save(flint);
  const noteLinkBefore = (await parse(nativeName)).standoff.find(mark => mark.value === newNote.id);
  assert.ok(noteLinkBefore, 'the newly associated note has an authored point');
  await typeAtEnd(flint, passageId, ' [source edit] e\u0301');
  await button(panel, 'Refresh Blocks').click();
  await choose(panel, newNote.id);
  const passage = flow(flint, passageId);
  await passage.focus();
  // A directed native caret at EOF is the explicit destination for the existing point.
  await passage.evaluate(element => {
    const selection = element.ownerDocument.getSelection();
    selection.selectAllChildren(element);
    selection.collapseToEnd();
  });
  await apply(panel, /^Move link from /);
  const destination = [...await passage.textContent()].length;
  await save(flint);
  const noteLinkAfter = (await parse(nativeName)).standoff.find(mark => mark.id === noteLinkBefore.id);
  assert.deepEqual(noteLinkAfter.segments, [{
    ...noteLinkBefore.segments[0],
    anchor: { kind: 'point', at: destination, affinity: noteLinkBefore.segments[0].anchor.affinity },
  }]);
  await button(panel, 'Refresh Blocks').click();
  await choose(panel, newNote.id);
  await button(panel, /^Unlink /).waitFor();
  await apply(panel, /^Unlink /);
  assert.match(await flow(flint, newNote.id).textContent(), /Independent headnote/);
  await flow(flint, passageId).focus();
  await page.keyboard.press('Home');
  await apply(panel, 'Associate note at caret');
  await button(panel, 'Delete Block and owned content').click();
  assert.match(await panel.locator('output').textContent(), /held for architectural review/);
  // An ordinary insertion at the start shifts the saved Right note at the end.
  const rightSource = flow(flint, taskId);
  await rightSource.focus();
  await rightSource.evaluate(element => {
    const selection = element.ownerDocument.getSelection();
    selection.selectAllChildren(element);
    selection.collapseToStart();
  });
  await page.keyboard.insertText('X');

  const table = addedWithType('ink/table@1');
  const tableCell = owned(created, owned(created, table.id)[0].id)[0];
  await typeAtEnd(flint, owned(created, tableCell.id)[0].id, 'New matrix cell');
  const item = addedWithType('ink/list-item@1');
  await typeAtEnd(flint, item.id, 'New task');
  await choose(panel, item.id);
  await panel.getByLabel('Task state', { exact: true }).fill('true');
  await apply(panel, 'Apply task state');
  const task = block(flint, taskId).getByRole('checkbox', { name: 'Task complete' });
  assert.equal(await task.isChecked(), false);
  await task.check();
  await flow(flint, item.id).focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+End');
  await panel.getByLabel('New range mark').selectOption({ label: 'Background colour' });
  await apply(panel, 'Mark selected text');
  await panel.getByLabel('Background', { exact: true }).fill('#cfe5ff');
  await apply(panel, 'Apply background or URL to mark');
  await page.waitForFunction(id => {
    const path = document.querySelector(`[data-block="${id}"] [data-renderer="ink/range-background@1"] path`);
    return path && getComputedStyle(path).fill === 'rgb(207, 229, 255)';
  }, item.id);
  await flow(flint, item.id).focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+End');
  await panel.getByLabel('New range mark').selectOption({ label: 'URL reference' });
  await panel.getByLabel('Reference URL', { exact: true }).fill('https://example.test/price');
  await apply(panel, 'Mark selected text');
  const rangeMarks = panel.getByLabel('Existing range mark');
  const urlMark = await rangeMarks.locator('option').filter({ hasText: /^URL reference / }).getAttribute('value');
  await rangeMarks.selectOption(urlMark);
  assert.equal(await panel.getByRole('link', { name: 'Follow selected URL' }).getAttribute('href'), 'https://example.test/price');
  await panel.getByLabel('Reference URL', { exact: true }).fill('https://example.test/price-notes');
  await apply(panel, 'Apply background or URL to mark');
  assert.equal(await panel.getByRole('link', { name: 'Follow selected URL' }).getAttribute('href'), 'https://example.test/price-notes');
  await apply(panel, 'Remove range mark');
  assert.equal(await panel.getByRole('link', { name: 'Follow selected URL' }).count(), 0);

  await choose(panel, pageId);
  await insert(panel, 'Table');
  await choose(panel, pageId);
  await insert(panel, 'List');
  const withDisposable = await save(flint);
  for (const type of ['ink/table@1', 'ink/list@1']) {
    const disposable = withDisposable.blocks.find(candidate => candidate.type === type &&
      !created.blocks.some(previous => previous.id === candidate.id));
    await choose(panel, disposable.id);
    await apply(panel, 'Delete Block and owned content');
  }

  for (const type of ['ink/resource-information@1', 'ink/video@1', 'ink/reversible-surface@1']) {
    await choose(panel, addedWithType(type).id);
    await apply(panel, 'Delete Block and owned content');
  }
  const saved = await save(flint);
  for (const type of ['ink/resource-information@1', 'ink/video@1', 'ink/reversible-surface@1'])
    assert.ok(!saved.blocks.some(candidate => candidate.id === addedWithType(type).id));
  assert.equal(saved.blocks.find(candidate => candidate.id === taskId).properties.find(p => p.type === 'ink/task-state@1').value, true);
  assert.ok(saved.standoff.some(header => header.value === newNote.id));
  assert.ok(saved.standoff.some(header => header.value === '#cfe5ff'));
  assert.ok(!saved.standoff.some(header => header.value === 'https://example.test/price-notes'));
  const rightNote = '2bcfb7f4-e925-43ea-977a-0c7940aa462e';
  assert.equal(saved.standoff.find(header => header.id === rightNote).segments[0].anchor.at,
    adopted.standoff.find(header => header.id === rightNote).segments[0].anchor.at + 1);
  assert.deepEqual(saved.blocks.find(candidate => candidate.id === retainedId), adopted.blocks.find(candidate => candidate.id === retainedId));
  assert.deepEqual(saved.standoff.find(header => header.value === retainedId), originalGhost);
  await button(flint, 'Close tab').click();
  await page.close();
  await stopDesktop();
  flint = await openDesktop();
  await row(flint, nativeName).click();
  await block(flint, pageId).locator('[data-ink-note-edge]:not([hidden])').first().waitFor();
  await block(flint, taskId).getByRole('checkbox', { name: 'Task complete', checked: true }).waitFor();
  await flow(flint, newNote.id).filter({ hasText: 'Independent headnote' }).waitFor();
  assert.deepEqual(await parse(nativeName), saved);
  assert.equal(hash(await readFile(file(sourceName))), fingerprint);
  assert.equal(hash(await readFile(originFile)), fingerprint);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({
    browser: browser.version(), owner: saved.owner, adoptedBlocks: adopted.blocks.length,
    adoptedMarks: adopted.standoff.length, sourceUnchanged: true, nativeSaveAndColdReload: true,
    noteEdges: 4, noteAssociationAndUnlink: true, noteCharacterRetargetPreservedIdentity: true,
    linkedNoteRetirementHeld: true,
    reversibleFaceEditing: true, playerFrameReleased: true, controlledEmbedRequests: [...new Set(embeds)],
    unavailablePlayerDisclosed: true, authoredPlayerReference: true, tableCellEditing: true,
    taskToggled: true, backgroundAndUrlAuthored: true, ghostPreservationOnly: true,
  }, null, 2));
} catch (error) {
  if (page && !page.isClosed()) console.error((await page.locator('body').innerText().catch(() => '')).slice(0, 4500));
  throw error;
} finally {
  await browser?.close();
  await stopDesktop();
  await rm(root, { recursive: true, force: true });
}
