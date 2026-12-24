/** Checkpoint I discriminators for authoritative resident actions,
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
import { makeRecord, string, list } from './codec.mjs';
import { executeQuery, queryText } from './query.mjs';
import { createFactaNativeResolver, factaNativeStorage } from './native.mjs';
import {
  newDocument,
  makeBlock,
  relation,
  createResolver,
  installMoveCommand,
} from '@metamorphosis/chrysalis-i1/application';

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

test('W01 exact export despite edit, two local rows, zero full-image work', async (t) => {
  const f = newFixture(t),
    s = f.store,
    resolver = createFactaNativeResolver(s, f.actor);
  const seed = newDocument(fixed(9), 'A😀é');
  seed.blocks.push(makeBlock('other', 'core/text@1', { text: 'Unrelated' }));
  seed.relations.push(relation('other', 'owned', 'content', seed.root, seed.owner, 'other', 1));
  const doc = await resolver.create('one.ink', { seed });
  await doc.save();
  doc.editor(doc.first).dispatch({ kind: 'replace', start: 1, end: 1, text: 'x' }, doc.revision);
  await doc.save();
  const trace = s.metrics.nativeLast;
  const plan = s
    .prepare(
      "EXPLAIN QUERY PLAN SELECT record_key FROM facta_node_index WHERE record_kind='document-binding' AND label=?",
    )
    .all(doc.key);
  t.diagnostic(JSON.stringify({ bindingPlan: plan }));
  assert.ok(plan.some((row) => row.detail.includes('facta_native_binding')));
  const exported = await factaNativeStorage(s, f.actor).read('one.ink');
  assert.equal(exported.bytes, doc.captureForDerivation().bytes);
  t.diagnostic(JSON.stringify(trace));
  assert.equal(trace.changedRecords, 2);
  assert.equal(trace.fullCaptures, 0);
  assert.deepEqual(trace.blocks, ['text']);
  doc.close();
});

import { sourcePage, readSavedExtents } from './gateway.mjs';
import { cabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { parse, decodeValue, toJSON } from './codec.mjs';

/** Compare independent stock full projection against canonical export after
 * the queue has settled. Neither operation participates in installation. */
async function verifyCommitted(f, doc) {
  const result = await factaNativeStorage(f.store, f.actor).read(doc.key);
  assert.equal(result.bytes, doc.captureForDerivation().bytes);
  assert.equal(doc.dirty, false);
  assert.equal(f.store.metrics.nativeLast.remaining, 0);
  return result;
}

test('W02 component and opaque slots, actual creation, structural undo/redo and deletion', async (t) => {
  const f = newFixture(t),
    s = f.store,
    storage = factaNativeStorage(s, f.actor);
  const services = mediaServices();
  installMoveCommand(services.commands);
  const seed = newDocument(fixed(34), 'Élan');
  seed.blocks[1].properties.push({
    id: 'opaque',
    type: 'sample/opaque@1',
    meta: { keep: 1 },
    value: { nested: 'exact' },
  });
  const doc = await createResolver({ ...services, storage }).create('slots.ink', { seed });
  const save = async () => {
    await doc.save();
    return verifyCommitted(f, doc);
  };
  await save();
  doc.changeBlockProperty(doc.first, { kind: 'set', type: 'core/heading@1', value: 2 }, doc.revision);
  await save();
  const editor = doc.editor(doc.first);
  const id = fixed(35),
    foreign = fixed(36);
  doc.dispatch(
    doc.root,
    'mutable/insert-block-binding@1',
    { id, source: { scope: foreign, owner: fixed(37), block: 'text' } },
    { epoch: doc.epoch, revision: doc.revision },
  );
  await save();
  const address = factaAddress(s.cabinetId, 'source-binding', id, doc.owner);
  assert.equal(s.get(address).incidences[1].target.v.cabinet, foreign);
  editor.dispatch({ kind: 'undo' }, doc.revision);
  await save();
  assert.equal(s.get(address), undefined);
  editor.dispatch({ kind: 'redo' }, doc.revision);
  await save();
  for (const serial of [41, 42]) {
    doc.dispatch(
      doc.root,
      'mutable/insert-block-binding@1',
      { id: fixed(serial), source: { scope: foreign, owner: fixed(37), block: 'text' } },
      { epoch: doc.epoch, revision: doc.revision },
    );
  }
  doc.moveChild(doc.root, 'content', { owner: doc.owner, id: fixed(42) }, 0);
  await save();
  doc.moveChild(doc.root, 'content', { owner: doc.owner, id }, 0);
  await save();
  const before = doc.revision;
  editor.dispatch({ kind: 'replace', start: 0, end: 1, text: 'É' }, doc.revision);
  assert.equal(doc.revision, before);
  await save();
  assert.deepEqual(s.metrics.nativeLast.blocks, []);
  doc.close();
});

for (const fault of ['success', 'before-receipt', 'after-commit']) {
  test('W03 queued immutable A then B under ' + fault, async (t) => {
    let stage, first;
    const f = newFixture(t, 'combined', (name) => {
        if (name === stage) {
          stage = undefined;
          throw Error('lost ' + name);
        }
      }),
      s = f.store;
    const doc = await createFactaNativeResolver(s, f.actor).create('queue.ink', { text: 'base' });
    await doc.save();
    const editor = doc.editor(doc.first),
      before = s.revision();
    editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'A' }, doc.revision);
    const expectedA = doc.captureForDerivation().bytes;
    stage = fault;
    const a = doc.save();
    editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'B' }, doc.revision);
    const b = doc.save();
    await Promise.resolve();
    first = { ...s.metrics.nativeLast };
    assert.equal(doc.dirty, true);
    const stateA = factaNativeStorage(s, f.actor).read(doc.key);
    if (fault === 'before-receipt') await assert.rejects(a, /lost/);
    else {
      assert.equal((await a).durability, fault === 'success' ? 'facta-sqlite-full' : 'verified-receipt');
      assert.equal((await stateA).bytes, expectedA);
    }
    await b;
    await verifyCommitted(f, doc);
    assert.equal(s.revision() - before, fault === 'before-receipt' ? 1 : 2);
    assert.equal(editor.read(), 'BAbase');
    t.diagnostic(JSON.stringify({ fault, first, second: s.metrics.nativeLast }));
    editor.dispatch({ kind: 'undo' }, doc.revision);
    assert.equal(doc.dirty, true);
    editor.dispatch({ kind: 'redo' }, doc.revision);
    assert.equal(doc.dirty, false);
    await doc.save();
    await verifyCommitted(f, doc);
    doc.close();
  });
}

test('W04 required rollback, receipt equivalence after amendment and restart, stale writer and activation', async (t) => {
  let inject;
  const f = newFixture(t, 'combined', (stage) => {
      if (stage === inject) throw Error(stage);
    }),
    s = f.store;
  const doc = await createFactaNativeResolver(s, f.actor).create('fault.ink', { text: 'base' });
  await doc.save();
  const other = await createFactaNativeResolver(s, f.actor).open(doc.key);
  const captured = await verifyCommitted(f, doc);
  const op = s
    .prepare('SELECT operation_id FROM facta_receipt ORDER BY rowid DESC LIMIT 1')
    .pluck()
    .get();
  const request = toJSON(decodeValue(parse(s.receiptRequest(op))));
  const editor = doc.editor(doc.first);
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'next' }, doc.revision);
  for (inject of ['before-install', 'required', 'before-receipt', 'after-receipt']) {
    const before = s.revision();
    await assert.rejects(doc.save(), new RegExp(inject));
    assert.equal(s.revision(), before);
    assert.equal(doc.dirty, true);
    assert.deepEqual(await factaNativeStorage(s, f.actor).read(doc.key), captured);
  }
  inject = undefined;
  await doc.save();
  const newer = await verifyCommitted(f, doc);
  other
    .editor(other.first)
    .dispatch({ kind: 'replace', start: 0, end: 0, text: 'stale' }, other.revision);
  await assert.rejects(other.save(), /revision|generation/);
  assert.equal(other.dirty, true);
  other.close({ discard: true });
  const next = f.reopen();
  assert.throws(() => doc.save(), /retired|unavailable/);
  doc.close();
  const grant = next.roleGrant('native', f.actor, request.checkpoint.owner),
    n = next.revision();
  const retry = next.commit(grant, request);
  assert.ok(retry.replay);
  assert.equal(retry.generation, captured.token);
  assert.notEqual(newer.token, retry.generation);
  assert.throws(() => next.commit(grant, { ...request, origin: randomUUID() }), /differs/);
  assert.throws(
    () => next.commit(grant, { ...request, checkpoint: { ...request.checkpoint, sequence: 9 } }),
    /differs/,
  );
  assert.equal(next.revision(), n);
  const otherActor = factaAddress(next.cabinetId, 'actor', fixed(7));
  next.write(next.roleGrant('identification', null), [
    makeRecord(otherActor, 'actor', { name: string('Other') }),
  ]);
  assert.throws(
    () => next.commit(next.roleGrant('native', otherActor, request.checkpoint.owner), request),
    /differs/,
  );
  next.revoke(grant);
  assert.throws(() => next.commit(grant, request), /grant/);
  assert.deepEqual(await factaNativeStorage(next, f.actor).read('fault.ink'), newer);
});

test('W06 saved scalar evidence stays detached through live edits, stale search, reopen and withdrawal', async (t) => {
  let fail = false;
  const f = newFixture(t, 'combined', (stage) => {
    if (fail && stage === 'secondary') throw Error('secondary');
  });
  let s = f.store;
  const entity = factaAddress(s.cabinetId, 'entity', fixed(8));
  s.write(s.roleGrant('knowledge', f.actor), [makeRecord(entity, 'entity', { name: string('Target') })]);
  const seed = newDocument(fixed(9), '😀é Florence');
  seed.schema = 2;
  const doc = await createFactaNativeResolver(s, f.actor).create('source.ink', { seed });
  await doc.save();
  const handle = doc.semantics.dispatch(
    {
      kind: 'createProperty',
      type: 'mutable/entity-reference@1',
      owner: { kind: 'document' },
      value: cabinetKnowledgeTarget(s.cabinetId, 'entities', entity.id),
      segments: [
        { block: 'text', anchor: { kind: 'range', start: 1, end: 3 } },
        { block: 'text', anchor: { kind: 'point', at: 2, affinity: 'before' } },
      ],
    },
    doc.revision,
  ).property;
  await doc.save();
  await verifyCommitted(f, doc);
  const id = doc.semantics.authoredId(handle),
    mark = factaAddress(s.cabinetId, 'standoff-property', id, doc.owner);
  const reader = s.roleGrant('reader', f.actor);
  const saved = () => readSavedExtents(s, reader, mark);
  const first = saved();
  const segmentBefore = s
    .prepare('SELECT segment_key,source_revision FROM facta_standoff_index ORDER BY segment_key')
    .all();
  doc.semantics.dispatch(
    { kind: 'updateProperty', property: handle, meta: { note: 'amendment' } },
    doc.revision,
  );
  await doc.save();
  await verifyCommitted(f, doc);
  assert.deepEqual(
    s.prepare('SELECT segment_key,source_revision FROM facta_standoff_index ORDER BY segment_key').all(),
    segmentBefore,
  );
  const original = saved();
  assert.notEqual(first.generation, original.generation);
  assert.deepEqual(first.segments, original.segments);
  assert.equal(original.segments[0].text, 'é');
  assert.equal(original.segments[1].anchor.at, 2);
  doc.editor(doc.first).dispatch({ kind: 'replace', start: 2, end: 2, text: 'Z' }, doc.revision);
  assert.deepEqual(saved(), original);
  fail = true;
  await doc.save();
  await verifyCommitted(f, doc);
  assert.equal(saved().segments[0].text, 'eŹ');
  assert.equal(sourcePage(s, entity, 0).rows[0].property, id);
  const search = executeQuery(s, reader, queryText([list('fts', 'absent')]));
  assert.equal(search.rows.length, 0);
  assert.equal(search.coverage, 'partial');
  fail = false;
  const verified = saved();
  doc.close();
  s = f.reopen();
  assert.throws(() => readSavedExtents(s, reader, mark), /grant/);
  const fresh = s.roleGrant('reader', f.actor);
  assert.deepEqual(readSavedExtents(s, fresh, mark), verified);
  const restored = await createFactaNativeResolver(s, f.actor).open(verified.path);
  assert.equal(restored.owner, mark.owner);
  assert.equal(restored.editor(restored.first).read(), '😀eŹ Florence');
  restored.semantics.dispatch(
    { kind: 'removeProperty', property: restored.semantics.handleForAuthoredId(id) },
    restored.revision,
  );
  await restored.save();
  await verifyCommitted(f, restored);
  s.rebuild();
  assert.equal(readSavedExtents(s, fresh, mark).status, 'missing');
  assert.equal(executeQuery(s, fresh, queryText([list('fts', 'absent')])).coverage, 'current');
  assert.equal(sourcePage(s, entity, 0).rows.length, 0);
  restored.close();
});

test('W03 pin survives closing its last client without reviving checked offers or retired epochs', async (t) => {
  const f = newFixture(t),
    s = f.store,
    resolver = createFactaNativeResolver(s, f.actor);
  const doc = await resolver.create('pins.ink', { text: 'A' });
  await doc.save();
  const epoch = doc.epoch,
    key = doc.key;
  assert.equal(resolver.readAcknowledgedGeneration(key, epoch), undefined);
  await assert.rejects(
    resolver.openOfferedResource(
      key,
      () => assert.fail('file proof requested'),
      new AbortController().signal,
    ),
    /file observations/,
  );
  doc.editor(doc.first).dispatch({ kind: 'replace', start: 1, end: 1, text: 'B' }, doc.revision);
  const pending = doc.save();
  doc.close({ discard: true });
  await pending;
  assert.throws(() => doc.save());
  const next = await resolver.open(key);
  assert.notEqual(next.epoch, epoch);
  assert.equal(next.editor(next.first).read(), 'AB');
  f.reopen();
  await assert.rejects(resolver.open(key), /retired/);
  next.close();
});

test('W04 damage cannot establish acknowledgement or overwrite a changed constituent', async (t) => {
  let corrupt;
  const f = newFixture(t, 'combined', (stage) => {
    if (stage === 'after-commit' && corrupt) {
      // Simulate independently damaged receipt storage after actual installation.
      f.store.db.exec(
        "UPDATE facta_receipt SET result_sexp='(map)' WHERE rowid=(SELECT max(rowid) FROM facta_receipt)",
      );
      throw Error('interrupt');
    }
  });
  const s = f.store,
    doc = await createFactaNativeResolver(s, f.actor).create('damage.ink', { text: 'saved' });
  await doc.save();
  const before = s.revision();
  doc.editor(doc.first).dispatch({ kind: 'replace', start: 0, end: 0, text: 'new' }, doc.revision);
  corrupt = true;
  await assert.rejects(doc.save(), /integrity/);
  assert.equal(doc.dirty, true);
  assert.equal(s.revision(), before + 1);
  await assert.rejects(doc.save(), /revision|generation/);
  assert.equal(s.revision(), before + 1);
  doc.close({ discard: true });
  s.db.exec(
    "UPDATE facta_record SET digest=printf('%064d',0) WHERE record_key IN (SELECT record_key FROM facta_node_index WHERE record_kind='text-block')",
  );
  await assert.rejects(factaNativeStorage(s, f.actor).read('damage.ink'), /digest/);
});

test('W02 unproven partial schema transition refuses with journal and durable generation intact', async (t) => {
  const f = newFixture(t),
    s = f.store;
  const seed = newDocument(fixed(21), 'hello');
  seed.standoff = [1, 2].map((n) => ({
    id: 'p' + n,
    type: 'mutable/entity-reference@1',
    value: cabinetKnowledgeTarget(s.cabinetId, 'entities', fixed(22)),
    meta: {},
    segments: [{ id: 's' + n, block: 'text', anchor: { kind: 'range', start: n, end: n + 1 } }],
  }));
  const doc = await createFactaNativeResolver(s, f.actor).create('legacy.ink', { seed });
  await doc.save();
  const before = s.revision();
  doc.semantics.dispatch({ kind: 'removeProperty', property: 1 }, doc.revision);
  await assert.rejects(async () => doc.save(), /schema transition/);
  assert.equal(doc.dirty, true);
  assert.equal(s.revision(), before);
  doc.editor(doc.first).dispatch({ kind: 'undo' }, doc.revision);
  assert.equal(doc.dirty, false);
  await doc.save();
  await verifyCommitted(f, doc);
  doc.close();
});
