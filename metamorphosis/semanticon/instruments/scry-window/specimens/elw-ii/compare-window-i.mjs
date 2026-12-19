/** Paired-observation timing of the published Window I source using the same disposable fixture. Reuses the
 * accepted Phase II DOM selection, stock host, request and held-response seams.
 * Browser input uses trusted CDP delivery except the explicitly prepared
 * backward DOM range. A fixture-only SQLite name change discriminates the
 * existing exact confirmation contract; it is not a new authorial writer.
 * Glossary: [Occurrence](../../../../../ontology/glossary.md#term-occurrence);
 * [Text gap](../../../../../ontology/glossary.md#term-text-gap) (native scalar;
 * DOM selection below uses UTF-16); [Witness](../../../../../ontology/glossary.md#term-witness).
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rm, copyFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startDisposableScry } from '../scry-window-i/launch.mjs';
import { filename, prose } from '../scry-window-i/seed.mjs';

const { chromium } = createRequire(new URL('../../../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const mode = 'baseline';
const artifacts = fileURLToPath(new URL('evidence/' + mode + '/', import.meta.url));
await mkdir(artifacts, { recursive: true });
let play, browser, page;

const results = {
  mode,
  executable: process.env.SCRY_EXECUTABLE ?? null,
  observations: [],
};
const observe = (name, value) => results.observations.push({ name, value });
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

/** Prepare the fixture's reversed actual DOM selection, counting UTF-16 text
 * units from the mounted flow start. The existing occurrence converts to
 * checked scalar gaps. Controls and resulting authoring are real host paths. */
async function select(flow, label) {
  await flow.focus();
  return flow.evaluate((element, phrase) => {
    const start = element.textContent.indexOf(phrase);
    if (start < 0) throw Error('Fixture source absent: ' + phrase);
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    function endpoint(at) {
      walker.currentNode = element;
      for (let node; (node = walker.nextNode()); ) {
        if (at <= node.length) return [node, at];
        at -= node.length;
      }
      throw Error('Fixture extent exceeds native flow');
    }
    getSelection().setBaseAndExtent(...endpoint(start + phrase.length), ...endpoint(start));
    return getSelection().toString();
  }, label);
}

try {
  play = await startDisposableScry();
  const { fixture, url } = play;
  const nativeFile = join(fixture.cabinet, filename);
  const initialBytes = await readFile(nativeFile);
  const assets = new URL('../../../../../chrysalis-i/dist/mutable/', import.meta.url);
  results.bundleSha256 = digest(await readFile(new URL('app.js', assets)));
  results.stylesheetSha256 = digest(await readFile(new URL('style.css', assets)));
  results.fixture = { seedEntityWrites: fixture.seedEntityWrites, block: fixture.block, owner: fixture.owner,
    painter: fixture.painter.target, archivist: fixture.archivist.target, botanist: fixture.botanist.target,
    seedMention: fixture.seedMention, initialNativeSha256: digest(initialBytes) };
  browser = await chromium.launch({ channel: 'chrome', headless: true,
    args: ['--disk-cache-size=1048576', '--media-cache-size=1048576', '--disable-component-update'] });
  results.browser = await browser.version();
  results.node = process.version;
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  page = await context.newPage();
  page.setDefaultTimeout(9000);
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/file')
      requests.push(request.postDataJSON().op);
  });

  await page.goto(url);
  const flint = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Flint$/ }) });
  const source = flint.locator('.folio:visible [data-block="' + fixture.block + '"] .flow').first();
  const tree = flint.locator('.tree button').filter({ hasText: filename });
  const scry = page.getByRole('dialog', { name: 'Link Entity', exact: true });
  const menu = page.getByRole('menu', { name: 'Context menu', exact: true });
  const notice = page.locator('#notice');
  const query = scry.getByRole('searchbox', { name: 'Find Entity' });
  const button = (label, within = scry) => within.getByRole('button', { name: label, exact: true });
  const passage = () => scry.locator('.scry-source').textContent();
  async function open(phrase) {
    assert.equal(await select(source, phrase), phrase);
    await page.keyboard.press('Shift+F10');
    await menu.getByRole('menuitem', { name: 'Link Entity…', exact: true }).click();
    await scry.waitFor();
    assert.equal(await passage(), phrase);
    await query.focus();
  }
  await tree.click();
  await source.waitFor();
  const start = performance.now();
  await open('the painter');
  await scry.getByText('1 Cabinet matches', { exact: false }).waitFor();
  const activationMs = performance.now() - start;
  const searchStart = performance.now();
  await query.fill('Leonardo');
  await scry.getByText('22 Cabinet matches', { exact: false }).waitFor();
  const searchMs = performance.now() - searchStart;
  const nominationStart = performance.now();
  await query.press('Enter');
  await scry.locator('.scry-candidate[aria-pressed="true"]').waitFor();
  const nominationMs = performance.now() - nominationStart;
  const linkStart = performance.now();
  await button('Link').click();
  await notice.getByText('Passage linked to Leonardo da Vinci', { exact: true }).waitFor();
  const linkMs = performance.now() - linkStart;
  await open('Café noir');
  await scry.getByText('0 Cabinet matches', { exact: false }).waitFor();
  const beforeCreation = requests.length;
  const createStart = performance.now();
  await button('Create Entity…').click();
  await scry.getByLabel('Preferred name').waitFor();
  const formReadyMs = performance.now() - createStart;
  const submitStart = performance.now();
  await button('Create and Link').click();
  await notice.getByText('Entity created and passage linked', { exact: true }).waitFor();
  const submitMs = performance.now() - submitStart;
  results.comparison = { activationMs, searchMs, nominationMs, linkMs, formReadyMs, submitMs,
    creationTotalMs: performance.now() - createStart, creationRequests: requests.slice(beforeCreation),
    sourceUnchanged: await source.textContent() === prose };
  results.requests = requests.reduce((counts, operation) => {
    counts[operation] = (counts[operation] ?? 0) + 1; return counts;
  }, {});
  results.errors = errors;
  assert.deepEqual(errors, []);
  await writeFile(join(artifacts, 'comparative-timing.json'), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify(results.comparison));
} catch (error) {
  await page?.screenshot({ path: join(artifacts, 'failure.png') }).catch(() => undefined);
  if (page) console.error((await page.locator('body').innerText().catch(() => 'unavailable')).slice(-4000));
  throw error;
} finally {
  await browser?.close();
  if (play) {
    await play.stop();
    await rm(play.scratch, { recursive: true, force: true });
  }
}
