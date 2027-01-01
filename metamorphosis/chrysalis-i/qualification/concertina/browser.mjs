/** One Flint journey. Use the public writer for setup and Chrome's debugger for
 * read-only observations of the exact served executable.
 * Glossary. [Gap](../../../ontology/glossary.md#term-text-gap) counts Text scalars.
 * [Segment](../../../ontology/glossary.md#term-segment) identifies one placement. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createResolver, memoryStorage, installMoveCommand } from '../../application/index.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { localFolder } from '../../host/folder.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import {
  inkInsert,
  inkCreateTypes,
  inkAddNote,
  inkComposeTabs,
} from '../../extensions/ink-repertoire-commands.mts';

const title = 'Artists.ink';
const scene = 'The stone was brought down from the mountain and laid beside the workshop. ';
const passage =
  '🌿 ' +
  scene.repeat(6) +
  'In Florence, Buonarroti carved the marble. ' +
  scene.repeat(15) +
  'Years later he returned. ' +
  scene.repeat(4);
const short = 'Michelangelo at work.';
const other = 'Another Michelangelo was present.';
const leo = 'cf6bc936-7612-4d57-9240-3ec389dce011';
const a = 'df6bc936-7612-4d57-9240-3ec389dce010';
const b = '8a1bf0ed-2b26-4c56-bffd-dbf6ac9de020';

/** Build the same two Pages through installed Ink commands. Extra native identities
 * distinguish discontinuous, coincident, point and outside-only cases in Q1. */
export async function fixture(cabinet, extra = false, flat = false) {
  const services = mediaServices();
  // The stock media catalogue omits the optional structural move command.
  // Exercise the public placement operation only in Q1's memory owner.
  if (extra && !cabinet) installMoveCommand(services.commands);
  const storage = cabinet ? await localFolder(cabinet) : memoryStorage();
  if (cabinet && !flat) {
    const store = openCabinetKnowledge(cabinet);
    for (const [id, name] of [
      [a, 'Michelangelo'],
      [b, 'Andrea'],
      [leo, 'Leonardo'],
    ])
      store.write({ id, operationId: randomUUID(), expected: null, fields: { name } });
    store.close();
  }
  const l = await createResolver({ ...services, storage }).create(flat ? 'Sketches.ink' : title, {
    text: 'Workshop records',
  });
  const children = (ref) => l.targets(ref, 'content');
  function append(parent, type) {
    l.dispatch(parent, inkInsert, { type: inkCreateTypes[type] }, { epoch: l.epoch, revision: l.revision });
    return children(parent).at(-1);
  }
  function write(ref, text) {
    l.editor(ref).dispatch({ kind: 'replace', start: 0, end: 0, text }, l.revision);
    return ref;
  }
  if (flat) {
    const one = write(append(l.root, 'Text'), passage);
    write(append(l.root, 'Text'), scene.repeat(7));
    const two = write(children(append(l.root, 'Container'))[0], passage + ' Later.');
    for (const ref of [one, two]) mark(a, [location(ref, 'Buonarroti')]);
    await l.save();
    return { l, registry: services.registry, one, two, a };
  }
  const page = append(l.root, 'Page');
  const first = write(children(page)[0], short);
  const skip = append(page, 'Container');
  write(children(skip)[0], scene.repeat(4));
  const second = write(append(page, 'Text'), other);
  const keep = append(page, 'Container');
  const long = write(children(keep)[0], passage);
  for (const label of ['Ledger', 'Inventory'])
    write(children(append(l.root, 'Page'))[0], label + ' ' + scene.repeat(9));
  const end = append(l.root, 'Page');
  const last = write(children(end)[0], 'Michelangelo in Rome. ' + scene.repeat(45));
  function location(ref, word) {
    const text = l.editor(ref).read();
    const start = [...text.substring(0, text.indexOf(word))].length;
    return { block: ref.id, anchor: { kind: 'range', start, end: start + [...word].length } };
  }
  function mark(value, segments, type = 'legacy/entity-reference@1') {
    l.semantics.dispatch(
      { kind: 'createProperty', type, value, owner: { kind: 'document' }, segments },
      l.revision,
    );
  }
  // All specialised passages are created by the stock authoring commands.
  const grid = append(page, 'Grid');
  const cell = write(children(children(children(grid)[0])[0])[0], 'Leonardo, grid');
  const role = 'ink/south-notes@1';
  l.dispatch(page, inkAddNote, { role }, { epoch: l.epoch, revision: l.revision });
  const note = write(children(l.targets(page, role)[0])[0], 'Leonardo, note');
  l.dispatch(
    l.root,
    inkComposeTabs,
    { labels: ['Workshop', 'Studies'] },
    { epoch: l.epoch, revision: l.revision },
  );
  const tabs = children(l.root).at(-1);
  const tabText = write(children(children(children(tabs)[0])[0])[0], 'First section');
  const nextTab = children(tabs)[1];
  const tabHit = write(children(children(nextTab)[0])[0], 'Leonardo, second section');
  const source = children(l.root)[0];
  const command = { epoch: l.epoch, revision: l.revision };
  l.dispatch(
    source,
    'gloss/create@1',
    {
      ...command,
      block: source.id,
      start: 0,
      end: 8,
      wording: 'Workshop',
      raw: 'On Leonardo, a resident Gloss.',
      choice: 'plain',
    },
    command,
  );
  const glossText = children(l.targets(l.root, 'gloss/items@1')[0])[0];
  for (const ref of [cell, note, tabHit, glossText]) mark(leo, [location(ref, 'Leonardo')]);
  write(append(l.root, 'Text'), 'Afterword. ' + scene.repeat(34));
  const early = location(long, 'Buonarroti'),
    late = location(long, 'he returned');
  late.anchor.end = late.anchor.start + 2;
  mark(a, [location(last, 'Michelangelo')]);
  if (extra) {
    mark(a, [early, late]);
    mark(a, [early]);
    mark(a, [{ block: long.id, anchor: { kind: 'point', at: 1, affinity: 'before' } }]);
    mark(randomUUID(), [location(last, 'Rome')]);
  } else {
    mark(a, [late]);
    mark(a, [early]);
  }
  mark(b, [location(second, 'Michelangelo')]);
  mark(a, [location(first, 'Michelangelo')]);
  for (const [type, segment] of [
    ['mutable/bold@1', location(first, 'Michelangelo')],
    ['mutable/italics@1', location(long, 'carved')],
  ])
    l.semantics.dispatch(
      {
        kind: 'createProperty',
        type,
        value: true,
        owner: { kind: 'block', block: segment.block },
        segments: [segment],
      },
      l.revision,
    );
  await l.save();
  return {
    l,
    registry: services.registry,
    page,
    first,
    second,
    skip,
    keep,
    long,
    end,
    last,
    a,
    b,
    leo,
    cell,
    note,
    tabText,
    tabHit,
    glossText,
  };
}
const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))(
  'playwright-core',
);

/** Pause only on Edition creation. Retain the debugger object, never publish a
 * probe in the page. Read native authoring state only at named checkpoints. */
async function examineEdition(page) {
  const client = await page.context().newCDPSession(page);
  const bundle = await readFile(new URL('../../dist/mutable/app.js', import.meta.url), 'utf8');
  const lines = bundle.split('\n');
  const lineNumber = lines.findIndex((line) => line.startsWith('function mountEditionOccurrence(')) + 1;
  assert.ok(lineNumber > 0);
  let owner;
  await client.send('Debugger.enable');
  client.on('Debugger.paused', async ({ callFrames }) => {
    try {
      const { result } = await client.send('Debugger.evaluateOnCallFrame', {
        callFrameId: callFrames[0].callFrameId,
        expression: 'lease',
        objectGroup: 'qualification',
      });
      owner = result.objectId;
    } finally {
      await client.send('Debugger.resume');
    }
  });
  await client.send('Debugger.setBreakpointByUrl', { urlRegex: '/app[.]js$', lineNumber });
  return async () => {
    assert.ok(owner, 'Live Edition lease');
    const observation = await client.send('Runtime.callFunctionOn', {
      objectId: owner,
      returnByValue: true,
      functionDeclaration: String(function () {
        const visit = (ref) => [
          ref.id,
          this.type(ref),
          this.settings(ref),
          this.type(ref) === 'core/text@1' ? this.editor(ref).read() : null,
          this.targets(ref, 'content').map(visit),
        ];
        return {
          owner: this.owner,
          epoch: this.epoch,
          glosses: this.targets(this.root, 'gloss/items@1').map(visit),
          graph: visit(this.root),
          marks: this.semantics.properties(),
          dirty: this.dirty,
          revision: this.revision,
          transactions: this.work().transactions,
        };
      }),
    });
    if (observation.exceptionDetails) throw Error(observation.result.description);
    return observation.result.value;
  };
}

/** Observe the actual Text at a UTF-16 DOM offset, then let Chrome perform one
 * native pointer gesture. No programmatic caret placement in the typing proof. */
async function clickGap(flow, offset) {
  const point = await flow.evaluate((el, n) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      if (n < walker.currentNode.length) {
        const range = new Range();
        range.setStart(walker.currentNode, n);
        range.setEnd(walker.currentNode, n + 1);
        const rect = range.getBoundingClientRect();
        return [rect.left + 1, rect.top + rect.height / 2];
      }
      n -= walker.currentNode.length;
    }
    throw Error('Missing Text gap');
  }, offset);
  await flow.page().mouse.click(...point);
  await checkCaret(flow, offset);
}
async function checkCaret(flow, offset) {
  const actual = await flow.evaluate((el) => {
    const s = getSelection();
    if (!s.isCollapsed || !el.contains(s.focusNode) || document.activeElement !== el) return -1;
    const r = new Range();
    r.selectNodeContents(el);
    r.setEnd(s.focusNode, s.focusOffset);
    return r.toString().length;
  });
  assert.equal(actual, offset);
}

/** Compare physical flow and owner history across the same two occurrences.
 * All network observations retain operation names only. */
async function journey(page, url, cabinet, mode) {
  const original = await readFile(join(cabinet, title), 'utf8');
  const file = JSON.parse(original);
  const id = (text) => file.blocks.find((item) => item.data?.text === text).id;
  const panes = page.locator('article.folio:visible');
  const pane = panes.first(),
    peer = panes.nth(1);
  const field = (text, scope = pane) => scope.locator('[data-block="' + id(text) + '"] .flow').first();
  const first = field(short),
    long = field(passage),
    second = field(other);
  const button = (label) => page.getByRole('button', { name: label, exact: true }).first();
  const state = await examineEdition(page);
  const errors = [],
    requests = [];
  page.on('pageerror', (error) => errors.push(error.stack));
  page.on('request', (r) => {
    if (r.url().endsWith('/file')) requests.push(r.postDataJSON().op);
  });
  const settle = () =>
    page.evaluate(async () => {
      await document.fonts.ready;
      for (let n = 0; n < 6; n++) await new Promise(requestAnimationFrame);
    });
  let focused = 0;
  await page.exposeFunction('recordTextFocus', () => focused++);
  await page.addInitScript(() =>
    document.addEventListener(
      'focusin',
      (e) => {
        if (e.target.matches('.flow')) window.recordTextFocus();
      },
      true,
    ),
  );
  await page.goto(url);
  await page.locator('#notice').filter({ hasText: 'Cabinet open' }).waitFor();
  if (!(await first.isVisible()))
    await page.locator('.tree button').filter({ hasText: title }).first().click();
  await first.waitFor();
  await settle();
  // A failed final observation can resume on the same saved Cabinet.
  // This entry cannot edit or save. Read the live graph after reacquisition.
  async function verifyReopenedPage(saved) {
    const reopened = await state();
    assert.equal(reopened.owner, saved.owner);
    assert.equal(reopened.dirty, false);
    const direct = reopened.graph[4].filter((n) => n[1] === 'ink/page@1');
    assert.equal(direct.length, 6);
    const seventh = direct.at(-2);
    assert.ok(seventh[4].some((n) => n[3] === 'A new studio.'));
    assert.ok(saved.relations.some((r) => r.subject === saved.root && r.object.id === seventh[0]));
    const authored = saved.blocks.filter((x) => x.type === 'ink/tab-row@1');
    assert.equal(authored.length, 1);
    assert.deepEqual(Object.values(authored[0].properties[0].value.names).sort(), ['Studies', 'Workshop']);
    assert.equal(saved.blocks.filter((x) => x.type === 'ink/tab@1').length, 2);
    assert.equal(saved.blocks.filter((x) => x.type === 'ink/page@1').length, 8);
    for (let attempt = 0; attempt < 5; attempt++) {
      await pane.evaluate((el) => (el.scrollTop = el.scrollHeight));
      await settle();
      if (await pane.getByRole('tab', { name: 'Page 7', exact: true }).count()) break;
    }
    const visible = pane.getByRole('tablist', { name: 'Pages', exact: true }).last();
    console.log(
      'Reopened owner',
      reopened.owner,
      'dirty',
      reopened.dirty,
      'last strip',
      await visible.allTextContents(),
    );
    assert.deepEqual(await visible.getByRole('tab').allTextContents(), ['Page 7', 'Page 8']);
    assert.equal(await visible.getByRole('tab', { name: 'Page 7' }).getAttribute('aria-selected'), 'true');
    assert.equal(
      await pane
        .locator('[data-block="' + seventh[0] + '"] .flow')
        .first()
        .textContent(),
      'A new studio.',
    );
    assert.deepEqual(JSON.parse(await readFile(join(cabinet, title), 'utf8')), saved);
    console.log('Native graph, Workshop and Studies, Page 7 edit and ordinary selection verified');
  }
  if (mode === 'reopen') {
    await verifyReopenedPage(file);
    assert.ok(!requests.includes('replace'));
    assert.deepEqual(errors, []);
    return;
  }
  async function dimensions(scope) {
    return scope.evaluate(
      (el, [f, l]) => {
        const host = (id) => el.querySelector('[data-block="' + id + '"]');
        const box = (id) => host(id).getBoundingClientRect();
        const row = host(f).closest('[data-viewport-row]');
        return [box(l).top - box(f).top, box(f).height, box(l).height, row.getBoundingClientRect().height];
      },
      [id(short), id(passage)],
    );
  }
  const heights = await dimensions(pane),
    clean = await state();
  const near = (x, y) => assert.ok(Math.abs(x - y) <= 1, JSON.stringify({ x, y }));
  console.log('Ordinary separation, short, long, Page CSS px', heights, 'native marks', clean.marks.length);
  const launch = button('Entity List');
  requests.length = 0;
  await launch.click();
  const panel = page.locator('.entity-list');
  const sort = panel.getByLabel('Sort Entities');
  const row = (name) => panel.locator('.entity-row').filter({ hasText: name });
  const toggle = (name) => row(name).getByRole('button');
  const status = panel.locator('[role=status]');
  const check = async (text) => {
    await settle();
    assert.match(await status.innerText(), text);
  };
  const A = 'Michelangelo',
    B = 'Andrea';
  await row(A).waitFor();
  await row(B).waitFor();
  const C = 'Leonardo';
  await row(C).waitFor();
  await settle();
  const strip = pane.getByRole('tablist', { name: 'Pages', exact: true });
  const pageTab = (n) => strip.getByRole('tab', { name: 'Page ' + n, exact: true });
  const names = () => strip.getByRole('tab').allTextContents();
  console.log('Cold Open, Text focuses', focused, 'generated labels', await names());
  assert.equal(focused, 0);
  assert.deepEqual(await names(), ['Page 1', 'Page 2', 'Page 3', 'Page 4']);
  if (mode === 'baseline') return;
  const order = async () => panel.locator('.entity-row').allInnerTexts();
  assert.match((await order())[0], /Leonardo.*4/s);
  assert.match((await order())[1], /Michelangelo.*4/s);
  await sort.selectOption('Name');
  assert.match((await order())[0], /Andrea.*1/s);
  await toggle(A).hover();
  await settle();
  assert.deepEqual(await dimensions(pane), heights);
  await toggle(A).click();
  await check(/1 of 4/);
  assert.equal(focused, 0);
  const reduced = await dimensions(pane);
  console.log('Compressed', reduced);
  assert.ok(heights[0] - reduced[0] > 24 && reduced[2] < heights[2]);
  near(reduced[1], heights[1]);
  const pref = panel.getByLabel('Hide unmatched Pages');
  assert.ok(await pref.isChecked());
  assert.equal(await pageTab(2).getAttribute('data-omitted'), '');
  await pageTab(1).press('ArrowRight');
  assert.ok(await pageTab(2).evaluate((el) => document.activeElement === el));
  await page.keyboard.press('Enter');
  await settle();
  assert.ok(
    await pane
      .getByText(/^Ledger /)
      .first()
      .isVisible(),
  );
  await button('Collapse Page').click();
  await settle();
  assert.equal(await pageTab(2).getAttribute('aria-selected'), 'true');
  await button('Expand Page').click();
  await settle();
  await button('Collapse Page').click();
  await settle();
  await pref.uncheck();
  await settle();
  assert.ok(
    await pane
      .getByText(/^Ledger /)
      .first()
      .isVisible(),
  );
  await pref.check();
  await settle();
  await pageTab(1).click();
  await check(/1 of 4/);
  const edges = long.locator('xpath=ancestor::*[@data-block][1]');
  const edge = (label) => edges.getByRole('button', { name: label, exact: true });
  await edge('Expand above').click();
  await settle();
  assert.ok((await dimensions(pane))[2] > reduced[2]);
  await edge('Expand below').click();
  await settle();
  near((await dimensions(pane))[2], heights[2]);
  await edge('Collapse below').click();
  await settle();
  assert.ok(await edge('Collapse above').isVisible());
  console.log(
    'Independent edges, restored natural',
    heights[2],
    'after closing lower',
    (await dimensions(pane))[2],
  );
  const originalWrapper = await first.evaluateHandle((el) => el.closest('[data-viewport-row]'));
  const lastText = pane.locator('.flow').filter({ hasText: 'Michelangelo in Rome.' }).first();
  const scrollByWheel = async (delta) => {
    const box = await pane.boundingBox();
    await page.mouse.move(box.x + 40, box.y + 100);
    await page.mouse.wheel(0, delta);
    await page.waitForTimeout(120);
    await settle();
  };
  const observeRows = async (label) =>
    console.log(
      label,
      await pane.evaluate((el) => [
        el.scrollTop,
        el.clientHeight,
        ...[...el.querySelectorAll('[data-viewport-row]')].map((r) => [
          Math.round(r.getBoundingClientRect().top - el.getBoundingClientRect().top),
          Math.round(r.getBoundingClientRect().height),
          r.querySelector('[data-concertina-band]')?.innerText.slice(0, 9),
          r.hasAttribute('data-viewport-cue'),
        ]),
      ]),
    );
  // Workshop survives both changes of the preceding Page's height.
  // At the return crossing Page 1 still has Footnotes below the long
  // Text. Page 4 ends with that Text. Its last pixels are already visible.
  // Sample the whole crossing so an intermediate jump cannot pass simply
  // because a later correction returns Workshop to the expected position.
  async function checkPageBoundary(pageNumber) {
    const sections = pane.getByRole('tablist', { name: 'Document sections' });
    const sectionEdge = () => sections.evaluate((el) =>
      el.closest('[data-viewport-row]').getBoundingClientRect().top -
      el.closest('article').getBoundingClientRect().top);
    await scrollByWheel(Math.round(await sectionEdge()) - 16);
    if (pageNumber === 1) await pane.getByRole('heading', { name: 'Footnotes', exact: true }).waitFor();
    for (const delta of [32, 24, -24, -32]) {
      const start = await sectionEdge();
      const trace = await sections.evaluateHandle((el) => {
        const row = el.closest('[data-viewport-row]');
        const pane = el.closest('article');
        const samples = [];
        let frame;
        function observe() {
          samples.push(row.isConnected ? row.getBoundingClientRect().top - pane.getBoundingClientRect().top : null);
          frame = requestAnimationFrame(observe);
        }
        observe();
        return () => {
          cancelAnimationFrame(frame);
          return samples;
        };
      });
      await scrollByWheel(delta);
      const samples = await trace.evaluate((stop) => stop());
      await trace.dispose();
      // A jump can evict the entire Tab Row. Retain the last measured
      // frame even in that case rather than timing out on a missing row.
      const end = samples.at(-1);
      const target = start - delta;
      console.log('Page', pageNumber, 'wheel, start, end, min, max in CSS px', delta, start, end,
        Math.min(...samples), Math.max(...samples));
      assert.ok(samples.length > 1);
      assert.ok(samples.every((y) => y !== null &&
        y >= Math.min(start, target) - 1 && y <= Math.max(start, target) + 1));
      near(end, target);
      near(await sectionEdge(), target);
      await check(/1 of 4/);
      assert.equal(await pageTab(pageNumber).getAttribute('aria-selected'), 'true');
    }
    await scrollByWheel(-16000);
  }
  // From the end of the Document, scrolling back through Rome must
  // make progress even when the following Tab Row starts off screen.
  // A single large step lands inside the natural paragraph. A stream
  // of smaller steps crosses the boundary under fractional clamping.
  async function checkRomeScrollProgress() {
    await scrollByWheel(8000);
    await scrollByWheel(-1150);
    const afterLargeStep = await lastText.evaluate((el) => {
      const pane = el.closest('article');
      const box = el.closest('section').getBoundingClientRect();
      const top = pane.getBoundingClientRect().top;
      return box.bottom > top && box.top < top + pane.clientHeight;
    });
    console.log('Rome remains in view after the large return step', afterLargeStep);
    await scrollByWheel(-8000);
    // 90% makes the native end offset fractional while clientHeight and
    // scrollHeight remain integers. Restore the exact inline setting.
    const prior = await pane.evaluate((el) => {
      const zoom = el.style.zoom;
      el.style.zoom = '0.9';
      return zoom;
    });
    try {
      await settle();
      await scrollByWheel(8000);
      const trace = await pane.evaluateHandle((el) => {
        const tops = [el.scrollTop];
        let frame;
        function observe() {
          if (el.scrollTop !== tops.at(-1)) tops.push(el.scrollTop);
          frame = requestAnimationFrame(observe);
        }
        frame = requestAnimationFrame(observe);
        return () => {
          cancelAnimationFrame(frame);
          return tops;
        };
      });
      // Enough wheel travel to cover the fixture even without compression.
      for (let i = 0; i < 42; i++) {
        await page.mouse.wheel(0, -42);
        await page.waitForTimeout(45);
      }
      await settle();
      const tops = await trace.evaluate((stop) => stop());
      await trace.dispose();
      const reversals = tops.filter((top, i) => i && top > tops[i - 1] + 1);
      console.log('Rome upward wheel, start, end, reversals in CSS px', tops[0], tops.at(-1), reversals);
      assert.ok(tops[0] > 0);
      assert.deepEqual(reversals, []);
      near(tops.at(-1), 0);
      assert.ok(afterLargeStep);
      await check(/1 of 4/);
      assert.equal(await pageTab(4).getAttribute('aria-selected'), 'true');
    } finally {
      await pane.evaluate((el, zoom) => { el.style.zoom = zoom; }, prior);
      await settle();
    }
  }
  await pageTab(4).click();
  await check(/1 of 4/);
  assert.equal(await pageTab(4).getAttribute('aria-selected'), 'true');
  assert.ok(await pageTab(4).evaluate((el) => el === document.activeElement));
  await lastText.locator('xpath=ancestor::section[@data-concertina-band]').waitFor();
  assert.equal(await first.count(), 0);
  assert.ok(!(await originalWrapper.evaluate((el) => el.isConnected)));
  await checkPageBoundary(4);
  await checkRomeScrollProgress();
  await button('Next occurrence').click();
  await check(/2 of 4/);
  assert.equal(await pageTab(1).getAttribute('aria-selected'), 'true');
  await button('Previous occurrence').click();
  await check(/1 of 4/);
  assert.equal(focused, 0);
  console.log('Manual Rome 1/4, Next 2/4 on first Page, no native focus');
  await checkPageBoundary(1);
  const currentWrapper = await first.evaluateHandle((el) => el.closest('[data-viewport-row]'));
  await scrollByWheel(8000);
  assert.ok(!(await currentWrapper.evaluate((el) => el.isConnected)));
  await scrollByWheel(-16000);
  await check(/1 of 4/);
  await edge('Collapse above').click();
  await settle();
  await button('Previous occurrence').click();
  await check(/4 of 4/);
  await button('Next occurrence').click();
  await check(/1 of 4/);
  await pageTab(4).click();
  await settle();
  await button('Full view').click();
  await settle();
  assert.equal(await pageTab(4).getAttribute('aria-selected'), 'true');
  await pageTab(1).click();
  await settle();
  assert.deepEqual(await state(), clean);
  await page.getByText('Split view', { exact: true }).first().click();
  await button('Split side by side').click();
  await field(short, peer).waitFor();
  await settle();
  // Split republishes the selected occurrence. Reacquire its Window after
  // the original publication expires, without retargeting its old reader.
  await first.click();
  await settle();
  if (!(await toggle(A).count())) await launch.click();
  await row(A).waitFor();
  const peerBefore = await dimensions(peer);
  await toggle(A).click();
  await check(/1 of 4/);
  assert.deepEqual(await dimensions(peer), peerBefore);
  console.log('Omission, edges, retirement, wrap and peer verified');
  assert.ok(await pane.locator('[data-concertina-fold]').count());
  // Recheck only the affected selection and peer paths after a correction.
  // This path has no structural or persistence effects.
  if (mode === 'selection') {
    await pageTab(4).click();
    await check(/1 of 4/);
    assert.ok(await field(short, peer).isVisible());
    await button('Next occurrence').click();
    await check(/2 of 4/);
    assert.deepEqual(await state(), clean);
    assert.deepEqual(errors, []);
    assert.ok(!requests.includes('replace'));
    return;
  }
  const band = async (word) =>
    long.evaluate((el, word) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const host = el.closest('[data-block]').getBoundingClientRect();
      while (walker.nextNode()) {
        const n = walker.currentNode.data.indexOf(word);
        if (n < 0) continue;
        const r = new Range();
        r.setStart(walker.currentNode, n);
        r.setEnd(walker.currentNode, n + word.length);
        const rect = r.getBoundingClientRect();
        return rect.top >= host.top - 1 && rect.bottom <= host.bottom + 1;
      }
      return false;
    }, word);
  assert.ok((await band('Buonarroti')) && (await band('carved')) && !(await band('he returned')));
  const nativeStyle = (field, word) =>
    field.evaluate((el, word) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walker.nextNode())
        if (walker.currentNode.data.includes(word)) {
          const css = getComputedStyle(walker.currentNode.parentElement);
          return [css.fontWeight, css.fontStyle];
        }
      throw Error('Missing native run');
    }, word);
  assert.ok(Number((await nativeStyle(first, 'Michelangelo'))[0]) >= 600);
  assert.equal((await nativeStyle(long, 'carved'))[1], 'italic');
  await toggle(B).click();
  await check(/1 of 5/);
  assert.ok(await second.isVisible());
  for (const n of [2, 3, 4]) {
    await button('Next occurrence').click();
    await check(new RegExp(n + ' of 5'));
    if (n === 3) assert.ok(await band('Buonarroti'));
    if (n === 4) assert.ok((await band('he returned')) && !(await band('Buonarroti')));
  }
  await button('Previous occurrence').click();
  await check(/3 of 5/);
  await toggle(B).click();
  await check(/2 of 4/);
  assert.ok(await band('Buonarroti'));
  assert.deepEqual(await state(), clean);
  const untouched = await row(B).elementHandle();
  const stableRow = await row(A).elementHandle();
  const nameReads = () => requests.filter((op) => op === 'knowledge-references').length;
  const readsBeforeTyping = nameReads();
  const offset = passage.indexOf('Buonarroti') - 1;
  const sentinel = 'freshly quarried marble from the workshop '.repeat(3);
  await clickGap(long, offset);
  await page.keyboard.insertText(sentinel);
  await settle();
  await checkCaret(long, offset + sentinel.length);
  assert.equal(await long.textContent(), passage.slice(0, offset) + sentinel + passage.slice(offset));
  const edited = await state();
  assert.ok(edited.dirty);
  assert.equal(edited.transactions, clean.transactions + 1);
  assert.ok(await stableRow.evaluate((el) => el.isConnected));
  assert.ok(await untouched.evaluate((el) => el.isConnected));
  assert.equal(nameReads(), readsBeforeTyping);
  const start = (state) =>
    Math.min(
      ...state.marks.flatMap((p) =>
        p.value === a ? p.segments.filter((s) => s.block === id(passage)).map((s) => s.anchor.start) : [],
      ),
    );
  assert.equal(start(edited), start(clean) + sentinel.length);
  assert.equal(await toggle(A).getAttribute('aria-pressed'), 'true');
  await page.keyboard.press('Control+z');
  await settle();
  const inverse = await state();
  assert.equal(inverse.dirty, false);
  assert.deepEqual(inverse.graph, clean.graph);
  assert.deepEqual(inverse.marks, clean.marks);
  assert.equal(await long.textContent(), passage);
  await page.keyboard.press('Control+Shift+z');
  await settle();
  assert.deepEqual((await state()).graph, edited.graph);
  console.log('First native click, insertion, Undo/Redo, anchor', start(clean), start(edited));
  await first.scrollIntoViewIfNeeded();
  await clickGap(first, 3);
  await button('Annotations…').click();
  const labels = page.locator('.annotation-mark-label');
  console.log('Drawer marks', await labels.allTextContents());
  await labels
    .filter({ hasText: /entity|michelangelo/i })
    .first()
    .click();
  await button('Annotation actions').click();
  await button('Remove annotation').click();
  await settle();
  assert.match(await row(A).innerText(), /3/);
  await check(/of 3/);
  assert.equal((await state()).marks.length, clean.marks.length - 1);
  assert.ok(await untouched.evaluate((el) => el.isConnected));
  assert.ok(!(await first.evaluate((el) => el.closest('[data-concertina-fold]'))));
  if (await button('Close annotations').isVisible()) await button('Close annotations').click();
  await settle();
  await clickGap(long, offset + sentinel.length + 2);
  await settle();
  assert.ok(await first.evaluate((el) => !!el.closest('[data-concertina-fold]')));
  await page.keyboard.press('Control+z');
  await settle();
  const restored = await state();
  assert.deepEqual(restored.marks, edited.marks);
  assert.deepEqual(restored.graph, edited.graph);
  assert.match(await row(A).innerText(), /4/);
  assert.equal(restored.transactions, clean.transactions + 5);
  assert.equal(await toggle(A).getAttribute('aria-pressed'), 'true');
  assert.equal(await toggle(B).getAttribute('aria-pressed'), 'false');
  assert.equal(nameReads(), readsBeforeTyping);
  await toggle(B).click();
  await settle();
  await second.scrollIntoViewIfNeeded();
  await settle();
  await clickGap(second, 10);
  await button('Annotations…').click();
  await labels
    .filter({ hasText: /entity|andrea/i })
    .first()
    .click();
  await button('Annotation actions').click();
  await button('Remove annotation').click();
  await settle();
  assert.equal(await row(B).count(), 0);
  if (await button('Close annotations').isVisible()) await button('Close annotations').click();
  await first.scrollIntoViewIfNeeded();
  await settle();
  await clickGap(first, 2);
  await page.keyboard.press('Control+z');
  await settle();
  assert.equal(await toggle(B).getAttribute('aria-pressed'), 'false');
  assert.equal(await toggle(A).getAttribute('aria-pressed'), 'true');
  const recovered = await state();
  assert.deepEqual(recovered.marks, restored.marks);
  assert.equal(recovered.transactions, clean.transactions + 7);
  console.log('Last reference Undo restores unchecked row', recovered.transactions - clean.transactions);
  const editEdge = () => first.evaluate((el) => el.getBoundingClientRect().top);
  const previousEdge = await editEdge();
  await button('Full view').click();
  await settle();
  console.log('Full view native editing edge', previousEdge, await editEdge());
  near(previousEdge, await editEdge());
  assert.equal(await toggle(A).getAttribute('aria-pressed'), 'false');
  assert.equal(await pane.locator('[data-concertina-fold],[data-concertina-band]').count(), 0);
  assert.deepEqual(await state(), recovered);
  const natural = await dimensions(pane);
  const latest = await dimensions(peer);
  natural.forEach((x, i) => near(x, latest[i]));
  assert.ok(natural[3] > peerBefore[3]);
  console.log('Edited natural', natural, 'peer', latest);
  assert.ok(await pref.isChecked());
  await toggle(C).click();
  await check(/1 of 4/);
  assert.ok(await field('Leonardo, grid').isVisible());
  await button('Next occurrence').click();
  await check(/2 of 4/);
  assert.ok(await field('Leonardo, note').isVisible());
  await button('Next occurrence').click();
  await check(/3 of 4/);
  const studies = field('Leonardo, second section');
  assert.ok(await studies.isVisible());
  const authored = pane.getByRole('tablist', { name: 'Document sections' });
  assert.deepEqual(await authored.getByRole('tab').allTextContents(), ['Workshop', 'Studies']);
  assert.equal(await strip.count(), 1);
  await scrollByWheel(-16000);
  await check(/3 of 4/);
  // The first Text can still hold the editing selection. Inspect the
  // untouched unmatched second Text as the Page reduction discriminator.
  await observeRows('Leading direct Page');
  assert.ok(await second.evaluate((el) => !!el.closest('[data-concertina-fold]')));
  const edgeDistance = () =>
    studies.evaluate(
      (el) =>
        el.closest('[data-viewport-row]').getBoundingClientRect().top -
        el.closest('article').getBoundingClientRect().top,
    );
  await scrollByWheel(Math.ceil(await edgeDistance()) + 6);
  await check(/3 of 4/);
  await observeRows('Visible authored Tab transfer');
  assert.equal(await authored.getByRole('tab', { name: 'Studies' }).getAttribute('aria-selected'), 'true');
  assert.equal(await pageTab(1).getAttribute('aria-selected'), 'true');
  assert.ok(await second.evaluate((el) => !el.closest('[data-concertina-fold]')));
  const landed = await edgeDistance();
  await settle();
  near(landed, await edgeDistance());
  console.log('Authored strip edge', landed, 'cursor', await status.innerText());
  await button('Next occurrence').click();
  await check(/4 of 4/);
  const gloss = pane.locator('[data-concertina-gloss] .flow').first();
  assert.equal(await gloss.textContent(), 'On Leonardo, a resident Gloss.');
  const beforeGloss = await state();
  await clickGap(gloss, 2);
  await page.keyboard.insertText(' artist');
  await settle();
  const afterGloss = await state();
  assert.equal(await gloss.textContent(), 'On artist Leonardo, a resident Gloss.');
  assert.equal(afterGloss.transactions, beforeGloss.transactions + 1);
  assert.ok(afterGloss.dirty);
  assert.equal(afterGloss.owner, clean.owner);
  assert.equal(afterGloss.epoch, clean.epoch);
  const glossId = id('On Leonardo, a resident Gloss.');
  assert.equal(afterGloss.glosses[0][4][0][0], glossId);
  assert.ok(
    afterGloss.marks.some(
      (p) =>
        p.value === leo &&
        p.segments.some((s) => s.block === glossId && s.anchor.start === 10 && s.anchor.end === 18),
    ),
  );
  await button('Next occurrence').click();
  await check(/1 of 4/);
  console.log('Native Gloss rebased after one edit, returned to principal grid');
  await button('Full view').click();
  await settle();
  assert.deepEqual(await state(), afterGloss);
  assert.equal(await readFile(join(cabinet, title), 'utf8'), original);
  // Leave a live borrowed Gloss on screen as the publication changes.
  // The incoming lease must never receive the old host or its draft.
  await toggle(C).click();
  await check(/1 of 4/);
  await button('Previous occurrence').click();
  await check(/4 of 4/);
  assert.equal(await gloss.textContent(), 'On artist Leonardo, a resident Gloss.');
  const oldGloss = await gloss.elementHandle();
  const changingFile = requests.length;
  await page.locator('.tree button').filter({ hasText: 'Sketches.ink' }).first().click();
  await settle();
  const sketch = await state();
  assert.notEqual(sketch.owner, afterGloss.owner);
  assert.equal(sketch.glosses.length, 0);
  assert.equal(await pane.locator('[data-concertina-gloss]').count(), 0);
  assert.equal(requests.slice(changingFile).filter((op) => op === 'read-document-source').length, 1);
  console.log(
    'Distinct Document owners',
    afterGloss.owner,
    sketch.owner,
    'one file read on opening Sketches',
  );
  const oldRows = await panel.locator('.entity-row').count();
  console.log('Original publication rows after file change', oldRows);
  assert.equal(oldRows, 0);
  assert.equal(await oldGloss.evaluate((el) => el.isConnected), false);
  await launch.click();
  await settle();
  const flatList = page
    .locator('.entity-list')
    .filter({ hasText: 'Michelangelo' })
    .filter({ hasNotText: 'Leonardo' })
    .last();
  await flatList.locator('.entity-row button').first().click();
  await settle();
  assert.equal(await flatList.getByLabel('Hide unmatched Pages').isVisible(), false);
  assert.match(await flatList.innerText(), /1 of 2/);
  assert.equal(await pane.locator('[data-concertina-band]').count(), 2);
  await flatList.getByRole('button', { name: 'Previous occurrence' }).click();
  await settle();
  assert.match(await flatList.innerText(), /2 of 2/);
  await flatList.getByRole('button', { name: 'Full view' }).click();
  await settle();
  assert.equal(await pane.locator('[data-concertina-band]').count(), 0);
  await flatList.locator('.entity-row button').first().click();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await settle();
  assert.equal(await flatList.count(), 0);
  assert.equal(await pane.locator('[data-concertina-band]').count(), 0);
  assert.deepEqual(await state(), sketch);
  assert.equal(await readFile(join(cabinet, title), 'utf8'), original);
  console.log('Pageless and independent source checked');
  console.log(
    'Remount restored. Host calls',
    Object.fromEntries([...new Set(requests)].map((op) => [op, requests.filter((x) => x === op).length])),
  );
  assert.deepEqual(
    requests.filter((op) => !['knowledge-acquire', 'knowledge-release', 'knowledge-references'].includes(op)),
    ['read-document-source'],
  );
  // Exercise the ordinary Ink panel and a single deliberate Save after
  // projection-only transport has been distinguished above.
  await page.locator('.tree button').filter({ hasText: title }).first().click();
  await settle();
  const ink = page.locator('summary').filter({ hasText: 'Ink authoring' }).first();
  const choose = page.getByLabel('Ink Block', { exact: true });
  const appendPage = async () => {
    await ink.click();
    await choose.selectOption({ index: 0 });
    await page.getByLabel('New Block type', { exact: true }).selectOption({ label: 'Page' });
    await button('Insert Block').click();
    await settle();
    const created = await choose
      .locator('option')
      .evaluateAll((options) => options.filter((o) => o.textContent.trim() === 'Page').at(-1).value);
    await ink.click();
    await scrollByWheel(24000);
    return created;
  };
  const added = await appendPage();
  const fresh = pane.locator('[data-block="' + added + '"] .flow').first();
  await fresh.waitFor();
  assert.equal(await pageTab(7).count(), 0);
  await fresh.click();
  await page.keyboard.insertText('A new studio.');
  await settle();
  const extra = await appendPage();
  assert.notEqual(extra, added);
  assert.ok((await pageTab(7).isVisible()) && (await pageTab(8).isVisible()));
  await pageTab(8).click();
  await ink.click();
  await choose.selectOption(extra);
  await button('Delete Block and owned content').click();
  await ink.click();
  await settle();
  assert.equal(await pageTab(7).count(), 0);
  await button('Undo').click();
  await settle();
  assert.equal(await pageTab(8).count(), 1);
  const checkpoint = requests.length;
  const written = page.waitForResponse(
    (res) => res.url().endsWith('/file') && res.request().postDataJSON()?.op === 'replace',
  );
  await button('Save').click();
  assert.equal((await written).status(), 200);
  await page.locator('#notice').filter({ hasText: /saved/i }).waitFor();
  await settle();
  const persisted = JSON.parse(await readFile(join(cabinet, title), 'utf8'));
  const tabsOf = (f) =>
    f.blocks
      .filter((x) => ['ink/tab@1', 'ink/tab-row@1'].includes(x.type))
      .map(({ id, type, properties }) => ({ id, type, properties }));
  assert.deepEqual(tabsOf(persisted), tabsOf(file));
  assert.equal(persisted.blocks.filter((x) => x.type === 'ink/page@1').length, 8);
  for (const target of [added, extra])
    assert.ok(persisted.relations.some((r) => r.subject === persisted.root && r.object.id === target));
  await button('Close tab').click();
  await settle();
  await page.locator('.tree button').filter({ hasText: title }).first().click();
  await settle();
  await verifyReopenedPage(persisted);
  console.log(
    'Singleton → 7/8 → singleton → Undo. Native edit, single Save and reopening',
    requests.slice(checkpoint),
  );
  assert.deepEqual(errors, []);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, cabinet, url] = process.argv.slice(2);
  if (mode === 'seed') {
    (await fixture(cabinet)).l.close();
    (await fixture(cabinet, false, true)).l.close();
  } else {
    const browser = await chromium.launch({ channel: 'chrome' });
    const page = await browser.newPage({ viewport: { width: 1710, height: 1050 } });
    page.setDefaultTimeout(5000);
    console.log('Chrome', browser.version());
    try {
      await journey(page, url, cabinet, mode);
      console.log('PASS', mode);
    } catch (error) {
      console.error(error.message);
      console.error('Last status', await page.locator('.entity-list [role=status]').allTextContents());
      throw error;
    } finally {
      await browser.close();
    }
  }
}
