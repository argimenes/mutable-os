/** Drive three public compositions through the real Desktop. These independent browser
 * sessions have no Cabinet service and no bundled editor provider. Only the alternative
 * composition owns Document data. All observations use the visible controls or native DOM.
 *
 * Glossary
 * [Application](../../../ontology/glossary.md#term-definition) — provider installed in a given composition.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — continuous reading page lending its current capabilities.
 * [Scalar gap](../../../ontology/glossary.md#term-text-gap) — position between Unicode scalars in one paragraph.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(
  new URL('../../../../atlas-viewer/package.json', import.meta.url),
)('playwright-core');
const html = await readFile(new URL('../../mutable/index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../../mutable/style.css', import.meta.url), 'utf8');
/** Compile each registration catalogue separately. Empty and knowledge-only bundles
 * never import the alternative application or construct a resource resolver. */
async function compileComposition(installation) {
  const base = "import {startDesktop} from '@metamorphosis/chrysalis-i1/desktop/browser';";
  const entries = {
    empty: 'await startDesktop();',
    cardex: `import {createKnowledgeService,createCardexDefinition} from '@metamorphosis/chrysalis-i1/instruments';
      await startDesktop({definitions:[createCardexDefinition(createKnowledgeService())]});`,
    document: `import {createInstrumentDefinitions,createKnowledgeService} from '@metamorphosis/chrysalis-i1/instruments';
      import {newDocument,makeBlock,relation,createResolver,memoryStorage} from '@metamorphosis/chrysalis-i1/application';
      import {mediaServices} from '@metamorphosis/chrysalis-i1/media';
      import {createRenderingEnvironments} from '@metamorphosis/chrysalis-i1/html';
      import {createReadingDesk} from './qualification/sovereignty/single-document.mts';
      const media=mediaServices(),storage=memoryStorage(),resolver=createResolver({...media,storage});
      const seed=newDocument('field-notes','Florence appears in this folio.');
      // Twelve paragraphs exercise a real scroller and independent geometry per Text Block.
      for(let order=1;order<12;order++){
        const id='leaf-'+order;
        seed.blocks.push(makeBlock(id,'core/text@1',{text:order===11?'We return to Florence.':'A separate observation from folio '+(order+1)+'.'}));
        seed.relations.push(relation('edge-'+order,'owned','content',seed.root,seed.owner,id,order));
      }
      await storage.replace('reading.ink',null,JSON.stringify(seed));
      const edition={registry:media.registry,environment:createRenderingEnvironments(),readOnly:location.search==='?reader'};
      const book=createReadingDesk({title:'Notes on Florence',edition,open:signal=>resolver.open('reading.ink',{signal})});
      await startDesktop({definitions:[book,...createInstrumentDefinitions(createKnowledgeService())]});`,
  };
  const { outputFiles } = await build({
    absWorkingDir: root,
    stdin: {
      contents: base + entries[installation],
      resolveDir: root,
      sourcefile: installation + '-composition.mjs',
    },
    bundle: true,
    write: false,
    format: 'esm',
  });
  return outputFiles[0].text;
}
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = { browser: browser.version() };
const errors = [],
  unexpectedRequests = [];
/** Open one installation with the production shell HTML and stylesheet. Only bundled static
 * responses are available. A provider that tries to open a Cabinet is visible to the witness. */
async function openInstallation(key, search = '') {
  const bundle = await compileComposition(key);
  const page = await browser.newPage({ viewport: { width: 1400, height: 850 } });
  page.setDefaultTimeout(5000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('http://127.0.0.1:33333/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: html });
    if (path === '/app.js') return route.fulfill({ contentType: 'text/javascript', body: bundle });
    if (path === '/style.css') return route.fulfill({ contentType: 'text/css', body: css });
    if (!path.endsWith('.png') && path !== '/favicon.ico') unexpectedRequests.push(path);
    return route.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://127.0.0.1:33333/' + search);
  await page.getByText('Desktop ready', { exact: true }).waitFor();
  return page;
}
const launch = (page, name) =>
  page.locator('#launcher').getByRole('button', { name, exact: true }).click();
const closePanel = (page, name) =>
  page.getByRole('button', { name: 'Close ' + name, exact: true }).click();
try {
  const empty = await openInstallation('empty');
  assert.equal(await empty.locator('#launcher button').count(), 0);
  assert.equal(await empty.locator('.pane').count(), 0);
  results.empty = { launchers: 0, windows: 0 };
  await empty.close();

  const cardex = await openInstallation('cardex');
  assert.deepEqual(await cardex.locator('#launcher button').allTextContents(), ['Cardex']);
  await launch(cardex, 'Cardex');
  await cardex.getByRole('button', { name: 'New record' }).click();
  await cardex
    .getByRole('textbox', { name: 'name', exact: true })
    .fill('Independent catalogue entry');
  await cardex.getByLabel('aliases', { exact: true }).fill('Independent alias');
  await cardex.getByRole('button', { name: 'Apply changes' }).click();
  await cardex.getByRole('textbox', { name: 'Search records' }).fill('Independent alias');
  const sessionRow = cardex.getByRole('button', { name: /Independent catalogue entry/ });
  await sessionRow.click();
  await cardex.getByRole('button', { name: 'Soft delete' }).click();
  await sessionRow.waitFor({ state: 'detached' });
  await cardex.locator('.card-tools select').first().selectOption({ label: 'Deleted' });
  await sessionRow.click();
  await cardex.getByRole('button', { name: 'Restore record' }).click();
  await sessionRow.waitFor({ state: 'detached' });
  await cardex.locator('.card-tools select').first().selectOption({ label: 'Active' });
  await cardex.getByRole('button', { name: /Independent catalogue entry/ }).waitFor();
  await cardex.getByRole('button', { name: 'Document', exact: true }).click();
  await cardex.getByText('No open Document', { exact: true }).waitFor();
  await closePanel(cardex, 'Cardex');
  results.cardex = {
    otherApplications: 0,
    createdAndRetrieved: true,
    documentInspection: 'No open Document',
  };
  await cardex.close();

  const book = await openInstallation('document');
  assert.equal(await book.getByRole('button', { name: 'Flint', exact: true }).count(), 0);
  await launch(book, 'Reading desk');
  const passage = book.getByRole('textbox', { name: 'Passage' }).first();
  await passage.click();
  await book.keyboard.press('Home');
  await book.keyboard.down('Shift');
  for (let n = 0; n < 'Florence'.length; n++) await book.keyboard.press('ArrowRight');
  await book.keyboard.up('Shift');
  assert.equal(await book.evaluate(() => getSelection().toString()), 'Florence');
  await book.keyboard.press('Control+k');
  const query = book.getByRole('textbox', { name: 'Scry command' });
  await query.waitFor();
  assert.equal(await query.inputValue(), '*Florence');
  await book.getByRole('button', { name: /¶ 12/ }).waitFor();
  await book.getByRole('button', { name: 'Select all matches' }).click();
  await book.getByText('2 passage(s)', { exact: true }).waitFor();
  await book.getByRole('button', { name: 'Find entity', exact: true }).click();
  await query.fill('@Via Maggio');
  await book.getByRole('button', { name: 'Via Maggio', exact: true }).click();
  await book.getByRole('button', { name: 'Link passages', exact: true }).click();
  await query.waitFor({ state: 'detached' });
  await launch(book, 'LER');
  await book.getByRole('button', { name: 'Via Maggio · 2', exact: true }).click();
  const mentions = book.locator('button.mention');
  assert.deepEqual(await mentions.allTextContents(), ['Florence', 'Florence']);
  await mentions.last().click();
  await book.waitForFunction(
    () =>
      getSelection().anchorNode?.parentElement.closest('[contenteditable]') ===
      document.querySelectorAll('[contenteditable]')[11],
  );
  assert.equal(await book.evaluate(() => getSelection().toString()), 'Florence');
  await closePanel(book, 'LER');
  await launch(book, 'Minimap');
  const rows = book.getByRole('button', { name: /Go to paragraph/ });
  assert.equal(await rows.count(), 12);
  await book.locator('.minimap svg path').first().waitFor({ state: 'attached' });
  await rows.first().click();
  await book.waitForFunction(() => document.querySelector('article').scrollTop === 0);
  await rows.last().click();
  await book.waitForFunction(() => document.querySelector('article').scrollTop > 0);
  const shapes = await book.locator('.minimap svg path').count();
  const bottomScroll = await book.locator('article').evaluate((e) => e.scrollTop);
  await launch(book, 'Cardex');
  await book.getByRole('button', { name: 'Document', exact: true }).click();
  await book.getByText('Notes on Florence', { exact: true }).last().waitFor();
  await book.getByText(/2 local mentions/).waitFor();
  // A deliberate user save clears the last-writer guard before we close the source.
  await book.locator('article').click({ position: { x: 10, y: 10 } });
  await book.keyboard.press('Control+s');
  await closePanel(book, 'Reading desk');
  await book.locator('article').waitFor({ state: 'detached' });
  assert.equal(await book.locator('.minimap').count(), 0);
  assert.equal(await book.getByRole('button', { name: 'Close Cardex' }).count(), 1);
  await book.getByRole('button', { name: 'Document', exact: true }).click();
  await book.getByText('No open Document', { exact: true }).waitFor();
  results.alternative = {
    paragraphs: 12,
    literalHits: 2,
    collectiveLinkSegments: 2,
    navigatedMention: 'Florence',
    mapShapes: shapes,
    lastParagraphScrollCSSPixels: bottomScroll,
    optionalSummaryCount: 2,
    sourceCloseRetiredMap: true,
  };
  await book.close();

  const reader = await openInstallation('document', '?reader');
  await launch(reader, 'Reading desk');
  await reader.getByRole('textbox', { name: 'Passage' }).first().click();
  await reader.keyboard.press('Control+k');
  const readQuery = reader.getByRole('textbox', { name: 'Scry command' });
  await readQuery.fill('*Florence');
  await reader.getByRole('button', { name: /¶ 12/ }).waitFor();
  assert.equal(await reader.getByRole('button', { name: 'Link passages', exact: true }).count(), 0);
  await reader.keyboard.press('Escape');
  await readQuery.waitFor({ state: 'detached' });
  results.readOnly = { literalHits: 2, authoringActions: 0 };
  assert.deepEqual(errors, []);
  assert.deepEqual(unexpectedRequests, []);
  console.log(JSON.stringify({ ...results, errors, unexpectedRequests }, null, 2));
} finally {
  await browser.close();
}
