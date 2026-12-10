/** Compare canonical input ownership with Chromium's native focus, observed separately
 * in the production browser shell. Set MUTABLE_AUTHORITY_PACKAGE to run the same
 * participant source and oracle against a frozen package. All stages are reported even
 * when a control fails an assertion. A failing run exits nonzero.
 *
 * Glossary
 * [Window](../../../ontology/glossary.md#term-window-pane) — optional mounted Application presentation.
 * [Lease](../../../ontology/glossary.md#term-lease) — revocable access surviving presentation retirement.
 * [Scope](../../../ontology/glossary.md#term-input-scope) — owner of one translated keyboard action.
 */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { build } from 'esbuild';

const packageRoot = resolve(
  process.env.MUTABLE_AUTHORITY_PACKAGE || fileURLToPath(new URL('../../', import.meta.url)),
);
const { chromium } = createRequire(
  new URL('../../../../atlas-viewer/package.json', import.meta.url),
)('playwright-core');
const [html, css, participants] = await Promise.all([
  readFile(join(packageRoot, 'mutable/index.html'), 'utf8'),
  readFile(join(packageRoot, 'mutable/style.css'), 'utf8'),
  readFile(new URL('focus-participants.mjs', import.meta.url), 'utf8'),
]);
const { outputFiles } = await build({
  absWorkingDir: packageRoot,
  format: 'esm',
  bundle: true,
  write: false,
  stdin: { contents: participants, sourcefile: 'focus-participants.mjs', resolveDir: packageRoot },
});
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
const page = await context.newPage();
const checks = [],
  errors = [];
page.on('pageerror', (error) => errors.push(error.message));
await page.route('http://localhost:32451/**', (route) => {
  const assets = {
    '/': ['text/html', html],
    '/style.css': ['text/css', css],
    '/app.js': ['text/javascript', outputFiles[0].text],
  };
  const asset = assets[new URL(route.request().url()).pathname];
  return route.fulfill(
    asset ? { contentType: asset[0], body: asset[1] } : { status: 404, body: '' },
  );
});

/** Start fresh generations for each independent failure scenario. */
async function startDesktopCase() {
  await page.goto('http://localhost:32451/');
  await page.waitForFunction(() => !!window.focusWitness);
}

/** Sample actual native focus before asking the host for its independent account.
 * A null owner denotes focus outside all mounted Application Windows. */
async function observeOwnership() {
  return page.evaluate(() => {
    const target = document.activeElement;
    const { focused, active, sourceId } = window.focusWitness.host.snapshot();
    return {
      physical: (document.hasFocus() && target?.closest('.pane')?.dataset.owner) || null,
      component: target?.getAttribute('aria-label') || null,
      focused: focused || null,
      active: active || null,
      source: sourceId || null,
    };
  });
}

/** Record the expected portion of each observation. This keeps independent
 * failures visible without prescribing unrelated activation and context policies. */
function check(name, observed, expected) {
  const passed = Object.keys(expected).every((key) =>
    isDeepStrictEqual(observed[key], expected[key]),
  );
  checks.push({ name, observed, expected, passed });
}

/** Inspect the public resource and use the target captured before the writer's first
 * Window existed. Equality is by reference to the original generation, not its reusable ID. */
async function inspectWriterGeneration(label) {
  const observed = await page.evaluate(async () => {
    const { host, firstWriter, writerTarget, generations } = window.focusWitness;
    await host.execute('review/mark', writerTarget);
    const { ctx, client } = firstWriter;
    return {
      sameGeneration:
        generations.get('writer') === firstWriter && host.captureTarget('writer') === writerTarget,
      applicationLive: !ctx.signal.aborted && firstWriter.disposals === 0,
      resourceLive: !client.lease.closed && !!client.lease.type(client.lease.root),
      receivedAddressedCommand: window.focusWitness.receivers.at(-1) === 'writer',
    };
  });
  check(label, observed, {
    sameGeneration: true,
    applicationLive: true,
    resourceLive: true,
    receivedAddressedCommand: true,
  });
}

/** Request a new Window for the existing headless writer and ask the real adapter
 * to place native input in its preferred component. No test code changes inertness. */
async function mountWriterPresentation(label) {
  await page.evaluate(() => {
    const { host, mountInputs, firstWriter } = window.focusWitness;
    mountInputs(firstWriter);
    host.focus('writer');
  });
  const observed = await observeOwnership();
  observed.inert = await page.locator('.pane[data-owner="writer"]').evaluate((pane) => pane.inert);
  check(label, observed, {
    inert: false,
    physical: 'writer',
    component: 'writer title',
    focused: 'writer',
  });
}

/** Deliver late DOM notifications and both public close paths from an obsolete
 * presentation, then observe whether an unrelated current surface or generation moved. */
async function emitObsoleteNotifications() {
  await page.evaluate(() => {
    const stale = window.focusWitness.firstWriter.views[0];
    stale.pane.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    stale.pane.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    stale.pane.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    stale.win.activate();
    stale.win.close();
    stale.pane.querySelector('button.close').click();
  });
}

/** Send an actual keyboard gesture through the page's existing document-level
 * router. Record only entries caused by this packet, including unexpected extras. */
async function pressScopedGesture(label, expectedRecipients) {
  const before = await page.evaluate(() => window.focusWitness.receivers.length);
  await page.keyboard.press('Control+j');
  const recipients = await page.evaluate(
    (start) => window.focusWitness.receivers.slice(start),
    before,
  );
  check(label, { recipients }, { recipients: expectedRecipients });
}

try {
  await startDesktopCase();
  await inspectWriterGeneration(
    'headless writer acquired a lease and handles its addressed command',
  );
  await page.evaluate(() => window.focusWitness.host.focus('writer'));
  check('headless focus request retains actual peer keyboard ownership', await observeOwnership(), {
    physical: 'peer',
    focused: 'peer',
  });
  await mountWriterPresentation('first late presentation is ready and confirms native input');
  await pressScopedGesture('newly mounted writer receives the physical shortcut', ['writer']);
  await page.keyboard.type('one');
  check(
    'native characters enter the mounted writer',
    { value: await page.getByLabel('writer title').inputValue() },
    { value: 'one' },
  );
  await page.evaluate(() => {
    const { host, firstWriter } = window.focusWitness;
    host.selectContext('peer');
    firstWriter.views[0].fields[1].focus();
  });
  check('native component transfer preserves the independent source', await observeOwnership(), {
    physical: 'writer',
    focused: 'writer',
    component: 'writer body',
    source: 'peer',
  });
  await page.evaluate(() => window.focusWitness.firstWriter.views[0].win.close());
  check(
    'relinquishing the focused presentation releases physical ownership',
    await observeOwnership(),
    { physical: null, focused: null },
  );
  await inspectWriterGeneration(
    'headless interval retains the original target, generation and resource',
  );
  await page.evaluate(() => window.focusWitness.host.selectContext(undefined));
  await pressScopedGesture('retired surface receives no keyboard packet', []);
  await mountWriterPresentation('replacement presentation becomes ready in the same generation');
  await inspectWriterGeneration('replacement uses the same resource and target');
  await emitObsoleteNotifications();
  check('stale blur and close cannot clear the replacement', await observeOwnership(), {
    physical: 'writer',
    focused: 'writer',
  });
  await pressScopedGesture('replacement receives a native keyboard shortcut', ['writer']);
  await page.getByLabel('peer title').focus();
  await emitObsoleteNotifications();
  check('stale focus and activation cannot take the peer keyboard', await observeOwnership(), {
    physical: 'peer',
    focused: 'peer',
    active: 'peer',
  });
  await page.evaluate(() => document.querySelector('#workspace-save').focus());
  check('keyboard focus leaves all Application presentations', await observeOwnership(), {
    physical: null,
    focused: null,
  });
  await page.evaluate(async () => {
    const { host, mountInputs, generations } = window.focusWitness;
    await host.close('writer');
    await host.launchBackground('writer', { id: 'writer' });
    mountInputs(generations.get('writer'));
    host.focus('writer');
  });
  await page.evaluate(() => {
    const { firstWriter } = window.focusWitness;
    // The old Application handle is deliberately expired. Its DOM may still deliver events.
    const pane = firstWriter.views.at(-1).pane;
    pane.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    pane.querySelector('button.close').click();
  });
  check(
    'old generation cannot blur or close a replacement using the same ID',
    await observeOwnership(),
    { physical: 'writer', focused: 'writer' },
  );
  const changed = await page.evaluate(async () => {
    const { host, firstWriter, writerTarget, generations } = window.focusWitness;
    let denied = false;
    try {
      await host.execute('review/mark', writerTarget);
    } catch {
      denied = true;
    }
    return {
      denied,
      oldLeaseClosed: firstWriter.client.lease.closed,
      newLeaseLive: !generations.get('writer').client.lease.closed,
      oldDisposals: firstWriter.disposals,
    };
  });
  check('reused identity has distinct resource and command authority', changed, {
    denied: true,
    oldLeaseClosed: true,
    newLeaseLive: true,
    oldDisposals: 1,
  });

  await startDesktopCase();
  await page.evaluate(() => {
    const { host, generations } = window.focusWitness;
    host.selectContext('reader');
    generations.get('peer').views[0].win.close();
  });
  check(
    'startup-mounted and physically focused surface relinquishes its keyboard',
    await observeOwnership(),
    {
      physical: null,
      focused: null,
      active: 'peer',
      source: 'reader',
    },
  );
  await startDesktopCase();
  await page.evaluate(() => {
    const { host, generations } = window.focusWitness;
    generations
      .get('reader')
      .views[0].fields[0].dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
  });
  check('dispatched focusin cannot counterfeit physical acquisition', await observeOwnership(), {
    physical: 'peer',
    focused: 'peer',
  });
  await page.evaluate(() => {
    const { generations } = window.focusWitness;
    generations
      .get('peer')
      .views[0].fields[0].dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
  });
  check(
    'dispatched focusout cannot counterfeit physical relinquishment',
    await observeOwnership(),
    { physical: 'peer', focused: 'peer' },
  );
  await startDesktopCase();
  await page.evaluate(async () => {
    const { host, generations } = window.focusWitness;
    generations.get('reader').views[0].fields[0].disabled = true;
    await host.restore({
      schema: 2,
      instances: [],
      focused: 'reader',
      active: 'writer',
      sourceId: 'reader',
    });
  });
  const restored = await observeOwnership();
  check('restoring separate activation and source cannot invent physical input', restored, {
    focused: restored.physical,
    active: 'writer',
    source: 'reader',
  });

  // These cases start with normal startup-mounted Windows. Their results remain
  // independent of the readiness defect in the historical late-mount control.
  for (const unavailable of [
    'disabled component',
    'hidden component',
    'detached component',
    'inert pane',
    'hidden pane',
    'detached pane',
  ]) {
    await startDesktopCase();
    await page.evaluate((kind) => {
      const { host, generations } = window.focusWitness;
      const { fields, pane } = generations.get('reader').views[0];
      if (kind === 'disabled component') fields[0].disabled = true;
      if (kind === 'hidden component') fields[0].hidden = true;
      if (kind === 'detached component') fields[0].remove();
      if (kind === 'inert pane') pane.inert = true;
      if (kind === 'hidden pane') pane.style.display = 'none';
      if (kind === 'detached pane') pane.remove();
      host.focus('reader');
    }, unavailable);
    const observed = await observeOwnership();
    check('focus request to ' + unavailable, observed, { focused: observed.physical });
    if (unavailable.endsWith('pane'))
      check('unavailable pane cannot own native focus: ' + unavailable, observed, {
        physical: 'peer',
      });
    await page.evaluate(() => window.focusWitness.host.selectContext(undefined));
    await pressScopedGesture(
      'actual receiver after ' + unavailable,
      observed.physical ? [observed.physical] : [],
    );
  }
  await startDesktopCase();
  await page.evaluate(() => {
    const { host, generations } = window.focusWitness;
    const reader = generations.get('reader').views[0].fields[0];
    reader.addEventListener('focus', () => generations.get('peer').views[0].fields[1].focus(), {
      once: true,
    });
    host.focus('reader');
  });
  check('reentrant native focus redirects to another owner', await observeOwnership(), {
    physical: 'peer',
    focused: 'peer',
    component: 'peer body',
  });
  await pressScopedGesture('reentrant native focus routes only to the final owner', ['peer']);

  await startDesktopCase();
  await page.evaluate(() => {
    const { host, generations } = window.focusWitness;
    const view = generations.get('reader').views[0];
    view.fields[0].addEventListener('focus', () => view.win.close(), { once: true });
    host.focus('reader');
  });
  check('presentation relinquished during its own native focus request', await observeOwnership(), {
    physical: null,
    focused: null,
  });

  await startDesktopCase();
  await page.evaluate(async () => {
    const { host, generations } = window.focusWitness;
    let closeResult;
    generations.get('reader').views[0].fields[0].addEventListener(
      'focus',
      () => {
        closeResult = host.close('reader');
      },
      { once: true },
    );
    host.focus('reader');
    await closeResult;
  });
  const retired = await observeOwnership();
  check('application retirement during native focus leaves a coherent owner', retired, {
    focused: retired.physical,
  });
  // Playwright normally emulates document focus even in background pages. Disable
  // that emulation on both tabs before testing Chrome's actual tab activation.
  await startDesktopCase();
  const otherTab = await page.context().newPage();
  const sessions = await Promise.all([page, otherTab].map((tab) => context.newCDPSession(tab)));
  for (const session of sessions) {
    await session.send('Emulation.setFocusEmulationEnabled', { enabled: false });
  }
  await page.bringToFront();
  await page.getByLabel('peer body').focus();
  await page.waitForFunction(() => document.hasFocus());
  await otherTab.bringToFront();
  await page.waitForFunction(() => !document.hasFocus(), undefined, { timeout: 3000, polling: 50 });
  check('switching browser tabs relinquishes the Desktop keyboard', await observeOwnership(), {
    physical: null,
    focused: null,
  });
  await page.bringToFront();
  await page.waitForFunction(() => document.hasFocus());
  check(
    'returning to the browser tab confirms its remembered component',
    await observeOwnership(),
    {
      physical: 'peer',
      focused: 'peer',
      component: 'peer body',
    },
  );
  await pressScopedGesture('reactivated browser tab routes to its actual keyboard owner', ['peer']);
  await Promise.all(sessions.map((session) => session.detach()));
  await otherTab.close();
  check('browser exceptions', { errors }, { errors: [] });
} finally {
  console.log(JSON.stringify({ browser: browser.version(), checks }, null, 2));
  await context.close();
  await browser.close();
}
if (checks.some((result) => !result.passed)) process.exitCode = 1;
