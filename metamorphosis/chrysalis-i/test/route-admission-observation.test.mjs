/** Exercise admission through the real host, public client, resolver and Workspace.
 * Publication capture is a deterministic point after scheduling and before callback entry.
 * Glossary: [Workspace](../../ontology/glossary.md#term-workspace-layout) owns the canonical route.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApplicationHost } from '@metamorphosis/chrysalis-i1/desktop';
import { createResourceService } from '@metamorphosis/chrysalis-i1/desktop/resources';
import { memoryStorage } from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';

/** Issue native clients to an admitted headless Application. Count physical storage
 * requests independently of observer invocations and grant the driver failure injection. */
async function openFixture() {
  const disk = memoryStorage(),
    system = memoryStorage();
  let io = 0;
  const services = createResourceService(
    {
      storage(_root, internal) {
        const store = internal ? system : disk;
        return {
          read(key) {
            io++;
            return store.read(key);
          },
          replace(...args) {
            io++;
            return store.replace(...args);
          },
        };
      },
      async call(op, body) {
        if (op === 'activate') return { id: 'fixture', choice: 'fixture', name: 'Fixture' };
        if (op === 'inspect')
          return { name: body.key, text: (await disk.read(body.key)).bytes, token: 'f' };
        if (op !== 'release-root' && op !== 'release-source') throw Error(op);
      },
    },
    mediaServices(),
  );
  const host = createApplicationHost();
  let grant;
  host.register({
    key: 'readers/register@1',
    title: 'Register',
    start(ctx) {
      grant = ctx.grant;
      return {};
    },
  });
  services.bindHost(host.authenticate);
  const owner = await host.launch('readers/register@1');
  const cabinet = await services.prepare('fixture', 'open');
  services.use(cabinet);
  const open = (request = { key: 'new.ink', create: true }) =>
    services.participants.acquire({
      grant,
      request,
      present() {
        throw Error('Unexpected mount');
      },
    });
  return { services, host, cabinet, owner, open, system, io: () => io };
}

test('service Save finalises once for independent registrations and never replays a snapshot', async () => {
  const f = await openFixture(),
    c = await f.open();
  const seen = [];
  const delivered = Promise.withResolvers();
  const record = (route) => {
    assert.equal(route, c.route);
    seen.push(route);
    if (seen.length === 2) delivered.resolve();
  };
  const cancel = c.onRouteAdmitted(record);
  c.onRouteAdmitted(record);
  c.onRouteAdmitted(record);
  cancel();
  cancel();
  await f.services.save(c);
  await delivered.promise;
  assert.deepEqual(seen, [c.route, c.route]);
  c.onRouteAdmitted(record)();
  await f.services.save(c);
  await f.services.saveArrangement(f.host.snapshot);
  assert.equal(seen.length, 2);
  c.release(true);
  assert.throws(() => c.onRouteAdmitted(record), /expired/);
  const stored = await f.open({ key: 'new.ink' });
  const editor = stored.lease.editor(stored.lease.first);
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'pending' }, stored.lease.revision);
  const restored = await f.open({ route: c.route });
  assert.notEqual(restored.lease.epoch, stored.lease.epoch);
  assert.equal(restored.lease.editor(restored.lease.first).read(), '');
  assert.equal(editor.read(), 'pending');
  for (const client of [restored, stored]) {
    assert.ok(client.route);
    client.onRouteAdmitted(record);
  }
  const draft = await f.open({
    seed: { key: 'demo.ink', name: 'Sample', text: 'draft', notice: '' },
  });
  assert.ok(draft.draft);
  draft.onRouteAdmitted(record);
  await f.services.saveArrangement(f.host.snapshot);
  assert.equal(seen.length, 2);
  for (const client of [draft, stored, restored]) client.release(true);
  await f.host.shutdown();
});

test('publication retries refused admission and delivers canonical membership despite Workspace save failure', async () => {
  const f = await openFixture(),
    c = await f.open();
  const seen = [],
    delivered = Promise.withResolvers();
  c.onRouteAdmitted((route) => {
    seen.push(route);
    delivered.resolve();
  });
  await c.lease.save();
  assert.deepEqual([c.route, seen.length], [undefined, 0]);
  const workspace = f.cabinet.workspace;
  const add = workspace.addResourceRoute;
  workspace.addResourceRoute = () => {
    throw Error('admission refused');
  };
  await assert.rejects(f.services.saveArrangement(f.host.snapshot), /admission refused/);
  assert.deepEqual([c.route, seen.length], [undefined, 0]);
  workspace.addResourceRoute = add;
  // A competing writer wins the system file before this Workspace's first replace.
  const competing = '{"independent":"writer"}';
  await f.system.replace('workspace.json', null, competing);
  let captured = false;
  await assert.rejects(
    f.services.saveArrangement(() => {
      assert.ok(workspace.getResourceRoute(c.route));
      assert.deepEqual(seen, []);
      c.onRouteAdmitted(() => seen.push('late'));
      captured = true;
      return f.host.snapshot();
    }),
    (error) => error.code === 'conflict',
  );
  assert.equal((await f.system.read('workspace.json')).bytes, competing);
  assert.ok(captured);
  await delivered.promise;
  assert.deepEqual(seen, [c.route]);
  c.release(true);
  await f.host.shutdown();
});

for (const boundary of [
  'cancel',
  'release',
  'owner',
  'lease',
  'withdraw-reactivate',
  'release-reactivate',
]) {
  test('queued delivery respects ' + boundary, async (t) => {
    const f = await openFixture(),
      c = await f.open(),
      seen = [];
    const cancel = c.onRouteAdmitted((route) => seen.push(route));
    await c.lease.save();
    // Hold the single deferred delivery until the host has finished retiring its grant.
    const queued = [];
    const scheduler = t.mock.method(globalThis, 'queueMicrotask', (run) => queued.push(run));
    let closing;
    await f.services.saveArrangement(() => {
      assert.ok(c.route);
      scheduler.mock.restore();
      if (boundary === 'cancel') {
        cancel();
        cancel();
      }
      if (boundary === 'release') c.release(true);
      if (boundary === 'owner') closing = f.host.shutdown();
      if (boundary === 'lease') c.lease.close();
      if (boundary === 'release-reactivate') {
        closing = f.services.release(f.cabinet);
        f.services.use(f.cabinet);
      }
      if (boundary === 'withdraw-reactivate') {
        f.services.use(undefined);
        f.services.use(f.cabinet);
      }
      return f.host.snapshot();
    });
    await closing;
    assert.equal(queued.length, 1);
    queued[0]();
    assert.deepEqual(seen, []);
    if (boundary === 'release') {
      const successor = await f.open({ route: c.route });
      assert.equal(successor.route, c.route);
      successor.release(true);
      assert.deepEqual(seen, []);
    }
    c.release(true);
    await f.host.shutdown();
  });
}

test('throws, rejection and callback reentry isolate siblings and preserve Save', async (t) => {
  const f = await openFixture(),
    c = await f.open();
  const seen = [],
    faults = [];
  const reported = Promise.withResolvers();
  t.mock.method(console, 'error', (_label, error) => {
    faults.push(error.message);
    if (faults.length === 2) reported.resolve();
  });
  c.onRouteAdmitted(() => {
    throw Error('sync observer');
  });
  c.onRouteAdmitted(async () => {
    throw Error('async observer');
  });
  c.onRouteAdmitted((route) => {
    seen.push(route);
    cancelSibling();
    c.onRouteAdmitted(() => seen.push('replay'));
  });
  const cancelSibling = c.onRouteAdmitted(() => seen.push('cancelled'));
  c.onRouteAdmitted(() => c.release(true));
  c.onRouteAdmitted(() => seen.push('retired'));
  await f.services.save(c);
  await reported.promise;
  assert.deepEqual(seen, [c.route]);
  assert.deepEqual(faults.sort(), ['async observer', 'sync observer']);
  assert.ok(f.cabinet.workspace.getResourceRoute(c.route));
  await f.host.shutdown();
});

for (const population of [1, 32])
  test(
    'ordinary typing beside ' + population + ' subscribed clients has zero admission work',
    async (t) => {
      const f = await openFixture(),
        pending = [];
      const other = await f.open({ key: 'other.ink', create: true });
      let notifications = 0,
        scans = 0;
      for (let n = 0; n < population; n++) {
        const client = await f.open({ key: 'pending-' + n + '.ink', create: true });
        client.onRouteAdmitted(() => notifications++);
        pending.push(client);
      }
      const workspace = f.cabinet.workspace,
        descriptor = Object.getOwnPropertyDescriptor(workspace, 'routes');
      Object.defineProperty(workspace, 'routes', {
        ...descriptor,
        get() {
          scans++;
          return descriptor.get.call(this);
        },
      });
      const before = f.io();
      const microtasks = t.mock.method(globalThis, 'queueMicrotask');
      const editor = other.lease.editor(other.lease.first);
      editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'words' }, editor.revision);
      await Promise.resolve();
      assert.deepEqual(
        [notifications, scans, f.io() - before, microtasks.mock.callCount()],
        [0, 0, 0, 0],
      );
      await f.services.save(other);
      assert.equal(microtasks.mock.callCount(), 0, 'no dispatch without listeners');
      for (const client of pending) client.release(true);
      other.release(true);
      await f.host.shutdown();
    },
  );

test('native clients always expose observation alongside ordinary admission', async () => {
  const f = await openFixture(),
    c = await f.open();
  assert.equal(typeof c.onRouteAdmitted, 'function');
  await f.services.save(c);
  assert.ok(c.route);
  c.release();
  await f.host.shutdown();
});

test('observation starts at live delivery when the same Cabinet was reactivated during acquisition', async () => {
  const f = await openFixture(),
    opening = f.open();
  f.services.use(undefined);
  f.services.use(f.cabinet);
  const c = await opening,
    seen = [];
  const delivered = Promise.withResolvers();
  c.onRouteAdmitted((route) => {
    seen.push(route);
    delivered.resolve();
  });
  await f.services.save(c);
  await delivered.promise;
  assert.deepEqual(seen, [c.route]);
  c.release(true);
  await f.host.shutdown();
});

test('an entered asynchronous observer can outlive Save and retirement', async () => {
  const f = await openFixture(),
    c = await f.open();
  const entered = Promise.withResolvers(),
    finish = Promise.withResolvers(),
    completed = Promise.withResolvers();
  c.onRouteAdmitted(async () => {
    entered.resolve();
    await finish.promise;
    completed.resolve();
  });
  await f.services.save(c);
  await entered.promise;
  c.release(true);
  finish.resolve();
  await completed.promise;
  await f.host.shutdown();
});

test('the real Workspace writer refuses its own filename without admitting or notifying', async () => {
  const f = await openFixture();
  const client = await f.open({ key: 'workspace.json', create: true });
  const seen = [];
  client.onRouteAdmitted((route) => seen.push(route));
  await client.lease.save();
  assert.ok(client.lease.stored);
  await assert.rejects(f.services.saveArrangement(f.host.snapshot), /acknowledged native binding/);
  assert.equal(client.route, undefined);
  assert.deepEqual(f.cabinet.workspace.routes, []);
  assert.deepEqual(seen, []);
  client.release(true);
  await f.host.shutdown();
});

test('reselecting the current Cabinet or releasing a provisional Cabinet preserves the interval', async () => {
  const f = await openFixture(),
    client = await f.open();
  const delivered = Promise.withResolvers();
  client.onRouteAdmitted((route) => delivered.resolve(route));
  f.services.use(f.cabinet);
  const provisional = await f.services.prepare('fixture', 'open');
  await f.services.release(provisional);
  await f.services.save(client);
  assert.equal(await delivered.promise, client.route);
  client.release(true);
  await f.host.shutdown();
});

test('a still-live old client cannot enrol after same-object reactivation', async () => {
  const f = await openFixture(),
    old = await f.open(),
    seen = [];
  old.onRouteAdmitted((route) => seen.push(route));
  f.services.use(undefined);
  f.services.use(f.cabinet);
  assert.equal(f.services.isClient(old), true);
  assert.equal(old.lease.closed, false);
  assert.throws(() => old.onRouteAdmitted(() => {}), /expired/);
  const fresh = await f.open({ key: 'fresh.ink', create: true });
  const delivered = Promise.withResolvers();
  fresh.onRouteAdmitted((route) => delivered.resolve(route));
  await f.services.save(fresh);
  assert.equal(await delivered.promise, fresh.route);
  assert.deepEqual(seen, []);
  old.release(true);
  fresh.release(true);
  await f.host.shutdown();
});

test('initial stored admission can withdraw its Cabinet before observation captures the delivery interval', async () => {
  const f = await openFixture(),
    seed = await f.open();
  await f.services.save(seed);
  seed.release(true);
  const writer = f.cabinet.workspace,
    add = writer.addResourceRoute.bind(writer);
  writer.addResourceRoute = (...args) => {
    const id = add(...args);
    f.services.use(undefined);
    return id;
  };
  const client = await f.open({ key: 'new.ink' });
  assert.ok(client.route);
  assert.equal(f.services.isClient(client), true);
  assert.throws(() => client.onRouteAdmitted(() => {}), /expired/);
  client.release(true);
  await f.host.shutdown();
});

test('throwing and rejecting route diagnostics preserve subsequent callbacks and service Save', async t => {
  const fixture = await openFixture(), client = await fixture.open();
  const delivered = [], reports = [];
  t.mock.method(console, 'error', (_label, reason) => {
    reports.push(reason.message);
    if (reason.message === 'synchronous') throw Error('diagnostic threw');
    return Promise.reject(Error('diagnostic rejected'));
  });
  client.onRouteAdmitted(() => { throw Error('synchronous'); });
  client.onRouteAdmitted(async () => { throw Error('asynchronous'); });
  client.onRouteAdmitted(id => delivered.push(id));
  await fixture.services.save(client);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(delivered, [client.route]);
  assert.deepEqual(reports, ['synchronous','asynchronous']);
  assert.ok(fixture.cabinet.workspace.getResourceRoute(client.route));
  await fixture.services.save(client);
  assert.equal(delivered.length, 1);
  await fixture.host.shutdown();
});

/** A receiving client is the upper bound of its borrow, even when its caller's
 * signal remains live. Releasing that client must leave the independent peer
 * reader and source writer in the same resident. */
test('a binding reader retires with its receiving client while the source peers stay eligible', async () => {
  const f = await openFixture();
  const source = await f.open({ key: 'source.ink', create: true });
  const receiver = await f.open({ key: 'receiver.ink', create: true });
  const peer = await f.open({ key: 'peer.ink', create: true });
  const caller = new AbortController();
  const target = source.lease.first;
  source.lease.editor(target).dispatch({ kind: 'replace', start: 0, end: 0, text: 'Live source.' }, source.lease.revision);
  await f.services.save(source);
  const address = { scope: source.blockBindingScope, owner: source.lease.owner,
    block: source.lease.first.id, hint: source.key };
  const borrow = client => f.services.participants.borrowBlockSource(client, address, caller.signal);
  const reader = await borrow(receiver);
  const independent = await borrow(peer);
  try {
    receiver.release(true);
    assert.equal(caller.signal.aborted, false);
    assert.equal(reader.closed, true);
    assert.equal(independent.closed, false);
    assert.equal(independent.epoch, source.lease.epoch);
    source.lease.editor(target).dispatch({ kind: 'replace', start: 0, end: 0, text: 'Still ' }, source.lease.revision);
    assert.equal(independent.editor(target).read(), 'Still Live source.');
    caller.abort();
    assert.equal(independent.closed, true);
    assert.equal(source.lease.closed, false);
  } finally {
    caller.abort();
    reader.close();
    independent.close();
    receiver.release(true);
    peer.release(true);
    source.release(true);
    await f.host.shutdown();
  }
});
