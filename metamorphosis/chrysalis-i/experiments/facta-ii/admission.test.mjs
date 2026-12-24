/** Native Admission I discriminators for authoritative resident actions,
 * graph receipt recovery, saved evidence and exact wire reconstruction.
 * Glossary: ../../../ontology/glossary.md#term-qualification,
 * #concept-projection, #term-checkpoint.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { openFactaCabinet, factaAddress } from './store.mjs';
import { makeRecord, string } from './codec.mjs';

import { createFactaNativeResolver, factaNativeStorage } from './native.mjs';
import { newDocument, createResolver } from '@metamorphosis/chrysalis-i1/application';

import { mediaServices } from '@metamorphosis/chrysalis-i1/media';

const fixed = (n) => 'aaaaaaaa-0000-4000-8000-' + String(n).padStart(12, '0');
function newFixture(t, profile = 'combined', fault) {
  const directory = mkdtempSync(join(tmpdir(), 'fei-qualification-'));
  let store = openFactaCabinet(directory, { create: true, profile, cabinetId: fixed(0), fault });
  const actor = factaAddress(store.cabinetId, 'actor', fixed(1));
  store.write(store.roleGrant('identification', null), [
    makeRecord(actor, 'actor', { name: string('Actor') }),
  ]);
  t.after(() => {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  });
  return {
    directory,
    actor,
    get store() {
      return store;
    },
    reopen() {
      store.close();
      store = openFactaCabinet(directory, { fault });
      return store;
    },
  };
}
import { digest, serializeRecord, parseRecord, fromJSON, toJSON, integer } from './codec.mjs';
import { unpackText, maxRecordBytes } from './economy-format.mjs';
import { checkpointProviders } from '../../application/checkpoint-route.mts';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
const key = 'admission.ink';
/** Optional baseline comparison uses the pinned resolver and wire provider
 * on this same disposable transaction. No earlier Cabinet is ever opened. */
async function checkpointControl(store, actor) {
  const root = process.env.FNA_CHECKPOINT;
  if (!root) return;
  assert.equal(
    execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    '99ac950b30eae0b324245669950f0dd8321a50f5',
  );
  const old = await import(resolve(root, 'metamorphosis/chrysalis-i/experiments/facta-ii/native.mjs'));
  return old.createFactaNativeResolver(store, actor);
}

/** Establish an exact checkpoint with opaque provider data, two different
 * scalar affinities, and a qualified external binding. Return no live lease. */
async function establish(t) {
  const f = newFixture(t),
    s = f.store,
    storage = factaNativeStorage(s, f.actor);
  const resolver = createResolver({ ...mediaServices(), storage });
  const seed = newDocument(fixed(11), 'A😀é漢');
  seed.schema = 2;
  seed.blocks[1].properties.push({
    id: 'opaque',
    type: 'sample/opaque@1',
    value: { n: 0.25, extra: ['é', true] },
    meta: {},
  });
  seed.standoff.push({
    id: 'p1',
    owner: { kind: 'document' },
    order: 0,
    type: 'mutable/entity-reference@1',
    value: { id: fixed(21) },
    meta: {},
    segments: ['before', 'after'].map((affinity, order) => ({
      id: 's' + (order + 1),
      order,
      block: 'text',
      anchor: { kind: 'point', at: 2, affinity },
    })),
  });
  const doc = await resolver.create(key, { seed });
  doc.dispatch(
    doc.root,
    'mutable/insert-block-binding@1',
    { id: fixed(35), source: { scope: fixed(36), owner: fixed(37), block: 'text' } },
    { epoch: doc.epoch, revision: doc.revision },
  );
  await doc.save();
  const bytes = doc.captureForDerivation().bytes;
  doc.close();
  return { s, storage, resolver, bytes, owner: seed.owner, actor: f.actor };
}
test('FNA W01 one owner decode, exact opaque export and cold first Save', async (t) => {
  const { s, storage, resolver, bytes, owner, actor } = await establish(t);
  const old = await checkpointControl(s, actor);
  if (old) {
    const baseline = await old.open(key);
    assert.equal(baseline.captureForDerivation().bytes, bytes);
    baseline.close();
    t.diagnostic('Checkpoint opaque and qualified source bytes equal');
  }
  const before = s.metrics.canonicalReads,
    original = storage.read;
  storage.read = () => assert.fail('whole external read');
  const [doc, other] = await Promise.all([resolver.open(key), resolver.open(key)]);
  assert.notEqual(doc, other);
  assert.equal(doc.epoch, other.epoch);
  assert.equal(doc.owner, owner);
  assert.equal(
    s.metrics.canonicalReads - before,
    s.prepare('SELECT count(*) FROM facta_node_index WHERE logical_owner_key=?').pluck().get(owner),
  );
  const reader = await resolver.openReadOnlyResource(key, doc.first);
  assert.equal(reader.epoch, doc.epoch);
  await assert.rejects(async () => reader.save());
  reader.close();
  assert.equal(bytes, doc.captureForDerivation().bytes);
  await assert.rejects(resolver.create('collision.ink', { seed: newDocument(owner) }), /already bound/);
  const epoch = doc.epoch;
  other.close();
  const editor = doc.editor(doc.first);
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'Y' }, doc.revision);
  await doc.save();
  assert.equal(s.metrics.nativeLast.changedRecords, 4);
  storage.read = original;
  assert.equal((await original(key)).bytes, doc.captureForDerivation().bytes);
  doc.close();
  const next = await resolver.open(key);
  assert.notEqual(next.epoch, epoch);
  next.close();
});
test('FNA W03 revoked, cancelled and competing leases never revive a stale observation', async (t) => {
  const { s, resolver, storage, actor, owner } = await establish(t);
  const controller = new AbortController(),
    cancelled = resolver.openReadOnlyResource(key, { owner, id: 'text' }, controller.signal);
  controller.abort();
  await Promise.resolve();
  const duringHandoff = resolver.currentResidentLocation(owner);
  await assert.rejects(cancelled);
  assert.equal(duringHandoff, undefined, 'cancelled waiter must not publish an owner');
  assert.equal(resolver.currentResidentLocation(owner), undefined);
  const joined = new AbortController();
  const cancelledJoin = resolver.openReadOnlyResource(key, { owner, id: 'text' }, joined.signal);
  const surviving = resolver.open(key);
  joined.abort();
  await assert.rejects(cancelledJoin);
  const first = await surviving;
  assert.equal(resolver.currentResidentLocation(owner), key);
  const writer = await createFactaNativeResolver(s, actor).open(key);
  writer
    .editor(writer.first)
    .dispatch({ kind: 'replace', start: 0, end: 0, text: '!' }, writer.revision);
  await writer.save();
  await assert.rejects(resolver.open(key), /generation/);
  first.close();
  writer.close();
  const provider = checkpointProviders.get(storage),
    load = provider.load;
  let release;
  const gate = new Promise((resolve) => (release = resolve));
  const competing = await createFactaNativeResolver(s, actor).open(key);
  provider.load = async (name) => {
    const value = await load(name);
    await gate;
    return value;
  };
  const stale = resolver.open(key);
  competing
    .editor(competing.first)
    .dispatch({ kind: 'replace', start: 0, end: 0, text: '?' }, competing.revision);
  await competing.save();
  release();
  await assert.rejects(stale, /generation/);
  competing.close();
  assert.equal(resolver.currentResidentLocation(owner), undefined);
  const retired = resolver.open(key);
  s.close();
  await assert.rejects(retired, /retired/);
});
/** Damage a disposable row only. Re-sign logical damage to distinguish
 * storage integrity from independent semantic checks. Roll back each trial. */
test('FNA W02 reject damaged graph before publication without repair', async (t) => {
  const { s, resolver, owner, actor } = await establish(t);
  const old = await checkpointControl(s, actor);
  const damage = [
    ['packed', 'text-block', () => Buffer.from('broken')],
    ['canonical', 'text-block', (r) => serializeRecord(r) + ' '],
    ['missing', 'text-block', () => null],
    [
      'count',
      'document-binding',
      (r) => {
        r.fields.recordCount = integer(1);
      },
    ],
    [
      'token',
      'document-binding',
      (r) => {
        r.fields.token = string(fixed(29));
      },
    ],
    [
      'root',
      'document-block',
      (r) => {
        r.incidences = [
          {
            id: 'unexpected',
            role: 'extra',
            family: 'binding',
            order: null,
            target: { t: 'reference', v: r.address },
          },
        ];
      },
    ],
    [
      'unsupported',
      'text-block',
      (r, v) => {
        v.type = 'missing/type@1';
      },
    ],
    [
      'duplicate',
      'text-block',
      (r, v) => {
        v.id = 'wrong';
      },
    ],
    [
      'wrong-source',
      'source-binding',
      (r) => {
        r.incidences[1].target.v.cabinet = fixed(18);
      },
    ],
    [
      'wrong-order',
      'block-relation',
      (r) => {
        r.incidences[0].order = 987;
      },
    ],
    [
      'disconnected',
      'block-relation',
      (r) => {
        r.incidences[0].target.v.id = 'absent';
      },
    ],
    [
      'segment',
      'standoff-segment',
      (r) => {
        r.fields.anchor = fromJSON({ kind: 'point', at: 99, affinity: 'before' }, true);
      },
    ],
    [
      'text-generation',
      'standoff-segment',
      (r) => {
        r.fields.generation = string('other');
      },
    ],
    [
      'rank',
      'text-block',
      (r) => {
        r.fields.wireIndex = integer(0);
      },
    ],
    [
      'signed-zero',
      'block-property',
      (r, v) => {
        v.value.n = -0;
      },
    ],
    [
      'unsafe-integer',
      'block-property',
      (r, v) => {
        v.value.n = 2 ** 54;
      },
    ],
  ];
  for (const [name, kind, change] of damage) {
    const row = s
      .prepare(
        'SELECT r.* FROM facta_record r JOIN facta_node_index n USING(record_key) WHERE n.record_kind=? LIMIT 1',
      )
      .get(kind);
    const record = parseRecord(unpackText(row.sexp, maxRecordBytes)),
      wire = toJSON(record.fields.wire);
    const special = change(record, wire);
    record.fields.wire = fromJSON(wire, true);
    s.db.exec('SAVEPOINT damage');
    try {
      if (special === null) s.prepare('DELETE FROM facta_record WHERE record_key=?').run(row.record_key);
      else {
        const sexp = special ?? serializeRecord(record);
        s.prepare('UPDATE facta_record SET sexp=?,digest=? WHERE record_key=?').run(
          sexp,
          digest(sexp),
          row.record_key,
        );
      }
      const before = s.prepare('SELECT total_changes()').pluck().get();
      await assert.rejects(resolver.open(key), undefined, name);
      assert.equal(resolver.currentResidentLocation(owner), undefined);
      assert.equal(s.prepare('SELECT total_changes()').pluck().get(), before);
      t.diagnostic('refused ' + name);
      if (old) {
        const baseline = await old.open(key).catch(() => undefined);
        t.diagnostic('Checkpoint ' + name + ' ' + (baseline ? 'admitted' : 'refused'));
        baseline?.close();
      }
    } finally {
      s.db.exec('ROLLBACK TO damage; RELEASE damage');
    }
  }
  const valid = await resolver.open(key);
  valid.close();
});

import { parseCheckpointRecord } from './codec.mjs';
test('FNA W01 body proof equals independent normalized codec for every kind present', async (t) => {
  const { s } = await establish(t);
  let checked = 0;
  for (const row of s.prepare('SELECT sexp FROM facta_record').all()) {
    const source = unpackText(row.sexp, maxRecordBytes);
    const proof = parseCheckpointRecord(source);
    const original = parseRecord(source);
    assert.deepEqual(proof.record, original);
    assert.equal(proof.body, digest(serializeRecord({ ...original, revision: 0, attribution: {} })));
    checked++;
  }
  t.diagnostic('independent body proofs ' + checked);
});
