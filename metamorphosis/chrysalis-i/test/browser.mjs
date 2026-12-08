// Exercise the actual bundled Atlas entry in Chrome and use its public mount
// and editor ports for peer and programmatic checks.
import assert from 'node:assert/strict';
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
  const base = line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base + '/prototypes/i1.html');
  const field = page.getByRole('textbox');
  const original = await field.textContent();
  await field.focus();
  async function select(a, b) {
    await field.evaluate(
      (el, [a, b]) => {
        const n = el.firstChild;
        getSelection().setBaseAndExtent(n, a, n, b);
      },
      [a, b],
    );
  }
  await select(4, 17);
  await page.keyboard.insertText('Z');
  assert.equal(await field.textContent(), 'The Z crosses the fold.');
  await page.getByText('Red · [4, 5)', { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => [...CSS.highlights.get('trial-red')][0].toString()), 'Z');
  await page.keyboard.press('Meta+z');
  assert.equal(await field.textContent(), original);
  await select(4, 17);
  await page.keyboard.press('Backspace');
  await page.locator('.trial-red').waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  assert.equal(await field.textContent(), original);
  await select(0, 3);
  await page.getByRole('button', { name: 'Mark Blue' }).click();
  await page.locator('.trial-blue').nth(1).waitFor();
  await select(0, 0);
  await page.keyboard.insertText('👩‍🔬');
  await page.keyboard.press('Backspace');
  assert.equal(await field.textContent(), original);
  await page.getByRole('button', { name: 'Remove Blue range 3' }).click();
  await page.locator('.trial-blue').nth(1).waitFor({ state: 'detached' });
  await field.focus();
  await select(0, 0);
  const cdp = await page.context().newCDPSession(page);
  const revision = await page.locator('output').textContent();
  await cdp.send('Input.imeSetComposition', { text: 'に', selectionStart: 1, selectionEnd: 1 });
  await cdp.send('Input.imeSetComposition', { text: '日本', selectionStart: 2, selectionEnd: 2 });
  assert.equal(await page.locator('output').textContent(), revision);
  await cdp.send('Input.insertText', { text: '日本' });
  assert.equal(await field.textContent(), '日本' + original);
  await page.keyboard.press('Meta+z');
  assert.equal(await field.textContent(), original);
  await select(0, 0);
  await page.keyboard.press('Enter');
  assert.equal(await field.textContent(), '\n' + original);
  await page.goto(base + '/prototypes/i1.html?i1=0');
  assert.equal(await page.getByRole('textbox').count(), 0);
  const evidence = await page.evaluate(async () => {
    const { start } = await import('/prototypes/i1.js');
    const host = document.querySelector('#workspace');
    host.replaceChildren();
    const t0 = performance.now(),
      trial = start(host),
      firstMountMs = performance.now() - t0;
    const peer = document.createElement('div');
    document.body.append(peer);
    const closePeer = trial.mount(peer);
    const a = host.querySelector('.flow'),
      b = peer.querySelector('.flow'),
      originalNode = a.firstChild;
    const e = trial.editor;
    const cmd = (start, end, text) => e.dispatch({ kind: 'replace', start, end, text }, e.revision);
    function stamp() {
      return { value: a.textContent, other: b.textContent, node: a.firstChild === originalNode };
    }
    const oracle = e.read();
    cmd(4, 17, '1234567890123'); // same gaps, native Range endpoints need repairing
    await new Promise(requestAnimationFrame);
    const highlighted = [...CSS.highlights.get('trial-red')].map((r) => r.toString());
    const after = stamp();
    e.dispatch({ kind: 'undo' }, e.revision);
    closePeer();
    const beforeTiming = trial.runtime.work(),
      samples = [];
    // Count semantic+sync DOM delivery, including two registered CSS highlights.
    for (let i = 0; i < 120; i++) {
      const t = performance.now();
      cmd(5, 5, 'x');
      const sync = performance.now() - t;
      cmd(5, 6, '');
      if (i >= 20) samples.push(sync);
    }
    const end = trial.runtime.work();
    const frameStart = performance.now();
    await new Promise(requestAnimationFrame);
    const frameWait = performance.now() - frameStart;
    const drained = trial.runtime.work();
    const result = {
      oracle,
      after,
      highlighted,
      detached: peer.childNodes.length === 0,
      restored: a.textContent === oracle,
      sameNode: a.firstChild === originalNode,
      deliveries: end.deliveries - beforeTiming.deliveries,
      textReads: drained.textReads - beforeTiming.textReads,
      markReads: drained.markReads - beforeTiming.markReads,
      firstMountMs,
      frameWait,
      medianMs: samples.sort((a, b) => a - b)[50],
      p95Ms: samples[94],
      maxMs: samples.at(-1),
    };
    trial.dispose();
    result.highlightGroups = CSS.highlights.size;
    try {
      cmd(0, 0, 'x');
      result.stale = false;
    } catch {
      result.stale = true;
    }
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
  console.log(JSON.stringify({ chrome: browser.version(), ...evidence, workload }, null, 2));
} finally {
  await browser?.close();
  server.kill();
}
