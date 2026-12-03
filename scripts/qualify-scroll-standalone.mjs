// Set SCROLL_URL to a running client serving the production standalone route.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const temporary = await mkdtemp(path.join(tmpdir(), 'scroll-ordinary-')),
  output = process.env.BENCHMARK_OUTPUT || 'docs/qualification/scroll-arrival';
const folder = path.join(temporary, 'Reading room');
await mkdir(folder);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  await writeFile(
    path.join(folder, 'Reading notes.txt'),
    'Questions for a reading\n\nWhere do the two accounts agree?',
  );
  await mkdir(path.join(folder, 'Correspondence'));
  await writeFile(
    path.join(folder, 'Correspondence', 'Letter.txt'),
    'Dear friend,\n\nI am sending the catalogue as promised.',
  );
  const p = await browser.newPage({ viewport: { width: 1280, height: 820 }, reducedMotion: 'reduce' });
  await p.route('https://cdn.tailwindcss.com/**', (r) => r.abort());
  const errors = [],
    requests = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/')) requests.push(new URL(r.url()).pathname);
  });
  await p.addInitScript(() => {
    Object.defineProperty(window, 'showDirectoryPicker', { value: undefined });
    Object.defineProperty(window, 'showOpenFilePicker', { value: undefined });
  });
  const url = process.env.SCROLL_URL || 'http://127.0.0.1:4198/scroll',
    button = (s) => p.getByRole('button', { name: s, exact: true });
  const shot = (name) => p.screenshot({ path: path.join(output, name + '.png') });
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await button('Begin exploring').waitFor({ timeout: 90000 });
  const contrast = {};
  async function measure(label, element) {
    const { default: sharp } = await import('sharp');
    const { data, info } = await sharp(await element.screenshot())
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const counts = new Map();
    for (let y = 2; y < info.height - 2; y++)
      for (let x = 3; x < info.width - 3; x++) {
        const i = (y * info.width + x) * info.channels,
          key = data.subarray(i, i + 3).join(',');
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    const values = [...counts]
      .filter(([, count]) => count >= 4)
      .map(([rgb]) =>
        rgb
          .split(',')
          .map(Number)
          .map((v) => v / 255)
          .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)),
      )
      .map(([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b);
    contrast[label] = (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
    assert.ok(contrast[label] >= 4.5, label + ' contrast');
  }
  await measure('welcome heading', p.locator('.scroll-welcome h2'));
  await measure('welcome description', p.locator('.scroll-welcome>p'));
  await measure('primary action', button('Begin exploring'));
  await shot('welcome');
  await button('Begin exploring').click();
  await button('Search files').waitFor();
  await shot('empty');
  await button('Search files').click();
  const dialog = p.locator('dialog[open]');
  assert.equal(await dialog.getByRole('searchbox').evaluate((el) => el === document.activeElement), true);
  await dialog.locator('input[webkitdirectory]').setInputFiles(folder);
  await button('Reading notes.txt').waitFor();
  await shot('ordinary-folder-standalone');
  await button('Reading notes.txt').click();
  await button('Correspondence').click();
  await button('Letter.txt').click();
  await dialog.locator('summary').click();
  await shot('selection');
  await button('Add selected').click();
  await p.locator('.scroll-file-view pre').first().waitFor();
  await shot('placed');
  await p.setViewportSize({ width: 680, height: 680 });
  await shot('compact-populated');
  await p.locator('.space-header .scroll-add').click();
  await dialog
    .locator('input[type=file]')
    .first()
    .setInputFiles([
      { name: 'Verified.txt', mimeType: 'text/plain', buffer: Buffer.from('Verified') },
      { name: 'Unavailable.bin', mimeType: 'application/octet-stream', buffer: Buffer.from('Unsupported') },
    ]);
  await button('Add selected').click();
  await button('Add available (1)').waitFor();
  assert.equal(await p.locator('.space-sheet').count(), 2);
  await button('Add available (1)').click();
  await dialog.getByText(/Available materials added/).waitFor();
  await button('Add selected').click();
  await dialog.getByText(/Unsupported file type/).waitFor();
  await button('Close Add to Space').click();
  await button('Workspace menu').click();
  await button('Undo arrangement').click();
  assert.equal(await p.locator('.space-sheet').count(), 2);

  // Reopen a saved logical reference without its former session-local FileList.
  const manifest = await p.evaluate(async () => {
    const { newSpace } = await import('/src/features/scrollspace/manifest.ts');
    const m = newSpace('Reading notes');
    const body = new TextEncoder().encode('Questions for a reading\n\nWhere do the two accounts agree?');
    const sha256 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', body)), (n) =>
      n.toString(16).padStart(2, '0'),
    ).join('');
    return {
      ...m,
      schemaVersion: 8,
      tethers: [],
      composition: (await import('/src/features/scrollspace/composition.ts')).emptyComposition(),
      resources: [
        {
          ref: 'reading',
          kind: 'linked-file',
          resourceId: crypto.randomUUID(),
          file: { name: 'Reading notes.txt', format: 'text', sha256 },
        },
      ],
      surfaces: [
        { id: crypto.randomUUID(), type: 'file-material', ref: 'reading', x: 48, y: 48, width: 480, z: 0 },
      ],
    };
  });
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.locator('.space-header').waitFor();
  await p.locator('input[accept=".scroll"]').setInputFiles({
    name: 'Reading.scroll',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(manifest)),
  });
  await button('Locate file…').first().waitFor({ timeout: 12000 });
  await shot('recovery-compact');
  await p.locator('.scroll-file-view input').setInputFiles(path.join(folder, 'Reading notes.txt'));
  await p.locator('.scroll-file-view pre').waitFor();
  const wav = Buffer.alloc(44 + 8000);
  wav.write('RIFF');
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(8000, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(8000, 40);
  wav.fill(128, 44);
  for (const [sample, ready] of [
    [
      'docs/design/scroll-arrival/Marmoreal-Luminous.pdf',
      () => document.querySelector('.scroll-file-view .textLayer span'),
    ],
    [
      { name: 'Silence.wav', mimeType: 'audio/wav', buffer: wav },
      () => document.querySelector('.scroll-file-view audio')?.readyState >= 1,
    ],
    [
      'src/assets/hosted/backgrounds/video/green-aurora.mp4',
      () => document.querySelector('.scroll-file-view video')?.videoWidth > 0,
    ],
    [
      'vaults/imported/documents/michelangelo-letters/1507-02-13-[a7a41cd3].ink',
      () => document.querySelector('.scroll-file-view pre')?.textContent.includes('Bologna'),
    ],
  ]) {
    await button('Space menu').click();
    await button('New Space').click();
    await p.locator('.space-header .scroll-add').click();
    await dialog.locator('input[type=file]').first().setInputFiles(sample);
    await button('Add selected').click();
    await p.waitForFunction(ready, undefined, { timeout: 25000 });
    assert.equal(await p.locator('.scroll-file-view [role=alert]').count(), 0);
  }
  assert.equal(requests.filter((p) => /discover|scrollspace\/list|retrieval/.test(p)).length, 0);
  assert.deepEqual(errors, []);
  await writeFile(
    path.join(output, 'standalone.json'),
    JSON.stringify(
      {
        browser: browser.version(),
        requests,
        errors,
        folderInput: true,
        explicitRelink: true,
        partialRetry: true,
        media: ['PDF', 'WAV', 'MP4', 'native reading'],
        compositedContrast: contrast,
      },
      null,
      2,
    ) + '\n',
  );
  await (await import('./qualify-scroll-grants.mjs')).qualifyGrants(browser, url, output);
} finally {
  await browser.close();
  await rm(temporary, { recursive: true, force: true });
}
