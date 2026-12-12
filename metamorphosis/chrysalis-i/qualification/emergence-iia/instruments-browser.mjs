/** Exercise shipping Flint, LER, Scry and CARDex on disposable historical data.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) — the pane which owns each selection and input frame.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import Database from 'better-sqlite3';
import { openFoundation } from '../../../../src/knowledge-sqlite/foundation.mjs';
import { cabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { extractHistoricalKnowledge, specimens } from '../persistence-iia/historical-extract.mjs';

const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(path.join(pkg, '../../atlas-viewer/package.json'))('playwright-core');
const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'emergence-iia-'));
const cabinet = path.join(directory, 'cabinet'), settings = path.join(directory, 'settings');
const filename = 'Michelangelo.ink';
// The isolated Semantex laboratory reuses exactly these gestures and counters.
const lerTitle = process.env.INSTRUMENT_LER_NAME ?? 'LER';
const evidence = {};
let server, browser;

async function launchHost() {
  server = spawn(process.execPath, ['--experimental-strip-types', path.join(pkg, 'mutable/server.mjs'), '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: settings }, stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: server.stdout });
  const [line] = await once(lines, 'line'); lines.close();
  return line.match(/http:\/\/\S+/)[0];
}
async function stopHost() {
  if (!server || server.exitCode !== null || server.signalCode !== null) return;
  const done = once(server, 'exit'); server.kill(); await done;
}

/** Place a real browser selection across native inline runs in one Block.
 * Use keyboard gestures afterward to qualify selection refinement and editing. */
async function selectText(flow, phrase, backward = false) {
  await flow.evaluate((element, { text, backward }) => {
    element.focus();
    const start = element.textContent.indexOf(text);
    if (start < 0) throw Error('Passage not found: ' + text);
    const nodes = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node);
    function address(offset) {
      for (const node of nodes) {
        if (offset <= node.length) return [node, offset];
        offset -= node.length;
      }
      throw Error('Selection outside the Block');
    }
    const first = address(start), last = address(start + text.length);
    getSelection().setBaseAndExtent(...(backward ? last : first), ...(backward ? first : last));
  }, { text: phrase, backward });
}
const phrases = ['You', 'ask', 'me', 'your', 'letter'];
const panel = (page, title) => page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: new RegExp('^' + title + '$') }) });
const launcher = (page, application) => page.locator('#launcher').getByRole('button', { name: application, exact: true });

/** Rename one qualified native Entity through CARDex under explicit name order.
 * The browser oracle retains row elements and derives expected order before
 * each measured update. Interval time includes native work and two frames.
 */
async function qualifyNativeFarMoves({ page, ler, cardex, group, flint, additional }) {
  const sort = ler.getByLabel(lerTitle === 'LER' ? 'Sort local mentions' : 'Sort entities', { exact: true });
  const orderBefore = await page.evaluate(() => ({ ...window.semantexQualification?.placement }));
  await sort.selectOption('Name');
  const explicitNameSort = await page.evaluate(before => {
    const orderAfter = window.semantexQualification?.placement;
    return orderAfter && Object.fromEntries(Object.entries(orderAfter).map(([key, value]) => [key, value - before[key]]));
  }, orderBefore);
  await group.getByRole('button', { name: 'Inspect Florence in CARDex' }).press('Enter');
  await cardex.getByLabel('Search records').fill(specimens.florence);
  await cardex.locator('.record-row').filter({ hasText: 'Florence' }).first().click();
  await cardex.locator('.record-form small').filter({ hasText: specimens.florence }).waitFor();
  const list = ler.locator('.group-list');
  const sourceName = path.join(cabinet, filename);
  const beforeBytes = await fs.readFile(sourceName);
  const results = [];
  const trace = await page.context().newCDPSession(page);
  await trace.send('Performance.enable');
  const readRendererMetrics = async () => Object.fromEntries(
    (await trace.send('Performance.getMetrics')).metrics
      .filter(({ name }) => ['LayoutCount', 'LayoutDuration', 'RecalcStyleCount',
        'RecalcStyleDuration', 'JSHeapUsedSize', 'Nodes'].includes(name))
      .map(({ name, value }) => [name, value]),
  );
  for (const [previousName, name] of [['Florence', 'Zulu placement witness'], ['Zulu placement witness', 'Florence']]) {
    await list.evaluate((element, { previousName, name }) => {
      const rows = [...element.children];
      const label = node => node.querySelector('.group-title').textContent.split(' · ')[0];
      const target = rows.find(node => label(node) === previousName);
      if (!target) throw Error('Named CARDex target missing from the collection');
      const expected = rows.map(node => ({ key: node.dataset.reference, name: node === target ? name : label(node) }))
        .sort((a, b) => a.name.localeCompare(b.name) || a.key.localeCompare(b.key));
      const counters = window.semantexQualification?.placement;
      const witness = { rows, target, expected: expected.map(row => row.key),
        from: rows.indexOf(target), to: expected.findIndex(row => row.key === target.dataset.reference),
        events: [], copied: window.semantexQualification?.copiedRowReferences,
        work: counters && { ...counters }, qualifiedReads: referenceIdentities.length, began: 0 };
      witness.observer = new MutationObserver(entries => witness.events.push(...entries));
      witness.observer.observe(element, { subtree: true, childList: true, attributes: true, characterData: true });
      window.farPlacement = witness;
    }, { previousName, name });
    await cardex.getByRole('textbox', { name: 'name', exact: true }).fill(name);
    const beforeRenderer = await readRendererMetrics();
    await page.evaluate(() => { farPlacement.began = performance.now(); });
    await cardex.getByRole('button', { name: 'Apply changes' }).click();
    const heading = list.locator('button.group-title').filter({ hasText: new RegExp('^' + name + ' · [0-9]+$') });
    try {
      await heading.waitFor({ state: 'attached', timeout: 12000 });
    } catch (error) {
      console.error(JSON.stringify({ stage: 'native far rename', name,
        cardex: await cardex.locator('.instrument, .record-form, [role="status"]').allTextContents(),
        notice: await page.locator('#notice').textContent(),
        work: await list.evaluate(element => ({ count: element.childElementCount,
          operations: calls.slice(-16), reads: referenceIdentities.slice(farPlacement.qualifiedReads),
          previous: farPlacement.target.querySelector('.group-title').textContent })),
      }));
      throw error;
    }
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const afterRenderer = await readRendererMetrics();
    const check = await list.evaluate(element => {
      const witness = window.farPlacement;
      witness.events.push(...witness.observer.takeRecords());
      witness.observer.disconnect();
      const actual = [...element.children];
      const childEvents = witness.events.filter(event => event.target === element);
      const elements = nodes => nodes.filter(node => node.matches?.('.mention-group'));
      const adds = elements(childEvents.flatMap(event => [...event.addedNodes]));
      const removals = elements(childEvents.flatMap(event => [...event.removedNodes]));
      const counters = window.semantexQualification?.placement;
      return { from: witness.from, to: witness.to, count: actual.length,
        completeOrder: actual.every((node, index) => node.dataset.reference === witness.expected[index])
          && actual.length === witness.expected.length,
        retained: witness.rows.every(node => element.contains(node)),
        affectedOnly: adds.length === 1 && removals.length === 1
          && adds[0] === witness.target && removals[0] === witness.target,
        unrelatedContent: witness.events.filter(event =>
          [...(event.target.parentElement ? [event.target.parentElement] : []), event.target]
            .some(node => { const row = node.closest?.('.mention-group'); return row && row !== witness.target; })).length,
        adds: adds.length, removals: removals.length, elapsedThroughTwoFramesMs: performance.now() - witness.began,
        index: counters && Object.fromEntries(Object.entries(counters).map(([key, value]) => [key, value - witness.work[key]])),
        copied: counters && window.semantexQualification.copiedRowReferences - witness.copied,
        qualifiedReads: referenceIdentities.slice(witness.qualifiedReads) };
    });
    assert.ok(Math.abs(check.to - check.from) >= additional, JSON.stringify(check));
    assert.ok(check.completeOrder && check.retained && check.affectedOnly, JSON.stringify(check));
    assert.equal(check.unrelatedContent, 0, JSON.stringify(check));
    assert.deepEqual(check.qualifiedReads, [specimens.florence]);
    if (check.index) {
      assert.equal(check.copied, 0);
      assert.equal(check.index.bulkRows, 0);
      assert.equal(check.index.mounts + check.index.disposals, 0);
      assert.equal(check.index.moves, 1);
    }
    results.push({ ...check, rendererMetrics: { before: beforeRenderer, after: afterRenderer } });
  }
  await trace.detach();
  const filterCrossing = process.env.INSTRUMENT_FILTER_CROSSING === '1'
    ? await witnessFilteredRename(page, ler, cardex, group) : undefined;
  // The filter crossing brings LER forward and may cover CARDex's close button.
  await cardex.getByRole('button', { name: 'Close Cardex' }).press('Enter');
  await sort.selectOption('Frequency');
  assert.deepEqual(await fs.readFile(sourceName), beforeBytes);
  assert.equal(await flint.locator('.tabbar .current').filter({ hasText: '•' }).count(), 0);
  return { explicitNameSort, moves: results, filterCrossing };
}

/** Resolve a real CARDex rename across an active filter boundary. The selected
 * occurrence may be restored upon reveal, but hidden excerpts have no demand.
 */
async function witnessFilteredRename(page, ler, cardex, group) {
  const filter = ler.getByLabel('Filter entities');
  const field = cardex.getByRole('textbox', { name: 'name', exact: true });
  const apply = cardex.getByRole('button', { name: 'Apply changes' });
  await filter.fill('Florence');
  const heading = group.locator('.group-title');
  if (await heading.getAttribute('aria-expanded') !== 'true') await heading.press('Enter');
  await group.locator('.mention').first().waitFor();
  const readScopes = () => page.evaluate(() => window.semantexQualification.excerpts);
  const visible = await readScopes();
  await group.evaluate(element => { window.gateACrossing = new WeakRef(element); });
  await field.fill('Zulu visibility crossing');
  await apply.click();
  // Follow this exact node, whose accessible name changes with the commit.
  await page.waitForFunction(() => window.gateACrossing.deref()?.isConnected === false);
  const hidden = await readScopes();
  console.error('Gate A filtered rename detached ' + JSON.stringify({ visible, hidden }));
  await field.fill('Florence');
  await apply.click();
  await group.locator('.mention').first().waitFor();
  const revealed = await readScopes();
  assert.equal(await group.evaluate(element => window.gateACrossing.deref() === element), true);
  await page.evaluate(() => { delete window.gateACrossing; });
  await filter.fill('');
  const result = { visible, hidden, revealed };
  console.error('Gate A filter crossing ' + JSON.stringify(result));
  assert.ok(visible > 0);
  assert.equal(revealed, visible);
  return result;
}

/** Exercise the same physical input route on both compositions. Record time
 * through two rendered frames separately from Playwright's actionability.
 * The mutation count covers subtree child lists and hidden attributes.
 */
async function replayFilters(page, ler) {
  const filter = ler.getByLabel('Filter entities', { exact: true });
  const list = ler.locator('.group-list');
  const population = await list.locator('.mention-group').count();
  const samples = [];
  const trace = await page.context().newCDPSession(page);
  await trace.send('Performance.enable');
  async function readFilterMetrics() {
    const { metrics } = await trace.send('Performance.getMetrics');
    return Object.fromEntries(metrics.filter(({ name }) => ['LayoutCount', 'LayoutDuration',
      'RecalcStyleCount', 'RecalcStyleDuration', 'ScriptDuration', 'TaskDuration'].includes(name))
      .map(({ name, value }) => [name, value]));
  }
  for (let repetition = 1; repetition <= 3; repetition++) {
    for (const [value, expected] of [['exclude every witnessed label', 0], ['', population]]) {
      await filter.evaluate(input => {
        const element = input.closest('.pane').querySelector('.group-list');
        const sample = { events: 0, directChanges: 0 };
        const observer = new MutationObserver(records => { sample.directChanges += records.length; });
        observer.observe(element, { childList: true, attributes: true, attributeFilter: ['hidden'], subtree: true });
        function recordInput() {
          const started = performance.now();
          sample.events++;
          requestAnimationFrame(() => requestAnimationFrame(() => {
            sample.inputThroughTwoFramesMs = performance.now() - started;
            sample.visibleRows = [...element.children].filter(node => !node.hidden).length;
          }));
        }
        input.addEventListener('input', recordInput, { capture: true });
        window.gateAFilter = { sample, finish() {
          input.removeEventListener('input', recordInput, { capture: true });
          observer.disconnect();
          return { ...sample, value: input.value, connected: input.isConnected,
            disabled: input.disabled, readOnly: input.readOnly };
        } };
      });
      const metricsBefore = await readFilterMetrics();
      const before = performance.now();
      let error;
      let fillMs;
      try {
        await filter.fill(value);
        fillMs = performance.now() - before;
      } catch (failure) { error = failure; }
      // The driver's deadline can expire after Chromium dispatches input.
      // Observe settlement without issuing a second gesture.
      if (!error || await page.evaluate(() => window.gateAFilter.sample.events > 0)) {
        try {
          await page.waitForFunction(() => window.gateAFilter.sample.visibleRows !== undefined, null, { timeout: 12000 });
        } catch (failure) { error ??= failure; }
      }
      const metricsAfter = await readFilterMetrics();
      const rendererDelta = Object.fromEntries(Object.entries(metricsAfter)
        .map(([key, value]) => [key, value - metricsBefore[key]]));
      const sample = { repetition, action: value ? 'hide' : 'reveal', expected, fillMs, rendererDelta,
        ...(await page.evaluate(() => {
          const sample = window.gateAFilter.finish();
          delete window.gateAFilter;
          return sample;
        })),
      };
      if (error) sample.error = error.message;
      console.error('Gate A filter ' + JSON.stringify(sample));
      samples.push(sample);
      if (error || sample.visibleRows !== expected) {
        await trace.detach();
        return { population, samples, completed: false };
      }
    }
  }
  await trace.detach();
  return { population, samples, completed: true };
}

/** Count detached command writes caused by a real Flint selection. The same
 * gesture must enable Florence after reveal, so a disconnected source cannot pass.
 */
async function witnessHiddenSelection(page, flow) {
  await page.evaluate(() => {
    let disabledWrites = 0;
    const countWrites = records => { disabledWrites += records.length; };
    const observer = new MutationObserver(countWrites);
    const watched = [];
    for (const reference of retainedPlacementNodes) {
      const button = reference.deref()?.querySelector('[aria-label^="Link selection to "]');
      if (!button) continue;
      observer.observe(button, { attributes: true, attributeFilter: ['disabled'] });
      watched.push(new WeakRef(button));
    }
    const before = { ...window.semantexQualification.placement };
    window.gateAHiddenSelection = { finish() {
      countWrites(observer.takeRecords());
      observer.disconnect();
      const after = window.semantexQualification.placement;
      return { watched: watched.length, disabledWrites,
        enabledWhileHidden: watched.filter(reference => reference.deref()?.disabled === false).length,
        placement: Object.fromEntries(Object.entries(after).map(([key, value]) => [key, value - before[key]])) };
    } };
  });
  await selectText(flow, phrases[1]);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  return page.evaluate(() => {
    const observation = window.gateAHiddenSelection.finish();
    delete window.gateAHiddenSelection;
    return observation;
  });
}

/** Observe actual Solid roots across an explicit filter and owner retirement.
 * Row witnesses are weak, so inspection cannot keep a detached row alive.
 * CDP samples the renderer as a whole after requesting garbage collection.
 * These samples describe retained resources and exclude timing claims.
 */
async function startHiddenRootWitness(page, ler, group, flow) {
  const list = ler.locator('.group-list');
  const heading = group.locator('button.group-title');
  if (await heading.getAttribute('aria-expanded') !== 'true') await heading.press('Enter');
  await group.locator('.mention').first().waitFor();
  const trace = await page.context().newCDPSession(page);
  await trace.send('Performance.enable');
  const state = await list.evaluate(element => {
    // Prior gesture oracles deliberately held actual strong DOM references.
    // They would invalidate a retirement observation in this independent phase.
    delete window.beforeMembership;
    delete window.nodesBeforeTyping;
    delete window.farPlacement;
    window.retainedPlacementNodes = [...element.children].map(node => new WeakRef(node));
    return { requests: calls.length, rows: element.childElementCount };
  });

  async function sampleRenderer() {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await trace.send('HeapProfiler.collectGarbage');
    const { documents, nodes, jsEventListeners } = await trace.send('Memory.getDOMCounters');
    const { metrics } = await trace.send('Performance.getMetrics');
    const workingHeapBytes = metrics.find(metric => metric.name === 'JSHeapUsedSize').value;
    const logical = await page.evaluate(() => {
      const { placement, membership, excerpts, knowledge } = window.semantexQualification;
      return { ...placement, membership, excerpts, knowledge, fileCalls: calls.length,
        reachableRoots: retainedPlacementNodes.filter(reference => reference.deref()).length };
    });
    return { workingHeapBytes, documents, nodes, jsEventListeners, logical };
  }

  const checkSelection = process.env.INSTRUMENT_HIDDEN_SELECTION === '1';
  const linkButton = 'button[aria-label="Link selection to Florence"]';
  const enabledLink = group.locator(linkButton + ':not([disabled])');
  if (checkSelection) {
    await selectText(flow, phrases[1]);
    await enabledLink.waitFor({ state: 'attached' });
    await page.keyboard.press('ArrowRight');
    // The editor's native selectionchange notification can arrive after keyup.
    await group.locator(linkButton + '[disabled]').waitFor({ state: 'attached' });
  }
  const visible = await sampleRenderer();
  assert.equal(visible.logical.reachableRoots, state.rows);
  assert.ok(visible.logical.excerpts > 0);
  const filter = ler.getByLabel('Filter entities');
  await filter.fill('exclude every witnessed label');
  assert.equal(await list.locator('.mention-group').count(), 0);
  const hidden = await sampleRenderer();
  assert.equal(hidden.logical.reachableRoots, state.rows);
  assert.equal(hidden.logical.excerpts, 0);
  assert.equal(hidden.logical.membership, visible.logical.membership);
  assert.equal(hidden.logical.knowledge, visible.logical.knowledge);
  assert.equal(hidden.logical.mounts, visible.logical.mounts);
  assert.equal(hidden.logical.disposals, visible.logical.disposals);
  const hiddenSelection = checkSelection ? await witnessHiddenSelection(page, flow) : undefined;
  await filter.fill('');
  await group.locator('.mention').first().waitFor();
  if (hiddenSelection) {
    await selectText(flow, phrases[1]);
    await enabledLink.waitFor({ state: 'attached' });
    hiddenSelection.revealedLinkEnabled = true;
    console.error('Gate A hidden selection ' + JSON.stringify(hiddenSelection));
    assert.ok(hiddenSelection.watched > 0);
    assert.equal(hiddenSelection.revealedLinkEnabled, true);
    assert.equal(hiddenSelection.disabledWrites, 0);
    assert.equal(hiddenSelection.enabledWhileHidden, 0);
    assert.ok(Object.values(hiddenSelection.placement).every(value => value === 0));
  }
  assert.equal(await list.evaluate(element => [...element.children].every((node, index) =>
    retainedPlacementNodes[index]?.deref() === node)), true);
  const revealed = await sampleRenderer();
  assert.equal(revealed.logical.reachableRoots, state.rows);
  assert.equal(revealed.logical.mounts, visible.logical.mounts);
  assert.equal(revealed.logical.disposals, visible.logical.disposals);
  assert.equal(revealed.logical.fileCalls, state.requests);

  return async () => {
    try {
      const retired = await sampleRenderer();
      assert.equal(retired.logical.mounts, retired.logical.disposals);
      assert.equal(retired.logical.excerpts + retired.logical.membership + retired.logical.knowledge, 0);
      return { admittedRows: state.rows, filteredFileRequests: revealed.logical.fileCalls - state.requests,
        visible, hidden, hiddenSelection, revealed, retired };
    } finally { await trace.detach(); }
  };
}

try {
  const native = await fs.readFile(new URL('../../../verification/emergence-ib/specimens/michelangelo-primary/native.ink', import.meta.url));
  const additional = Number(process.env.INSTRUMENT_UNRELATED_MENTIONS ?? 0);
  const qualifiedGroups = process.env.INSTRUMENT_QUALIFIED_GROUPS === '1';
  const fixture = JSON.parse(native);
  // The corrected projection counts pre-existing scalar Florence Properties
  // in the same row as the newly linked extents.
  const originalFlorence = fixture.standoff.filter(row => row.value === specimens.florence)
    .reduce((total,row) => total + row.segments.length,0);
  const historical = extractHistoricalKnowledge(process.argv[2], cabinet);
  if (process.env.INSTRUMENT_FAR_MOVES === '1') {
    // This fresh extracted specimen has no historic audit log. Initialise the
    // actual native audit store only for the explicit writable CARDex control.
    const fixtureWriter = openFoundation({ vault: cabinet, initialize: true });
    try { assert.equal(fixtureWriter.auditStatus().auditAvailable, true); }
    finally { fixtureWriter.close(); }
  }
  const db = new Database(path.join(cabinet, '.mutable', 'mutable.db'), { fileMustExist: true });
  const cabinetId = db.prepare("SELECT value FROM SchemaInfo WHERE key='vaultGuid'").pluck().get();
  const insert = db.prepare('INSERT INTO Entity(guid,name,nameKey) VALUES(?,?,?)');
  const unrelatedBlock = fixture.blocks.find(block => block.type === 'core/text@1').id;
  try {
    db.transaction(() => {
      for (let index = 0; index < additional; index++) {
        const ordinal = index.toString(16).padStart(12, '0');
        const id = '9d77a4b1-62f5-4d83-9262-' + ordinal;
        const name = 'Unrelated witness ' + index;
        const entityId = '9d77a4b1-62f5-4d83-9263-' + ordinal;
        const target = qualifiedGroups ? cabinetKnowledgeTarget(cabinetId, 'entities', entityId) : name;
        if (qualifiedGroups) insert.run(target.id, name, name.toLowerCase());
        fixture.standoff.push({ id, type: 'mutable/entity-reference@1', order: fixture.standoff.length,
          owner: { kind: 'block', block: unrelatedBlock }, value: target, meta: {},
          segments: [{ id: 'segment/' + id, block: unrelatedBlock, order: 0, anchor: { kind: 'range', start: 0, end: 1 } }],
        });
      }
    })();
  } finally { db.close(); }
  const original = additional ? Buffer.from(JSON.stringify(fixture)) : native;
  const peer = await fs.readFile(new URL('../../../verification/emergence-ib/specimens/landucci-primary/native.ink', import.meta.url));
  await fs.writeFile(path.join(cabinet, filename), original);
  await fs.writeFile(path.join(cabinet, 'Landucci.ink'), peer);
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1540, height: 960 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => { errors.push(error.stack); console.error(error.stack); });
  await page.addInitScript(measure => {
    if (measure) {
      const locationWithMetrics = new URL(location.href);
      locationWithMetrics.searchParams.set('measure', '1');
      history.replaceState(null, '', locationWithMetrics);
    }
    const send = window.fetch.bind(window);
    window.calls = [];
    window.referenceBatches = [];
    window.referenceIdentities = [];
    window.cleanupFailures = [];
    addEventListener('error', event => {
      if (event.error instanceof AggregateError)
        cleanupFailures.push(...event.error.errors.map(reason => reason.stack ?? String(reason)));
    });
    window.fetch = async (url, options) => {
      const body = options?.body && JSON.parse(options.body);
      if (body) calls.push(body.op);
      if (body?.op === 'knowledge-references') {
        referenceBatches.push(body.ids.length);
        referenceIdentities.push(...body.ids);
      }
      if (body?.op === 'knowledge-references' && window.holdNext) {
        window.holdNext = false;
        await new Promise(resolve => { window.resumeReference = resolve; });
      }
      return send(url, options);
    };
  }, lerTitle !== 'LER');
  await page.goto(await launchHost());
  const flint = panel(page, 'Flint'), ler = panel(page, lerTitle), scry = panel(page, 'Scry');
  const documentButton = name => flint.locator('.tree button').filter({ hasText: name });
  await documentButton(filename).click();
  const flow = flint.locator('.folio:visible .flow[contenteditable]').filter({ hasText: 'You ask me in your letter' }).first();
  const query = scry.getByLabel('Scry command');
  const group = ler.locator('.mention-group').filter({ has: page.getByRole('button', { name: /^Florence · [0-9]+$/ }) });
  const florenceButton = n => group.getByRole('button', { name: 'Florence · ' + (originalFlorence + n), exact: true });
  const count = (n, timeout = 8000) => page.waitForFunction(({ title, label }) => {
    const instrument = [...document.querySelectorAll('.pane')].find(
      pane => pane.querySelector('.titlebar strong')?.textContent === title,
    );
    return !!instrument && Array.from(instrument.querySelectorAll('button.group-title'))
      .some(heading => heading.textContent === label);
  }, { title: lerTitle, label: 'Florence · ' + (originalFlorence + n) }, { timeout });
  // The optional laboratory may overlap Flint. Use the existing
  // keyboard-activation convention for those exact named controls.
  const activateLER = button => lerTitle === 'LER' ? button.click() : button.press('Enter');
  const link = () => activateLER(group.getByRole('button', { name: 'Link selection to Florence' }));
  const brush = () => activateLER(group.getByRole('button', { name: 'Semantic Brush for Florence' }));
  const painting = ler.getByText(/Painting references to Florence/);

  // Establish the first qualified group through the existing Scry command.
  await selectText(flow, phrases[0]);
  await page.keyboard.press('Control+k');
  await query.fill('@Florence');
  await scry.getByRole('button', { name: 'Florence', exact: true }).click();
  await scry.getByRole('button', { name: 'Link passages', exact: true }).click();
  await query.waitFor({ state: 'detached' });

  await selectText(flow, phrases[1], true);
  const initialWorkBegan = performance.now();
  // Startup has its own budget. The click can include the initial layout;
  // the default eight-second budget still governs later filter gestures.
  await launcher(page, lerTitle).click({ timeout: 30000 });
  try {
    // Initial materialisation can be much costlier than a local edit. Record
    // wall time here and keep the existing eight-second interaction budget.
    await count(1, 30000);
    if (qualifiedGroups) await ler.locator('button.group-title')
      .filter({ hasText: /^Unrelated witness 0 · 1$/ }).waitFor({ state: 'attached', timeout: 30000 });
    evidence.initialMaterialisationMs = Math.round(performance.now() - initialWorkBegan);
  } catch (error) {
    console.error(JSON.stringify({ stage: 'initial qualified rows', additional, launcher: lerTitle,
      rows: await ler.locator('.mention-group').count(), expectedFlorence: originalFlorence + 1,
      matchingHeadings: await ler.locator('button.group-title').filter({ hasText: /Florence|671ee7e7/ }).allTextContents(),
      notice: await page.locator('#notice').textContent(),
      status: await ler.getByRole('status').allTextContents(),
      transport: await page.evaluate(() => ({ operations: calls.slice(-24), referenceBatches })),
      pageErrors: errors }));
    throw error;
  }
  const initialReferenceBatches = await page.evaluate(() => referenceBatches.slice());
  await page.evaluate(() => {
    const list = document.querySelector('.group-list');
    window.beforeMembership = [...list.children].filter(node => !node.textContent.includes('Florence · '));
    window.startMembership = referenceBatches.length;
    const counters = window.semantexQualification;
    window.workBeforeMembership = counters && { ...counters, placement: { ...counters.placement } };
    window.startIdentities = referenceIdentities.length;
    window.membershipMutations = [];
    window.measureMembership = new MutationObserver(records => {
      for (const record of records) {
        const group = record.target.closest?.('.mention-group');
        const addedRows = [...record.addedNodes].filter(node => node.matches?.('.mention-group'));
        const removedRows = [...record.removedNodes].filter(node => node.matches?.('.mention-group'));
        const unrelated = [...addedRows, ...removedRows].filter(node =>
          !node.querySelector('.group-title')?.textContent.includes('Florence · ')).length;
        membershipMutations.push({ title: group?.querySelector('.group-title').textContent,
          added: addedRows.length, removed: removedRows.length, unrelated });
      }
    });
    measureMembership.observe(list, { childList: true, subtree: true });
  });
  await activateLER(florenceButton(1));
  assert.equal(await page.evaluate(() => document.activeElement.closest('.pane').querySelector('.titlebar strong').textContent), lerTitle);
  await link();
  await count(2);
  assert.equal(await page.evaluate(() => getSelection().direction), 'backward');
  await activateLER(florenceButton(2));
  if (await group.locator('.mention').count() === 0 && await florenceButton(2).getAttribute('aria-expanded') === 'false')
    await activateLER(florenceButton(2));
  assert.ok((await group.locator('.mention').allTextContents()).includes(phrases[1]));
  assert.deepEqual(await fs.readFile(path.join(cabinet, filename)), original);
  await flow.focus();
  await page.keyboard.press('Control+z'); await count(1);
  await page.keyboard.press('Control+Shift+z'); await count(2);
  evidence.linkAfterFocusTransfer = true;

  await brush();
  await painting.waitFor();
  await ler.getByLabel('Filter entities').focus();
  await page.keyboard.press('Enter');
  await painting.waitFor();
  await count(2);
  await selectText(flow, phrases[2]);
  await page.keyboard.press('Shift+ArrowRight');
  const refined = await page.evaluate(() => getSelection().toString());
  assert.notEqual(refined, phrases[2]);
  await count(2);
  await page.keyboard.press('Enter');
  await count(3);
  await page.keyboard.press('ArrowRight');
  const unchanged = await flow.textContent();
  await page.keyboard.press('Enter');
  await count(3);
  assert.equal(await flow.textContent(), unchanged);

  await selectText(flow, phrases[3]);
  const composing = await flow.evaluate(element => {
    element.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    const native = element.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Enter', bubbles: true, cancelable: true, isComposing: true,
    }));
    element.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '' }));
    return native;
  });
  assert.equal(composing, true);
  await count(3);
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await count(4);
  await selectText(flow, phrases[4]);
  await page.keyboard.press('Enter');
  await count(5);
  await painting.waitFor();
  for (const n of [4, 3, 2]) { await page.keyboard.press('Control+z'); await count(n); }
  for (const n of [3, 4, 5]) { await page.keyboard.press('Control+Shift+z'); await count(n); }
  const membership = await page.evaluate(() => {
    measureMembership.disconnect();
    const work = window.semantexQualification;
    const prior = window.workBeforeMembership;
    return {
      controllerWork: work && prior ? {
        rowVisits: work.rowVisits - prior.rowVisits,
        orderComparisons: work.orderComparisons - prior.orderComparisons,
        affectedPlacements: work.affectedPlacements - prior.affectedPlacements,
        copiedRowReferences: work.copiedRowReferences - prior.copiedRowReferences,
        directed: work.placement && Object.fromEntries(Object.entries(work.placement)
          .map(([counter, value]) => [counter, value - prior.placement[counter]])),
        membershipScopeChange: work.membership - prior.membership,
        knowledgeScopeChange: work.knowledge - prior.knowledge,
      } : undefined,
      buckets: beforeMembership.length,
      recreated: beforeMembership.filter(node => !node.isConnected).length,
      batches: referenceBatches.slice(startMembership),
      identities: [...new Set(referenceIdentities.slice(startIdentities))],
      rowInsertions: membershipMutations.reduce((n, change) => n + change.added, 0),
      rowRemovals: membershipMutations.reduce((n, change) => n + change.removed, 0),
      unrelatedRowMoves: membershipMutations.reduce((n, change) => n + change.unrelated, 0),
      unrelatedContentChanges: membershipMutations.filter(change => change.title && !change.title.startsWith('Florence ·')).length,
    };
  });
  if (qualifiedGroups) {
    assert.equal(membership.recreated, 0, JSON.stringify(membership));
    assert.ok(membership.batches.every(size => size === 1), JSON.stringify(membership));
    assert.deepEqual(membership.identities, [specimens.florence]);
    assert.equal(membership.unrelatedContentChanges, 0);
  }
  if (process.env.INSTRUMENT_DIRECTED_PLACEMENT === '1') {
    assert.equal(membership.unrelatedRowMoves, 0, JSON.stringify(membership));
    assert.equal(membership.controllerWork.copiedRowReferences, 0);
    assert.equal(membership.controllerWork.directed.bulkRows, 0);
    assert.equal(membership.controllerWork.directed.mounts, 0);
    assert.equal(membership.controllerWork.directed.disposals, 0);
    assert.ok(membership.controllerWork.directed.moves > 0);
  }
  evidence.membership = { qualified: qualifiedGroups, additional, initialReferenceBatches, ...membership };
  evidence.brush = { refined, independentUndoAndRedo: 3, imeDelegated: true, repeatedKeySuppressed: true };

  // The armed brush observes no ordinary text changes. Scale unrelated groups in
  // a different Block and count file/Knowledge requests and mutations in LER.
  await selectText(flow, phrases[0]);
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => document.querySelector('[aria-label="Link selection to Florence"]')?.disabled);
  const beforeTyping = await flow.textContent();
  await page.evaluate(() => {
    const list = document.querySelector('.group-list');
    window.nodesBeforeTyping = [...list.children];
    window.startedTyping = calls.length;
    const counters = window.semantexQualification;
    window.workBeforeTyping = counters && { ...counters, placement: { ...counters.placement } };
    window.rowChanges = 0;
    window.observeTyping = new MutationObserver(changes => { window.rowChanges += changes.length; });
    observeTyping.observe(list, { childList: true, subtree: true, attributes: true, characterData: true });
  });
  for (let index = 0; index < 12; index++) await page.keyboard.insertText('x');
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const typing = await page.evaluate(() => {
    observeTyping.disconnect();
    const prior = nodesBeforeTyping;
    return {
      fileRequests: calls.length - startedTyping, rowChanges,
      controllerRowVisits: window.semantexQualification && window.semantexQualification.rowVisits - window.workBeforeTyping.rowVisits,
      controllerComparisons: window.semantexQualification && window.semantexQualification.orderComparisons - window.workBeforeTyping.orderComparisons,
      directed: window.semantexQualification?.placement && Object.fromEntries(
        Object.entries(window.semantexQualification.placement)
          .map(([counter, value]) => [counter, value - window.workBeforeTyping.placement[counter]])),
      retainedRows: prior.filter(node => node.isConnected).length, totalRows: prior.length,
    };
  });
  assert.equal(typing.fileRequests, 0);
  assert.equal(typing.rowChanges, 0);
  assert.equal(typing.controllerRowVisits ?? 0, 0);
  assert.equal(typing.controllerComparisons ?? 0, 0);
  if (typing.directed) assert.ok(Object.values(typing.directed).every(value => value === 0));
  assert.equal(typing.retainedRows, typing.totalRows);
  assert.notEqual(await flow.textContent(), beforeTyping);
  await page.keyboard.press('Control+z');
  assert.equal(await flow.textContent(), beforeTyping);
  evidence.typingWithBrush = { additional, edits: 12, ...typing };

  // Keep the frame active but replace its current selection while the request is held.
  await selectText(flow, phrases[0]);
  await page.evaluate(() => { window.holdNext = true; delete window.resumeReference; });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !!window.resumeReference);
  await page.keyboard.press('Shift+ArrowRight');
  await page.evaluate(() => window.resumeReference());
  await page.locator('#notice').getByText('The confirmed selection changed. Select text and try again.').waitFor();
  await count(5);
  evidence.changedSelectionRefused = true;

  await selectText(flow, phrases[0]);
  await page.evaluate(() => { window.holdNext = true; delete window.resumeReference; });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !!window.resumeReference);
  await page.keyboard.press('Escape');
  await painting.waitFor({ state: 'detached' });
  await page.evaluate(() => window.resumeReference());
  await count(5);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.waitForFunction(text =>
    [...document.querySelectorAll('.folio .flow')].some(node => node.textContent.includes(text) && node.textContent.includes('\n')),
  'ask me in your letter');
  await page.keyboard.press('Control+z');
  await count(5);
  evidence.cancelDuringValidationAndOrdinaryEnter = true;

  await activateLER(group.getByRole('button', { name: 'Inspect Florence in CARDex' }));
  const cardex = panel(page, 'Cardex');
  await cardex.locator('.record-form small').filter({ hasText: specimens.florence }).waitFor();
  await cardex.getByRole('button', { name: 'Document', exact: true }).click();
  // CARDex and LER can overlap. Address the same LER action by keyboard
  // while the receiving Application is already installed and visible.
  await group.getByRole('button', { name: 'Inspect Florence in CARDex' }).focus();
  await page.keyboard.press('Enter');
  await cardex.locator('.record-form small').filter({ hasText: specimens.florence }).waitFor();
  assert.equal(await cardex.count(), 1);
  await cardex.getByRole('button', { name: 'Close Cardex' }).click();
  evidence.qualifiedCardex = specimens.florence;

  await selectText(flow, phrases[1]);
  await page.keyboard.press('Control+k');
  await query.fill('*letter');
  await scry.getByRole('button', { name: /¶ .*letter/ }).first().waitFor();
  await scry.getByText('1 passage(s)', { exact: true }).waitFor();
  await query.fill('/expand');
  await scry.getByRole('button', { name: 'Expand to all matching passages' }).click();
  await query.fill('@Florence');
  await scry.getByRole('button', { name: 'Florence', exact: true }).click();
  await scry.getByRole('button', { name: 'Link passages', exact: true }).click();
  await query.waitFor({ state: 'detached' });
  const expandedCount = Number((await group.locator('.group-title').textContent()).split(' · ')[1]);
  assert.ok(expandedCount > originalFlorence + 5);
  evidence.scrySelectedCurrentTerm = true;
  // The expanded ranges are checked directly in the acknowledged native image.
  await flow.focus();
  await page.keyboard.press('Control+s');
  await page.waitForFunction(() => !document.querySelector('.tabbar .current')?.textContent.includes('•'));
  const saved = JSON.parse(await fs.readFile(path.join(cabinet, filename), 'utf8'));
  const qualified = saved.standoff.filter(row => row.value?.id === specimens.florence && row.value.cabinet === historical.cabinet);
  assert.equal(qualified.length, 6);
  for (const mark of qualified.at(-1).segments) {
    const text = saved.blocks.find(block => block.id === mark.block).data.text;
    assert.equal(Array.from(text).slice(mark.anchor.start, mark.anchor.end).join(''), 'letter');
  }
  evidence.savedQualifiedReferences = qualified.length;
  if (process.env.INSTRUMENT_FAR_MOVES === '1')
    evidence.nativeFarMoves = await qualifyNativeFarMoves({ page, ler, cardex, group, flint, additional });
  if (process.env.INSTRUMENT_FILTER_REPLAY === '1')
    evidence.filterReplay = await replayFilters(page, ler);
  if (evidence.nativeFarMoves?.filterCrossing)
    assert.equal(evidence.nativeFarMoves.filterCrossing.hidden, 0);
  const afterRootRetirement = process.env.INSTRUMENT_HIDDEN_ROOTS === '1'
    ? await startHiddenRootWitness(page, ler, group, flow) : undefined;

  await brush();
  await painting.waitFor();
  await selectText(flow, phrases[1]);
  await page.evaluate(() => { window.holdNext = true; delete window.resumeReference; });
  await link();
  await page.waitForFunction(() => !!window.resumeReference);
  await flint.getByRole('button', { name: 'Close tab', exact: true }).click();
  await ler.waitFor({ state: 'detached' });
  await documentButton('Landucci.ink').click();
  await page.evaluate(() => window.resumeReference());
  const other = flint.locator('.folio:visible .flow[contenteditable]').first();
  await other.focus();
  await page.keyboard.press('End');
  const peerText = await other.textContent();
  await page.keyboard.press('Enter');
  assert.notEqual(await other.textContent(), peerText);
  await page.keyboard.press('Control+z');
  assert.deepEqual(await fs.readFile(path.join(cabinet, 'Landucci.ink')), peer);
  assert.equal(await flint.locator('.tabbar .current').filter({ hasText: '•' }).count(), 0);
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(cabinet, filename), 'utf8')), saved);
  evidence.retiredOccurrence = true;
  if (afterRootRetirement) evidence.hiddenPresentation = await afterRootRetirement();
  assert.deepEqual(await page.evaluate(() => cleanupFailures), []);
  assert.deepEqual(errors, []);
  await page.getByRole('button', { name: 'Save Workspace', exact: true }).click();
  await page.locator('#notice').getByText('Workspace saved', { exact: true }).waitFor();
  await page.close();
  await stopHost();

  const reopened = await browser.newPage({ viewport: { width: 1540, height: 960 } });
  const reopenErrors = [];
  reopened.on('pageerror', error => reopenErrors.push(error.message));
  await reopened.goto(await launchHost());
  // The previous workspace can restore an instrument for its saved source.
  // Explicitly reopen it after selecting the Document this witness measures.
  const restoredLER = panel(reopened, lerTitle);
  if (await restoredLER.count()) {
    await restoredLER.getByRole('button', { name: 'Close ' + lerTitle }).click();
    await restoredLER.waitFor({state:'detached'});
  }
  await panel(reopened, 'Flint').locator('.tree button').filter({ hasText: filename }).click();
  await panel(reopened, 'Flint').locator('.tabbar .current').filter({ hasText: filename }).waitFor();
  await reopened.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  // Deliver one click to the current launcher node after workspace restoration.
  // The shell replaces the navigation nodes when a publication is selected.
  const coldWorkBegan = performance.now();
  if (!await restoredLER.count()) await launcher(reopened, lerTitle).evaluate(button => button.click());
  try {
    // Address the exact heading during cold reopen. The earlier workload
    // already verifies its public button role.
    await restoredLER.locator('button.group-title')
      .filter({ hasText: new RegExp('^Florence · ' + expandedCount + '$') })
      .waitFor({ state: 'attached', timeout: 30000 });
    evidence.coldMaterialisationMs = Math.round(performance.now() - coldWorkBegan);
  } catch (error) {
    const rows = await panel(reopened, lerTitle).locator('.group-title').allTextContents();
    const panes = await reopened.locator('.titlebar strong').allTextContents();
    const instrument = await restoredLER.locator('.instrument').allTextContents();
    console.error(JSON.stringify({ notice: await reopened.locator('#notice').textContent(),
      panes, instrument: instrument.map(text => text.slice(0,200)), reopenErrors,
      rows: rows.length, sample: rows.slice(0, 10), expected: expandedCount, evidence }));
    throw error;
  }
  console.log(JSON.stringify({ chrome: browser.version(), ...evidence, coldReopen: true }, null, 2));
} finally {
  await browser?.close();
  await stopHost();
  await fs.rm(directory, { recursive: true, force: true });
}
