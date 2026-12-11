/** Reproduce two adverse Persistence I outcomes against fd827e83. Run from the
 * repository with its installed dependencies. Every sqlite file lives in a fresh
 * disposable directory. The timing hook delegates both backups to the real driver.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — owner of one database pair.
 * [Continuous activation](../../ontology/glossary.md#concept-continuous-cabinet-activation) — one uninterrupted selection of a prepared Cabinet.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, basename } from 'node:path';
import Database from 'better-sqlite3';
import { openFoundation, restoreSnapshot } from '../../../src/knowledge-sqlite/foundation.mjs';
import { createCabinetKnowledgeAccess } from '../../chrysalis-i/mutable/persistent-knowledge.mjs';

/** Create and deliver a real Entity mutation after the first physical copy has
 * completed. Restore through the admitted foundation and compare the returned
 * durable receipt against an exact canonical lookup. */
async function observeInterleavedRestore() {
  const root = mkdtempSync(join(tmpdir(), 'mutable-pair-review-'));
  const source = join(root, 'source'), snapshot = join(root, 'snapshot'), target = join(root, 'target');
  mkdirSync(source); mkdirSync(target);
  const mutation = { op: 'create', id: randomUUID(), operationId: randomUUID(), name: 'Interleaved Entity' };
  const original = Database.prototype.backup;
  let live, restored, delivered;
  try {
    live = openFoundation({ vault: source, initialize: true });
    Database.prototype.backup = async function (file, ...options) {
      const result = await original.call(this, file, ...options);
      if (basename(file) === 'mutable.db') {
        live.entities(mutation);
        delivered = live.deliverAudit().delivered;
      }
      return result;
    };
    const manifest = await live.backup(snapshot);
    live.close();
    restoreSnapshot(snapshot, target);
    restored = openFoundation({ vault: target });
    return {
      manifestVersion: manifest.version,
      atomicAcrossDatabases: manifest.atomicAcrossDatabases,
      receiptsDeliveredDuringBackup: delivered,
      restoredOutcome: restored.operationOutcome(mutation.operationId).status,
      retryReturnedEntityId: restored.entities(mutation).entity.id === mutation.id,
      entityPresentAfterRetry: !!restored.entities({ op: 'get', id: mutation.id }).entity,
    };
  } finally {
    Database.prototype.backup = original;
    live?.close(); restored?.close();
    rmSync(root, { recursive: true, force: true });
  }
}

/** Delay acquisition until the original Cabinet object has been withdrawn and
 * reselected. Count outgoing requests and listener entries under the old grant. */
async function observeRetiredKnowledgeAccess() {
  const cabinet = { id: 'same-prepared-root' };
  let selected = cabinet, listener, grant;
  const calls = [];
  const transport = {
    signal: new AbortController().signal,
    observeKnowledge(handle) { listener = handle; return () => {}; },
    async call(operation) {
      calls.push(operation);
      if (operation === 'knowledge-acquire') return new Promise(resolve => { grant = resolve; });
      if (operation === 'knowledge-resolve') return [{ id: 'entity' }];
      if (operation === 'knowledge-write') return { id: 'entity' };
    },
  };
  const owner = new AbortController();
  const writer = createCabinetKnowledgeAccess(transport, () => selected)(owner.signal, 'writer');
  let oldObserverEntries = 0;
  writer.reader.observe(() => { oldObserverEntries++; });
  const read = writer.reader.resolve(['entity']);
  selected = undefined;
  selected = cabinet;
  grant({ ticket: 'earlier-ticket' });
  const acceptedOldRead = !!(await read).get('entity');
  await writer.write('entities', { id: 'entity' }, { operationId: randomUUID(), expected: 0 });
  listener({ kind: 'entities', id: 'entity', root: cabinet.id });
  owner.abort();
  return { acceptedOldRead, oldWritesSent: calls.filter(op => op === 'knowledge-write').length, oldObserverEntries };
}

const pair = await observeInterleavedRestore(), activation = await observeRetiredKnowledgeAccess();
console.log(JSON.stringify({ baseline: 'fd827e83d5b8bb14148a0db9788bf7192698e10a', pair, activation }, null, 2));
// These are the historical contradictions. The candidate has separate positive witnesses.
assert.equal(pair.restoredOutcome, 'committed');
assert.equal(pair.entityPresentAfterRetry, false);
assert.equal(activation.acceptedOldRead, true);
assert.equal(activation.oldObserverEntries, 1);
