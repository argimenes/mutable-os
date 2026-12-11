/** Deliver Alt+Enter to one real Flint passage with and without an earlier
 * consumer. Supply a platform composition packet and activate the same named
 * command by keyboard from the toolbar. The temporary Cabinet owns its file.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — a separately focused Flint passage.
 * [IME](../../../ontology/glossary.md#term-ime) — a provisional composition delivered by platform input.
 */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import * as fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { interpretDocument } from '@metamorphosis/chrysalis-i1/media';
const root = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(path.join(root, '../../atlas-viewer/package.json'))(
  'playwright-core',
);
const cab = await fs.mkdtemp(path.join(os.tmpdir(), 'flint-inspect-'));
let host, browser;
try {
  const source = await fs.readFile(
    new URL('../../../verification/emergence-ic1/specimens/date/month.ink', import.meta.url),
  );
  const { file, report } = await interpretDocument(source);
  assert.equal(report.status, 'editable');
  await fs.mkdir(path.join(cab, '.mutable'));
  await fs.writeFile(path.join(cab, 'Date.ink'), JSON.stringify(file));
  host = spawn(
    process.execPath,
    ['--experimental-strip-types', path.join(root, 'mutable/server.mjs'), '--cabinet', cab],
    {
      env: { ...process.env, MUTABLE_PORT: '0' },
      stdio: ['ignore', 'pipe', 'inherit'],
    },
  );
  const lines = createInterface({ input: host.stdout }),
    [line] = await once(lines, 'line');
  lines.close();
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  page.setDefaultTimeout(3500);
  await page.goto(line.match(/http:\/\/\S+/)[0]);
  await page.locator('.tree button').filter({ hasText: 'Date.ink' }).click();
  const flow = page.locator('.flow').filter({ hasText: 'November of 1496' }).first();
  const inspect = page.getByRole('button', { name: 'Inspect annotation', exact: true }).first();
  const dialogs = page.getByRole('dialog', { name: 'Scholarly annotation' });
  async function selectWords() {
    await flow.evaluate((e) => {
      const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const start = n.data.indexOf('November of 1496');
        if (start >= 0) {
          e.focus();
          getSelection().collapse(n, start + 2);
          return;
        }
      }
      throw Error('Source date text missing');
    });
  }
  await selectWords();
  await flow.evaluate((e) =>
    e.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Enter' && event.altKey) event.preventDefault();
      },
      { once: true },
    ),
  );
  // A single synthetic packet reaches the passage listener before the Document.
  // Real keyboard.press would also emit a separate Alt keydown.
  const earlierConsumed = await flow.evaluate(
    (e) =>
      !e.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          altKey: true,
          bubbles: true,
          cancelable: true,
        }),
      ),
  );
  assert(earlierConsumed);
  assert.equal(await dialogs.count(), 0);
  await flow.evaluate((e) =>
    e.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        altKey: true,
        bubbles: true,
        cancelable: true,
        isComposing: true,
      }),
    ),
  );
  assert.equal(await dialogs.count(), 0);
  await page.keyboard.press('Alt+Enter');
  assert.match(await dialogs.innerText(), /1496-11/);
  await dialogs.getByRole('button', { name: 'Close' }).click();
  await selectWords();
  await inspect.focus();
  await page.keyboard.press('Enter');
  assert.match(await dialogs.innerText(), /1496-11/);
  console.log(
    JSON.stringify(
      {
        browser: browser.version(),
        consumedByPassage: true,
        compositionDelegated: true,
        gesture: true,
        toolbarKeyboard: true,
      },
      null,
      2,
    ),
  );
} finally {
  await browser?.close();
  if (host && host.exitCode === null) {
    const done = once(host, 'exit');
    host.kill();
    await done;
  }
  await fs.rm(cab, { recursive: true, force: true });
}
