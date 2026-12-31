/** One Chrome journey on stock Flint. No application probes or fixture privileges.
 * Glossary. [Gap](../../../ontology/glossary.md#term-text-gap) counts preceding ASCII scalars here.
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) is one mounted Text view. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createResolver } from '../../application/index.mjs';
import { localFolder } from '../../host/folder.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { inkInsert } from '../../extensions/ink-repertoire-commands.mts';
import { inkBlocks, inkMarks, inkNoteEdges } from '../../extensions/ink-repertoire.mts';
const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))(
  'playwright-core',
);
const principal = 'The river bends below the old bridge.';
const phrase = 'Compare the earlier crossing.';
const name = 'River.ink';
/** Establish a disposable specimen through public creation and manual Save. */
export async function seed(cabinet) {
  const storage = await localFolder(cabinet);
  const lease = await createResolver({ ...mediaServices(), storage }).create(name, { text: 'Field notes' });
  lease.dispatch(
    lease.root,
    inkInsert,
    { type: inkBlocks.page },
    { epoch: lease.epoch, revision: lease.revision },
  );
  const page = lease.targets(lease.root, 'content').find((b) => lease.type(b) === inkBlocks.page);
  const [source] = lease.targets(page, 'content');
  lease.editor(source).dispatch({ kind: 'replace', start: 0, end: 0, text: principal }, lease.revision);
  await lease.save();
  lease.close();
  console.log(name, source.id, principal);
}
/** Use actual rendered Text nodes, leaving browser selection and focus in the native editor. */
async function select(flow, start, end = start) {
  await flow.focus();
  await flow.evaluate(
    (el, [a, b]) => {
      const gap = (offset) => {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          if (offset <= walker.currentNode.length) return [walker.currentNode, offset];
          offset -= walker.currentNode.length;
        }
        throw Error('Missing rendered gap');
      };
      document.getSelection().setBaseAndExtent(...gap(a), ...gap(b));
    },
    [start, end],
  );
}
export async function journey(page, url, cabinet) {
  const bytes = () => readFile(join(cabinet, name), 'utf8');
  const original = await bytes();
  const file = JSON.parse(original);
  const sourceId = file.blocks.find((b) => b.data?.text === principal).id;
  const flow = page.locator('article.folio:visible [data-block="' + sourceId + '"] .flow').first();
  const note = page.locator('[data-ink-note-edge="' + inkNoteEdges[1] + '"]:visible .flow').first();
  const menuItem = page.getByRole('menuitem', { name: 'Create and link Note…', exact: true });
  const panel = page.locator('.ink-note-composer');
  const draft = panel.locator('.flow');
  const placement = panel.getByRole('combobox', { name: 'Placement' });
  const affinity = panel.getByRole('combobox', { name: 'Insertion affinity' });
  const button = (parent, label) => parent.getByRole('button', { name: label, exact: true }).first();
  const focused = (locator) => locator.evaluate((el) => el === document.activeElement);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  async function open(restoring = false) {
    await page.locator('#notice').filter({ hasText: 'Cabinet open' }).waitFor();
    // Reload can restore the same tab after Cabinet readiness. Avoid racing it.
    if (restoring) await flow.waitFor({timeout: 2500}).catch(() => {});
    if (!(await flow.isVisible()))
      await page.locator('.tree button').filter({ hasText: name }).first().click();
    await flow.waitFor();
    assert.equal(await flow.textContent(), principal);
  }
  async function invoke() {
    await select(flow, 9);
    await page.keyboard.press('Shift+F10');
    await menuItem.click();
    await panel.waitFor();
    assert.equal(await placement.inputValue(), '');
  }
  async function inspect() {
    assert.equal(await note.textContent(), phrase);
    assert.equal(await flow.textContent(), principal);
    // After restoration the toolbar needs this occurrence as the active
    // editing target. Activate it before placing the exact gap again.
    await flow.click();
    await select(flow, 9);
    await button(page, 'Annotations…').click();
    const drawer = page.getByRole('region', { name: 'Annotations', exact: true });
    const marker = drawer.getByRole('button', { name: /Note anchor/ }).first();
    assert.match(await marker.textContent(), /†/);
    console.log('Drawer', await marker.textContent());
    await page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'detached' });
  }
  await page.goto(url);
  await open();
  await invoke();
  assert.ok(await focused(placement));
  const revision = await panel.locator('[data-revision]').getAttribute('data-revision');
  await placement.selectOption(inkNoteEdges[1]);
  await affinity.selectOption('before');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.startPreciseCoverage', { callCount: true, detailed: false });
  await cdp.send('Profiler.takePreciseCoverage');
  await draft.focus();
  await page.keyboard.type(phrase);
  await select(draft, 0, 7);
  await button(panel, 'Mark Bold').click();
  // Projection can publish on the next frame. Check the exact rendered run,
  // independent of empty Text nodes left at a selection boundary.
  const waitForBold = (expected) => page.waitForFunction(wanted =>
    [...document.querySelectorAll('.ink-note-draft .flow *')].some(
      node => node.textContent === 'Compare' && Number(getComputedStyle(node).fontWeight) >= 600
    ) === wanted, expected);
  await waitForBold(true);
  await button(panel, 'Undo').click();
  await waitForBold(false);
  await button(panel, 'Redo').click();
  await waitForBold(true);
  const { result } = await cdp.send('Profiler.takePreciseCoverage');
  await cdp.send('Profiler.stopPreciseCoverage');
  await cdp.detach();
  const functions = result.filter((s) => s.url.includes('app.js')).flatMap((s) => s.functions);
  const calls = (name) =>
    functions.filter((f) => f.functionName === name).reduce((n, f) => n + f.ranges[0].count, 0);
  const captureCount = functions.filter((f) => f.functionName === 'capture' && f.ranges[0].startOffset >= 0);
  const bundle = await readFile(new URL('../../dist/mutable/app.js', import.meta.url), 'utf8');
  const captures = captureCount
    .filter((f) =>
      bundle.slice(f.ranges[0].startOffset, f.ranges[0].startOffset + 80).includes('capture(revision)'),
    )
    .reduce((n, f) => n + f.ranges[0].count, 0);
  assert.match(bundle, /function capture\(revision\)/);
  assert.match(bundle, /function expireNoteNomination\(/);
  console.log(
    'Draft interval',
    JSON.stringify({
      revision,
      captures,
      sourcePublications: calls('expireNoteNomination'),
      save: calls('captureDocumentForSave'),
      allWriterPublications: calls('publishBlockChanges'),
    }),
  );
  assert.ok(calls('publishBlockChanges') > 0);
  assert.equal(captures + calls('expireNoteNomination') + calls('captureDocumentForSave'), 0);
  assert.equal(await note.count(), 0);
  assert.equal(await bytes(), original);
  assert.equal(await flow.textContent(), principal);
  await button(panel, 'Cancel').click();
  assert.ok(await focused(menuItem));
  await page.keyboard.press('Escape');
  assert.ok(await focused(flow));
  await invoke();
  assert.equal(await panel.locator('[data-revision]').getAttribute('data-revision'), revision);
  assert.ok(await button(panel, 'Commit').isDisabled());
  await button(panel, 'Use this point').click();
  assert.equal(await affinity.inputValue(), 'before');
  await placement.selectOption(inkNoteEdges[1]);
  assert.equal(await draft.textContent(), phrase);
  await waitForBold(true);
  console.log('Cancel, opener and source focus, fresh nomination, retained Bold and affinity');
  await button(panel, 'Commit').click();
  await panel.waitFor({ state: 'detached' });
  assert.ok(await focused(flow));
  assert.equal(
    await flow.evaluate((el) => {
      const s = getSelection(),
        r = document.createRange();
      r.selectNodeContents(el);
      r.setEnd(s.focusNode, s.focusOffset);
      return r.toString().length;
    }),
    9,
  );
  await inspect();
  await button(page, 'Undo').click();
  assert.equal(await note.count(), 0);
  await button(page, 'Redo').click();
  assert.equal(await note.textContent(), phrase);
  assert.equal(await bytes(), original);
  await flow.focus();
  await page.keyboard.press('ControlOrMeta+s');
  await page
    .locator('#notice')
    .filter({ hasText: 'Saved ' + name })
    .waitFor();
  const saved = JSON.parse(await bytes());
  const [point] = saved.standoff.filter((p) => p.type === inkMarks.note);
  const individual = saved.blocks.find((b) => b.data?.text === phrase);
  assert.equal(point.value, individual.id);
  assert.equal(point.owner.block, sourceId);
  assert.deepEqual(point.segments[0].anchor, { kind: 'point', at: 9, affinity: 'before' });
  assert.ok(saved.standoff.some((p) => p.type === 'core/bold@1' && p.owner.block === point.value));
  console.log('Commit returned to gap 9, Undo/Redo, manual Save', JSON.stringify(point));
  await page.reload();
  await open(true);
  await inspect();
  assert.equal(await note.evaluate((el) => el.closest('[data-block]').dataset.block), individual.id);
  for (const [field, text] of [
    [note, phrase],
    [flow, principal],
  ]) {
    await field.click();
    await select(field, text.length);
    await page.keyboard.type('!');
    assert.equal(await field.textContent(), text + '!');
  }
  assert.deepEqual(errors, []);
  console.log('PASS fresh reload, same individual and association, continued Note and source editing');
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, cabinet, url] = process.argv.slice(2);
  if (mode === 'seed') await seed(cabinet);
  else {
    assert.equal(mode, 'run');
    const browser = await chromium.launch({ channel: 'chrome' });
    const page = await browser.newPage({ viewport: { width: 1510, height: 990 } });
    page.setDefaultTimeout(6000);
    console.log('Chrome', browser.version());
    try {
      await journey(page, url, cabinet);
    } catch (error) {
      console.error((await page.locator('body').innerText()).slice(-1200));
      throw error;
    } finally {
      await browser.close();
    }
  }
}
