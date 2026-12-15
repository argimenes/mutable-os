/** Follow a Flint Save into the Cabinet and open the Entity through stock
 * CARDex's exact inspection request in a fresh host activation.
 *
 * Glossary
 * [Standoff Property](../../ontology/glossary.md#concept-standoff-property) — Authored mark keyed within its Document.
 * [Publication](../../ontology/glossary.md#term-publication) — Point at which a saved generation becomes discoverable.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { build } from 'esbuild';
import { createApplicationHost } from '../desktop/host.mts';
import { createDesktopFileService } from '../mutable/cabinet-service.mjs';
import { createResourceService } from '../mutable/resources.mts';
import { createFlintFileCommands } from '../mutable/providers/flint-files.mts';
import { mediaServices } from '../media/convert.mjs';
import { cabinetKnowledgeTarget } from '../media/knowledge-reference.mjs';
import { createLocalIdentity } from '../host/local-identity.mjs';
import { localFolder } from '../host/folder.mjs';
import { openFoundation } from '../../../src/knowledge-sqlite/foundation.mjs';
import { migrate, migrations } from '../../../src/knowledge-sqlite/schema.mjs';
import { reconcile } from '../../../src/knowledge-sqlite/reconcile.mjs';
import { cardexDetails } from '../../../src/knowledge-sqlite/cardex-query.mjs';

const historicalFixture = new URL('../../../data/michelangelo-letters/1524-08-29-[d50ea8a5].json', import.meta.url);
const sharedEntity = '671ee7e7-ae1b-4a5a-9591-b40203d5108f';

/** Compare all logical source IDs and their lossless payloads with independent
 * reads of the saved file. The SQLite connection is read-only. */
function compareSourceMarks(dbPath, saved) {
  const db = new Database(dbPath, { readonly: true });
  try {
    const rows = db.prepare(`SELECT property,actorGuid,original FROM NativeStandoffProperty
      WHERE document=? ORDER BY sourceOrder`).all(saved.owner);
    assert.deepEqual(rows.map(row => row.property), saved.standoff.map(property => property.id));
    assert.deepEqual(rows.map(row => JSON.parse(row.original)), saved.standoff);
    return rows;
  } finally { db.close(); }
}

/** In the same disposable Cabinet, use the production browser to inspect an
 * Entity before opening a source tab. Stop the server and release the store. */
async function openStockCardexAfterRestart(folder, settings) {
  const { chromium } = createRequire(new URL('../../../atlas-viewer/package.json', import.meta.url))('playwright-core');
  const server = spawn(process.execPath, ['--experimental-strip-types',
    fileURLToPath(new URL('../mutable/server.mjs', import.meta.url)), '--cabinet', folder], {
    env: { ...process.env, MUTABLE_PORT: '0', MUTABLE_SETTINGS_DIR: settings },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  let browser;
  let page;
  const errors = [];
  try {
    const lines = createInterface({ input: server.stdout });
    const [line] = await once(lines, 'line');
    lines.close();
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
    page.setDefaultTimeout(10000);
    page.on('pageerror', error => errors.push(error.message));
    const received = [];
    page.on('request', request => {
      if (request.url().endsWith('/file') && request.postData()) received.push(request.postDataJSON());
    });
    await page.goto(line.match(/http:\/\/\S+/)[0]);
    await page.locator('#cabinet-label').filter({ hasText: /^Cabinet$/ }).waitFor();
    await page.locator('#launcher').getByRole('button', { name: 'Cardex', exact: true }).click();
    const cardex = page.locator('.pane').filter({ has: page.locator('.titlebar strong', { hasText: /^Cardex$/ }) });
    await cardex.getByRole('button', { name: /^Florence\b/ }).click();
    const saved = cardex.getByRole('region', { name: 'Saved mentions' });
    await saved.getByText(/Copy\.ink.*Native/).waitFor();
    await saved.getByText(/Historical Codex\.json.*Codex/).waitFor();
    assert.equal(await saved.getByText(/Native\.ink.*Native/).count(), 0);
    assert.equal(received.some(request => request.op === 'read' && request.key === 'Copy.ink'), false);
    assert.equal(received.some(request => request.op === 'knowledge-standoff-write'), false);
    console.log(JSON.stringify({ stockCardex: await saved.getByRole('listitem').allTextContents() }));
  } catch (error) {
    console.log(JSON.stringify({ browserErrors: errors, visible: (await page?.locator('body').innerText())?.slice(-1600) }));
    throw error;
  } finally {
    await browser?.close();
    if (server.exitCode === null && server.signalCode === null) {
      const done = once(server, 'exit');
      server.kill();
      await done;
    }
  }
}

test('a verified Flint Save adds the native source to CARDex after restart', async t => {
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'standoff-persistence-'));
  const folder = path.join(scratch, 'Cabinet');
  await fs.mkdir(path.join(folder, '.mutable'), { recursive: true });
  const stores = [];
  const identity = await createLocalIdentity(await localFolder(path.join(scratch, 'Settings')));
  t.after(async () => {
    for (const files of stores) files.releaseSession();
    identity.close();
    await fs.rm(scratch, { recursive: true, force: true });
  });
  const created = await identity.request({ op: 'identity-create', name: 'Reviewer', actorName: 'Fixture author' });
  const { participation } = await identity.request({ op: 'identity-select', profileId: created.profiles[0].id });
  const actor = identity.captureWrite(participation, participation).actor;
  const cabinet = randomUUID();
  const otherEntity = randomUUID();
  const dbPath = path.join(folder, '.mutable', 'mutable.db');
  const externalPath = path.join(scratch, 'External.ink');
  const oldStore = new Database(dbPath);
  const auditStore = new Database(path.join(folder, '.mutable', 'audit.db'));
  try {
    migrate(oldStore, 'mutable', { fresh: true, vaultGuid: cabinet, steps: migrations.mutable.slice(0, 16) });
    migrate(auditStore, 'audit', { fresh: true, vaultGuid: cabinet });
  } finally { auditStore.close(); oldStore.close(); }
  const graph = openFoundation({ vault: folder });
  try {
    for (const [id, name] of [[sharedEntity, 'Florence'], [otherEntity, 'Michelangelo']]) {
      graph.entities({ op: 'create', id, operationId: randomUUID(), actorGuid: actor.id,
        name, typename: 'Concept' }, () => {}, actor);
    }
    graph.deliverAudit();
  } finally { graph.close(); }

  // The production legacy extractor requires bundling its TypeScript dependencies.
  const { outputFiles } = await build({
    entryPoints: [new URL('../../../src/knowledge-sqlite/saved-projection.ts', import.meta.url).pathname],
    bundle: true, platform: 'node', format: 'esm', write: false,
  });
  const { projectSaved } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
  const historical = await fs.readFile(historicalFixture);
  const historicalName = 'Historical Codex.json';
  await fs.writeFile(path.join(folder, historicalName), historical);
  const projection = await projectSaved(historical, cabinet);
  const db = new Database(dbPath);
  try {
    db.pragma('foreign_keys = ON');
    reconcile(db, projection, { path: historicalName, contentHash: projection.contentHash }, null);
    assert.ok(cardexDetails(db, { op: 'mentions', id: sharedEntity }).rows.length);
  } finally { db.close(); }

  let failBuild = false, builds = 0;
  function newFileService() {
    const service = createDesktopFileService([
      { kind: 'cabinet', location: folder }, { kind: 'external', location: externalPath },
    ], undefined, {
      async buildSavedStandoff(bytes, authority) {
        builds++;
        if (failBuild) throw Error('Witness could not publish the saved Standoff');
        const { buildSavedStandoff } = await import('../host/saved-standoff.mjs');
        return buildSavedStandoff(bytes, authority);
      },
    });
    stores.push(service);
    return service;
  }
  let files = newFileService();
  const call = (op, body) => files({ ...body, op }, undefined, identity);
  const [choice] = await files({ op: 'choices' });
  const transport = {
    call,
    storage(root, system) {
      return {
        read: key => files({ op: system ? 'system-read' : 'read', root, key }),
        replace: (key, expected, bytes) => files({ op: system ? 'system-write' : 'replace', root, key, expected, bytes }),
      };
    },
  };
  const host = createApplicationHost();
  const resources = createResourceService(transport, mediaServices());
  resources.bindHost(host.authenticate);
  const activation = await resources.prepare(choice.id, 'open');
  resources.use(activation);
  const activeRoot = resources.knowledgeActivation.root;
  await call('knowledge-acquire', { root: activeRoot, role: 'reader' });
  let flint;
  host.register({ key: 'test/flint@1', title: 'Flint witness', start(context) { flint = context; return {}; } });
  await host.launch('test/flint@1');
  const key = 'Native.ink';
  const acquire = (filename, create = false) => resources.acquire({
    grant: flint.grant, request: { key: filename, create }, present() {},
  });
  const client = await acquire(key, true);
  const lease = client.lease;
  const editor = lease.editor(lease.first);
  editor.dispatch({ kind: 'replace', start: 0, end: editor.length, text: '😀 Florence and Michelangelo' }, editor.revision);
  for (const [id, start, end] of [[sharedEntity, 2, 17], [otherEntity, 15, 27]]) {
    lease.semantics.dispatch({ kind: 'createProperty', owner: { kind: 'document' }, type: 'mutable/entity-reference@1',
      value: cabinetKnowledgeTarget(cabinet, 'entities', id),
      ...(id === sharedEntity && { meta: { createdByActorGuid: actor.id, provenance: ['fixture'] } }),
      segments: [{ block: lease.first.id, anchor: { kind: 'range', start, end } }] }, lease.revision);
  }
  const tab = { client, busy: false };
  const commands = createFlintFileCommands({
    currentFile: () => tab, hasSelection: () => true, async openTab() {},
  }, resources.participants, { async saveLayout() {}, notice() {} }, new AbortController().signal, async () => 'Copy.ink');
  assert.equal(builds, 0, 'ordinary editing and annotation authoring did no saved index work');
  await commands.save();
  assert.equal(lease.dirty, false);
  const native = JSON.parse(await fs.readFile(path.join(folder, key), 'utf8'));
  assert.equal(native.standoff.length, 2);
  await client.release(true);
  await resources.release(activation);
  files.releaseSession();

  files = newFileService();
  const { id: root } = await files({ op: 'activate', choice: choice.id, mode: 'open' });
  const { ticket } = await call('knowledge-acquire', { root, role: 'reader' });
  const inspectEntity = recordId => call('knowledge-inspect', {
    root, ticket, cabinet, kind: 'entities', recordId, savedSources: true,
  });
  const result = await inspectEntity(sharedEntity);
  assert.equal(result.status, 'resolved');
  assert.deepEqual(await fs.readFile(path.join(folder, historicalName)), historical);
  const expected = native.standoff.find(property => property.value.id === sharedEntity).id;
  console.log(JSON.stringify({ nativeProperties: native.standoff.length, expected, cardexSavedSources: result.savedSources ?? null }));
  assert.ok(result.savedSources?.rows.some(row => row.document === native.owner && row.property === expected),
    'verified native source must reach CARDex without source residency or enrolment');
  assert.ok(result.savedSources.rows.some(row => row.document === projection.resourceId),
    'the same Entity must retain its historical indexed witness');
  assert.deepEqual(compareSourceMarks(dbPath, native).map(row => row.actorGuid), [actor.id, null]);
  const [first, second] = native.standoff;
  const block = first.segments[0].block;
  const range = (document, start, end) => call('knowledge-standoff-read', {
    root, ticket, cabinet, query: { kind: 'saved-native-range', document, block, start, end },
  });
  assert.deepEqual((await range(native.owner, 15, 16)).rows.map(row => row.property), [first.id, second.id]);
  const sql = new Database(dbPath, { readonly: true });
  try {
    const { nativeBlockRangeSql, nativeEntitySourcesSql } = await import('../../../src/knowledge-sqlite/native-standoff.mjs');
    const explain = (statement, args) => sql.prepare('EXPLAIN QUERY PLAN ' + statement).all(...args).map(row => row.detail);
    const entityPlan = explain(nativeEntitySourcesSql, [sharedEntity, 31, 0]);
    const rangePlan = explain(nativeBlockRangeSql, [native.owner, block, 16, 15, 15, 31, 0]);
    assert.match(entityPlan.join('\n'), /SEARCH p USING INDEX IX_NativeStandoff_Entity/);
    assert.match(rangePlan.join('\n'), /SEARCH NativeStandoffProperty USING INDEX IX_NativeStandoff_Block_Range/);
    console.log(JSON.stringify({ entityPlan, rangePlan, schema: sql.pragma('user_version', { simple: true }) }));
    assert.equal(sql.prepare('SELECT count(*) AS n FROM CardexStandoffMark').get().n, 0);
  } finally { sql.close(); }

  const writer = await call('knowledge-acquire', { root, role: 'standoff-writer' });
  const write = change => call('knowledge-standoff-write', {
    root, ticket: writer.ticket, cabinet, participation, origin: participation,
    change: { operationId: randomUUID(), ...change },
  });
  const binding = { key, activation: root, document: native.owner,
    token: (await call('read', { root, key })).token };
  const enrolled = await write({ kind: 'enrol', binding, property: first.id });
  const association = await write({ kind: 'associate', markId: enrolled.id, role: 'interprets',
    target: cabinetKnowledgeTarget(cabinet, 'entities', otherEntity), expected: null });

  await call('release-root', { root });
  const resumed = await resources.prepare(choice.id, 'open');
  resources.use(resumed);
  const editingRoot = resources.knowledgeActivation.root;
  await call('knowledge-acquire', { root: editingRoot, role: 'reader' });
  const reopened = await acquire(key);
  tab.client = reopened;
  const current = reopened.lease;
  assert.equal(current.owner, native.owner);
  assert.deepEqual(current.semantics.properties().map(mark => mark.value.id), [sharedEntity, otherEntity]);
  await commands.saveAs();
  const copy = JSON.parse(await fs.readFile(path.join(folder, 'Copy.ink'), 'utf8'));
  assert.notEqual(copy.owner, native.owner);
  assert.deepEqual(copy.standoff.map(mark => [mark.id, mark.segments[0].block]),
    native.standoff.map(mark => [mark.id, mark.segments[0].block]));
  assert.equal(compareSourceMarks(dbPath, copy).length, 2);

  // Adopt a verified external native image under its own owner. An extension
  // field remains present in the source property and the derived JSON.
  const external = structuredClone(native);
  external.owner = randomUUID();
  for (const relation of external.relations) relation.object.owner = external.owner;
  external.standoff = [external.standoff[1]];
  external.standoff[0].meta.extensionEvidence = { original: ['author supplied', 1] };
  await fs.writeFile(externalPath, JSON.stringify(external));
  const externalChoice = (await call('choices')).find(entry => entry.kind === 'external');
  const selection = await call('external', { choice: externalChoice.id });
  await call('adopt', { root: editingRoot, source: selection.source, key: 'Adopted.ink', bytes: selection.text });
  assert.equal(compareSourceMarks(dbPath, external).length, 1);
  assert.equal(await fs.readFile(externalPath, 'utf8'), selection.text);

  current.semantics.dispatch({ kind: 'removeProperty', property: current.semantics.handleForAuthoredId(first.id) }, current.revision);
  current.semantics.dispatch({
    kind: 'setAnchor', property: current.semantics.handleForAuthoredId(second.id),
    segment: current.semantics.properties().find(mark => mark.value.id === otherEntity).segments[0].id,
    block, anchor: { kind: 'range', start: 16, end: 27 },
  }, current.revision);
  failBuild = true;
  await commands.save();
  assert.equal(current.dirty, false);
  const updated = JSON.parse(await fs.readFile(path.join(folder, key), 'utf8'));
  assert.deepEqual(updated.standoff.map(mark => mark.id), [second.id]);
  const editingTicket = (await call('knowledge-acquire', { root: editingRoot, role: 'reader' })).ticket;
  const discover = recordId => call('knowledge-inspect', {
    root: editingRoot, ticket: editingTicket, cabinet, kind: 'entities', recordId, savedSources: true,
  });
  const incomplete = (await discover(otherEntity)).savedSources;
  assert.equal(incomplete.coverage, 'partial');
  assert.equal(incomplete.rows.some(row => row.document === native.owner), false);
  assert.equal(incomplete.rows.some(row => row.document === copy.owner), true);
  failBuild = false;
  const recovered = (await discover(otherEntity)).savedSources;
  assert.equal(recovered.coverage, 'current');
  assert.equal(recovered.rows.find(row => row.document === native.owner).startGap, 16);
  assert.equal(compareSourceMarks(dbPath, updated).length, 1);
  assert.equal(compareSourceMarks(dbPath, copy).length, 2);
  const afterWithdrawal = (await discover(sharedEntity)).savedSources;
  assert.equal(afterWithdrawal.rows.some(row => row.document === native.owner), false);
  assert.ok(afterWithdrawal.rows.some(row => row.document === projection.resourceId));
  const enrichment = await call('knowledge-standoff-read', {
    root: editingRoot, ticket: editingTicket, cabinet, query: { kind: 'record', id: enrolled.id },
  });
  assert.equal(enrichment.id, enrolled.id);
  assert.deepEqual(enrichment.associations.map(row => row.id), [association.id]);

  // Preserve a deferred multi-extent occurrence without fabricating a range.
  const retained = current.semantics.handleForAuthoredId(second.id);
  current.semantics.dispatch({ kind: 'addSegment', property: retained, block,
    anchor: { kind: 'point', at: 14, affinity: 'before' } }, current.revision);
  await commands.save();
  const multiple = JSON.parse(await fs.readFile(path.join(folder, key), 'utf8'));
  assert.equal(multiple.standoff[0].segments.length, 2);
  const rangeCoverage = await call('knowledge-standoff-read', {
    root: editingRoot, ticket: editingTicket, cabinet,
    query: { kind: 'saved-native-range', document: native.owner, block, start: 0, end: 27 },
  });
  assert.deepEqual([rangeCoverage.status, rangeCoverage.rangeOmissions, rangeCoverage.rows.length], ['partial', 1, 0]);
  assert.equal(compareSourceMarks(dbPath, multiple).length, 1);
  const multipleRef = (await discover(otherEntity)).savedSources.rows.find(row => row.document === native.owner);
  assert.equal(multipleRef.property, second.id);
  assert.equal(multipleRef.coordinate, null);

  await reopened.release(true);
  await resources.release(resumed);
  files.releaseSession();
  // Simulate an older saved file with no native index row on the disposable copy.
  const withoutCopy = new Database(dbPath);
  try {
    withoutCopy.pragma('foreign_keys = ON');
    assert.equal(withoutCopy.prepare('DELETE FROM NativeStandoffSource WHERE document = ?').run(copy.owner).changes, 1);
  } finally { withoutCopy.close(); }
  if (process.env.SPI_BROWSER === '1') {
    await openStockCardexAfterRestart(folder, path.join(scratch, 'Browser Settings'));
  } else {
    files = newFileService();
    const { id: coldRoot } = await call('activate', { choice: choice.id, mode: 'open' });
    const coldReader = await call('knowledge-acquire', { root: coldRoot, role: 'reader' });
    const rebuilt = await call('knowledge-inspect', { root: coldRoot, ticket: coldReader.ticket, cabinet,
      kind: 'entities', recordId: sharedEntity, savedSources: true });
    assert.ok(rebuilt.savedSources.rows.some(row => row.document === copy.owner && row.property === first.id));
  }
  assert.equal(compareSourceMarks(dbPath, copy).length, 2);
  const conserved = new Database(dbPath, { readonly: true });
  try {
    assert.equal(conserved.prepare('SELECT guid FROM CardexStandoffRelation WHERE guid = ?').pluck().get(association.id),
      association.id);
  } finally { conserved.close(); }
  assert.deepEqual(await fs.readFile(path.join(folder, historicalName)), historical);
  console.log(JSON.stringify({ first: native.standoff.map(mark => mark.id), copy: copy.standoff.map(mark => mark.id),
    adopted: external.standoff.map(mark => mark.id), updated: updated.standoff.map(mark => mark.id), failedCoverage: incomplete.coverage,
    recoveredCoverage: recovered.coverage, enrichmentConserved: true }));
});
