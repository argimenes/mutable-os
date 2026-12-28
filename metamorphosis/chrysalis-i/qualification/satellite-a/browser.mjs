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
  const draft = panel.getByLabel('Gloss wording');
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
    await create(3);
    await draft.fill('why: first');
    await click('Type and wording');
    await draft.fill('  : invalid');
    await draft.fill('atelier: workshop');
    await click('Commit');
    assert.match(await panel.innerText(), /Choose a reading again/);
    await click('Type and wording');
    await click('Plain text');
    await click('Type and wording');
    await click('Commit');
    await close();
    const first = await save((f) => roots(f).length === 1);
    const [g] = roots(first),
      t = body(first, g);
    assert.equal(type(first, g), 'atelier');
    assert.equal(t.data.text, ' workshop');
    assert.equal(uses(first)[0].value, g.id);
    assert.equal(t.type, 'core/text@1');
    console.log('PASS caret word, deliberate interpretation, native child, type and use');
    await create(10, 0);
    await draft.fill('atelier');
    assert.ok(await button('atelier', panel).isVisible());
    await draft.dispatchEvent('compositionstart');
    await press('Enter');
    await press('Escape');
    assert.ok(await draft.isVisible());
    await draft.dispatchEvent('compositionend');
    await draft.fill('atelier: literal');
    await press('Shift+Enter');
    await page.keyboard.insertText('second line');
    await press('Enter');
    await close();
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
    await click('Edit type');
    const input = panel.getByLabel('Gloss type');
    await input.fill('   ');
    await click('Set type');
    assert.ok(await panel.isVisible());
    await input.fill('  place: workshop ');
    await click('Set type');
    await close();
    await save((f) => type(f, g) === '  place: workshop ');
    await inspect(18);
    await click('Edit wording');
    const child = panel.locator('.flow').first();
    await select(child, 9);
    await page.keyboard.insertText(' Ω');
    await click('Done');
    await close();
    await save((f) => body(f, g).data.text === ' workshop Ω');
    for (const at of [4, 18]) {
      await inspect(at);
      assert.match(await panel.innerText(), /workshop Ω/);
      await click('Cancel');
    }
    await press('ControlOrMeta+z');
    await save((f) => body(f, g).data.text === ' workshop' && type(f, g) === '  place: workshop ');
    await click('Redo');
    await save((f) => body(f, g).data.text === ' workshop Ω');
    await inspect(18);
    await click('Edit type');
    await click('Remove type');
    await close();
    await save((f) => type(f, g) === undefined && body(f, g).id === t.id);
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
    await click('Edit wording');
    await select(child, 11);
    await page.keyboard.insertText('!');
    await click('Done');
    const retained = await save((f) => body(f, g).data.text === ' workshop Ω!');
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
    await draft.fill('question');
    await press('ArrowDown');
    await press('Enter');
    assert.match(await panel.innerText(), /Type · question/);
    await press('Escape');
    await close();
    await create(4);
    await draft.fill('unsent draft');
    await select(flow, 0);
    await page.keyboard.insertText('x');
    await click('Commit');
    assert.match(await panel.innerText(), /Source changed/);
    assert.equal(await draft.inputValue(), 'unsent draft');
    await draft.focus();
    const saved = await save((f) => f.blocks.find((b) => b.id === 'text').data.text.startsWith('x'));
    assert.ok(!JSON.stringify(saved).includes('unsent draft'));
    assert.equal(await draft.inputValue(), 'unsent draft');
    await press('Escape');
    await close();
    await page.reload();
    await enter();
    await inspect(4);
    assert.match(await panel.innerText(), /atelier: literal/);
    await click('Cancel');
    await click('Unattached Glosses');
    assert.match(await panel.innerText(), /workshop Ω!/);
    assert.ok((await panel.innerText()).includes(g.id));
    assert.equal(body(saved, g).id, t.id);
    assert.equal(uses(saved)[0].id, uses(retained)[0].id);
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
let server, browser;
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
  await browser?.close();
  if (server && server.exitCode === null && !server.signalCode) {
    const ended = once(server, 'exit');
    server.kill();
    await ended;
  }
  await fs.rm(root, { recursive: true, force: true });
}
