/** One disposable Flint journey and a separate, fresh --serve specimen.
 * Glossary. [Cabinet](../../../ontology/glossary.md#concept-cabinet) is a
 * local directory. [Mention](../../../ontology/glossary.md#concept-entity)
 * identifies an authored Entity reference with an independent native ID. */
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import Database from 'better-sqlite3';
import { createLocalIdentity } from '../../host/local-identity.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import { createResolver, newDocument, makeBlock, relation } from '../../application/index.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { localFolder } from '../../host/folder.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const base = await mkdtemp(join(tmpdir(), 'scry-reviewed-'));
const cabinet = join(base, 'Florentine correspondence'), settings = join(base, 'settings');
const filename = 'Florentine notes.ink';
const serve = process.argv.includes('--serve');
const prose = 'Leonardo drew a study. Leonardo the notary signed. Leonardo da Vinci painted. Leonardo the elder wrote. Leonardo sketched.';
const reference = 'mutable/entity-reference@1';
const storage = async () => createResolver({ ...mediaServices(), storage: await localFolder(cabinet) });
const file = async () => JSON.parse(await readFile(join(cabinet, filename), 'utf8'));

/** Seed two qualified referents, existing longer references, a styled eligible
 * hit and a final remote paragraph beyond the initial presentation demand. */
async function prepareCabinet() {
  await mkdir(join(cabinet, '.mutable'), { recursive: true });
  await mkdir(settings);
  const identity = await createLocalIdentity(await localFolder(settings));
  const profiles = await identity.request({ op:'identity-create', name:'Florentine studies', actorName:'Specimen author' });
  await identity.request({ op:'identity-select', profileId: profiles.profiles[0].id });
  const participation = identity.captureWrite(identity.read().participation);
  const store = openCabinetKnowledge(cabinet);
  const person = name => store.write({ id: crypto.randomUUID(), operationId: crypto.randomUUID(), expected: null,
    fields:{ name, type:'Person', description:'' } }, () => {}, participation).record;
  const artist = person('Leonardo da Vinci'), elder = person('Leonardo the elder');
  store.deliverAudit();
  store.close();
  identity.close();
  const seed = newDocument(crypto.randomUUID(), prose);
  for (let index = 1; index <= 90; index++) {
    const id = index === 90 ? 'closing' : 'note-' + index;
    const text = index === 90 ? 'Leonardo returned to Florence.' : 'Folio ' + index + ' · Workshop accounts and correspondence.';
    seed.blocks.push(makeBlock(id, 'core/text@1', { text }));
    seed.relations.push(relation('entry-' + index, 'owned', 'content', seed.owner, seed.owner, id, index));
  }
  const doc = await (await storage()).create(filename, { seed });
  for (const [wording, target] of [[artist.name, artist.target], [elder.name, elder.target], ['Leonardo', true]]) {
    const start = prose.lastIndexOf(wording);
    doc.semantics.dispatch({ kind:'createProperty', type: target === true ? 'core/bold@1' : reference,
      owner:{ kind:'block', block:'text' }, value: target,
      segments:[{ block:'text', anchor:{ kind:'range', start, end:start + wording.length } }] }, doc.revision);
  }
  await doc.save();
  doc.close();
  return artist;
}

/** Select the exact first occurrence backwards in the real DOM text flow. */
async function selectOriginal(flow) {
  await flow.focus();
  await flow.evaluate(element => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const first = walker.nextNode();
    let last = first, remaining = 8;
    while (remaining > last.length) { remaining -= last.length; last = walker.nextNode(); }
    getSelection().setBaseAndExtent(last, remaining, first, 0);
  });
}

let server, browser, db, page;
try {
  const artist = await prepareCabinet();
  const before = await file();
  server = spawn(process.execPath, ['--experimental-strip-types','mutable/server.mjs','--cabinet',cabinet],
    { env:{ ...process.env, MUTABLE_PORT:'0', MUTABLE_SETTINGS_DIR:settings }, stdio:['ignore','pipe','inherit'] });
  const [line] = await once(createInterface({input:server.stdout}), 'line');
  if (serve) {
    console.log(base, line);
    await once(server, 'exit');
  } else {
    db = new Database(join(cabinet,'.mutable','mutable.db'), { readonly:true });
    const count = db.prepare('SELECT count(*) FROM NativeLinkedExtent').pluck();
    browser = await chromium.launch({ channel:'chrome', headless:true });
    page = await browser.newPage({ viewport:{ width:1480, height:960 } });
    page.setDefaultTimeout(5500);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(line.match(/http:\/\/\S+/)[0]);
    const flint = page.locator('.pane').filter({ has:page.locator('.titlebar strong',{hasText:/^Flint$/}) });
    await flint.locator('.tree button').filter({hasText:filename}).click();
    const flow = flint.locator('.folio:visible [data-block="text"] .flow').first();
    await flow.waitFor();
    const dirty = flint.getByText(filename + ' •', {exact:true});
    const panel = page.locator('.scry-passage');
    const button = name => panel.getByRole('button', {name,exact:true});
    const candidate = name => panel.locator('.scry-candidate').filter({hasText:name});
    const query = panel.getByRole('searchbox',{name:'Find Entity'});
    const hits = panel.locator('.scry-mention');
    const chosen = panel.locator('.scry-mention input:checked');
    const link = n => button('Link ' + n + ' mentions to ' + artist.name);
    async function indexed(expected) {
      const deadline = Date.now() + 7000;
      while (count.get() !== expected && Date.now() < deadline) await page.waitForTimeout(80);
      assert.equal(count.get(), expected);
    }
    async function review() {
      await selectOriginal(flow);
      await page.keyboard.press('Shift+F10');
      await page.getByRole('menuitem',{name:'Link to Entity…', exact:true}).click();
      await candidate(artist.name).click();
      await button('Review other mentions').click();
      await button('Find & select all eligible').click();
      await hits.filter({hasText:'closing'}).waitFor();
      assert.equal(await hits.count(), 6);
      assert.equal(await chosen.count(), 4);
      for (const reason of ['Already linked to this Entity', 'Overlaps another Entity'])
        assert.ok(await hits.filter({hasText:reason}).locator('input').isDisabled());
    }
    await indexed(2);
    await flint.getByText('Split view', {exact:true}).click();
    await flint.getByRole('button', {name:'Split side by side',exact:true}).click();
    const copies = flint.locator('.folio:visible [data-block="text"] .flow');
    await copies.nth(1).waitFor();
    assert.equal(await copies.count(), 2);
    assert.equal(await flint.locator('[data-block="closing"] .flow').count(), 0);
    await review();
    await query.fill('elder');
    assert.equal(await chosen.count(), 0);
    await candidate('Leonardo the elder').dblclick();
    assert.equal(await panel.getByLabel('Mention text').inputValue(), 'Leonardo');
    await query.fill('Leonardo');
    await candidate(artist.name).dblclick();
    assert.equal(await chosen.count(), 0);
    assert.ok(await link(0).isDisabled());
    await button('Select all eligible').click();
    await button('Find').click();
    await hits.filter({hasText:'closing'}).waitFor();
    assert.equal(await chosen.count(), 0);
    await button('Cancel').click();
    await panel.waitFor({ state:'hidden' });
    assert.equal(await dirty.count(), 0);
    await review();
    await hits.nth(1).locator('input').uncheck();
    await hits.first().getByRole('button').click();
    await panel.getByLabel('Show highlight').uncheck();
    await panel.getByLabel('Show highlight').check();
    assert.equal(await chosen.count(), 3);
    await hits.filter({hasText:'closing'}).getByRole('button').click();
    await panel.locator('.scry-context').filter({hasText:'returned to Florence'}).waitFor();
    await link(3).waitFor();
    if (process.env.SCRY_SCREEN) await panel.screenshot({ path:process.env.SCRY_SCREEN });
    await link(3).click();
    await panel.waitFor({state:'hidden'});
    await dirty.waitFor();
    assert.deepEqual(await file(), before);
    assert.equal(await flow.evaluate(node => node.contains(document.activeElement)), true, 'Flint focus restored');
    await page.keyboard.press('Meta+z');
    await dirty.waitFor({state:'hidden'});
    await page.keyboard.press('Meta+Shift+z');
    await dirty.waitFor();
    await flint.getByRole('button',{name:'Save',exact:true}).click();
    await dirty.waitFor({state:'hidden'});
    const saved = await file();
    const added = saved.standoff.filter(hit => !before.standoff.some(old => old.id === hit.id));
    for (const old of before.standoff) {
      const kept = saved.standoff.find(hit => hit.id === old.id);
      assert.deepEqual(kept,old);
    }
    assert.equal(new Set(added.map(hit => hit.id)).size,3);
    assert.equal(new Set(added.map(hit => hit.segments[0].id)).size,3);
    assert.ok(added.every(hit => hit.value.id === artist.id && hit.segments.length === 1 && hit.type === reference));
    const ranges = added.map(({segments:[{block,anchor}]}) => [block,anchor.start,anchor.end]).sort();
    const last = prose.lastIndexOf('Leonardo');
    assert.deepEqual(ranges,[['closing',0,8],['text',0,8],['text',last,last+8]].sort());
    const cold = await (await storage()).open(filename);
    for (const item of added) {
      const handle = cold.semantics.handleForAuthoredId(item.id);
      const property = cold.semantics.property(handle);
      assert.deepEqual(property.value,artist.target);
      assert.deepEqual(property.segments[0].anchor,item.segments[0].anchor);
      assert.equal(property.segments[0].block,item.segments[0].block);
    }
    cold.close();
    await indexed(5);
    await page.locator('#launcher').getByRole('button',{name:'Cardex',exact:true}).click();
    const card = page.locator('.pane').filter({has:page.locator('.titlebar strong',{hasText:/^cardex$/i})});
    await card.getByLabel('Find Entity').fill('Leonardo');
    await card.getByRole('button',{name:/^Leonardo da Vinci/}).click();
    await card.getByRole('tab',{name:'Mentions'}).click();
    const view = card.getByRole('tabpanel');
    await view.getByText(filename,{exact:true}).first().waitFor();
    const published = await view.getByRole('listitem').count();
    assert.equal(published,4);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({ chrome:browser.version(), sourceViews:2, initiallyUnmounted:'closing', matches:6,
      approved:ranges, independent:added.length, existingPreserved:before.standoff.length, cancelledClean:true,
      undoClean:true, redoDirty:true, reopened:added.length, indexed:count.get(), cardexArtistMentions:published, errors }, null, 2));
  }
} catch (error) {
  if (page) console.error((await page.locator('.scry-passage').allInnerTexts()).join(' ').slice(-1200));
  throw error;
} finally {
  await browser?.close();
  db?.close();
  server?.kill();
  if (!serve) await rm(base, {recursive:true,force:true});
}
