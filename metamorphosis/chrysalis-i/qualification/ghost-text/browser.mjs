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
const principal = 'The river below the bridge bends.';
const phrase = 'below the bridge ';
const name = 'River.ink';
/** Establish a disposable specimen through public creation and manual Save. */
export async function seed(cabinet) {
  const storage = await localFolder(cabinet);
  const lease = await createResolver({ ...mediaServices(), storage }).create(name, {
    text: 'Field notes — ',
  });
  lease.dispatch(
    lease.root,
    inkInsert,
    { type: inkBlocks.page },
    { epoch: lease.epoch, revision: lease.revision },
  );
  const page = lease.targets(lease.root, 'content').find((b) => lease.type(b) === inkBlocks.page);
  const [source] = lease.targets(page, 'content');
  lease.editor(source).dispatch({ kind: 'replace', start: 0, end: 0, text: principal }, lease.revision);
  lease.semantics.dispatch(
    {
      kind: 'createProperty',
      type: 'mutable/bold@1',
      value: true,
      owner: { kind: 'block', block: source.id },
      segments: [{ block: source.id, anchor: { kind: 'range', start: 10, end: 15 } }],
    },
    lease.revision,
  );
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

/** Drive only stock controls. Compare the saved wire identities with the entry
 * revealed by the exact marker before retirement and with the surviving copy. */
export async function journey(page, url, cabinet, toolbarOnly = false) {
  const bytes = () => readFile(join(cabinet, name), 'utf8');
  const original = await bytes(),
    file = JSON.parse(original);
  const field = (text) =>
    page
      .locator(
        'article.folio:visible [data-block="' +
          file.blocks.find((b) => b.data?.text === text).id +
          '"] .flow',
      )
      .first();
  const prefix = 'Field notes — ',
    after = 'The river bends.';
  const flow = field(principal),
    receiver = field(prefix),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const button = (label) => page.getByRole('button', { name: label, exact: true }).first();
  const item = (label) => page.getByRole('menuitem', { name: label }).first();
  async function open(expected) {
    await page.locator('#notice').filter({ hasText: 'Cabinet open' }).waitFor();
    if (expected !== principal) await flow.waitFor({ timeout: 2500 }).catch(() => {});
    if (!(await flow.isVisible()))
      await page.locator('.tree button').filter({ hasText: name }).first().click();
    await flow.waitFor();
    assert.equal(await flow.textContent(), expected);
  }
  async function menu(el, start, end = start) {
    await el.click();
    await select(el, start, end);
    await page.keyboard.press('Shift+F10');
  }
  async function caret(el, gap) {
    await page.waitForFunction(
      ([el, n]) => {
        if (el !== document.activeElement) return false;
        const s = getSelection(),
          r = document.createRange();
        if (!s.isCollapsed || !el.contains(s.focusNode)) return false;
        r.selectNodeContents(el);
        r.setEnd(s.focusNode, s.focusOffset);
        return r.toString().length === n;
      },
      [await el.elementHandle(), gap],
    );
  }
  const inspect = page.locator('[data-ghost-entry]:visible').first();
  const marker = page.locator('article.folio:visible svg text').filter({ hasText: '◇' }).first();
  async function unavailable(id) {
    await menu(receiver, prefix.length + 1);
    const message = page
      .locator('.context-menu-root small')
      .filter({ hasText: 'Original no longer available' });
    await message.waitFor();
    assert.ok((await message.textContent()).includes(id));
    await page.keyboard.press('Escape');
  }
  await page.goto(url);
  await open(principal);
  // A pointer press must preserve the native selection across the Bold run.
  // Exercise the toolbar without sending any function key to the operating system.
  const unwrite = button('Unwrite');
  await unwrite.waitFor();
  await select(flow, 10);
  await unwrite.click();
  await page.locator('#notice').filter({ hasText: 'Select a passage' }).waitFor();
  assert.equal(await flow.textContent(), principal);
  await select(flow, 10 + phrase.length, 10);
  await unwrite.click();
  await caret(flow, 10);
  assert.equal(await flow.textContent(), after);
  await marker.waitFor();
  if (toolbarOnly) {
    await button('Undo').click();
    assert.equal(await flow.textContent(), principal);
    await button('Redo').click();
    assert.equal(await flow.textContent(), after);
    await marker.waitFor();
    assert.equal(await bytes(), original);
    assert.deepEqual(errors, []);
    console.log('PASS toolbar Unwrite, empty selection refused, backward selection, caret 10, marker, Undo/Redo, no Save');
    return;
  }
  await menu(flow, 10);
  await item(/Inspect Ghost Text/).click();
  await inspect.waitFor();
  const id = await inspect.getAttribute('data-ghost-entry');
  const retained = page.locator('[data-block="' + id + '"] .flow').first();
  assert.equal(await retained.textContent(), phrase);
  assert.ok(await inspect.evaluate((el) => document.activeElement === el));
  console.log('Unwrite, caret 10, marker and read-only disclosure', id);
  await button('Undo').click();
  assert.equal(await flow.textContent(), principal);
  assert.equal(await retained.count(), 0);
  await button('Redo').click();
  assert.equal(await flow.textContent(), after);
  await menu(receiver, prefix.length);
  await item('Restore Ghost Text here').click();
  const chooser = page.getByRole('combobox', { name: 'Retained passage' });
  await chooser.selectOption(id);
  await button('Restore copy').click();
  await caret(receiver, prefix.length + phrase.length);
  assert.equal(await receiver.textContent(), prefix + phrase);
  await menu(receiver, prefix.length + 1);
  await item(/Inspect origin/).click();
  await inspect.waitFor();
  assert.equal(await inspect.getAttribute('data-ghost-entry'), id);
  assert.equal(await retained.textContent(), phrase);
  await button('Remove Ghost Text…').click();
  await button('Remove').click();
  await caret(flow, 10);
  assert.equal(await retained.count(), 0);
  assert.equal(await receiver.textContent(), prefix + phrase);
  await unavailable(id);
  await button('Undo').click();
  await marker.waitFor();
  await menu(receiver, prefix.length + 1);
  await item(/Inspect origin/).click();
  assert.equal(await inspect.getAttribute('data-ghost-entry'), id);
  await button('Redo').click();
  await unavailable(id);
  console.log('Restored, inspected, removed, historical origin, inverse and replay');
  await menu(flow, 4, 10);
  await item('Unwrite').click();
  await caret(flow, 4);
  assert.equal(await flow.textContent(), 'The bends.');
  await select(receiver, prefix.length + 2);
  await page.keyboard.type('!');
  const edited = prefix + 'be!low the bridge ';
  assert.equal(await receiver.textContent(), edited);
  assert.equal(await bytes(), original);
  await page.keyboard.press('ControlOrMeta+s');
  await page
    .locator('#notice')
    .filter({ hasText: 'Saved ' + name })
    .waitFor();
  const saved = JSON.parse(await bytes());
  assert.ok(!saved.blocks.some((b) => b.id === id));
  const [origin] = saved.standoff.filter((p) => p.type === inkMarks.restoredFrom);
  assert.equal(origin.value, id);
  assert.equal(origin.segments[0].anchor.end, edited.length);
  assert.ok(
    saved.standoff.some((p) => p.type === 'mutable/bold@1' && p.owner.block === origin.owner.block),
  );
  const live = saved.standoff.filter((p) => p.type === inkMarks.retainedPoint);
  assert.equal(live.length, 1);
  assert.notEqual(live[0].value, id);
  assert.equal(saved.blocks.find((b) => b.id === live[0].value).data.text, 'river ');
  await page.reload();
  await open('The bends.');
  await marker.waitFor();
  assert.equal(await receiver.textContent(), edited);
  await unavailable(id);
  await menu(flow, 4);
  await item(/Inspect Ghost Text/).click();
  assert.equal(await inspect.getAttribute('data-ghost-entry'), live[0].value);
  await flow.click();
  await select(flow, 10);
  await page.keyboard.type('!');
  assert.equal(await flow.textContent(), 'The bends.!');
  assert.deepEqual(errors, []);
  console.log(
    'PASS second Unwrite, edited copy, Bold, manual Save, independent reload, historical and live origins, continued typing',
  );
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, cabinet, url] = process.argv.slice(2);
  if (mode === 'seed') await seed(cabinet);
  else {
    assert.ok(mode === 'run' || mode === 'toolbar');
    const browser = await chromium.launch({ channel: 'chrome' });
    const page = await browser.newPage({ viewport: { width: 1510, height: 990 } });
    page.setDefaultTimeout(6000);
    console.log('Chrome', browser.version());
    try {
      await journey(page, url, cabinet, mode === 'toolbar');
    } catch (error) {
      console.error((await page.locator('body').innerText()).slice(-1200));
      throw error;
    } finally {
      await browser.close();
    }
  }
}
