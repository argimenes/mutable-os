/** Exercise CARDex recovery across ordinary Cabinet activation in Chrome.
 * The driver delays the real HTTP request before native admission or holds
 * the actual response after inspecting its committed SQLite receipt.
 *
 * Glossary
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — one durable native directory and Graph scope.
 * [Uncertain write](../../../ontology/glossary.md#term-uncertain-write) — dispatched request awaiting authoritative outcome.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { createResolver } from '../../application/index.mjs';
import { mediaServices } from '../../media/convert.mjs';
import { localFolder } from '../../host/folder.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';

const { chromium } = createRequire(new URL('../../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
const workspace = await mkdtemp(join(tmpdir(), 'cardex-receipt-browser-'));
const folders = ['A', 'B'].map(name => join(workspace, name));
const releases = [], fixtures = [];
const phase = process.env.CARDEX_RECEIPT_PHASE ?? 'both';
let server, browser, page;

/** Seed one independent native source and its exact same-label Entity control.
 * A copied local Property ID distinguishes an address from Cabinet eligibility. */
async function createCabinetFixture(folder, sharedProperty) {
  await mkdir(join(folder, '.mutable'), { recursive: true });
  const graph = openCabinetKnowledge(folder);
  let entity;
  try {
    const actor = { id: crypto.randomUUID(), name: 'Fixture author', createdUtc: new Date().toISOString() };
    entity = graph.write({ id: crypto.randomUUID(), operationId: crypto.randomUUID(), expected: null,
      fields: { name: 'Same referent label', type: 'Concept' },
    }, () => {}, { actor, check() {}, checkOrigin() {} }).record;
    graph.deliverAudit();
  } finally { graph.close(); }
  const repository = createResolver({ ...mediaServices(), storage: await localFolder(folder) });
  const document = await repository.create('Witness.ink', { text: 'A real mounted source.' });
  document.semantics.dispatch({ kind: 'createProperty', type: 'mutable/entity-reference@1',
    owner: { kind: 'document' }, value: entity.target,
    segments: [{ block: document.first.id, anchor: { kind: 'range', start: 0, end: 6 } }] }, document.revision);
  await document.save();
  document.close();
  const file = join(folder, 'Witness.ink');
  const image = JSON.parse(await readFile(file));
  if (sharedProperty) {
    image.standoff[0].id = sharedProperty;
    await writeFile(file, JSON.stringify(image));
  }
  const bytes = await readFile(file);
  return { folder, file, bytes, entity, document: image.owner, property: image.standoff[0].id,
    live: new Database(join(folder, '.mutable/mutable.db'), { readonly: true }),
    audit: new Database(join(folder, '.mutable/audit.db'), { readonly: true }) };
}

const marks = fixture => fixture.live.prepare('SELECT * FROM CardexStandoffMark ORDER BY guid').all();
const relations = fixture => fixture.live.prepare('SELECT * FROM CardexStandoffRelation ORDER BY guid').all();
const receipt = (fixture, id) => fixture.audit.prepare('SELECT actorGuid,attributes FROM AuditMutation WHERE guid=?').get(id);
const pending = (fixture, id) => fixture.live.prepare('SELECT guid FROM PendingAuditMutation WHERE guid=?').get(id);

try {
  const a = await createCabinetFixture(folders[0]);
  fixtures.push(a);
  const b = await createCabinetFixture(folders[1], a.property);
  fixtures.push(b);
  assert.equal(a.property, b.property);
  assert.notEqual(a.entity.id, b.entity.id);
  assert.notEqual(a.entity.target.cabinet, b.entity.target.cabinet);
  server = spawn(process.execPath, ['--experimental-strip-types',
    fileURLToPath(new URL('../../mutable/server.mjs', import.meta.url)),
    '--cabinet', a.folder, '--cabinet', b.folder], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: join(workspace, 'settings') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const stdout = createInterface({ input: server.stdout });
  const [line] = await once(stdout, 'line');
  stdout.close();
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1620, height: 1020 } });
  page.setDefaultTimeout(5000);
  const browserErrors = [];
  page.on('pageerror', error => browserErrors.push(error.message));
  await page.goto(line.match(/http:\/\/\S+/)[0]);

  const panel = title => page.locator('.pane').filter({
    has: page.locator('.titlebar strong', { hasText: new RegExp('^' + title + '$') }),
  }).first();
  const button = (within, name) => within.getByRole('button', { name, exact: typeof name === 'string' });
  const profile = page.locator('#local-profile');
  /** Select a real declared Actor through the ordinary local Profile control. */
  async function declareActor(name, actor) {
    await profile.locator('summary').click();
    await profile.getByLabel('New Profile name', { exact: true }).fill(name);
    await profile.getByLabel('Declared Actor name', { exact: true }).fill(actor);
    await button(profile, 'Create Profile').focus();
    await page.keyboard.press('Enter');
    await profile.getByLabel('Active Profile').selectOption({ label: name + ' · ' + actor });
    await profile.locator('summary').click();
  }
  await declareActor('Witness profile', 'Witness Actor');
  const cardex = panel('Cardex');

  /** Open the normal Ink Edition, capture the exact mark, and enrol only if absent. */
  async function openMark() {
    const flint = panel('Flint');
    const openTab = flint.locator('.tabbar').getByRole('button', { name: /Witness\.ink/ }).first();
    if (await openTab.count()) await openTab.click();
    else await flint.locator('.tree button').filter({ hasText: 'Witness.ink' }).click();
    const flow = flint.locator('.folio:visible .flow').filter({ hasText: 'A real mounted source.' });
    await flow.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('Shift+End');
    await button(page.locator('#launcher'), 'Cardex').click();
    await button(cardex, 'Standoff').click();
    await button(cardex, 'Inspect selected Ink annotation').click();
    await cardex.getByText(/^(Enrolled annotation|Annotation has no Graph enrolment\.)$/).waitFor();
    const enrol = button(cardex, 'Make available in Graph');
    if (await enrol.isEnabled()) {
      await enrol.click();
      await cardex.getByText('Annotation enrolled.', { exact: true }).waitFor();
    }
  }

  /** Initiate real Graph association using the exact target shown by the reader. */
  async function prepareAssociation(role) {
    await button(cardex, 'Add enrichment').click();
    await cardex.getByLabel('Enrichment role').fill(role);
    await cardex.getByLabel('Find Entity or Claim').fill('Same referent label');
    await button(cardex, 'Find enrichment target').click();
    await button(cardex.getByRole('group', { name: 'Graph enrichment' }), /^Same referent label/).click();
  }

  /** Delay only the next native Standoff write at the selected HTTP boundary.
   * Fetch sends the real immutable request and returns the actual host response. */
  async function installWriteBarrier(delivery, waitForRelease = true) {
    const entered = Promise.withResolvers(), release = Promise.withResolvers(), finished = Promise.withResolvers();
    releases.push(release.resolve);
    let wireRequest;
    const routeWrite = async route => {
      const request = route.request().postDataJSON();
      if (wireRequest || request.op !== 'knowledge-standoff-write') return route.fallback();
      wireRequest = route.request();
      try {
        if (delivery === 'pre-admission') {
          entered.resolve(request);
          await release.promise;
        }
        const response = await route.fetch();
        if (delivery !== 'pre-admission') {
          entered.resolve(request);
          if (waitForRelease) await release.promise;
        }
        const value = await response.json();
        if (delivery === 'lost-acknowledgement') await route.abort('connectionreset');
        else await route.fulfill({ response });
        finished.resolve({ status: response.status(), value });
      } catch (error) {
        entered.reject(error);
        finished.reject(error);
      }
    };
    await page.route('**/file', routeWrite);
    return { entered: entered.promise, release: release.resolve,
      async finish() {
        const outcome = await finished.promise;
        await page.unroute('**/file', routeWrite);
        return outcome;
      },
      async replayReceipt() {
        const { 'content-length': _length, ...headers } = await wireRequest.allHeaders();
        const response = await page.request.post(wireRequest.url(), { headers, data: wireRequest.postDataJSON() });
        return { status: response.status(), value: await response.json() };
      },
    };
  }

  async function activate(name) {
    await page.locator('#cabinet-menu').click();
    await button(panel('Cabinet'), name).click();
    await page.locator('#cabinet-label').getByText(name, { exact: true }).waitFor();
  }
  async function recoverFromStandoff(entry) {
    await button(page.locator('#launcher'), 'Cardex').click();
    if (entry === 'inverse') {
      await button(cardex, 'Entities').click();
      await cardex.getByLabel('Search records').fill(a.entity.id);
      await button(cardex, /^Same referent label/).click();
      await cardex.locator('.record-form small').getByText(a.entity.id, { exact: true }).waitFor();
      await button(cardex, 'Explore enrolled annotations').click();
    } else {
      await button(cardex, 'Standoff').click();
    }
    await cardex.getByText('Outcome unconfirmed. Retry the unchanged request.', { exact: true }).waitFor();
    const retry = await installWriteBarrier('acknowledgement', false);
    await button(cardex, 'Recover unchanged Standoff request').click();
    const request = await retry.entered;
    return { request, outcome: await retry.finish(), replayReceipt: retry.replayReceipt };
  }

  await page.locator('#cabinet-label').getByText('A', { exact: true }).waitFor();
  await openMark();
  const [aMark] = marks(a);
  assert.equal(aMark.propertyId, a.property);
  const journeys = [];
  if (phase !== 'after') {
    await prepareAssociation('refuse retired intent');
    const barrier = await installWriteBarrier('pre-admission');
    await button(cardex, 'Commit enrichment').click();
    const original = await barrier.entered;
    assert.deepEqual(relations(a), []);
    assert.equal(receipt(a, original.change.operationId), undefined);
    await activate('B');
    barrier.release();
    const refused = await barrier.finish();
    assert.ok(refused.status >= 400);
    assert.match(JSON.stringify(refused.value), /closed|expired|retired|active Cabinet/i);
    assert.deepEqual(relations(a), []);
    assert.deepEqual(relations(b), []);
    assert.equal(receipt(b, original.change.operationId), undefined);
    await openMark();
    assert.equal(await button(cardex, 'Recover unchanged Standoff request').count(), 0);
    const [bMark] = marks(b);
    assert.equal(bMark.propertyId, a.property);
    assert.notEqual(bMark.guid, aMark.guid);
    await activate('A');
    const { request, outcome } = await recoverFromStandoff('tab');
    assert.deepEqual(request.change, original.change);
    assert.equal(request.origin, original.origin);
    assert.notEqual(request.root, original.root);
    assert.notEqual(request.ticket, original.ticket);
    assert.ok(outcome.status >= 400);
    await cardex.getByText('No committed Standoff outcome was found for this request.', { exact: true }).waitFor();
    assert.equal(receipt(a, original.change.operationId), undefined);
    assert.equal(pending(a, original.change.operationId), undefined);
    assert.deepEqual(relations(a), []);
    journeys.push({ boundary: 'pre-admission', operationId: original.change.operationId,
      originalActivation: original.root, freshActivation: request.root, refused: refused.value, recovered: outcome.value });
    await openMark();
  }

  if (phase !== 'before') {
    await prepareAssociation('established in A');
    const barrier = await installWriteBarrier('acknowledgement');
    await button(cardex, 'Commit enrichment').click();
    const original = await barrier.entered;
    const [established] = relations(a);
    assert.equal(established.role, 'established in A');
    assert.equal(established.markGuid, aMark.guid);
    assert.equal(established.targetEntityGuid, a.entity.id);
    const originalReceipt = receipt(a, original.change.operationId);
    assert.equal(originalReceipt.actorGuid, established.createdByActorGuid);
    assert.equal(a.live.prepare('SELECT name FROM Actor WHERE guid=?').pluck().get(originalReceipt.actorGuid), 'Witness Actor');
    assert.equal(pending(a, original.change.operationId), undefined);
    await activate('B');
    await declareActor('Recovery profile', 'Recovery Actor');
    await openMark();
    assert.equal(await button(cardex, 'Recover unchanged Standoff request').count(), 0);
    await prepareAssociation('independent in B');
    await button(cardex, 'Commit enrichment').click();
    await cardex.getByText('Enrichment committed.', { exact: true }).waitFor();
    const [other] = relations(b);
    assert.equal(other.targetEntityGuid, b.entity.id);
    assert.equal(other.role, 'independent in B');
    assert.notEqual(other.createdByActorGuid, originalReceipt.actorGuid);
    await activate('A');
    const { request, outcome, replayReceipt } = await recoverFromStandoff('inverse');
    assert.deepEqual(request.change, original.change);
    assert.equal(request.origin, original.origin);
    assert.notEqual(request.root, original.root);
    assert.notEqual(request.ticket, original.ticket);
    assert.equal(outcome.status, 200);
    assert.equal(outcome.value.id, established.guid);
    assert.deepEqual(await replayReceipt(), outcome);
    assert.notEqual(request.participation, original.participation);
    await cardex.getByText('Original Standoff outcome confirmed.', { exact: true }).waitFor();
    barrier.release();
    assert.equal((await barrier.finish()).value.id, established.guid);
    assert.deepEqual(relations(a), [established]);
    assert.deepEqual(receipt(a, original.change.operationId), originalReceipt);
    assert.deepEqual(relations(b), [other]);
    assert.equal(receipt(b, original.change.operationId), undefined);
    journeys.push({ boundary: 'post-commit before acknowledgement', operationId: original.change.operationId,
      originalActivation: original.root, freshActivation: request.root, relation: established.guid,
      originalActor: originalReceipt.actorGuid, independentBRelation: other.guid,
      recoveryEntry: 'inverse', repeatReturnedSameReceipt: true, lateOriginalSuccessDelivered: true });

    await prepareAssociation('lost acknowledgement in the live occurrence');
    const lost = await installWriteBarrier('lost-acknowledgement', false);
    await button(cardex, 'Commit enrichment').click();
    const lostRequest = await lost.entered;
    const lostOutcome = await lost.finish();
    assert.equal(lostOutcome.status, 200);
    await cardex.getByText('Outcome unconfirmed. Retry the unchanged request.', { exact: true }).waitFor();
    await button(cardex, 'Recover unchanged Standoff request').click();
    await cardex.getByText('Original Standoff outcome confirmed.', { exact: true }).waitFor();
    assert.equal(relations(a).length, 2);
    assert.equal(receipt(a, lostRequest.change.operationId).actorGuid, other.createdByActorGuid);
    journeys.push({ boundary: 'lost acknowledgement in live occurrence', operationId: lostRequest.change.operationId,
      relation: lostOutcome.value.id, recoveredWithoutDuplication: true });

  }
  for (const fixture of fixtures) assert.deepEqual(await readFile(fixture.file), fixture.bytes);
  assert.deepEqual(browserErrors, []);
  console.log(JSON.stringify({ browser: browser.version(), equalProperty: a.property,
    targets: fixtures.map(fixture => fixture.entity.target), nativeBytesPreserved: true, journeys }, null, 2));
} catch (error) {
  if (page) console.error(await page.locator('body').innerText().catch(() => ''));
  throw error;
} finally {
  for (const release of releases) release();
  await browser?.close();
  for (const fixture of fixtures) { fixture.live.close(); fixture.audit.close(); }
  if (server && server.exitCode === null) { const closed = once(server, 'exit'); server.kill(); await closed; }
  await rm(workspace, { recursive: true, force: true });
}
