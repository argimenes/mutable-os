/** Drive the shipped Flint Window using real keyboard events. A disposable Cabinet owns
 * one native edition. Measurements of caret coordinates are browser oracles evaluated
 * after each operation, independent of the navigation implementation.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — the mounted text receiving the key.
 * [Soft wrap](../../../ontology/glossary.md#term-soft-wrap) — a new visual line without an authored newline.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { newDocument, makeBlock, relation } from '@metamorphosis/chrysalis-i1/application';

const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(
  new URL('../../../../atlas-viewer/package.json', import.meta.url),
)('playwright-core');
const control = process.argv.includes('--control');
const cabinet = await mkdtemp(join(tmpdir(), 'flint-arrows-'));
await mkdir(join(cabinet, '.mutable'));
const wire = newDocument('arrows', '0123456789 abcdefghij');
function addBlock(id, text) {
  const order = wire.relations.length;
  wire.blocks.push(makeBlock(id, 'core/text@1', { text }));
  wire.relations.push(relation('edge-' + id, 'owned', 'content', wire.root, wire.owner, id, order));
}
addBlock('short', 'x');
addBlock('empty', '');
addBlock('wrapped', 'abcdefghij abcdefghij abcdefghij abcdefghij abcdefghij');
addBlock('ragged', 'x\nabcdefghij abcdefghij');
addBlock('hard', 'abcdefghij\nabcdefghij');
addBlock('last', '0123456789 abcdefghij');
await writeFile(join(cabinet, 'Arrows.ink'), JSON.stringify(wire));
await writeFile(
  join(cabinet, 'Delayed.ink'),
  JSON.stringify(newDocument('delayed', 'Second binding')),
);
const host = spawn(
  process.execPath,
  [
    '--experimental-strip-types',
    join(process.env.MUTABLE_BASELINE_PACKAGE ?? pkg, 'mutable/server.mjs'),
    '--cabinet',
    cabinet,
  ],
  { env: { ...process.env, MUTABLE_PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] },
);
const lines = createInterface({ input: host.stdout });
const [line] = await once(lines, 'line', { signal: AbortSignal.timeout(10000) });
lines.close();
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.setDefaultTimeout(5000);
const facts = { chrome: browser.version(), control };
try {
  await page.goto(line.match(/http:\/\/\S+/)[0]);
  await page.locator('.tree button').filter({ hasText: 'Arrows.ink' }).click();
  await page.locator('[data-block="last"] .flow').waitFor();
  // This test's fixed inline size and font yield repeatable soft wraps. Real ranges
  // establish expected X and Y; the oracle has no assumption about glyph width.
  await page.addStyleTag({
    content: '.folio .flow {font:16px/24px monospace;inline-size:18ch;min-height:24px;} ',
  });
  await page.evaluate(() => document.fonts.ready);
  async function setCaret(id, unit) {
    await page.locator('[data-block="' + id + '"] .flow').evaluate((flow, unit) => {
      flow.focus();
      const range = document.createRange();
      range.setStart(flow.firstChild ?? flow, unit);
      range.collapse(true);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
    }, unit);
  }
  async function caret() {
    return page.evaluate(() => {
      const flow = document.activeElement.closest('.flow'),
        s = getSelection();
      const rect = s.rangeCount ? s.getRangeAt(0).getBoundingClientRect() : null;
      const box = flow?.getBoundingClientRect();
      return {
        block: flow?.closest('[data-block]').dataset.block,
        gap: s.focusOffset,
        x: rect?.width || rect?.height ? rect.x - box.left : null,
        y: rect?.height ? Math.round(rect.top - box.top) : null,
        selected: s.toString(),
      };
    });
  }
  async function press(key) {
    await page.keyboard.press(key);
    return caret();
  }
  // The original Desktop could stay in the origin after a boundary arrow. Capture both
  // independently, so a failed Down cannot make the reverse control meaningless.
  await setCaret('short', 1);
  facts.down = await press('ArrowDown');
  await setCaret('short', 0);
  facts.up = await press('ArrowUp');
  if (control) {
    assert.notEqual(facts.down.block, 'empty');
    assert.notEqual(facts.up.block, 'text');
  } else {
    assert.equal(facts.down.block, 'empty');
    assert.equal(facts.up.block, 'text');
    await setCaret('text', 6);
    facts.initial = await caret();
    facts.wrapDown = await press('ArrowDown');
    assert.equal(facts.wrapDown.block, 'text');
    assert.ok(facts.wrapDown.y > facts.initial.y);
    facts.short = await press('ArrowDown');
    assert.equal(facts.short.block, 'short');
    assert.equal(facts.short.gap, 1);
    facts.empty = await press('ArrowDown');
    assert.equal(facts.empty.block, 'empty');
    assert.equal(facts.empty.gap, 0);
    facts.restoredX = await press('ArrowDown');
    assert.equal(facts.restoredX.block, 'wrapped');
    assert.ok(Math.abs(facts.restoredX.x - facts.initial.x) < 1);
    const secondLine = await press('ArrowDown');
    assert.equal(secondLine.block, 'wrapped');
    assert.ok(secondLine.y > facts.restoredX.y);
    const firstLine = await press('ArrowUp');
    assert.equal(firstLine.y, facts.restoredX.y);
    assert.equal((await press('ArrowUp')).block, 'empty');
    assert.equal((await press('ArrowUp')).block, 'short');
    const previous = await press('ArrowUp');
    assert.equal(previous.block, 'text');
    assert.ok(previous.y > facts.initial.y);
    assert.ok(Math.abs(previous.x - facts.initial.x) < 1);
    await setCaret('wrapped', 49);
    const beforeRagged = await caret();
    const raggedFirst = await press('ArrowDown');
    assert.equal(raggedFirst.block, 'ragged');
    assert.equal(raggedFirst.gap, 1);
    facts.raggedRecovery = await press('ArrowDown');
    assert.equal(facts.raggedRecovery.block, 'ragged');
    assert.ok(Math.abs(facts.raggedRecovery.x - beforeRagged.x) < 1);
    await setCaret('hard', 4);
    const hardFirst = await caret();
    const hardSecond = await press('ArrowDown');
    assert.equal(hardSecond.block, 'hard');
    assert.ok(hardSecond.y > hardFirst.y);
    const next = await press('ArrowDown');
    assert.equal(next.block, 'last');
    assert.ok(Math.abs(next.x - hardFirst.x) < 1);
    await setCaret('text', 0);
    facts.firstBoundary = await press('ArrowUp');
    assert.equal(facts.firstBoundary.block, 'text');
    assert.equal(facts.firstBoundary.gap, 0);
    await setCaret('last', 21);
    facts.lastBoundary = await press('ArrowDown');
    assert.equal(facts.lastBoundary.block, 'last');
    assert.equal(facts.lastBoundary.gap, 21);
    await setCaret('hard', 1);
    const extended = await press('Shift+ArrowDown');
    assert.equal(extended.block, 'hard');
    assert.ok(extended.selected.length > 0);
    await setCaret('short', 0);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.imeSetComposition', { text: '仮', selectionStart: 1, selectionEnd: 1 });
    facts.composing = await press('ArrowDown');
    assert.equal(facts.composing.block, 'short');
    await cdp.send('Input.imeSetComposition', { text: '', selectionStart: 0, selectionEnd: 0 });
    await cdp.detach();
    // Pin an actual Cabinet inspection. A later explicit click on the existing tab
    // wins when the previously requested file eventually finishes mounting.
    let allowResponse;
    const arrived = page.waitForRequest(
      (request) =>
        request.url().endsWith('/file') &&
        request.postDataJSON()?.op === 'inspect' &&
        request.postDataJSON()?.key === 'Delayed.ink',
      { timeout: 5000 },
    );
    const held = new Promise((resolve) => {
      allowResponse = resolve;
    });
    await page.route('**/file', async (route) => {
      const request = route.request().postDataJSON();
      if (request.op === 'inspect' && request.key === 'Delayed.ink') {
        await held;
      }
      await route.continue();
    });
    await page.locator('.tree button').filter({ hasText: 'Delayed.ink' }).click();
    await arrived;
    await page.locator('.tabbar button').filter({ hasText: 'Arrows.ink' }).click();
    allowResponse();
    await page.locator('.tabbar button').filter({ hasText: 'Delayed.ink' }).waitFor();
    facts.selectedAfterLateOpen = await page.locator('.edition-title').textContent();
    assert.equal(facts.selectedAfterLateOpen, 'Arrows.ink');
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ ...facts, errors }, null, 2));
} catch (error) {
  console.error(JSON.stringify(facts, null, 2));
  throw error;
} finally {
  await browser.close();
  host.kill();
  await rm(cabinet, { recursive: true, force: true });
}
