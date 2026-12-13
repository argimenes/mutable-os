/** Exercise live bindings, directional citations and Claim authorship using the
 * stock Desktop host, Chromium, and disposable native Cabinet stores.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — a separately mounted view with its own Cells.
 * [Claim](../../../ontology/glossary.md#concept-claim) — an independently authored graph statement.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { createRequire } from 'node:module';
import { mkdtemp, mkdir, readFile, writeFile, rm, rename } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { newDocument, makeBlock, relation } from '../../application/index.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const root = await mkdtemp(path.join(tmpdir(), 'mutable-semantic-realignment-'));
const cabinet = path.join(root, 'cabinet');
const packageRoot = fileURLToPath(new URL('../../', import.meta.url));
const source = newDocument(crypto.randomUUID(), 'A source with an authored mark.');
const receiving = newDocument(crypto.randomUUID(), 'The receiving edition.');
const leaf = source.blocks[1].id;
const container = crypto.randomUUID(), second = crypto.randomUUID();
source.blocks.push(makeBlock(container, 'core/container@1', { label: 'Source container' }),
  makeBlock(second, 'core/text@1', { text: 'Second leaf.' }));
source.relations = [
  relation(crypto.randomUUID(), 'owned', 'content', source.root, source.owner, container, 0),
  relation(crypto.randomUUID(), 'owned', 'content', container, source.owner, leaf, 0),
  relation(crypto.randomUUID(), 'owned', 'content', container, source.owner, second, 1),
];
source.standoff.push({
  id: crypto.randomUUID(), type: 'mutable/bold@1', owner: { kind: 'document' }, value: true, meta: {},
  segments: [{ id: crypto.randomUUID(), block: leaf, anchor: { kind: 'range', start: 0, end: 8 } }],
});

let server, browser;
const pageErrors = [], requests = [];
const report = {};
const experimental = process.env.REALIGNMENT_SEMANTEX === '1';
const growing = process.env.REALIGNMENT_BINDING_WORK === '1';
const unrelatedBlocks = growing ? Number(process.env.REALIGNMENT_UNRELATED_BLOCKS ?? 0) : 0;
const unrelatedDocuments = growing ? Number(process.env.REALIGNMENT_UNRELATED_DOCUMENTS ?? 0) : 0;
const affectedBindings = growing ? Number(process.env.REALIGNMENT_AFFECTED_BINDINGS ?? 2) : 0;
if (growing && (![0, 64].includes(unrelatedBlocks) || ![0, 4].includes(unrelatedDocuments) ||
    ![2, 8].includes(affectedBindings)))
  throw Error('Use the recorded binding-work populations.');
if (growing) source.standoff.push({
  id: crypto.randomUUID(), type: 'core/underline-red@1', owner: { kind: 'document' }, value: true, meta: {},
  segments: [{ id: crypto.randomUUID(), block: leaf, anchor: { kind: 'range', start: 1, end: 10 } }],
});

try {
  await mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  const store = openCabinetKnowledge(cabinet);
  let entity, other, linkedEntity;
  try {
    const createEntity = name => store.write({ id: crypto.randomUUID(), operationId: crypto.randomUUID(),
      expected: null, fields: { name, type: 'Concept' } }).record.id;
    entity = createEntity('A person absent from the expression');
    other = createEntity('Another named endpoint');
    linkedEntity = store.inspect('entities', entity).record.target;
    if (!experimental && !growing) source.standoff.push({
      id: crypto.randomUUID(), type: 'mutable/entity-reference@1', owner: { kind: 'document' },
      value: linkedEntity, meta: {},
      segments: [{ id: crypto.randomUUID(), block: leaf, anchor: { kind: 'range', start: 3, end: 12 } }],
    });
    if (experimental) {
      const actor = { id: crypto.randomUUID(), name: 'Fixture author', createdUtc: new Date().toISOString() };
      store.commitClaim({ cabinet: store.cabinet, id: crypto.randomUUID(), operationId: crypto.randomUUID(),
        expected: null, kind: 'Event', expression: 'A statement without the participant name',
        participants: [{ id: crypto.randomUUID(), role: 'Subject',
          target: store.inspect('entities', entity).record.target }], qualifiers: [] },
      () => {}, { actor, check() {}, checkOrigin() {} });
    }
    store.deliverAudit();
  } finally { store.close(); }
  const firstAssociation = crypto.randomUUID(), secondAssociation = crypto.randomUUID();
  const graph = path.join(cabinet, '.mutable', 'mutable.db');
  const maintenance = new Database(graph);
  try {
    const insert = maintenance.prepare('INSERT INTO Relationship(guid, typename, sourceEntityGuid, targetEntityGuid) VALUES (?, ?, ?, ?)');
    for (const id of [firstAssociation, secondAssociation]) insert.run(id, 'sibling-of', entity, other);
  } finally { maintenance.close(); }
  const saveFixture = (filename, file) => writeFile(path.join(cabinet, filename), JSON.stringify(file));
  for (let index = 0; index < unrelatedBlocks; index++) {
    const id = crypto.randomUUID();
    receiving.blocks.push(makeBlock(id, 'core/text@1', { text: 'Unrelated authored paragraph ' + index }));
    receiving.relations.push(relation(crypto.randomUUID(), 'owned', 'content', receiving.root,
      receiving.owner, id, index + 1));
  }
  await saveFixture('source.ink', source);
  await saveFixture('receiving.ink', receiving);
  for (let index = 0; index < unrelatedDocuments; index++)
    await saveFixture('unrelated-' + index + '.ink', newDocument(crypto.randomUUID(), 'Independent text ' + index));
  server = spawn(process.execPath, ['--experimental-strip-types', path.join(packageRoot, 'mutable/server.mjs'), '--cabinet', cabinet],
    { env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: path.join(root, 'settings') }, stdio: ['ignore', 'pipe', 'inherit'] });
  const stdout = createInterface({ input: server.stdout });
  const [startup] = await once(stdout, 'line');
  stdout.close();
  const url = startup.match(/http:\/\/\S+/)[0];
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  report.browser = browser.version();
  const page = await browser.newPage({ viewport: { width: 1680, height: 1000 } });
  page.setDefaultTimeout(7000);
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => {
    if (request.url().endsWith('/file') && request.postData())
      requests.push(request.postDataJSON().op);
  });
  if (experimental) await page.addInitScript(() => history.replaceState(null, '', '/?realignment=1' + location.hash));
  await page.goto(url);
  const panel = title => page.locator('.pane').filter({
    has: page.locator('.titlebar strong', { hasText: new RegExp('^' + title + '$') }),
  });
  const flint = panel('Flint').first();
  const control = (scope, name) => scope.getByRole('button', { name, exact: true });
  const openDocument = filename => flint.locator('.tree button').filter({ hasText: filename }).click();
  async function editAtStart(flow, text) {
    await flow.click();
    await page.keyboard.press('Home');
    await page.keyboard.insertText(text);
  }
  const ownFlows = () => flint.locator('.folio:visible .flow[contenteditable]:not(.block-binding-body *)');
  const borrowed = () => flint.locator('.folio:visible .block-binding-body .flow[contenteditable]');
  const saved = filename => readFile(path.join(cabinet, filename), 'utf8').then(JSON.parse);
  async function waitForSave(filename, condition) {
    for (let i = 0; i < 70; i++) {
      const file = await saved(filename);
      if (condition(file)) return file;
      await new Promise(resolve => setTimeout(resolve, 75));
    }
    throw Error('Expected native Save did not complete for ' + filename);
  }

  /** Wait for both native bytes and the presentation's acknowledged Save.
   * Close and a second Save may be refused while the first file operation is live. */
  async function saveCurrent(filename, condition) {
    await control(flint, 'Save').click();
    const written = await waitForSave(filename, condition);
    await flint.locator('.tabbar button.current').filter({ hasNotText: '•' }).waitFor();
    await page.getByText('Saved ' + filename, { exact: true }).waitFor();
    return written;
  }

  if (experimental) {
    const title = 'Claim Inquiry · Semantex';
    await control(page.locator('#launcher'), title).click();
    const lab = panel(title);
    const criteria = lab.getByRole('region', { name: 'Claim query criteria' });
    await criteria.getByLabel('Inquiry type').selectOption('semantic');
    await control(criteria, 'Add participant').click();
    const participant = criteria.getByRole('region', { name: 'participants', exact: true });
    await participant.locator('select').first().selectOption('Subject');
    await criteria.getByLabel('Find Entity or Concept').fill('A person absent');
    const selector = participant.locator('select').last();
    await selector.locator('option').filter({ hasText: 'A person absent from the expression' }).waitFor({ state: 'attached' });
    await selector.selectOption({ label: 'A person absent from the expression · ' + entity });
    await control(criteria, 'Run inquiry').click();
    await control(lab, 'A statement without the participant name').click();
    await lab.getByRole('region', { name: 'Exact statement inspection' }).getByText('Subject', { exact: false }).waitFor();
    assert.equal(requests.filter(op => op === 'knowledge-inquire-claims').length, 1);
    assert.equal(requests.filter(op => op === 'knowledge-inspect').length, 1);
    assert.deepEqual(pageErrors, []);
    report.generatedClaimInquiry = { exactReads: 2 };

    const profiles = page.locator('#local-profile');
    await profiles.locator('summary').click();
    await profiles.getByLabel('New Profile name', { exact: true }).fill('Lab researcher');
    await profiles.getByLabel('Declared Actor name', { exact: true }).fill('Lab Actor');
    await control(profiles, 'Create Profile').click();
    await profiles.getByLabel('Active Profile').selectOption({ label: 'Lab researcher · Lab Actor' });
    await profiles.locator('summary').click();
    const authorTitle = 'Claim Authoring · Semantex';
    await control(page.locator('#launcher'), authorTitle).click();
    const author = panel(authorTitle);
    await author.locator('fieldset').first().locator('select').selectOption('Trait');
    await author.getByLabel('Statement expression').fill('A lab appraisal');
    const participantSection = author.getByRole('region', { name: /^Participants/ });
    const qualifierSection = author.getByRole('region', { name: /^Qualifiers/ });
    async function setIncidence(section, role, term, target) {
      await control(section, 'Add incidence').click();
      await section.locator('select').first().selectOption(role);
      await section.getByLabel('Find Entity or Concept').fill(term);
      const choices = section.locator('select').last();
      await choices.locator('option').filter({ hasText: target }).waitFor({ state: 'attached' });
      await choices.selectOption({ label: target });
    }
    await setIncidence(participantSection, 'Subject', 'A person absent', 'A person absent from the expression · ' + entity);
    await setIncidence(qualifierSection, 'type-of', 'Another named', 'Another named endpoint · ' + other);
    await control(author, 'Commit statement').click();
    await author.getByText('committed: Claim committed.', { exact: true }).waitFor();
    await author.getByLabel('Statement expression').fill('A revised lab appraisal');
    await control(author, 'Commit statement').click();
    await author.getByText('committed: Claim committed.', { exact: true }).waitFor();
    await control(author, 'Close ' + authorTitle).click();
    const committed = new Database(graph, { readonly: true });
    try {
      const row = committed.prepare("SELECT * FROM Claim WHERE expression='A revised lab appraisal'").get();
      assert.equal(row.typename, 'Trait');
      assert.equal(row.revision, 1);
      assert.ok(row.createdByActorGuid);
    } finally { committed.close(); }
    report.generatedClaimAuthoring = { traitCreatedAndEdited: true, canonicalRevision: 1 };

    await openDocument('receiving.ink');
    const edition = ownFlows().first();
    await edition.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('Shift+End');
    const relationTitle = 'Relationship Citation · Semantex';
    await control(flint, relationTitle).click();
    const relationship = panel(relationTitle);
    const associationSearch = relationship.getByRole('region', { name: 'Find an association' });
    await associationSearch.locator('input').fill(secondAssociation);
    await control(associationSearch, 'Find associations').click();
    await control(relationship, 'sibling-of').click();
    await control(relationship, 'Capture selected passage or mark').click();
    // Hold an actual Cabinet reply after the Graph read. Cancelling the
    // captured mark must still refuse when the valid reply is delivered.
    const held = Promise.withResolvers(), release = Promise.withResolvers();
    let checked = false;
    const holdInspection = async route => {
      const request = route.request().postDataJSON();
      if (checked || request.op !== 'knowledge-inspect' || request.recordId !== secondAssociation)
        return route.fallback();
      checked = true;
      const native = await route.fetch();
      held.resolve();
      await release.promise;
      await route.fulfill({ response: native });
    };
    await page.route('**/file', holdInspection);
    try {
      await control(relationship, 'Link selected passage').click();
      await Promise.race([held.promise, relationship.getByText(/refused:|committed:/).waitFor().then(() => {
        throw Error('No delayed native association verification was observed');
      })]);
      await control(relationship, 'Cancel').click();
      release.resolve();
      await relationship.getByText(/refused: .*Selection changed/).waitFor();
      assert.deepEqual((await saved('receiving.ink')).standoff, []);
    } finally {
      release.resolve();
      await page.unroute('**/file', holdInspection);
    }
    await edition.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('Shift+End');
    await relationship.dispatchEvent('pointerdown');
    await control(relationship, 'Capture selected passage or mark').click();
    await control(relationship, 'Link selected passage').click();
    await relationship.getByText(/committed: Native citation changed/).waitFor();
    await edition.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('Shift+End');
    await associationSearch.locator('input').fill(firstAssociation);
    await control(associationSearch, 'Find associations').click();
    await control(relationship, 'sibling-of').click();
    await control(relationship, 'Capture selected passage or mark').click();
    await relationship.getByLabel('Captured mark').selectOption({ index: 1 });
    await control(relationship, 'Reassign selected mark').click();
    await relationship.getByText(/committed: Native citation changed/).waitFor();
    await control(relationship, 'Close ' + relationTitle).click();
    const reassignFile = await saveCurrent('receiving.ink', file => file.standoff.some(mark => mark.value?.id === firstAssociation));
    assert.ok(reassignFile.standoff.every(mark => mark.value?.id !== secondAssociation));
    report.generatedRelationshipCitation = { exactLink: true, exactReassignment: true, delayedGraphReplyAfterCancellationRefused: true };

    await openDocument('source.ink');
    await ownFlows().filter({ hasText: 'A source with an authored mark.' }).first().focus();
    const generated = flint.locator('details').filter({ hasText: 'Block Binding · Semantex' });
    await generated.locator('summary').click();
    await control(generated, 'Use explicitly selected source Block').click();
    await flint.locator('.tabbar button').filter({ hasText: 'receiving.ink' }).click();
    await control(generated, 'Use explicitly selected receiving position').click();
    await control(generated, 'Transclude live source').click();
    await borrowed().first().waitFor();
    const picker = generated.getByLabel('Receiving binding');
    await picker.selectOption({ index: 1 });
    await control(generated, 'Detach into independent copy').click();
    await generated.getByText(/committed: Native receiving command committed/).waitFor();
    const detached = await saveCurrent('receiving.ink', file =>
      file.standoff.some(mark => mark.type === 'mutable/bold@1'));
    assert.equal(detached.blocks.some(block => block.type === 'mutable/block-binding@1'), false);
    await control(generated, 'Duplicate independently').click();
    await saveCurrent('receiving.ink', file => file.standoff.filter(mark => mark.type === 'mutable/bold@1').length === 2);
    await control(generated, 'Transclude live source').click();
    await borrowed().first().waitFor();
    await picker.selectOption({ index: 1 });
    await control(generated, 'Unlink receiving placement only').click();
    await borrowed().first().waitFor({ state: 'detached' });
    report.generatedBlockBinding = { bind: true, detach: true, duplicate: true, unlink: true };
    assert.deepEqual(pageErrors, []);
    console.log(JSON.stringify(report, null, 2));
  } else if (growing) {
    // Hold the edit and source membership fixed while varying unrelated
    // receiving paragraphs, then vary the number of eligible occurrences.
    for (let index = 0; index < unrelatedDocuments; index++)
      await openDocument('unrelated-' + index + '.ink');
    if (unrelatedDocuments) {
      await control(flint, 'New Window').click();
      await panel('Flint').nth(1).locator('.folio:visible .flow').filter({ hasText: 'Independent text' }).waitFor();
      await flint.dispatchEvent('pointerdown');
    }
    await openDocument('source.ink');
    await ownFlows().filter({ hasText: /^A source with an authored mark\.$/ }).click();
    const bindings = flint.locator('details').filter({ hasText: 'Block binding' });
    await bindings.locator('summary').click();
    await control(bindings, 'Select source Block').click();
    await bindings.getByText('Source Block selected.', { exact: true }).waitFor();
    await openDocument('receiving.ink');
    await ownFlows().filter({ hasText: /^The receiving edition\.$/ }).waitFor();
    for (let i = 0; i < affectedBindings; i++) await control(bindings, 'Insert live binding').click();
    await borrowed().nth(affectedBindings - 1).waitFor();
    assert.equal(await borrowed().count(), affectedBindings);
    const firstBorrower = borrowed().first();
    await firstBorrower.focus();
    await page.keyboard.press('Home');
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const receiverWrites = await flint.locator('.folio:visible').evaluateHandle(folio => {
      const notes = [...folio.querySelectorAll('.flow:not(.block-binding-body *)'),
        ...[...document.querySelectorAll('.folio .flow')].filter(node => node.textContent.startsWith('Independent text '))];
      const unrelated = new Set(notes);
      const originalFrame = window.requestAnimationFrame;
      const originalRange = Range.prototype.getClientRects;
      const counts = { frameRequests: 0, frameCallbacks: 0, rangeReads: 0, unrelatedRangeReads: 0 };
      // Count native geometry reads and actual callback entries only during
      // the edit. The two drain frames bypass the instrumented request.
      window.requestAnimationFrame = callback => {
        counts.frameRequests++;
        return originalFrame.call(window, time => {
          counts.frameCallbacks++;
          callback(time);
        });
      };
      Range.prototype.getClientRects = function () {
        counts.rangeReads++;
        const node = this.startContainer;
        const flow = (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement)?.closest('.flow');
        if (unrelated.has(flow)) counts.unrelatedRangeReads++;
        return originalRange.call(this);
      };
      const events = [];
      const observer = new MutationObserver(records => events.push(...records));
      for (const node of notes)
        observer.observe(node, { subtree: true, childList: true, characterData: true, attributes: true });
      return async () => {
        await new Promise(resolve => originalFrame.call(window, () => originalFrame.call(window, resolve)));
        events.push(...observer.takeRecords());
        observer.disconnect();
        window.requestAnimationFrame = originalFrame;
        Range.prototype.getClientRects = originalRange;
        return { ...counts, unrelatedTextMutations: events.length, observedUnrelatedFlows: notes.length };
      };
    });
    const baselineRequests = requests.length;
    await page.keyboard.insertText('S ');
    await borrowed().nth(affectedBindings - 1).filter({ hasText: 'S A source' }).waitFor();
    const changedOccurrences = await borrowed().filter({ hasText: 'S A source' }).count();
    assert.equal(changedOccurrences, affectedBindings);
    assert.equal(requests.length - baselineRequests, 0);
    const work = await receiverWrites.evaluate(witness => witness());
    assert.equal(work.unrelatedTextMutations, 0);
    assert.equal(work.unrelatedRangeReads, 0);
    await receiverWrites.dispose();
    await flint.locator('.tabbar button').filter({ hasText: 'source.ink' }).click();
    const savedEdit = await saveCurrent('source.ink', file => file.blocks.some(block => block.data.text?.startsWith('S A source')));
    assert.equal(savedEdit.rev - source.rev, 1);
    await control(flint, 'Undo').click();
    await ownFlows().first().filter({ hasText: /^A source/ }).waitFor();
    await flint.locator('.tabbar button').filter({ hasText: 'receiving.ink' }).click();
    const beforeOrdinary = requests.length;
    await editAtStart(ownFlows().first(), 'Local ');
    assert.equal(await borrowed().filter({ hasText: /^A source/ }).count(), affectedBindings);
    assert.equal(requests.length, beforeOrdinary);
    await control(flint, 'Undo').click();
    await flint.locator('.folio:visible').getByRole('button', { name: 'Unlink Block', exact: true }).first().click();
    assert.equal(await borrowed().count(), affectedBindings - 1);
    await editAtStart(borrowed().first(), 'Peer ');
    // The physical Home key can land on either wrapped line. Peer propagation
    // requires the exact changed string to agree, independently of the caret gap.
    await borrowed().last().filter({ hasText: /Peer / }).waitFor();
    const survivingText = await borrowed().allTextContents();
    assert.equal(new Set(survivingText).size, 1);
    assert.ok(survivingText[0].includes('Peer '));
    console.log(JSON.stringify({ browser: browser.version(), unrelatedBlocks, unrelatedDocuments,
      additionalWindows: unrelatedDocuments ? 1 : 0, affectedBindings, changedOccurrences,
      sourceRevisions: savedEdit.rev - source.rev, typingFileRequests: 0, typingGraphRequests: 0,
      work, oneUndoRestoredSource: true, ordinaryReceivingEditRequests: 0,
      eligibleOccurrencesAfterUnlink: affectedBindings - 1 }, null, 2));
  } else {
    await openDocument('source.ink');
    await ownFlows().first().waitFor();
    const bindings = flint.locator('details').filter({ hasText: 'Block binding' });
    await bindings.locator('summary').click();
    await ownFlows().first().click();
    await control(bindings, 'Select source container').click();
    await bindings.getByText('Source container selected.', { exact: true }).waitFor();
    await openDocument('receiving.ink');
    await control(bindings, 'Insert live binding').click();
    await borrowed().nth(1).filter({ hasText: 'Second leaf.' }).waitFor();
    await control(bindings, 'Insert live binding').click();
    await borrowed().nth(3).waitFor();
    assert.equal(await borrowed().count(), 4);
    const noGraphBefore = requests.filter(op => op.startsWith('knowledge-')).length;
    const requestsBefore = requests.length;
    const unrelated = await ownFlows().first().evaluateHandle(node => {
      const changes = [];
      const observer = new MutationObserver(records => changes.push(...records));
      observer.observe(node, { subtree: true, childList: true, characterData: true, attributes: true });
      return { collect() { changes.push(...observer.takeRecords()); observer.disconnect(); return changes.length; } };
    });
    await editAtStart(borrowed().nth(0), 'Prefix ');
    await borrowed().nth(2).filter({ hasText: 'Prefix A source with an authored mark.' }).waitFor();
    assert.equal(requests.filter(op => op.startsWith('knowledge-')).length, noGraphBefore);
    assert.equal(requests.length, requestsBefore);
    assert.equal(await unrelated.evaluate(witness => witness.collect()), 0);
    await unrelated.dispose();
    assert.equal(await borrowed().nth(0).evaluate(node => [...node.querySelectorAll('span')].some(span =>
      span.textContent.includes('A source') && span.style.fontWeight === 'bold')), true);
    const receiverOnDisk = await saveCurrent('receiving.ink', file =>
      file.blocks.filter(block => block.type === 'mutable/block-binding@1').length === 2);
    const placements = receiverOnDisk.blocks.filter(block => block.type === 'mutable/block-binding@1');
    assert.notEqual(placements[0].id, placements[1].id);
    assert.deepEqual(placements.map(block => [block.data.owner, block.data.block]), [[source.owner, container], [source.owner, container]]);
    assert.ok(placements.every(block => !Object.hasOwn(block.data, 'text')));
    assert.equal(receiverOnDisk.standoff.length, 0);
    assert.equal((await saved('source.ink')).rev, source.rev);
    await flint.locator('.tabbar button').filter({ hasText: 'source.ink' }).click();
    await ownFlows().first().filter({ hasText: 'Prefix A source with an authored mark.' }).waitFor();
    await control(flint, 'Undo').click();
    await ownFlows().first().filter({ hasText: /^A source with an authored mark\.$/ }).waitFor();
    await control(flint, 'Redo').click();
    await saveCurrent('source.ink', file => file.blocks.some(block => block.data.text?.startsWith('Prefix ')));
    await control(flint, 'Close tab').click();
    await flint.locator('.tabbar button').filter({ hasText: 'source.ink' }).waitFor({ state: 'detached' });
    const sourceRead = flint.locator('.folio:visible .block-binding-body .flow[aria-readonly=true]');
    await sourceRead.nth(3).waitFor();
    const initialSourceRead = await sourceRead.first().textContent();
    await sourceRead.first().focus();
    await page.keyboard.insertText('Read-only intrusion');
    assert.equal(await sourceRead.first().textContent(), initialSourceRead);
    await editAtStart(ownFlows().first(), 'Still editable. ');
    await saveCurrent('receiving.ink', file => file.blocks.some(block => block.data.text?.startsWith('Still editable. ')));
    await flint.locator('.folio:visible').getByRole('button', { name: 'Unlink Block', exact: true }).first().click();
    assert.equal(await flint.locator('.folio:visible').getByRole('button', { name: 'Unlink Block' }).count(), 1);
    await control(flint, 'Undo').click();
    assert.equal(await flint.locator('.folio:visible').getByRole('button', { name: 'Unlink Block' }).count(), 2);
    await control(flint, 'Redo').click();
    assert.equal(await flint.locator('.folio:visible').getByRole('button', { name: 'Unlink Block' }).count(), 1);
    await control(flint, 'Undo').click();
    await saveCurrent('receiving.ink', file => placements.every(placement => file.blocks.some(block => block.id === placement.id)));
    const receiverTab = flint.locator('.tabbar button').filter({ hasText: 'receiving.ink' }).last();
    await flint.locator('.tabbar button.current').filter({ hasNotText: '•' }).waitFor();
    await rename(path.join(cabinet, 'source.ink'), path.join(cabinet, 'renamed-source.ink'));
    await page.reload();
    await openDocument('receiving.ink');
    await receiverTab.click();
    await flint.locator('.folio:visible').getByText(/^Bound Block unavailable\./).first().waitFor();
    await ownFlows().first().focus();
    await page.keyboard.press('Home');
    await page.keyboard.insertText('Unavailable Save. ');
    const coldSaved = await saveCurrent('receiving.ink', file =>
      file.blocks.some(block => block.data.text?.startsWith('Unavailable Save. ')));
    assert.deepEqual(coldSaved.blocks.filter(block => block.type === 'mutable/block-binding@1')
      .map(({ id, data }) => ({ id, data })), placements.map(({ id, data }) => ({ id, data })));
    await control(flint, '↻').click();
    await openDocument('renamed-source.ink');
    await ownFlows().first().filter({ hasText: 'Prefix A source with an authored mark.' }).waitFor();
    await receiverTab.click();
    await borrowed().nth(3).waitFor();
    report.bindings = { distinctAddresses: placements.length, sourceAndPeerUpdated: true,
      sourceUndoRedo: true, hostSaveWhileSourceClosed: true, unlinkUndoRedo: true, readAddressesAfterReopen: true,
      actualTabCloseAfterAcknowledgement: true, readWithoutSourceTab: true, deniedReadOnlyInput: true,
      savedExactBindingsWhileColdSourceUnavailable: true, resolvedAfterSourceRename: true, typingGraphRequests: 0,
      typingFileRequests: 0, unrelatedReceivingTextMutations: 0 };


    const detach = flint.locator('.folio:visible').getByRole('button', { name: 'Detach Block', exact: true });
    const readGraphEntity = () => {
      const db = new Database(graph, { readonly: true });
      try { return db.prepare('SELECT * FROM Entity WHERE guid=?').get(entity); }
      finally { db.close(); }
    };
    const entityBeforeCopy = readGraphEntity();
    await detach.first().click();
    const afterDetach = await saveCurrent('receiving.ink', file =>
      file.blocks.filter(block => block.type === 'mutable/block-binding@1').length === 1);
    const copy = afterDetach.blocks.find(block => block.data.text?.startsWith('Prefix A source'));
    assert.ok(copy && copy.id !== leaf);
    const copiedMark = afterDetach.standoff.find(mark => mark.segments.some(segment => segment.block === copy.id));
    assert.ok(copiedMark && copiedMark.id !== source.standoff[0].id);
    const copiedReference = afterDetach.standoff.find(mark => mark.type === 'mutable/entity-reference@1');
    assert.deepEqual(copiedReference.value, linkedEntity);
    assert.ok(copiedReference.segments.every(segment => segment.block === copy.id));
    await control(flint, 'Undo').click();
    await detach.nth(1).waitFor();
    await control(flint, 'Redo').click();
    const replayed = await saveCurrent('receiving.ink', file => file.blocks.some(block => block.id === copy.id));
    assert.deepEqual(replayed.standoff.find(mark => mark.id === copiedMark.id), copiedMark);

    await flint.locator('.tabbar button').filter({ hasText: 'renamed-source.ink' }).click();
    if (!(await bindings.evaluate(node => node.open))) await bindings.locator('summary').click();
    await ownFlows().first().click();
    await control(bindings, 'Select source container').click();
    await receiverTab.click();
    await control(bindings, 'Duplicate source Block').click();
    const duplicated = await saveCurrent('receiving.ink', file =>
      file.blocks.filter(block => block.data.text?.startsWith('Prefix A source')).length === 2);
    assert.notEqual(duplicated.blocks.filter(block => block.data.text?.startsWith('Prefix A source'))[0].id,
      duplicated.blocks.filter(block => block.data.text?.startsWith('Prefix A source'))[1].id);
    assert.deepEqual(duplicated.standoff.filter(mark => mark.type === 'mutable/entity-reference@1')
      .map(mark => mark.value), [linkedEntity, linkedEntity]);
    assert.deepEqual(readGraphEntity(), entityBeforeCopy);
    report.copy = { detach: true, duplicate: true, authoredStandoffRetained: true, exactRedo: true,
      exactExternalEntityPreservedAndGraphUnchanged: true };

    // Admitted Relationship reader and receiving Document writer, with another
    // canonical association that has the same endpoints, direction, and type.
    const text = ownFlows().first();
    await text.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('Shift+End');
    await control(flint, 'Relationship Citation').click();
    const citation = panel('Relationship Citation');
    await control(citation, 'Capture passage').click();
    await citation.getByLabel('Find a relationship').fill(secondAssociation);
    await control(citation, 'Search relationships').click();
    await control(citation, 'sibling-of · ' + secondAssociation).click();
    await citation.getByText('Exact association selected', { exact: true }).waitFor();
    await control(citation, 'Cite relationship').click();
    await citation.getByText('Relationship cited', { exact: true }).waitFor();
    await control(citation, 'Find citations in this edition').click();
    const witness = citation.getByRole('button', { name: /^Open citation / }).first();
    await witness.click();
    assert.match(await page.evaluate(() => getSelection()?.toString() ?? ''), /receiving edition/);
    await control(citation, 'Close Relationship Citation').click();
    const citationFile = await saveCurrent('receiving.ink', file => file.standoff.some(mark => mark.value?.id === secondAssociation));
    assert.ok(citationFile.standoff.every(mark => mark.value?.id !== firstAssociation));
    await control(flint, 'Undo').click();
    await saveCurrent('receiving.ink', file => file.standoff.every(mark => mark.value?.id !== secondAssociation));
    await control(flint, 'Redo').click();
    await saveCurrent('receiving.ink', file => file.standoff.some(mark => mark.value?.id === secondAssociation));
    await control(flint, 'Relationship Citation').click();
    await citation.getByLabel('Find a relationship').fill(firstAssociation);
    await control(citation, 'Search relationships').click();
    await control(citation, 'sibling-of · ' + firstAssociation).click();
    await control(citation, 'Find citations in this edition').click();
    await citation.getByText('No current citations in this edition', { exact: true }).waitFor();
    await text.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('Shift+End');
    await control(citation, 'Capture passage').click();
    await control(citation, 'Clear capture').click();
    await control(citation, 'Reassign relationship mark').click();
    await citation.getByText('Select an association and capture an editable passage.', { exact: true }).waitFor();
    await control(citation, 'Capture passage').click();
    await citation.locator('select').selectOption({ index: 0 });
    await control(citation, 'Reassign relationship mark').click();
    await citation.getByText('Relationship citation reassigned', { exact: true }).waitFor();
    await control(citation, 'Find citations in this edition').click();
    await citation.getByRole('button', { name: /^Open citation / }).click();
    const reassigned = await saveCurrent('receiving.ink', file => file.standoff.some(mark => mark.value?.id === firstAssociation));
    assert.equal(reassigned.standoff.find(mark => mark.value?.id === firstAssociation).id,
      citationFile.standoff.find(mark => mark.value?.id === secondAssociation).id);
    await control(citation, 'Close Relationship Citation').click();
    await control(flint, 'Undo').click(); // Revert reassignment, then withdraw the authored citation.
    await control(flint, 'Undo').click();
    await saveCurrent('receiving.ink', file => file.standoff.every(mark => mark.type !== 'mutable/relationship-reference@1'));
    await control(flint, 'Relationship Citation').click();
    await citation.getByLabel('Find a relationship').fill(secondAssociation);
    await control(citation, 'Search relationships').click();
    await control(citation, 'sibling-of · ' + secondAssociation).click();
    await control(citation, 'Find citations in this edition').click();
    await citation.getByText('No current citations in this edition', { exact: true }).waitFor();
    await control(citation, 'Close Relationship Citation').click();
    report.citation = { nativeSave: true, undoRedo: true, navigateExactAuthoredWitness: true,
      distinctIdenticalEndpointControl: true, cancellation: true, sameMarkReassigned: true,
      withdrawnWitnessExcludedOnRequery: true };

    // Exercise the stock Profile, CARDex writer and scoped passage cooperation.
    const profiles = page.locator('#local-profile');
    await profiles.locator('summary').click();
    await profiles.getByLabel('New Profile name', { exact: true }).fill('Researcher');
    await profiles.getByLabel('Declared Actor name', { exact: true }).fill('Scholar');
    await control(profiles, 'Create Profile').click();
    await profiles.getByLabel('Active Profile').selectOption({ label: 'Researcher · Scholar' });
    await profiles.locator('summary').click();
    await page.locator('#launcher').getByRole('button', { name: 'Cardex', exact: true }).click();
    const cardex = panel('Cardex');
    await control(cardex, 'Claims').click();
    await control(cardex, 'New Claim').click();
    await cardex.getByLabel('Claim expression').fill('An unattributed graph-first statement');
    const draft = cardex.locator('.record-form');
    await control(draft, 'Add Participant').click();
    await draft.getByLabel('Participant role').fill('Subject');
    await draft.getByLabel('Participant Entity').fill('A person absent');
    await control(draft, 'Find Entity').click();
    await control(draft, 'A person absent from the expression').click();
    await control(cardex, 'Commit Claim').click();
    await cardex.getByText('Claim committed', { exact: true }).waitFor();
    const inquiry = cardex.getByRole('region', { name: 'Qualified Claim inquiry' });
    await control(inquiry, 'Add Participant').click();
    await inquiry.getByLabel('Participant role').fill('Subject');
    await inquiry.getByLabel('Participant Entity').fill('A person absent');
    await control(inquiry, 'Find Entity').click();
    await control(inquiry, 'A person absent from the expression').click();
    await control(inquiry, 'Run inquiry').click();
    await control(inquiry, 'An unattributed graph-first statement').waitFor();
    await text.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('Shift+End');
    await control(cardex, 'Draft Claim from passage').click();
    const fromPassage = draft.getByLabel('Claim expression');
    await fromPassage.waitFor();
    assert.match(await fromPassage.inputValue(), /receiving edition/);
    await fromPassage.fill('A distinct statement originating in the selected passage');
    await control(draft, 'Attach saved passage as evidence').click();
    await draft.getByRole('button', { name: 'Discard captured evidence' }).waitFor();
    await control(draft, 'Commit Claim').click();
    await draft.getByText('Claim committed in the Graph.', { exact: true }).waitFor();
    await control(draft, 'Cite committed Claim in captured passage').click();
    await cardex.getByText('Claim cited in the Document. Save to persist the citation.', { exact: true }).waitFor();
    await control(cardex, 'Close Cardex').click();
    const passageFile = await saveCurrent('receiving.ink', file =>
      file.standoff.some(mark => mark.type === 'mutable/claim-reference@1'));
    const passageClaim = passageFile.standoff.find(mark => mark.type === 'mutable/claim-reference@1');
    await control(flint, 'Undo').click();
    await saveCurrent('receiving.ink', file => file.standoff.every(mark => mark.id !== passageClaim.id));
    const independentRead = new Database(graph, { readonly: true });
    const evidenceForClaim = () => independentRead.prepare(
      'SELECT guid, excerpt, coordinate, revision, createdByActorGuid FROM ClaimEvidence WHERE claimGuid=?',
    ).all(passageClaim.value.id);
    try {
      const persisted = independentRead.prepare('SELECT expression FROM Claim WHERE guid=?').get(passageClaim.value.id);
      assert.equal(persisted.expression, 'A distinct statement originating in the selected passage');
      const [evidence] = evidenceForClaim();
      assert.match(evidence.excerpt, /receiving edition/);
      assert.equal(evidence.coordinate, 'utf16');
      await page.locator('#launcher').getByRole('button', { name: 'Cardex', exact: true }).click();
      await control(cardex, 'Claims').click();
      const title = 'A distinct statement originating in the selected passage';
      await cardex.getByLabel('Search records').fill(title);
      await control(cardex, title).click();
      await control(cardex, 'Edit Claim').click();
      await draft.getByLabel('Claim expression').fill(title + ' revised');
      await control(draft, 'Commit Claim').click();
      await cardex.getByText('Claim committed', { exact: true }).waitFor();
      assert.deepEqual(evidenceForClaim(), [evidence]);

      await text.focus();
      await page.keyboard.press('Home');
      await page.keyboard.press('Shift+End');
      await control(cardex, 'Edit Claim').click();
      await control(draft, 'Replace evidence with saved passage').click();
      await control(draft, 'Keep original evidence').click();
      assert.deepEqual(evidenceForClaim(), [evidence]);
      await control(draft, 'Replace evidence with saved passage').click();
      await control(draft, 'Commit Claim').click();
      await control(cardex, 'Edit Claim').waitFor();
      const [revised] = evidenceForClaim();
      assert.equal(revised.guid, evidence.guid);
      assert.equal(revised.createdByActorGuid, evidence.createdByActorGuid);
      assert.equal(revised.revision, evidence.revision + 1);

      await control(cardex, 'Edit Claim').click();
      await control(draft, 'Withdraw evidence').click();
      await control(draft, 'Commit Claim').click();
      await control(cardex, 'Edit Claim').waitFor();
      assert.deepEqual(evidenceForClaim(), []);
      assert.equal(independentRead.prepare('SELECT expression FROM Claim WHERE guid=?').get(passageClaim.value.id).expression, title + ' revised');

      const commonTrait = 'A shared description with distinct contexts';
      for (const [contextTerm, contextName] of [
        ['A person absent', 'A person absent from the expression'],
        ['Another named', 'Another named endpoint'],
      ]) {
        await control(cardex, 'New Claim').click();
        await draft.getByLabel('Claim kind').fill('Trait');
        await draft.getByLabel('Claim expression').fill(commonTrait);
        await control(draft, 'Add Participant').click();
        await draft.getByLabel('Participant role').fill('Subject');
        await draft.getByLabel('Participant Entity').fill('A person absent');
        await control(draft, 'Find Entity').first().click();
        await control(draft, 'A person absent from the expression').click();
        await control(draft, 'Add Qualifier').click();
        await draft.getByLabel('Qualifier role').first().fill('type-of');
        await draft.getByLabel('Qualifier Entity').first().fill('Another named');
        await control(draft, 'Find Entity').nth(1).click();
        await control(draft, 'Another named endpoint').click();
        await control(draft, 'Add Qualifier').click();
        await draft.getByLabel('Qualifier role').last().fill('context');
        await draft.getByLabel('Qualifier Entity').last().fill(contextTerm);
        await control(draft, 'Find Entity').last().click();
        await control(draft, contextName).click();
        await control(draft, 'Commit Claim').click();
        await control(cardex, 'Edit Claim').waitFor();
      }
      const traits = independentRead.prepare(`
        SELECT c.guid, c.createdByActorGuid, q.entityGuid AS context
        FROM Claim c JOIN ClaimQualifier q ON q.claimGuid = c.guid
        WHERE c.expression = ? AND c.typename = 'Trait' AND q.role = 'context'
      `).all(commonTrait);
      assert.equal(new Set(traits.map(row => row.guid)).size, 2);
      assert.deepEqual(new Set(traits.map(row => row.context)), new Set([entity, other]));
      assert.ok(traits.every(row => row.createdByActorGuid));
      await control(cardex, 'Close Cardex').click();
    } finally { independentRead.close(); }
    report.claim = { graphFirst: true, roleInquiry: true, passageAuthorship: true, optionalSavedEvidence: true,
      lastCitationRemovedWithoutErasingClaim: true, plainEditPreservedEvidence: true,
      evidenceCancellation: true, persistedEvidenceRevision: true, selectedEvidenceWithdrawal: true,
      sameLabelTraitsWithIndependentContexts: true };
    await control(flint, 'New Window').click();
    const peerWindow = panel('Flint').nth(1);
    await peerWindow.locator('.folio:visible .flow[contenteditable]').first().waitFor();
    const shared = page.locator('.pane .folio:visible .flow[contenteditable]').filter({ hasText: 'Still editable.' });
    assert.equal(await shared.count(), 2);
    const beforeIndependentEdit = requests.filter(op => op.startsWith('knowledge-')).length;
    await editAtStart(peerWindow.locator('.folio:visible .flow[contenteditable]').first(), 'Independent view. ');
    await flint.locator('.folio:visible .flow[contenteditable]').filter({ hasText: 'Independent view.' }).first().waitFor();
    assert.equal(requests.filter(op => op.startsWith('knowledge-')).length, beforeIndependentEdit);
    report.independentViews = { windows: 2, sharedDocumentEdit: true, typingGraphRequests: 0 };
    assert.deepEqual(pageErrors, []);
    console.log(JSON.stringify(report, null, 2));
  }
} catch (error) {
  console.error(JSON.stringify(report, null, 2), pageErrors);
  if (browser) console.error(await browser.contexts()[0]?.pages()[0]?.locator('body').innerText().catch(() => ''));
  throw error;
} finally {
  await browser?.close();
  if (server && server.exitCode === null) { const exited = once(server, 'exit'); server.kill(); await exited; }
  await rm(root, { recursive: true, force: true, maxRetries: 6, retryDelay: 100 });
}
