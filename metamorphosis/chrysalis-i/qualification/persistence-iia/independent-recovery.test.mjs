/** Independent checks at the live SQLite and browser-capability boundaries.
 * Each test owns its disposable Cabinets, driver interception and grants.
 *
 * Glossary
 * [Commit](../../../ontology/glossary.md#term-commit) — durable record and receipt.
 * [Continuous activation](../../../ontology/glossary.md#concept-continuous-cabinet-activation) — an uninterrupted, revocable selection interval.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';
import Database from 'better-sqlite3';
import { openFoundation, restoreSnapshot } from '../../../../src/knowledge-sqlite/foundation.mjs';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import { createCabinetKnowledgeAccess } from '../../mutable/persistent-knowledge.mjs';

test('between copies, canonical mutation, audit delivery and other database writers are excluded', async t => {
  const root = mkdtempSync(join(tmpdir(), 'knowledge-coherence-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const source = join(root, 'source'), destination = join(root, 'restored'), snapshot = join(root, 'pair');
  mkdirSync(source); mkdirSync(destination);
  const store = openFoundation({ vault: source, initialize: true });
  const create = { op: 'create', id: randomUUID(), operationId: randomUUID(), name: 'First' };
  const rename = { op: 'rename', id: create.id, name: 'Second', expected: 0, operationId: randomUUID() };
  const duringBackup = { op: 'create', id: randomUUID(), operationId: randomUUID(), name: 'Excluded' };
  const originalBackup = Database.prototype.backup;
  let interfered = false;
  try {
    store.entities(create);
    assert.equal(store.deliverAudit().delivered, 1);
    store.entities(rename);
    // The first operation has a delivered receipt, the later edit has a pending one.
    Database.prototype.backup = async function (file, ...options) {
      const value = await originalBackup.call(this, file, ...options);
      if (basename(file) !== 'mutable.db') return value;
      interfered = true;
      assert.throws(() => store.entities(duringBackup));
      assert.throws(() => store.deliverAudit());
      // Separate connections stand in for migration and audit writers bypassing
      // the application port. Each must fail at the SQLite write reservation.
      for (const name of ['mutable.db', 'audit.db']) {
        const other = new Database(join(source, '.mutable', name), { timeout: 0 });
        try { assert.throws(() => other.exec('BEGIN IMMEDIATE'), { code: 'SQLITE_BUSY' }); }
        finally { other.close(); }
      }
      return value;
    };
    await store.backup(snapshot);
    assert.ok(interfered);
    assert.equal(store.entities(duringBackup).entity.id, duringBackup.id);
  } finally { Database.prototype.backup = originalBackup; store.close(); }

  restoreSnapshot(snapshot, destination);
  const restored = openFoundation({ vault: destination });
  try {
    assert.equal(restored.operationOutcome(create.operationId).delivery, 'delivered');
    assert.equal(restored.operationOutcome(rename.operationId).delivery, 'pending');
    assert.equal(restored.operationOutcome(duringBackup.operationId).status, 'not-committed');
    assert.equal(restored.entities(create).entity.name, 'First');
    assert.equal(restored.entities({ op: 'get', id: create.id }).entity.name, 'Second');
    assert.equal(restored.deliverAudit().delivered, 1);
    assert.equal(restored.entities(rename).entity.revision, 1);
    assert.equal(restored.entities(duringBackup).entity.id, duringBackup.id);
    assert.equal(restored.entities({ op: 'get', id: duringBackup.id }).entity.name, 'Excluded');
  } finally { restored.close(); }

  const marker = join(snapshot, 'snapshot.json'), old = JSON.parse(readFileSync(marker, 'utf8'));
  old.version = 1; old.atomicAcrossDatabases = false; delete old.coherence;
  writeFileSync(marker, JSON.stringify(old));
  const refused = join(root, 'refused'); mkdirSync(refused);
  assert.throws(() => restoreSnapshot(snapshot, refused));
  assert.deepEqual(readdirSync(refused), []);
});

test('refused retirement during backup retains the durable Cabinet identity lease', async t => {
  const root = mkdtempSync(join(tmpdir(), 'knowledge-identity-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const active = join(root, 'active'), twin = join(root, 'twin');
  mkdirSync(active); mkdirSync(join(active, '.mutable')); mkdirSync(twin);
  const authority = openCabinetKnowledge(active);
  const priorSnapshot = join(root, 'prior');
  try {
    await authority.backup(priorSnapshot);
    restoreSnapshot(priorSnapshot, twin);
    const nextSnapshot = authority.backup(join(root, 'next'));
    let duplicate;
    try {
      assert.throws(() => authority.close(), /recovery point/);
      assert.throws(() => { duplicate = openCabinetKnowledge(twin); }, /already active/);
    } finally { duplicate?.close(); await nextSnapshot; }
  } finally { authority.close(); }
  // Ordinary close released that identity precisely once.
  const successor = openCabinetKnowledge(twin);
  successor.close();
});

/** Allow a test to hold exactly one transport phase and release it after the
 * browser changes selection. Other calls record their actual arrival order. */
function makeTransportProbe(heldOperation) {
  const reached = Promise.withResolvers(), response = Promise.withResolvers(), calls = [];
  let listener;
  return {
    reached: reached.promise, response, calls,
    notify(sequence) { listener({ root: 'same-root', kind: 'entities', id: 'record', sequence }); },
    transport: {
      signal: new AbortController().signal,
      observeKnowledge(handle) { listener = handle; return () => {}; },
      async call(operation) {
        calls.push(operation);
        if (operation === heldOperation && calls.filter(call => call === operation).length === 1) { reached.resolve(); return response.promise; }
        if (operation === 'knowledge-acquire') return { ticket: 'ticket', noticeSequence: 1 };
      },
    },
  };
}

for (const held of ['knowledge-acquire', 'knowledge-resolve', 'knowledge-write']) {
  test('same prepared Cabinet cannot revive an old capability while blocked at ' + held, async () => {
    const observer = new AbortController(), oldInterval = new AbortController();
    const probe = makeTransportProbe(held);
    let interval = { root: 'same-root', signal: oldInterval.signal };
    const acquire = createCabinetKnowledgeAccess(probe.transport, () => interval);
    const writer = acquire(observer.signal, 'writer');
    let entries = 0;
    writer.reader.observe(() => { entries++; });
    const patch = { id: 'record', name: 'Approved' };
    const condition = { expected: 0, operationId: randomUUID() };
    const pending = held === 'knowledge-write' ? writer.write('entities', patch, condition) : writer.reader.resolve(['record']);

    await probe.reached;
    oldInterval.abort();
    interval = { root: 'same-root', signal: new AbortController().signal };
    const replacement = acquire(observer.signal, 'reader');
    let newEntries = 0;
    replacement.observe(() => { newEntries++; });
    if (held === 'knowledge-write') {
      // The server already committed this outgoing operation.
      probe.response.resolve(patch);
      assert.deepEqual(await pending, patch);
    } else {
      probe.response.resolve(held === 'knowledge-acquire' ? { ticket: 'old-ticket' } : [patch]);
      await assert.rejects(pending);
    }
    await assert.rejects(writer.write('entities', patch, condition));
    await new Promise(resolve => setImmediate(resolve));
    probe.notify(1);
    assert.equal(newEntries, 0);
    probe.notify(2);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(entries, 0); assert.equal(newEntries, 1);
    assert.equal(probe.calls.filter(op => op === 'knowledge-release').length, 1);
    assert.equal(probe.calls.filter(op => op === 'knowledge-write').length, held === 'knowledge-write' ? 1 : 0);
    observer.abort();
  });
}

test('notice delivery uses the grant admission sequence even when the acknowledgement arrives late', async () => {
  const probe = makeTransportProbe('knowledge-acquire');
  const owner = new AbortController();
  const acquire = createCabinetKnowledgeAccess(probe.transport, () => ({ root: 'same-root', signal: owner.signal }));
  const seen = [];
  acquire(owner.signal, 'reader').observe(event => seen.push(event.id));
  await probe.reached;
  probe.notify(4);
  probe.notify(5);
  probe.response.resolve({ ticket: 'read', noticeSequence: 4 });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(seen, ['record']);
  owner.abort();
});
