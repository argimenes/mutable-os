/** Inspect unresolved historical Trait references and a TEI date in the bundled Desktop. Exercise
 * independent reader Windows on one writer and count requests at the browser boundary.
 * Uses disposable Cabinet files made from the retained source evidence.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — one mounted Flint reading.
 * [Trait](../../../ontology/glossary.md#concept-trait) — attributed Claim referenced by the footnote.
 */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import * as fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { interpretDocument } from '@metamorphosis/chrysalis-i1/media';
const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(path.join(pkg, '../../atlas-viewer/package.json'))('playwright-core');
const cabinet = await fs.mkdtemp(path.join(tmpdir(), 'scholarly-ic1-'));
const samples = [['Trait.ink','trait-landucci-footnote.ink'], ['Date.ink','date/month.ink']];
let browser, host;

/** Set the actual browser caret inside the named passage and use the public
 * inspection gesture. Select in a text node so SVG labels cannot supply the word. */
async function inspectWords(page, pane, words) {
  await pane.getByRole('textbox', {name:'Passage',exact:true}).evaluateAll((elements, text) => {
    for (const element of elements) {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const index = node.data.indexOf(text);
        if (index < 0) continue;
        element.focus();
        getSelection().collapse(node, index + 1);
        return;
      }
    }
    throw Error('Missing authored passage ' + text);
  }, words);
  await page.keyboard.press('Alt+Enter');
  const dialog = page.getByRole('dialog', { name: 'Scholarly annotation' });
  await dialog.waitFor({ timeout: 3000 });
  return dialog;
}

try {
  await fs.mkdir(path.join(cabinet, '.mutable'));
  for (const [key, sample] of samples) {
    const bytes = await fs.readFile(path.join(pkg, '../verification/emergence-ic1/specimens', sample));
    const { file, report } = await interpretDocument(bytes);
    assert.ok(file, report.uncertainties.join(' '));
    await fs.writeFile(path.join(cabinet, key), JSON.stringify(file));
  }
  host = spawn(process.execPath, ['--experimental-strip-types',path.join(pkg,'mutable/server.mjs'),'--cabinet',cabinet],
    { env: { ...process.env, MUTABLE_PORT:'0' }, stdio:['ignore','pipe','inherit'] });
  const lines = createInterface({ input:host.stdout });
  const [launch] = await once(lines,'line'); lines.close();
  browser = await chromium.launch({channel:'chrome',headless:true});
  const page = await browser.newPage({viewport:{width:1450,height:940}});
  const errors = [], requests = [];
  page.on('request', r => requests.push(new URL(r.url()).pathname));
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(launch.match(/http:\/\/\S+/)[0]);
  const panes = page.locator('.pane').filter({has:page.locator('.titlebar strong',{hasText:'Flint'})});
  const first = panes.first();
  await first.locator('.tree button').filter({hasText:'Trait.ink'}).click();
  const selector = 'g[data-property] path[stroke*="ink-trait"]';
  await first.locator(selector).first().waitFor({state:'attached'});
  await first.getByRole('button',{name:'New Window',exact:true}).click();
  const second = panes.nth(1);
  await second.locator(selector).first().waitFor({state:'attached'});
  const paths = await second.locator(selector).count();
  const retained = await second.locator(selector).first().elementHandle();
  assert.equal(requests.filter(p => p === '/trait-labels.json').length,0);
  const before = requests.length;
  await second.getByRole('textbox', {name:'Passage',exact:true}).first().focus();
  await page.keyboard.press('Control+Home');
  await page.keyboard.insertText('z');
  await page.waitForFunction(() => document.querySelector('.tabbar .current')?.textContent.includes('•'));
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const inputRequests = requests.slice(before);
  assert.equal(inputRequests.filter(p => p === '/file' || p === '/trait-labels.json').length,0);
  assert.ok(await retained.evaluate(node => node.isConnected));
  const traitDialog = await inspectWords(page,second,'Milanese');
  await traitDialog.getByText(/missing/).waitFor();
  const trait = await traitDialog.innerText();
  assert.match(trait,/Trait/);
  await traitDialog.getByRole('button',{name:'Close',exact:true}).click();
  const other = await inspectWords(page,first,'cardinal');
  await other.getByText(/missing/).waitFor();
  await other.getByRole('button',{name:'Close',exact:true}).click();
  assert.equal(requests.filter(p => p === '/trait-labels.json').length,0);
  await first.locator('.tree button').filter({hasText:'Date.ink'}).evaluate(b => b.click());
  await first.locator('g[data-property] path[stroke*="ink-date"]').first().waitFor({state:'attached'});
  const dateDialog = await inspectWords(page,first,'November of 1496');
  const date = await dateDialog.innerText(); assert.match(date,/1496-11/); assert.match(date,/month/);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),occurrences:await panes.count(),retainedTraitPaths:paths,
    inputRequests, catalogueRequests:0, trait,date,errors},null,2));
} finally {
  await browser?.close();
  if (host && host.exitCode === null) { const done=once(host,'exit');host.kill();await done; }
  await fs.rm(cabinet,{recursive:true,force:true});
}
