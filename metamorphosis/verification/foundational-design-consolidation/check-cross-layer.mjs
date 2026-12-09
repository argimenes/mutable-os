/** Independently exercise public semantic and application entry points together.
 * The same resident is accessed through two revocable leases with different grants.
 * A Cell consumer receives only the documented read and subscription capabilities.
 *
 * Glossary
 * [Cell](../../ontology/glossary.md#term-cell) — identity of one scalar in one projection.
 * [Lease](../../ontology/glossary.md#term-lease) — independently revocable access to one resident Document.
 * [Epoch](../../ontology/glossary.md#term-epoch) — identity of one residency, renewed after cold opening.
 */
import assert from 'node:assert/strict';
import { createRegistry, createCellProjection } from '../../chrysalis-i/index.ts';
import { installFoundation, types } from '../../chrysalis-i/extensions/foundation.ts';
import {
  argumentsOf,
  captureInvocation,
  commandKey,
  commandRegistry,
  createResolver,
  installCommands,
  memoryStorage,
  newDocument,
} from '../../chrysalis-i/application/index.mjs';

const registry = createRegistry();
installFoundation(registry);
registry.install({
  blocks: [
    {
      key: 'sample/caption@1',
      capabilities: ['document.content'],
      roles: registry.block(types.text).roles,
    },
  ],
});
const commands = commandRegistry();
installCommands(commands);
commands.register({
  key: 'sample/caption-only@1',
  args: argumentsOf(),
  action: 'structure',
  prepare: () => ({
    kind: 'assemble',
    create: [{ id: 'caption', type: 'sample/caption@1', settings: { title: 'Sea' } }],
    place: [{ child: 'caption', parent: 'doc', role: 'content', index: 1 }],
    retire: ['text'],
  }),
});
const storage = memoryStorage();
const resolver = createResolver({
  registry,
  commands,
  storage,
  authorize: ({ actor, action }) => actor !== 'reader' || action === 'save',
});
const initial = newDocument('Harbour', 'A😀😀Z' + 'x'.repeat(512));
const writer = await resolver.create('harbour.ink', { seed: initial });
// A preparation may expire while an occurrence is closing. Its final lifetime
// check can revoke its own lease; the surviving sibling must retain the original revision.
const transient = await resolver.open('harbour.ink');
let expectedRevisionReads = 0;
const captured = {
  epoch: transient.epoch,
  get revision() {
    expectedRevisionReads++;
    return 0;
  },
};
assert.throws(
  () =>
    transient.dispatch(
      transient.first,
      commandKey('replace'),
      { start: 0, end: 0, text: 'stale' },
      captured,
      undefined,
      undefined,
      () => transient.close(),
    ),
  (error) => error.code === 'disposed',
);
assert.equal(expectedRevisionReads, 1);
assert.equal(writer.revision, 0);
const reader = await resolver.open('harbour.ink', { actor: 'reader' });
const text = reader.editor(reader.first);
const ranges = [];
const source = {
  get length() {
    return text.length;
  },
  get revision() {
    return text.revision;
  },
  get publishing() {
    return text.publishing;
  },
  subscribe: text.subscribe,
  readRange(start, end) {
    ranges.push([start, end]);
    return text.readRange(start, end);
  },
};
const cells = createCellProjection(source);
assert.equal(ranges.length, 0);
const first = cells.at(0);
const emoji1 = cells.at(1);
const emoji2 = cells.at(2);
assert.equal(emoji1.scalar, emoji2.scalar);
assert.notEqual(emoji1, emoji2);
assert.equal(ranges.length, 1);
cells.at(cells.length - 1);
assert.equal(ranges.length, 2);
assert.equal(text.unitAt(2), 3);
assert.throws(() => text.scalarAt(2));
assert.throws(
  () => text.dispatch({ kind: 'replace', start: 0, end: 1, text: 'X' }, reader.revision),
  (e) => e.code === 'forbidden',
);
const writableText = writer.editor(writer.first);
writableText.dispatch({ kind: 'replace', start: 1, end: 2, text: '' }, writer.revision);
assert.equal(cells.at(1), emoji2);
writableText.dispatch({ kind: 'undo' }, writer.revision);
assert.notEqual(cells.at(1), emoji1);
assert.equal(cells.at(2), emoji2);
assert.equal(cells.at(0), first);
assert(ranges.every(([start, end]) => end - start <= 256));

const aborter = new AbortController();
const invocation = captureInvocation(reader, reader.root, {}, aborter.signal);
aborter.abort();
assert.throws(() => invocation.discover(), /closed/);
assert.equal(reader.revision, 2);
let editorCloses = 0;
text.subscribe(
  () => {},
  () => editorCloses++,
);
reader.close();
assert.equal(editorCloses, 1);
assert.equal(cells.length, 0);
assert.equal(cells.at(0), undefined);
assert.equal(writableText.read(), initial.blocks[1].data.text);
cells.dispose();

const version = (resource) => ({ epoch: resource.epoch, revision: resource.revision });
const invoke = (resource, key) => resource.dispatch(resource.root, key, {}, version(resource));
const secondReader = await resolver.open('harbour.ink', { actor: 'reader' });
const stale = version(writer);
invoke(writer, 'sample/caption-only@1');
assert.equal(writer.first, undefined);
assert(writer.describe().some((d) => d.key === commandKey('save') && d.available));
assert.throws(
  () => writer.dispatch(writer.root, commandKey('undo'), {}, stale),
  (e) => e.code === 'stale',
);
assert.throws(() => writableText.read(), /retired/i);
const beforeSaveRevision = writer.revision;
await secondReader.save();
assert.equal(writer.dirty, false);
const saved = JSON.parse((await storage.read('harbour.ink')).bytes);
assert.equal(saved.rev, beforeSaveRevision);
assert.deepEqual(
  saved.blocks.map((b) => b.id),
  ['doc', 'caption'],
);
assert.equal(saved.blocks[1].rev, beforeSaveRevision);
assert.equal(saved.blocks[1].data.title, 'Sea');
const epoch = writer.epoch;
secondReader.close();
writer.close();
const cold = await resolver.open('harbour.ink');
assert.notEqual(cold.epoch, epoch);
assert.equal(cold.first, undefined);
assert.equal(cold.revision, beforeSaveRevision);
assert.equal(cold.settings({ owner: cold.owner, id: 'caption' }).title, 'Sea');
assert.equal(cold.dirty, false);
cold.close();
const invalidFile = newDocument('future');
invalidFile.rev = 1;
invalidFile.blocks[1].rev = 9;
await assert.rejects(resolver.create('future.ink', { seed: invalidFile }), /Block revision/);
assert.equal((await storage.read('future.ink')) == null, true);
console.log(
  JSON.stringify({
    boundedReads: ranges,
    editorCloses,
    finalProjectionLength: cells.length,
    savedRevision: saved.rev,
    coldBlocks: saved.blocks.map((b) => b.id),
  }),
);
