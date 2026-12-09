/**
 * Capture paired source and Mutable views for a fixed sample page of each unseen paper.
 * Wait for the PDF text layer and managed figures before recording overflow, sampled text and a resized review image.
 *
 * Glossary
 * [Frame](../../../metamorphosis/ontology/glossary.md#term-layout-frame) — One placed image, text slice or rule within an imported page layout.
 * [Source PDF](../../../metamorphosis/ontology/glossary.md#term-source-pdf) — The exact publication bytes from which the reader’s original placement and pagination were derived.
 * [Fixture](../../../metamorphosis/ontology/glossary.md#term-fixture) — A specified input document or temporary workspace used to reproduce the test.
 */
import { chromium } from 'playwright-core';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
const studyDirectory = fileURLToPath(new URL('.', import.meta.url));
const evidence = path.join(studyDirectory, 'evidence');
const url = process.env.FOLIO_TEST_URL ?? 'http://127.0.0.1:4176/experiments/folio/iii/';
const browser = await chromium.launch(
  process.env.CHROME_BIN
    ? {
        executablePath: process.env.CHROME_BIN,
      }
    : {
        channel: 'chrome',
      },
);
const page = await browser.newPage({
  viewport: {
    width: 1600,
    height: 1000,
  },
});
const pageObservations = [];
try {
  for (const [id, number] of [
    ['potnia', 2],
    ['teiphy', 3],
    ['corpora', 2],
    ['chronicle', 4],
    ['newspapers', 2],
  ]) {
    const { blocks } = JSON.parse(
      await readFile(path.join(studyDirectory, 'generated', id + '.ink')),
    ).document;
    const sourcePages = blocks[0].properties.metadata.folio.pages;
    await page.goto(url + '?file=' + id + '.ink', {
      waitUntil: 'commit',
    });
    await page.waitForFunction(() => window.folioIII?.metrics.openMs, undefined, {
      timeout: 90000,
    });
    await page
      .getByRole('button', {
        name: 'References',
        exact: true,
      })
      .click();
    await page
      .getByRole('button', {
        name: 'Reveal left leaf',
      })
      .click();
    await page.getByLabel('Mutable Folio page').selectOption(String(number));
    await page.getByLabel('Original PDF page').selectOption(String(number));
    await page.waitForFunction(
      () =>
        document.querySelector('.textLayer span') &&
        !document.querySelector('.folio-pdf')?.parentElement.querySelector('output'),
    );
    await page.waitForFunction(() =>
      [...document.querySelectorAll('.folio-sheet img')].every(
        (img) => img.complete && img.naturalWidth > 0,
      ),
    );
    const details = await page.evaluate(() => {
      const frames = [...document.querySelectorAll('.composed-frame')];
      return {
        /** Number of mounted composed frames on the sample page. */
        frames: frames.length,
        /** Mounted frames whose scroll width exceeds their client width by over two CSS pixels. */
        horizontalOverflow: frames.filter((e) => e.scrollWidth > e.clientWidth + 2).length,
        /** Excerpts of at most 110 UTF-16 code units from the first four composed frames. */
        text: frames.slice(0, 4).map((e) => e.innerText.slice(0, 110)),
        /** First 160 UTF-16 code units from the PDF text layer. */
        sourceSample: document.querySelector('.textLayer').textContent.slice(0, 160),
        /** Rounded visible sheet height in viewport CSS pixels. */
        sheetHeight: Math.round(
          document.querySelector('.folio-sheet').getBoundingClientRect().height,
        ),
      };
    });
    const viewportImage = await page.screenshot();
    await sharp(viewportImage)
      .resize(1050)
      .jpeg({
        quality: 76,
      })
      .toFile(path.join(evidence, id + '-comparison.jpg'));
    pageObservations.push({
      id,
      samplePage: number,
      sourceHeight: sourcePages[number - 1].height,
      ...details,
    });
  }
  await writeFile(
    path.join(evidence, 'sample-pages.json'),
    JSON.stringify(pageObservations, null, 2) + '\n',
  );
} finally {
  await browser.close();
}
