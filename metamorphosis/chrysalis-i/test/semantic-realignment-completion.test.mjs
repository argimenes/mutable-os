/** Discriminate staged authored copy from an assembly that only places text.
 * Glossary. [Assembly](../../ontology/glossary.md#term-assembly) — one native
 * reversible change in the receiving Document.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { mediaServices } from '../media/convert.mjs';
import { createResolver, memoryStorage, newDocument } from '../application/index.mjs';

/** Use the normal revision-checked resource command and native Save. The test
 * provider supplies a closed authored plan so admission and replay stay real. */
test('one native assembly copies contained multi-Block Standoff and replays the same identities', async () => {
  const { registry, commands } = mediaServices();
  const storage = memoryStorage();
  const resolver = createResolver({ registry, commands, storage });
  const seed = newDocument(crypto.randomUUID(), 'Receiving edition');
  const lease = await resolver.open('receiving.ink', { seed });
  const style = { id: crypto.randomUUID(), type: 'mutable/block-alignment@1', value: 'right' };
  const header = {
    owner: { kind: 'document' }, type: 'mutable/bold@1', value: true,
    meta: { review: 'retained' },
    segments: [
      { block: 'left', order: 0, anchor: { kind: 'range', start: 0, end: 2 } },
      { block: 'right', order: 1, anchor: { kind: 'point', at: 1, affinity: 'after' } },
    ],
  };
  let invalid;
  commands.register({
    key: 'test/copy@1', action: 'structure', args: { type: 'object', additionalProperties: false },
    prepare() {
      return {
        kind: 'assemble',
        create: [{ id: 'left', type: 'core/text@1', text: 'abc', properties: [style] },
          { id: 'right', type: 'core/text@1', text: 'xyz' }],
        place: ['left', 'right'].map((child, i) => ({ child, parent: lease.root.id, role: 'content', index: i + 1 })),
        standoff: [invalid ? { ...header, segments: [...header.segments,
          { block: lease.first.id, order: 2, anchor: { kind: 'range', start: 0, end: 2 } }] } : header],
      };
    },
  });
  const invoke = (key, current) => lease.dispatch(lease.root, key, {},
    { epoch: lease.epoch, revision: lease.revision }, undefined, undefined, current);
  try {
    const publications = [];
    lease.subscribeStructure(lease.root, ({ phase }) => {
      if (phase === 'mount') publications.push(lease.semantics.headers(header.type).length);
    });
    assert.throws(() => invoke('test/copy@1', () => { throw Error('Source changed before admission'); }), /Source changed/);
    assert.equal(lease.revision, 0);
    invalid = true;
    assert.throws(() => invoke('test/copy@1'), /new Text Block/);
    assert.equal(lease.revision, 0);
    invalid = false;
    invoke('test/copy@1');
    assert.equal(lease.revision, 1);
    assert.deepEqual(publications, [1]);
    assert.deepEqual(lease.blockProperties({ owner: lease.owner, id: 'left' }), [style]);
    const authored = lease.semantics.properties();
    assert.equal(authored.length, 1);
    assert.deepEqual(authored[0].meta, header.meta);
    assert.deepEqual(authored[0].segments.map(({ id, ...segment }) => segment), header.segments);
    invoke('core/undo@1');
    assert.equal(lease.semantics.headers(header.type).length, 0);
    assert.throws(() => lease.type({ owner: lease.owner, id: 'left' }));
    invoke('core/redo@1');
    assert.deepEqual(lease.semantics.properties(), authored);
    await lease.save();
    const saved = JSON.parse((await storage.read('receiving.ink')).bytes);
    assert.equal(saved.standoff[0].segments.length, 2);
    assert.equal(saved.blocks.find(block => block.id === 'left').properties[0].id, style.id);
  } finally { lease.close({ discard: true }); }
});

test('non-presented read lease shares current source revisions while refusing all native writes', async () => {
  const storage = memoryStorage();
  const resolver = createResolver({ ...mediaServices(), storage });
  const source = newDocument(crypto.randomUUID(), 'Source with no Window');
  await storage.replace('source.ink', null, JSON.stringify(source));
  const target = { owner: source.owner, id: source.blocks[1].id };
  const reader = await resolver.openReadOnlyResource('source.ink', target);
  try {
    assert.equal(reader.editor(target).read(), 'Source with no Window');
    assert.throws(() => reader.editor(target).dispatch({ kind: 'replace', text: 'No', start: 0, end: 0 }, 0), { code: 'forbidden' });
    assert.throws(() => reader.dispatch(reader.root, 'core/undo@1', {},
      { epoch: reader.epoch, revision: reader.revision }), { code: 'forbidden' });
    assert.throws(() => reader.dispatch(reader.root, 'core/redo@1', {},
      { epoch: reader.epoch, revision: reader.revision }), { code: 'forbidden' });
    assert.throws(() => reader.save(), { code: 'forbidden' });
    const writer = await resolver.open('source.ink');
    try {
      const revised = writer.editor(target);
      revised.dispatch({ kind: 'replace', text: 'Shared ', start: 0, end: 0 }, writer.revision);
      assert.equal(reader.editor(target).read(), 'Shared Source with no Window');
      assert.equal(reader.epoch, writer.epoch);
      assert.equal(writer.needsCloseDecision, true);
      assert.equal(reader.needsCloseDecision, false);
      await writer.save();
    } finally { writer.close({ discard: true }); }
    assert.equal(reader.closed, false);
    assert.equal(reader.editor(target).read(), 'Shared Source with no Window');
  } finally { reader.close(); }
});

test('a separate evidence amendment is attributable, revision checked and optional', async t => {
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { openCabinetKnowledge } = await import('../host/cabinet-knowledge.mjs');
  const root = await mkdtemp(join(tmpdir(), 'completion-evidence-'));
  const writer = openCabinetKnowledge(root);
  t.after(async () => { writer.close(); await rm(root, { recursive: true, force: true }); });
  const actor = { id: crypto.randomUUID(), name: 'Recording Actor', createdUtc: new Date().toISOString() };
  const participant = { actor, check() {}, checkOrigin() {} };
  const evidence = { id: crypto.randomUUID(), op: 'add', expected: null, passage: {
    binding: { key: 'saved.ink', activation: crypto.randomUUID(), token: '1'.repeat(64), document: crypto.randomUUID() },
    block: crypto.randomUUID(), startIndex: 0, endIndex: 1, quote: 'A',
  } };
  const draft = { cabinet: writer.cabinet, id: crypto.randomUUID(), operationId: crypto.randomUUID(), expected: null,
    kind: 'Event', expression: 'An independent statement', participants: [], qualifiers: [], evidenceEdits: [evidence] };
  writer.commitClaim(draft, () => {}, participant, () => {});
  const inspect = () => writer.inspect('claims', draft.id).record;
  const original = inspect().evidence;
  assert.equal(original.length, 1);
  assert.equal(original[0].guid, evidence.id);
  assert.equal(original[0].createdByActorGuid, actor.id);
  const { evidenceEdits, ...plain } = draft;
  writer.commitClaim({ ...plain, expected: 0, operationId: crypto.randomUUID(), expression: 'A revised statement' },
    () => {}, participant);
  assert.deepEqual(inspect().evidence, original);
  const withdraw = { ...plain, expected: 1, operationId: crypto.randomUUID(),
    evidenceEdits: [{ op: 'remove', id: evidence.id, expected: 0 }] };
  assert.throws(() => writer.commitClaim({ ...withdraw, evidenceEdits: [{ op: 'remove', id: evidence.id, expected: 1 }] },
    () => {}, participant), /revision/i);
  assert.deepEqual(inspect().evidence, original);
  writer.commitClaim(withdraw, () => {}, participant);
  assert.equal(writer.commitClaim(withdraw, () => {}, participant).committed, false);
  assert.deepEqual(inspect().evidence, []);
  assert.equal(inspect().id, draft.id);
});

test('a final writer discard retires live and pending readers without preserving unsaved text', async () => {
  const storage = memoryStorage();
  const resolver = createResolver({ ...mediaServices(), storage });
  const source = newDocument(crypto.randomUUID(), 'Saved source');
  await storage.replace('source.ink', null, JSON.stringify(source));
  const target = { owner: source.owner, id: source.blocks[1].id };
  const writer = await resolver.open('source.ink');
  const reader = await resolver.openReadOnlyResource('source.ink', target);
  writer.editor(target).dispatch({ kind: 'replace', text: 'Unsaved ', start: 0, end: 0 }, writer.revision);
  const pending = resolver.openReadOnlyResource('source.ink', target);
  writer.close({ discard: true });
  assert.equal(reader.closed, true);
  // Check the resolver's disposal code. A pending acquisition must be
  // refused even though the independent Open diagnostic has changed.
  await assert.rejects(pending, { code: 'disposed', message: /source writer retired this generation/ });
  const reopened = await resolver.openReadOnlyResource('source.ink', target);
  try {
    assert.equal(reopened.editor(target).read(), 'Saved source');
    assert.notEqual(reopened.epoch, reader.epoch);
  } finally { reopened.close(); }
});

/** Qualify actual Edition detach with an exact persisted citation, two
 * placements and a non-presented reader. An unrelated valid capture must
 * refuse before publishing a replacement or changing receiving history. */
test('detach preserves qualified reference identity and never substitutes a different source capture', async () => {
  const { blockCopyReaderForLease, captureBlockCopy, commitBlockCopy } = await import('../extensions/edition.mts');
  const { cabinetKnowledgeTarget } = await import('../media/knowledge-reference.mjs');
  const storage = memoryStorage();
  const resolver = createResolver({ ...mediaServices(), storage });
  const source = await resolver.open('source.ink', { seed: newDocument(crypto.randomUUID(), 'Citation source.') });
  const other = await resolver.open('other.ink', { seed: newDocument(crypto.randomUUID(), 'Different source.') });
  const receiver = await resolver.open('receiver.ink', { seed: newDocument(crypto.randomUUID(), 'Receiving edition.') });
  const scope = crypto.randomUUID();
  const target = cabinetKnowledgeTarget(crypto.randomUUID(), 'claims', crypto.randomUUID());
  const nameBinding = id => ({ owner: receiver.owner, id });
  const address = { scope, owner: source.owner, block: source.first.id, hint: 'source.ink' };
  const dispatch = (lease, key, args = {}) => lease.dispatch(lease.root, key, args,
    { epoch: lease.epoch, revision: lease.revision });
  let reader;
  try {
    const overlap = {
      owner: { kind: 'document' }, meta: { review: 'copied editorial note' },
      segments: [{ block: source.first.id, anchor: { kind: 'range', start: 0, end: 8 } }],
    };
    source.semantics.dispatch({ ...overlap, kind: 'createProperty', type: 'mutable/claim-reference@1', value: target }, source.revision);
    source.semantics.dispatch({ ...overlap, kind: 'createProperty', type: 'mutable/bold@1', value: true,
      segments: [{ block: source.first.id, anchor: { kind: 'range', start: 4, end: 12 } }] }, source.revision);
    await source.save();
    const sourceBytes = await storage.read('source.ink');
    const beforeSource = JSON.parse(sourceBytes.bytes);
    const first = nameBinding(crypto.randomUUID()), peer = nameBinding(crypto.randomUUID());
    for (const binding of [first, peer])
      dispatch(receiver, 'mutable/insert-block-binding@1', { id: binding.id, source: address });
    await receiver.save();
    const revision = receiver.revision;
    const before = receiver.targets(receiver.root, 'content');
    let publications = 0;
    const stop = receiver.subscribeStructure(receiver.root, () => publications++);
    const substituted = captureBlockCopy(blockCopyReaderForLease(other), other.first);
    assert.throws(() => commitBlockCopy(receiver, substituted, first), /binding source/i);
    assert.equal(receiver.revision, revision);
    assert.equal(receiver.dirty, false);
    assert.equal(publications, 0);
    assert.deepEqual(receiver.targets(receiver.root, 'content'), before);
    assert.deepEqual(receiver.semantics.properties(), []);

    reader = await resolver.openReadOnlyResource('source.ink', source.first);
    const stale = captureBlockCopy(blockCopyReaderForLease(reader), source.first);
    source.editor(source.first).dispatch({ kind: 'replace', start: 0, end: 0, text: 'New ' }, source.revision);
    assert.throws(() => commitBlockCopy(receiver, stale, first), /source changed or retired/i);
    dispatch(source, 'core/undo@1');
    assert.equal(publications, 0);
    assert.equal(receiver.dirty, false);
    const exact = captureBlockCopy(blockCopyReaderForLease(reader), source.first);
    commitBlockCopy(receiver, exact, first);
    stop();

    const after = receiver.targets(receiver.root, 'content');
    const copy = after[1];
    assert.notEqual(copy.id, source.first.id);
    assert.deepEqual(after, [before[0], copy, peer]);
    assert.deepEqual(receiver.settings(peer), address);
    assert.equal(receiver.editor(copy).read(), 'Citation source.');
    const readFromStorage = async () => JSON.parse((await storage.read('receiver.ink')).bytes);
    await receiver.save();
    const persisted = await readFromStorage();
    assert.deepEqual(persisted.standoff.map(({ type, value, meta, segments }) =>
      ({ type, value, meta, anchors: segments.map(({ anchor }) => anchor) })),
    beforeSource.standoff.map(({ type, value, meta, segments }) =>
      ({ type, value, meta, anchors: segments.map(({ anchor }) => anchor) })));
    // Persisted header and segment IDs are local to their Document. Separate
    // new owners can legitimately allocate the same numeric local IDs.
    assert.notEqual(persisted.owner, beforeSource.owner);
    assert.equal(new Set(persisted.standoff.map(mark => mark.id)).size, 2);
    assert.equal(new Set(persisted.standoff.flatMap(mark => mark.segments.map(segment => segment.id))).size, 2);
    assert.ok(persisted.standoff.every(mark => mark.segments.every(segment => segment.block === copy.id)));
    receiver.editor(copy).dispatch({ kind: 'replace', start: 0, end: 0, text: 'Independent ' }, receiver.revision);
    assert.equal(source.editor(source.first).read(), 'Citation source.');
    dispatch(receiver, 'core/undo@1');
    reader.close();
    source.close({ discard: true });
    assert.throws(() => commitBlockCopy(receiver, exact), /source changed or retired/i);
    dispatch(receiver, 'core/undo@1');
    assert.deepEqual(receiver.settings(first), address);
    dispatch(receiver, 'core/redo@1');
    assert.deepEqual(receiver.targets(receiver.root, 'content'), after);
    await receiver.save();
    assert.deepEqual((await readFromStorage()).standoff, persisted.standoff);
    receiver.close();
    const reopened = await resolver.open('receiver.ink');
    try {
      assert.equal(reopened.editor(copy).read(), 'Citation source.');
      assert.deepEqual(reopened.settings(peer), address);
      assert.deepEqual(await storage.read('source.ink'), sourceBytes);
    } finally { reopened.close(); }
  } finally {
    reader?.close();
    source.close({ discard: true });
    other.close({ discard: true });
    receiver.close({ discard: true });
  }
});

/** Delay real resolver acquisition at the provider's read boundary.
 * Retiring that request must leave an independent acquisition eligible. A
 * later live Block withdrawal is visible to the peer without closing its lease. */
test('retired delayed source read cannot publish or retire an eligible peer', async () => {
  let hold = false;
  const reachedRead = Promise.withResolvers();
  const finishRead = Promise.withResolvers();
  const storage = memoryStorage(async (stage, key) => {
    if (stage === 'read' && key === 'source.ink' && hold) {
      reachedRead.resolve();
      await finishRead.promise;
    }
  });
  const { registry, commands } = mediaServices();
  const { makeBlock, relation } = await import('../application/index.mjs');
  const document = newDocument(crypto.randomUUID(), 'Independent peer.');
  const id = crypto.randomUUID();
  document.blocks.push(makeBlock(id, 'core/text@1', { text: 'Selected source.' }));
  document.relations.push(relation(crypto.randomUUID(), 'owned', 'content', document.root, document.owner, id, 1));
  commands.register({ key: 'test/retire-source@1', action: 'structure',
    args: { type: 'object', additionalProperties: false },
    prepare: () => ({ kind: 'assemble', place: [], retire: [id] }) });
  await storage.replace('source.ink', null, JSON.stringify(document));
  const resolver = createResolver({ registry, commands, storage });
  const target = { owner: document.owner, id };
  const lifetime = new AbortController();
  hold = true;
  const retiring = resolver.openReadOnlyResource('source.ink', target, lifetime.signal);
  const peer = resolver.openReadOnlyResource('source.ink', target);
  await reachedRead.promise;
  lifetime.abort();
  hold = false;
  finishRead.resolve();
  await assert.rejects(retiring, { name: 'AbortError' });
  const eligible = await peer;
  const writer = await resolver.open('source.ink');
  try {
    assert.equal(eligible.epoch, writer.epoch);
    assert.equal(eligible.editor(target).read(), 'Selected source.');
    const removed = [];
    eligible.subscribeStructure(eligible.root, change => {
      if (change.phase === 'mount')
        removed.push(!eligible.targets(eligible.root, 'content').some(ref => ref.id === target.id));
    });
    writer.dispatch(writer.root, 'test/retire-source@1', {}, { epoch: writer.epoch, revision: writer.revision });
    assert.deepEqual(removed, [true]);
    assert.throws(() => eligible.type(target));
    assert.equal(eligible.closed, false);
    assert.equal(eligible.editor(eligible.first).read(), 'Independent peer.');
    writer.dispatch(writer.root, 'core/undo@1', {}, { epoch: writer.epoch, revision: writer.revision });
    assert.equal(eligible.editor(target).read(), 'Selected source.');
    writer.dispatch(writer.root, 'core/redo@1', {}, { epoch: writer.epoch, revision: writer.revision });
    await writer.save();
    writer.close();
    assert.equal(eligible.closed, false);
    assert.equal(eligible.editor(eligible.first).read(), 'Independent peer.');
    await assert.rejects(resolver.openReadOnlyResource('source.ink', target), /unavailable|unknown|inactive|missing/i);
  } finally {
    writer.close({ discard: true });
    eligible.close();
  }
});
