/** Exercise word-responsive sizing in stock Flint and check its public inspection
 * contract with an ordinary HTML SDK consumer on the same witness page.
 *
 * Glossary. [Text gap](../../../ontology/glossary.md#term-text-gap) is ASCII
 * scalar/UTF-16 aligned in the stock fixture. The SDK consumer has multi-unit
 * [logical characters](../../../ontology/domain-foundations.md#cell-and-character-positions).
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) scopes the inspected mount.
 */
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const packageRoot = fileURLToPath(new URL('../../', import.meta.url));

/** Mount a small public SDK consumer in the witness page using the established
 * renderer-oracle bundle and ViewPort pattern. No product instrumentation. */
async function checkCellRunConsumer(page) {
  const compiled = await build({
    stdin: {
      contents: [
        "export { createRegistry, createRuntime } from './index.ts'",
        "export { installFoundation, trialGraph, refs, types } from './extensions/foundation.ts'",
        "export { createViews, mountText } from './html.ts'",
      ].join('\n'),
      resolveDir: packageRoot,
    },
    bundle: true, format: 'iife', globalName: 'cellRunWitnessSDK', write: false,
  });
  // Supply a same-origin fixture script through the existing Playwright
  // request seam so the stock page keeps its normal Content Security Policy.
  const script = new URL('/__cell-run-witness.js', page.url()).href;
  await page.route(script, route => route.fulfill({
    contentType: 'application/javascript',
    body: compiled.outputFiles[0].text,
  }));
  try {
    await page.addScriptTag({ url: script });
  } finally {
    await page.unroute(script);
  }
  return page.evaluate(async () => {
    function check(condition, message) {
      if (!condition) throw Error(message);
    }
    const text = 'Cafe\u0301 🌿. Wide words!';
    const sdk = globalThis.cellRunWitnessSDK;
    delete globalThis.cellRunWitnessSDK;
    const registry = sdk.createRegistry();
    sdk.installFoundation(registry);
    const runtime = sdk.createRuntime(registry, sdk.trialGraph(text));
    const editor = runtime.editor(sdk.refs.text);
    const views = sdk.createViews();
    let inspection;
    views.register(sdk.types.text, view =>
      sdk.mountText({ ...view, navigation: { target() {}, remember() {}, move() { return false; } } }, [], {
        presentation: value => { inspection = value; },
      }));
    const mount = document.createElement('aside');
    mount.style.cssText = 'position:fixed;top:40px;right:30px;width:380px;font:20px/1.4 Georgia;z-index:10000;background:white';
    document.body.append(mount);
    const close = views.mount(runtime, sdk.refs.text, mount);
    try {
      check(inspection?.readCellRuns, 'Cell Runs must be available through the public inspection');
      const revision = editor.revision;
      const request = { kind: 'word-at', gap: 5, side: 'before' };
      const idle = inspection.readCellRuns(request, revision);
      check(idle.kind === 'unavailable', 'Idle frame admitted a geometry read');
      const frame = inspection.frame.reactions();
      const result = await new Promise((resolve, reject) => {
        frame.enqueue('measure', {}, () => {
          try {
            const before = inspection.metrics();
            const word = inspection.readCellRuns(request, revision);
            const afterWord = inspection.metrics();
            const words = inspection.readCellRuns({ kind: 'words' }, revision);
            const afterWords = inspection.metrics();
            const sentences = inspection.readCellRuns({ kind: 'sentences' }, revision);
            const afterSentences = inspection.metrics();
            const stale = inspection.readCellRuns(request, revision - 1);
            const punctuation = inspection.readCellRuns({ ...request, side: 'after' }, revision);
            check(word.kind === 'exact' && word.revision === revision && word.runs[0].text === 'Cafe\u0301',
              'Selected-side boundary must supply the complete word');
            check(words.kind === 'exact' && words.runs.map(run => run.text).join('|') === 'Cafe\u0301|Wide|words',
              'Word inventory must preserve ordered word-like segments');
            check(sentences.kind === 'exact' && sentences.runs.length === 2 &&
              sentences.runs.map(run => run.text).join('') === text, 'Sentence inventory lost source content');
            check(stale.kind === 'unavailable' && punctuation.reason === 'linguistic-boundary',
              'Stale revision or unadmitted side produced a word');
            const accent = word.runs[0].cells.at(-1);
            const emoji = sentences.runs[0].cells.find(cell => cell.value === '🌿');
            check(accent.value === 'e\u0301' && accent.utf16Length === 2 && emoji.utf16Length === 2,
              'Multi-unit grapheme was split or measured in the wrong encoding');
            const demandReads = afterWord.layoutReads - before.layoutReads;
            const measurePasses = afterWord.measurementPasses - before.measurementPasses;
            check(measurePasses === 1 && demandReads === 3 + word.runs[0].cells.length,
              'Targeted word exceeded one shared transform, style and realisation check plus one Range per Cell');
            const surface = inspection.surface;
            const node = surface.firstChild;
            const native = document.createRange();
            const matrix = surface.parentElement.querySelector('svg').getScreenCTM();
            let cursor = 0;
            for (const run of sentences.runs) {
              check(run.cells.map(cell => cell.value).join('') === run.text, 'Cells do not reconstruct the run');
              for (const cell of run.cells) {
                native.setStart(node, cursor);
                cursor += cell.utf16Length;
                native.setEnd(node, cursor);
                const box = native.getBoundingClientRect();
                for (const [actual, expected] of [
                  [cell.geometry.x, (box.x - matrix.e) / matrix.a],
                  [cell.geometry.y, (box.y - matrix.f) / matrix.d],
                  [cell.geometry.width, box.width / matrix.a],
                  [cell.geometry.height, box.height / matrix.d],
                ]) check(Math.abs(actual - expected) < 0.15, 'Cell geometry differs from native Range');
              }
            }
            const copy = structuredClone({ word, words, sentences });
            check(JSON.stringify(copy) === JSON.stringify({ word, words, sentences }), 'The image is not detached');
            resolve({ ...copy, idle, stale, punctuation,
              work: { wordReads: demandReads, wordMeasurePasses: measurePasses,
                wordsReads: afterWords.layoutReads - afterWord.layoutReads,
                sentencesReads: afterSentences.layoutReads - afterWords.layoutReads } });
          } catch (reason) { reject(reason); }
        });
      });
      mount.hidden = true;
      const hidden = await new Promise(resolve => {
        frame.enqueue('measure', {}, () => {
          resolve(inspection.readCellRuns({ kind: 'sentences' }, revision));
        });
      });
      check(hidden.kind === 'unavailable', 'A hidden mount supplied a Cell image');
      frame.dispose();
      close();
      const retired = inspection.readCellRuns(request, revision);
      check(retired.kind === 'unavailable', 'Retired mount supplied a Cell image');
      return { ...result, hidden, retired };
    } finally {
      close();
      mount.remove();
    }
  });
}

/** Establish the exact native head, clip and word extent independently of the
 * implementation, using viewport CSS pixels from DOM Ranges in stock Flint. */
async function readNativePlacement(flow, word) {
  return flow.evaluate((element, word) => {
    const selection = getSelection();
    const range = document.createRange();
    range.setStart(selection.focusNode, selection.focusOffset);
    range.collapse(true);
    const caret = range.getBoundingClientRect();
    const head = { x: caret.x + caret.width / 2, y: caret.y + caret.height / 2 };
    const pane = element.closest('.folio').getBoundingClientRect();
    const win = element.closest('.pane').getBoundingClientRect();
    const bounds = { left: Math.max(0, pane.left, win.left), top: Math.max(0, pane.top, win.top),
      right: Math.min(pane.right, win.right, document.documentElement.clientWidth),
      bottom: Math.min(pane.bottom, win.bottom, document.documentElement.clientHeight) };
    let extent = 0;
    if (word) {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      function at(gap) {
        walker.currentNode = element;
        let remaining = gap;
        for (let node; (node = walker.nextNode()); ) {
          if (remaining <= node.length) return [node, remaining];
          remaining -= node.length;
        }
        throw Error('Word is outside the fixture');
      }
      for (let unit = word.start; unit < word.end; unit++) {
        range.setStart(...at(unit));
        range.setEnd(...at(unit + 1));
        for (const box of range.getClientRects())
          for (const x of [box.left, box.right])
            for (const y of [box.top, box.bottom])
              extent = Math.max(extent, Math.hypot(x - head.x, y - head.y));
      }
    }
    const clearance = Math.min(head.x - bounds.left, bounds.right - head.x,
      head.y - bounds.top, bounds.bottom - head.y);
    return { head, bounds, extent, clearance };
  }, word);
}

async function readDial(dial) {
  return dial.evaluate(element => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return { x, y, width, height,
      apertureRadius: parseFloat(getComputedStyle(element).getPropertyValue('--dial-aperture-radius')),
      centreIsNeutral: document.elementFromPoint(x + width / 2, y + height / 2) === element,
      buttons: [...element.querySelectorAll('button')].map(button => {
        const { x, y, width, height } = button.getBoundingClientRect();
        return { x, y, width, height, name: button.getAttribute('aria-label'),
          hit: button.contains(document.elementFromPoint(x + width / 2, y + height / 2)) };
      }),
    };
  });
}

/** Run the one authorised stock journey using the existing disposable Cabinet,
 * real context menu and formatted text fixture. The read-only SDK consumer is
 * an assertion within this same browser witness. */
export async function qualifyWordResponsiveDial(
  { page, flint, flow, menu, initialRange, artifacts, selectText, renderedText, settle },
) {
  const dial = page.getByRole('menu', { name: 'Annotation Dial', exact: true });
  const opener = menu.getByRole('menuitem', { name: 'Annotation Dial…', exact: true });
  const { head: start, anchor: end } = initialRange;
  const wide = { start, end: start + 'Wide'.length };
  const mannerisms = { start: wide.end + 1, end: wide.end + 1 + 'Mannerisms'.length };
  const authored = await renderedText(flow);
  // Hold the few stock screenshots until the browser closes its temporary
  // profile. The witness can then save them without competing for disk space.
  const screenshots = [];
  async function capture(name) {
    if (artifacts) screenshots.push({ name, bytes: await page.screenshot({ animations: 'disabled' }) });
  }

  async function expectDial(range, word) {
    await selectText(flow, range);
    const native = await readNativePlacement(flow, word);
    assert.ok(native.clearance >= 72, `eligible fixture placement: ${JSON.stringify(native)}`);
    await page.keyboard.press('Shift+F10');
    await opener.click();
    await dial.waitFor();
    const geometry = await readDial(dial);
    const expected = word
      ? Math.min(Math.floor(native.clearance), 144, Math.max(72, native.extent + 48))
      : native.clearance >= 144 ? 144 : 72;
    assert.ok(Math.abs(geometry.width / 2 - expected) < 0.1,
      `radius must follow the native word extent: ${geometry.width / 2} versus ${expected}`);
    assert.equal(geometry.width, geometry.height);
    const expectedAperture = !word && expected === 72 ? 30 : expected - 40;
    assert.ok(Math.abs(geometry.apertureRadius - expectedAperture) < 0.1);
    assert.ok(Math.abs(geometry.x + geometry.width / 2 - native.head.x) < 1);
    assert.ok(Math.abs(geometry.y + geometry.height / 2 - native.head.y) < 1);
    for (const [value, limit] of [
      [geometry.x, native.bounds.left], [geometry.y, native.bounds.top],
      [native.bounds.right, geometry.x + geometry.width], [native.bounds.bottom, geometry.y + geometry.height],
    ]) assert.ok(value >= limit);
    assert.deepEqual(geometry.buttons.map(button => button.name), ['Bold', 'Italic', 'Underline']);
    assert.ok(geometry.buttons.every(button => button.width === 38 && button.height === 38 && button.hit));
    assert.equal(geometry.centreIsNeutral, true);
    return { geometry, native, expected };
  }

  async function dismiss() {
    await page.keyboard.press('Escape');
    await dial.waitFor({ state: 'hidden' });
    await settle(page);
  }

  const short = await expectDial(initialRange, wide);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await dial.getByRole('menuitemcheckbox', { name: 'Underline' }).evaluate(el => document.activeElement === el), true);
  await page.keyboard.press('ArrowRight');
  await settle(page);
  const bold = await renderedText(flow);
  assert.equal(bold.startStyle[0], '700');
  assert.notDeepEqual([...new Set(bold.rects.map(rect => rect[1]))], [...new Set(authored.rects.map(rect => rect[1]))]);
  assert.deepEqual(await readDial(dial), short.geometry);
  await capture('short-word-preview.png');
  const active = short.geometry.buttons.find(button => button.name === 'Italic');
  await page.mouse.move(active.x + active.width / 2, active.y + active.height / 2);
  await settle(page);
  assert.equal((await renderedText(flow)).startStyle[1], 'normal');
  await page.mouse.move(short.native.head.x, short.native.head.y);
  await settle(page);
  assert.deepEqual(await renderedText(flow), authored);
  await dismiss();
  assert.deepEqual(await flow.evaluate(element => {
    const selection = getSelection();
    function gap(node, offset) {
      const prefix = document.createRange();
      prefix.setStart(element, 0);
      prefix.setEnd(node, offset);
      return prefix.toString().length;
    }
    return [element === document.activeElement,
      gap(selection.anchorNode, selection.anchorOffset), gap(selection.focusNode, selection.focusOffset)];
  }), [true, end, start]);

  const broad = await expectDial({ anchor: end, head: mannerisms.start }, mannerisms);
  assert.ok(broad.geometry.width > short.geometry.width + 10);
  await capture('wide-word.png');
  await dismiss();
  const interior = await expectDial({ anchor: end, head: mannerisms.start + 5 }, mannerisms);
  assert.ok(interior.geometry.width < broad.geometry.width - 10);
  await dismiss();
  const backwardSide = await expectDial({ anchor: start, head: mannerisms.end }, mannerisms);
  await dismiss();

  await flow.evaluate(element => { element.closest('.folio').scrollTop = 0; });
  await settle(page);
  const cabinetWord = { start: 'Correspondence\nA note for the '.length,
    end: 'Correspondence\nA note for the cabinet'.length };
  const clamped = await expectDial({ anchor: cabinetWord.end, head: cabinetWord.start }, cabinetWord);
  assert.ok(clamped.native.clearance < clamped.native.extent + 48 && clamped.geometry.width < 288);
  await capture('clamped-word.png');
  await dismiss();

  await selectText(flow, { anchor: 13, head: 0 });
  const tight = await readNativePlacement(flow);
  assert.ok(tight.clearance < 72);
  await page.keyboard.press('Shift+F10');
  await opener.click();
  await menu.getByText('More room is needed around the selection for the Dial.').waitFor();
  await menu.getByRole('menuitem', { name: 'Palette' }).waitFor();
  assert.equal(await dial.count(), 0);
  await capture('rectangular-fallback.png');
  await page.keyboard.press('Escape');

  const compactFallback = await expectDial({ anchor: cabinetWord.end, head: cabinetWord.start - 1 });
  assert.equal(compactFallback.geometry.width, 144);
  await dismiss();

  const whitespace = await expectDial({ anchor: end, head: start - 1 });
  assert.equal(whitespace.geometry.width, 288);
  await dismiss();

  await expectDial(initialRange, wide);
  await page.keyboard.press('Enter');
  await dial.waitFor({ state: 'hidden' });
  await settle(page);
  assert.deepEqual(await renderedText(flow), bold);
  await flint.getByRole('button', { name: 'Undo', exact: true }).click();
  await settle(page);
  assert.deepEqual(await renderedText(flow), authored);

  const consumer = await checkCellRunConsumer(page);
  return { short, broad, interior, backwardSide, clamped, tight, compactFallback, whitespace, nativeReflow: true,
    directedSelectionRestored: true, nativeConfirmationAndUndo: true, consumer, screenshots };
}
