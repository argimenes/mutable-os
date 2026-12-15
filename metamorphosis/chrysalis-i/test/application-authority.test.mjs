/**
 * Exercise the application boundary headlessly. Use a real registry, writer, binding and
 * independently acquired leases. A private seam in the final test supplies an extra runtime
 * Editor operation to model a future capability without exposing it through the public SDK.
 *
 * Glossary
 * [Lease](../../ontology/glossary.md#term-lease) — revocable actor access to a resident Document.
 * [Epoch](../../ontology/glossary.md#term-epoch) — identity of one load.
 * [Checkpoint](../../ontology/glossary.md#term-checkpoint) — the saved content identity captured with the bytes.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCellProjection, createRegistry } from '@metamorphosis/chrysalis-i1';
import { installFoundation, types } from '@metamorphosis/chrysalis-i1/foundation';
import {
  argumentsOf,
  commandKey,
  commandRegistry,
  createResolver,
  installCommands,
  memoryStorage,
  newDocument,
} from '@metamorphosis/chrysalis-i1/application';
import { reconstruct } from '../application/document.mts';
import { createResidentLease } from '../application/lease.mts';
import { commandAdmission } from '../application/commands.mts';

/** Install a legal non-text content Block so the foundation Document's one-child minimum
 * stays satisfied throughout the first and last Text Block transitions. */
function createFixture(storage = memoryStorage()) {
  const registry = createRegistry();
  installFoundation(registry);
  registry.install({
    blocks: [
      {
        key: 'sample/figure@1',
        capabilities: ['document.content'],
        roles: registry.block(types.text).roles,
      },
    ],
  });
  const commands = commandRegistry();
  installCommands(commands);
  for (const [key, plan] of [
    [
      'sample/add-text@1',
      {
        kind: 'assemble',
        create: [{ id: 'line', type: types.text, text: 'one' }],
        place: [{ child: 'line', role: 'content', index: 1 }],
      },
    ],
    ['sample/remove-text@1', { kind: 'assemble', place: [], retire: ['line'] }],
  ]) {
    commands.register({ key, action: 'structure', contextual: true, args: argumentsOf(), prepare: (_args, state) => ({
      ...plan, place: plan.place.map(edge => ({ ...edge, parent: state.root.id })),
    }) });
  }
  const resolver = createResolver({
    registry,
    commands,
    storage,
    authorize: ({ actor, action }) => actor !== 'observer' || action === 'save',
  });
  return { registry, commands, resolver, storage };
}

/** Capture the active owner's exact version for this synchronous headless request. */
function invokeRoot(lease, key) {
  return lease.dispatch(lease.root, key, {}, { epoch: lease.epoch, revision: lease.revision });
}

test('non-text Document survives first and last text, structural replay, manual save and cold load', async () => {
  const { resolver, storage } = createFixture();
  const seed = newDocument('headless');
  seed.blocks[1].type = 'sample/figure@1';
  seed.blocks[1].data = { caption: 'harbour' };
  seed.blocks[1].rev = 7;
  seed.rev = 9;
  const doc = await resolver.create('chart.ink', { seed });
  const observer = await resolver.open('chart.ink', { actor: 'observer' });
  const epoch = doc.epoch;
  const revisions = [];
  observer.subscribeOwner('revision', (state) => revisions.push(state.revision));
  assert.equal(doc.first, undefined);
  assert(doc.dirty);
  await doc.save();
  assert(!doc.dirty);
  assert(!observer.describe().some((d) => d.action === 'edit' && d.available));
  assert.throws(
    () => invokeRoot(observer, 'sample/add-text@1'),
    (e) => e.code === 'forbidden',
  );
  invokeRoot(doc, 'sample/add-text@1');
  const ref = { owner: doc.owner, id: 'line' };
  const editor = doc.editor(ref);
  editor.dispatch({ kind: 'replace', start: 0, end: 3, text: 'two' }, doc.revision);
  const changedAt = doc.revision;
  editor.dispatch({ kind: 'annotate', start: 1, end: 3, type: types.red }, doc.revision);
  await doc.save();
  let file = JSON.parse((await storage.read('chart.ink')).bytes);
  assert.equal(file.blocks.find((b) => b.id === ref.id).rev, changedAt + 1);
  assert.equal(file.blocks.find((b) => b.id === 'text').rev, 7);
  invokeRoot(doc, 'sample/remove-text@1');
  assert.throws(() => editor.read(), /retired/i);
  assert.throws(() => editor.dispatch({ kind: 'undo' }, doc.revision), /retired/i);
  invokeRoot(doc, commandKey('undo'));
  assert.equal(editor.read(), 'two');
  invokeRoot(doc, commandKey('redo'));
  await observer.save();
  assert(!doc.dirty);
  assert.deepEqual(revisions, [10, 11, 12, 13, 14, 15]);
  file = JSON.parse((await storage.read('chart.ink')).bytes);
  assert.equal(file.rev, 15);
  assert.equal(file.standoff.length, 0);
  assert.deepEqual(
    file.blocks.map((b) => b.id),
    [seed.root, 'text'],
  );
  observer.close();
  doc.close();
  const cold = await resolver.open('chart.ink');
  assert.notEqual(cold.epoch, epoch);
  assert.equal(cold.first, undefined);
  assert.equal(cold.revision, 15);
  assert.equal(cold.oldestUndoableRevision, undefined);
  assert(!cold.dirty);
  assert.equal(cold.settings({ owner: cold.owner, id: 'text' }).caption, 'harbour');
  await cold.save();
  assert.deepEqual(JSON.parse((await storage.read('chart.ink')).bytes), file);
  cold.close();
});

test('a future own Editor member stays behind the restricted lease port', () => {
  const { registry, commands } = createFixture();
  const resident = reconstruct(registry, newDocument('test'), false);
  const runtime = resident.runtime;
  const source = runtime.editor(resident.first);
  const extended = Object.create(null, Object.getOwnPropertyDescriptors(source));
  Object.defineProperty(extended, 'grantNewMutation', {
    enumerable: true,
    value: () => {
      throw Error('exposed');
    },
  });
  resident.runtime = { ...runtime, editorIfAvailable: () => extended };
  const lease = createResidentLease(
    resident,
    resident.first,
    'reader',
    {
      key: 'test.ink',
      stored: () => false,
      isFinalClient: () => true,
      releaseClient: (cleanup) => cleanup(),
    },
    { registry, commands: commandAdmission(commands), authorize: () => false },
  );
  try {
    const port = lease.editor(resident.first);
    assert(Object.keys(extended).includes('grantNewMutation'));
    assert(!('grantNewMutation' in port));
    assert(Object.isFrozen(port));
    assert.throws(
      () => port.dispatch({ kind: 'replace', start: 0, end: 0, text: 'x' }, 0),
      (e) => e.code === 'forbidden',
    );
    assert.equal(source.length, 0);
    assert(!('dispatch' in commands));
  } finally {
    lease.close({ discard: true });
    runtime.dispose();
  }
});

test('lease closure ends dependent readers once and leaves a sibling editor active', async () => {
  const { resolver } = createFixture();
  const first = await resolver.create('shared.ink', { text: 'xy' });
  const peer = await resolver.open('shared.ink');
  const editor = first.editor(first.first);
  const projection = createCellProjection(editor);
  const cell = projection.at(0);
  let ended = 0;
  editor.subscribeOwner(
    'revision',
    () => {},
    () => ended++,
  );
  const explicit = editor.subscribe(
    () => {},
    () => ended++,
  );
  explicit();
  first.close();
  assert.equal(ended, 1);
  assert.equal(projection.length, 0);
  assert.equal(projection.at(0), undefined);
  assert(cell);
  first.close();
  assert.equal(ended, 1);
  assert.equal(peer.editor(peer.first).read(), 'xy');
  peer.close({ discard: true });
});

test('source checks, origin accessors and expected version cannot reauthorize withdrawn work', async () => {
  const { resolver, commands } = createFixture();
  const owner = await resolver.create('stale.ink', { text: 'xy' });
  const observer = await resolver.open('stale.ink');
  const version = { epoch: owner.epoch, revision: owner.revision };
  const args = { start: 0, end: 0, text: 'I' };
  const dispatch = (lease, origin, current) =>
    lease.dispatch(lease.first, commandKey('replace'), args, version, origin, undefined, current);
  assert.throws(
    () => dispatch(owner, undefined, () => owner.close()),
    (e) => e.code === 'disposed',
  );
  let withdrawn;
  withdrawn = commands.register({
    key: 'sample/withdraw@1',
    args: argumentsOf(),
    action: 'edit',
    prepare: () => ({ kind: 'replace', ...args }),
  });
  assert.throws(
    () =>
      observer.dispatch(
        observer.first,
        'sample/withdraw@1',
        {},
        version,
        undefined,
        undefined,
        withdrawn,
      ),
    (e) => e.code === 'unsupported',
  );
  let accessCount = 0;
  const changedVersion = {
    epoch: observer.epoch,
    get revision() {
      accessCount++;
      return accessCount === 1 ? 0 : 1;
    },
  };
  const intervening = () =>
    observer.editor(observer.first).dispatch({ kind: 'replace', start: 0, end: 0, text: 'W' }, 0);
  assert.throws(
    () =>
      observer.dispatch(
        observer.first,
        commandKey('replace'),
        args,
        changedVersion,
        undefined,
        undefined,
        intervening,
      ),
    (e) => e.code === 'stale',
  );
  assert.equal(accessCount, 1);
  const later = await resolver.open('stale.ink');
  version.revision = 1;
  const origin = {
    get occurrence() {
      later.close();
      return {};
    },
  };
  assert.throws(
    () => dispatch(later, origin),
    (e) => e.code === 'disposed',
  );
  assert.equal(observer.editor(observer.first).read(), 'Wxy');
  observer.close({ discard: true });
});

test('cold admission rejects a Block revision beyond its owner before publishing a filename', async () => {
  const { resolver } = createFixture();
  for (const index of [0, 1]) {
    const seed = newDocument();
    seed.rev = 1;
    seed.blocks[index].rev = 2;
    await assert.rejects(resolver.create('clock.ink', { seed }), /Block revision exceeds owner/);
  }
  const valid = await resolver.create('clock.ink');
  valid.close({ discard: true });
});

test('retiring the initial editor removes its discovery hint until structural undo', async () => {
  const { resolver, commands } = createFixture();
  const seed = newDocument();
  seed.blocks.push({
    ...seed.blocks[1],
    id: 'figure',
    type: 'sample/figure@1',
    data: { caption: 'harbour' },
  });
  seed.relations.push({
    ...seed.relations[0],
    id: 'e2',
    order: 1,
    object: { owner: seed.owner, id: 'figure' },
  });
  commands.register({
    key: 'sample/retire-initial@1',
    args: argumentsOf(),
    action: 'structure',
    prepare: () => ({ kind: 'assemble', place: [], retire: ['text'] }),
  });
  const doc = await resolver.create('retire.ink', { seed });
  assert.equal(doc.first.id, 'text');
  invokeRoot(doc, 'sample/retire-initial@1');
  assert.equal(doc.first, undefined);
  const sibling = await resolver.open('retire.ink');
  assert.equal(sibling.first, undefined);
  assert(sibling.describe().find((d) => d.key === commandKey('undo')).available);
  assert(doc.describe().find((d) => d.key === commandKey('undo')).available);
  assert(!doc.describe().find((d) => d.key === commandKey('replace')).available);
  invokeRoot(doc, commandKey('undo'));
  assert.equal(doc.first.id, 'text');
  assert.deepEqual(sibling.first, doc.first);
  sibling.close();
  assert(doc.describe().find((d) => d.key === commandKey('replace')).available);
  doc.close({ discard: true });
});

test('permanent editor retirement ends its owner listener while the lease keeps observing', async () => {
  const { resolver } = createFixture();
  const doc = await resolver.create('divergence.ink');
  invokeRoot(doc, 'sample/add-text@1');
  const created = doc.editor({ owner: doc.owner, id: 'line' });
  let editorEnded = 0;
  let structureEnded = 0;
  doc.subscribeStructure(
    { owner: doc.owner, id: 'line' },
    () => {},
    undefined,
    () => structureEnded++,
  );
  let leaseEnded = 0;
  const delivered = [];
  created.subscribeOwner(
    'revision',
    () => {},
    () => editorEnded++,
  );
  doc.subscribeOwner(
    'revision',
    ({ revision }) => delivered.push(revision),
    () => leaseEnded++,
  );
  invokeRoot(doc, commandKey('undo'));
  assert.equal(editorEnded, 0);
  doc
    .editor(doc.first)
    .dispatch({ kind: 'replace', start: 0, end: 0, text: 'alternate' }, doc.revision);
  assert.equal(editorEnded, 1);
  assert.equal(structureEnded, 1);
  assert.equal(leaseEnded, 0);
  assert.deepEqual(delivered, [2, 3]);
  doc.close({ discard: true });
  assert.equal(editorEnded, 1);
  assert.equal(structureEnded, 1);
  assert.equal(leaseEnded, 1);
});

test('a misregistered primitive cannot use a restricted Editor method to save', async () => {
  const registry = createRegistry();
  installFoundation(registry);
  const commands = commandRegistry();
  commands.register({
    key: commandKey('replace'),
    args: argumentsOf(),
    action: 'save',
    prepare: () => ({ kind: 'save' }),
  });
  const storage = memoryStorage();
  const resolver = createResolver({ registry, commands, storage });
  const lease = await resolver.create('unsaved.ink');
  assert.throws(
    () => lease.editor(lease.first).dispatch({ kind: 'replace' }, lease.revision),
    (e) => e.code === 'invalid',
  );
  assert.equal(await storage.read('unsaved.ink'), undefined);
  assert(lease.dirty);
  lease.close({ discard: true });
});

test('an installation fault preserves the stored image and explicitly discarding the final lease permits recovery', async () => {
  // Deliberately break one private installation boundary after the buffer accepted its
  // change. The remaining operations and observations use only the public application API.
  const { Properties } = await import('../core/properties.ts');
  const { resolver, storage } = createFixture();
  const lease = await resolver.create('recovery.ink', { text: 'checkpoint' });
  await lease.save();
  const durable = await storage.read('recovery.ink');
  const epoch = lease.epoch;
  const ref = lease.first;
  const source = lease.editor(ref);
  let notifications = 0;
  lease.subscribeOwner('revision', () => notifications++);
  const original = Properties.prototype.installPropertyChanges;
  Properties.prototype.installPropertyChanges = () => {
    throw Error('index fault');
  };
  try {
    assert.throws(
      () => source.dispatch({ kind: 'replace', start: 0, end: 1, text: 'X' }, 0),
      (e) => e.code === 'installation-failed' && e.cause?.message === 'index fault',
    );
  } finally {
    Properties.prototype.installPropertyChanges = original;
  }
  assert.equal(notifications, 0);
  assert.throws(
    () => lease.save(),
    (e) => e.code === 'installation-failed',
  );
  assert.deepEqual(await storage.read('recovery.ink'), durable);
  lease.close({ discard: true });
  const reopened = await resolver.open('recovery.ink');
  assert.notEqual(reopened.epoch, epoch);
  assert.equal(reopened.editor(reopened.first).read(), 'checkpoint');
  reopened.close();
});

test('reference accessors can revoke an actor before graph reads or observer registration', async () => {
  const { resolver, commands } = createFixture();
  const peer = await resolver.create('getter.ink');
  let state;
  commands.register({
    key: 'sample/read@1',
    action: 'edit',
    args: argumentsOf(),
    contextual: true,
    prepare: (_, context) => {
      state = context;
      return { kind: 'replace', start: 0, end: 0, text: '' };
    },
  });
  let delivered = 0;
  for (const read of [
    (lease, ref) => lease.subscribeStructure(ref, () => delivered++),
    (lease, ref) => lease.parent(ref),
    (lease, ref) => lease.settings(ref),
    (lease, ref) => lease.type(ref),
    (lease, ref) => lease.targets(ref, 'content'),
    (_, ref) => state.parent(ref),
    (_, ref) => state.targets(ref, 'content'),
    (_, ref) => state.type(ref),
    (_, ref) => state.capabilities(ref),
    (_, ref) => state.movable(ref, 'content'),
  ]) {
    const lease = await resolver.open('getter.ink');
    lease.dispatch(
      lease.first,
      'sample/read@1',
      {},
      { epoch: lease.epoch, revision: lease.revision },
    );
    const ref = {
      owner: lease.owner,
      get id() {
        lease.close();
        return peer.root.id;
      },
    };
    assert.throws(
      () => read(lease, ref),
      (e) => e.code === 'disposed',
    );
  }
  invokeRoot(peer, 'sample/add-text@1');
  assert.equal(delivered, 0);
  peer.close({ discard: true });
});

test('temporary registration handles are withdrawn once on synchronous close, failure or lease withdrawal', () => {
  for (const exit of ['source', 'failure', 'lease']) {
    const { registry, commands } = createFixture();
    const resident = reconstruct(registry, newDocument('registration'), false);
    const runtime = resident.runtime;
    const real = runtime.editor(resident.first);
    const replaced = Object.create(null, Object.getOwnPropertyDescriptors(real));
    let releases = 0,
      failures = 0,
      closes = 0;
    const terminalSource = {
      ...replaced,
      subscribe(_, close, fail) {
        if (exit === 'source') close();
        else if (exit === 'failure') fail(Error('terminal'));
        else lease.close();
        return () => releases++;
      },
    };
    resident.runtime = { ...runtime, editorIfAvailable: () => terminalSource };
    const lease = createResidentLease(
      resident,
      resident.first,
      undefined,
      {
        key: 'registration.ink',
        stored: () => true,
        isFinalClient: () => true,
        releaseClient: (cleanup) => cleanup(),
      },
      { registry, commands: commandAdmission(commands), authorize: () => true },
    );
    try {
      const subscribe = () =>
        lease.editor(lease.first).subscribe(
          () => {},
          () => closes++,
          () => failures++,
        );
      if (exit === 'lease') assert.throws(subscribe, (e) => e.code === 'disposed');
      else {
        const stop = subscribe();
        stop();
      }
      assert.equal(releases, 1);
      assert.equal(closes, exit === 'failure' ? 0 : 1);
      assert.equal(failures, exit === 'failure' ? 1 : 0);
    } finally {
      lease.close({ discard: true });
      runtime.dispose();
    }
  }
});
