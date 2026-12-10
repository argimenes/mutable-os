/** Exercise a clean Flint close and reopen with real retained paths, selection and dirty state.
 * Run after the ordinary Chrysalis build:mutable. The private Cabinet holds a disposable
 * copy of the same scholarly specimen used by the paired reading and typing benchmark.
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — one edition mount.
 * [Witness](../../../ontology/glossary.md#term-witness) — scoped behaviour at a pinned revision.
 */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';
import { copyFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const pkg = new URL('../../../chrysalis-i/', import.meta.url);
const { chromium } = createRequire(new URL('../../atlas-viewer/package.json', pkg))(
  'playwright-core',
);
const cabinet = await mkdtemp(path.join(os.tmpdir(), 'ink-remount-'));
let host, browser;
try {
  await mkdir(path.join(cabinet, '.mutable'));
  await copyFile(
    new URL('../verification/emergence-ib/specimens/michelangelo-primary/native.ink', pkg),
    path.join(cabinet, 'Michelangelo · 1524.ink'),
  );
  host = spawn(
    process.execPath,
    [
      '--experimental-strip-types',
      fileURLToPath(new URL('mutable/server.mjs', pkg)),
      '--cabinet',
      cabinet,
    ],
    { env: { ...process.env, MUTABLE_PORT: 0 }, stdio: ['ignore', 'pipe', 'inherit'] },
  );
  const lines = createInterface({ input: host.stdout });
  const [line] = await once(lines, 'line');
  lines.close();
  const url = line.match(/http:\/\/\S+/)[0];
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1500, height: 920 } });
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.setDefaultTimeout(8000);
  const panel = (name) =>
    page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: name }) });
  const flint = panel('Flint'),
    ler = panel('LER');
  const click = (scope, name) => scope.getByRole('button', { name, exact: true }).click();
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const file = flint.locator('.tree button').filter({ hasText: 'Michelangelo' });
  await file.click();
  const paths = flint.locator('path.ink-active');
  await paths.first().waitFor({ state: 'attached' });
  await click(flint, 'LER');
  const group = ler.locator('.mention-group').first();
  await group.waitFor();
  await page.evaluate(() => {
    const selection = getSelection(),
      flow = document.querySelector('.folio .flow');
    const range = document.createRange();
    range.selectNodeContents(flow);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    window.oldPaths = [...document.querySelectorAll('.folio path.ink-active')];
    window.beforeHover = {
      node: selection.anchorNode,
      offset: selection.anchorOffset,
      dirty: document.querySelector('.tabbar .current').textContent.includes('•'),
    };
  });
  await group.hover();
  await flint.locator('.ink-emphasised').first().waitFor({ state: 'attached' });
  const stable = await page.evaluate(() => ({
    anchor:
      getSelection().anchorNode === beforeHover.node &&
      getSelection().anchorOffset === beforeHover.offset,
    dirty:
      beforeHover.dirty === document.querySelector('.tabbar .current').textContent.includes('•'),
    paths: oldPaths.length,
    retained: oldPaths.every((p) => p.isConnected),
  }));
  assert.ok(stable.anchor && stable.dirty && stable.retained);
  await click(ler, 'Close LER');
  await click(flint, 'Close tab');
  await paths.first().waitFor({ state: 'detached' });
  await file.click();
  await paths.first().waitFor({ state: 'attached' });
  await click(flint, 'LER');
  await group.hover();
  await flint.locator('.ink-emphasised').first().waitFor({ state: 'attached' });
  const remount = await page.evaluate(() => ({
    retired: oldPaths.every((p) => !p.isConnected),
    freshEmphasis: !!document.querySelector('.folio .ink-emphasised path.ink-active'),
  }));
  assert.ok(remount.retired && remount.freshEmphasis);
  assert.deepEqual(pageErrors, []);
  console.log(
    JSON.stringify({ chrome: browser.version(), stable, remount, pageErrors: pageErrors }),
  );
} finally {
  try {
    await browser?.close();
  } finally {
    host?.kill();
    await rm(cabinet, { recursive: true, force: true });
  }
}
