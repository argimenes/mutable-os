/** Exercise independently installed CARDex reader and writer roles, using records
 * read from the historical witness. The writer is a controlled acknowledgement
 * loss fixture. It never writes the historical sample. Chrome owns the real DOM.
 *
 * Glossary
 * [Application](../../../ontology/glossary.md#term-definition) — independent recipient of an authenticated reader or writer.
 * [Trait](../../../ontology/glossary.md#concept-trait) — a Claim attributed to a subject.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import { extractHistoricalKnowledge, specimens } from './historical-extract.mjs';

const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(join(pkg, '../../atlas-viewer/package.json'))('playwright-core');
const root = mkdtempSync(join(tmpdir(), 'independent-cardex-'));
let browser;
try {
  const cabinet = join(root, 'cabinet');
  const manifest = extractHistoricalKnowledge(process.argv[2], cabinet);
  const authority = openCabinetKnowledge(cabinet);
  let trait, event, entity;
  try {
    trait = authority.inspect('claims', manifest.originalAnnotation.lexicalValue, 'codex/trait-reference');
    event = authority.inspect('claims', specimens.event, 'codex/claim-reference');
    entity = authority.inspect('entities', trait.record.participants.find(row => row.role === 'Subject').target.id);
  } finally { authority.close(); }

  const sdk = await build({ stdin: { contents: [
    'export { createCardexDefinition } from "@metamorphosis/chrysalis-i1/instruments";',
    'export { openScholarlyInspection } from "./extensions/edition-scholarly-inspection.mjs";',
  ].join('\n'), resolveDir: pkg }, bundle: true, write: false, format: 'iife', globalName: 'reviewSDK' });
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage();
  page.setDefaultTimeout(3500);
  await page.route('http://localhost/review', route => route.fulfill({ contentType: 'text/html',
    body: '<main></main><div id="notice"></div>' }));
  await page.goto('http://localhost/review');
  await page.addScriptTag({ content: sdk.outputFiles[0].text });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.evaluate(({ trait, event, entity, cabinet }) => {
    const root = document.querySelector('main');
    window.data = { trait, event, entity, cabinet };
    window.requests = [];
    window.mountDefinition = definition => {
      window.owner?.abort();
      root.replaceChildren();
      window.owner = new AbortController();
      window.application = definition.start({ signal: owner.signal, window: () => ({ body: root }) });
    };
    window.reader = {
      families: ['claims', 'entities'],
      async search(family) { return { rows: family === 'claims' ? [trait.record] : [entity.record], hasMore: false }; },
      async inspect(family, target) {
        requests.push({ family, target });
        if (target?.cabinet !== cabinet) return { status: 'unqualified' };
        return family === 'claims' ? trait : entity;
      },
      async resolve() { throw Error('Unqualified lookup is inadmissible for this provider'); },
      observe() { return () => {}; },
    };
    mountDefinition(reviewSDK.createCardexDefinition({ reader }));
  }, { trait, event, entity, cabinet: manifest.cabinet });

  const button = name => page.getByRole('button', { name, exact: true });
  assert.equal(await button('Relationships').count(), 0);
  assert.equal(await button('New record').isVisible(), false);
  await page.locator('.record-row').first().click();
  await button('The country round Prato').click();
  await page.getByRole('heading', { name: 'The country round Prato' }).waitFor();
  assert.equal((await page.evaluate(() => requests.at(-1))).target.cabinet, manifest.cabinet);

  await page.evaluate(() => {
    window.writes = [];
    window.writerCabinet = data.cabinet;
    const writer = {
      async identify() { return writerCabinet; },
      async write(family, patch, condition) {
        writes.push({ family, patch, condition });
        if (writes.length === 1) throw Object.assign(Error('Acknowledgement unavailable'), { code: 'uncertain' });
        return { ...patch, revision: 0, cabinet: writerCabinet };
      },
    };
    window.mixed = reviewSDK.createCardexDefinition({ reader, entityWriter: writer });
    mountDefinition(mixed);
  });
  assert.equal(await button('New record').isVisible(), false);
  await button('Entities').click();
  await button('New record').click();
  await page.getByLabel('name', { exact: true }).fill('Independent writer');
  await button('Apply changes').click();
  await button('Retry submitted operation').waitFor();
  assert.equal(await page.evaluate(() => application.canClose()), false);
  await button('Claims').click();
  assert.equal(await button('Retry submitted operation').isVisible(), true);
  // Forced retirement/reopening through the same installed Application definition.
  await page.evaluate(() => mountDefinition(mixed));
  await button('Retry submitted operation').click();
  await page.getByText('Entity saved', { exact: true }).waitFor();
  const writes = await page.evaluate(() => writes);
  assert.equal(writes.length, 2); assert.deepEqual(writes[1], writes[0]);
  // Independently granted foreign Cabinet writer cannot edit an equal versioned record.
  await page.evaluate(() => { writerCabinet = crypto.randomUUID(); mountDefinition(mixed); });
  await button('Entities').click();
  await page.locator('.record-row').first().click();
  await page.waitForFunction(() => document.querySelector('.record-form').textContent.length > 0);
  assert.equal(await button('Apply changes').isVisible() && await button('Apply changes').isEnabled(), false);

  const scholarly = await page.evaluate(async () => {
    owner.abort(); const root = document.querySelector('main'); root.replaceChildren();
    const header = (id, result, trait) => ({ header: { id, value: result.record.id,
      type: trait ? 'mutable/trait-reference@1' : 'mutable/claim-reference@1' } });
    const hits = [header(1, data.trait, true), header(2, data.event, false)];
    const deferred = Promise.withResolvers();
    const requests = [];
    const interval = new AbortController();
    reviewSDK.openScholarlyInspection(root, hits, interval.signal, undefined, undefined, async (source, id) => {
      requests.push({ source, id });
      return id === data.trait.record.id ? deferred.promise : data.event;
    });
    await new Promise(resolve => setTimeout(resolve));
    deferred.resolve(data.trait);
    await new Promise(resolve => setTimeout(resolve));
    const dialog = root.querySelector('dialog');
    const claimSections = [...dialog.children].map(el => el.textContent);
    const ownTrait = claimSections.some(text => text.includes(data.trait.record.id) &&
      text.includes('The country round Prato') && text.includes('Characteristic') && !text.includes(data.event.record.id));
    const ownEvent = claimSections.some(text => text.includes(data.event.record.id) && text.includes('Subject') && !text.includes(data.trait.record.id));
    interval.abort();
    const outgoing = new AbortController(), late = Promise.withResolvers();
    reviewSDK.openScholarlyInspection(root, hits.slice(0, 1), outgoing.signal, undefined, undefined, () => late.promise);
    await new Promise(resolve => setTimeout(resolve));
    outgoing.abort();
    late.resolve(data.trait);
    await new Promise(resolve => setTimeout(resolve));
    const closedDialogsRemaining = root.querySelectorAll('dialog').length;
    let archiveCalls = 0;
    const archive = async id => { archiveCalls++; return { id, type: 'Trait', name: 'Archived name' }; };
    const missing = new AbortController();
    reviewSDK.openScholarlyInspection(root, hits.slice(0, 1), missing.signal, archive, undefined,
      async () => ({ status: 'unavailable' }));
    await new Promise(resolve => setTimeout(resolve));
    const unavailable = root.querySelector('dialog').textContent;
    const canonicalFailureEnteredArchive = archiveCalls > 0;
    missing.abort();
    const archived = new AbortController();
    reviewSDK.openScholarlyInspection(root, hits.slice(0, 1), archived.signal, archive);
    await new Promise(resolve => setTimeout(resolve));
    const archiveReading = root.querySelector('dialog').textContent;
    archived.abort();
    return { ownTrait, ownEvent, closedDialogsRemaining, requests, unavailable, canonicalFailureEnteredArchive, archiveReading };
  });
  assert.equal(scholarly.ownTrait, true); assert.equal(scholarly.ownEvent, true);
  assert.equal(scholarly.closedDialogsRemaining, 0); assert.equal(scholarly.requests.length, 2);
  assert.equal(scholarly.canonicalFailureEnteredArchive, false);
  assert.match(scholarly.unavailable, /unavailable/i);
  assert.ok(scholarly.unavailable.includes(trait.record.id));
  assert.match(scholarly.archiveReading, /(?:archive|catalogue) (?:label|reading)/i);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ chrome: browser.version(), readOnlyFamilies: ['claims','entities'],
    endpointQualified: true, uncertainWrites: writes.length, identicalOperationAndPatch: true,
    foreignWriterEditEnabled: false, scholarly, pageErrors: errors }, null, 2));
} finally { await browser?.close(); rmSync(root, { recursive: true, force: true }); }
