/** Qualify the two stock menu consumers and ordinary note retirement against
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
import { mkdtemp, readFile, rm } from 'node:fs/promises';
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

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const root = await mkdtemp(path.join(tmpdir(), 'mutable-context-menu-'));
const cabinet = path.join(root, 'Cabinet');
const filename = 'Context.ink';
const button = (scope, name) => scope.getByRole('button', { name, exact: true });
let server, browser;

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
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(line.match(/http:\/\/\S+/)[0]);
  const pane = title => page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: new RegExp('^' + title + '$', 'i') }) }).first();
  const flint = pane('Flint');
  const file = flint.locator('.tree button').filter({ hasText: filename });
  const flow = ref => flint.locator(`.folio:visible [data-block="${ref.id}"] .flow`).first();
  const menu = page.getByRole('menu', { name: 'Context menu', exact: true });
  const menuItem = name => menu.getByRole('menuitem', { name, exact: true });
  await file.click();
  await flow(fixture.source).waitFor();
  let typingWork;

  if (process.argv[2] !== 'note') {
    const passage = flow(fixture.source);
    await passage.click({ button: 'right' });
    await menuItem('Delete Ink Block').waitFor();
    assert.deepEqual(await menu.getByRole('menuitem').allTextContents(), ['Delete Ink Block']);
    await page.keyboard.press('Escape');
    assert.equal(await menu.count(), 0);
    assert.ok(await passage.evaluate(element => element === document.activeElement));

    await page.keyboard.press('Home');
    await page.keyboard.press('Shift+End');
    await page.keyboard.press('Shift+F10');
    await menuItem('Italicize selection').waitFor();
    assert.deepEqual(await menu.getByRole('menuitem').allTextContents(), ['Italicize selection', 'Delete Ink Block']);
    await page.keyboard.press('ArrowDown');
    assert.ok(await menuItem('Delete Ink Block').evaluate(element => element === document.activeElement));
    await page.keyboard.press('Home');
    await page.keyboard.press('Enter');
    await passage.locator('em, [style*="italic"], .standoff-italics').first().waitFor();
    assert.ok(await passage.evaluate(element => element === document.activeElement));
    await button(flint, 'Undo').click();

    await button(page.locator('#launcher'), 'Cardex').click();
    const cardex = pane('Cardex');
    const row = cardex.locator('.record-row').filter({ hasText: fixture.target.name });
    await row.focus();
    await page.keyboard.press('Shift+F10');
    await menuItem('Inspect record').waitFor();
    assert.deepEqual(await menu.getByRole('menuitem').allTextContents(), ['Inspect record']);
    await page.keyboard.press('Escape');
    assert.ok(await row.evaluate(element => element === document.activeElement));
    await row.click({ button: 'right' });
    await menuItem('Inspect record').click();
    await cardex.locator('.record-form').getByText(fixture.target.id, { exact: true }).waitFor();
    await row.click({ button: 'right' });
    await cardex.getByPlaceholder('Search records').click();
    assert.equal(await menu.count(), 0);
    await passage.focus();
    await page.keyboard.press('End');
    const transport = [];
    const countTransport = request => {
      if (['fetch', 'xhr'].includes(request.resourceType())) transport.push(request.url());
    };
    const domWork = await cardex.locator('.records').evaluateHandle(rows => {
      let rowMutations = 0, mountedMenus = 0;
      const records = new MutationObserver(changes => { rowMutations += changes.length; });
      records.observe(rows, { subtree: true, childList: true, characterData: true, attributes: true });
      const popups = new MutationObserver(changes => {
        for (const change of changes)
          for (const node of change.addedNodes)
            if (node instanceof HTMLElement && node.matches('.context-menu')) mountedMenus++;
      });
      popups.observe(document.body, { childList: true });
      return async () => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        records.disconnect();
        popups.disconnect();
        return { rowMutations, mountedMenus };
      };
    });
    page.on('request', countTransport);
    await page.keyboard.type('x');
    assert.equal(await passage.textContent(), 'Peer passage.x');
    typingWork = { ...await domWork.evaluate(read => read()), transport: transport.length };
    page.off('request', countTransport);
    await domWork.dispose();
    assert.deepEqual(typingWork, { rowMutations: 0, mountedMenus: 0, transport: 0 });
    await button(flint, 'Undo').click();
    await cardex.locator('.titlebar .close').click();
  }

  if (process.argv[2] !== 'menu') {
    const panel = flint.locator('details').filter({ has: page.getByText('Ink authoring', { exact: true }) });
    await panel.locator('summary').click();
    const blocks = panel.getByLabel('Ink Block', { exact: true });
    const remove = button(panel, 'Delete Block and owned content');
    await blocks.selectOption(fixture.note.id);
    await remove.click();
    assert.match(await panel.locator('output').textContent(), /held for architectural review/);
    await panel.getByRole('button', { name: /^Unlink / }).click();
    await remove.click();
    assert.equal(await panel.locator('output').textContent(), 'Ink edit applied');
    await flow(fixture.note).waitFor({ state: 'detached' });
    assert.equal(await flow(fixture.peer).textContent(), 'Peer note.');
    await button(flint, 'Undo').click();
    await flow(fixture.note).waitFor();
    await button(flint, 'Redo').click();
    await flow(fixture.note).waitFor({ state: 'detached' });
    const replacement = page.waitForResponse(response => response.url().endsWith('/file') &&
      response.request().postDataJSON()?.op === 'replace');
    await button(flint, 'Save').click();
    assert.equal((await replacement).status(), 200);
    const saved = JSON.parse(await readFile(path.join(cabinet, filename), 'utf8'));
    assert.ok(!saved.blocks.some(block => block.id === fixture.note.id));
    assert.ok(saved.blocks.some(block => block.id === fixture.peer.id));
    await page.reload();
    await flow(fixture.peer).waitFor();
    assert.equal(await flow(fixture.note).count(), 0);
    assert.equal(await flow(fixture.pageSource).textContent(), 'Source point stays.');
    assert.equal(await flow(fixture.source).textContent(), 'Peer passage.');
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ stockMenu: process.argv[2] !== 'note', noteLifecycle: process.argv[2] !== 'menu', typingWork, errors }));
} finally {
  await browser?.close();
  if (server && server.exitCode === null && server.signalCode === null) {
    const exited = once(server, 'exit');
    server.kill();
    await exited;
  }
  await rm(root, { recursive: true, force: true });
}
