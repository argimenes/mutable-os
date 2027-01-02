/** Offline maintenance only. Render each installed scene once with local Chrome.
 * Glossary. A [Desktop](../../../ontology/glossary.md#term-desktop) tile uses
 * a centre crop in image pixels. 360 × 184 covers the gallery at about 2x. */
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { presets } from '../../mutable/background-sources.mjs';
const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))(
  'playwright-core',
);
const browser = await chromium.launch({ channel: 'chrome' });
const out = new URL('../../mutable/background-thumbnails/', import.meta.url);
await mkdir(out, { recursive: true });
try {
  for (const { key, kind, path } of presets) {
    const page = await browser.newPage();
    const bytes = await readFile(new URL('../../../../src/assets/hosted' + path, import.meta.url));
    const jpg = await page.evaluate(
      async ({ kind, src }) => {
        const video = kind === 'video';
        const node = document.createElement(video ? 'video' : 'img');
        node.muted = true;
        await new Promise((resolve, reject) => {
          node.onerror = () => reject(Error('Local scene unavailable'));
          if (video) node.onloadeddata = resolve;
          else node.onload = resolve;
          node.src = src;
        });
        if (video)
          await new Promise((resolve) => {
            node.onseeked = resolve;
            node.currentTime = Math.min(1, node.duration / 2);
          });
        const width = node.videoWidth || node.naturalWidth,
          height = node.videoHeight || node.naturalHeight;
        const canvas = document.createElement('canvas');
        canvas.width = 360;
        canvas.height = 184;
        const scale = Math.max(360 / width, 184 / height);
        canvas
          .getContext('2d')
          .drawImage(node, (360 - width * scale) / 2, (184 - height * scale) / 2, width * scale, height * scale);
        return canvas.toDataURL('image/jpeg', 0.83).split(',')[1];
      },
      {
        kind,
        src: 'data:' + (kind === 'video' ? 'video/mp4' : 'image/jpeg') + ';base64,' + bytes.toString('base64'),
      },
    );
    await writeFile(new URL(kind + '-' + key + '.jpg', out), Buffer.from(jpg, 'base64'));
    await page.close();
  }
} finally {
  await browser.close();
}
