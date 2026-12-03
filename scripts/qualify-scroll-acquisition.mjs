import assert from 'node:assert/strict';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
export async function qualifyAcquisition({ page, url, root, base, output }) {
  const runs = [],
    requests = [],
    shell = page.getByLabel('Scroll application', { exact: true }),
    button = (name) => shell.getByRole('button', { name, exact: true });
  const click = (l) => l.evaluate((el) => el.click()),
    now = () => page.evaluate(() => performance.now());
  page.on('request', (r) => {
    const p = new URL(r.url()).pathname;
    if (p.startsWith('/api/')) requests.push(p);
  });
  for (let d = 0; d < 10; d++) {
    const location = path.join(root, 'Collection ' + d);
    await mkdir(location);
    await Promise.all(
      Array.from({ length: 100 }, (_, i) =>
        writeFile(path.join(location, 'Inventory ' + i + '.txt'), 'Catalogue entry ' + i),
      ),
    );
  }
  async function launch(on) {
    await page.goto(url + '?desktop&arrival=' + (on ? 'on' : 'off'));
    const desktop = page.locator('[data-desktop-application="scrollspace"]');
    await desktop.waitFor();
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('mutable.scroll.welcome-dismissed', 'true');
    });
    await desktop.dblclick();
    await (on ? button('Search files') : button('Add Document from Vault')).waitFor();
  }
  for (let i = 0; i < 5; i++)
    for (const enabled of i % 2 ? [true, false] : [false, true]) {
      await launch(enabled);
      const ix = requests.length;
      const t = await now();
      await click(button(enabled ? 'Search files' : 'Add Document from Vault'));
      const field = shell.getByRole('searchbox');
      await field.waitFor();
      const fieldMs = (await now()) - t,
        autofocus = await field.evaluate((el) => el === document.activeElement);
      const row = enabled ? button('letter.ink') : button('Add as Scroll');
      await row.first().waitFor();
      const firstResultsMs = (await now()) - t;
      const before = await now();
      await click(row.first());
      if (enabled) await click(button('Add selected'));
      await shell.locator('.reactive-standoff-flow').first().waitFor();
      const selectedMs = (await now()) - before;
      let recursiveMs;
      if (enabled) {
        await click(shell.locator('.space-header .scroll-add'));
        await shell.getByLabel('Scope').selectOption('descendants');
        const start = await now();
        await field.fill('Inventory 99.txt');
        await page.waitForFunction(
          () =>
            document.querySelectorAll('.scroll-file-row').length === 10 &&
            !document.querySelector('.scroll-file-list [role=status]'),
        );
        recursiveMs = (await now()) - start;
      }
      runs.push({
        enabled,
        i,
        fieldMs,
        firstResultsMs,
        autofocus,
        selectedMs,
        recursiveMs,
        requests: requests.slice(ix),
      });
    }
  // Typing before the working folder arrives must filter that one listing.
  // Holding the response makes a cancelled/restarted read observable on fast disks too.
  await launch(true);
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  const listingRoute = '**/api/native/files?*';
  await page.route(listingRoute, async (route) => {
    await held;
    await route.continue();
  });
  const searchStart = requests.length;
  try {
    const firstListing = page.waitForRequest(listingRoute);
    await button('Search files').click();
    await firstListing;
    await shell.getByRole('searchbox').pressSequentially('letter.ink');
  } finally {
    release();
  }
  const result = button('letter.ink');
  await result.waitFor();
  await page.unroute(listingRoute);
  const pendingFolderReads = requests.slice(searchStart).filter((p) => p === '/api/native/files').length;
  assert.equal(pendingFolderReads, 1);
  await shell.getByRole('searchbox').press('ArrowDown');
  assert(await result.evaluate((el) => el === document.activeElement));
  await page.keyboard.press('Space');
  await shell.getByText('1 selected', { exact: true }).waitFor();
  await page.keyboard.press('Enter');
  await shell.locator('.reactive-standoff-flow').first().waitFor();
  assert.equal(await shell.locator('.scroll-material-dialog[open]').count(), 0);
  assert.equal(await shell.locator('.space-sheet').count(), 1);

  await shell.locator('.space-header .scroll-add').click();
  await button('Collection 0').press('Enter');
  await button('Inventory 0.txt').press('Enter');
  await shell.locator('.scroll-file-view pre').waitFor();
  assert.equal(await shell.locator('.space-sheet').count(), 2);
  assert.equal(await shell.locator('.scroll-material-dialog[open]').count(), 0);

  const png = await readFile('src/assets/desktop-icons/scrollspace.png'),
    sha256 = createHash('sha256').update(png).digest('hex');
  const m = {
    ...base,
    resources: [],
    surfaces: [],
    schemaVersion: 8,
    tethers: [],
    composition: {
      groups: [],
      junctions: [],
      layers: { historical: true, canonical: false, proposed: true, junctions: true },
    },
  };
  delete m.principalOccurrenceId;
  for (let i = 0; i < 24; i++) {
    const name = 'Plate ' + i + '.png';
    await writeFile(path.join(root, name), png);
    m.resources.push({
      ref: 'r' + i,
      resourceId: 'image-' + i,
      kind: 'linked-file',
      locationHint: 'letters/' + name,
      file: { name, format: 'image', sha256 },
    });
    m.surfaces.push({
      id: 'p' + i,
      ref: 'r' + i,
      type: 'file-material',
      x: i * 4,
      y: i * 4,
      width: 480,
      z: i,
    });
  }
  await writeFile(path.join(root, 'Plates.scroll'), JSON.stringify(m));
  const media = [];
  for (let i = 0; i < 5; i++) {
    await launch(true);
    await click(button('Library'));
    await shell.getByRole('button', { name: /Plates.scroll/ }).waitFor();
    const ix = requests.length,
      start = await now();
    await click(shell.getByRole('button', { name: /Plates.scroll/ }));
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll('.scroll-file-view img')].filter((im) => im.complete && im.naturalWidth)
          .length === 24,
    );
    media.push({
      readyMs: (await now()) - start,
      requests: requests.slice(ix),
      editorFlows: await shell.locator('.reactive-standoff-flow').count(),
    });
  }
  assert.ok(media.every((row) => !row.editorFlows));
  await writeFile(
    path.join(output, 'acquisition.json'),
    JSON.stringify({ directoryFiles: 1000, folders: 10, pendingFolderReads, runs, denseImages: 24, media }, null, 2) + '\n',
  );
}
