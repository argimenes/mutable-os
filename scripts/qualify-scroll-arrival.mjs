import { scrollSurfaceAction } from './qualify-scroll-controls.mjs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFile, readdir, writeFile, mkdir, symlink, rm } from 'node:fs/promises';

export async function qualify({ page, url, root, source, output, base }) {
  const shell = page.getByLabel('Scroll application', { exact: true });
  const button = (n) => shell.getByRole('button', { name: n, exact: true });
  const desktop = page.locator('[data-desktop-application="scrollspace"]');
  const time = () => page.evaluate(() => performance.now());
  const samples = [],
    requests = [],
    errors = [];
  page.on('request', (r) => {
    const p = new URL(r.url()).pathname;
    if (p.startsWith('/api/')) requests.push(p);
  });
  page.on('pageerror', (e) => errors.push(e.message));
  const frame = () =>
    page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const click = (l) => l.evaluate((el) => el.click());
  const shot = (n) => shell.screenshot({ path: path.join(output, n + '.png') });
  const provider = process.env.SCROLL_ARRIVAL_SUITE === 'journey';
  let index = { pending: true };
  if (provider)
    await page.route('**/api/cavern/**', (route) =>
      route.fulfill({
        json: {
          Success: true,
          Data: {
            current: { name: 'Letters', path: root, cavernGuid: 'qualification', session: 'qualification' },
            index,
          },
        },
      }),
    );
  async function start(enabled) {
    await page.goto(url + '?desktop&arrival=' + (enabled ? 'on' : 'off') + (provider ? '&provider' : ''));
    await desktop.waitFor();
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('mutable.scroll.welcome-dismissed', 'true');
      window.layoutReads = 0;
      const orig = Element.prototype.getBoundingClientRect;
      Element.prototype.getBoundingClientRect = function () {
        window.layoutReads++;
        return orig.call(this);
      };
    });
    const i = requests.length,
      t = await time();
    await desktop.evaluate((el) => el.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })));
    await (
      enabled ? shell.getByLabel('Space viewport') : shell.getByRole('button', { name: /Study.scroll/ })
    ).waitFor();
    return { arrivalMs: (await time()) - t, arrivalRequests: requests.slice(i) };
  }
  const file = path.join(root, 'Study.scroll'),
    initial = await readFile(source);
  await writeFile(file, JSON.stringify(base));
  await writeFile(path.join(root, 'Notes.txt'), 'Catalogue of the correspondence');
  const results = await start(true);
  assert.deepEqual(results.arrivalRequests, []);
  await mkdir(path.join(root, 'Subfolder', '.mutable'), { recursive: true });
  await symlink(source, path.join(root, 'outside.txt'));
  await page.route('**/api/retrieval/**', (r) => r.abort('internetdisconnected'));
  await page.route('**/api/native/vault/discover', (r) => r.abort('internetdisconnected'));
  let t = await time();
  await button('Search files').click();
  const dialog = page.getByRole('dialog', { name: 'Add to Space' });
  await dialog.getByRole('searchbox').waitFor();
  const searchFocusMs = (await time()) - t;
  await dialog.getByRole('button', { name: 'letter.ink', exact: true }).waitFor();
  assert.equal(await dialog.getByRole('button', { name: 'outside.txt' }).count(), 0);
  if (provider) {
    await dialog.getByText(/Indexing Cavern/).waitFor();
    await shot('index-updating');
    index = { coverage: { state: 'unknown' } };
    await dialog.getByText(/index needs attention/).waitFor();
  }
  if(provider)await shot('browsing-retrieval-offline');
  await dialog.getByRole('button', { name: 'letter.ink', exact: true }).click();
  await dialog.getByRole('button', { name: 'Notes.txt', exact: true }).click();
  t = await time();
  await dialog.getByRole('button', { name: 'Add selected' }).click();
  await shell.locator('.reactive-standoff-flow').first().waitFor();
  await shell.locator('.scroll-file-view pre').waitFor();
  const batchMs = (await time()) - t;
  assert.deepEqual(await readFile(source), initial);
  assert.equal(await shell.locator('.space-sheet').count(), 2);
  await shot('managed-context');
  await click(shell.locator('.space-header [aria-label^="Undo"]').first());
  assert.equal(await shell.locator('.space-sheet').count(), 0);
  await click(shell.locator('.space-header [aria-label^="Redo"]').first());
  await shell.locator('.reactive-standoff-flow').first().waitFor();
  await button('Save options').click();
  await button('Save Space').click();
  await shell.locator('.space-header').getByText('Saved', { exact: true }).waitFor();
  const saved = JSON.parse(await readFile(path.join(root, 'Untitled Space.scroll'), 'utf8'));
  assert.equal(saved.surfaces.length, 2);
  assert.equal(saved.schemaVersion, 8);
  const coordinates = () =>
    shell
      .locator('.space-sheet')
      .evaluateAll((nodes) =>
        nodes.map((n) => [n.dataset.occurrence, n.style.left, n.style.top, n.style.width]),
      );
  const beforeInspect = await coordinates();
  await button('Inspector').click();
  await button('Float').click();
  const size = button('Resize Inspector');
  await size.focus();
  await size.press('ArrowLeft');
  await size.press('ArrowDown');
  const occurrence = shell.locator('.scroll-inspector [data-occurrence-id]').first();
  await occurrence.hover();
  assert.equal(await shell.locator('.space-sheet[data-inspector-hover=true]').count(), 1);
  await shot('inspector');
  await button('Dock').click();
  await button('Close inspector').click();
  assert.deepEqual(await coordinates(), beforeInspect);
  assert.equal(await shell.locator('.space-sheet[data-inspector-hover=true]').count(), 0);
  assert.equal(await shell.locator('.scroll-save-status').innerText(), 'Saved');
  await writeFile(
    path.join(output, 'journey.json'),
    JSON.stringify(
      {
        searchFocusMs,
        batchMs,
        indexUnavailable: true,
        nestedRoot: true,
        inspectorStable: true,
        sourceUnchanged: true,
        undoRedo: true,
        manualSave: true,
      },
      null,
      2,
    ) + '\n',
  );
  await page.unroute('**/api/retrieval/**');
  await page.unroute('**/api/native/vault/discover');
  await rm(path.join(root, 'Subfolder'), { recursive: true });
  await rm(path.join(root, 'outside.txt'));
  if(provider){
    const sibling={...base,spaceId:crypto.randomUUID(),title:'Second study'};
    await writeFile(path.join(root,'Second.scroll'),JSON.stringify(sibling));
    await page.evaluate(id=>fixture.e.commandRegistry.execute('scrollspace.open',{targetKey:fixture.s.projection.state.rootKey,args:{documentId:id,vaultRoot:'letters'}}),base.resources[0].resourceId);
    await shell.getByRole('heading',{name:'Choose an associated Space'}).waitFor();
    assert.equal(await shell.getByRole('button',{name:/Study.scroll/}).count(),1);
    await shell.getByRole('button',{name:/Second.scroll/}).click();
    const flow=shell.locator('.reactive-standoff-flow').first();await flow.waitFor();
    await flow.evaluate(el=>{const h=fixture.e.mounts.resolveElement(el).handle;h.focus();h.restoreInlineSelection({anchor:4,head:4});});
    await scrollSurfaceAction(shell, 'Open in Flint');await page.locator('.flint-compact .reactive-standoff-flow').first().waitFor();
    await page.waitForFunction(()=>{
      const e=fixture.e,h=e.mounts.get(e.focus.state.focusedKey);
      return h?.captureInlineSelection?.()?.head===4;
    });
    await writeFile(path.join(output,'handoff.json'),JSON.stringify({associatedChoices:2,selected:'Second.scroll',restoredOffset:4},null,2)+'\n');
    return;
  }

  const catalog = 'vaults/imported/documents/michelangelo-letters',
    distinct = [base.resources[0]];
  await mkdir(path.join(root, 'Letters'));
  for (const name of (await readdir(catalog)).filter((n) => n.endsWith('.ink'))) {
    const bytes = await readFile(path.join(catalog, name)),
      id = JSON.parse(bytes).resourceId;
    if (distinct.some((r) => r.resourceId === id)) continue;
    distinct.push({
      ref: 'letter-' + distinct.length,
      kind: 'document',
      resourceId: id,
      locationHint: 'letters/Letters/' + name,
    });
    await writeFile(path.join(root, 'Letters', name), bytes);
    if (distinct.length === 100) break;
  }
  assert.equal(distinct.length, 100);
  for (const count of [1, 10, 100])
    for (const shared of count === 1 ? [true] : [true, false]) {
      const m = structuredClone(base);
      m.resources = shared ? [distinct[0]] : distinct.slice(0, count);
      m.surfaces = Array.from({ length: count }, (_, i) => ({
        ...base.surfaces[0],
        id: i ? 'paper-' + i : base.surfaces[0].id,
        ref: m.resources[shared ? 0 : i].ref,
        x: i * 1250,
      }));
      await writeFile(file, JSON.stringify(m));
      for (let run = 0; run < 3; run++)
        for (const enabled of run % 2 ? [true, false] : [false, true]) {
          const launch = await start(enabled);
          const ix = requests.length;
          if (enabled) await click(button('Library'));
          await shell.getByRole('button', { name: /Study.scroll/ }).waitFor();
          t = await time();
          await click(shell.getByRole('button', { name: /Study.scroll/ }));
          await shell.locator('.reactive-standoff-flow').first().waitFor();
          const firstPaperMs = (await time()) - t,
            readCount = () => page.evaluate(() => window.layoutReads);
          const mount = await shell.locator('.reactive-standoff-flow').count();
          const port = shell.getByLabel('Space viewport');
          const n = requests.length,
            l = await readCount();
          t = await time();
          await port.evaluate((el) => el.scrollBy(40, 0));
          await frame();
          const panMs = (await time()) - t;
          t = await time();
          await click(button('Zoom in'));
          await frame();
          const zoomMs = (await time()) - t;
          const cameraRequests = requests.slice(n);
          assert.ok(!cameraRequests.some((r) => r.includes('/discover')));
          const sample = {
            count,
            shared,
            enabled,
            run,
            ...launch,
            firstPaperMs,
            panMs,
            zoomMs,
            mount,
            cameraLayoutReads: (await readCount()) - l,
            cameraRequests,
            openRequests: requests.slice(ix),
          };
          samples.push(sample);
          await writeFile(
            path.join(output, 'managed.json'),
            JSON.stringify(
              { browser: page.context().browser().version(), searchFocusMs, batchMs, samples, errors },
              null,
              2,
            ) + '\n',
          );
        }
    }
  assert.deepEqual(errors, []);
}
