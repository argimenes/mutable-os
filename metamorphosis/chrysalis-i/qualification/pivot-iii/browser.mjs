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
