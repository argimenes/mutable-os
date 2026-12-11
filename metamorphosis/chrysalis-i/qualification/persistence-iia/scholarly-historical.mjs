/** Inspect an original Landucci diary attribution in the production Flint window.
 * The original portable resource is read-only. Its hash matches the evidence
 * row; conversion and the browser session use only a fresh disposable Cabinet.
 *
 * Glossary
 * [Trait](../../../ontology/glossary.md#concept-trait) — attribution in the diary, pointing to the canonical Claim.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — the mounted Flint window owning this inspection.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { interpretDocument } from '@metamorphosis/chrysalis-i1/media';
import { extractHistoricalKnowledge } from './historical-extract.mjs';

const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(path.join(pkg, '../../atlas-viewer/package.json'))('playwright-core');
const root = await fs.mkdtemp(path.join(tmpdir(), 'knowledge-scholarly-'));
const cabinet = path.join(root, 'cabinet'), source = process.argv[2];
let server, browser;
try {
  const historical = extractHistoricalKnowledge(source, cabinet);
  const db = new Database(path.join(cabinet, '.mutable', 'mutable.db'), { readonly: true, fileMustExist: true });
  let evidenceHash;
  try {
    evidenceHash = db.prepare('SELECT sourceContentHash FROM ClaimEvidence WHERE authoredPropertyId=?').get(historical.originalAnnotation.id).sourceContentHash;
  } finally { db.close(); }
  const documentPath = path.resolve(path.dirname(source), '../documents/luca-landucci_diary/1512-09-04-[0c19a152].ink');
  const portable = await fs.readFile(documentPath);
  assert.equal(createHash('sha256').update(portable).digest('hex'), evidenceHash);
  const { file, report } = await interpretDocument(portable);
  assert.ok(file, report.uncertainties.join(' '));
  const native = JSON.stringify(file);
  const document = path.join(cabinet, 'Landucci.ink');
  await fs.writeFile(document, native);
  server = spawn(process.execPath, ['--experimental-strip-types', path.join(pkg, 'mutable/server.mjs'), '--cabinet', cabinet],
    { env: { ...process.env, MUTABLE_PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] });
  const lines = createInterface({ input: server.stdout });
  const [launch] = await once(lines, 'line'); lines.close();
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  const requests = [], errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    const url = new URL(request.url()).pathname;
    if (url === '/trait-labels.json') requests.push({ op: url });
    else if (url === '/file') {
      const data = request.postDataJSON();
      if (data?.op?.startsWith('knowledge-')) requests.push({ op: data.op, kind: data.kind, source: data.source, id: data.recordId });
    }
  });
  page.setDefaultTimeout(8000);
  await page.goto(launch.match(/http:\/\/\S+/)[0]);
  const flint = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: 'Flint' }) });
  await flint.locator('.tree button').filter({ hasText: 'Landucci.ink' }).click();
  const passage = flint.getByRole('textbox', { name: 'Passage', exact: true }).filter({ hasText: 'unfortunate' }).first();
  await passage.waitFor();
  await passage.evaluate((element, { start, excerpt }) => {
    // Native offsets are Unicode scalar gaps. The DOM selection takes UTF-16 units.
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let consumed = 0;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const scalars = Array.from(node.data);
      if (consumed + scalars.length > start) {
        const offset = start - consumed;
        if (!Array.from(element.textContent).slice(start, start + excerpt.length).join('').startsWith(excerpt)) throw Error('Authored excerpt moved');
        element.focus();
        getSelection().collapse(node, scalars.slice(0, offset + 1).join('').length);
        return;
      }
      consumed += scalars.length;
    }
    throw Error('Missing historical range');
  }, { start: historical.originalAnnotation.inclusiveScalarStart, excerpt: historical.originalAnnotation.excerpt });
  assert.deepEqual(requests, []);
  await page.keyboard.press('Alt+Enter');
  const dialog = page.getByRole('dialog', { name: 'Scholarly annotation' });
  await dialog.getByText(/Characteristic.*unfortunate/).waitFor();
  const displayed = await dialog.innerText();
  assert.match(displayed, /Subject.*The country round Prato/);
  assert.match(displayed, /AccordingTo.*Luca Landucci/);
  assert.match(displayed, /1471\/May\/27/);
  assert.ok(displayed.includes(historical.originalAnnotation.lexicalValue));
  await dialog.getByRole('button', { name: 'Close' }).click();
  await page.waitForFunction(() => !document.querySelector('dialog[open]'));
  assert.equal(await fs.readFile(document, 'utf8'), native);
  const inspections = requests.filter(request => request.op === 'knowledge-inspect');
  assert.equal(inspections.length, 1);
  assert.equal(inspections[0].id, historical.originalAnnotation.lexicalValue);
  assert.equal(inspections[0].source, 'codex/trait-reference');
  assert.equal(requests.filter(request => request.op === '/trait-labels.json').length, 0);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ chrome: browser.version(), sourceContentHash: evidenceHash,
    authoredProperty: historical.originalAnnotation.id, requestsBeforeGesture: 0,
    requests, display: displayed, authoredBytesPreserved: true, pageErrors: errors }, null, 2));
} finally {
  await browser?.close();
  if (server?.exitCode === null && server.signalCode === null) {
    const stopped = once(server, 'exit'); server.kill(); await stopped;
  }
  await fs.rm(root, { recursive: true, force: true });
}
