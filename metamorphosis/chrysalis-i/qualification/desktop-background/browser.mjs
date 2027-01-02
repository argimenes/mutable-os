/** Q2. One isolated Chrome journey against the actual bundle. Run after
 * build:mutable with a new scratch directory. Only the local host serves
 * test data. Keep launch credentials, settings paths and addresses out of logs.
 * Glossary. [Desktop](../../../ontology/glossary.md#term-desktop) is the client.
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) is disposable here. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fixture } from '../concertina/browser.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))(
  'playwright-core',
);
const root = fileURLToPath(new URL('../../', import.meta.url));
const cabinet = join(process.argv[2], 'Cabinet');
const settings = join(process.argv[2], 'Settings');
const movie = await readFile(join(root, 'dist/mutable/backgrounds/video/rain.mp4'));
await mkdir(cabinet);
await mkdir(settings);
(await fixture(cabinet)).l.close();

const browser = await chromium.launch({ channel: 'chrome' });
let host, page; // Exactly one running host and browser context per launch.
let writes = 0,
  uploads = 0,
  loads = 0,
  ranges = 0; // Cumulative relevant requests and successful partial responses.
const errors = [];
const saved = async () =>
  JSON.parse(await readFile(join(settings, 'profiles.json'), 'utf8')).profiles[0].background;

/** Launch a process with an empty browser context, never carrying a session
 * token, File or previous origin across the restart. */
async function launchDesktop() {
  host = spawn(process.execPath, ['--experimental-strip-types', 'mutable/server.mjs', '--cabinet', cabinet], {
    cwd: root,
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: settings },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const url = String((await once(host.stdout, 'data'))[0]).match(/http:\/\/127\.0\.0\.1:\d+\/#[\w-]+/)[0];
  page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'no-preference' });
  page.setDefaultTimeout(10000);
  page.on('pageerror', () => errors.push('page error'));
  await page.route('**/*', async (route) => {
    const request = route.request();
    const target = new URL(request.url());
    if (!['blob:', 'data:'].includes(target.protocol) && target.origin !== new URL(url).origin) {
      errors.push('unexpected external contact');
      return route.abort();
    }
    if (target.pathname === '/file' && request.postDataJSON()?.op === 'identity-update') writes++;
    if (target.pathname === '/profile-background') uploads++;
    if (target.pathname.startsWith('/backgrounds/') || target.pathname === '/draft') loads++;
    return route.continue();
  });
  page.on('response', (res) => {
    if (new URL(res.url()).pathname.startsWith('/profile-background/') && res.status() === 206) ranges++;
  });
  await page.goto(url);
  await page.locator('#notice').filter({ hasText: 'Cabinet open' }).waitFor();
  return new URL(url).port;
}
async function stopDesktop() {
  await page.context().close();
  const exited = once(host, 'exit');
  host.kill();
  await exited;
  host = undefined;
}
const shot = (name) => chooser.screenshot({ path: join(process.argv[2], name + '.png') });
const button = (name) => page.getByRole('button', { name, exact: true });
const open = () => button('Background…').click();
const click = (name) => chooser.getByRole('button', { name, exact: true }).click();
const apply = async () => {
  await click('Apply');
  await chooser.waitFor({ state: 'hidden' });
};
let chooser, video;
/** Require decoded motion instead of inferring it from a fulfilled Apply. */
async function moving() {
  await page.waitForFunction(() => {
    const v = document.querySelector('.desktop-scene video');
    return v && !v.paused && v.currentTime > 0 && v.readyState >= 2;
  });
  const time = await video.evaluate((v) => v.currentTime);
  await page.waitForFunction((t) => document.querySelector('.desktop-scene video').currentTime !== t, time);
}

/** Exercise the actual Window drag grip, measured in viewport CSS pixels. */
async function drag(target, dx, dy) {
  const box = await target.boundingBox();
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 5 });
  await page.mouse.up();
}

try {
  console.log('Chrome', browser.version());
  const firstPort = await launchDesktop();
  chooser = page.locator('#background-chooser');
  video = page.locator('.desktop-scene video');
  const image = page.locator('.desktop-scene img');
  const field = page.locator('article.folio:visible .flow').filter({ hasText: 'Michelangelo at work.' }).first();
  const pane = page
    .locator('.pane')
    .filter({ has: page.locator('article.folio') })
    .first();
  const bounds = () =>
    pane.evaluate((n) => [n.style.left, n.style.top, n.style.width, n.style.height, n.style.zIndex]);
  await page.locator('#local-profile summary').click();
  await page.getByLabel('New Profile name').fill('Studio');
  await page.getByLabel('Declared Actor name').fill('Author');
  await button('Create Profile').click();
  await page.waitForFunction(() => document.querySelector('[aria-label="Active Profile"]').options.length > 1);
  await page.getByLabel('Active Profile').selectOption({ index: 1 });
  await page.waitForFunction(() => !document.querySelector('[aria-label="Active Profile"]').disabled);
  await page.locator('#local-profile summary').click();
  await page.locator('.tree button').filter({ hasText: 'Artists.ink' }).first().click();
  await field.waitFor();
  const initial = await bounds();
  const desk = await page.locator('#desk').boundingBox();
  await page.mouse.click(desk.x + desk.width - 8, desk.y + desk.height - 8, { button: 'right' });

  const before = [writes, uploads, loads];
  await chooser.locator('.scene-tile:visible img').first().waitFor();
  assert.ok(await chooser.locator('[data-kind=image]').evaluate((n) => n === document.activeElement));
  await chooser.getByRole('button', { name: 'Green aurora', exact: true }).hover();
  await click('Green aurora');
  assert.equal(await chooser.locator('.scene-tile[aria-pressed=true]').count(), 1);
  assert.match(await chooser.locator('.scene-current').textContent(), /Theme/);
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.scene-tile:not([hidden]) img')].every((i) => i.naturalWidth > 0),
  );
  await shot('images');
  assert.deepEqual([writes, uploads, loads], before);
  await apply();
  assert.equal(await image.evaluate((n) => n.style.objectFit), 'cover');
  await open();
  await click('Fit');
  await apply();
  assert.equal(await image.evaluate((n) => n.style.objectFit), 'contain');
  assert.deepEqual(await bounds(), initial);
  const priorRequests = [writes, uploads, loads];
  await open();
  await click('Videos');
  await click('Rain');
  assert.equal(await chooser.locator('video').count(), 0);
  assert.equal(await video.count(), 0);
  assert.match(await chooser.locator('.scene-current').textContent(), /Green aurora/);
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.scene-tile:not([hidden]) img')].every((i) => i.naturalWidth > 0),
  );
  await shot('videos');
  await click('YouTube');
  assert.ok(await chooser.locator('[name=applyChoice]').isDisabled());
  assert.equal(await chooser.locator('iframe').count(), 0);
  await click('Videos');
  await click('Web address');
  await chooser.locator('[name=address]').fill('http://127.0.0.1:' + firstPort + '/draft');
  await page.keyboard.press('Escape');
  assert.ok(await button('Background…').evaluate((n) => n === document.activeElement));
  assert.deepEqual([writes, uploads, loads], priorRequests);
  assert.equal((await saved()).value, 'green-aurora');
  console.log(
    'Empty desk, focus, draft selection, Cover/Fit, static video tiles, unavailable YouTube, URL Escape, no preview contacts or writes',
  );
  await open();
  await click('Videos');
  await click('Rain');
  await apply();
  await moving();
  await button('Pause').press('Space');
  await page.waitForFunction(() => document.querySelector('.desktop-scene video').paused);
  await button('Play').click();
  await moving();
  const work = [writes, uploads, loads];
  const prior = await bounds();
  await drag(pane.locator('.titlebar').first(), 24, 14);
  const moved = await bounds();
  assert.notDeepEqual(moved.slice(0, 2), prior.slice(0, 2));
  await drag(pane.locator('.resize').first(), -32, -20);
  const placed = await bounds();
  assert.notDeepEqual(placed.slice(2, 4), moved.slice(2, 4));
  const textBlock = await field.evaluate((n) => n.closest('[data-block]').dataset.block);
  const editing = pane.locator('[data-block="' + textBlock + '"] .flow').first();
  const old = await editing.textContent();
  await field.click();
  await button('Enable sound').click();
  assert.ok(await field.evaluate((n) => n.contains(document.activeElement)));
  await page.keyboard.insertText('draft');
  assert.match(await editing.textContent(), /draft/);
  await button('Undo').first().click();
  assert.equal(await editing.textContent(), old);
  assert.deepEqual(await bounds(), placed);
  assert.deepEqual([writes, uploads, loads], work);
  await moving();
  console.log('Window moved and resized', placed, 'Edit and Undo, no settings writes or movie loads.');

  await open();
  const nativePicker = page.waitForEvent('filechooser');
  await click('Choose file');
  await (await nativePicker).setFiles({ name: 'Cloudburst.mp4', mimeType: 'video/mp4', buffer: movie });
  const keep = chooser.getByRole('checkbox', { name: 'Keep a local copy for this Profile' });
  assert.equal(await keep.isChecked(), false);
  await keep.check();
  assert.equal(uploads, 0);
  await shot('keep');
  await apply();
  await moving();
  assert.equal(uploads, 1);
  assert.equal((await saved()).source, 'managed');
  assert.ok(await video.evaluate((n) => n.muted && n.src.includes('/profile-background/')));
  assert.deepEqual(await bounds(), placed);
  assert.equal(await editing.textContent(), old);
  console.log(
    'Native chooser with memory-only File, Keep initially off, exactly one upload on Apply, muted owned playback',
  );
  await stopDesktop();
  const priorRanges = ranges;
  const nextPort = await launchDesktop();
  assert.notEqual(firstPort, nextPort);
  chooser = page.locator('#background-chooser');
  video = page.locator('.desktop-scene video');
  await moving();
  assert.ok(await video.evaluate((n) => n.muted && n.src.includes('/profile-background/')));
  assert.equal(uploads, 1);
  assert.ok(ranges > priorRanges);
  assert.equal(
    await page.getByLabel('Active Profile').evaluate((n) => n.selectedOptions[0].textContent.includes('Studio')),
    true,
  );
  console.log(
    'Fresh host PID and browser context, changed port, same Profile, muted advancing video, 206, no reselection',
  );
  await page.setViewportSize({ width: 330, height: 530 });
  await open();
  await click('Images');
  await click('High');
  assert.ok(
    await chooser.evaluate(
      (n) =>
        n.scrollWidth <= n.clientWidth &&
        n.getBoundingClientRect().right <= innerWidth &&
        n.getBoundingClientRect().bottom <= innerHeight,
    ),
  );
  assert.equal(
    await chooser
      .locator('.scene-tiles')
      .evaluate((n) => getComputedStyle(n).gridTemplateColumns.split(' ').length),
    1,
  );
  await click('Cancel');
  await moving();
  await open();
  await click('Remove');
  await chooser.waitFor({ state: 'hidden' });
  assert.equal(await video.count(), 0);
  assert.equal(await saved(), undefined);
  assert.deepEqual(await readFile(join(root, 'dist/mutable/backgrounds/video/rain.mp4')), movie);
  assert.deepEqual(errors, []);
  console.log(
    '330 × 530 single column, reachable Cancel and Remove, original intact, no external contacts or page errors',
  );
} finally {
  await browser.close();
  host?.kill();
}
