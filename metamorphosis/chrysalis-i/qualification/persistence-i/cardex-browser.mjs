/** Drive the production CARDex bundle through two local host processes. Borrow the
 * host's publication stream with an independent headless SDK reader. Each test
 * run owns its disposable files. The historical snapshot, if supplied, is read-only
 * at the Application boundary and must be a disposable copy.
 *
 * Glossary
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — directory owning the observed record and checkpoint.
 * [Grant](../../../ontology/glossary.md#term-lease) — revocable capability for the test's independent consumer.
 */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import { spawn } from 'node:child_process';
import { build } from 'esbuild';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import { randomUUID } from 'node:crypto';

const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(path.join(pkg, '../../atlas-viewer/package.json'))('playwright-core');
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'persistence-browser-'));
const other = await fs.mkdtemp(path.join(os.tmpdir(), 'persistence-other-'));
const historical = process.env.PERSISTENCE_HISTORICAL_COPY;
const filename = 'Michelangelo.ink';
let server, browser;
const browserEvidence = {};

async function startHost(...cabinets) {
  server = spawn(process.execPath, ['--experimental-strip-types', path.join(pkg, 'mutable/server.mjs'),
    ...cabinets.flatMap(cabinet => ['--cabinet', cabinet])], {
    env: { ...process.env, MUTABLE_PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: server.stdout });
  const [line] = await once(lines, 'line');
  lines.close();
  return line.match(/http:\/\/\S+/)[0];
}
async function stopHost() {
  if (!server || server.exitCode !== null || server.signalCode !== null) return;
  const done = once(server, 'exit');
  server.kill();
  await done;
}

try {
  for (const cabinet of [root, other]) await fs.mkdir(path.join(cabinet, '.mutable'));
  const contents = await fs.readFile(new URL('../../../verification/emergence-ib/specimens/michelangelo-primary/native.ink', import.meta.url));
  await fs.writeFile(path.join(root, filename), contents);
  const sdk = await build({ stdin: {
    contents: 'export { createCabinetKnowledgeAccess } from "./mutable/persistent-knowledge.mjs";',
    resolveDir: pkg,
  }, bundle: true, format: 'iife', globalName: 'independentSDK', write: false });
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  page.setDefaultTimeout(10000);
  await page.addInitScript(() => {
    const fetchOriginal = window.fetch.bind(window);
    window.hostNotices = new Set();
    window.calls = [];
    // Duplicate the existing service stream to give a second SDK reader the
    // same authoritative notices. The production bundle needs no test hook.
    window.fetch = async (url, options) => {
      const request = options?.body && JSON.parse(options.body);
      if (request) calls.push(request.op);
      const response = await fetchOriginal(url, options);
      if (url === '/session' && response.ok) {
        const copy = response.clone();
        void (async () => {
          const reader = copy.body.pipeThrough(new TextDecoderStream()).getReader();
          let pending = '', initial = true;
          for (;;) {
            const chunk = await reader.read();
            if (chunk.done) return;
            pending += chunk.value;
            let end;
            while ((end = pending.indexOf('\n')) !== -1) {
              const line = pending.slice(0, end);
              pending = pending.slice(end + 1);
              if (initial) {
                window.headersForKnowledge = { ...options.headers, 'x-session': line };
                initial = false;
              } else {
                const event = JSON.parse(line);
                for (const callback of hostNotices) callback(event);
              }
            }
          }
        })().catch(() => {});
      }
      if (request?.op === 'activate' && response.ok) {
        window.currentInterval?.abort();
        window.currentRoot = await response.clone().json();
        window.currentInterval = new AbortController();
      }
      if (request?.op === 'knowledge-write' && response.ok && window.dropWriteAcknowledgement) {
        window.dropWriteAcknowledgement = false;
        throw Error('Test interruption after commit response');
      }
      return response;
    };
  });
  const panel = title => page.locator('.pane').filter({ has: page.getByText(title, { exact: true }).and(page.locator('.titlebar strong')) });
  const cardex = panel('Cardex');
  const openCardex = async () => page.locator('#launcher').getByRole('button', { name: 'Cardex' }).click();
  const form = (name) => cardex.getByLabel(name, { exact: true });
  const apply = () => cardex.getByRole('button', { name: 'Apply changes', exact: true }).click();
  const status = (text) => cardex.getByRole('status').filter({ hasText: text }).waitFor();
  await page.goto(await startHost(root, other, ...(historical ? [historical] : [])));
  await page.waitForFunction(() => !!window.currentRoot && !!window.headersForKnowledge);
  await page.evaluate(sdk.outputFiles[0].text + `
    window.headless = new AbortController();
    const access = independentSDK.createCabinetKnowledgeAccess({
      signal: headless.signal,
      observeKnowledge(fn) { hostNotices.add(fn); return () => hostNotices.delete(fn); },
      async call(op, body) {
        const response = await fetch('/file', { method:'POST', headers: headersForKnowledge, body: JSON.stringify({ op, ...body }) });
        const value = await response.json();
        if (!response.ok) throw Object.assign(Error(value.error), {code:value.code});
        return value;
      }
    }, () => ({ root: window.currentRoot.id, signal: window.currentInterval.signal }));
    window.probe = access(headless.signal, 'reader');
    window.commits = [];
    probe.observe(() => { throw Error('Independent failing consumer'); });
    const retire = probe.observe(() => commits.push({ retired: true }));
    retire();
    probe.observe(async ({id}) => { commits.push((await probe.resolve([id])).get(id)); });
  `);

  await openCardex();
  await cardex.getByRole('button', { name: 'New record' }).click();
  await form('name').fill('Persistence witness');
  await form('description').fill('Cabinet-owned record');
  await page.evaluate(() => { window.dropWriteAcknowledgement = true; });
  await apply();
  await status('acknowledgement lost');
  await cardex.getByRole('button', { name: 'Claims', exact: true }).click();
  await status('Retry or abandon');
  await cardex.getByRole('button', { name: 'Close Cardex' }).click();
  await cardex.getByRole('button', { name: 'Retry submitted operation' }).waitFor();
  await cardex.getByRole('button', { name: 'Retry submitted operation' }).click();
  await status('Entity saved');
  await page.waitForFunction(() => window.commits.length === 1);
  const created = await page.evaluate(() => commits[0]);
  assert.equal(created.name, 'Persistence witness');
  assert.equal(created.revision, 0);
  await cardex.locator('.record-row').filter({ hasText: 'Persistence witness' }).click();
  await page.waitForFunction(() => document.querySelector('input[aria-label=name]')?.value === 'Persistence witness');
  await form('name').fill('Persistence witness revised');
  await apply();
  await status('Entity saved');
  await page.waitForFunction(() => window.commits.length === 2);
  await cardex.getByRole('button', { name: 'Close Cardex' }).click();
  const edited = await page.evaluate(async id => (await probe.resolve([id])).get(id), created.id);
  assert.equal(edited.revision, 1);
  assert.equal(edited.cabinet, created.cabinet);
  assert.equal(edited.name, 'Persistence witness revised');
  assert.deepEqual(await fs.readFile(path.join(root, filename)), contents);

  const flint = panel('Flint');
  await flint.locator('.tree button').filter({ hasText: filename }).click();
  const flow = flint.locator('.flow[contenteditable]').first();
  await flow.focus();
  const callsBefore = await page.evaluate(() => calls.length);
  await page.keyboard.insertText('Ω');
  assert.deepEqual(await fs.readFile(path.join(root, filename)), contents);
  assert.equal(await page.evaluate(from => calls.slice(from).filter(op => op.startsWith('knowledge-')).length, callsBefore), 0);
  await page.keyboard.press('Control+s');
  await page.waitForFunction(() => !document.querySelector('.tabbar .current')?.textContent.includes('•'));
  assert.notDeepEqual(await fs.readFile(path.join(root, filename)), contents);
  assert.equal(await page.evaluate(from => calls.slice(from).filter(op => op.startsWith('knowledge-')).length, callsBefore), 0);

  await flow.evaluate(element => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.length < 3) continue;
      const range = document.createRange();
      range.setStart(node, 0);
      range.setEnd(node, 3);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      return;
    }
    throw Error('No native text selection for Scry');
  });
  await page.keyboard.press('Control+k');
  const scry = panel('Scry');
  const query = scry.getByRole('textbox', { name: 'Scry command' });
  await query.fill('@Persistence witness revised');
  await scry.getByRole('button', { name: 'Persistence witness revised', exact: true }).click();
  await scry.getByRole('button', { name: 'Link passages', exact: true }).click();
  await query.waitFor({ state: 'detached' });
  await page.keyboard.press('Control+s');
  await page.waitForFunction(() => !document.querySelector('.tabbar .current')?.textContent.includes('•'));
  const authored = JSON.parse(await fs.readFile(path.join(root, filename), 'utf8'));
  const expectedTarget = { cabinet: created.cabinet, namespace: 'mutable/cabinet-knowledge@1', family: 'entities', id: created.id };
  assert.ok(JSON.stringify(authored.standoff).includes(created.id));
  const propertyValues = value => value && typeof value === 'object'
    ? [value, ...Object.values(value).flatMap(propertyValues)] : [];
  assert.deepEqual(propertyValues(authored.standoff).find(value => value.namespace === expectedTarget.namespace), expectedTarget);
  const historicalLexical = propertyValues(JSON.parse(contents).standoff)
    .filter(row => row.type?.includes('entity-reference') && typeof row.value === 'string')
    .map(row => row.value);
  assert.ok(historicalLexical.length);
  for (const value of historicalLexical) assert.ok(JSON.stringify(authored).includes(value));
  const otherKnowledge = openCabinetKnowledge(other);
  try {
    otherKnowledge.write({
      id: created.id, operationId: randomUUID(), expected: null, fields: { name: 'Different meaning in Cabinet B' },
    });
  } finally { otherKnowledge.close(); }
  await fs.copyFile(path.join(root, filename), path.join(other, filename));

  const choice = async cabinet => {
    await page.locator('#cabinet-menu').click();
    await panel('Cabinet').getByRole('button', { name: path.basename(cabinet), exact: true }).click();
    await page.locator('#cabinet-label').filter({ hasText: path.basename(cabinet) }).waitFor();
  };
  await choice(other);
  assert.match(await page.evaluate(async id => {
    try { await probe.resolve([id]); return ''; } catch (error) { return error.message; }
  }, created.id), /unavailable/i);
  await flint.locator('.tree button').filter({ hasText: filename }).click();
  await flint.locator('.flow[contenteditable]').first().focus();
  await page.locator('#launcher').getByRole('button', { name: 'LER', exact: true }).click();
  const ler = panel('LER');
  await ler.getByRole('button', { name: created.id + ' · 1', exact: true }).click();
  await ler.getByText('Target unavailable', { exact: true }).waitFor();
  assert.equal(await ler.getByText('Different meaning in Cabinet B').count(), 0);
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(other, filename), 'utf8')), authored);
  if (historical) {
    await choice(historical);
    await openCardex();
    await cardex.getByLabel('Search records').fill('Florence');
    await cardex.locator('.record-row').filter({ hasText: /^Florence/ }).first().click();
    await cardex.locator('.record-form small').filter({ hasText: /^(671ee7e7|7c6fe424)-/ }).waitFor();
    browserEvidence.historicalRecord = await cardex.locator('.record-form small').textContent();
    await cardex.getByRole('button', { name: 'Claims', exact: true }).click();
    await cardex.locator('.record-row').filter({ hasText: /unfortunate/ }).click();
    await cardex.getByText(/Characteristic/).waitFor();
    await cardex.getByRole('button', { name: 'The country round Prato', exact: true }).click();
    await cardex.locator('.record-form small').filter({ hasText: '29af941f-e448-4e4f-9fc4-b6499675ec59' }).waitFor();
    await cardex.getByRole('button', { name: 'Relationships', exact: true }).click();
    await cardex.getByText(/dominant-in/).first().click();
    await cardex.locator('.record-form').getByText(/source/).first().waitFor();
    await cardex.locator('.record-form').getByText(/target/).first().waitFor();
    browserEvidence.historicalCardex = true;
  }

  await page.close();
  await stopHost();
  const reopened = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  reopened.setDefaultTimeout(10000);
  await reopened.goto(await startHost(root));
  const reopenedFlint = reopened.locator('.pane').filter({ has: reopened.locator('.titlebar strong', { hasText: 'Flint' }) });
  await reopenedFlint.locator('.tree button').filter({ hasText: filename }).click();
  await reopenedFlint.locator('.flow[contenteditable]').first().focus();
  await reopened.locator('#launcher').getByRole('button', { name: 'LER', exact: true }).click();
  await reopened.getByRole('button', { name: 'Persistence witness revised · 1', exact: true }).waitFor();
  await reopened.locator('#launcher').getByRole('button', { name: 'Cardex' }).click();
  await reopened.getByRole('button', { name: 'Persistence witness revised', exact: true }).dispatchEvent('click');
  await reopened.locator('.record-form small').filter({ hasText: created.id }).waitFor();
  assert.equal(await reopened.getByLabel('description', { exact: true }).inputValue(), 'Cabinet-owned record');
  console.log(JSON.stringify({ chrome: browser.version(), ...browserEvidence, id: created.id,
    cabinet: created.cabinet, revision: edited.revision, headlessCommits: 2,
    recoveredLostAcknowledgement: true, retiredCapabilityRefused: true, nativeSaveIsolated: true,
    typingKnowledgeRequests: 0, coldReopen: true, qualifiedReference: expectedTarget, cabinetCollisionRefused: true,
    historicalLexicalValuesPreserved: historicalLexical.length, uncertainCloseAndNavigationVetoed: true }, null, 2));
} finally {
  await browser?.close();
  await stopHost();
  for (const cabinet of [root, other]) await fs.rm(cabinet, { recursive: true, force: true });
}
