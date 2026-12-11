/** Run two production Flint occurrences of the same adopted Landucci entry. Resize
 * the windows for a reproducible comparison. Inspect browser-computed styles, native
 * text identity, official dirty indicators and on-disk bytes across an explicit Save.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — one Flint reading of the shared file.
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — temporary directory containing the manual checkpoint.
 */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import * as fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { interpretDocument } from '@metamorphosis/chrysalis-i1/media';
import { createCabinetHost } from '@metamorphosis/chrysalis-i1/cabinet';
const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(path.join(pkg, '../../atlas-viewer/package.json'))(
  'playwright-core',
);
const cabinet = await fs.mkdtemp(path.join(tmpdir(), 'two-readings-'));
const output = process.argv[2];
const filename = 'Landucci · 8 February 1507.ink';
const target = path.join(cabinet, filename);
let browser, host;
try {
  const original = await fs.readFile(
    path.join(pkg, '../../vaults/imported/documents/luca-landucci_diary/1507-02-08-[9353314c].ink'),
  );
  const { file, report } = await interpretDocument(original);
  assert.equal(report.status, 'editable');
  const bytes = JSON.stringify(file);
  await fs.mkdir(path.join(cabinet, '.mutable'));
  await fs.writeFile(target, bytes);
  host = spawn(
    process.execPath,
    ['--experimental-strip-types', path.join(pkg, 'mutable/server.mjs'), '--cabinet', cabinet],
    { env: { ...process.env, MUTABLE_PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] },
  );
  const lines = createInterface({ input: host.stdout });
  const [launch] = await once(lines, 'line');
  lines.close();
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1560, height: 850 } });
  const errors = [],
    requests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (r) => requests.push(new URL(r.url()).pathname));
  await page.goto(launch.match(/http:\/\/\S+/)[0]);
  const peers = page
    .locator('.pane')
    .filter({ has: page.locator('.titlebar strong', { hasText: /^Flint$/ }) });
  const left = peers.first(),
    right = peers.nth(1);
  const button = (owner, name) => owner.getByRole('button', { name, exact: true });
  await left.locator('.tree button').filter({ hasText: filename }).click();
  const sized = (owner) => owner.locator('.folio:visible .flow span[style*="0.8em"]').first();
  await sized(left).waitFor();
  await button(left, 'New Window').click();
  await sized(right).waitFor();
  // Set only window bounds. The real presenters make every typography and geometry decision.
  await peers.evaluateAll((nodes) =>
    nodes.forEach((node, i) => node.setAttribute('data-oracle-pane', String(i))),
  );
  await page.addStyleTag({
    content: `
    [data-oracle-pane] {top:60px!important;height:770px!important}
    [data-oracle-pane="0"] {left:6px!important;width:714px!important}
    [data-oracle-pane="1"] {left:726px!important;width:826px!important}
  `,
  });
  const before = requests.length;
  const nativeText = await sized(left).evaluateHandle((el) => el.firstChild);
  const read = (owner) =>
    sized(owner).evaluate((el) => {
      const rect = document.createRange();
      rect.selectNodeContents(el);
      return {
        text: el.textContent,
        size: getComputedStyle(el).fontSize,
        font: getComputedStyle(el).fontFamily,
        width: el.closest('.flow').clientWidth,
        height: rect.getBoundingClientRect().height,
        zoom: getComputedStyle(el.closest('.passage')).zoom,
      };
    });
  await button(left, 'Venetian').click();
  await button(right, 'Contemporary').click();
  const venetian = await read(left),
    contemporary = await read(right);
  assert.notEqual(venetian.font, contemporary.font);
  assert.notEqual(venetian.width, contemporary.width);
  assert.equal(venetian.text, contemporary.text);
  assert.equal(parseFloat(venetian.size), 15.2);
  assert.equal(parseFloat(contemporary.size).toFixed(1), '13.6');
  // Two independent Applications inherit the same UI palette. Neither reading
  // should shape a range merely to repaint the chrome.
  const readingRequests = requests.slice(before).filter(p => p === '/file').length;
  await page.locator('#cabinet-menu').click();
  await page.getByRole('button', { name: 'Open Cabinet…', exact: true }).waitFor();
  const paletteStart = requests.length;
  const picker = page.locator('#interface-theme');
  const paletteWork = await picker.evaluate(async select => {
    const settle = async () => { for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame); };
    await settle();
    const original = Range.prototype.getClientRects;
    let reads = 0;
    Range.prototype.getClientRects = function() { reads++; return original.call(this); };
    try {
      select.value = 'studio/slate@1';
      select.dispatchEvent(new Event('change'));
      await settle();
      return { reads, colors: ['.toolbar', '.cabinet-actions'].map(s => getComputedStyle(document.querySelector(s)).backgroundColor) };
    } finally { Range.prototype.getClientRects = original; }
  });
  assert.deepEqual(paletteWork, { reads: 0, colors: ['rgb(220, 230, 237)', 'rgb(220, 230, 237)'] });
  assert.deepEqual(await read(left), venetian);
  assert.deepEqual(await read(right), contemporary);
  await page.locator('.pane').filter({ has: page.locator('.cabinet-actions') }).locator('.titlebar .close').click();
  await button(left, '125% text').click();
  const enlarged = await read(left);
  assert.equal(enlarged.zoom, '1.25');
  assert.deepEqual(await read(right), contemporary);
  assert(await sized(left).evaluate((el, text) => el.firstChild === text, nativeText));
  assert.equal(
    await peers
      .locator('.tabbar .current')
      .evaluateAll((nodes) => nodes.some((n) => n.textContent.includes('•'))),
    false,
  );
  assert.equal(readingRequests + requests.slice(paletteStart).filter(p => p === '/file').length, 0);
  assert.equal(await fs.readFile(target, 'utf8'), bytes);
  if (output) await page.screenshot({ path: path.join(output, 'two-flint-readings.png') });
  // The platform owns both provisional updates. The shared peer sees only the
  // committed characters, which must be exactly reversible inside this size range.
  await sized(left).evaluate((span) => {
    span.closest('.flow').focus();
    getSelection().collapse(span.firstChild, 2);
  });
  const input = await page.context().newCDPSession(page);
  await input.send('Input.imeSetComposition', { text: 'に', selectionStart: 1, selectionEnd: 1 });
  await input.send('Input.imeSetComposition', { text: '日本', selectionStart: 2, selectionEnd: 2 });
  assert.equal((await read(right)).text, contemporary.text);
  assert.equal(await fs.readFile(target, 'utf8'), bytes);
  await input.send('Input.insertText', { text: '日本' });
  assert.ok((await read(right)).text.includes('日本'));
  await page.keyboard.press('Control+z');
  assert.equal((await read(right)).text, contemporary.text);
  await input.detach();
  const flow = left.locator('.folio:visible .flow').first();
  const oldText = await flow.textContent();
  await flow.focus();
  await page.keyboard.press('Control+Home');
  await page.keyboard.insertText('Ω');
  await page.waitForFunction(() =>
    document.querySelector('.tabbar .current')?.textContent.includes('•'),
  );
  assert.equal(await fs.readFile(target, 'utf8'), bytes);
  await page.keyboard.press('Control+z');
  assert.equal(await flow.textContent(), oldText);
  await page.keyboard.press('Control+Shift+z');
  const edited = await flow.textContent();
  assert.ok(edited.includes('Ω') && edited !== oldText);
  await page.keyboard.press('Control+s');
  await page.waitForFunction(
    () => !document.querySelector('.tabbar .current')?.textContent.includes('•'),
  );
  const saved = JSON.parse(await fs.readFile(target, 'utf8'));
  const mark = saved.standoff.find((row) => row.type === 'mutable/relative-size@1');
  const initial = file.standoff.find((row) => row.id === mark.id);
  assert.equal(mark.value, initial.value);
  assert.deepEqual(mark.meta, initial.meta);
  assert.equal(mark.segments[0].id, initial.segments[0].id);
  const cold = createCabinetHost();
  await cold.open(cabinet);
  const lease = await cold.openDocument(filename);
  const editedBlock = saved.blocks.find((block) => block.data.text === edited);
  assert.ok(editedBlock, 'Manual Save must include the edited passage');
  assert.equal(lease.editor({ ...lease.first, id: editedBlock.id }).read(), edited);
  assert.equal(lease.semantics.headers(mark.type).length, 1);
  lease.close();
  cold.close();
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify(
      {
        browser: browser.version(),
        venetian,
        contemporary,
        enlarged,
        paletteWork,
        dirtyAfterStyle: false,
        fileRequestsDuringStyle: 0,
        retainedText: true,
        platformIme: true,
        manualSaveAndColdReopen: true,
        errors,
      },
      null,
      2,
    ),
  );
} finally {
  await browser?.close();
  if (host && host.exitCode === null) {
    const done = once(host, 'exit');
    host.kill();
    await done;
  }
  await fs.rm(cabinet, { recursive: true, force: true });
}
