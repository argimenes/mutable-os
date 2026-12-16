/** Qualify saved Transclusion through a disposable Cabinet and the native host.
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — The selected directory defining qualified address scope.
 * [Echo](../../ontology/glossary.md#term-echo) — The live dependent connection to a separately authored source.
 * [Lease](../../ontology/glossary.md#term-lease) — Access to a live writer for one acquisition lifetime.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { createDesktopFileService } from '../mutable/cabinet-service.mjs';
import { createResolver, makeBlock, memoryStorage, newDocument, openWorkspace, relation } from '../application/public.mts';
import { mediaServices } from '../media/convert.mjs';
import { types } from '@metamorphosis/chrysalis-i1/foundation';
import { blockBindingType, insertBlockBinding } from '../extensions/block-binding.mts';

async function openCabinet(t, options) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'mutable-saved-transclusion-'));
  const files = createDesktopFileService([{ kind: 'folder', location: directory }], undefined, options);
  t.after(async () => {
    files.releaseSession();
    await fs.rm(directory, { recursive: true, force: true });
  });
  const [choice] = await files({ op: 'choices' });
  async function activate(mode) {
    const root = await files({ op: 'activate', choice: choice.id, mode, consent: true });
    const call = (op, body) => files({ op, root: root.id, scope: root.blockBindingScope, ...body });
    return { call, root, address: (owner, block = 'text') => ({ scope: root.blockBindingScope, owner, block }) };
  }
  return { ...await activate('initialise'), activate, directory,
    write: (key, file) => fs.writeFile(path.join(directory, key), JSON.stringify(file)),
  };
}

/** Construct native wire images that have never been opened or saved by this activation. */
function savedText(owner, text, schema = 2) {
  const file = newDocument(owner, text);
  file.schema = schema;
  if (schema === 1) {
    file.root = 'doc';
    file.blocks[0].id = file.root;
    file.relations[0].subject = file.root;
  }
  return file;
}
function withBinding(file, source, id = 'echo') {
  file.blocks.push(makeBlock(id, blockBindingType, source));
  file.relations.push(relation('placement-' + id, 'owned', 'core/content@1', file.root, file.owner, id, file.relations.length));
  return file;
}
const inbound = (call, source) => call('saved-transclusions', { query: { kind: 'inbound', source } });
const outgoing = (call, owner) => call('saved-transclusions', { query: { kind: 'outgoing', owner } });
const readOriginator = (call, source, annotated = true) => call('saved-originator', { source, annotated });

/** Allow ordinary publication to settle before testing exact detached data. */
async function currentObservation(read, accept) {
  const until = performance.now() + 8000;
  do {
    const result = await read();
    if (accept(result)) return result;
    await wait(20);
  } while (performance.now() < until);
  assert.fail('Saved Cabinet observation did not become eligible');
}

test('stock native reconstitution retains an unavailable Originator reference and expires live authority', async t => {
  const { call, directory, root } = await openCabinet(t);
  const storage = {
    read: key => call('read', { key }),
    replace: (key, expected, bytes) => call('replace', { key, expected, bytes }),
  };
  const services = mediaServices();
  const resolver = createResolver({ storage, ...services });
  const workspace = await openWorkspace(memoryStorage(), 'workspace.json', { registry: services.registry });
  const lifetime = new AbortController();
  t.after(() => lifetime.abort());
  const gateway = workspace.createTransclusionGateway(resolver, { lifetime: lifetime.signal, cabinetScope: root.blockBindingScope });
  const participant = { id: 'headless', definition: 'sample/headless@1' };
  const source = await resolver.create('source.ink', { text: 'Unique Originator payload' });
  const receiver = await resolver.create('receiver.ink', { text: 'Receiving text' });
  source.semantics.dispatch({
    kind: 'createProperty', type: types.bold, value: true,
    owner: { kind: 'block', block: source.first.id },
    segments: [{ block: source.first.id, anchor: { kind: 'range', start: 0, end: 6 } }],
  }, source.revision);
  await source.save();
  const address = { scope: root.blockBindingScope, owner: source.owner, block: source.first.id, hint: 'source.ink' };
  const binding = { owner: receiver.owner, id: 'echo' };
  receiver.dispatch(receiver.root, insertBlockBinding, { id: binding.id, source: address },
    { epoch: receiver.epoch, revision: receiver.revision });
  await receiver.save();
  const receiving = JSON.parse((await storage.read(receiver.key)).bytes);
  const authored = receiving.blocks.find(block => block.id === binding.id);
  const edge = receiving.relations.find(edge => edge.object.id === binding.id);
  assert.deepEqual(authored.data, address);
  assert.equal(edge.order, 1);
  assert.deepEqual(edge.object, binding);
  assert.deepEqual(receiving.standoff, []);
  assert.ok(!JSON.stringify(receiving).includes('Unique Originator payload'));

  const issuing = gateway.offerOriginator({ source: { lease: source, route: workspace.addResourceRoute(participant, source) }, target: source.first });
  const echo = gateway.connectEcho(issuing.offer, { receiver: { lease: receiver, route: workspace.addResourceRoute(participant, receiver) }, binding });
  source.close();
  receiver.close();
  assert.equal(echo.signal.aborted, true);
  const sourceKey = path.join(directory, 'source.ink');
  await currentObservation(() => readOriginator(call, address), result => result.status === 'current');
  const savedSource = await fs.readFile(sourceKey);
  await fs.unlink(sourceKey);

  /* <site id="transclusion-ii.reopen-reference" checks="assertion:EchoPersistenceByReference"/> */
  const reopened = await resolver.open('receiver.ink');
  t.after(() => reopened.close({ discard: true }));
  assert.equal(reopened.type(binding), blockBindingType);
  assert.deepEqual(reopened.settings(binding), address);
  assert.deepEqual(reopened.parent(binding), { parent: reopened.root, role: 'content' });
  assert.deepEqual(reopened.targets(reopened.root, 'content')[1], binding);
  assert.equal(reopened.dirty, false);
  await call('rebuild-transclusion-index');
  const unresolved = await currentObservation(
    () => call('saved-transclusions', { query: { kind: 'unresolved' } }), result => result.matches.length === 1);

  assert.deepEqual(unresolved.matches.map(match => match.binding), [binding]);
  assert.equal(unresolved.matches[0].originator.status, 'unobserved');

  await fs.writeFile(sourceKey, savedSource);
  await call('rebuild-transclusion-index');
  const saved = await currentObservation(() => readOriginator(call, address), result => result.status === 'current');
  assert.equal(saved.block.text, 'Unique Originator payload');
  assert.equal(saved.block.segments[0].header.type, types.bold);
  assert.throws(() => gateway.connectEcho(issuing.offer, {
    receiver: { lease: reopened, route: workspace.addResourceRoute(participant, reopened) }, binding,
  }), /retired|closed|expired/i);
  const liveSource = await resolver.open('source.ink');
  t.after(() => liveSource.close({ discard: true }));
  const editor = liveSource.editor(liveSource.first);
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'Unsaved ' }, editor.revision);
  assert.equal(liveSource.dirty, true);
  assert.equal(editor.read(), 'Unsaved Unique Originator payload');
  assert.equal((await readOriginator(call, address)).block.text, 'Unique Originator payload');
});

test('explicit Cabinet reconstruction discovers qualified saved relationships and reads unloaded annotated Text', async t => {
  let builds = 0;
  const { activate, address, call, directory, write } = await openCabinet(t, {
    observeNativeIndex(event) { if (event.stage === 'publication') builds++; },
  });
  const a = address('owner-A'), b = address('owner-B');
  await currentObservation(() => inbound(call, a), result => result.coverage.state === 'complete');
  const source = savedText(a.owner, 'Saved A', 1);
  source.standoff.push({ id: 'mark', type: types.bold, value: true, meta: {},
    segments: [{ id: 'part', block: a.block, anchor: { kind: 'range', start: 0, end: 5 } }] });
  await fs.mkdir(path.join(directory, 'receivers'));
  await write('a.ink', source);
  await write('b.ink', savedText(b.owner, 'Saved B'));
  await write('receivers/one.json', withBinding(withBinding(savedText('one', ''), a), a, 'another'));
  await write('receivers/two.ink', withBinding(savedText('two', ''), b));
  await write('other.json', { ordinaryJson: true });
  assert.deepEqual((await inbound(call, a)).matches, []);

  /* <site id="transclusion-ii.rebuild-witness" checks="assertion:CabinetSavedTransclusionDiscovery"/> */
  const limited = await call('rebuild-transclusion-index', { maxEntries: 1 });
  assert.equal(limited.state, 'partial');
  assert.equal(limited.entryLimitReached, true);
  await call('rebuild-transclusion-index');
  const result = await currentObservation(() => inbound(call, { ...a, hint: 'b.ink' }),
    result => result.coverage.state === 'complete' && result.matches.length === 2);
  assert.equal(result.coverage.state, 'complete');
  assert.equal(result.coverage.nativeFiles, 4);
  assert.equal(result.matches.length, 2);
  assert.deepEqual(result.matches.map(row => row.binding.id).sort(), ['another', 'echo']);
  assert.ok(result.matches.every(row => row.binding.owner === 'one' && row.receiving.status === 'current'));
  assert.deepEqual((await outgoing(call, 'two')).matches.map(row => row.source), [b]);
  assert.deepEqual((await inbound(call, b)).matches.map(row => row.binding.owner), ['two']);
  const completedBuilds = builds;
  assert.equal(completedBuilds, 4);
  const saved = await readOriginator(call, a);
  assert.equal(saved.status, 'current');
  assert.equal(saved.block.text, 'Saved A');
  assert.equal(saved.block.segments[0].header.id, 'mark');
  assert.equal((await readOriginator(call, b, false)).block.ref.owner, 'owner-B');
  assert.equal((await readOriginator(call, { ...a, block: 'missing' })).status, 'missing');
  assert.equal((await readOriginator(call, { ...a, scope: 'other-cabinet' })).status, 'foreign-scope');
  assert.equal(builds, completedBuilds);

  await call('release-root');
  const next = await activate('open');
  assert.deepEqual(next.address(a.owner), a);
  assert.equal((await inbound(next.call, a)).coverage.state, 'complete');
  assert.deepEqual((await inbound(next.call, a)).matches, result.matches);
  assert.equal((await readOriginator(next.call, a)).block.text, 'Saved A');
  assert.equal(builds, completedBuilds);
});

test('stock publication removes obsolete inverse references and reports stale and ambiguous evidence', async t => {
  let holdReceiving;
  const { call, address, write } = await openCabinet(t, {
    async beforeNativeCommit(attempt) { if (attempt.key === 'receiver.ink') await holdReceiving; },
  });
  const a = address('A'), b = address('B');
  await write('a.ink', savedText(a.owner, 'A'));
  await write('b.ink', savedText(b.owner, 'B'));
  const receiving = source => withBinding(savedText('receiver', 'Receiving'), source);
  await write('receiver.ink', receiving(a));
  await call('rebuild-transclusion-index');
  await currentObservation(() => inbound(call, a), result => result.coverage.state === 'complete' && result.matches.length === 1);
  const old = await call('read', { key: 'receiver.ink' });

  /* <site id="transclusion-ii.publication-witness" checks="assertion:CurrentSavedTransclusionEdition"/> */
  const saved = await call('replace', { key: 'receiver.ink', expected: old.token, bytes: JSON.stringify(receiving(b)) });
  assert.equal(saved.edition.status, 'unavailable');
  await currentObservation(() => inbound(call, b), result => result.coverage.state === 'complete' && result.matches.length === 1);
  const before = await inbound(call, a);
  assert.equal(before.coverage.state, 'complete');
  assert.deepEqual(before.matches, []);
  assert.equal((await inbound(call, b)).matches[0].source.owner, 'B');

  await write('receiver.ink', receiving(a));
  let resumeReceiving;
  holdReceiving = new Promise(resolve => { resumeReceiving = resolve; });
  t.after(resumeReceiving);
  await call('read', { key: 'receiver.ink' }); // A targeted read observes the changed binding.
  const stale = await inbound(call, b);
  assert.equal(stale.coverage.state, 'partial');
  assert.equal(stale.matches[0].receiving.status, 'stale');
  resumeReceiving();
  await currentObservation(() => inbound(call, a), value => value.matches[0]?.receiving.status === 'current');
  await write('b-duplicate.ink', savedText(b.owner, 'Ambiguous B'));
  await call('rebuild-transclusion-index');
  assert.equal((await inbound(call, a)).matches[0].receiving.status, 'current');
  const ambiguous = await inbound(call, b);
  assert.deepEqual(ambiguous.matches, []);
  assert.equal(ambiguous.subject.status, 'ambiguous');
  assert.equal((await readOriginator(call, b)).status, 'ambiguous');
});
