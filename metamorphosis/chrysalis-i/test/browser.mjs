/** Qualify the bundled Atlas textbox using real Chromium keyboard, clipboard, selection and
 * IME paths. A second occurrence and the public headless editor exercise projection and
 * lifetime independently. The runner owns a private server and browser, both released on
 * exit. */

/**
 * Glossary
 * [IME](../../ontology/glossary.md#term-ime) — Input method editor; composition updates precede the final committed text.
 * [Peer](../../ontology/glossary.md#term-peer) — A second occurrence bound to the same editor.
 * [Directed selection](../../ontology/glossary.md#concept-selection) — DOM anchor and focus offsets measured in UTF-16 units, with order
 * preserved.
 * [Highlight](../../ontology/glossary.md#term-highlight) — A named CSS Highlight group containing native Ranges.
 */

import assert from 'node:assert/strict';
import { qualifyStyledNativeEditing } from './styled-native-browser.mjs';
import { browserWorkload } from './browser-workload.mjs';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const atlas = new URL('../../../atlas-viewer/', import.meta.url);
const { chromium } = createRequire(new URL('package.json', atlas))('playwright-core');
const server = spawn(process.execPath, ['server.mjs'], {
  cwd: fileURLToPath(atlas),
  env: { ...process.env, PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
let browser;
try {
  const [line] = await once(server.stdout, 'data');
  const serverUrl = line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(serverUrl + '/prototypes/i1.html');
  const field = page.getByRole('textbox');
  const original = await field.textContent();
  await field.focus();
  /** Set a directed selection in the field’s text node. Both offsets are UTF-16 units, and
   * swapping their order exercises backward selections. */
  async function setDirectedUtf16Selection(anchorUnit, focusUnit) {
    await field.evaluate(
      (el, [anchorUnit, focusUnit]) => {
        const textNode = el.firstChild;
        getSelection().setBaseAndExtent(textNode, anchorUnit, textNode, focusUnit);
      },
      [anchorUnit, focusUnit],
    );
  }
  await setDirectedUtf16Selection(4, 17);
  await page.keyboard.insertText('Z');
  assert.equal(await field.textContent(), 'The Z crosses the fold.');
  await page.getByText('Red · [4, 5)', { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => [...CSS.highlights.get('trial-red')][0].toString()), 'Z');
  await page.keyboard.press('Meta+z');
  assert.equal(await field.textContent(), original);
  await setDirectedUtf16Selection(4, 17);
  await page.keyboard.press('Backspace');
  await page.locator('.trial-red').waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  assert.equal(await field.textContent(), original);
  await setDirectedUtf16Selection(0, 3);
  await page.getByRole('button', { name: 'Mark Blue' }).click();
  await page.locator('.trial-blue').nth(1).waitFor();
  await setDirectedUtf16Selection(0, 0);
  await page.keyboard.insertText('👩‍🔬');
  await page.keyboard.press('Backspace');
  assert.equal(await field.textContent(), original);
  await page.getByRole('button', { name: 'Remove Blue range 3' }).click();
  await page.locator('.trial-blue').nth(1).waitFor({ state: 'detached' });
  // A native selection can express a UTF-16 gap inside a displayed character.
  // Ordinary annotation must refuse that partial selection without moving it.
  await field.focus();
  await setDirectedUtf16Selection(0, 0);
  await page.keyboard.insertText('e\u0301');
  const blueBefore = await page.getByRole('button', { name: /Remove Blue range/ }).count();
  await setDirectedUtf16Selection(1, 0);
  await page.getByRole('button', { name: 'Mark Blue' }).click();
  assert.match(await page.locator('output').textContent(), /inside a character/);
  assert.equal(await page.getByRole('button', { name: /Remove Blue range/ }).count(),
    blueBefore, 'ordinary annotation must refuse a partial grapheme');
  assert.deepEqual(await field.evaluate(() => [getSelection().anchorOffset, getSelection().focusOffset]), [1, 0]);
  await setDirectedUtf16Selection(2, 0);
  await page.getByRole('button', { name: 'Mark Blue' }).click();
  await page.getByRole('button', { name: /Remove Blue range/ }).nth(blueBefore).waitFor();
  assert.equal(await page.getByRole('button', { name: /Remove Blue range/ }).count(), blueBefore + 1);
  await page.keyboard.press('Meta+z');
  await page.keyboard.press('Meta+z');
  assert.equal(await field.textContent(), original);
  await field.focus();
  await setDirectedUtf16Selection(0, 0);
  const debugSession = await page.context().newCDPSession(page);
  /** Capture revision before composition. Both provisional updates must leave the writer at
   * this revision until the native commit. */
  const revision = await page.locator('output').textContent();
  await debugSession.send('Input.imeSetComposition', {
    text: 'に',
    selectionStart: 1,
    selectionEnd: 1,
  });
  await debugSession.send('Input.imeSetComposition', {
    text: '日本',
    selectionStart: 2,
    selectionEnd: 2,
  });
  assert.equal(await page.locator('output').textContent(), revision);
  await debugSession.send('Input.insertText', { text: '日本' });
  assert.equal(await field.textContent(), '日本' + original);
  await page.keyboard.press('Meta+z');
  assert.equal(await field.textContent(), original);
  await setDirectedUtf16Selection(0, 0);
  await page.keyboard.press('Enter');
  assert.equal(await field.textContent(), '\n' + original);
  await page.goto(serverUrl + '/prototypes/i1.html?i1=0');
  assert.equal(await page.getByRole('textbox').count(), 0);
  const evidence = await page.evaluate(async () => {
    const { start } = await import('/prototypes/i1.js');
    const host = document.querySelector('#workspace');
    host.replaceChildren();
    const mountStartedAt = performance.now();
    const trial = start(host);
    const firstMountMs = performance.now() - mountStartedAt;
    const peerHost = document.createElement('div');
    document.body.append(peerHost);
    const unmountPeerOccurrence = trial.mount(peerHost);
    const firstTextbox = host.querySelector('.flow');
    const peerTextbox = peerHost.querySelector('.flow');
    const originalNode = firstTextbox.firstChild;
    const editor = trial.editor;
    const replaceEditorText = (startGap, endGap, text) =>
      editor.dispatch({ kind: 'replace', start: startGap, end: endGap, text }, editor.revision);
    function captureOccurrenceState() {
      return {
        /** Visible text in the first native occurrence after the replacement. */
        value: firstTextbox.textContent,
        /** Visible text in the peer occurrence after the same replacement. */
        other: peerTextbox.textContent,
        /** True if the first occurrence still holds its original Text node. */
        node: firstTextbox.firstChild === originalNode,
      };
    }
    const oracle = editor.read();
    replaceEditorText(4, 17, '1234567890123'); // same gaps, native Range endpoints need repairing
    await new Promise(requestAnimationFrame);
    const highlighted = [...CSS.highlights.get('trial-red')].map((r) => r.toString());
    const after = captureOccurrenceState();
    editor.dispatch({ kind: 'undo' }, editor.revision);
    unmountPeerOccurrence();
    const beforeTiming = trial.runtime.work();
    const samples = [];
    // Count semantic+sync DOM delivery, including two registered CSS highlights.
    for (let i = 0; i < 120; i++) {
      const t = performance.now();
      replaceEditorText(5, 5, 'x');
      const sync = performance.now() - t;
      replaceEditorText(5, 6, '');
      if (i >= 20) samples.push(sync);
    }
    const workAfterBurst = trial.runtime.work();
    const frameStart = performance.now();
    await new Promise(requestAnimationFrame);
    const frameWait = performance.now() - frameStart;
    const workAfterFrame = trial.runtime.work();
    const result = {
      /** Canonical Block text captured before replacing the tested range. */
      oracle,
      /** Text of both mounted occurrences and first-node identity after the replacement frame. */
      after,
      /** Strings covered by the registered trial-red CSS ranges after the replacement frame. */
      highlighted,
      /** True if disposing the peer occurrence removed all its host’s child nodes. */
      detached: peerHost.childNodes.length === 0,
      /** True if the first occurrence matches the canonical pre-replacement text after undo and burst edits. */
      restored: firstTextbox.textContent === oracle,
      /** True if the first occurrence retains the original Text object after every burst edit and the drained frame. */
      sameNode: firstTextbox.firstChild === originalNode,
      /** Block subscriber callbacks attempted during 120 insertion/deletion pairs, including warmup, before draining the frame. */
      deliveries: workAfterBurst.deliveries - beforeTiming.deliveries,
      /** Additional full-Block text reads across the burst and one drained frame. */
      textReads: workAfterFrame.textReads - beforeTiming.textReads,
      /** Additional full-Block mark inventory reads across the burst and one drained frame. */
      markReads: workAfterFrame.markReads - beforeTiming.markReads,
      /** Milliseconds for the first trial startup and mount before the peer host is created. */
      firstMountMs,
      /** Elapsed milliseconds from the end of the burst until the requested animation frame callback. */
      frameWait,
      /** 51st sorted synchronous insertion duration in milliseconds among the 100 samples retained after 20 warmup pairs. */
      medianMs: samples.sort((a, b) => a - b)[50],
      /** 95th sorted synchronous insertion duration in milliseconds among the 100 retained samples. */
      p95Ms: samples[94],
      /** Longest synchronous insertion duration in milliseconds among the 100 retained samples. */
      maxMs: samples.at(-1),
    };
    trial.dispose();
    Object.assign(result, {
      /** CSS highlight registry groups left after disposing the last occurrence and runtime. */
      highlightGroups: CSS.highlights.size,
    });
    let disposedWriterRejectedEdit = false;
    try {
      replaceEditorText(0, 0, 'x');
    } catch {
      disposedWriterRejectedEdit = true;
    }
    Object.assign(result, {
      /** True when the disposed writer throws on a fresh edit attempt. */
      stale: disposedWriterRejectedEdit,
    });
    return result;
  });
  assert.equal(evidence.after.value, evidence.after.other);
  assert.deepEqual(evidence.highlighted, ['1234567890123', '1234567890123']);
  for (const k of ['sameNode', 'detached', 'restored', 'stale']) assert(evidence[k], k);
  assert.equal(evidence.deliveries, 240);
  assert.equal(evidence.textReads, 0);
  assert.equal(evidence.markReads, 0);
  assert.equal(evidence.highlightGroups, 0);
  assert.deepEqual(errors, []);
  const workload = await page.evaluate(browserWorkload);
  for (const row of workload) {
    assert.equal(row.fullTextReads + row.fullMarkReads, 0);
    assert(row.segmentVisits <= 100, 'only local deletion endpoints are candidates');
    assert.equal(row.deliveries, 100 * row.clients);
  }
  const styledNative = await qualifyStyledNativeEditing(page, serverUrl);
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify(
      {
        /** Chrome version that drove the native editor and workload. */
        chrome: browser.version(),
        ...evidence,
        styledNative,
        /** Per-fixture measurements of synchronous edits, drained frames and bounded runtime work. */
        workload,
      },
      null,
      2,
    ),
  );
} finally {
  await browser?.close();
  server.kill();
}
