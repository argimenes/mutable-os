/** A single mounted Flint journey. --play leaves an isolated native fixture
 * for the author until interrupted. No caller-supplied Cabinet is opened.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) means
 * the mounted editable text. [Document](../../../ontology/glossary.md#concept-document)
 * is independently opened again after a manual Save. */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { newDocument } from '../../application/index.mjs';
const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))(
  'playwright-core',
);
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'gloss-a-'));
const cabinet = path.join(root, 'Cabinet');
const file = path.join(cabinet, 'Play.ink');
const initial = 'Verrocchio met Botticelli in Florence.';
const read = async () => JSON.parse(await fs.readFile(file, 'utf8'));

/** Exercise actual buttons, browser selection, keyboard and saved wire.
 * This Latin fixture has identical UTF-16 and scalar offsets. */
async function journey(page, url) {
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const flow = page.locator('article.folio:visible .flow').first();
  const panel = page.locator('.gloss-compact');
  const input = panel.locator('textarea');
  const press = async (name) =>
    page.getByRole('button', { name, exact: true }).filter({ visible: true }).first().click();
  const row = (raw) => panel.locator('button').filter({ hasText: raw }).first().click();
  async function open() {
    await page.goto(url);
    await page.locator('#notice').filter({ hasText: 'Cabinet open' }).waitFor();
    // Flint may restore the last tab on reload. Avoid requesting a second
    // Open while that occurrence is being mounted.
    if (!(await flow.isVisible())) await page.locator('.tree button').filter({ hasText: 'Play.ink' }).click();
    await flow.waitFor();
    await flow.click();
    await page.waitForFunction(() => !!document.querySelector('article.folio .flow')?.textContent);
  }
  async function select(a, b = a) {
    await flow.evaluate(
      (node, [a, b]) => {
        node.focus();
        const gap = (pos) => {
          const w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
          while (w.nextNode()) {
            const n = w.currentNode;
            if (pos <= n.length) return [n, pos];
            pos -= n.length;
          }
          throw Error('Missing text gap ' + pos + ' in ' + node.textContent);
        };
        document.getSelection().setBaseAndExtent(...gap(a), ...gap(b));
      },
      [a, b],
    );
  }
  async function saveUntil(predicate) {
    await page.keyboard.press('ControlOrMeta+s');
    for (let i = 0; i < 60; i++) {
      const image = await read();
      if (predicate(image)) return image;
      await page.waitForTimeout(50);
    }
    throw Error('Manual Save did not reach expected native state');
  }
  const defs = (f) => f.blocks.filter((b) => b.type === 'gloss/definition@1');
  const use = (f) => f.standoff.filter((p) => p.type === 'gloss/attachment@1');
  const value = (b) => b.properties[0].value;
  const close = () => panel.waitFor({ state: 'detached' });
  const undo = () => page.keyboard.press('ControlOrMeta+z');
  try {
    await open();
    await select(0, 10);
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.keyboard.press('ControlOrMeta+c');
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'Verrocchio');
    await select(3);
    await press('Gloss');
    await input.fill('motif: line');
    await input.press('ArrowDown');
    await input.press('Enter');
    assert.equal(await input.inputValue(), 'motif: line');
    assert.equal(
      await panel.getByRole('button', { name: 'Type and wording' }).getAttribute('aria-pressed'),
      'true',
    );
    await input.fill('draft');
    await input.evaluate((n) => {
      n.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      for (const key of ['Enter', 'Escape'])
        n.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, isComposing: true }));
      n.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    });
    await input.press('Shift+Enter');
    assert.equal(await input.inputValue(), 'draft\n');
    await input.press('Escape');
    await close();
    await select(3);
    await press('Gloss');
    await input.fill('atelier: workshop');
    await press('Type and wording');
    await input.press('Enter');
    await close();
    const marker = page.locator('article.folio:visible svg path[stroke="#927125"]').first();
    await marker.waitFor({ state: 'attached' });
    const stroke = await marker.getAttribute('d');
    assert.ok(await marker.evaluate((p) => p.getTotalLength() > 0));
    assert.ok(await flow.evaluate((n) => n.ownerDocument.activeElement === n));
    await select(10, 0);
    await page.keyboard.press('ControlOrMeta+c');
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'Verrocchio');
    await press('Gloss');
    await input.fill('motif: literally');
    assert.equal(
      await panel.getByRole('button', { name: 'Plain text' }).getAttribute('aria-pressed'),
      'true',
    );
    assert.ok(await panel.getByRole('button', { name: 'motif', exact: true }).isVisible());
    const first = await saveUntil((f) => defs(f).length === 1);
    assert.equal(value(defs(first)[0]).interpretation, 'prefix');
    await input.press('Enter');
    await close();
    await select(3);
    await press('Inspect Gloss');
    assert.equal(
      await panel
        .locator('button')
        .filter({ hasText: /atelier|motif/ })
        .count(),
      2,
    );
    await press('Close');
    await select(18);
    await press('Gloss');
    await panel.locator('summary').click();
    await row('atelier: workshop');
    await press('Reuse Gloss');
    await select(3);
    await press('Inspect Gloss');
    await row('atelier');
    assert.match(await panel.innerText(), /Shared by 2/);
    await input.fill('atelier: shared');
    await press('Commit');
    for (const at of [18, 3]) {
      await select(at);
      await press('Inspect Gloss');
      await row('atelier: shared');
      assert.equal(await input.inputValue(), 'atelier: shared');
      if (at === 18) await press('Cancel');
      else {
        await press('Detach this use');
        await press('Detach');
      }
    }
    await select(15, 25);
    await page.keyboard.press('Backspace');
    await press('Unattached Glosses');
    await row('atelier: shared');
    await input.fill('atelier: retained');
    await press('Commit');
    const before = await saveUntil((f) => defs(f).length === 2 && use(f).length === 1);
    assert.equal(value(defs(before).find((b) => b.id === defs(first)[0].id)).raw, 'atelier: retained');
    await press('Unattached Glosses');
    await row('retained');
    await press('Delete Gloss');
    await press('Cancel');
    assert.equal(await input.inputValue(), 'atelier: retained');
    await press('Delete Gloss');
    await press('Delete Gloss');
    await select(3);
    await undo();
    await press('Unattached Glosses');
    await row('retained');
    await press('Cancel');
    await select(3);
    await page.keyboard.press('ControlOrMeta+Shift+z');
    await press('Unattached Glosses');
    assert.match(await panel.innerText(), /No unattached/);
    await press('Close');
    await select(3);
    await press('Gloss');
    await input.fill('obsolete');
    await select(1);
    await page.keyboard.type('X');
    await press('Commit');
    assert.match(await panel.innerText(), /Source changed/);
    assert.equal(await input.inputValue(), 'obsolete');
    await press('Cancel');
    await select(3);
    await undo();
    const after = await saveUntil(
      (f) => defs(f).length === 1 && value(defs(f)[0]).interpretation === 'plain',
    );
    assert.deepEqual(use(after), use(before));
    assert.deepEqual(
      defs(after)[0],
      defs(before).find((b) => b.id === use(before)[0].value),
    );
    await page.goto('about:blank');
    await page.context().clearCookies();
    await open();
    await select(3);
    await press('Inspect Gloss');
    await row('motif: literally');
    assert.equal(await input.inputValue(), 'motif: literally');
    assert.equal(
      await panel.getByRole('button', { name: 'Plain text' }).getAttribute('aria-pressed'),
      'true',
    );
    await press('Cancel');
    assert.deepEqual(await read(), after);
    assert.deepEqual(errors, []);
    return {
      chrome: browser.version(),
      clipboard: 'Verrocchio',
      stroke,
      shared: defs(first)[0].id,
      retained: defs(after)[0],
      uses: use(after),
      errors,
    };
  } catch (e) {
    console.error(
      await panel.allTextContents(),
      await flow.allTextContents(),
      await page.locator('#notice,toolbar output,button + output').allTextContents(),
      await page
        .locator('body')
        .innerText()
        .then((t) => t.slice(-450)),
    );
    throw e;
  }
}
let server, browser;
try {
  await fs.mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  await fs.writeFile(file, JSON.stringify(newDocument(crypto.randomUUID(), initial), null, 2));
  const main = fileURLToPath(new URL('../../mutable/server.mjs', import.meta.url));
  server = spawn(process.execPath, ['--experimental-strip-types', main, '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(root, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: server.stdout });
  const [announcement] = await once(lines, 'line', { signal: AbortSignal.timeout(15000) });
  const url = announcement.match(/http:\/\/\S+/)[0];
  if (process.argv.includes('--play')) {
    console.log('Disposable Cabinet · ' + url + ' · ' + root);
    await once(process, 'SIGINT');
  } else {
    browser = await chromium.launch({ channel: 'chrome' });
    const page = await browser.newPage({ viewport: { width: 1510, height: 990 } });
    page.setDefaultTimeout(5000);
    console.log(JSON.stringify(await journey(page, url), null, 2));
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
