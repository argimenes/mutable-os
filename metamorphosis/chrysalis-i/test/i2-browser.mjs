/** Drive the local application in Chrome against a real temporary workspace. A fresh server
 * and browser can reopen that same folder, making saved JSON an independent restart
 * oracle. The selected journey covers the base desktop, topology or interactions; final
 * cleanup owns all processes and the folder. */

/**
 * Glossary
 * [Writer](../../ontology/glossary.md#term-writer) — The folder-backed process serving the local desktop.
 * [Peer](../../ontology/glossary.md#term-peer) — Another mounted occurrence of a shared document.
 * [Durable bytes](../../ontology/glossary.md#term-durable-bytes) — File contents read independently from disk after an explicit Save.
 * [Native selection](../../ontology/glossary.md#term-native-selection) — Browser anchor and focus positions measured in UTF-16 units.
 * [Cold restart](../../ontology/glossary.md#term-cold-restart) — A new server process and browser session reading the same temporary folder.
 */

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, rename, readdir, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const packageRoot = fileURLToPath(new URL('../', import.meta.url));
const { chromium } = createRequire(new URL('../../../atlas-viewer/package.json', import.meta.url))(
  'playwright-core',
);
const workspaceFolder = await mkdtemp(path.join(tmpdir(), 'chrysalis-restart-'));
let server;
let browser;
let page;
let serverUrl;
const errors = [];
/** Start a writer on an ephemeral port, connect a clean Chromium page and wait until the
 * desktop is ready. The fixture’s delayed Save creates an observable in-flight window. */
async function launchDesktopSession() {
  server = spawn(process.execPath, ['host/server.mjs', workspaceFolder], {
    cwd: packageRoot,
    env: { ...process.env, CHRYSALIS_PORT: '0', CHRYSALIS_SAVE_DELAY_MS: '200' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const [line] = await once(server.stdout, 'data');
  serverUrl = String(line).match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1480, height: 920 } });
  page.setDefaultTimeout(6000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(serverUrl);
  await page.getByRole('button', { name: 'New Document', exact: true }).waitFor();
}
/** Close this browser and stop the writer, awaiting process exit before another launch may
 * reuse the folder. Durable files survive between launches. */
async function closeDesktopSession() {
  if (browser) {
    await browser.close();
    browser = undefined;
  }
  if (server) {
    const exit = once(server, 'exit');
    server.kill();
    await exit;
    server = undefined;
  }
}
/** Invoke the named desktop action and complete its filename dialog, so creation and
 * opening pass through normal UI admission. */
async function submitFilenameDialog(action, name) {
  await page.getByRole('button', { name: action, exact: true }).click();
  await page.locator('dialog input').fill(name);
  await page.getByRole('button', { name: 'Continue' }).click();
}
/** Focus the supplied occurrence and set a directed DOM selection using UTF-16 anchor and
 * focus gaps. */
async function setDirectedUtf16Selection(field, anchorUnit, focusUnit) {
  await field.evaluate(
    (el, [anchorUnit, focusUnit]) => {
      el.focus();
      getSelection().setBaseAndExtent(el.firstChild, anchorUnit, el.firstChild, focusUnit);
    },
    [anchorUnit, focusUnit],
  );
}
/** Drag a handle from its center by CSS pixel deltas. Escape before mouseup simulates
 * cancellation during a captured drag. */
async function dragHandleByCssPixels(handle, deltaX, deltaY, cancel = false) {
  const handleBounds = await handle.boundingBox();
  const centerX = handleBounds.x + handleBounds.width / 2;
  const centerY = handleBounds.y + handleBounds.height / 2;
  await page.mouse.move(centerX, centerY);
  await page.mouse.down();
  await page.mouse.move(centerX + deltaX, centerY + deltaY, { steps: 3 });
  if (cancel) await page.keyboard.press('Escape');
  await page.mouse.up();
}
const readSavedJson = async (key) =>
  JSON.parse(await readFile(path.join(workspaceFolder, key), 'utf8'));
/** Verify single-writer exclusion, then exercise native multiline, selection, clipboard
 * and IME paths in a disposable scratch document. Closing with Discard must leave the
 * workspace folder empty. */
async function qualifyNativeTextInput() {
  const secondContext = await browser.newContext();
  const secondPage = await secondContext.newPage();
  await secondPage.goto(serverUrl);
  await secondPage.getByText(/already has an active application/).waitFor();
  await secondContext.close();
  await submitFilenameDialog('New Document', 'scratch.ink');
  const scratch = page.getByRole('textbox');
  const passage = 'A first line\n' + 'wrapped words '.repeat(12) + 'end';
  await scratch.fill(passage);
  await setDirectedUtf16Selection(scratch, 10, 2);
  const selection = () =>
    scratch.evaluate((el) => {
      const s = getSelection();
      return [s.anchorOffset, s.focusOffset, el.contains(s.focusNode)];
    });
  assert.deepEqual(await selection(), [10, 2, true]);
  await page.keyboard.press('Shift+ArrowLeft');
  assert.deepEqual(await selection(), [10, 1, true]);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Home');
  await page.keyboard.press('Shift+End');
  assert((await selection())[1] > (await selection())[0]);
  await setDirectedUtf16Selection(scratch, 20, 20);
  await page.keyboard.press('ArrowDown');
  const down = await selection();
  assert(down[1] > 20 && down[2]);
  await page.keyboard.press('ArrowUp');
  assert((await selection())[1] < down[1]);
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+a' : 'Control+a');
  assert.equal(await scratch.evaluate(() => getSelection().toString()), passage);
  const clipboard = (kind, options = {}) =>
    scratch.evaluate(
      (el, { kind, options }) => {
        const data = new DataTransfer();
        if (options.text !== undefined) data.setData('text/plain', options.text);
        if (options.refuse)
          Object.defineProperty(data, 'setData', {
            value: () => {
              throw Error('clipboard refused');
            },
          });
        const ev = new ClipboardEvent(kind, {
          bubbles: true,
          cancelable: true,
          clipboardData: data,
        });
        if (options.cancel) ev.preventDefault();
        el.dispatchEvent(ev);
        return data.getData('text/plain');
      },
      { kind, options },
    );
  assert.equal(await clipboard('copy'), passage);
  await clipboard('cut', { refuse: true });
  assert.equal(await scratch.textContent(), passage);
  await clipboard('paste', { text: 'denied', cancel: true });
  assert.equal(await scratch.textContent(), passage);
  assert.equal(await clipboard('cut'), passage);
  assert.equal(await scratch.textContent(), '');
  await clipboard('paste', { text: 'One\r\nTwo\rThree' });
  assert.equal(await scratch.textContent(), 'One\nTwo\nThree');
  await page.keyboard.press('Meta+z');
  assert.equal(await scratch.textContent(), '');
  await page.keyboard.press('Meta+Shift+z');
  assert.equal(await scratch.textContent(), 'One\nTwo\nThree');
  await setDirectedUtf16Selection(scratch, 3, 0);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.imeSetComposition', { text: 'に', selectionStart: 1, selectionEnd: 1 });
  await cdp.send('Input.imeSetComposition', { text: '', selectionStart: 0, selectionEnd: 0 });
  assert.equal(await scratch.textContent(), 'One\nTwo\nThree');
  await setDirectedUtf16Selection(scratch, 3, 0);
  await cdp.send('Input.imeSetComposition', { text: '日本', selectionStart: 2, selectionEnd: 2 });
  await cdp.send('Input.insertText', { text: '日本' });
  assert.equal(await scratch.textContent(), '日本\nTwo\nThree');
  await page.keyboard.press('Meta+z');
  assert.deepEqual(await selection(), [3, 0, true]);
  await scratch.evaluate((el) => {
    navigator.clipboard.readText = () =>
      new Promise((resolve) => (window.finishClipboard = resolve));
    el.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true }));
  });
  assert(await page.evaluate(() => typeof window.finishClipboard === 'function'));
  const oldField = await scratch.elementHandle();
  await page.locator('.pane').getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  assert.equal(await scratch.count(), 1);
  await page.locator('.pane').getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Discard', exact: true }).click();
  await scratch.waitFor({ state: 'detached' });
  await page.evaluate(() => window.finishClipboard('stale paste'));
  assert.equal(
    await oldField.evaluate((el) =>
      el.dispatchEvent(new ClipboardEvent('paste', { cancelable: true })),
    ),
    true,
  );
  assert.deepEqual(await readdir(workspaceFolder), []);
}

/** Exercise a second browser context against the live writer, then drive native edits,
 * explicit saves, independent placements and reopen against the same real folder. */
async function qualifyI2() {
  await qualifyNativeTextInput();
  await submitFilenameDialog('New Document', 'folio.ink');
  const pane = page.locator('.pane');
  const field = pane.first().getByRole('textbox');
  await submitFilenameDialog('New Document', 'unrelated.ink');
  const other = pane.nth(1);
  await other.getByRole('textbox').waitFor();
  await setDirectedUtf16Selection(field, 0, 0);
  await other.evaluate((el) => {
    window.unrelatedMutations = 0;
    const observer = new MutationObserver(
      (records) => (window.unrelatedMutations += records.length),
    );
    observer.observe(el, { subtree: true, attributes: true, characterData: true, childList: true });
  });
  // Count only requests whose path ends in /read or /replace during ordinary typing and two
  // subsequent frames. The separate MutationObserver counts records from the unrelated pane
  // subtree over the same observation window.
  let fileRequests = 0;
  const observe = (req) => {
    if (/\/(read|replace)$/.test(new URL(req.url()).pathname)) fileRequests++;
  };
  page.on('request', observe);
  await page.keyboard.type('ordinary input');
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  assert.equal(await page.evaluate(() => window.unrelatedMutations), 0);
  assert.equal(fileRequests, 0);
  page.off('request', observe);
  // The inactive view is behind the focused editor. Keyboard activation also raises it.
  await other.getByRole('button', { name: 'Close', exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Discard', exact: true }).click();
  await other.waitFor({ state: 'detached' });
  await field.fill('Field notes');
  // fill() can use a browser replacement; all subsequent edits use native keys.
  for (const [name, start, end, word, colour] of [
    ['Red', 0, 5, 'Field', 'rgb(156, 41, 42)'],
    ['Blue', 6, 11, 'notes', 'rgb(36, 86, 149)'],
  ]) {
    await setDirectedUtf16Selection(field, start, end);
    await pane
      .first()
      .getByRole('button', { name: 'Mark ' + name })
      .click();
    const key = 'trial-' + name.toLowerCase();
    await pane
      .first()
      .locator('li.' + key)
      .waitFor();
    const paint = await field.evaluate((el, key) => {
      const style = getComputedStyle(el, '::highlight(' + key + ')');
      return [
        [...CSS.highlights.get(key)][0].toString(),
        style.textDecorationLine,
        style.textDecorationColor,
        style.backgroundColor,
      ];
    }, key);
    assert.deepEqual(paint, [word, 'underline', colour, 'rgba(0, 0, 0, 0)']);
  }
  await setDirectedUtf16Selection(field, 11, 11);
  await field.focus();
  await page.keyboard.press('Control+s');
  await page.getByText(/Saved folio.ink at revision/).waitFor();
  await pane.first().getByRole('button', { name: 'New view' }).click();
  await pane.nth(1).getByRole('textbox').waitFor();
  const peer = pane.nth(1);
  await dragHandleByCssPixels(peer.locator('.bar b'), 550, 45);
  const unchanged = await pane.first().boundingBox();
  await setDirectedUtf16Selection(peer.getByRole('textbox'), 8, 2);
  await dragHandleByCssPixels(peer.getByRole('button', { name: 'Resize Window' }), -155, 40);
  assert.deepEqual(
    await peer
      .getByRole('textbox')
      .evaluate((el) => [
        el.contains(getSelection().anchorNode),
        getSelection().anchorOffset,
        getSelection().focusOffset,
      ]),
    [true, 8, 2],
  );
  assert.deepEqual(await pane.first().boundingBox(), unchanged);
  const arranged = await peer.boundingBox();
  await dragHandleByCssPixels(peer.locator('.bar b'), 50, 22, true);
  assert.deepEqual(await peer.boundingBox(), arranged);
  await setDirectedUtf16Selection(field, 11, 11);
  await page.keyboard.type('abc');
  assert.equal(await peer.getByRole('textbox').textContent(), 'Field notesabc');
  await pane.first().getByRole('button', { name: 'Close', exact: true }).click();
  await pane.first().getByRole('button', { name: 'Undo', exact: true }).click();
  assert.equal(await field.textContent(), 'Field notes');
  await setDirectedUtf16Selection(field, 11, 11);
  await page.keyboard.press('Enter');
  await page.keyboard.insertText('Second line');
  const captured = await field.textContent();
  await page.keyboard.press('Control+s');
  await page.getByText('Saving folio.ink…', { exact: true }).waitFor();
  await page.keyboard.insertText('!');
  await page.getByText(/Saved folio.ink at revision/).waitFor();
  assert.match(await pane.locator('.bar b').textContent(), /Modified/);
  assert.equal((await readSavedJson('folio.ink')).blocks[1].data.text, captured);
  await page.keyboard.press('Control+s');
  await page.waitForFunction(
    () => !document.querySelector('.bar b').textContent.includes('Modified'),
  );
  await pane.first().getByRole('button', { name: 'New view' }).click();
  await pane.nth(1).getByRole('textbox').waitFor();
  await page.getByRole('button', { name: 'Save Workspace', exact: true }).click();
  await page.getByText('Workspace saved.', { exact: true }).waitFor();
  const saved = await readSavedJson('workspace.ink');
  const doc = await readSavedJson('folio.ink');
  const bounds = saved.placements.filter((p) => p.bounds).map((p) => p.bounds);
  const applications = saved.relations.filter(
    (e) => e.role === 'core/opens@1' && e.object.owner === doc.owner,
  );
  assert.equal(applications.length, 1, 'New view retains the originating Application');
  assert.equal(
    saved.relations.filter(
      (e) => e.role === 'core/presents@1' && e.object.id === applications[0].subject,
    ).length,
    2,
  );
  assert.equal(bounds.length, 2);
  assert.notEqual(bounds[0].width, bounds[1].width);
  assert.equal(doc.standoff.length, 2);
  assert.equal(doc.blocks[1].data.text, captured + '!');
  await closeDesktopSession();
  await launchDesktopSession();
  const fields = page.getByRole('textbox');
  await fields.nth(1).waitFor();
  for (const f of await fields.all()) assert.equal(await f.textContent(), captured + '!');
  assert.deepEqual(
    await page.locator('.pane').evaluateAll((es) =>
      es.map((e) => ({
        x: e.offsetLeft,
        y: e.offsetTop,
        width: e.offsetWidth,
        height: e.offsetHeight,
        z: Number(e.style.zIndex),
      })),
    ),
    bounds,
  );
  assert.equal(await page.locator('li.trial-red').count(), 2);
  assert.equal(await page.locator('li.trial-blue').count(), 2);
  await closeDesktopSession();
  // An external saved edition gives the source a foreground and just one
  // Document placement a different foreground. Cold route repair below must
  // mount each colour through the ordinary desktop Application presenter.
  const presentedEdition = structuredClone(doc);
  const sourceRoot = presentedEdition.blocks.find((block) => block.id === doc.root);
  sourceRoot.properties.push({id: 'source-ink', type: 'core/text-colour@1', value: '#224466', meta: {}});
  const presentedWorkspace = structuredClone(saved);
  const documentPlacement = presentedWorkspace.placements.find(
    (placement) => placement.target.owner === doc.owner && placement.target.id === doc.root,
  );
  documentPlacement.overrides.push({id: 'reader-ink', type: 'core/text-colour@1', value: '#664422', meta: {}});
  await writeFile(path.join(workspaceFolder, 'folio.ink'), JSON.stringify(presentedEdition));
  await writeFile(path.join(workspaceFolder, 'workspace.ink'), JSON.stringify(presentedWorkspace));
  await rename(path.join(workspaceFolder, 'folio.ink'), path.join(workspaceFolder, 'moved.ink'));
  await launchDesktopSession();
  await page.getByText('Document file is missing', { exact: false }).first().waitFor();
  assert.equal(await page.getByRole('textbox').count(), 0);
  await page.locator('.pane').last().getByRole('button', { name: 'Locate / retry' }).click();
  await page.locator('dialog input').fill('moved.ink');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('textbox').nth(1).waitFor();
  assert.equal(await page.getByRole('textbox').first().textContent(), captured + '!');
  const occurrenceColours = await page.getByRole('textbox').evaluateAll(
    fields => fields.map(field => getComputedStyle(field).color).sort(),
  );
  assert.deepEqual(occurrenceColours, ['rgb(102, 68, 34)', 'rgb(34, 68, 102)']);
  assert.deepEqual((await readdir(workspaceFolder)).sort(), ['moved.ink', 'workspace.ink']);
  assert.deepEqual(errors, []);
  const evidence = {
    /** Chrome version used for the restarted desktop session. */
    chrome: browser.version(),
    /** Node.js platform name for the local-folder host. */
    platform: process.platform,
    /** Parsed saved folio.ink Document envelope used in the restart check. */
    document: doc,
    /** Parsed saved workspace.ink envelope used in the restart check. */
    workspace: saved,
    /** True after the browser and local-folder server have restarted and persisted state has been checked. */
    restartedBothProcesses: true,
    /** MutationObserver records observed in the unrelated pane during the typing check. The harness asserts zero before reporting. */
    unrelatedWindowMutations: 0,
    /** Read or replace HTTP requests observed during the typing check and subsequent frames. */
    typingFileRequests: fileRequests,
    /** True after reopening the moved Document and checking the recovered text and workspace files. */
    recoveredMovedDocument: true,
    /** Computed source and Workspace override colours in two reopened desktop Windows. */
    occurrenceColours,
    /** Captured browser errors for the session. Emission follows an assertion that this array is empty. */
    browserErrors: errors,
  };
  if (process.env.CHRYSALIS_EVIDENCE) {
    await mkdir(process.env.CHRYSALIS_EVIDENCE, { recursive: true });
    await writeFile(
      path.join(process.env.CHRYSALIS_EVIDENCE, 'restart.json'),
      JSON.stringify(evidence, null, 2) + '\n',
    );
  }
  console.log(
    'Real browser and local-folder cold restart passed, including peer Undo, Save race and moved-file repair.',
  );
}
try {
  await launchDesktopSession();
  if (process.argv.includes('--interactions')) {
    const { qualifyInteractions } = await import('./interaction-browser.mjs');
    await qualifyInteractions({
      page,
      submitFilenameDialog,
      setDirectedUtf16Selection,
      readSavedJson,
    });
    assert.deepEqual(errors, []);
  } else if (process.argv.includes('--topology')) {
    const { qualifyTopology } = await import('./topology-browser.mjs');
    await qualifyTopology({
      getPage: () => page,
      submitFilenameDialog,
      setDirectedUtf16Selection,
      readSavedJson,
      restart: async () => {
        await closeDesktopSession();
        await launchDesktopSession();
      },
    });
    assert.deepEqual(errors, []);
  } else await qualifyI2();
} catch (e) {
  console.error(
    'Browser state:',
    await page
      ?.locator('body')
      .innerText()
      .catch(() => ''),
    errors,
  );
  throw e;
} finally {
  await closeDesktopSession();
  await rm(workspaceFolder, { recursive: true, force: true });
}
