/** Exercise the Cabinet authority and real SQLite ledger using disposable roots.
 * Glossary. [Cabinet](../../../ontology/glossary.md#concept-cabinet) — verified directory that owns the Knowledge store.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';

function cabinet(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mutable-kn-'));
  fs.mkdirSync(path.join(root, '.mutable'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

test('record, revision, operation receipt and interrupted audit survive retirement', t => {
  const root = cabinet(t);
  const operation = { id: randomUUID(), operationId: randomUUID(), expected: null, fields: { name: 'Specimen' } };
  let db = openCabinetKnowledge(root);
  try {
    assert.deepEqual(db.search({}), { total: 0, rows: [] });
    let checks = 0;
    assert.throws(() => db.write(operation, () => {
      if (++checks === 6) throw Error('Retired at commitment');
    }), /Retired/);
    assert.equal(db.resolve([operation.id]).length, 0);
    const initial = db.write(operation);
    assert.equal(initial.record.revision, 0);
    assert.equal(initial.committed, true);
    assert.throws(() => db.deliverAudit(() => { throw Error('Interrupted after audit commit'); }), /Interrupted/);
    const edit = { ...operation, operationId: randomUUID(), expected: 0, fields: { name: 'Edited' } };
    assert.equal(db.write(edit).record.revision, 1);
    assert.throws(() => db.write({ ...edit, operationId: randomUUID() }), /revision/i);
    db.close();
    db = openCabinetKnowledge(root);
    assert.equal(db.write(edit).committed, false);
    assert.throws(() => db.write({ ...edit, fields: { name: 'Different' } }), /retry differs/i);
    assert.equal(db.resolve([operation.id])[0].name, 'Edited');
  } finally {
    db.close();
  }
});

test('migration rollback, accepted upgrade, identity move, collision and database-only restore', async t => {
  const { default: Database } = await import('better-sqlite3');
  const { migrations, migrate, hash } = await import('../../../../src/knowledge-sqlite/schema.mjs');
  const { restoreSnapshot } = await import('../../../../src/knowledge-sqlite/foundation.mjs');
  const root = cabinet(t);
  const current = path.join(root, '.mutable', 'mutable.db'), cabinetId = randomUUID(), id = randomUUID();
  const old = new Database(current);
  try {
    const steps = migrations.mutable.slice(0, 7);
    migrate(old, 'mutable', { fresh: true, vaultGuid: cabinetId, steps });
    old.prepare('INSERT INTO Entity(guid,name,nameKey) VALUES(?,?,?)').run(id, 'Migration specimen', 'migration specimen');
    const sql = 'CREATE TABLE MustRollback (id INTEGER); INVALID SQL';
    assert.throws(() => migrate(old, 'mutable', { steps: [...steps, { version: 8, sql, checksum: hash(sql) }] }), /syntax error/i);
    assert.equal(old.pragma('user_version', { simple: true }), 7);
    assert.equal(old.prepare("SELECT count(*) AS n FROM sqlite_schema WHERE name='MustRollback'").get().n, 0);
  } finally { old.close(); }
  // An existing matched audit is admitted separately and preserved during upgrade.
  const audit = new Database(path.join(root, '.mutable', 'audit.db'));
  try { migrate(audit, 'audit', { fresh: true, vaultGuid: cabinetId }); }
  finally { audit.close(); }

  const backupRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mutable-db-backup-'));
  t.after(() => fs.rmSync(backupRoot, { recursive: true, force: true }));
  const snapshot = path.join(backupRoot, 'snapshot');
  const first = openCabinetKnowledge(root);
  try {
    assert.equal(first.cabinet, cabinetId);
    assert.equal(first.search({ term: id }).rows[0].id, id);
    assert.equal((await first.backup(snapshot)).scope, 'database-only');
    const copy = path.join(backupRoot, 'copy');
    fs.mkdirSync(copy);
    assert.equal(restoreSnapshot(snapshot, copy).filesIncluded, false);
    assert.throws(() => openCabinetKnowledge(copy), /already active/);
  } finally { first.close(); }

  const restored = openCabinetKnowledge(path.join(backupRoot, 'copy'));
  try { assert.equal(restored.resolve([id])[0].revision, 0); }
  finally { restored.close(); }
  const moved = path.join(backupRoot, 'moved');
  fs.renameSync(root, moved);
  const relocated = openCabinetKnowledge(moved);
  try {
    assert.equal(relocated.cabinet, cabinetId);
    assert.equal(relocated.resolve([id])[0].name, 'Migration specimen');
  } finally { relocated.close(); }
});

test('damaged, incompatible, mismatched and missing stores are refused in place', async t => {
  const { default: Database } = await import('better-sqlite3');
  const { migrate } = await import('../../../../src/knowledge-sqlite/schema.mjs');
  const pathFor = root => path.join(root, '.mutable', 'mutable.db');
  const damaged = cabinet(t);
  const bytes = Buffer.from('Not a database');
  fs.writeFileSync(pathFor(damaged), bytes);
  assert.throws(() => openCabinetKnowledge(damaged), /database/i);
  assert.deepEqual(fs.readFileSync(pathFor(damaged)), bytes);

  const incompatible = cabinet(t);
  const unversioned = new Database(pathFor(incompatible));
  unversioned.exec('CREATE TABLE Unrelated (id INTEGER)');
  unversioned.close();
  assert.throws(() => openCabinetKnowledge(incompatible), /Not a Mutable/);

  const mismatch = cabinet(t);
  const store = openCabinetKnowledge(mismatch);
  store.close();
  const audit = path.join(mismatch, '.mutable', 'audit.db');
  fs.renameSync(audit, audit + '.original');
  const replacement = new Database(audit);
  try { migrate(replacement, 'audit', { fresh: true }); } finally { replacement.close(); }
  assert.throws(() => openCabinetKnowledge(mismatch), /identity mismatch/);
  fs.unlinkSync(pathFor(mismatch));
  assert.throws(() => openCabinetKnowledge(mismatch), /restore it explicitly/);
  assert.equal(fs.existsSync(pathFor(mismatch)), false);
});

test('replacing a store cannot publish from a detached database or retire an audit receipt', async t => {
  const root = cabinet(t);
  const store = openCabinetKnowledge(root);
  try {
    const operation = { id: randomUUID(), operationId: randomUUID(), expected: null, fields: { name: 'Recoverable' } };
    store.write(operation);
    const audit = path.join(root, '.mutable', 'audit.db');
    const saved = audit + '.original';
    assert.throws(() => store.deliverAudit(() => {
      fs.renameSync(audit, saved);
      fs.writeFileSync(audit, 'Different inode', { flag: 'wx' });
    }), /audit database changed/);
    assert.equal(store.write(operation).committed, false, 'Pending receipt must survive loss of the audit file');
    const current = path.join(root, '.mutable', 'mutable.db');
    fs.renameSync(current, current + '.original');
    fs.writeFileSync(current, 'Different inode', { flag: 'wx' });
    assert.throws(() => store.resolve([operation.id]), /database changed/);
    assert.throws(() => store.search(), /database changed/);
  } finally { store.close(); }
});

test('retirement during asynchronous host verification refuses pending reads, writes and acquisitions', async t => {
  const { createDesktopFileService } = await import('../../mutable/cabinet-service.mjs');
  const root = cabinet(t), other = cabinet(t);
  const calls = createDesktopFileService([root, other].map(location => ({ kind: 'cabinet', location })));
  const [first, second] = await calls({ op: 'choices' });
  const activate = choice => calls({ op: 'activate', choice: choice.id, mode: 'open' });
  for (const operation of ['knowledge-acquire', 'knowledge-resolve', 'knowledge-write']) {
    const activation = await activate(first);
    const { ticket } = await calls({ op: 'knowledge-acquire', root: activation.id, role: 'writer' });
    const change = { id: randomUUID(), operationId: randomUUID(), expected: null, fields: { name: 'Refused' } };
    const pending = calls({ op: operation, role: 'writer', root: activation.id, ticket, change, ids: [] });
    const refusal = assert.rejects(pending, /retired/i);
    await calls({ op: 'release-root', root: activation.id });
    const successor = await activate(second);
    await refusal;
    await calls({ op: 'release-root', root: successor.id });
    const reopened = await activate(first);
    const reader = await calls({ op: 'knowledge-acquire', root: reopened.id, role: 'reader' });
    const retained = await calls({ op: 'knowledge-resolve', root: reopened.id, ticket: reader.ticket, ids: [change.id] });
    assert.deepEqual(retained, []);
    await assert.rejects(calls({ op: 'knowledge-write', root: reopened.id, ticket: reader.ticket, change }), /writer capability required/);
    await calls({ op: 'release-root', root: reopened.id });
  }
});
