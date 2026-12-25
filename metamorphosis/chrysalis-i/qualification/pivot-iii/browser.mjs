/** Q1 only. Create one disposable letter and open it through the real Flint
 * host. --serve retains a separate new specimen for the Human Architect.
 * Glossary. [Cabinet](../../../ontology/glossary.md#concept-cabinet) is local.
 * [Trait](../../../ontology/glossary.md#concept-trait) identifies a statement.
 * [Text gaps](../../../ontology/glossary.md#term-text-gap) in this ASCII
 * letter are zero-based half-open Block scalar gaps, also UTF-16 offsets. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { createResolver, newDocument, makeBlock, relation } from '../../application/index.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { localFolder } from '../../host/folder.mjs';
import { openCabinetDirectory } from '../../host/cabinet-files.mjs';
import { createLocalIdentity } from '../../host/local-identity.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import { stageClaimEvidenceSources } from '../../host/claim-evidence-source.mjs';

const base = await mkdtemp(join(tmpdir(), 'pivot-iii-'));
const cabinet = join(base, 'Florentine correspondence');
const settings = join(base, 'settings');
const filename = 'Workshop journal.ink';
const sentence = 'At the far end of the workshop I heard Landucci describe the two painters.';
const start = sentence.indexOf('Landucci');
const quotes = ['Andrea worked with great care.', 'Both Andrea and Leonardo were meticulous.'];
const expression = 'Meticulous in their work';

/** Save the actual source before offering either excerpt to the Graph owner.
 * One short mark near the middle gives the four attached edges room to fit. */
async function saveJournal(speaker) {
  const seed = newDocument(crypto.randomUUID(), 'Florence, 12 May 1476');
  const paragraphs = [
    'An illustrative letter for the study of characterisation.',
    'The drawings arrived this morning, tied in a roll with a strip of green silk.',
    'I took them across the river before the light began to fail.',
    'On the table lay a sheet of prepared paper and a silver point.',
    'We paused beside the easel while the apprentices put the brushes away.',
    sentence, ...quotes, 'I wrote down the two accounts on separate leaves.',
    'The following morning I sent a copy to my brother in Florence.',
    'Your friend in the workshop'
  ];
  paragraphs.forEach((text, index) => {
    const id = text === sentence ? 'study' : 'line-' + index;
    seed.blocks.push(makeBlock(id, 'core/text@1', { text }));
    seed.relations.push(relation('entry-' + index, 'owned', 'content', seed.owner, seed.owner, id, index + 1));
  });
  const storage = await localFolder(cabinet);
  const document = await createResolver({ ...mediaServices(), storage }).create(filename, { seed });
  document.semantics.dispatch({ kind: 'createProperty', type: 'mutable/entity-reference@1',
    owner: { kind: 'document' }, value: speaker.target,
    segments: [{ block: 'study', anchor: { kind: 'range', start, end: start + 8 } }] }, document.revision);
  await document.save();
  document.close();
  const binding = { activation: crypto.randomUUID(), document: seed.owner, key: filename,
    token: (await storage.read(filename)).token };
  return quotes.map(quote => ({ binding, block: 'line-' + paragraphs.indexOf(quote),
    startIndex: 0, endIndex: quote.length, quote }));
}

/** Give the speaker a second incidence on the shared Trait. Distinguish
 * duplicate discovery paths from two independently evidenced statements. */
async function seedTraits() {
  await mkdir(join(cabinet, '.mutable'), { recursive: true });
  await mkdir(settings);
  const identity = await createLocalIdentity(await localFolder(settings));
  const profiles = await identity.request({ op: 'identity-create', name: 'Florentine studies', actorName: 'Journal editor' });
  await identity.request({ op: 'identity-select', profileId: profiles.profiles[0].id });
  const participation = identity.captureWrite(identity.read().participation);
  const store = openCabinetKnowledge(cabinet);
  const folder = await openCabinetDirectory(cabinet);
  try {
    const entity = (name, type = 'Person') => store.write({ id: crypto.randomUUID(), operationId: crypto.randomUUID(),
      expected: null, fields: { name, type, description: '' } }, () => {}, participation).record;
    const speaker = entity('Luca Landucci');
    const artist = entity('Andrea del Verrocchio');
    const pupil = entity('Leonardo da Vinci');
    const quality = entity('Meticulous', 'Concept');
    const party = (role, entity) => ({ id: crypto.randomUUID(), role, target: entity.target });
    const draft = () => ({ cabinet: store.cabinet, id: crypto.randomUUID(), operationId: crypto.randomUUID(), expected: null });
    const passages = await saveJournal(speaker);
    const ordinary = store.commitClaim({ ...draft(), kind: 'Event', expression: 'A visit to the workshop',
      participants: [party('AccordingTo', speaker), party('Subject', artist)], qualifiers: [] }, () => {}, participation).record;
    const traits = [];
    for (const [index, passage] of passages.entries()) {
      const participants = [party('AccordingTo', speaker), party('Subject', artist)];
      const qualifiers = [party('type-of', quality)];
      if (index === 1) {
        participants.push(party('Subject', pupil));
        qualifiers.push(party('witness', speaker));
      }
      const evidenceEdits = [{ id: crypto.randomUUID(), op: 'add', expected: null, passage }];
      const checks = await stageClaimEvidenceSources(folder, passage.binding.activation, evidenceEdits);
      const result = store.commitClaim({ ...draft(), kind: 'Trait', expression, participants, qualifiers, evidenceEdits },
        () => {}, participation, () => checks.forEach(check => check()));
      traits.push(result.record.id);
    }
    store.deliverAudit();
    return { speaker, ordinary: ordinary.id, traits, actor: participation.actor.id };
  } finally {
    store.close();
    identity.close();
  }
}

/** Locate the same glyph in viewport CSS pixels before and after refit.
 * Browser hit testing independently checks the native opening. */
async function observeOpening(flow) {
  return flow.evaluate((node, gap) => {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let text = walker.nextNode();
    while (gap >= text.length) { gap -= text.length; text = walker.nextNode(); }
    const range = document.createRange();
    range.setStart(text, gap);
    range.setEnd(text, gap + 1);
    const box = range.getBoundingClientRect();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    return { x, y, glyph: range.toString(), editable: node.isContentEditable && node.contains(document.elementFromPoint(x,y)) };
  }, start + 2);
}

/** Drive one invocation. Record only the Graph requests' operation, predicate,
 * qualified IDs and cursor presence. No tickets or launch credentials leave
 * the host. The refit interval excludes fresh user demand on either side. */
async function witnessWest(page, flint, flow, pivot, fixture) {
  const button = name => pivot.getByRole('button', { name, exact: true });
  const region = name => pivot.getByRole('region', { name, exact: true });
  const press = async (name, key) => {
    await button(name).press(key);
    assert.ok(await button(name).evaluate(node => node === document.activeElement));
  };
  const capture = async name => {
    if (process.env.PIVOT_EVIDENCE) await flint.screenshot({ path: join(process.env.PIVOT_EVIDENCE, name + '.png') });
  };
  const settle = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))));
  // Cumulative physical Graph POSTs after the heading resolved. Browser
  // activity outside Knowledge and fixture writes are excluded.
  const requests = [];
  let stage = 'disclosure';
  page.on('request', request => {
    if (request.method() !== 'POST') return;
    const { op, query, kind, recordId, cabinet } = request.postDataJSON();
    if (op?.startsWith('knowledge-')) requests.push({ stage, op, kind: query?.kind ?? kind,
      family: query?.family, entity: query?.entity?.id, role: query?.roles?.[0]?.role,
      after: query ? query.after != null : undefined, recordId, cabinet });
  });
  const bound = () => pivot.evaluate(node => ({
    property: node.dataset.property, segment: node.dataset.segment, tracking: node.dataset.tracking }));
  const binding = await bound();
  assert.ok(binding.property && binding.segment && binding.tracking === 'scalar');
  const rows = pivot.locator('[data-trait]');
  const claims = region('Claims');
  const traits = region('Traits');
  const sibling = region('Mentions');
  for (const name of ['Claims', 'Traits']) assert.equal(await button(name).getAttribute('aria-expanded'), 'false');
  await button('Mentions').click();
  await sibling.getByText(/on this page/).waitFor();
  const siblingPage = await sibling.locator('.pivot-page strong').elementHandle();
  await button('Claims').click();
  await claims.getByText(/Any role · 1 on this page/).waitFor();
  assert.deepEqual(await claims.locator('[data-claim]').evaluateAll(nodes => nodes.map(n => n.dataset.claim)), [fixture.ordinary]);
  await claims.getByLabel('Exact role').fill('AccordingTo');
  await claims.getByText('Apply', { exact: true }).click();
  await claims.getByText(/participant · AccordingTo · 1 on this page · Traits omitted/).waitFor();
  await claims.getByLabel('Exact role').fill('Subject');
  assert.equal(requests.filter(r => r.family === 'traits').length, 0);
  stage = 'traits';
  await press('Traits', 'Enter');
  await traits.getByText('2 on this page', { exact: true }).waitFor();
  assert.equal(await claims.isVisible(), false);
  assert.equal(await pivot.locator('[data-claim]').count(), 0);
  assert.deepEqual((await rows.evaluateAll(nodes => nodes.map(n => n.dataset.trait))).sort(), [...fixture.traits].sort());
  assert.equal(requests.filter(r => r.kind === 'claims' && r.op === 'knowledge-inspect').length, 0);
  const rendered = [];
  for (const [index, id] of fixture.traits.entries()) {
    const item = traits.locator('[data-trait="' + id + '"]');
    const roles = await item.locator('.pivot-trait-role').allTextContents();
    assert.ok(roles.includes('According to · Luca LanducciHere'));
    assert.ok(roles.includes('Characteristic · Meticulous'));
    assert.ok(roles.includes('Subject · Andrea del Verrocchio'));
    assert.equal(roles.includes('Subject · Leonardo da Vinci'), index === 1);
    assert.equal(roles.filter(text => text.startsWith('Subject · Luca')).length, 0);
    assert.equal(roles.filter(text => text.endsWith('Here')).length, index + 1);
    assert.equal(await item.locator('button').textContent(), expression);
    rendered.push({ id, roles });
  }
  await settle();
  assert.equal(await pivot.getAttribute('data-formation'), 'cardinal');
  const cardinal = await observeWest(pivot, flow);
  await capture('cardinal');
  stage = 'detail';
  const inspections = [];
  for (const [index, id] of fixture.traits.entries()) {
    await traits.locator('[data-trait="' + id + '"] button').click();
    const detail = traits.locator('.pivot-trait-detail');
    await detail.getByText(quotes[index], { exact: true }).waitFor();
    const text = await detail.textContent();
    assert.ok(text.includes(id) && text.includes('Recording Actor · ' + fixture.actor));
    assert.ok(text.includes('According to · Luca Landucci') && text.includes('Characteristic · Meticulous'));
    assert.equal(text.includes('Subject · Leonardo da Vinci'), index === 1);
    assert.ok(!text.includes(quotes[1 - index]));
    inspections.push({ id, quote: quotes[index], actor: fixture.actor });
    if (index === 0) await traits.getByText('Close detail').click();
  }
  assert.deepEqual(requests.filter(r => r.op === 'knowledge-inspect' && r.kind === 'claims').map(r => r.recordId), fixture.traits);
  // Keep the settled detail and its actual node while returning the scrollport
  // to the named rows for the constrained capture.
  const detailNode = await traits.locator('.pivot-trait-detail').elementHandle();
  await traits.evaluate(node => { node.scrollTop = 0; });
  await button('Traits').focus();
  stage = 'refit';
  const grip = await flint.locator(':scope > .resize').boundingBox();
  const pane = await flint.boundingBox();
  await page.mouse.move(grip.x + 8, grip.y + 8);
  await page.mouse.down();
  await page.mouse.move(grip.x + 8 + 750 - pane.width, grip.y + 8);
  await page.mouse.up();
  await settle();
  assert.equal(await pivot.getAttribute('data-formation'), 'shelf');
  const shelf = await observeWest(pivot, flow);
  assert.deepEqual(await bound(), binding);
  assert.ok(await detailNode.evaluate(node => node.isConnected));
  assert.ok(await siblingPage.evaluate(node => node.isConnected));
  assert.ok(await traits.isVisible() && await sibling.isVisible());
  await capture('shelf');
  assert.deepEqual(requests.filter(r => r.stage === 'refit'), []);
  console.log(JSON.stringify({ binding, cardinal, shelf, rendered, inspections, refitRequests: 0 }));
  stage = 'claims-return';
  await press('Claims', 'Space');
  await claims.getByText(/participant · AccordingTo · 1 on this page/).waitFor();
  assert.equal(await claims.getByLabel('Exact role').inputValue(), 'Subject');
  assert.equal(await rows.count(), 0);
  assert.equal(await detailNode.evaluate(node => node.isConnected), false);
  stage = 'reopen';
  await press('Traits', 'Enter');
  await traits.getByText('2 on this page', { exact: true }).waitFor();
  assert.equal(await traits.locator('.pivot-detail').textContent(), '');
  assert.equal(await traits.evaluate(node => node.scrollTop), 0);
  assert.deepEqual(requests.filter(r => r.family === 'traits').map(r => [r.stage, r.entity, r.after]),
    [['traits', fixture.speaker.id, false], ['reopen', fixture.speaker.id, false]]);
  assert.ok(await siblingPage.evaluate(node => node.isConnected));
  stage = 'handoff';
  await button('Open this Entity in CARDex').click();
  const card = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^cardex$/i }) });
  await card.locator('.cardex-entity-name').filter({ hasText: fixture.speaker.name }).waitFor();
  assert.ok(requests.some(r => r.stage === 'handoff' && r.op === 'knowledge-inspect' &&
    r.kind === 'entities' && r.cabinet === fixture.speaker.target.cabinet && r.recordId === fixture.speaker.id));
  assert.equal(requests.some(r => r.stage === 'handoff' && r.op === 'knowledge-inspect' && r.kind === 'claims'), false);
  await flint.locator('.titlebar strong').click();
  await button('Close').click();
  await pivot.waitFor({ state: 'detached' });
  const writes = requests.filter(r => /write|commit|confirm|standoff-refresh/.test(r.op));
  assert.deepEqual(writes, []);
  console.log(JSON.stringify({ requests, writes, dismissed: true, destination: fixture.speaker.target }));
}

/** Compare physical heading bounds, browser focus and editable glyph on
 * each side of the same resize. Client sizes exclude the edge borders. */
async function observeWest(pivot, flow) {
  const glyph = await observeOpening(flow);
  assert.ok(glyph.editable && glyph.glyph === 'n');
  const buttons = await pivot.locator('.pivot-west .pivot-heading').evaluateAll(nodes => nodes.map(node => {
    const box = node.getBoundingClientRect();
    return { name: node.textContent, left: box.left, right: box.right, width: box.width,
      fits: node.scrollWidth <= node.clientWidth && node.scrollHeight <= node.clientHeight,
      focused: node === document.activeElement, expanded: node.getAttribute('aria-expanded') };
  }));
  assert.deepEqual(buttons.map(b => b.name), ['Claims', 'Traits']);
  assert.ok(buttons.every(b => b.width > 0 && b.fits) && buttons[0].right <= buttons[1].left);
  assert.ok(buttons[1].focused && buttons[1].expanded === 'true' && buttons[0].expanded === 'false');
  return { buttons, glyph };
}

const serve = process.argv.includes('--serve');
let browser, server, page;
try {
  const fixture = await seedTraits();
  server = spawn(process.execPath, ['--experimental-strip-types', 'mutable/server.mjs', '--cabinet', cabinet],
    { env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: settings }, stdio: ['ignore','pipe','inherit'] });
  const [line] = await once(createInterface({ input: server.stdout }), 'line');
  if (serve) {
    console.log(base, line);
    await once(server, 'exit');
  } else {
    const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    page = await browser.newPage({ viewport: { width: 1480, height: 960 } });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(line.match(/http:\/\/\S+/)[0]);
    const flint = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Flint$/ }) });
    await flint.locator('.tree button').filter({ hasText: filename }).click();
    const flow = flint.locator('.folio:visible [data-block="study"] .flow');
    await flow.filter({ hasText: sentence }).waitFor();
    const first = await observeOpening(flow);
    await page.mouse.click(first.x, first.y, { button: 'right' });
    await page.getByRole('menuitem', { name: 'Unfold Pivot' }).click();
    const pivot = flint.locator('.pivot');
    await pivot.getByText(fixture.speaker.name, { exact: true }).waitFor();
    const west = await pivot.locator('.pivot-west .pivot-heading').allTextContents();
    console.log(JSON.stringify({ chrome: browser.version(), west, first }));
    assert.deepEqual(west, ['Claims', 'Traits'], 'The west bar must disclose both perspectives');
    await witnessWest(page, flint, flow, pivot, fixture);
    assert.deepEqual(errors, []);
  }
} catch (error) {
  if (page && process.env.PIVOT_SCREEN) await page.screenshot({ path: process.env.PIVOT_SCREEN });
  throw error;
} finally {
  await browser?.close();
  if (server && server.exitCode === null && !server.signalCode) {
    server.kill();
    await once(server, 'exit');
  }
  if (!serve) await rm(base, { recursive: true });
}
