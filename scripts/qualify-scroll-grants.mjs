// Chrome automation supplies real origin-private handles at the OS chooser boundary.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
export async function qualifyGrants(browser, url, output) {
  const p = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await p.route('https://cdn.tailwindcss.com/**', (r) => r.abort());
  await p.addInitScript(() => {
    window.showDirectoryPicker = async () =>
      (await navigator.storage.getDirectory()).getDirectoryHandle('Documents');
    window.showSaveFilePicker = async () =>
      (await navigator.storage.getDirectory()).getFileHandle('Study.scroll', { create: true });
  });
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
  const button = (n) => p.getByRole('button', { name: n, exact: true }),
    dialog = p.locator('.scroll-material-dialog[open]');
  await button('Begin exploring').waitFor({ timeout: 90000 });
  await button('Begin exploring').click();
  const camera = p.getByLabel('Space viewport');
  assert.equal(await camera.evaluate((el) => el === document.activeElement), true);
  await p.evaluate(async () => {
    const dir = await (
      await navigator.storage.getDirectory()
    ).getDirectoryHandle('Documents', { create: true });
    const f = await dir.getFileHandle('Catalogue.txt', { create: true }),
      w = await f.createWritable();
    await w.write('A catalogue of letters.');
    await w.close();
  });
  await button('Search files').click();
  await button('Choose folder…').click();
  await button('Catalogue.txt').waitFor();
  const box = await camera.boundingBox();
  await button('Catalogue.txt').dragTo(camera, { targetPosition: { x: box.width - 45, y: box.height - 45 } });
  await p.locator('.scroll-file-view pre').first().waitFor({ timeout: 8000 });
  assert.equal(await dialog.count(), 0);
  const filesBefore = await p.evaluate(async () =>
    Array.fromAsync((await navigator.storage.getDirectory()).keys()),
  );
  assert.deepEqual(filesBefore, ['Documents']);
  await button('Save options').click();
  await button('Save Space').click();
  await p
    .locator('.scroll-save-status')
    .filter({ hasText: /^Saved$/ })
    .waitFor();
  const saved = () =>
    p.evaluate(async () =>
      JSON.parse(
        await (
          await (await (await navigator.storage.getDirectory()).getFileHandle('Study.scroll')).getFile()
        ).text(),
      ),
    );
  const original = await saved();
  assert.equal(original.resources.length, 1);
  await button('Space menu').click();
  await p.getByLabel('Restore last saved Space on launch').check();
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.locator('.scroll-file-view pre').first().waitFor();
  assert.equal(await p.locator('.scroll-file-view pre').first().innerText(), 'A catalogue of letters.');
  await camera.evaluate((el) => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(['Independent source'], 'Second.txt', { type: 'text/plain' }));
    const r = el.getBoundingClientRect();
    el.dispatchEvent(
      new DragEvent('drop', {
        dataTransfer: transfer,
        clientX: r.x + 130,
        clientY: r.y + 80,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await p.waitForFunction(() => document.querySelectorAll('.space-sheet').length === 2);
  await p.evaluate(async () => {
    const f = await (await navigator.storage.getDirectory()).getFileHandle('Study.scroll'),
      w = await f.createWritable();
    await w.write('External replacement');
    await w.close();
  });
  await button('Save options').click();
  await button('Save Space').click();
  await p.locator('.scroll-save-status').filter({ hasText: 'Save failed' }).waitFor();
  assert.equal(
    await p.evaluate(
      async () =>
        await (
          await (await (await navigator.storage.getDirectory()).getFileHandle('Study.scroll')).getFile()
        ).text(),
    ),
    'External replacement',
  );
  await p.screenshot({ path: path.join(output, 'save-conflict.png') });
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.locator('.scroll-restore').waitFor();
  await p.screenshot({ path: path.join(output, 'restore-failure.png') });
  await p.locator('.scroll-restore').getByRole('button', { name: 'Retry' }).click();
  await p.locator('.scroll-restore').getByRole('button', { name: 'New Space' }).click();
  await button('Search files').waitFor();
  await button('Search files').click();
  await p.keyboard.press('Escape');
  assert.equal(await dialog.count(), 0);
  await p.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await p.setViewportSize({ width: 700, height: 750 });
  await p.evaluate(() => {
    document.documentElement.style.zoom = '2';
  });
  await p.locator('.space-header .scroll-add').click();
  await dialog.getByRole('searchbox').waitFor();
  const nav = await dialog.evaluate((el) => ({
    w: el.clientWidth,
    content: el.scrollWidth,
    h: el.clientHeight,
  }));
  assert.ok(nav.w > 150 && nav.w + 2 >= nav.content);
  await writeFile(
    path.join(output, 'grants.json'),
    JSON.stringify(
      {
        browser: browser.version(),
        realOPFSHandles: true,
        drag: true,
        drop: true,
        reopen: true,
        guardedConflict: true,
        restoreRecovery: true,
        forcedColorsAtCssZoom: nav,
      },
      null,
      2,
    ) + '\n',
  );
  await p.close();
}
