/** Exercise the shipping LER–Scry interaction and uncertain acknowledgment.
 * Glossary. [Property](../../../ontology/glossary.md#term-property) — one authored reference, independently interpreted here.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import { randomUUID } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';

const pkg = fileURLToPath(new URL('../../', import.meta.url));
const { chromium } = createRequire(path.join(pkg, '../../atlas-viewer/package.json'))('playwright-core');
const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'emergence-iib-confirm-browser-'));
const cabinet = path.join(temp, 'cabinet'), settings = path.join(temp, 'settings');
const filename = 'Historical reference.ink';
const lerTitle = process.env.INSTRUMENT_LER_NAME ?? 'LER';
const lexical = randomUUID();
const abandonRecovery = process.env.SEMANTEX_ABANDON_RECOVERY === '1';
const florence = '671ee7e7-ae1b-4a5a-9591-b40203d5108f';
const actor = { id: randomUUID(), name: 'Witness researcher', createdUtc: new Date().toISOString() };
const profile = { id: randomUUID(), actorId: actor.id, name: 'Research', preferences: {} };
const peer = { id: randomUUID(), name: 'Independent reader', createdUtc: new Date().toISOString() };
const peerProfile = { id: randomUUID(), actorId: peer.id, name: 'Peer', preferences: {} };
let browser, server;
try {
  await fs.mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  await fs.mkdir(settings);
  await fs.writeFile(path.join(settings, 'profiles.json'),
    JSON.stringify({ version: 1, selected: profile.id, actors: [actor, peer], profiles: [profile, peerProfile] }));
  const store = openCabinetKnowledge(cabinet);
  const target = store.write({ id: florence, operationId: randomUUID(), expected: null, fields: { name: 'Florence' } }).record;
  store.deliverAudit();
  store.close();

  const image = JSON.parse(await fs.readFile(new URL('../../../verification/emergence-ib/specimens/michelangelo-primary/native.ink', import.meta.url)));
  const property = image.standoff.find(row => row.type === 'mutable/entity-reference@1' && typeof row.value === 'string');
  assert.ok(property);
  image.standoff = image.standoff.filter(row => row === property || row.type !== 'mutable/entity-reference@1');
  property.value = lexical;
  const bytes = JSON.stringify(image);
  const saved = path.join(cabinet, filename);
  await fs.writeFile(saved, bytes);
  server = spawn(process.execPath, ['--experimental-strip-types', path.join(pkg, 'mutable/server.mjs'), '--cabinet', cabinet], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: settings }, stdio: ['ignore', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: server.stdout });
  const [line] = await once(lines, 'line');
  lines.close();
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1500, height: 960 } });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const writes = [];
  let loseAcknowledgment = false;
  let holdBeforeHost;
  let withheldReceipt;
  let witnessHeaders;
  await page.route('**/file', async route => {
    const request = route.request().postDataJSON();
    if (request.op !== 'knowledge-confirm-reference') return route.continue();
    writes.push(request);
    if (holdBeforeHost) {
      const barrier = holdBeforeHost;
      holdBeforeHost = undefined;
      barrier.arrived.resolve();
      await barrier.resume.promise;
    }
    if (!loseAcknowledgment) return route.continue();
    loseAcknowledgment = false;
    const response = await route.fetch();
    assert.equal(response.status(), 200, await response.text());
    withheldReceipt = await response.json();
    witnessHeaders = await route.request().allHeaders();
    await route.abort();
  });
  const panel = title => page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: new RegExp('^' + title + '$') }) });
  const launch = name => page.locator('#launcher').getByRole('button', { name, exact: true });
  const openDocument = () => panel('Flint').locator('.tree button').filter({ hasText: filename }).click();
  const ler = panel(lerTitle), scry = panel('Scry');
  const count = () => {
    const db = new Database(path.join(cabinet,'.mutable','mutable.db'), {readonly:true});
    try { return db.prepare('SELECT count(*) FROM ReferenceReconciliation').pluck().get(); }
    finally { db.close(); }
  };
  await page.goto(line.match(/http:\/\/\S+/)[0]);
  await openDocument();
  await panel('Flint').locator('.folio:visible .flow').first().waitFor();
  const replacement = JSON.stringify({
    ...image,
    standoff: image.standoff.map(row => row === property ? { ...row, id: randomUUID() } : row),
  });
  await fs.writeFile(saved, replacement);
  await launch(lerTitle).click();
  await ler.getByRole('button', { name: new RegExp('^' + lexical + ' ·') }).click();
  const reconcile = ler.getByRole('button', { name: 'Reconcile this reference' });
  const confirm = ler.getByRole('button', { name: 'Confirm interpretation' });
  const proposal = ler.locator('.mention-proposal');
  const inspect = ler.getByRole('button', { name: 'Inspect recorded interpretations' });
  await inspect.click();
  await ler.getByText(/The opened Document differs from the saved source/).waitFor();
  assert.equal(await reconcile.count(), 0);
  await fs.writeFile(saved, bytes);
  const refresh = ler.getByRole('button', { name: 'Refresh recorded interpretations' });
  await refresh.click();
  await reconcile.click();
  await proposal.getByText('Original identifier ' + lexical).waitFor();
  /** Select another acknowledged participation without touching the proposal. */
  async function selectParticipant(selected, declared) {
    const profiles = page.locator('#local-profile');
    if (!await profiles.evaluate(element => element.open)) await profiles.locator('summary').click();
    await profiles.getByLabel('Active Profile', { exact: true }).selectOption(selected.id);
    await profiles.locator('small').filter({ hasText: declared.id }).waitFor();
    await profiles.locator('summary').click();
  }
  async function chooseFlorence(declared = actor) {
    await ler.getByRole('button', { name: 'Find candidate in Scry' }).click();
    await scry.getByLabel('Scry command').fill('@Florence');
    await scry.getByRole('button', { name: 'Florence', exact: true }).click();
    await proposal.getByText(new RegExp('Locally declared Actor ' + declared.name)).waitFor();
  }
  await chooseFlorence();
  assert.equal(count(), 0);
  await ler.getByRole('button', { name: 'Dismiss interpretation' }).click();
  assert.equal(writes.length, 0);

  await reconcile.click();
  await chooseFlorence();
  const barrier = { arrived: Promise.withResolvers(), resume: Promise.withResolvers() };
  holdBeforeHost = barrier;
  await confirm.click();
  await barrier.arrived.promise;
  try {
    await selectParticipant(peerProfile, peer);
    await selectParticipant(profile, actor);
  } finally {
    barrier.resume.resolve();
  }
  await proposal.getByText(/Participation retired/).waitFor();
  assert.equal(count(), 0);
  await chooseFlorence();
  await fs.appendFile(saved, '\n');
  await confirm.click();
  await proposal.getByText(/opened Document differs|Source Document changed/).waitFor();
  assert.equal(count(), 0);
  await fs.writeFile(saved, bytes);
  loseAcknowledgment = true;
  await confirm.click();
  const retry = ler.getByRole('button', { name: 'Retry the same interpretation' });
  await retry.waitFor();
  assert.equal(count(), 1);
  assert.equal(withheldReceipt.actorGuid, actor.id);
  if (process.env.SEMANTEX_RECOVERY_ROW_CONTROLS === '1') {
    const heading = ler.getByRole('button', { name: new RegExp('^' + lexical + ' ·') });
    const filter = ler.getByLabel('Filter entities');
    await heading.press('Enter');
    await retry.waitFor({ timeout: 2500 });
    await filter.fill('hide the selected row');
    await retry.waitFor({ timeout: 2500 });
    await filter.fill('');
    await heading.press('Enter');
    await retry.waitFor({ timeout: 2500 });
  }
  await selectParticipant(peerProfile, peer);
  /** Send direct requests in this disposable Desktop session. Tests exercise
   * the host's role tickets without exposing them to any instrument or output. */
  const direct = async (data) => {
    const response = await page.request.post(new URL('/file', page.url()).href, {
      data, headers: { 'x-launch': witnessHeaders['x-launch'], 'x-session': witnessHeaders['x-session'] },
    });
    return { status: response.status(), data: await response.json() };
  };
  const prior = writes.at(-1);
  const participation = (await direct({ op: 'identity-read' })).data.participation;
  const openRole = role => direct({ op: 'knowledge-acquire', root: prior.root, role });
  const readOnly = (await openRole('reader')).data;
  const oldGrant = (await openRole('reconciler')).data;
  await direct({ op: 'knowledge-release', root: prior.root, ticket: oldGrant.ticket });
  const retryAs = (ticket, change = prior.change) => direct({ ...prior, ticket, participation, change });
  const denied = await retryAs(readOnly.ticket);
  assert.equal(denied.status, 400);
  assert.match(denied.data.error, /reconciliation capability required/);
  const withdrawn = await retryAs(oldGrant.ticket);
  assert.equal(withdrawn.status, 400);
  assert.match(withdrawn.data.error, /capability retired/);
  const changed = await retryAs(prior.ticket, { ...prior.change, expected: prior.change.expected + 1 });
  assert.equal(changed.status, 400);
  assert.match(changed.data.error, /retry differs from original/);
  const changedSource = await retryAs(prior.ticket, {
    ...prior.change, source: { ...prior.change.source, property: 'Different saved Property' },
  });
  assert.equal(changedSource.status, 400);
  assert.match(changedSource.data.error, /retry differs from original/);
  const foreign = await retryAs(prior.ticket, {
    ...prior.change, target: { ...prior.change.target, cabinet: randomUUID() },
  });
  assert.equal(foreign.status, 400);
  assert.match(foreign.data.error, /choose an Entity in this Cabinet/i);
  let committedRequest;
  if (abandonRecovery) {
    committedRequest = writes.at(-1);
    const countBeforeAbandon = writes.length;
    const notice = page.waitForEvent('dialog').then(async dialog => {
      assert.match(dialog.message(), /may already be recorded/);
      await dialog.accept();
    });
    await Promise.all([notice, ler.getByRole('button', { name: 'Abandon interpretation recovery' }).click()]);
    await retry.waitFor({ state: 'detached' });
    assert.equal(writes.length, countBeforeAbandon);
    await refresh.click();
  } else {
    await retry.click();
    await ler.getByText(/Confirmed interpretation · Florence · Actor/).waitFor();
    const recent = writes.slice(-2);
    [committedRequest] = recent;
    const recoveredRequest = recent[1];
    assert.deepEqual(committedRequest.change, recoveredRequest.change);
    assert.equal(committedRequest.origin, recoveredRequest.origin);
    assert.notEqual(committedRequest.participation, recoveredRequest.participation);
  }
  await ler.getByText(/Confirmed interpretation · Florence · Actor/).waitFor();
  assert.equal(await ler.getByRole('button', { name: /^Florence ·/ }).count(), 0);
  assert.equal(count(), 1);
  assert.equal(await fs.readFile(saved, 'utf8'), bytes);
  await fs.writeFile(saved, replacement);
  await refresh.click();
  await ler.getByText(/The opened Document differs from the saved source/).waitFor();
  assert.equal(await ler.getByText(/Confirmed interpretation · Florence · Actor/).count(), 0);
  assert.equal(await ler.getByRole('button', { name: 'Inspect Florence in CARDex' }).count(), 0);
  await fs.writeFile(saved, bytes);
  await ler.getByRole('button', { name: 'Close ' + lerTitle }).click();
  await panel('Flint').getByRole('button', { name: 'Close tab', exact: true }).click();
  await openDocument();
  await panel('Flint').locator('.folio:visible .flow').first().waitFor();
  await launch(lerTitle).click();
  await ler.getByRole('button', { name: new RegExp('^' + lexical + ' ·') }).click();
  await inspect.click();
  await ler.getByText(/Confirmed interpretation · Florence · Actor/).waitFor();

  const db = new Database(path.join(cabinet,'.mutable','mutable.db'), {readonly:true});
  try {
    const row = db.prepare('SELECT propertyId, lexical, actorGuid, targetGuid, operationGuid FROM ReferenceReconciliation').get();
    assert.deepEqual(row, { propertyId: property.id, lexical, actorGuid: actor.id, targetGuid: target.id, operationGuid: committedRequest.change.operationId });
    assert.equal(db.prepare('SELECT revision FROM Entity WHERE guid=?').pluck().get(florence), target.revision);
  } finally { db.close(); }
  const audit = new Database(path.join(cabinet, '.mutable', 'audit.db'), { readonly: true });
  try {
    const receipt = audit.prepare('SELECT actorGuid, attributes FROM AuditMutation WHERE guid=?');
    assert.equal(receipt.get(writes[0].change.operationId), undefined);
    assert.equal(receipt.get(committedRequest.change.operationId).actorGuid, actor.id);
    assert.deepEqual(JSON.parse(receipt.get(committedRequest.change.operationId).attributes).receipt.result.association, withheldReceipt);
  } finally { audit.close(); }
  await direct({ op: 'release-root', root: prior.root });
  const expiredRoot = await retryAs(prior.ticket, { ...prior.change, operationId: randomUUID() });
  assert.equal(expiredRoot.status, 400);
  assert.match(expiredRoot.data.error, /Choose an active Cabinet/);
  assert.equal(count(), 1);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ chrome: browser.version(), missingGuidStillAuthored: true, dismissedWithoutWrite: true,
    replacementBeforeFirstReadRefused: true, staleEvidenceCleared: true, staleFileRefused: true,
    retiredBeforeHostEntry: true, equivalentRetryAcrossActors: !abandonRecovery,
    abandonedRecovery: abandonRecovery, readerAndRevokedTicketRefused: true,
    substitutedRevisionSourceAndForeignTargetRefused: true, retiredActivationRefused: true, originalPropertyPreserved: true, reopened: true }, null, 2));
} finally {
  await browser?.close();
  if (server?.exitCode === null && server.signalCode === null) {
    const stopped = once(server, 'exit'); server.kill(); await stopped;
  }
  await fs.rm(temp, { recursive: true, force: true });
}
