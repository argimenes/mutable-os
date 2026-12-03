import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, stat, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
// Run against the normal desktop and, optionally, a second server with the same
// configured folder whose Cavern runtime has never started. Use a fresh browser profile.
const output = process.env.BENCHMARK_OUTPUT || 'docs/qualification/scroll-working-folder';
const desktop = process.env.SCROLL_DESKTOP_URL || 'http://localhost:3000/';
const standalone = process.env.SCROLL_STANDALONE_URL || new URL('/scroll', desktop).href;
const base = process.env.SCROLL_TEST_ROOT || 'vaults/imported';
const first = 'Draft of Keats.ink',
  second = '1507-02-13-[a7a41cd3].ink',
  sub = 'documents/michelangelo-letters';
const files = [first, sub + '/' + second, 'Notes.ink'];
await mkdir(output, { recursive: true });
function canvasPoint(el) {
  const r = el.getBoundingClientRect();
  for (let y = 40; y < r.height - 10; y += 18)
    for (let x = r.width - 22; x > 12; x -= 24) {
      const h = document.elementFromPoint(r.left + x, r.top + y);
      if (h && el.contains(h) && !h.closest('button,.space-sheet,dialog,nav,aside,header,footer'))
        return { x, y };
    }
}

async function stamps() {
  return Object.fromEntries(
    await Promise.all(
      files.map(async (f) => {
        const file = path.join(base, f),
          b = await readFile(file),
          s = await stat(file, { bigint: true });
        return [
          f,
          {
            sha256: createHash('sha256').update(b).digest('hex'),
            inode: String(s.ino),
            mtimeNs: String(s.mtimeNs),
            size: b.length,
          },
        ];
      }),
    ),
  );
}
const original = await stamps(),
  rootNames = (await readdir(base)).sort();
const browser = await chromium.launch({
  channel: 'chrome',
  headless: false,
  args: ['--window-size=1580,1040'],
});
const report = { browser: browser.version(), sources: original };
try {
  for (const [mode, url] of [
    ['desktop', desktop],
    ['standalone', standalone],
  ]) {
    const status = await (await fetch(new URL('/api/cavern/status', url))).json();
    const runtime = { active: !!status.Data?.current, indexPending: status.Data?.index?.pending ?? null };

    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 920 },
      reducedMotion: 'reduce',
    });
    const p = await ctx.newPage(),
      api = [],
      errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('request', (r) => {
      const u = new URL(r.url());
      if (u.pathname.startsWith('/api/')) api.push({ path: u.pathname, method: r.method() });
    });
    const add = p.locator('.space-header .scroll-add'),
      d = p.locator('.scroll-material-dialog[open]');
    const row = (n) => d.locator('.scroll-file-row').filter({ has: p.getByText(n, { exact: true }) });
    const button = (n) => d.getByRole('button', { name: n, exact: true });
    const home = d.getByTitle('Default working folder');
    const shot = async (n) => {
      await p.screenshot({ path: path.join(output, n + '.png') });
    };
    await p.goto(url, { waitUntil: 'domcontentloaded' });
    if (mode === 'desktop') await p.locator('[data-desktop-application="scrollspace"]').dblclick();
    const welcome = p.getByRole('button', { name: 'Begin exploring', exact: true });
    await welcome.click({ timeout: 60000 });
    const start = api.length;
    await add.click();
    await row(first).waitFor();
    assert.equal((await home.innerText()).trim(), path.basename(base));
    await row(first).click();
    await row(first).scrollIntoViewIfNeeded();
    console.log(mode, 'root selection');
    if (mode === 'desktop') await shot('01-working-folder');
    await button('Add selected').click();
    const sheet = p.locator('.space-sheet');
    const source =
      mode === 'desktop'
        ? sheet.locator('.reactive-standoff-flow').first()
        : sheet.locator('.scroll-file-view pre').first();
    await source.waitFor({ timeout: 35000 }).catch(async (e) => {
      console.log((await p.locator('body').innerText()).slice(-2000));
      throw e;
    });
    assert.equal(await sheet.count(), 1);
    if (mode === 'desktop') await shot('02-native-document');
    const addRequests = api.slice(start).filter((r) => !r.path.startsWith('/api/cavern/status'));
    console.log(mode, addRequests);
    // The editor sends a fire-and-forget foreground hint when opening a managed source.
    assert(
      !addRequests.some(
        (r) =>
          r.path !== '/api/retrieval/foreground' &&
          /discover|retrieval|establish|vault\/browse|\/save/.test(r.path),
      ),
    );
    await add.click();
    await row('documents').click();
    await row('michelangelo-letters').click();
    await button('Up one folder').click();
    await row('michelangelo-letters').click();
    await row(second).click();
    if (mode === 'desktop') await shot('03-subfolder-selection');
    await button('Close Add to Space').click();
    await add.click();
    await row(first).waitFor();
    await d.getByTitle('Last browsed folder').click();
    await row(second).waitFor();
    assert.equal(await button('Up one folder').isEnabled(), true);
    await row(second).click();
    await home.click();
    await row('Notes.ink').click();
    assert.equal((await d.locator('summary').innerText()).trim(), '2 selected');
    // Drag the selected pair from the live list onto the real canvas.
    const canvas = p.getByLabel('Space viewport');
    if (mode === 'desktop') {
      const target = await canvas.evaluate(canvasPoint);
      assert(target, 'Visible canvas drop target');
      await row('Notes.ink').dragTo(canvas, { targetPosition: target });
    } else await button('Add selected').click();
    await p.waitForFunction(
      () => document.querySelectorAll('.space-sheet').length === 3,
      {},
      { timeout: 25000 },
    );
    assert.equal(await d.count(), 0);
    console.log(mode, 'multi-selection passed');
    if (mode === 'standalone') await shot('04-standalone');
    // Leave a subdirectory as the last successful visit and verify restoration across reload.
    await add.click();
    await row('documents').click();
    await row('michelangelo-letters').click();
    await row(second).waitFor();
    await button('Close Add to Space').click();
    await p.reload({ waitUntil: 'domcontentloaded' });
    if (mode === 'desktop') await p.locator('[data-desktop-application="scrollspace"]').dblclick();
    await add.click();
    await row(first).waitFor();
    await d.getByTitle('Last browsed folder').click();
    await row(second).waitFor();
    await home.click();
    await row(first).waitFor();
    if (mode === 'desktop') {
      await button('Close Add to Space').click();
      // Chromium's native drag payload references an existing disk file outside the Vault.
      const external = path.resolve('artifacts/flint-b1.2/rich.mutable.json');
      const before = await readFile(external);
      const cdp = await ctx.newCDPSession(p);
      const offset = await canvas.evaluate(canvasPoint),
        box = await canvas.boundingBox();
      assert(offset && box);
      for (const type of ['dragEnter', 'dragOver', 'drop']) {
        await cdp.send('Input.dispatchDragEvent', {
          type,
          x: box.x + offset.x,
          y: box.y + offset.y,
          data: { items: [], files: [external], dragOperationsMask: 1 },
        });
      }
      await p.locator('.scroll-file-view pre').first().waitFor();
      assert.deepEqual(await readFile(external), before);
      report.externalNativeDrop = path.basename(external);
    }
    assert.deepEqual(errors, []);
    report[mode] = {
      runtime,
      initialFolder: path.basename(base),
      rootDocument: first,
      subfolder: sub,
      multiSelectCount: 2,
      drag: mode === 'desktop',
      placed: 3,
      restoredAfterReload: true,
      addRequests,
      errors,
    };
    await ctx.close();
  }
  assert.deepEqual(await stamps(), original);
  assert.deepEqual((await readdir(base)).sort(), rootNames);
  report.sourceStampsAndRootEntriesUnchanged = true;
  await writeFile(path.join(output, 'results.json'), JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser.close();
}
