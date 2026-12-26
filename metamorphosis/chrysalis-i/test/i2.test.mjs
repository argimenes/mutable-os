/** Exercise application, storage, command and Workspace contracts through public entry
 * points. Memory and real-folder adapters run the same conflict, interrupted-save and
 * restart scenarios. Later cases isolate resource sharing, dirty vetoes and independently
 * mounted occurrences; disk bytes and subscriber counts provide evidence outside the
 * writer. */

/**
 * Glossary
 * [Lease](../../ontology/glossary.md#term-lease) — One consumer’s revocable resource handle from the resolver.
 * [Epoch](../../ontology/glossary.md#term-epoch) — An identity for a particular opening of a resource, paired with a revision for
 * admission.
 * [Token](../../ontology/glossary.md#term-token) — Storage’s witness of the previously read file, required for conditional
 * replacement.
 * [Placement](../../ontology/glossary.md#term-placement) — A persisted Workspace window referring to an Application instance.
 * [Lost acknowledgement](../../ontology/glossary.md#term-lost-acknowledgement) — Storage may have replaced bytes even though the Save caller
 * received no confirmation.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRegistry, createRuntime } from '@metamorphosis/chrysalis-i1';
import { installFoundation, types } from '@metamorphosis/chrysalis-i1/foundation';
import {
  newDocument,
  applicationRegistry,
  installEditorApplication,
  createResolver,
  openWorkspace,
  commandRegistry,
  installCommands,
  argumentsOf,
  commandKey,
  memoryStorage,
} from '@metamorphosis/chrysalis-i1/application';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import { localFolder } from '@metamorphosis/chrysalis-i1/folder';

/** Build fresh command and semantic registries for one resolver. Optional extensions
 * register before admission; optional authorization applies to the same operations as the
 * default host. */
function createTestResolver(storage, options = {}) {
  const registry = createRegistry();
  const commands = commandRegistry();
  installFoundation(registry);
  installCommands(commands);
  options.install?.(registry, commands);
  return createResolver({ storage, registry, commands, authorize: options.authorize });
}
/** Attach the editor application to this resolver with a fresh view registry so different
 * instances can share storage without sharing an occurrence. */
function createEditorApplications(resolver) {
  const apps = applicationRegistry();
  installEditorApplication(apps, resolver, createViews());
  return apps;
}
/** Dispatch a registered primitive using the target lease’s epoch and revision unless the
 * test supplies an older witness to exercise refusal. */
const dispatchLeaseCommand = (
  lease,
  kind,
  args = {},
  target = lease.first,
  expected = { epoch: lease.epoch, revision: lease.revision },
) => lease.dispatch(target, commandKey(kind), args, expected);
const appendText = (lease, text) => {
  const appendGap = lease.editor(lease.first).length;
  return dispatchLeaseCommand(lease, 'replace', { start: appendGap, end: appendGap, text });
};

test('a public package client can save successive captures through a provider it owns', async () => {
  const { bindConditionalFileWriter } = await import('@metamorphosis/chrysalis-i1/application');
  let loseReceipt = true;
  const provider = memoryStorage((stage) => {
    if (stage === 'ack' && loseReceipt) throw Error('receipt interrupted');
  });
  const key = 'layout.json';
  const write = bindConditionalFileWriter(provider, key, null);
  const first = await write('first capture');
  assert.equal(first.durability, 'verified-content');
  assert.deepEqual(await provider.read(key), { bytes: 'first capture', token: first.token });
  loseReceipt = false;
  const next = await write('new capture');
  assert.deepEqual(await provider.read(key), { bytes: 'new capture', token: next.token });
  await provider.replace(key, next.token, 'competitor');
  await assert.rejects(write('stale capture'), { code: 'conflict' });
  assert.equal((await provider.read(key)).bytes, 'competitor');
});

/** Return a gate and its resolving callback. Tests hold specific stages of admission or I/O
 * open until their concurrent assertions have observed the intermediate state. */
function createDeferredGate() {
  let resolve;
  // The test owns resolve. Calling it releases only this pending stage. Separate gates let
  // storage, authorization or delivery complete out of order without sharing state across
  // tests.
  const promise = new Promise((r) => (resolve = r));
  return {
    /** Pending stage awaited by the fixture until the test releases it. */
    promise,
    /** Test-owned callback that completes this gate’s promise, independently of other concurrent gates. */
    resolve,
  };
}
for (const adapter of ['memory', 'folder'])
  test(
    adapter +
      ' provider qualifies capture, conflict, failure, uncertainty, restart and independent Workspace',
    async (t) => {
      const temporaryFolder = await mkdtemp(path.join(tmpdir(), 'chrysalis-contract-'));
      t.after(() => rm(temporaryFolder, { recursive: true, force: true }));
      let fault;
      const hook = (stage, key) => fault?.(stage, key);
      const storage =
        adapter === 'memory' ? memoryStorage(hook) : await localFolder(temporaryFolder, hook);
      const resolver = createTestResolver(storage);
      const apps = createEditorApplications(resolver);
      const firstApp = await apps.start('core/editor@1', {
        key: 'folio.ink',
        create: true,
        text: 'folio',
      });
      const peerApp = await apps.start('core/editor@1', {
        key: 'folio.ink',
        applicationId: firstApp.id,
      });
      const doc = firstApp.resource;
      const other = peerApp.resource;
      const workspace = await openWorkspace(storage, 'workspace.ink');
      const firstPlacement = workspace.add(firstApp);
      const peer = workspace.add(peerApp);
      const oldBounds = workspace.windows[1].bounds;
      workspace.place(peer, { ...oldBounds, width: 360 });
      assert.equal(workspace.windows[0].bounds.width, 600);
      await workspace.save();
      assert.equal(await storage.read('folio.ink'), undefined);
      const dirty = [];
      doc.editor(doc.first).subscribeOwner('dirty', (s) => dirty.push(s.dirty));
      dispatchLeaseCommand(doc, 'annotate', { start: 0, end: 3, type: types.red });
      const entered = createDeferredGate();
      const resume = createDeferredGate();
      fault = async (stage) => {
        if (stage === 'flush') {
          entered.resolve();
          await resume.promise;
        }
      };
      const first = doc.save();
      await entered.promise;
      appendText(other, '!');
      const second = other.save();
      let firstDirty;
      first.then(() => (firstDirty = doc.dirty));
      resume.resolve();
      await Promise.all([first, second]);
      assert.equal(firstDirty, true);
      assert.equal(doc.dirty, false);
      assert.equal(
        JSON.parse((await storage.read('folio.ink')).bytes).blocks[1].data.text,
        'folio!',
      );
      for (const stage of ['flush', 'replace']) {
        const previous = await storage.read('folio.ink');
        appendText(doc, stage);
        fault = (s) => {
          if (s === stage) throw Error('injected ' + s);
        };
        await assert.rejects(doc.save(), /injected/);
        assert.deepEqual(await storage.read('folio.ink'), previous);
        assert.equal(doc.dirty, true);
        dispatchLeaseCommand(other, 'undo');
        assert.equal(doc.dirty, false);
      }
      fault = (s) => {
        if (s === 'ack') throw Error('lost ack');
      };
      appendText(other, '?');
      const receipt = await other.save();
      assert.equal(receipt.durability, 'verified-content');
      assert.equal(doc.dirty, false);
      fault = undefined;
      const snapshot = await storage.read('folio.ink');
      await storage.replace('folio.ink', snapshot.token, snapshot.bytes + ' ');
      appendText(doc, 'x');
      await assert.rejects(doc.save(), (e) => e.code === 'conflict');
      assert.equal(doc.dirty, true);
      dispatchLeaseCommand(doc, 'undo');
      assert.equal(doc.dirty, false);
      const id = doc.owner;
      const expired = doc.editor(doc.first);
      doc.close();
      assert.throws(() => expired.read(), /expired/);
      other.close();
      const cold = await createTestResolver(storage).open('folio.ink');
      assert.equal(cold.owner, id);
      assert.equal(cold.editor(cold.first).read(), 'folio!?');
      assert.equal(cold.editor(cold.first).marks()[0].end, 3);
      assert.equal(cold.oldestUndoableRevision, undefined);
      assert.throws(
        () => dispatchLeaseCommand(cold, 'undo'),
        (e) => e.code === 'inapplicable',
      );
      assert(dirty.includes(true) && dirty.includes(false));
      const restored = await openWorkspace(storage, 'workspace.ink');
      assert.deepEqual(restored.windows, workspace.windows);
      restored.close(firstPlacement);
      restored.raise(peer);
      assert.equal(restored.dirty, true);
      assert.equal(cold.dirty, false);
      const beforeWorkspaceSave = await storage.read('folio.ink');
      await restored.save();
      assert.deepEqual(await storage.read('folio.ink'), beforeWorkspaceSave);
      cold.close();
    },
  );

test('resolver coalesces sibling, root and child requests; cancels individual and abandoned acquisitions', async () => {
  const base = memoryStorage();
  const original = await createTestResolver(base).create('a.ink', { text: 'first' });
  await original.save();
  const id = original.owner;
  original.close();
  const value = await base.read('a.ink');
  const file = JSON.parse(value.bytes);
  file.blocks.push({ ...file.blocks[1], id: 'sibling', data: { text: 'second' } });
  file.relations.push({
    ...file.relations[0],
    id: 'second-edge',
    object: { owner: id, id: 'sibling' },
    order: 1,
  });
  await base.replace('a.ink', value.token, JSON.stringify(file));
  let reads = 0;
  let fail = true;
  let gate = createDeferredGate();
  const storage = {
    ...base,
    async read(k) {
      reads++;
      await gate.promise;
      if (fail) throw Error('offline');
      return base.read(k);
    },
  };
  const resolver = createTestResolver(storage);
  const abort = new AbortController();
  const failed = resolver.open('a.ink');
  gate.resolve();
  await assert.rejects(failed, /offline/);
  fail = false;
  gate = createDeferredGate();
  const abandoned = new AbortController();
  const gone = resolver.open('a.ink', { signal: abandoned.signal });
  abandoned.abort();
  await assert.rejects(gone);
  const root = resolver.open('a.ink');
  const child = resolver.open('a.ink', { ref: { owner: id, id: 'text' } });
  const sibling = resolver.open('a.ink', { ref: { owner: id, id: 'sibling' } });
  const cancelled = resolver.open('a.ink', { signal: abort.signal });
  abort.abort();
  await assert.rejects(cancelled);
  gate.resolve();
  const [a, b, c] = await Promise.all([root, child, sibling]);
  assert.equal(reads, 3);
  assert.equal(a.epoch, c.epoch);
  assert.equal(c.editor(c.target).read(), 'second');
  await base.replace('copy.ink', null, (await base.read('a.ink')).bytes);
  await assert.rejects(resolver.open('copy.ink'), /another filename/);
  await assert.rejects(
    resolver.open('a.ink', { ref: { owner: 'wrong', id: 'text' } }),
    /identity mismatch/,
  );
  a.close();
  b.close();
  appendText(c, 'B');
  assert.throws(
    () => c.close(),
    (e) => e.code === 'dirty',
  );
  c.close({ discard: true });
  const cold = await resolver.open('a.ink');
  assert.notEqual(cold.epoch, a.epoch);
  assert.equal(cold.revision, file.rev);
  cold.close();
});

test('registered commands admit native and independent edits with the same refusal and capability checks', async () => {
  for (const key of ['sample/insert@1', 'independent/write@1']) {
    let writable = true;
    const resolver = createTestResolver(memoryStorage(), {
      authorize: ({ action, actor }) => action !== 'edit' || (writable && actor === 'writer'),
      install: (_, commands) =>
        commands.register({
          key,
          action: 'edit',
          args: argumentsOf({ value: { type: 'string' } }),
          applicable: (state) => typeof state.target.id === 'string' && !('editor' in state),
          prepare: ({ value }) => ({ kind: 'replace', start: 0, end: 0, text: value }),
        }),
    });
    const writerLease = await resolver.create('a.ink', { actor: 'writer' });
    const readerLease = await resolver.open('a.ink', { actor: 'reader' });
    await writerLease.save();
    const state = { epoch: writerLease.epoch, revision: 0 };
    const ed = writerLease.editor(writerLease.first);
    assert(writerLease.describe().find((d) => d.key === key).available);
    assert(!writerLease.describe(writerLease.root).find((d) => d.key === key).available);
    await writerLease.dispatch(writerLease.root, commandKey('save'), {}, state);
    assert.throws(
      () => writerLease.dispatch(writerLease.root, key, { value: 'x' }, state),
      (e) => e.code === 'inapplicable',
    );
    assert(!readerLease.describe().find((d) => d.key === key).available);
    for (const [name, args, version, code] of [
      [key, {}, state, 'invalid'],
      ['x/missing@1', {}, state, 'unsupported'],
      [key, { value: 'x' }, { ...state, epoch: 'expired' }, 'stale'],
      [commandKey('undo'), {}, state, 'inapplicable'],
    ]) {
      assert.throws(
        () => writerLease.dispatch(writerLease.first, name, args, version),
        (e) => e.code === code,
      );
    }
    writable = false;
    assert.throws(
      () => ed.dispatch({ kind: 'replace', start: 0, end: 0, text: 'x' }, 0),
      (e) => e.code === 'forbidden',
    );
    assert.equal(writerLease.revision, 0);
    assert.equal(writerLease.dirty, false);
    writable = true;
    writerLease.dispatch(writerLease.first, key, { value: 'A' }, state);
    ed.dispatch({ kind: 'replace', start: 1, end: 1, text: 'B' }, 1);
    assert.equal(readerLease.editor(readerLease.first).read(), 'AB');
    assert.throws(
      () => writerLease.dispatch(writerLease.first, key, { value: 'x' }, state),
      (e) => e.code === 'stale',
    );
    writerLease.close();
    readerLease.close({ discard: true });
  }
});

test('opaque data and sparse identities survive a registered, absent and restored extension', async () => {
  const store = memoryStorage();
  const author = await createTestResolver(store).create('extension.ink', { text: 'a🦋bc' });
  dispatchLeaseCommand(author, 'annotate', { start: 1, end: 2, type: types.blue });
  await author.save();
  author.close();
  const saved = await store.read('extension.ink');
  const file = JSON.parse(saved.bytes);
  file.blocks[1].type = 'sample/line@1';
  file.blocks[1].data.language = 'grc';
  file.standoff[0].id = 'p71';
  file.standoff[0].segments[0].id = 's99';
  file.standoff[0].value = { opaque: [1, 'blue'] };
  file.standoff[0].meta = { source: 'folio' };
  const install = (registry) =>
    registry.install({
      blocks: [
        {
          ...registry.block(types.text),
          key: 'sample/line@1',
          validateData: (data) => data.language === 'grc',
        },
      ],
    });
  await store.replace('extension.ink', saved.token, JSON.stringify(file));
  await assert.rejects(createTestResolver(store).open('extension.ink'), /unknown block type/);
  const known = await createTestResolver(store, { install }).open('extension.ink');
  const mark = known.editor(known.first).mark(71);
  assert.equal(mark.segment, 99);
  dispatchLeaseCommand(known, 'annotate', { start: 0, end: 1, type: types.red });
  await known.save();
  known.close();
  const bytes = (await store.read('extension.ink')).bytes;
  const round = JSON.parse(bytes);
  assert.deepEqual(round.standoff[0], file.standoff[0]);
  assert.equal(round.standoff[1].id, 'p100');
  assert.deepEqual(round.blocks[1].data, file.blocks[1].data);
  for (const [name, alter] of [
    ['new version', (x) => x.schema++],
    ['duplicate block', (x) => x.blocks.push(x.blocks[0])],
    ['invalid codec', (x) => (x.blocks[1].data.language = false)],
    ['unknown annotation', (x) => (x.standoff[0].type = 'extension/missing@1')],
    ['bad anchor', (x) => (x.standoff[0].segments[0].anchor.end = 6)],
    ['duplicate segment', (x) => (x.standoff[1].segments[0].id = 's99')],
  ]) {
    const bad = structuredClone(round);
    alter(bad);
    const encoded = JSON.stringify(bad);
    const key = name + '.ink';
    await store.replace(key, null, encoded);
    await assert.rejects(createTestResolver(store, { install }).open(key));
    assert.equal((await store.read(key)).bytes, encoded);
  }
  await store.replace('keys.ink', null, bytes.replace('"schema": 1', '"schema": 2, "schema": 1'));
  await assert.rejects(createTestResolver(store, { install }).open('keys.ink'), /Duplicate JSON/);
  const imprecise = bytes.replace('"source": "folio"', '"source": 0.10000000000000001');
  await store.replace('lossy.ink', null, imprecise);
  await assert.rejects(
    createTestResolver(store, { install }).open('lossy.ink'),
    /Nonrepresentable JSON number/,
  );
  assert.equal((await store.read('lossy.ink')).bytes, imprecise);
});

test('typing cost is independent of unrelated files and Blocks, history stays bounded, Save cuts groups', async () => {
  const storage = memoryStorage();
  const resolver = createTestResolver(storage);
  const doc = await resolver.create('local.ink', { text: 'hi' });
  await doc.save();
  doc.close();
  const saved = await storage.read('local.ink');
  const wire = JSON.parse(saved.bytes);
  for (let i = 0; i < 128; i++) {
    wire.blocks.push({ ...wire.blocks[1], id: 'other' + i });
    wire.relations.push({
      ...wire.relations[0],
      id: 'e' + i,
      order: i + 1,
      object: { owner: wire.owner, id: 'other' + i },
    });
  }
  await storage.replace('local.ink', saved.token, JSON.stringify(wire));
  let reads = 0;
  let writes = 0;
  let unrelated = 0;
  const env = createTestResolver({
    read: (k) => {
      reads++;
      return storage.read(k);
    },
    replace: (...args) => {
      writes++;
      return storage.replace(...args);
    },
  });
  const documentLease = await env.open('local.ink');
  const ed = documentLease.editor(documentLease.first);
  for (const ref of documentLease.targets(documentLease.root, 'content').slice(1))
    documentLease.editor(ref).subscribe(() => unrelated++);
  const before = documentLease.work();
  const origin = { occurrence: {}, typingGroup: {} };
  for (let i = 0; i < 30; i++)
    ed.dispatch({ kind: 'replace', start: 2 + i, end: 2 + i, text: 'x' }, ed.revision, origin);
  const after = documentLease.work();
  for (const f of ['blockReads', 'textReads', 'markReads', 'segmentVisits'])
    assert.equal(after[f], before[f], f);
  assert.equal(unrelated, 0);
  assert.equal(reads, 1);
  assert.equal(writes, 0);
  const pending = documentLease.save();
  ed.dispatch({ kind: 'replace', start: 32, end: 32, text: 'y' }, ed.revision, origin);
  await pending;
  assert(documentLease.dirty);
  dispatchLeaseCommand(documentLease, 'undo');
  assert.equal(documentLease.dirty, false);
  dispatchLeaseCommand(documentLease, 'undo');
  assert.equal(ed.read(), 'hi');
  appendText(documentLease, 'diverge');
  assert.throws(
    () => dispatchLeaseCommand(documentLease, 'redo'),
    (e) => e.code === 'inapplicable',
  );
  for (let i = 0; i < 520; i++) appendText(documentLease, 'z');
  assert(documentLease.oldestUndoableRevision > 1);
  documentLease.close({ discard: true });
});

test('process death at either side of replacement leaves a complete readable file', async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), 'chrysalis-interrupt-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const storage = await localFolder(dir);
  const doc = await createTestResolver(storage).create('crash.ink', { text: 'original' });
  await doc.save();
  doc.close();
  const base = await storage.read('crash.ink');
  const next = JSON.parse(base.bytes);
  next.blocks[1].data.text = 'replacement';
  const module = new URL('../host/folder.mjs', import.meta.url).href;
  for (const stage of ['replace', 'ack']) {
    const script =
      'import {localFolder} from ' +
      JSON.stringify(module) +
      ';const s=await localFolder(process.argv[1],at=>{if(at===process.argv[2])process.kill(process.pid,"SIGKILL")});await s.replace("crash.ink",process.argv[3],process.argv[4]);';
    const run = spawnSync(process.execPath, [
      '--input-type=module',
      '-e',
      script,
      dir,
      stage,
      base.token,
      JSON.stringify(next),
    ]);
    assert.equal(run.signal, 'SIGKILL');
    const reader = await createTestResolver(await localFolder(dir)).open('crash.ink');
    assert.equal(
      reader.editor(reader.first).read(),
      stage === 'replace' ? 'original' : 'replacement',
    );
    reader.close();
  }
});

test('application registration serves a headless caller and two disposable surfaces during Save', async () => {
  const { applicationRegistry, installEditorApplication } = await import(
    '@metamorphosis/chrysalis-i1/application'
  );
  const hold = createDeferredGate();
  const entered = createDeferredGate();
  const storage = memoryStorage(async (stage) => {
    if (stage === 'flush') {
      entered.resolve();
      await hold.promise;
    }
  });
  const resolver = createTestResolver(storage);
  const apps = applicationRegistry();
  let active = 0;
  const views = {
    mount(resource, ref, host) {
      assert.equal(resource.type(ref), types.document);
      host.open = true;
      active++;
      return () => {
        active--;
        host.open = false;
      };
    },
  };
  installEditorApplication(apps, resolver, views);
  apps.register('external/reader@1', async (config) => ({
    resource: await resolver.open(config.key),
    present: views.mount,
  }));
  const origin = await apps.start('core/editor@1', {
    key: 'lifecycle.ink',
    create: true,
    text: 'one',
  });
  const peer = await apps.start('external/reader@1', { key: 'lifecycle.ink' });
  const firstHost = {};
  const secondHost = {};
  const unmount = origin.mount(firstHost);
  peer.mount(secondHost);
  assert.equal(active, 2);
  unmount();
  unmount();
  assert.equal(active, 1);
  const editor = origin.resource.editor(origin.resource.first);
  const saved = origin.resource.save();
  await entered.promise;
  origin.close();
  assert.throws(() => editor.read(), /expired/);
  assert.equal(secondHost.open, true);
  appendText(peer.resource, ' two');
  peer.close({ discard: true });
  const later = await resolver.open('lifecycle.ink');
  assert.equal(later.editor(later.first).read(), 'one two');
  hold.resolve();
  await saved;
  assert(later.dirty);
  later.close({ discard: true });
  assert.equal(active, 0);
  const cold = await resolver.open('lifecycle.ink');
  assert.equal(cold.editor(cold.first).read(), 'one');
  cold.close();
  await assert.rejects(
    apps.start('missing/app@1', { key: 'lifecycle.ink' }),
    (e) => e.code === 'unsupported',
  );
});

test('Workspace admission preserves opaque fields and external placement identity or refuses a corrupt shell', async () => {
  const store = memoryStorage();
  const resolver = createTestResolver(store);
  const app = await createEditorApplications(resolver).start('core/editor@1', {
    key: 'witness.ink',
    create: true,
  });
  const doc = app.resource;
  await doc.save();
  const workspace = await openWorkspace(store, 'base.ink');
  const id = workspace.add(app);
  await workspace.save();
  const value = await store.read('base.ink');
  const file = JSON.parse(value.bytes);
  file.placements.push({
    client: 'text-1',
    parent: file.placements.at(-1).client,
    via: 'content',
    target: doc.first,
    overrides: [],
  });
  await store.replace('external.ink', null, JSON.stringify(file));
  const mounted = await openWorkspace(store, 'external.ink');
  const surface = mounted.windows[0].surfaces[0];
  assert.equal(doc.route(surface.via).object.id, surface.target.id);
  mounted.place(id, { ...mounted.windows[0].bounds, width: 515 });
  await mounted.save();
  assert.deepEqual(
    JSON.parse((await store.read('external.ink')).bytes).placements.at(-1),
    file.placements.at(-1),
  );
  mounted.close(id);
  assert.deepEqual(mounted.windows, []);
  for (const [key, change] of [
    ['cycle', (f) => (f.placements[0].parent = f.placements[0].client)],
    ['link', (f) => (f.placements[1].via = 'missing')],
    ['bounds', (f) => (f.placements[0].bounds.width = 0)],
    ['binding', (f) => f.locations.push(f.locations[0])],
  ]) {
    const invalid = structuredClone(file);
    change(invalid);
    const bytes = JSON.stringify(invalid);
    await store.replace(key + '.ink', null, bytes);
    await assert.rejects(openWorkspace(store, key + '.ink'));
    assert.equal((await store.read(key + '.ink')).bytes, bytes);
  }
  doc.close();
});

test('a later explicit Save verifies an earlier uncertain replacement before writing new edits', async () => {
  const base = memoryStorage();
  let lost = false;
  let unreadable = false;
  const storage = {
    async read(key) {
      if (unreadable) throw Error('disconnected');
      return base.read(key);
    },
    async replace(...args) {
      const value = await base.replace(...args);
      if (lost) {
        lost = false;
        unreadable = true;
        throw Object.assign(Error('receipt lost'), { code: 'uncertain' });
      }
      return value;
    },
  };
  const doc = await createTestResolver(storage).create('retry.ink');
  await doc.save();
  appendText(doc, 'first');
  lost = true;
  await assert.rejects(doc.save(), (e) => e.code === 'uncertain');
  assert(doc.dirty);
  appendText(doc, ' second');
  unreadable = false;
  await doc.save();
  assert.equal(doc.dirty, false);
  assert.equal(
    JSON.parse((await base.read('retry.ink')).bytes).blocks[1].data.text,
    'first second',
  );
  doc.close();
});

test('Workspace round-trips independent Application instances and explicitly shared placements', async () => {
  const storage = memoryStorage();
  const key = 'shared.ink';
  /** Recreate the application providers against the same storage. Starting applications
   * from this fresh registry makes restoration independent of the prior in-memory
   * sessions. */
  function createPresentationHost() {
    const resolver = createTestResolver(storage);
    const apps = createEditorApplications(resolver);
    apps.register('test/custom@1', async ({ key, ref, applicationId }) => ({
      resource: await resolver.open(key, { ref }),
      present: (resource, target, surface) => {
        surface.push([applicationId, resource.type(target)]);
        return () => surface.pop();
      },
    }));
    return apps;
  }
  const apps = createPresentationHost();
  const workspace = await openWorkspace(storage, 'layout.ink');
  const editor = await apps.start('core/editor@1', { key, create: true });
  await editor.resource.save();
  const first = await apps.start('test/custom@1', { key });
  const second = await apps.start('test/custom@1', { key });
  assert.equal(new Set([editor.id, first.id, second.id]).size, 3);
  for (const session of [editor, first, first, second]) workspace.add(session);
  await workspace.save();
  const saved = JSON.parse((await storage.read('layout.ink')).bytes);
  assert.deepEqual(
    saved.blocks
      .filter((b) => b.type === 'core/application@1')
      .map((b) => [b.id, b.data.definition]),
    [
      [editor.id, editor.definition],
      [first.id, 'test/custom@1'],
      [second.id, 'test/custom@1'],
    ],
  );
  const conflicting = await apps.start('test/custom@1', { key, applicationId: editor.id });
  assert.throws(() => workspace.add(conflicting), /stored definition/);
  const otherDoc = await apps.start('core/editor@1', {
    key: 'other.ink',
    create: true,
    applicationId: editor.id,
  });
  assert.throws(() => workspace.add(otherDoc), /stored Document/);
  assert.throws(() => workspace.add(first.resource), /live Application session/);
  assert.equal(workspace.dirty, false);
  for (const session of [editor, first, second, conflicting, otherDoc])
    session.close({ discard: true });
  assert.throws(() => workspace.add(first), /live Application session/);

  const restored = await openWorkspace(storage, 'layout.ink');
  const coldApps = createPresentationHost();
  assert.deepEqual(
    restored.windows.map((w) => [w.application, w.definition]),
    [
      [editor.id, editor.definition],
      [first.id, first.definition],
      [first.id, first.definition],
      [second.id, second.definition],
    ],
  );
  const restoredWindow = restored.windows[1];
  const reopened = await coldApps.start(restoredWindow.definition, {
    key: restoredWindow.key,
    ref: restoredWindow.document,
    applicationId: restoredWindow.application,
  });
  const surface = [];
  reopened.mount(surface);
  assert.deepEqual(surface, [[first.id, types.document]]);
  restored.add(reopened);
  assert.equal(restored.windows.at(-1).application, first.id);
  await restored.save();
  assert.equal(
    JSON.parse((await storage.read('layout.ink')).bytes).blocks.filter(
      (b) => b.type === 'core/application@1',
    ).length,
    3,
  );
  reopened.close();
  assert.deepEqual(surface, []);
});

test('dirty veto preserves mounts; accepted close revokes before callbacks and releases despite failures', async () => {
  const resolver = createTestResolver(memoryStorage());
  const apps = applicationRegistry();
  const events = [];
  apps.register('test/custom@1', async (config) => ({
    resource: await resolver.create(config.key),
    present: (resource, target, cleanup) => cleanup,
  }));
  const app = await apps.start('test/custom@1', { key: 'close.ink' });
  const resource = app.resource;
  const ed = resource.editor(resource.first);
  app.mount(() => {
    events.push('first');
    assert(app.closed);
    assert.throws(
      () => app.mount(() => {}),
      (e) => e.code === 'disposed',
    );
    app.close();
    ed.dispatch({ kind: 'replace', start: 0, end: 0, text: 'late' }, 0);
  });
  const unmount = app.mount(() => {
    events.push('second');
    throw Error('cleanup failed');
  });
  app.mount(() => events.push('last'));
  assert.throws(
    () => app.close(),
    (e) => e.code === 'dirty',
  );
  assert.equal(app.closed, false);
  assert.deepEqual(events, []);
  await resource.save();
  assert.throws(
    () => app.close(),
    (e) =>
      e instanceof AggregateError &&
      e.errors.length === 2 &&
      e.errors[0].code === 'disposed' &&
      e.errors[1].message === 'cleanup failed',
  );
  unmount();
  app.close();
  assert.deepEqual(events, ['first', 'second', 'last']);
  assert.throws(
    () => ed.read(),
    (e) => e.code === 'disposed',
  );
  const cold = await resolver.open('close.ink');
  assert.notEqual(cold.epoch, resource.epoch);
  assert.equal(cold.editor(cold.first).read(), '');
  cold.close();
});

test('closing inside present disposes the returned surface and leaves an independent peer usable', async () => {
  const resolver = createTestResolver(memoryStorage());
  const apps = applicationRegistry();
  const peer = await resolver.create('peer.ink');
  let app;
  let releases = 0;
  apps.register('test/custom@1', async ({ key }) => ({
    resource: await resolver.open(key),
    present: () => {
      app.close();
      return () => releases++;
    },
  }));
  app = await apps.start('test/custom@1', { key: 'peer.ink' });
  assert.throws(
    () => app.mount({}),
    (e) => e.code === 'disposed',
  );
  assert.equal(releases, 1);
  appendText(peer, 'still here');
  assert.equal(peer.editor(peer.first).read(), 'still here');
  peer.close({ discard: true });
});

test('prepared action must match discovery even when both grants are held', async () => {
  let writes = 0;
  const store = memoryStorage((stage) => {
    if (stage === 'replace') writes++;
  });
  let enabled = true;
  const resolver = createTestResolver(store, {
    install: (_, commands) => {
      commands.register({
        key: 'test/mismatch@1',
        action: 'edit',
        args: argumentsOf(),
        prepare: () => ({ kind: 'save' }),
      });
      commands.register({
        key: 'test/bad-save@1',
        action: 'save',
        args: argumentsOf(),
        prepare: () => ({ kind: 'replace', start: 0, end: 0, text: 'surprise' }),
      });
      commands.register({
        key: 'test/guard@1',
        action: 'edit',
        args: argumentsOf(),
        applicable: () => enabled,
        prepare: () => {
          enabled = false;
          return { kind: 'replace', start: 0, end: 0, text: 'late' };
        },
      });
    },
  });
  const doc = await resolver.create('command.ink');
  await doc.save();
  const version = { epoch: doc.epoch, revision: doc.revision };
  for (const [key, target, action] of [
    ['test/mismatch@1', doc.first, 'edit'],
    ['test/bad-save@1', doc.root, 'save'],
  ]) {
    const desc = doc.describe(target).find((d) => d.key === key);
    assert.equal(desc.action, action);
    assert(desc.available);
    assert.throws(
      () => doc.dispatch(target, key, {}, version),
      (e) => e.code === 'invalid',
    );
  }
  assert.throws(
    () => doc.dispatch(doc.first, 'test/guard@1', {}, version),
    (e) => e.code === 'inapplicable',
  );
  assert(!doc.describe().find((d) => d.key === 'test/guard@1').available);
  assert.equal(doc.revision, version.revision);
  assert.equal(doc.dirty, false);
  assert.equal(writes, 1);
  assert(!doc.describe().find((d) => d.key === commandKey('undo')).available);
  doc.close();
});

test('provider settings agree across core creation, application save and cold admission of an empty draft', async () => {
  const key = 'sample/configured-text@1';
  const store = memoryStorage();
  const registry = createRegistry();
  installFoundation(registry);
  const settingsSeen = [];
  let duringPreparation;
  // This independent provider requires a language setting. The draft can be
  // incomplete. Observations also distinguish admission from per-edit work.
  registry.install({
    blocks: [
      {
        ...registry.block(types.text),
        key,
        validateData(settings) {
          settingsSeen.push(settings);
          duringPreparation?.();
          if (settings.language === 'throw') throw Error('provider unavailable');
          return Object.isFrozen(settings) && settings.language === 'grc';
        },
      },
    ],
  });
  const root = { owner: 'edition', id: 'doc' };
  const ref = { owner: root.owner, id: 'line' };
  const block = { ...ref, type: key, settings: { language: 'grc' }, text: 'x' };
  const first = { owner: root.owner, id: 'first' };
  const runtime = createRuntime(registry, {
    blocks: [
      { ...root, type: types.document },
      { ...first, type: types.text, text: '' },
    ],
    edges: [{ from: root, to: first, role: 'content' }],
  });
  const authority = runtime.documentAuthority(root);
  const place = [{ child: ref.id, parent: root.id, role: 'content', index: 0 }];
  // Each failed preparation retries the same ID and owner revision.
  const createLine = (overrides) =>
    runtime.assemble(root, { create: [{ ...block, ...overrides }], place }, 0);
  assert.throws(() => createLine({ text: 1 }), /invalid text/);
  assert.throws(() => createLine({ settings: { text: 'x', language: 'grc' } }), /reserve text/);
  assert.throws(() => createLine({ settings: {} }), /invalid settings/);
  assert.throws(() => createLine({ settings: { language: 'throw' } }), /provider unavailable/);
  duringPreparation = () => authority.replay('undo', 0);
  assert.throws(() => createLine({}), /during admission/);
  assert.equal(authority.revision, 0);
  assert.deepEqual(runtime.targets(root, 'content'), [first]);
  duringPreparation = undefined;
  createLine({});
  assert.deepEqual(runtime.settings(ref), { language: 'grc' });
  runtime.dispose();

  const commands = commandRegistry();
  installCommands(commands);
  const resolver = createResolver({ storage: store, commands, registry });
  const seed = newDocument('edition', 'x');
  seed.blocks[1].type = key;
  await assert.rejects(resolver.create('edition.ink', { seed }), /invalid settings/);
  seed.blocks[1].data.language = 'grc';
  const lease = await resolver.create('edition.ink', { seed });
  const ed = lease.editor(lease.first);
  const admissions = settingsSeen.length;
  assert.throws(() =>
    ed.dispatch({ kind: 'replace', start: 0, end: 1, text: '\uD800' }, ed.revision),
  );
  assert.equal(lease.revision, 0);
  const before = lease.work();
  ed.dispatch({ kind: 'replace', start: 0, end: 1, text: '' }, ed.revision);
  assert.equal(ed.length, 0);
  ed.dispatch({ kind: 'undo' }, ed.revision);
  assert.equal(ed.readRange(0, 1), 'x');
  ed.dispatch({ kind: 'redo' }, ed.revision);
  const after = lease.work();
  assert.equal(after.transactions - before.transactions, 3);
  for (const field of ['textReads', 'markReads', 'blockReads', 'segmentVisits'])
    assert.equal(after[field], before[field], field);
  assert.equal(ed.read(), '');
  await lease.save();
  assert.equal(settingsSeen.length, admissions);
  lease.close();
  const saved = JSON.parse((await store.read('edition.ink')).bytes);
  assert.deepEqual(saved.blocks[1].data, { text: '', language: 'grc' });
  const reopened = await createResolver({ storage: store, commands, registry }).open('edition.ink');
  assert.equal(reopened.editor(reopened.first).read(), '');
  assert.equal(reopened.revision, 3);
  assert.equal(settingsSeen.length, admissions + 1);
  commands.register({
    key: 'sample/add-line@1',
    action: 'structure',
    args: argumentsOf(),
    prepare: () => ({ kind: 'assemble', create: [block], place }),
  });
  reopened.dispatch(
    reopened.root,
    'sample/add-line@1',
    {},
    {
      epoch: reopened.epoch,
      revision: reopened.revision,
    },
  );
  await reopened.save();
  reopened.close();
  const expanded = await resolver.open('edition.ink');
  assert.equal(expanded.editor(ref).read(), 'x');
  assert.deepEqual(expanded.settings(ref), { language: 'grc' });
  assert(settingsSeen.every((settings) => !Object.hasOwn(settings, 'text')));
  expanded.close();
});

/** Pause after actual installation. B has a lower local revision and queues
 * before A gets its receipt. A's newer change must survive that receipt. */
test('sibling Save follows the installed head and acknowledges only the pinned capture', async () => {
  const installed = createDeferredGate(), resume = createDeferredGate();
  let hold = false;
  const disk = memoryStorage(async stage => {
    if (hold && stage === 'ack') {
      installed.resolve();
      await resume.promise;
    }
  });
  const resolver = createTestResolver(disk), key = 'shared.ink';
  const original = JSON.stringify(newDocument('shared', 'Seed'));
  await disk.replace(key, null, original);
  const a = await resolver.openIndependentResource(key);
  const b = await resolver.openIndependentResource(key);
  const generation = doc => resolver.readAcknowledgedGeneration(key, doc.epoch);
  const initial = generation(a);
  await assert.rejects(resolver.openReadOnlyResource(key, a.first), /ambiguous/i);
  assert.equal(resolver.observeResidentRevision(key, a.root), undefined);
  appendText(a, 'a');
  appendText(a, '1');
  appendText(b, 'b');
  hold = true;
  const pendingA = a.save();
  await installed.promise;
  const first = await disk.read(key);
  assert.equal(JSON.parse(first.bytes).blocks[1].data.text, 'Seeda1');
  appendText(a, '2');
  const pendingB = b.save();
  assert.equal(generation(a), initial);
  assert.equal(generation(b), initial);
  b.close({ discard: true });
  assert.equal(resolver.currentResidentLocation(a.owner), key);
  hold = false;
  resume.resolve();
  const [receiptA, receiptB] = await Promise.all([pendingA, pendingB]);
  assert.ok(receiptB.revision < receiptA.revision);
  assert.equal(generation(a), first.token);
  assert.equal(generation(b), undefined);
  assert.equal(a.dirty, true);
  assert.equal(a.editor(a.first).read(), 'Seeda12');
  assert.equal(JSON.parse((await disk.read(key)).bytes).blocks[1].data.text, 'Seedb');
  a.editor(a.first).dispatch({ kind: 'undo' }, a.revision);
  assert.equal(a.dirty, false);
  const reader = await resolver.openReadOnlyResource(key, a.first);
  await assert.rejects(resolver.joinResource(reader, new AbortController().signal), /expired/i);
  reader.close();
  a.close();
  assert.equal(resolver.currentResidentLocation('shared'), undefined);
});

/** Preserve recovery ahead of the next sibling. Neither a blind retry nor
 * admission of an unexplained external token may replace the saved file. */
test('sibling Save reconciles a lost receipt and refuses an external replacement', async () => {
  let loseReceipt = false, disconnected = false;
  const disk = memoryStorage(stage => {
    if (stage === 'ack' && loseReceipt) {
      disconnected = true;
      throw Error('interrupted');
    }
    if (stage === 'read' && disconnected) throw Error('offline');
  });
  const resolver = createTestResolver(disk), key = 'recover.ink';
  await disk.replace(key, null, JSON.stringify(newDocument('shared', 'Seed')));
  const a = await resolver.openIndependentResource(key);
  const b = await resolver.openIndependentResource(key);
  appendText(a, 'a');
  appendText(b, 'b');
  loseReceipt = true;
  await assert.rejects(a.save(), { code: 'uncertain' });
  loseReceipt = false;
  await assert.rejects(b.save(), { code: 'uncertain' });
  assert.ok(a.dirty && b.dirty);
  disconnected = false;
  const first = await disk.read(key);
  assert.equal(JSON.parse(first.bytes).blocks[1].data.text, 'Seeda');
  await b.save();
  assert.equal(resolver.readAcknowledgedGeneration(key, a.epoch), first.token);
  assert.ok(!a.dirty && !b.dirty);
  const second = await disk.read(key);
  assert.equal(JSON.parse(second.bytes).blocks[1].data.text, 'Seedb');
  const foreign = JSON.stringify(newDocument('shared', 'outside'));
  await disk.replace(key, second.token, foreign);
  await assert.rejects(resolver.openIndependentResource(key), { code: 'conflict' });
  appendText(a, ' again');
  await assert.rejects(a.save(), { code: 'conflict' });
  assert.equal(a.dirty, true);
  assert.equal((await disk.read(key)).bytes, foreign);
  a.close({ discard: true });
  b.close();
});
