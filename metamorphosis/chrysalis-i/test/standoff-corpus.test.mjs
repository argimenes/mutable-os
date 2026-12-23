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
import { createServer } from 'node:http';
import { setTimeout as wait } from 'node:timers/promises';
import { createInterface } from 'node:readline';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { build } from 'esbuild';
import { createApplicationHost } from '../desktop/host.mts';
import { createDesktopFileService } from '../mutable/cabinet-service.mjs';
import { createResourceService } from '../mutable/resources.mts';
import { createFlintFileCommands } from '../mutable/providers/flint-files.mts';
import { newDocument, makeBlock, relation } from '../application/public.mts';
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
      WHERE document=? ORDER BY property COLLATE BINARY`).all(saved.owner);
    const indexed = new Map(rows.map(row => [row.property, row]));
    assert.equal(indexed.size, saved.standoff.length);
    for (const mark of saved.standoff) assert.deepEqual(JSON.parse(indexed.get(mark.id).original), mark);
    return saved.standoff.map(mark => indexed.get(mark.id));
  } finally { db.close(); }
}

/** Wait for ordinary background readiness without issuing an explicit retry. */
async function observeEventually(read, accept) {
  let result;
  const until = performance.now() + 10000;
  do {
    result = await read();
    if (accept(result)) return result;
    await wait(20);
  } while (performance.now() < until);
  assert.fail('Background readiness was not established: ' + JSON.stringify(result).slice(0, 800));
}

/** Sample local HTTP response time for the same read-only Graph dispatch while
 * the sparse witness runs. The listener and its samples die with the fixture. */
async function sampleGraphWhileWorking(read, work) {
  const listener = createServer(async (_, response) => {
    try { await read(); response.end('read'); }
    catch { response.statusCode = 500; response.end(); }
  });
  listener.listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const url = 'http://127.0.0.1:' + listener.address().port;
  const samples = [];
  let active = true;
  const probe = (async () => {
    do {
      const started = performance.now();
      const response = await fetch(url);
      assert.equal(await response.text(), 'read');
      samples.push(performance.now() - started);
      if (active) await wait(5);
    } while (active);
  })();
  try {
    const value = await work();
    active = false;
    await probe;
    return { ...value, httpSamples: samples.length, httpMaxMs: Math.max(...samples) };
  } finally {
    active = false;
    await probe.catch(() => {});
    listener.close();
  }
}

/** Run just the existing Cabinet dispatch in a disposable process. Once its file
 * receipt crosses the pipe, kill the process with native publication held. */
async function interruptAcknowledgedSave(folder, key, expected, image) {
  const entry = new URL('../mutable/cabinet-service.mjs', import.meta.url).href;
  const script = `
    import { createDesktopFileService } from ${JSON.stringify(entry)};
    const chunks = [];
    for await (const bytes of process.stdin) chunks.push(bytes);
    const request = JSON.parse(Buffer.concat(chunks));
    const files = createDesktopFileService([{ kind: 'cabinet', location: request.folder }], undefined, {
      beforeNativeCommit: () => new Promise(() => {}),
    });
    const [choice] = await files({ op: 'choices' });
    const { id: root } = await files({ op: 'activate', choice: choice.id, mode: 'open' });
    const receipt = await files({ op: 'replace', root, key: request.key, expected: request.expected, bytes: request.bytes });
    console.log(JSON.stringify(receipt));
    process.stdin.pause();
    setInterval(() => {}, 1000);
  `;
  const child = spawn(process.execPath, ['--experimental-strip-types', '--input-type=module', '--eval', script],
    { stdio: ['pipe', 'pipe', 'inherit'] });
  const closed = once(child, 'exit');
  const output = createInterface({ input: child.stdout });
  child.stdin.end(JSON.stringify({ folder, key, expected, bytes: JSON.stringify(image) }));
  try {
    const [line] = await Promise.race([once(output, 'line'), closed.then(() => { throw Error('Save child exited early'); })]);
    return JSON.parse(line);
  } finally {
    output.close();
    child.kill('SIGKILL');
    await closed;
  }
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
  const unmentionedEntity = randomUUID();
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
    for (const [id, name] of [[sharedEntity, 'Florence'], [otherEntity, 'Michelangelo'], [unmentionedEntity, 'No occurrences']]) {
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
  const events = [];
  let blockCommit, fileStage, deferIntentCleanup;
  function newFileService() {
    const service = createDesktopFileService([
      { kind: 'cabinet', location: folder }, { kind: 'external', location: externalPath },
    ], undefined, {
      observeNativeIndex(event) {
        events.push(event);
        if (event.stage === 'preparation') builds++;
      },
      nativeFileStage: (stage, key) => fileStage?.(stage, key),
      beforeNativeCleanup: attempt => deferIntentCleanup?.(attempt),
      async beforeNativeCommit(attempt) {
        if (attempt.key === 'Native.ink' && failBuild) throw Error('Witness withheld index publication');
        if (blockCommit && attempt.key === 'Native.ink') await blockCommit(attempt);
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
  const indexReady = (root, owner, token) => observeEventually(
    () => call('saved-block', { root, ref: { owner, id: 'text' }, expectedToken: token }),
    result => result.edition.status === 'current',
  );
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
  const smallStart = performance.now();
  await commands.save();
  const smallReceiptMs = performance.now() - smallStart;
  assert.equal(lease.dirty, false);
  const native = JSON.parse(await fs.readFile(path.join(folder, key), 'utf8'));
  assert.equal(native.standoff.length, 2);
  await indexReady(activeRoot, native.owner);
  await observeEventually(() => fs.readdir(path.join(folder, '.mutable/native-index-pending')), entries => !entries.length);
  console.log(JSON.stringify({ scenario: 'small', receiptMs: smallReceiptMs,
    readyMs: performance.now() - smallStart, stages: events.slice() }));
  await client.release(true);
  await resources.release(activation);
  files.releaseSession();

  files = newFileService();
  const { id: root } = await files({ op: 'activate', choice: choice.id, mode: 'open' });
  const { ticket } = await call('knowledge-acquire', { root, role: 'reader' });
  const inspectEntity = recordId => call('knowledge-inspect', {
    root, ticket, cabinet, kind: 'entities', recordId, savedSources: true,
  });
  const coldStart = events.length;
  const result = await inspectEntity(sharedEntity);
  const descriptor = await call('saved-block', { root, ref: { owner: native.owner, id: native.root } });
  const fragment = await call('saved-block', { root, ref: { owner: native.owner, id: native.standoff[0].segments[0].block },
    annotated: true, interval: { start: 2, end: 10 } });
  assert.equal(descriptor.block.type, 'core/document@1');
  assert.equal('text' in descriptor.block, false);
  assert.equal(fragment.block.text, 'Florence');
  assert.equal(events.length, coldStart, 'ordinary reopened queries did no preparation, recovery or enumeration');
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
  await indexReady(editingRoot, copy.owner);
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
  await indexReady(editingRoot, external.owner);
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
  const recovered = (await observeEventually(() => discover(otherEntity), result => result.savedSources.coverage === 'current')).savedSources;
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
  await indexReady(editingRoot, native.owner);
  const rangeCoverage = await call('knowledge-standoff-read', {
    root: editingRoot, ticket: editingTicket, cabinet,
    query: { kind: 'saved-native-range', document: native.owner, block, start: 0, end: 27 },
  });
  assert.deepEqual([rangeCoverage.status, rangeCoverage.rangeOmissions, rangeCoverage.rows.length], ['partial', 1, 0]);
  assert.equal(compareSourceMarks(dbPath, multiple).length, 1);
  const multipleRef = (await discover(otherEntity)).savedSources.rows.find(row => row.document === native.owner);
  assert.equal(multipleRef.property, second.id);
  assert.equal(multipleRef.coordinate, null);

  // The same disposable Cabinet supplies the anthology-scale sparse-edit witness.
  const large = newDocument('native-index-anthology', '');
  large.blocks.push(...Array.from({ length: 1198 }, (_, index) =>
    makeBlock(`chapter-${index}`, 'core/text@1', {
      text: `Chapter ${index} · Firenze and the Archivio. ` +
        'A letter recorded in Florence, with the original emphases retained. '.repeat(37 + index % 5),
    })));
  large.relations.push(...large.blocks.slice(2).map((block, index) =>
    relation(`rel-${block.id}`, 'owned', 'content', large.root, large.owner, block.id, index + 1)));
  large.standoff.push({ id: 'unchanged-mark', type: 'mutable/entity-reference@1', meta: {},
    value: cabinetKnowledgeTarget(cabinet, 'entities', sharedEntity),
    segments: [{ id: 'range-B', block: 'chapter-1100', anchor: { kind: 'range', start: 0, end: 7 } }] });
  const largeBytes = JSON.stringify(large);
  const largeStart = performance.now();
  const largeReceipt = await call('replace', { root: editingRoot, key: 'Anthology.ink', bytes: largeBytes, expected: null });
  const largeAckMs = performance.now() - largeStart;
  await indexReady(editingRoot, large.owner, largeReceipt.token);
  const largeReadyMs = performance.now() - largeStart;
  const comparison = new Database(dbPath);
  const unaffected = () => ({
    block: comparison.prepare("SELECT * FROM NativeBlock WHERE document=? AND block='chapter-1100'").get(large.owner),
    mark: comparison.prepare("SELECT * FROM NativeStandoffProperty WHERE document=? AND property='unchanged-mark'").get(large.owner),
  });
  try {
    const before = unaffected();
    large.rev++;
    large.blocks.find(block => block.id === 'chapter-0').data.text += ' Final note.';
    large.standoff.unshift({ id: 'new-mark-A', type: 'mutable/entity-reference@1', meta: {},
      value: cabinetKnowledgeTarget(cabinet, 'entities', otherEntity),
      segments: [{ id: 'range-A', block: 'chapter-0', anchor: { kind: 'range', start: 0, end: 7 } }] });
    const start = performance.now();
    const eventStart = events.length;
    const response = await sampleGraphWhileWorking(async () =>
      assert.equal((await discover(sharedEntity)).status, 'resolved'), async () => {
      const sparse = await call('replace', { root: editingRoot, key: 'Anthology.ink',
        bytes: JSON.stringify(large), expected: largeReceipt.token });
      const sparseAckMs = performance.now() - start;
      await indexReady(editingRoot, large.owner, sparse.token);
      return { sparseAckMs, sparseReadyMs: performance.now() - start };
    });
    assert.deepEqual(unaffected(), before);
    const stages = events.slice(eventStart);
    const delta = stages.find(event => event.stage === 'publication');
    assert.deepEqual(delta.changedBlocks, ['chapter-0']);
    assert.equal(delta.markWrites, 1);
    assert.equal(delta.ftsWrites, 2);
    assert.equal(stages.some(event => event.stage === 'file-recovery'), false);
    const hit = comparison.prepare(`SELECT b.block FROM NativeBlockSearch s JOIN NativeBlock b ON b.id=s.rowid
      WHERE NativeBlockSearch MATCH 'Archivio' AND b.document=? AND b.block='chapter-1100'`).get(large.owner);
    assert.equal(hit.block, 'chapter-1100');
    console.log(JSON.stringify({ scenario: 'sparse', blocks: large.blocks.length, wireBytes: Buffer.byteLength(largeBytes),
      largeAckMs, largeReadyMs, ...response,
      heapBytes: process.memoryUsage().heapUsed, delta, stages }));
  } finally { comparison.close(); }

  // A valid native destination remains writable when its private intent area is
  // unavailable. Hold publication until the real Flint checkpoint has advanced.
  const intentDir = path.join(folder, '.mutable/native-index-pending');
  await observeEventually(() => fs.readdir(intentDir), entries => !entries.length);
  const intentBackup = intentDir + '-witness';
  await fs.rename(intentDir, intentBackup);
  await fs.writeFile(intentDir, 'This is deliberately not a directory.');
  let entered, release;
  const gate = new Promise(resolve => { release = resolve; });
  const staged = new Promise(resolve => { entered = resolve; });
  blockCommit = async attempt => { entered(attempt); await gate; };
  const priorToken = current.captureForDerivation().token;
  const live = current.editor(current.first);
  live.dispatch({ kind: 'replace', start: live.length, end: live.length, text: ' intact.' }, live.revision);
  const failedIntentStart = performance.now();
  let enteredAck, releaseAck;
  const atAck = new Promise(resolve => { enteredAck = resolve; });
  const heldAck = new Promise(resolve => { releaseAck = resolve; });
  fileStage = async (stage, filename) => {
    if (stage === 'ack' && filename === key) { enteredAck(); await heldAck; }
  };
  try {
    const saving = commands.save();
    await atAck;
    live.dispatch({ kind: 'replace', start: live.length, end: live.length, text: ' later edit.' }, live.revision);
    releaseAck();
    await saving;
    const actual = await fs.readFile(path.join(folder, key), 'utf8');
    const checkpoint = current.captureForDerivation().token;
    assert.notEqual(checkpoint, priorToken);
    assert.equal((await import('node:crypto')).createHash('sha256').update(actual).digest('hex'), checkpoint);
    assert.equal(current.dirty, true);
    assert.match(actual, /intact\./);
    assert.equal(actual.includes('later edit'), false);
    assert.equal((await staged).durable, false);
    const empty = (await discover(unmentionedEntity)).savedSources;
    assert.deepEqual([empty.coverage, empty.rows.length], ['partial', 0]);
    const linkedEmpty=await call('knowledge-saved-linked-text',{root:editingRoot,ticket:editingTicket,cabinet,query:{kind:'search',term:'unmentioned',exact:true}});
    assert.equal(linkedEmpty.coverage.state,'partial');assert.equal(linkedEmpty.groups.length,0);
    assert.equal((await call('saved-block', { root: editingRoot, ref: { owner: native.owner, id: block },
      expectedToken: checkpoint })).block, undefined);
    await fs.unlink(intentDir);
    await fs.rename(intentBackup, intentDir);
    release();
    await indexReady(editingRoot, native.owner, checkpoint);
    console.log(JSON.stringify({ scenario: 'failed-intent', token: checkpoint, readyMs: performance.now() - failedIntentStart,
      emptyCoverage: empty.coverage, authoredBytes: Buffer.byteLength(actual) }));
  } finally {
    release();
    releaseAck();
    fileStage = undefined;
    blockCommit = undefined;
  }

  // Step the Cabinet's retry clock while retaining real file, SQLite and worker
  // work. The source's first wake settles before the derivative can retry.
  await observeEventually(() => fs.readdir(intentDir), entries => !entries.length);
  const sourceBeforeOutage = await fs.readFile(path.join(folder, key), 'utf8');
  const from = current.captureForDerivation();
  const derivativeKey = 'During index outage.ink';
  const parkedDatabase = dbPath + '-witness';
  const outageEvents = events.length;
  const pathsAtStage = stage => events.slice(outageEvents).filter(event => event.stage === stage).map(event => event.key);
  const retryCadenceMs = 1000;
  const staggerMs = 250;
  const clockStart = Date.now();
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: clockStart });
  let loadResult, derivationResult;
  try {
    await fs.rename(dbPath, parkedDatabase);
    try {
      const unavailable = await call('knowledge-status', { root: editingRoot });
      loadResult = await call('read', { root: editingRoot, key });
      await observeEventually(() => pathsAtStage('deferred'), keys => keys.includes(key));
      assert.equal(Date.now() - clockStart, 0);
      t.mock.timers.tick(staggerMs);
      derivationResult = await call('save-as', { root: editingRoot, key: derivativeKey, from });
      await observeEventually(() => pathsAtStage('deferred'), keys => keys.includes(derivativeKey));
      assert.equal(Date.now() - clockStart, staggerMs);
      const refusals = events.slice(outageEvents).filter(event => event.stage === 'deferred');
      assert.deepEqual(refusals.map(event => event.key), [key, derivativeKey]);
      assert.ok(refusals.every(event => event.message.includes('ENOENT')));
      assert.equal(unavailable.status, 'unavailable');
      await assert.rejects(discover(sharedEntity), error => error.code === 'ENOENT');
      await assert.rejects(call('save-as', { root: editingRoot, key: 'Stale source copy.ink',
        from: { ...from, token: '0'.repeat(64) } }), /opened Document differs from the saved source/);
      await assert.rejects(fs.stat(path.join(folder, 'Stale source copy.ink')), { code: 'ENOENT' });
      console.log(JSON.stringify({ scenario: 'staggered-retry-outage', refusedAtMs: [0, staggerMs],
        refused: refusals, knowledge: unavailable.status, nativeLoad: 'fulfilled', saveAs: 'fulfilled' }));
    } finally { await fs.rename(parkedDatabase, dbPath); }

    const readDerivative = () => call('saved-block', { root: editingRoot,
      ref: { owner: derivationResult.owner, id: block }, expectedToken: derivationResult.token });
    const partialDiscovery = () => discover(unmentionedEntity);
    assert.deepEqual((await partialDiscovery()).savedSources, { rows: [], next: null, coverage: 'partial' });
    t.mock.timers.tick(retryCadenceMs - staggerMs);
    const recoveredSource = await indexReady(editingRoot, from.owner, from.token);
    assert.equal(recoveredSource.edition.token, from.token);
    const beforeDerivativeDeadline = await readDerivative();
    assert.equal(beforeDerivativeDeadline.edition.status, 'unavailable');
    assert.equal(beforeDerivativeDeadline.block, undefined);
    assert.deepEqual(pathsAtStage('file-recovery'), [key]);
    assert.equal((await partialDiscovery()).savedSources.coverage, 'partial');
    console.log(JSON.stringify({ scenario: 'first-retry-wake', atMs: Date.now() - clockStart,
      source: recoveredSource.edition.status, derivative: beforeDerivativeDeadline.edition.status,
      recoveredFiles: pathsAtStage('file-recovery') }));

    t.mock.timers.tick(retryCadenceMs);
    let recoveredDerivative;
    try {
      recoveredDerivative = await observeEventually(readDerivative, result => result.edition.status === 'current');
    } finally {
      console.log(JSON.stringify({ scenario: 'second-retry-wake', atMs: Date.now() - clockStart,
        derivativeEligibleAtMs: retryCadenceMs + staggerMs,
        derivative: recoveredDerivative?.edition.status ?? 'not published', recoveredFiles: pathsAtStage('file-recovery') }));
    }
    assert.equal(recoveredDerivative.edition.token, derivationResult.token);
    assert.deepEqual(pathsAtStage('file-recovery'), [key, derivativeKey]);
    assert.equal(events.slice(outageEvents).filter(event => event.stage === 'preparation').length, 1);
    assert.equal(events.slice(outageEvents).filter(event => event.stage === 'publication').length, 1);
    assert.equal((await partialDiscovery()).savedSources.coverage, 'current');
  } finally { t.mock.timers.reset(); }

  assert.deepEqual(loadResult, { bytes: sourceBeforeOutage, token: from.token });
  const derivativeReceipt = derivationResult;
  assert.equal(derivativeReceipt.durability, 'file-and-directory-sync');
  assert.equal(derivativeReceipt.standoffIndex.status, 'pending');
  assert.equal(derivativeReceipt.edition.status, 'unavailable');
  const derivativeBytes = await fs.readFile(path.join(folder, derivativeKey), 'utf8');
  const derivative = JSON.parse(derivativeBytes);
  assert.equal((await import('node:crypto')).createHash('sha256').update(derivativeBytes).digest('hex'), derivativeReceipt.token);
  assert.equal(derivativeReceipt.owner, derivative.owner);
  assert.notEqual(derivative.owner, from.owner);
  assert.equal(derivative.owner, derivative.root);
  assert.deepEqual(derivative.blocks.find(row => row.id === derivative.root).data.derivedFrom, {
    type: 'mutable/document-reference@1', cabinet: resumed.blockBindingScope, document: from.owner,
  });
  assert.equal(await fs.readFile(path.join(folder, key), 'utf8'), sourceBeforeOutage);
  assert.equal(current.captureForDerivation().token, from.token);
  assert.equal(current.dirty, true, 'Save As cannot advance the source checkpoint');
  // The explicit route still accepts the same exact owner and receipt after
  // automatic publication. None of the readiness checks above called it.
  const retry = await call('retry-saved-edition', {
    root: editingRoot, key: derivativeKey, owner: derivative.owner, token: derivativeReceipt.token,
  });
  assert.deepEqual(retry, { status: 'current', token: derivativeReceipt.token, indexedToken: derivativeReceipt.token });
  assert.deepEqual((await call('knowledge-standoff-read', {
    root: editingRoot, ticket: editingTicket, cabinet, query: { kind: 'record', id: enrolled.id },
  })).associations.map(row => row.id), [association.id]);

  // A different direct path claiming the same owner remains a real conflict
  // when the established index successfully identifies the admitted source.
  const aliasKey = 'Competing native binding.ink';
  const alias = path.join(folder, aliasKey);
  await fs.writeFile(alias, sourceBeforeOutage);
  try {
    await assert.rejects(call('save-as', { root: editingRoot, key: 'Refused copy.ink',
      from: { ...from, key: aliasKey } }), /ambiguous Cabinet binding/);
    await assert.rejects(fs.stat(path.join(folder, 'Refused copy.ink')), { code: 'ENOENT' });
  } finally { await fs.unlink(alias); }
  await assert.rejects(call('save-as', { root: editingRoot, key: derivativeKey, from }), /Destination already exists/);

  // Publish the later edit but interrupt cleanup: a new host must settle a
  // surviving exact intent from the committed head, without a second SQL delta.
  let cleanupReached;
  const cleanup = new Promise(resolve => { cleanupReached = resolve; });
  deferIntentCleanup = attempt => {
    if (attempt.key !== key) return;
    cleanupReached(attempt);
    throw Error('Witness withheld durable intent cleanup');
  };
  await commands.save();
  const completed = await cleanup;
  const writesBeforeRecovery = events.filter(event => event.stage === 'publication').length;

  await reopened.release(true);
  await resources.release(resumed);
  files.releaseSession();
  deferIntentCleanup = undefined;
  files = newFileService();
  const { id: recoveryRoot } = await call('activate', { choice: choice.id, mode: 'open' });
  await indexReady(recoveryRoot, native.owner, completed.token);
  await observeEventually(() => fs.readdir(intentDir), entries => !entries.length);
  assert.equal(events.filter(event => event.stage === 'publication').length, writesBeforeRecovery,
    'reopening a committed intent must not rewrite its rows');
  await call('release-root', { root: recoveryRoot });

  // Interrupt before publishing a subsequent saved image. Its durable intent
  // identifies the one binding a new host must recover after activation.
  const pendingImage = JSON.parse(await fs.readFile(path.join(folder, key), 'utf8'));
  pendingImage.rev++;
  pendingImage.blocks.find(row => row.id === block).data.text += ' after restart.';
  const templateMark=pendingImage.standoff.find(mark=>mark.id==='p2');
  pendingImage.standoff.push({...templateMark,id:'tracking-witness',segments:[{...templateMark.segments[0],id:'tracking-segment',anchor:{kind:'range',start:2,end:10}}]});
  const interruptedReceipt = await interruptAcknowledgedSave(folder, key, completed.token, pendingImage);
  assert.equal(interruptedReceipt.durability, 'file-and-directory-sync');
  assert.equal((await fs.readdir(intentDir)).filter(name => name.endsWith('.json')).length, 1);
  const eventCount = events.length;
  files = newFileService();
  const { id: restarted } = await call('activate', { choice: choice.id, mode: 'open' });
  await indexReady(restarted, native.owner, interruptedReceipt.token);
  await observeEventually(() => fs.readdir(intentDir), entries => !entries.length);
  assert.deepEqual(events.slice(eventCount).filter(event => event.stage === 'file-recovery').map(event => event.key), [key]);
  await call('release-root', { root: restarted });

  // An acknowledged file can also survive without a durable trace of its gap.
  // After a real termination, reopen directly and recover only on targeted load.
  pendingImage.rev++;
  const linkedMark=pendingImage.standoff.find(mark=>mark.id==='tracking-witness');
  const linkedRange=linkedMark.segments[0].anchor;
  const linkedBlock=pendingImage.blocks.find(row=>row.id===block);
  const scalars=[...linkedBlock.data.text];
  const priorLinkedWording=scalars.slice(linkedRange.start,linkedRange.end).join('');
  scalars[linkedRange.start]='Z';
  const currentLinkedWording=scalars.slice(linkedRange.start,linkedRange.end).join('');
  assert.notEqual(priorLinkedWording,currentLinkedWording);
  linkedBlock.data.text=scalars.join('')+' unrecorded.';
  await fs.rename(intentDir, intentBackup);
  await fs.writeFile(intentDir, 'Intent directory intentionally unavailable.');
  const unrecorded = await interruptAcknowledgedSave(folder, key, interruptedReceipt.token, pendingImage);
  await fs.unlink(intentDir);
  await fs.rename(intentBackup, intentDir);
  files = newFileService();
  const { id: afterLoss } = await call('activate', { choice: choice.id, mode: 'open' });
  const exactAfterLoss = await call('saved-block', { root: afterLoss, ref: { owner: native.owner, id: block },
    expectedToken: unrecorded.token, annotated: true });
  assert.equal(exactAfterLoss.edition.indexedToken, interruptedReceipt.token);
  assert.equal(exactAfterLoss.block, undefined);
  const lossTicket=(await call('knowledge-acquire',{root:afterLoss,role:'reader'})).ticket;
  const linkedQuery=async term=>call('knowledge-saved-linked-text',{root:afterLoss,ticket:lossTicket,cabinet,query:{kind:'search',term,exact:true}});
  const priorLinked=await linkedQuery(priorLinkedWording);
  const priorExample=await call('knowledge-saved-linked-text',{root:afterLoss,ticket:lossTicket,cabinet,query:{kind:'example',term:priorLinkedWording,exact:true,observation:priorLinked.observation,target:linkedMark.value,address:{owner:native.owner,property:linkedMark.id,generation:interruptedReceipt.token}}});
  // With every tracking trace gone, the old established generation is still
  // the available observation. Supplying the new exact generation refuses it.
  assert.equal(priorExample.wording,priorLinkedWording);
  await assert.rejects(call('knowledge-saved-linked-text',{root:afterLoss,ticket:lossTicket,cabinet,query:{kind:'example',term:priorLinkedWording,exact:true,observation:priorLinked.observation,target:linkedMark.value,address:{owner:native.owner,property:linkedMark.id,generation:unrecorded.token}}}),error=>error.code==='changed');
  assert.equal((await call('read', { root: afterLoss, key })).token, unrecorded.token);
  await indexReady(afterLoss, native.owner, unrecorded.token);
  const currentLinked=await linkedQuery(currentLinkedWording);
  const verifiedExample=await call('knowledge-saved-linked-text',{root:afterLoss,ticket:lossTicket,cabinet,query:{kind:'example',term:currentLinkedWording,exact:true,observation:currentLinked.observation,target:linkedMark.value,address:{owner:native.owner,property:linkedMark.id,generation:unrecorded.token}}});
  assert.equal(verifiedExample.wording,currentLinkedWording);
  await assert.rejects(call('knowledge-saved-linked-text',{root:afterLoss,ticket:lossTicket,cabinet,query:{kind:'check',observation:priorLinked.observation}}),error=>error.code==='changed');
  await observeEventually(() => fs.readdir(intentDir), entries => !entries.length);
  await call('release-root', { root: afterLoss });
  console.log(JSON.stringify({ scenario: 'interruption', killedAfterReceipt: true,
    survivingIntent: interruptedReceipt.token, unrecordedTargetedRecovery: unrecorded.token }));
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
