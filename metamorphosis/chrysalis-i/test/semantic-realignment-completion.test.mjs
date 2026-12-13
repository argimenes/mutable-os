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
  await assert.rejects(pending, /discarded/);
  const reopened = await resolver.openReadOnlyResource('source.ink', target);
  try {
    assert.equal(reopened.editor(target).read(), 'Saved source');
    assert.notEqual(reopened.epoch, reader.epoch);
  } finally { reopened.close(); }
});
