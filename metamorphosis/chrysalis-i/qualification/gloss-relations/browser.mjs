/** One Chrome witness on the local Flint specimen. Keep the managed Cabinet
 * available for human play. Use only ordinary controls and browser coverage.
 * Glossary. [Gloss as Block](../../../ontology/glossary.md#concept-block) is one thought.
 * [Gaps](../../../ontology/glossary.md#term-text-gap) count preceding scalars in ASCII fixture text. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))(
  'playwright-core',
);

/** Exercise successive checkpoints in this same tab. A failure reports the
 * visible panel before propagating so the affected boundary can be isolated. */
export async function journey(page, url, file) {
  const flow = page.locator('article.folio:visible .flow').first();
  const panel = page.locator('.satellite-editor');
  const click = (name, parent = panel) =>
    parent.getByRole('button', { name, exact: true }).first().click();
  const tab = (name) => panel.getByRole('tab', { name, exact: true }).click();
  const field = (name) => panel.getByLabel(name, { exact: true });
  const node = (id) => panel.locator('[data-gloss="' + id + '"]').first();
  const selection = () => panel.locator('[data-selection]').getAttribute('data-selection');
  const revision = async () =>
    Number(await panel.locator('[data-revision]').first().getAttribute('data-revision'));
  const read = async () => JSON.parse(await readFile(file, 'utf8'));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  async function enter(reopen = false) {
    if (reopen) await page.reload();
    else await page.goto(url);
    await page.locator('#notice').filter({ hasText: 'Cabinet open' }).waitFor();
    if (!(await flow.isVisible()))
      await page.locator('.tree button').filter({ hasText: 'Thoughts.ink' }).click();
    await flow.click();
  }
  async function select(start, end = start) {
    await flow.evaluate(
      (el, [a, b]) => {
        el.focus();
        const gap = (pos) => {
          const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          while (walk.nextNode()) {
            if (pos <= walk.currentNode.length) return [walk.currentNode, pos];
            pos -= walk.currentNode.length;
          }
          throw Error('Source gap missing');
        };
        document.getSelection().setBaseAndExtent(...gap(a), ...gap(b));
      },
      [start, end],
    );
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
  }
  const open = () => click('Local References', page);
  const identities = () =>
    panel.locator('[data-gloss]').evaluateAll((items) => items.map((el) => el.dataset.gloss));
  const edgeIds = () =>
    panel.locator('[data-edge]').evaluateAll((items) => items.map((el) => el.dataset.edge));
  await enter();
  const original = await read();
  for (const [start, end, text] of [
    [0, 5, 'Inquiry'],
    [6, 10, 'Twin'],
    [11, 16, 'Twin'],
    [17, 22, 'Harmony'],
  ]) {
    await select(start, end);
    await click('Create Gloss', page);
    await panel.locator('.gloss-draft .flow').first().focus();
    await page.keyboard.insertText(text);
    await click('Commit');
    await click('Done');
  }
  await select(12);
  await click('Inspect Gloss', page);
  await click('Detach this use');
  await open();
  const ids = await identities();
  assert.equal(new Set(ids).size, 4);
  const [a, b, c, d] = ids;
  await field('Find by text or Type').fill('Twin');
  await click('Find');
  assert.deepEqual(await identities(), [b, c]);
  await node(c).click();
  await click('Passages');
  await panel.getByText('No surviving passage').waitFor();
  await click('Cancel');
  await click('Edit Gloss');
  await click('Done');
  assert.equal(await selection(), c);
  console.log('Register, detached namesake, native editor', ids);
  for (const [source, target, predicate] of [
    [a, b, 'asks'],
    [a, c, 'needs'],
    [b, d, 'supports'],
    [c, d, 'explains'],
    [d, a, 'renews'],
  ]) {
    await node(source).click();
    await click('Add relationship');
    await field('Predicate').fill(predicate);
    await field('Target').selectOption(target);
    await click('Review relationship');
    await click('Create');
    await panel.getByText('Updated · Undo available').waitFor();
  }
  await node(a).click();
  const first = (await edgeIds())[0];
  await click('Edit relationship');
  await field('Predicate').fill('invites');
  await click('Review relationship');
  await click('Apply changes');
  assert.ok((await panel.locator('[data-edge="' + first + '"]').textContent()).includes('invites'));
  console.log('Five authored arrows, revised', first);
  const before = await revision();
  const position = () => flow.evaluate((el) => el.getBoundingClientRect().top);
  const top = await position();
  await tab('Structure');
  await panel.getByRole('combobox', { name: 'Direction', exact: true }).selectOption('Outgoing');
  const branch = (id) =>
    panel
      .locator('.local-step')
      .filter({ has: page.locator('button[data-gloss="' + id + '"]') })
      .first();
  await click('Expand', branch(b));
  await click('Expand', branch(c));
  assert.equal(await panel.locator('.local-step [data-gloss="' + d + '"]').count(), 2);
  await node(d).click();
  await click('Expand', panel.locator('.local-step .local-step').first());
  await panel.getByText(/Cycle to step 0/).waitFor();
  await tab('Register');
  assert.equal(await selection(), d);
  await tab('Graph');
  assert.equal(await selection(), d);
  assert.equal(await position(), top);
  assert.equal((await edgeIds()).length, 3);
  await panel.getByRole('combobox', { name: 'Extent', exact: true }).selectOption('Document');
  const network = await edgeIds();
  assert.equal(new Set(network).size, 5);
  await panel.locator('svg').waitFor();
  console.log('Structure, cycle and diagram', network);
  await page.setViewportSize({ width: 500, height: 900 });
  await panel.getByText(/too narrow/).waitFor();
  assert.deepEqual(await edgeIds(), network);
  await node(b).focus();
  await page.keyboard.press('Enter');
  assert.equal(await selection(), b);
  await page.setViewportSize({ width: 1510, height: 990 });
  await tab('Register');
  await click('Passages');
  await click('Reveal passage');
  assert.equal(await page.evaluate(() => document.getSelection().toString()), 'Beta');
  await click('Cancel');
  await tab('Graph');
  await panel.locator('svg').waitFor();
  assert.equal(await revision(), before);
  console.log('Keyboard fallback, explicit Beta reveal, navigation revision', before);
  await select(25);
  // V8 precise coverage counts real calls in the unmodified production bundle.
  const session = await page.context().newCDPSession(page);
  await session.send('Profiler.enable');
  await session.send('Profiler.startPreciseCoverage', { callCount: true, detailed: false });
  await session.send('Profiler.takePreciseCoverage');
  await page.keyboard.type('x');
  await wait(350);
  const { result } = await session.send('Profiler.takePreciseCoverage');
  await session.send('Profiler.stopPreciseCoverage');
  await session.detach();
  const functions = result.filter((s) => s.url.includes('app.js')).flatMap((s) => s.functions);
  const calls = (name) =>
    functions.filter((f) => f.functionName === name).reduce((sum, f) => sum + f.ranges[0].count, 0);
  const counts = Object.fromEntries(
    [
      'readReferenceInventory',
      'readEdge',
      'drawLocalGraph',
      'captureDocumentForSave',
      'confirmRelation',
      'prepareBlockPropertyChange',
      'invalidateRelationshipReview',
      'publishBlockChanges',
    ].map((name) => [name, calls(name)]),
  );
  console.log('Ordinary principal edit', counts);
  for (const [name, count] of Object.entries(counts))
    assert.equal(
      count,
      ['invalidateRelationshipReview', 'publishBlockChanges'].includes(name) ? 1 : 0,
      name,
    );
  assert.deepEqual(await read(), original);
  assert.ok((await flow.textContent()).includes('x'));
  await click('Close');
  await open();
  assert.equal(await revision(), before + 1);
  await tab('Graph');
  await panel.getByRole('combobox', { name: 'Extent', exact: true }).selectOption('Document');
  assert.deepEqual(await edgeIds(), network);
  await click('Close');
  await flow.focus();
  await page.keyboard.press('ControlOrMeta+s');
  await page.locator('#notice').filter({ hasText: 'Saved Thoughts.ink' }).waitFor();
  const saved = await read();
  const leaves = saved.blocks.filter((row) => row.type === 'gloss/relation@1');
  assert.equal(leaves.length, 5);
  assert.equal(saved.standoff.filter((p) => p.type === 'gloss/use@1').length, 3);
  assert.deepEqual(leaves.find((row) => row.id === first).properties[0].value, {
    source: a,
    target: b,
    predicate: 'invites',
  });
  await enter(true);
  await open();
  assert.deepEqual(await identities(), ids);
  await tab('Graph');
  await panel.getByRole('combobox', { name: 'Extent', exact: true }).selectOption('Document');
  assert.deepEqual(await edgeIds(), network);
  assert.deepEqual(errors, []);
  console.log('PASS panel release, manual Save, reopened network, 4 Glosses, 3 uses, 5 edges');
}
export async function run(url, file) {
  const browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1510, height: 990 } });
  page.setDefaultTimeout(5000);
  console.log('Chrome', browser.version());
  try {
    await journey(page, url, file);
  } catch (error) {
    console.error((await page.locator('body').innerText()).slice(-1500));
    throw error;
  } finally {
    await browser.close();
  }
}
if (import.meta.url === new URL('file://' + process.argv[1]).href)
  await run(process.argv[2], process.argv[3]);
