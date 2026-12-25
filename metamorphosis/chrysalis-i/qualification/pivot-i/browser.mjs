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
import { createDesktopFileService } from '../../mutable/cabinet-service.mjs';
import Database from 'better-sqlite3';
import { createLocalIdentity } from '../../host/local-identity.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import { createResolver, newDocument, makeBlock, relation } from '../../application/index.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { localFolder } from '../../host/folder.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const base = await mkdtemp(join(tmpdir(), 'pivot-i-'));
const cabinet = join(base, 'Florentine correspondence'), settings = join(base, 'settings');
const filename = 'Florentine notes.ink';
// The opt-in placement witness reuses this Cabinet and skips the functional journey.
const four = process.argv.includes('--pivot-ii') ? await import('../pivot-ii/browser.mjs') : undefined;
const articulation = four || process.argv.includes('--articulation') ? await import('./articulation.mjs') : undefined;
const serve = process.argv.includes('--serve');
const second = 'Workshop letter.ink';
const passage = 'Leonardo drew a study of the horses at the gate. ' +
  'The workshop sent silverpoint sketches to Florence. '.repeat(5);
const prose = 'Note. ' + passage + 'The elder wrote again.';
const reference = 'mutable/entity-reference@1';
const storage = async () => createResolver({ ...mediaServices(), storage: await localFolder(cabinet) });
const file = async () => JSON.parse(await readFile(join(cabinet, filename), 'utf8'));

/** Seed two qualified referents, overlapping references, independent statements and a final remote paragraph beyond the initial presentation demand. */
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

  const incidence = (role, record) => ({ id: crypto.randomUUID(), role, target: record.target });
  const claim = (kind, expression, participants, qualifiers = []) => store.commitClaim({
    cabinet: store.cabinet, id: crypto.randomUUID(), operationId: crypto.randomUUID(),
    expected: null, kind, expression, participants, qualifiers,
  }, () => {}, participation).record;
  const concept = store.write({ id:crypto.randomUUID(), operationId:crypto.randomUUID(), expected:null,
    fields:{ name:'Renaissance painter', type:'Concept', description:'' } }, () => {}, participation).record;
  claim('Trait', null, [incidence('Subject', artist)], [incidence('type-of', concept)]);
  const statement = 'A drawing changed hands.';
  claim('Event', statement, [incidence('Subject', artist), incidence('AccordingTo', elder)]);
  claim('Event', statement, [incidence('Subject', elder), incidence('Object', artist)]);
  claim('Event', 'Workshop visit.', [incidence('Subject', elder)], [incidence('witness', artist)]);
  claim('Event', 'Leonardo da Vinci only in wording.', [incidence('Subject', elder)]);
  const edges = four?.seedEndpoints({ store, person, artist, participation });
  store.deliverAudit();
  store.close();
  identity.close();
  const introduction = four?.introduction ?? '';
  const seed = newDocument(crypto.randomUUID(), introduction + prose);
  for (let index = 1; index <= 90; index++) {
    const id = index === 90 ? 'closing' : 'note-' + index;
    const text = index === 90 ? 'Leonardo returned to Florence.' : 'Folio ' + index + ' · Workshop accounts and correspondence.';
    seed.blocks.push(makeBlock(id, 'core/text@1', { text }));
    seed.relations.push(relation('entry-' + index, 'owned', 'content', seed.owner, seed.owner, id, index));
  }
  const doc = await (await storage()).create(filename, { seed });

  function mark(owner, target, ...ranges) {
    owner.semantics.dispatch({kind:'createProperty', type:reference, value:target,
      owner:{kind:'document'}, segments:ranges.map(([start,end]) =>
        ({ block:'text', anchor:{kind:'range',start:start + (owner === doc ? introduction.length : 0),
          end:end + (owner === doc ? introduction.length : 0)} }))}, owner.revision);
  }
  mark(doc, artist.target, [6,14]);
  mark(doc, artist.target, [6,6 + passage.length]);
  mark(doc, elder.target, [6,19]);
  mark(doc, artist.target, [22,27], [31,34]);
  await doc.save();
  doc.close();
  const letter = await (await storage()).create(second, {seed:articulation?.letter() ??
    newDocument(crypto.randomUUID(),'For Leonardo in Florence.')});
  if (articulation) articulation.markLetter(letter, artist.target);
  else mark(letter, artist.target, [4,12]);
  await letter.save();
  letter.close();
  // Opt-in Pivot II adds only its paging and endpoint discriminators.
  const extra = four ? await four.seedSources({ edges, cabinet, artist, storage, mark }) : [];
  const expected = four ? 42 : 5;
  // Let the stock owner observe just the requested fixture files. No rebuild.
  const service = createDesktopFileService([{kind:'cabinet',location:cabinet}]);
  const [{id:choice}] = await service({op:'choices'});
  const {id:root} = await service({op:'activate', choice, mode:'open'});
  await service({op:'knowledge-acquire', root, role:'reader'});
  for (const key of [filename,second,...extra]) await service({op:'read',root,key});
  db = new Database(join(cabinet,'.mutable','mutable.db'), { readonly:true });
  const count = db.prepare('SELECT count(*) FROM NativeStandoffProperty').pluck();
  const deadline = Date.now() + 7000;
  while (count.get() !== expected && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 60));
  assert.equal(count.get(),expected);
  service.releaseSession();
  return { artist, edges };
}

/** Place a scalar gap in this ASCII fixture using real DOM text nodes. */
async function caret(flow, offset) {
  await flow.focus();
  return flow.evaluate((element, gap) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (gap > node.length) { gap -= node.length; node = walker.nextNode(); }
    getSelection().collapse(node, gap);
  }, offset);
}
let server, browser, db, page;
try {
  const { artist, edges } = await prepareCabinet();
  const before = await file();
  server = spawn(process.execPath, ['--experimental-strip-types','mutable/server.mjs','--cabinet',cabinet],
    { env:{ ...process.env, MUTABLE_PORT:'0', MUTABLE_SETTINGS_DIR:settings }, stdio:['ignore','pipe','inherit'] });
  const [line] = await once(createInterface({input:server.stdout}), 'line');
  if (serve) {
    console.log(base, line);
    await once(server, 'exit');
  } else {

    browser = await chromium.launch({ channel:'chrome', headless:true });
    page = await browser.newPage({ viewport:{ width:1480, height:960 } });
    page.setDefaultTimeout(5500);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(line.match(/http:\/\/\S+/)[0]);
    const flint = page.locator('.pane').filter({ has:page.locator('.titlebar strong',{hasText:/^Flint$/}) });

    if (four) {
      await four.witnessPivot(page, flint, { filename, second, artist, edges });
      assert.deepEqual(errors, []);
    } else if (articulation) {
      await articulation.witnessFormation(page, flint, { filename, second, passage, artist });
      assert.deepEqual(errors, []);
    } else {
    const requests = [];
    page.on('request', request => {
      if (request.method() === 'POST') requests.push(request.postDataJSON()?.op);
    });
    const clicks = (host, name) => host.getByRole('button', {name, exact:true}).click();
    const flow = flint.locator('.folio:visible [data-block="text"] .flow').first();
    const dirty = flint.getByText(filename + ' •', {exact:true});

    await clicks(page.locator('#launcher'), 'Cardex');
    const card = page.locator('.pane').filter({has:page.locator('.titlebar strong',{hasText:/^cardex$/i})});
    await card.getByLabel('Find Entity').fill('Leonardo');
    await card.getByRole('button',{name:/^Leonardo da Vinci/}).click();
    const tab = name => card.getByRole('tab',{name,exact:true}).click();
    await tab('Documents');
    await clicks(card.getByRole('tabpanel'), filename);
    await flow.waitFor();
    assert.match(await flow.textContent(), /Note. Leonardo/);
    const counts = [];
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.startPreciseCoverage', {callCount:true, detailed:false});
    async function sample(stage) {
      const {result} = await cdp.send('Profiler.takePreciseCoverage');
      const calls = result.flatMap(script => script.functions);
      const countCalls = name => calls.filter(fn => fn.functionName === name)
        .reduce((total, fn) => total + fn.ranges[0].count, 0);
      const observation = {stage, preparations:countCalls('deployPivot'), demands:countCalls('followPivotRange'),
        reads:requests.filter(op => ['knowledge-cardex-read','knowledge-inspect'].includes(op)).length};
      counts.push(observation);
      requests.length = 0;
      return observation;
    }
    await sample('opened');
    await caret(flow, 0);
    await page.keyboard.type('New ');
    await dirty.waitFor();
    assert.match(await flow.textContent(), /^New Note/);
    await sample('closed edit');
    // Bring the existing Window forward by its title, retaining the same page.
    await card.locator('.titlebar').evaluate(node => node.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})));
    await tab('Mentions');
    const rows = card.locator('.cardex-source-list li').filter({hasText:filename});
    const ambiguous = rows.filter({hasText:'coverage unavailable'});
    await clicks(ambiguous, 'Locate mention');
    await page.locator('#notice').filter({hasText:'location unavailable'}).waitFor();
    assert.equal(await ambiguous.getByRole('button',{name:'Open document'}).count(),1);
    await clicks(ambiguous, 'Open document');
    await dirty.waitFor();
    await card.locator('.titlebar').evaluate(node => node.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})));
    await clicks(rows.filter({hasText:'[6, 14)'}), 'Locate mention');
    const selection = await flow.evaluate(node => {
      const selected = getSelection().getRangeAt(0);
      const prefix = document.createRange();
      prefix.selectNodeContents(node);
      prefix.setEnd(selected.startContainer,selected.startOffset);
      return [selected.toString(),prefix.toString().length];
    });
    assert.deepEqual(selection,['Leonardo',10]);
    await dirty.waitFor();
    assert.deepEqual(await file(),before);
    await flint.getByText('Split view',{exact:true}).click();
    await clicks(flint,'Split side by side');
    const panes = flint.locator('.folio:visible');
    await panes.nth(1).locator('[data-block="text"] .flow').waitFor();
    await caret(flow, 2);
    const point = await flow.evaluate(node => {
      const walker = document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
      let gap = 12, part = walker.nextNode();
      while (gap > part.length) {gap -= part.length; part = walker.nextNode();}
      const range = document.createRange();
      range.setStart(part,gap);
      range.collapse(true);
      const box = range.getBoundingClientRect();
      return { x:box.left, y:box.top+box.height/2 };
    });
    await page.mouse.click(point.x,point.y,{button:'right'});
    const pivot = flint.locator('.pivot');
    async function choose() {
      await page.getByRole('menuitem',{name:'Unfold Pivot'}).click();
      const choices = page.getByRole('menuitem').filter({hasText:'[10,'});
      assert.equal(await choices.count(),3);
      await choices.filter({hasText:'[10, ' + (10 + passage.length) + ')'}).click();
      await pivot.waitFor();
      await pivot.getByText(artist.name,{exact:true}).waitFor();
    }
    await choose();
    assert.ok(await pivot.getAttribute('data-segment'));
    const binding = await pivot.getAttribute('data-property');
    const mentions = pivot.locator('[aria-label=Mentions]');
    const claims = pivot.locator('[aria-label=Claims]');
    await clicks(pivot,'Mentions');
    await clicks(pivot,'Claims');
    await mentions.getByText(/Saved · (current|partial) · 4/).waitFor();
    await claims.getByText('Any role · 3 on this page').waitFor();
    if (process.env.PIVOT_SCREEN) await page.screenshot({path:process.env.PIVOT_SCREEN});
    assert.equal(binding, before.standoff.find(mark => mark.segments[0].anchor.end === 6 + passage.length).id);
    assert.ok((await pivot.boundingBox()).x < (await panes.nth(1).boundingBox()).x);
    assert.match(await claims.innerText(),/qualifier · witness · Leonardo da Vinci/);
    assert.doesNotMatch(await claims.innerText(),/only in wording/);
    const statements = claims.locator('[data-claim]').filter({hasText:'A drawing changed hands.'});
    assert.equal(new Set(await statements.evaluateAll(rows => rows.map(row => row.dataset.claim))).size,2);
    await statements.filter({hasText:'Object'}).getByRole('button').click();
    await claims.locator('.pivot-detail').getByText(/Object/).waitFor();
    await clicks(mentions.locator('article').filter({hasText:second}), 'Inspect saved Mention');
    await mentions.locator('.pivot-detail').getByText(/Workshop letter/).waitFor();
    await pivot.getByLabel('Exact role').fill('Subject');
    await clicks(claims,'Apply');
    await claims.getByText(/participant · Subject · 1 on this page · Traits omitted/).waitFor();
    await clicks(pivot,'Claims');
    await clicks(pivot,'Claims');
    await claims.getByText(/participant · Subject · 1/).waitFor();
    await clicks(claims,'Any role');
    await claims.getByText('Any role · 3 on this page').waitFor();
    assert.match(await mentions.locator('.pivot-detail').textContent(),/Workshop letter/);
    await sample('open, inspect and narrow');
    await clicks(pivot,'Pin');
    await caret(flow, 0);
    const left = await pivot.evaluate(root => root.style.getPropertyValue('--tip') + root.style.left);
    await page.keyboard.type('Still ');
    await page.waitForFunction(x => {
      const root = document.querySelector('.pivot');
      return root && root.style.getPropertyValue('--tip') + root.style.left !== x;
    }, left);
    await page.keyboard.press('Meta+z');
    await caret(flow, 12);
    await page.keyboard.type('x');
    await pivot.getByText(new RegExp('live .*' + (11 + passage.length))).waitFor();
    await page.keyboard.press('Meta+z');
    assert.match(await flow.textContent(),/^New Note. Leonardo/);
    await caret(flow, 0);
    await page.keyboard.press('ArrowRight');
    await pivot.waitFor();
    assert.ok(await dirty.isVisible());
    await sample('deployed edit and Undo');
    const first = panes.first();
    await first.evaluate(pane => pane.scrollTop = 60);
    await pivot.locator('.pivot-clip').waitFor();
    await first.evaluate(pane => pane.scrollTop = pane.scrollHeight);
    await pivot.waitFor({state:'hidden'});
    await first.evaluate(pane => pane.scrollTop = 0);
    await pivot.waitFor();
    assert.equal(await pivot.getAttribute('data-property'),binding);
    await sample('clip suspend return');
    await caret(flow, 12);
    await page.keyboard.press('ArrowRight');
    await clicks(pivot,'Pin');
    await clicks(flint,'Annotations…');
    await pivot.waitFor({state:'detached'});
    await clicks(flint,'Close annotations');
    await caret(flow,12);
    await page.keyboard.press('Shift+F10');
    await choose();
    await clicks(pivot,'Pin');
    await clicks(pivot,'Mentions');
    let release, observed;
    const delayed = new Promise(resolve => { observed = resolve; });
    const gate = new Promise(resolve => { release = resolve; });
    await page.route('**/file', async route => {
      if (route.request().postDataJSON()?.op !== 'knowledge-cardex-read') return route.continue();
      const response = await route.fetch();
      observed();
      await gate;
      await route.fulfill({response}).catch(() => {});
    });
    await clicks(pivot,'Claims');
    await Promise.race([delayed, page.waitForTimeout(4500).then(() => { throw Error('Expected a pending Claim read'); })]);
    await clicks(mentions.locator('article').filter({hasText:second}), 'Locate mention');
    await pivot.waitFor({state:'detached'});
    release();
    await page.unrouteAll({behavior:'wait'});
    await flow.filter({hasText:'For Leonardo'}).waitFor();
    assert.equal(await pivot.count(),0);
    for (const index of [1,3,4]) {
      const { preparations, demands, reads } = counts[index];
      assert.deepEqual([preparations,demands,reads],[0,0,0]);
    }
    assert.equal(counts[2].preparations,1);
    assert.equal(counts[2].demands,1);
    assert.equal(counts[2].reads,7);
    assert.equal(await page.evaluate(() => getSelection().toString()),'Leonardo');
    assert.deepEqual(await file(),before);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({chrome:browser.version(),selection,binding,counts,errors},null,2));
    }
  }
} catch (error) {
  if (page) {
    console.error((await page.locator('body').innerText()).slice(-1800));
    if (process.env.PIVOT_SCREEN) await page.screenshot({path:process.env.PIVOT_SCREEN});
  }
  throw error;
} finally {
  await browser?.close();
  db?.close();
  server?.kill();
  if (!serve) await rm(base, {recursive:true,force:true});
}
