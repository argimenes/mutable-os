/** ANAMNESIS-II-010 pre-change diagnostic. The fixture owns disposable Cabinet
 * and Profile directories. It creates ordinary canonical records through the
 * public Foundation owner and edits them through the actual stock Cabinet
 * request handler. Read-only SQL observes the pending/Audit receipts. No
 * row injection, production changes or user Cabinet access.
 *
 * Glossary. [Claim](../../ontology/glossary.md#concept-claim) — independently
 * authored statement. [Commit](../../ontology/glossary.md#term-commit) —
 * authoritative installation. A byte count is UTF-8 receipt payload bytes.
 */
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, realpath, rename, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomUUID, createHash } from 'node:crypto';
import Database from 'better-sqlite3';
import { openFoundation } from '../../../src/knowledge-sqlite/foundation.mjs';
import { encodeAuthoredValue } from '../../../src/history/preplan-spike/authored-values.mjs';
import { createDesktopFileService } from '../../chrysalis-i/mutable/cabinet-service.mjs';
import { createLocalIdentity } from '../../chrysalis-i/host/local-identity.mjs';
import { localFolder } from '../../chrysalis-i/host/folder.mjs';

const cycleBytes = 1024 * 1024;
const totalBytes = 16 * cycleBytes;
const participantCount = 52;
const digest = value => createHash('sha256').update(value).digest('hex');
const byteLength = value => Buffer.byteLength(JSON.stringify(value));

/** Read the current pending order and one exact receipt without taking a writer
 * reservation. The caller receives detached evidence, not database handles. */
function readPending(cabinet, operationId) {
  const db = new Database(path.join(cabinet, '.mutable', 'mutable.db'), { readonly: true, fileMustExist: true });
  try {
    const rows = db.prepare('SELECT guid AS operationId,timestampUtc,length(CAST(payload AS BLOB)) AS bytes FROM PendingAuditMutation ORDER BY timestampUtc,guid').all();
    const raw = db.prepare('SELECT payload FROM PendingAuditMutation WHERE guid=?').get(operationId)?.payload;
    return { rows, receipt: raw && JSON.parse(raw), sha256: raw && digest(raw) };
  } finally {
    db.close();
  }
}

/** Inspect the independent Audit outcome at the specified operation. */
function readAudit(cabinet, operationId) {
  const db = new Database(path.join(cabinet, '.mutable', 'audit.db'), { readonly: true, fileMustExist: true });
  try {
    const row = db.prepare('SELECT actorGuid,attributes FROM AuditMutation WHERE guid=?').get(operationId);
    const events = db.prepare('SELECT count(*) AS count FROM AuditEvent WHERE mutationGuid=?').get(operationId).count;
    return { row, events, sha256: row && JSON.parse(row.attributes).payloadHash };
  } finally {
    db.close();
  }
}

/** Construct admitted existing incidence data using ordinary canonical service
 * operations. A long research note is valid authored attributes; each add is
 * independently below the request and publication budgets. No stock CARDex
 * UI is claimed to author these long incidence notes. */
function createClaimWithNotes(cabinet) {
  const store = openFoundation({ vault: cabinet, initialize: true });
  const claim = randomUUID();
  const participants = [];
  let maxRequestBytes = 0, maxSeedReceiptBytes = 0;
  try {
    const claimCreate = { recordType: 'Claim', op: 'create', guid: claim, operationId: randomUUID(),
      kind: 'Assertion', expression: 'Specimen scholarly attribution', participants: [], qualifiers: [] };
    store.semantics(claimCreate);
    store.deliverAudit();
    for (let ordinal = 0; ordinal < participantCount; ordinal++) {
      const entityGuid = randomUUID();
      store.entities({ op: 'create', id: entityGuid, name: 'Contributor ' + ordinal, operationId: randomUUID() });
      store.deliverAudit();
      const id = randomUUID();
      // Synthetic valid notes stand for substantial independently authored
      // source commentary. Repeated words keep the byte calculation inspectable.
      const note = ('Contributor ' + ordinal + ': documented source commentary. ').repeat(650).slice(0, 22000);
      const request = { recordType: 'ClaimParticipant', op: 'add', guid: id, claimGuid: claim,
        entityGuid, role: 'Contributor', ordinal, expectedParentRevision: ordinal,
        attributes: encodeAuthoredValue({ researchNote: note }), operationId: randomUUID() };
      maxRequestBytes = Math.max(maxRequestBytes, byteLength(request));
      store.semantics(request);
      const pending = readPending(cabinet, request.operationId);
      maxSeedReceiptBytes = Math.max(maxSeedReceiptBytes, pending.rows[0].bytes);
      assert.equal(store.deliverAudit().delivered, 1);
      participants.push({ id, role: 'Contributor', entityGuid });
    }
    assert.equal(store.auditStatus().pending, 0);
    const record = store.semantics({ op: 'get', recordType: 'Claim', guid: claim }).record;
    assert.equal(record.revision, participantCount);
    assert.equal(record.participants.length, participantCount);
    return { claim, participants, maxRequestBytes, maxSeedReceiptBytes };
  } finally {
    store.close();
  }
}

/** Supply actual local Profile selections in a disposable settings directory. */
async function createProfiles(settings) {
  const identity = await createLocalIdentity(await localFolder(settings));
  const first = await identity.request({ op: 'identity-create', name: 'First Profile', actorName: 'Original Actor' });
  const second = await identity.request({ op: 'identity-create', name: 'Second Profile', actorName: 'Recovery Actor' });
  const firstProfile = first.profiles[0], secondProfile = second.profiles[1];
  const selected = await identity.request({ op: 'identity-select', profileId: firstProfile.id });
  return { identity, firstProfile, secondProfile, selected };
}

/** Bind real stock host root and ordinary role tickets. The diagnostic acts as
 * the local trusted session at the handler boundary; it does not run a browser. */
async function openStockHost(cabinet, identity, notices) {
  const files = createDesktopFileService([{ kind: 'cabinet', location: cabinet }], notice => notices.push(notice));
  const request = (op, fields = {}) => files({ op, ...fields }, undefined, identity);
  const [{ id: choice }] = await request('choices');
  const { id: root } = await request('activate', { choice, mode: 'open' });
  const claim = await request('knowledge-acquire', { root, role: 'claim-writer' });
  const writer = await request('knowledge-acquire', { root, role: 'writer' });
  return { request, root, claim, writer, close: () => files.releaseSession() };
}

const temporary = await mkdtemp(path.join(await realpath(os.tmpdir()), 'ani-audit-diagnostic-'));
const cabinet = path.join(temporary, 'cabinet');
const settings = path.join(temporary, 'settings');
await mkdir(cabinet);
await mkdir(settings);
let host, identity, maintenance;
const notices = [];
try {
  const prepared = createClaimWithNotes(cabinet);
  const profiles = await createProfiles(settings);
  identity = profiles.identity;
  const original = profiles.selected.participation;
  host = await openStockHost(cabinet, identity, notices);

  // Ordinary small stock operation is both committed and published.
  const before = { id: randomUUID(), operationId: randomUUID(), expected: null, fields: { name: 'Small before' } };
  await host.request('knowledge-write', { root: host.root, ticket: host.writer.ticket,
    change: before, origin: original, participation: original });
  const smallBefore = readAudit(cabinet, before.operationId);
  assert.equal(smallBefore.events, 2); // new Actor declaration plus Entity
  assert.equal(readPending(cabinet, before.operationId).rows.length, 0);

  // Stock Claim edit removes 51 nonempty incidences from a legitimate admitted
  // existing Claim. The submitted operation has one retained participant.
  const keep = prepared.participants[0];
  const change = { cabinet: host.claim.cabinet, id: prepared.claim, operationId: randomUUID(),
    expected: participantCount, kind: 'Assertion', expression: 'Revised scholarly attribution',
    participants: [{ id: keep.id, role: keep.role, target: {
      namespace: 'mutable/cabinet-knowledge@1', cabinet: host.claim.cabinet, family: 'entities', id: keep.entityGuid,
    } }], qualifiers: [] };
  const committed = await host.request('knowledge-commit-claim', { root: host.root, ticket: host.claim.ticket,
    change, origin: original, participation: original });
  const large = readPending(cabinet, change.operationId);
  assert.equal(large.rows.length, 1);
  assert.ok(large.rows[0].bytes > cycleBytes && large.rows[0].bytes < totalBytes);
  assert.equal(large.receipt.actorGuid, profiles.firstProfile.actor.id);
  assert.equal(large.receipt.result.record.revision, participantCount + 1);
  assert.equal(readAudit(cabinet, change.operationId).events, 0);

  // Ensure distinct creation timestamp so the ordered smaller record really
  // follows the large one. This delay is not a timing measurement.
  await new Promise(resolve => setTimeout(resolve, 5));
  const after = { id: randomUUID(), operationId: randomUUID(), expected: null, fields: { name: 'Small behind' } };
  await host.request('knowledge-write', { root: host.root, ticket: host.writer.ticket,
    change: after, origin: original, participation: original });
  const blocked = readPending(cabinet, change.operationId);
  assert.deepEqual(blocked.rows.map(row => row.operationId), [change.operationId, after.operationId]);
  assert.equal(readAudit(cabinet, after.operationId).events, 0);
  const current = await identity.request({ op: 'identity-select', profileId: profiles.secondProfile.id });
  const noticeCount = notices.length;
  const retry = await host.request('knowledge-commit-claim', { root: host.root, ticket: host.claim.ticket,
    change, origin: original, participation: current.participation });
  assert.deepEqual(retry, committed);
  assert.equal(notices.length, noticeCount);
  assert.equal(readPending(cabinet, change.operationId).sha256, large.sha256);
  host.close();
  host = null;

  // Reopening invokes the actual stock default one-cycle recovery.
  host = await openStockHost(cabinet, identity, notices);
  assert.deepEqual(readPending(cabinet, change.operationId).rows, blocked.rows);
  host.close();
  host = null;

  // Simulate audit unavailable by withholding the closed disposable Audit file.
  // Restore that exact file afterwards; never initialise a replacement history.
  const auditFile = path.join(cabinet, '.mutable', 'audit.db');
  const heldAudit = path.join(temporary, 'withheld-audit.db');
  await rename(auditFile, heldAudit);
  try {
    host = await openStockHost(cabinet, identity, notices);
    const outageOutcome = await host.request('knowledge-commit-claim', { root: host.root, ticket: host.claim.ticket,
      change, origin: original, participation: current.participation });
    assert.deepEqual(outageOutcome, committed);
    assert.equal(readPending(cabinet, change.operationId).sha256, large.sha256);
  } finally {
    host?.close();
    host = null;
    await rename(heldAudit, auditFile);
  }
  host = await openStockHost(cabinet, identity, notices);
  assert.deepEqual(readPending(cabinet, change.operationId).rows, blocked.rows);
  host.close();
  host = null;

  // Existing underlying maintenance API accepts a larger explicit budget. Its
  // actual interrupt-after-Audit-commit path leaves exact matching cleanup.
  maintenance = openFoundation({ vault: cabinet, initialize: false });
  const initialOutcome = maintenance.operationOutcome(change.operationId);
  assert.equal(initialOutcome.status, 'committed');
  assert.equal(initialOutcome.delivery, 'pending');
  assert.equal(maintenance.deliverAudit().delivered, 0);
  const boundedOptions = { limit: 1, maxBytes: 2 * cycleBytes };
  assert.throws(() => maintenance.deliverAudit(boundedOptions, undefined, () => {
    throw Error('Intentional diagnostic interruption after Audit commit');
  }), /Intentional diagnostic interruption/);
  const interrupted = readAudit(cabinet, change.operationId);
  assert.equal(interrupted.sha256, large.sha256);
  assert.equal(readPending(cabinet, change.operationId).sha256, large.sha256);
  const resumed = maintenance.deliverAudit(boundedOptions);
  assert.equal(resumed.delivered, 1);
  const delivered = readAudit(cabinet, change.operationId);
  assert.deepEqual(delivered, interrupted);
  const smallDrained = maintenance.deliverAudit();
  assert.equal(smallDrained.delivered, 1);
  assert.equal(maintenance.auditStatus().pending, 0);
  const finalOutcome = maintenance.operationOutcome(change.operationId);
  assert.equal(finalOutcome.delivery, 'delivered');
  assert.equal(finalOutcome.actorGuid, profiles.firstProfile.actor.id);
  assert.deepEqual(finalOutcome.result, initialOutcome.result);
  console.log(JSON.stringify({
    asReadRevision: '3a6713e8707bed0589ae7d901d5377d47cb06a48', nodeVersion: process.version,
    scope: 'Synthetic valid canonical public-owner setup; stock server-handler mutation, reopening and recovery; real local disposable SQLite. No browser or user Cabinet.',
    cycleBytes, totalBytes, initialParticipants: participantCount, removedParticipants: participantCount - 1,
    maxSeedRequestBytes: prepared.maxRequestBytes, maxSeedReceiptBytes: prepared.maxSeedReceiptBytes,
    stockChangeBytes: byteLength(change), canonicalRequestBytes: Buffer.byteLength(large.receipt.request),
    beforeImageBytes: large.receipt.events.reduce((total, event) => total + byteLength(event.before), 0),
    afterImageBytes: large.receipt.events.reduce((total, event) => total + byteLength(event.after), 0),
    largeOperationId: change.operationId,
    originalActor: profiles.firstProfile.actor.id, retryActor: profiles.secondProfile.actor.id,
    committedClaimRevision: committed.revision, originalReceiptHash: large.sha256,
    largeReceiptBytes: large.rows[0].bytes, largeEvents: large.receipt.events.length,
    ordinaryBeforeAuditEvents: smallBefore.events,
    ordinaryBeforeReceiptBytes: Buffer.byteLength(JSON.stringify(JSON.parse(smallBefore.row.attributes).receipt)),
    blockedOrderedRows: blocked.rows, defaultDeliveryCount: 0,
    defaultMutationRetryAndReopenPreservedPending: true, auditOutageReceiptRecovery: true,
    restoredAuditDefaultStillBlocked: true,
    explicitBudget: boundedOptions, interruptedAuditEvents: interrupted.events,
    resumedDelivered: resumed.delivered, resumedEvents: delivered.events,
    laterSmallDelivered: smallDrained.delivered, finalPending: maintenance.auditStatus().pending,
    originalOutcomeAndActorPreserved: true, duplicateAuditEvents: false,
  }, null, 2));
} finally {
  maintenance?.close();
  host?.close();
  identity?.close();
  await rm(temporary, { recursive: true, force: true });
}
