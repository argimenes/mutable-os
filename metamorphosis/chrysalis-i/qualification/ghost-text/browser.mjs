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
import { capturePassage } from '../../extensions/ink-ghost.mts';
import { inkInsert } from '../../extensions/ink-repertoire-commands.mts';
import { inkBlocks, inkMarks, inkNoteEdges } from '../../extensions/ink-repertoire.mts';
const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))(
  'playwright-core',
);
const principal = 'The river below the bridge bends.';
const phrase = 'below the bridge ';
const detached =
  'On the far bank, a stand of reeds bent with the current. Across the water the lamps along the towpath were already lit, one after another.';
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
  lease
    .editor(source)
    .dispatch({ kind: 'replace', start: 0, end: 0, text: principal + detached }, lease.revision);
  // Same native preparation as G2. Only the live point goes away.
  capturePassage(lease, source, principal.length, principal.length + detached.length).unwrite();
  const [point] = lease.semantics.properties(inkMarks.retainedPoint);
  lease.semantics.dispatch({ kind: 'removeProperty', property: point.id }, lease.revision);
  for (const [type, start, end] of [
    ['mutable/bold@1', 10, 15],
    ['mutable/italics@1', 20, 26],
  ])
    lease.semantics.dispatch(
      {
        kind: 'createProperty',
        type,
        value: true,
        owner: { kind: 'block', block: source.id },
        segments: [{ block: source.id, anchor: { kind: 'range', start, end } }],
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
  const inspect = page.locator('.flint-ghost-peek:visible');
  const passage = inspect.locator('.flow');
  const close = inspect.getByRole('button', { name: 'Close retained passage' });
  const orphan = file.blocks.find((b) => b.data?.text === detached).id;
  const inventory = button('Retained passages…');
  const details = page.locator('.context-menu-root small');
  const dirty = page.getByText('River.ink •', { exact: true });
  async function checkDetached() {
    await inventory.click();
    await item(/On the far bank/).click();
    await inspect.waitFor();
    assert.equal(await passage.textContent(), detached);
    assert.equal(await inspect.getAttribute('data-ghost-entry'), orphan);
    assert.ok(
      await passage.evaluate((el) => el.clientHeight > parseFloat(getComputedStyle(el).lineHeight) * 2),
    );
    assert.ok(
      await close.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return (
          box.right <= innerWidth &&
          box.top >= 0 &&
          el === document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
        );
      }),
    );
    assert.equal(await inspect.evaluate((el) => el.getAnimations({ subtree: true }).length), 0);
    await page.keyboard.press('Shift+F10');
    await details.filter({ hasText: 'Detached' }).waitFor();
    assert.ok((await details.allTextContents()).join(' ').includes(orphan));
    await item('Remove Ghost Text…').click();
    await button('Cancel').click();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await inspect.waitFor({ state: 'detached' });
    assert.ok(await inventory.evaluate((el) => el === document.activeElement));
  }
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
    console.log(
      'PASS toolbar Unwrite, empty selection refused, backward selection, caret 10, marker, Undo/Redo, no Save',
    );
    return;
  }
  await dirty.waitFor();
  assert.equal(await inspect.count(), 0);
  assert.equal(await page.locator('article.folio summary').filter({ hasText: 'Ghost Text' }).count(), 0);
  assert.equal(await page.locator('[data-block="' + orphan + '"] .flow').count(), 0);
  const before = await flow.boundingBox();
  const anchor = await marker.boundingBox();
  // Observe the reveal at creation, without a wall-clock assertion.
  await marker.evaluate((el) =>
    el.ownerDocument.addEventListener(
      'click',
      () => {
        queueMicrotask(() => {
          const peek = document.querySelector('.flint-ghost-peek');
          window.reveal = peek?.getAnimations().map((a) => a.effect.getTiming().duration);
        });
      },
      { once: true },
    ),
  );
  await marker.click();
  await inspect.waitFor();
  const id = await inspect.getAttribute('data-ghost-entry');
  assert.ok(id && id !== orphan);
  const retained = inspect.locator('[data-block="' + id + '"] .flow');
  assert.equal(await retained.textContent(), phrase);
  assert.equal(await page.locator('[data-block="' + orphan + '"] .flow').count(), 0);
  assert.equal(await retained.getAttribute('aria-readonly'), 'true');
  assert.ok(
    await retained.evaluate((el) => {
      const runs = [...el.querySelectorAll('*')];
      return (
        runs.some((n) => n.textContent === 'below' && Number(getComputedStyle(n).fontWeight) >= 600) &&
        runs.some((n) => n.textContent === 'bridge' && getComputedStyle(n).fontStyle === 'italic')
      );
    }),
  );
  assert.ok(await page.evaluate(() => window.reveal?.some((ms) => ms >= 150 && ms <= 200)));
  await inspect.evaluate((el) =>
    Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)),
  );
  assert.equal((await inspect.innerText()).replace(/\s/g, ''), 'belowthebridge×');
  const strip = await inspect.boundingBox();
  assert.deepEqual(await flow.boundingBox(), before);
  assert.ok(
    Math.abs(strip.x - anchor.x) < 3 &&
      strip.y >= before.y + before.height - 1 &&
      strip.y < before.y + before.height + 12,
  );
  assert.ok(strip.width < before.width && strip.height < 58);
  console.log(
    'Native marked strip, marker, unchanged sentence bounds, reveal ms',
    strip,
    anchor,
    await page.evaluate(() => window.reveal),
  );
  await page.screenshot({
    path: join(cabinet, '..', 'peek.png'),
    clip: {
      x: Math.max(0, before.x - 34),
      y: Math.max(0, before.y - 55),
      width: Math.max(480, strip.x - before.x + strip.width + 90),
      height: 180,
    },
  });
  await close.click();
  await inspect.waitFor({ state: 'detached' });
  await marker.click();
  await marker.click();
  await inspect.waitFor({ state: 'detached' });
  await menu(flow, 10);
  await item(/Inspect Ghost Text/).click();
  assert.equal(await inspect.getAttribute('data-ghost-entry'), id);
  await page.keyboard.press('Escape');
  await caret(flow, 10);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await checkDetached();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  assert.equal(await marker.count(), 1);
  assert.equal(await flow.textContent(), after);
  assert.equal(await bytes(), original);
  await dirty.waitFor();
  console.log(
    'Close, toggle, keyboard return, wrapped detached identity, reduced motion, cancelled removal',
    id,
    orphan,
  );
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
  await passage.click({ button: 'right' });
  await details.filter({ hasText: 'Current point' }).waitFor();
  const info = (await details.allTextContents()).join(' ');
  assert.ok(info.includes(id) && info.includes(file.blocks.find((b) => b.data?.text === principal).id));
  await item('Remove Ghost Text…').click();
  assert.equal(await marker.count(), 1);
  await button('Remove').click();
  await caret(flow, 10);
  assert.equal(await retained.count(), 0);
  assert.equal(await receiver.textContent(), prefix + phrase);
  assert.equal(await inspect.count(), 0);
  await marker.waitFor({ state: 'detached' });
  assert.equal(await marker.count(), 0);
  await unavailable(id);
  await button('Undo').click();
  await marker.waitFor();
  await menu(receiver, prefix.length + 1);
  await item(/Inspect origin/).click();
  assert.equal(await inspect.getAttribute('data-ghost-entry'), id);
  // Returning directly to the origin opener is outside focus too.
  await receiver.focus();
  await inspect.waitFor({ state: 'detached' });
  assert.ok(await receiver.evaluate((el) => document.activeElement === el));
  await button('Redo').click();
  await unavailable(id);
  console.log('Restored, inspected, removed, historical origin, inverse and replay');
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
  assert.ok(
    saved.standoff.some((p) => p.type === 'mutable/italics@1' && p.owner.block === origin.owner.block),
  );
  assert.ok(!saved.standoff.some((p) => p.type === inkMarks.retainedPoint));
  await page.reload();
  await open(after);
  assert.equal(await receiver.textContent(), edited);
  await unavailable(id);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await checkDetached();
  assert.equal(await dirty.count(), 0);
  assert.equal(await marker.count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    'PASS edited historical copy, Bold/Italic, manual Save, reload, detached inspection left clean',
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
