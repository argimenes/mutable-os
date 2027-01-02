/** Q2. One isolated Chrome journey against the actual bundle. Run after
 * build:mutable with a new scratch directory. Only the fixture origin serves
 * test data. Keep launch credentials, settings paths and addresses out of logs.
 * Glossary. [Desktop](../../../ontology/glossary.md#term-desktop) is the client.
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) is disposable here. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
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
const media = createServer((request, response) => {
  if (request.url === '/pending') return; // A loading candidate for explicit Cancel.
  if (request.url !== '/movie.mp4') {
    response.writeHead(404);
    response.end();
    return;
  }
  response.writeHead(200, {
    'Content-Type': 'video/mp4',
    'Content-Length': movie.length,
    'Cache-Control': 'no-store',
  });
  response.end(movie);
});
media.listen(0, '127.0.0.1');
await once(media, 'listening');
const origin = 'http://127.0.0.1:' + media.address().port;
const host = spawn(process.execPath, ['--experimental-strip-types', 'mutable/server.mjs', '--cabinet', cabinet], {
  cwd: root,
  env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: settings },
  stdio: ['ignore', 'pipe', 'inherit'],
});
const launch = once(host.stdout, 'data');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: 'no-preference' });
page.setDefaultTimeout(7000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
let changes = 0,
  resolutions = 0; // Cumulative Profile writes and external movie requests only.
page.on('request', (request) => {
  if (request.url().endsWith('/file') && request.postDataJSON().op === 'identity-update') changes++;
  if (request.url() === origin + '/movie.mp4') resolutions++;
});
const button = (name) => page.getByRole('button', { name, exact: true });
const chooser = page.locator('#background-chooser');
const choose = (name, value) => chooser.locator('[name=' + name + ']').selectOption(value);
const video = page.locator('.desktop-scene video');
const image = page.locator('.desktop-scene img');
const field = page.locator('article.folio:visible .flow').filter({ hasText: 'Michelangelo at work.' }).first();
const pane = page
  .locator('.pane')
  .filter({ has: page.locator('article.folio') })
  .first();
const bounds = () =>
  pane.evaluate((n) => [n.style.left, n.style.top, n.style.width, n.style.height, n.style.zIndex]);
const stored = async () =>
  JSON.parse(await readFile(join(settings, 'profiles.json'), 'utf8')).profiles[0].background;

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

/** Select a direct URL through the chooser, including a held or failed
 * fixture response. The caller observes settlement or cancellation. */
async function requestVideo(path) {
  await button('Background…').click();
  await choose('family', 'video');
  await choose('preset', 'web');
  await choose('fit', 'contain');
  await chooser.locator('[name=address]').fill(origin + path);
  await button('Apply').click();
}

/** Observe real surface loss via CSS layout and ResizeObserver, without
 * mutating controller state or synthesising media events. */
async function conceal(hidden) {
  await page.locator('#desk').evaluate((desk, value) => {
    desk.style.display = value ? 'none' : '';
  }, hidden);
  await page.waitForFunction((value) => {
    const text = document.querySelector('.scene-status').textContent;
    return value ? text.includes('Suspended') : !text.includes('Suspended');
  }, hidden);
}

try {
  const url = String((await launch)[0]).match(/http:\/\/127\.0\.0\.1:\d+\/#[\w-]+/)[0];
  console.log('Chrome', browser.version());
  await page.goto(url);
  await page.locator('#notice').filter({ hasText: 'Cabinet open' }).waitFor();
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
  await choose('preset', 'wood');
  await button('Apply').click();
  await image.waitFor({ state: 'attached' });
  assert.equal(await image.evaluate((n) => n.complete && n.naturalWidth > 0 && n.style.objectFit), 'cover');
  assert.equal((await stored()).value, 'wood');
  await button('Background…').click();
  await choose('fit', 'contain');
  await button('Apply').click();
  await chooser.waitFor({ state: 'hidden' });
  assert.equal(await image.evaluate((n) => n.style.objectFit), 'contain');
  assert.deepEqual(await bounds(), initial);
  assert.ok(
    await field.evaluate((n) => {
      const box = n.getBoundingClientRect();
      return (
        !!document.elementFromPoint(box.x + 3, box.y + 3)?.closest('.pane') &&
        getComputedStyle(document.querySelector('.desktop-scene')).pointerEvents === 'none'
      );
    }),
  );
  console.log('Wood decoded, Cover → Fit, editor hit above passive layer. Bounds', initial);
  await button('Background…').click();
  await choose('preset', 'file');
  await chooser.locator('[type=file]').setInputFiles(join(root, 'dist/mutable/backgrounds/images/clouds.jpg'));
  await button('Apply').click();
  await chooser.waitFor({ state: 'hidden' });
  assert.ok(await image.evaluate((n) => n.src.startsWith('blob:') && n.naturalWidth > 0));
  assert.equal((await stored()).value, 'clouds.jpg');
  console.log('Picker decoded local image. Stored name only.');
  await requestVideo('/movie.mp4');
  await moving();
  assert.deepEqual(await video.evaluate((v) => [v.muted, v.loop]), [true, true]);
  await button('Pause').press('Space');
  await page.waitForFunction(() => document.querySelector('video').paused);
  await button('Play').click();
  await moving();
  await button('Loop').click();
  assert.equal(await video.evaluate((v) => v.loop), false);
  await button('Loop').click();
  await button('Enable sound').click();
  assert.equal(await video.evaluate((v) => v.muted), false);
  console.log('Moving native video, keyboard Pause, pointer Play, loop and unmute');
  await conceal(true);
  assert.deepEqual(await video.evaluate((v) => [v.paused, v.muted]), [true, true]);
  await conceal(false);
  await moving();
  await button('Pause').click();
  await conceal(true);
  await conceal(false);
  assert.ok(await video.evaluate((v) => v.paused));
  await button('Play').click();
  await moving();
  console.log('Surface resumed muted. Explicit Pause survived concealment.');
  const work = [changes, resolutions];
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
  assert.deepEqual([changes, resolutions], work);
  await moving();
  console.log('Window moved and resized', placed, 'Edit and Undo, no settings writes or movie loads.');
  const incumbent = await video.elementHandle();
  await requestVideo('/pending');
  await chooser.getByRole('status').filter({ hasText: 'Loading' }).waitFor();
  await button('Cancel').click();
  await requestVideo('/missing');
  await chooser.getByRole('status').filter({ hasText: 'Cannot load' }).waitFor();
  await button('Cancel').click();
  await button('Background…').click();
  await choose('family', 'youtube');
  assert.ok(await button('Apply').isDisabled());
  await button('Cancel').click();
  assert.ok(await incumbent.evaluate((v) => v.isConnected && !v.paused));
  assert.deepEqual([changes, resolutions], work);
  assert.deepEqual(await bounds(), placed);
  console.log('Cancelled, failed and unavailable choices preserved the same playing incumbent.');
  const remembered = await stored();
  assert.deepEqual(remembered, {
    version: 1,
    kind: 'video',
    source: 'web',
    value: origin + '/movie.mp4',
    fit: 'contain',
  });
  await page.goto('about:blank');
  await page.goto(url);
  await moving();
  assert.ok(resolutions > work[1]);
  assert.equal(changes, work[0]);
  assert.deepEqual(await video.evaluate((v) => [v.muted, v.loop]), [true, true]);
  // Profile withdrawal retires the handle. Narrow layouts keep the same
  // controls in a keyboard-accessible disclosure on the restored scene.
  await page.locator('#local-profile summary').click();
  await page.getByLabel('Active Profile').selectOption({ index: 0 });
  await video.waitFor({ state: 'detached' });
  await page.getByLabel('Active Profile').selectOption({ index: 1 });
  await moving();
  await page.locator('#local-profile summary').click();
  await page.setViewportSize({ width: 1000, height: 850 });
  await button('Playback').press('Enter');
  await button('Pause').waitFor();
  console.log('Profile switch restored motion. Narrow playback disclosure is keyboard accessible.');
  const last = await video.elementHandle();
  await button('Remove background').click();
  await video.waitFor({ state: 'detached' });
  assert.ok(await last.evaluate((v) => v.paused && !v.hasAttribute('src')));
  assert.equal(await stored(), undefined);
  console.log('Reopened selected Profile, muted restoration, Remove cleared settings and released video.', {
    changes,
    resolutions,
  });
  assert.deepEqual(errors, []);
  console.log('PASS Q2');
} catch (error) {
  console.error(
    'Last status',
    await page.locator('#notice,.scene-status,#background-chooser [role=status]').allTextContents(),
    errors,
  );
  throw error;
} finally {
  await browser.close();
  host.kill();
  media.closeAllConnections();
  media.close();
}
