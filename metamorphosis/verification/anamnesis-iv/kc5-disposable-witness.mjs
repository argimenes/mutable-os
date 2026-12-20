/** ANAMNESIS-IV-004 bounded discriminating diagnostic by Codex Agent.
 * Reuses the existing III-B Graph host bridge and III-C CARDex DOM witness.
 * Actual Graph Gateway, scoped guard, ordinary Application context, CARDex
 * presenter, Cabinet service, identity and SQLite run over synthetic data.
 * The test-owned transport directly dispatches to the service and controls
 * connection expiry at the return boundary. No browser/SSE session is claimed.
 * Output is one JSON record of three small first-attempt controls.
 *
 * Glossary:
 * [Commit](../../ontology/glossary.md#term-commit) — establishment at the canonical owner.
 * [Uncertain write](../../ontology/glossary.md#term-uncertain-write) — submitted operation with unconfirmed outcome.
 * [Lease](../../ontology/glossary.md#term-lease) — independently scoped access.
 */
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setImmediate as nextTurn, setTimeout as wait } from 'node:timers/promises';
import Database from 'better-sqlite3';
import { JSDOM } from 'jsdom';
import { createApplicationHost } from '../../chrysalis-i/desktop/host.mts';
import { createGraphGateway, graphWrite } from '../../chrysalis-i/mutable/graph-gateway.mjs';
import { mountCardex } from '../../chrysalis-i/mutable/cardex.mjs';
import { createLocalIdentity } from '../../chrysalis-i/host/local-identity.mjs';
import { localFolder } from '../../chrysalis-i/host/folder.mjs';
import { createDesktopFileService } from '../../chrysalis-i/mutable/cabinet-service.mjs';

/** Observe the real DOM after its asynchronous turn, without timing the effect. */
async function waitForPresentation(observe) {
  // Allow the real disposable Profile/SQLite filesystem operations to settle.
  // This is an observation deadline, not a measured latency or event-order control.
  for (let turn = 0; turn < 200; turn++) {
    if (observe()) return;
    await wait(10);
  }
  assert.fail('Expected CARDex presentation did not arrive');
}

/** Read only the exact generated Entity and operation receipt in this disposable
 * fixture. The read is an independent oracle and closes its own connections. */
function inspectEstablishedOutcome(cabinet, change) {
  const current = new Database(path.join(cabinet, '.mutable', 'mutable.db'), { readonly: true });
  const audit = new Database(path.join(cabinet, '.mutable', 'audit.db'), { readonly: true });
  try {
    const row = current.prepare('SELECT guid,name,revision FROM Entity WHERE guid=?').get(change.id) ?? null;
    const pending = current.prepare('SELECT payload FROM PendingAuditMutation WHERE guid=?').get(change.operationId);
    const delivered = audit.prepare('SELECT actorGuid,attributes FROM AuditMutation WHERE guid=?').get(change.operationId);
    const payload = pending ? JSON.parse(pending.payload) : delivered ? JSON.parse(delivered.attributes).receipt : null;
    const events = audit.prepare("SELECT count(*) FROM AuditEvent WHERE mutationGuid=? AND recordType='Entity'").pluck().get(change.operationId);
    return { row, receiptLocation: pending ? 'pending' : delivered ? 'delivered' : null,
      receipt: payload, deliveredActor: delivered?.actorGuid ?? null, entityEvents: events };
  } finally {
    current.close();
    audit.close();
  }
}

/** Run a single first-attempt control with its own synthetic Cabinet and Profile.
 * The actual Application signal remains live while the test-owned connection
 * signal may retire. The externally supplied Map is the same definition-owned
 * recovery representation used by the stock presenter; no private state access.
 */
async function observeFirstAttempt(mode) {
  const home = await mkdtemp(path.join(tmpdir(), 'mutable-kc5-'));
  const cabinet = path.join(home, 'cabinet');
  await mkdir(path.join(cabinet, '.mutable'), { recursive: true });
  const identity = await createLocalIdentity(await localFolder(path.join(home, 'settings')));
  const makeProfile = async name => (await identity.request({ op: 'identity-create', name, actorName: name })).profiles.at(-1);
  const original = await makeProfile('Synthetic original Actor');
  const replacement = await makeProfile('Synthetic replacement Actor');
  await identity.request({ op: 'identity-select', profileId: original.id });
  const dom = new JSDOM('<body><main></main></body>');
  globalThis.document = dom.window.document;
  globalThis.Option = dom.window.Option;
  const panel = document.querySelector('main');
  const connection = new AbortController();
  const selection = new AbortController();
  const recovery = new Map();
  const observers = new Set();
  const notices = [];
  const ordering = [];
  const files = createDesktopFileService([{ kind: 'cabinet', location: cabinet }], notice => {
    notices.push(notice);
    for (const receive of observers) receive(notice);
  });
  const host = createApplicationHost();
  const request = (op, body) => files({ op, ...body }, undefined, identity);
  let applicationSignal, catalogue, captured, retained, hostResult, hostRefusal;
  let outcomeAtFence;
  try {
    const [{ id: choice }] = await request('choices');
    const { id: root } = await request('activate', { choice, mode: 'open' });
    const activation = { root, signal: selection.signal };
    const transport = {
      signal: connection.signal,
      observeKnowledge(receive) { observers.add(receive); return () => observers.delete(receive); },
      async call(op, body) {
        // After expiry the substitute transport has no live connection.
        connection.signal.throwIfAborted();
        if (op !== 'knowledge-write') return request(op, body);
        captured = body;
        retained = [...recovery.values()][0];
        assert.equal(recovery.size, 1);
        assert.equal(retained.operationId, body.change.operationId);
        assert.equal(retained.id, body.change.id);
        assert.equal(JSON.stringify(retained.fields), JSON.stringify(body.change.fields));
        assert.equal(retained.expected, body.change.expected);
        assert.equal(retained.origin, body.origin);
        ordering.push('CARDex retained exact request before host dispatch');
        if (mode === 'refused') {
          await identity.request({ op: 'identity-select', profileId: replacement.id });
          ordering.push('original participation retired before host dispatch');
        }
        try {
          hostResult = await request(op, body);
        } catch (error) {
          hostRefusal = { message: error.message, code: error.code ?? null };
          ordering.push('actual host refused before commitment');
          throw error;
        }
        ordering.push('actual host returned committed original result');
        outcomeAtFence = inspectEstablishedOutcome(cabinet, body.change);
        assert.ok(outcomeAtFence.row && outcomeAtFence.receipt);
        assert.equal(outcomeAtFence.receipt.actorGuid, original.actor.id);
        assert.equal(applicationSignal.aborted, false);
        if (mode === 'expired') {
          connection.abort();
          assert.equal(applicationSignal.aborted, false);
          ordering.push('connection expired independently before Promise settlement; panel still live');
          return hostResult;
        }
        ordering.push('uncertain rejection while connection and panel live');
        throw Object.assign(Error('Acknowledgement lost'), { code: 'uncertain' });
      },
    };
    host.register(createGraphGateway(transport, () => activation, () => identity.read().participation,
      (grant, role) => host.authenticate(grant)?.definition === 'mutable/cardex@1' && role === 'writer'));
    // The ordinary Application start mirrors the stock catalogue's writer port
    // and mount call. Optional unrelated Instruments are omitted.
    host.register({
      key: 'mutable/cardex@1', title: 'CARDex',
      start(context) {
        applicationSignal = context.signal;
        catalogue = mountCardex(panel, context.service(graphWrite), context.signal, undefined, recovery);
        return catalogue;
      },
    });
    await host.startServices();
    await host.launch('mutable/cardex@1');
    const button = label => [...panel.querySelectorAll('button')].find(node => node.textContent === label);
    const status = () => panel.querySelector(':scope > p[role=status]')?.textContent;
    await waitForPresentation(() => button('New record') && !button('New record').disabled);
    button('New record').click();
    const nameField = () => panel.querySelector('.record-form input');
    await waitForPresentation(nameField);
    nameField().value = 'Synthetic ' + mode;
    const closeRevision = catalogue.closeRevision();
    button('Apply changes').click();
    const expectedStatus = mode === 'refused' ? 'Participation retired. Submit under the current Profile.'
      : mode === 'uncertain' ? 'Acknowledgement lost' : 'Context capability expired';
    await waitForPresentation(() => catalogue.closeRevision() >= closeRevision + 2);
    assert.equal(status(), expectedStatus, JSON.stringify({ mode, ordering, hostRefusal, status: status() }));
    await nextTurn();
    assert.equal(applicationSignal.aborted, false);
    const sameRequest = [...recovery.values()][0] === retained;
    const retryVisible = !!button('Retry submitted operation');
    const abandonVisible = !!button('Abandon retry');
    const outcome = inspectEstablishedOutcome(cabinet, captured.change);
    ordering.push('CARDex settled and recovery state inspected while panel live');
    assert.equal(sameRequest, mode === 'uncertain');
    assert.equal(retryVisible, mode === 'uncertain');
    assert.equal(abandonVisible, mode === 'uncertain');
    assert.equal(recovery.size, mode === 'uncertain' ? 1 : 0);
    if (mode === 'refused') {
      assert.ok(hostRefusal);
      assert.deepEqual(outcome, { row: null, receiptLocation: null, receipt: null, deliveredActor: null, entityEvents: 0 });
      assert.equal(notices.length, 0);
    } else {
      assert.deepEqual(outcome, outcomeAtFence);
      assert.equal(outcome.row.guid, captured.change.id);
      assert.equal(outcome.receipt.actorGuid, original.actor.id);
      assert.equal(outcome.receipt.result.entity.name, 'Synthetic ' + mode);
      assert.equal(JSON.parse(outcome.receipt.request).operationId, captured.change.operationId);
      assert.equal(outcome.entityEvents, 1);
      assert.equal(notices.length, 1);
    }
    return { mode, ordering, operationId: captured.change.operationId, originalActor: original.actor.id,
      expected: captured.change.expected, requestedFields: captured.change.fields,
      hostRefusal: hostRefusal ?? null, hostResult: hostResult ?? null,
      connectionExpired: connection.signal.aborted, applicationRetired: applicationSignal.aborted,
      status: status(), recoveryEntries: recovery.size, sameRequest, retryVisible, abandonVisible,
      noticeCount: notices.length, outcomeAtFence: outcomeAtFence ?? null, outcomeAfterPresentation: outcome };
  } finally {
    await host.shutdown();
    selection.abort();
    connection.abort();
    files.releaseSession();
    identity.close();
    delete globalThis.document;
    delete globalThis.Option;
    dom.window.close();
    await rm(home, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 });
  }
}

const results = [];
for (const mode of ['refused', 'uncertain', 'expired']) results.push(await observeFirstAttempt(mode));
console.log(JSON.stringify({
  executor: 'Codex Agent',
  executableRevision: 'd59cd3a80f521384e2f5b4e1c771bdb9ff95ab9b',
  node: process.version,
  platform: process.platform,
  arch: process.arch,
  transport: 'direct stock Cabinet service bridge; deterministic connection-signal expiry before delivery',
  results,
}, null, 2));
