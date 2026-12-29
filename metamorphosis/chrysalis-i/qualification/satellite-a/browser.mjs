/** A single mounted journey in an isolated, disposable Cabinet.
 * Glossary. [Gap](../../../ontology/glossary.md#term-text-gap) counts scalars from
 * one Text Block's start. This fixture uses ASCII source so DOM offsets coincide.
 * [Open](../../../ontology/glossary.md#concept-document) has independent history. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import * as fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as pause } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { newDocument } from '../../application/index.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))(
  'playwright-core',
);
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'satellite-a-'));
const cabinet = path.join(root, 'Cabinet'),
  key = 'Native.ink',
  file = path.join(cabinet, key);
const source = 'Verrocchio met Botticelli in Florence.';
const read = async () => JSON.parse(await fs.readFile(file, 'utf8'));
const roots = (f) => f.blocks.filter((b) => b.type === 'gloss/container@1');
const uses = (f) => f.standoff.filter((p) => p.type === 'gloss/use@1');
const body = (f, g) => f.blocks.find((b) => b.id === f.relations.find((r) => r.subject === g.id).object.id);
const type = (f, g) => roots(f).find((b) => b.id === g.id)?.properties[0]?.value;

/** Select in the real rendered cells, including reverse direction. */
async function select(flow, a, b = a) {
  await flow.evaluate(
    (node, [a, b]) => {
      node.focus();
      function gap(pos) {
        const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) {
          const n = w.currentNode;
          if (pos <= n.length) return [n, pos];
          pos -= n.length;
        }
        throw Error('Missing source gap');
      }
      document.getSelection().setBaseAndExtent(...gap(a), ...gap(b));
    },
    [a, b],
  );
  await flow.page().evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
}
/** Verify actual installed JSON after each qualifying manual Save. */
async function journey(page, url) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const flow = page.locator('article.folio:visible .flow').first();
  const panel = page.locator('.satellite-editor');
  const button = (name, host = page) => host.getByRole('button', { name, exact: true }).first();
  const click = async (name, host) => button(name, host).click();
  const draft = panel.getByLabel('Initial wording');
  const input = panel.getByRole('combobox', { name: 'Gloss Type (optional)' });
  const child = panel.locator('.flow').first();
  const sequence = (f, g) =>
    f.relations
      .filter((e) => e.subject === g.id)
      .sort((a, b) => a.order - b.order)
      .map((e) => e.object.id);
  async function done() {
    await click('Done');
    await close();
    assert.ok(await flow.evaluate((el) => el === document.activeElement));
  }
  const press = (key) => page.keyboard.press(key);
  const inspect = async (at) => {
    await select(flow, at);
    await click('Inspect Gloss');
  };
  const create = async (at, end) => {
    await select(flow, at, end);
    await click('Create Gloss');
    await draft.waitFor();
  };
  const close = async () => panel.waitFor({ state: 'hidden' });
  async function enter() {
    await page.locator('#notice').filter({ hasText: 'Cabinet open' }).waitFor();
    if (!(await flow.isVisible())) await page.locator('.tree button').filter({ hasText: key }).click();
    await flow.click();
  }
  async function save(test) {
    // Disk installation precedes Flint's layout acknowledgement. Wait for
    // this Save to finish before sending a new command through the same tab.
    await page.locator('#notice').evaluate((node) => {
      node.removeAttribute('data-witness');
      const observer = new MutationObserver(() => {
        if (node.textContent.startsWith('Saved Native.ink')) {
          observer.disconnect();
          node.setAttribute('data-witness', 'saved');
        }
      });
      observer.observe(node, { childList: true, characterData: true, subtree: true });
    });
    await press('ControlOrMeta+s');
    await page.locator('#notice[data-witness=saved]').waitFor();
    for (let i = 0; i < 80; i++) {
      const f = await read();
      if (test(f)) return f;
      await pause(40);
    }
    throw Error('Saved image mismatch ' + JSON.stringify(await read()));
  }
  try {
    await page.goto(url);
    await enter();
    if (review) {
      const { inspectIndependentEditors } = await import('../editor-root/journey.mjs');
      const snapshot = await read();
      const sample = await browser.newPage();
      sample.setDefaultTimeout(4500);
      await inspectIndependentEditors(sample, review.url, select);
      assert.deepEqual(await read(), snapshot);
      await page.bringToFront();
      await flow.click();
      const saved = await save(f => f.blocks.length === 2);
      assert.equal(saved.blocks.find(b => b.id === 'text').data.text, source);
      assert.deepEqual(saved.standoff, []);
      assert.equal(saved.rev, snapshot.rev);
      await sample.close();
      console.log('PASS independent occurrence edits excluded from manual Flint Save');
    }
    await create(3);
    assert.ok(await input.isVisible());
    assert.equal(await input.inputValue(), '');
    assert.ok(await panel.getByRole('region', { name: 'Content' }).isVisible());
    assert.ok(await draft.evaluate((el) => el === document.activeElement));
    await input.fill('atelier');
    await draft.fill('workshop');
    await button('Commit').focus();
    await press('Enter');
    await child.waitFor();
    await done();
    const first = await save((f) => roots(f).length === 1);
    const [g] = roots(first),
      t = body(first, g);
    assert.equal(type(first, g), 'atelier');
    assert.equal(t.data.text, 'workshop');
    assert.equal(uses(first)[0].value, g.id);
    assert.equal(t.type, 'core/text@1');
    console.log('PASS caret word, visible optional type, initial wording, native child, type and use');
    await create(10, 0);
    await input.fill('at');
    assert.ok(await panel.getByRole('option', { name: 'atelier' }).isVisible());
    await press('Enter');
    assert.equal(await input.inputValue(), 'at');
    await input.dispatchEvent('compositionstart');
    await press('ArrowDown');
    await press('Enter');
    await press('Escape');
    assert.ok(await draft.isVisible());
    await input.dispatchEvent('compositionend');
    await input.fill('at');
    await press('ArrowDown');
    await press('Enter');
    assert.equal(await input.inputValue(), 'atelier');
    assert.equal(await draft.inputValue(), '');
    await input.fill('new label');
    await draft.fill('atelier: literal');
    assert.equal(await input.inputValue(), 'new label');
    await input.fill('');
    await draft.focus();
    await press('Enter');
    await page.keyboard.insertText('second line');
    await click('Commit');
    await done();
    const second = await save((f) => roots(f).length === 2);
    const h = roots(second).find((r) => r.id !== g.id);
    assert.equal(type(second, h), undefined);
    assert.equal(body(second, h).data.text, 'atelier: literal\nsecond line');
    await inspect(5);
    assert.equal(await panel.locator('section').count(), 2);
    await click('Cancel');
    await select(flow, 0, 10);
    await press('ControlOrMeta+c');
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'Verrocchio');
    console.log('PASS overlap, reverse selection, literal colon, newline, composition guard and plain copy');
    await create(18);
    await panel.locator('summary').click();
    await click('Reuse this Gloss', panel.locator('section').filter({ hasText: g.id }));
    await close();
    const shared = await save((f) => uses(f).length === 3);
    assert.equal(uses(shared).filter((u) => u.value === g.id).length, 2);
    await inspect(18);
    await click('Delete Gloss');
    assert.match(await panel.innerText(), /2 uses/);
    assert.match(await panel.innerText(), /“Botticelli”/);
    await click('Cancel');
    await inspect(18);
    await click('Edit Gloss');
    await input.fill('   ');
    await click('Set type');
    assert.ok(await panel.isVisible());
    await input.fill('  place: workshop ');
    await click('Set type');
    await done();
    await save((f) => type(f, g) === '  place: workshop ');
    await inspect(18);
    await click('Edit Gloss');
    await select(child, 8);
    await page.keyboard.insertText(' Ω');
    await click('Done');
    await close();
    await save((f) => body(f, g).data.text === 'workshop Ω');
    for (const at of [4, 18]) {
      await inspect(at);
      assert.match(await panel.innerText(), /workshop Ω/);
      await click('Cancel');
    }
    await press('ControlOrMeta+z');
    await save((f) => body(f, g).data.text === 'workshop' && type(f, g) === '  place: workshop ');
    await click('Redo');
    await save((f) => body(f, g).data.text === 'workshop Ω');
    await inspect(18);
    await click('Edit Gloss');
    await click('Remove type');
    await done();
    await save((f) => type(f, g) === undefined && body(f, g).id === t.id);
    await inspect(18);
    await click('Edit Gloss');
    await click('Add Block');
    const extra = panel.locator('.flow').nth(1);
    await extra.waitFor();
    await select(extra, 0);
    await page.keyboard.insertText('Another thought');
    await select(extra, 0, 7);
    await click('Bold', panel);
    await select(extra, 1);
    await click('Move up', panel);
    assert.equal(await panel.locator('[role=status]').first().innerText(), '');
    await done();
    const reordered = await save((f) => sequence(f, g).length === 2 && sequence(f, g)[1] === t.id);
    const [added] = sequence(reordered, g);
    assert.equal(reordered.blocks.find((b) => b.id === added).data.text, 'Another thought');
    assert.ok(
      reordered.standoff.some((p) => p.segments.some((s) => s.block === added && s.anchor.end === 7)),
    );
    assert.deepEqual(uses(reordered), uses(shared));
    await click('Undo');
    await save((f) => sequence(f, g)[0] === t.id);
    await click('Redo');
    await save((f) => sequence(f, g)[0] === added);
    await inspect(18);
    await click('Edit Gloss');
    await select(child, 2);
    await click('Move down', panel);
    await done();
    await save((f) => sequence(f, g)[0] === t.id && sequence(f, g)[1] === added);
    console.log('PASS add native second Text, format, reorder, replay and stable use identity');
    console.log(
      'PASS exact reuse, separate colon type and native child edits, shared display, replay, explicit removal',
    );
    await inspect(4);
    await click('Detach this use', panel.locator('section').filter({ hasText: g.id }));
    await close();
    await save((f) => uses(f).length === 2);
    await select(flow, 15, 25);
    await press('Backspace');
    await save((f) => uses(f).length === 1 && roots(f).length === 2);
    await click('Unattached Glosses');
    await click('Edit Gloss');
    await select(child, 10);
    await page.keyboard.insertText('!');
    await click('Done');
    const retained = await save((f) => body(f, g).data.text === 'workshop Ω!');
    await click('Unattached Glosses');
    await click('Delete Gloss');
    await click('Cancel');
    await click('Unattached Glosses');
    await click('Delete Gloss');
    await click('Confirm deletion');
    await close();
    await flow.click();
    await save((f) => roots(f).length === 1);
    await click('Undo');
    await save((f) => roots(f).length === 2 && body(f, g).id === t.id);
    await click('Redo');
    await save((f) => roots(f).length === 1);
    await click('Undo');
    await save((f) => roots(f).length === 2);
    console.log('PASS detach, source loss, unattached native edit, cancel, delete, Undo and Redo');
    await create(3);
    await input.fill('prior');
    await draft.fill('why:  thought: Ω');
    await click('Interpret type and wording');
    assert.equal(await input.inputValue(), 'prior');
    await click('Replace entered type and split wording');
    assert.equal(await input.inputValue(), 'why');
    assert.equal(await draft.inputValue(), '  thought: Ω');
    await press('Escape');
    await click('Discard draft');
    await close();
    await create(4);
    await input.fill('unsent type');
    await draft.fill('unsent draft');
    await select(flow, 0);
    await page.keyboard.insertText('x');
    await click('Commit');
    assert.match(await panel.innerText(), /Source changed/);
    assert.equal(await draft.inputValue(), 'unsent draft');
    await draft.focus();
    const saved = await save((f) => f.blocks.find((b) => b.id === 'text').data.text.startsWith('x'));
    assert.ok(!JSON.stringify(saved).includes('unsent draft'));
    assert.ok(!JSON.stringify(saved).includes('unsent type'));
    assert.equal(await input.inputValue(), 'unsent type');
    assert.equal(await draft.inputValue(), 'unsent draft');
    await press('Escape');
    await click('Discard draft');
    await close();
    // A separately entered type may itself contain a colon. Commit and
    // reopen both fields verbatim with the same second child and uses.
    await click('Unattached Glosses');
    await click('Edit Gloss');
    const spelling = '  Atelier: Ω  ';
    await input.fill(spelling);
    await click('Set type');
    await click('Done');
    await close();
    assert.ok(await button('Unattached Glosses').evaluate((el) => el === document.activeElement));
    const typed = await save((f) => type(f, g) === spelling);
    assert.deepEqual(uses(typed), uses(saved));
    await page.reload();
    await enter();
    await inspect(4);
    assert.match(await panel.innerText(), /atelier: literal/);
    await click('Cancel');
    await click('Unattached Glosses');
    assert.match(await panel.innerText(), /workshop Ω!/);
    await panel.getByText('Block identities', { exact: true }).click();
    assert.ok((await panel.innerText()).includes(g.id));
    assert.equal(body(saved, g).id, t.id);
    assert.deepEqual(sequence(saved, g), [t.id, added]);
    assert.match(await panel.innerText(), /Another thought/);
    assert.equal(uses(saved)[0].id, uses(retained)[0].id);
    await click('Edit Gloss');
    assert.equal(await input.inputValue(), spelling);
    assert.equal(await child.textContent(), 'workshop Ω!');
    assert.equal(await extra.textContent(), 'Another thought');
    await click('Done');
    await close();
    await create(3);
    await input.fill('  aT');
    await panel.getByRole('option', { name: 'Atelier: Ω' }).click();
    assert.equal(await input.inputValue(), spelling);
    assert.equal(await draft.inputValue(), '');
    await click('Cancel');
    await click('Discard draft');
    await close();
    assert.deepEqual(await read(), typed);
    console.log('PASS exact type after reload, deliberate unattached suggestion and cancelled draft');
    assert.deepEqual(errors, []);
    console.log(
      'PASS deliberate suggestion, Escape, stale draft, manual Save exclusion and independent reload',
    );
  } catch (e) {
    console.error(
      'Panel',
      await panel.allTextContents(),
      'Notice',
      await page.locator('#notice').allTextContents(),
      errors,
    );
    console.error((await page.locator('body').innerText()).slice(0, 680));
    throw e;
  }
}
let server, browser, review;
try {
  await fs.mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  await fs.writeFile(file, JSON.stringify(newDocument(crypto.randomUUID(), source), null, 2));
  const main = fileURLToPath(new URL('../../mutable/server.mjs', import.meta.url));
  server = spawn(process.execPath, ['--experimental-strip-types', main, '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(root, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const [line] = await once(createInterface({ input: server.stdout }), 'line', {
    signal: AbortSignal.timeout(15000),
  });
  const url = line.match(/http:\/\/\S+/)[0];
  if (process.argv.includes('--editor-root')) {
    review = await (await import('../editor-root/review.mjs')).openReview();
    if (process.argv.includes('--play')) console.log('Independent Text', review.url);
  }
  if (process.argv.includes('--play')) {
    console.log(url, root);
    await once(process, 'SIGINT');
  } else {
    browser = await chromium.launch({ channel: 'chrome' });
    const page = await browser.newPage({
      viewport: { width: 1510, height: 990 },
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    page.setDefaultTimeout(4500);
    console.log('Chrome', browser.version());
    await journey(page, url);
  }
} finally {
  review?.close();
  await browser?.close();
  if (server && server.exitCode === null && !server.signalCode) {
    const ended = once(server, 'exit');
    server.kill();
    await ended;
  }
  await fs.rm(root, { recursive: true, force: true });
}
