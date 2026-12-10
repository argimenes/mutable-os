/** Independently reproduce canonical route ownership and persistent ontology. Run
 * unchanged against the rejected I-B resource boundary or its grant-based successor.
 * The client factory only adapts the published acquisition signature for the control.
 *
 * Glossary
 * [Retirement disposition](../../ontology/glossary.md#concept-retirement-disposition) — private membership intent for one release.
 * [Lease](../../ontology/glossary.md#term-lease) — authority for one live resource acquisition.
 * [Workspace](../../ontology/glossary.md#term-workspace-layout) — canonical graph published separately from Desktop state.
 */
import { createRouteOwnership } from '../mutable/route-ownership.mts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createApplicationHost, reconcileArrangement } from '@metamorphosis/chrysalis-i1/desktop';
import { createResourceService } from '@metamorphosis/chrysalis-i1/desktop/resources';
import { memoryStorage, newDocument } from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';

/** An ordinary caller supplies independent resource definitions. The in-memory transport
 * preserves acknowledged bytes and can hold one real resolver read across retirement. */
async function fixture() {
  const disk = memoryStorage(),
    system = memoryStorage();
  await disk.replace('letter.ink', null, JSON.stringify(newDocument('writer', 'witness')));
  let waiting,
    failRead = false;
  const transport = {
    storage(_root, internal) {
      if (internal) return system;
      return {
        ...disk,
        async read(key) {
          if (failRead) {
            failRead = false;
            throw Error('Fixture read failed');
          }
          if (waiting) {
            const block = waiting;
            waiting = undefined;
            block.enter();
            await block.gate;
          }
          return disk.read(key);
        },
      };
    },
    async call(op) {
      if (op === 'activate') return { id: 'active-root', choice: 'primary', name: 'Fixture' };
      if (op === 'inspect')
        return {
          name: 'letter.ink',
          source: 'source',
          token: 'f',
          text: (await disk.read('letter.ink')).bytes,
        };
      if (op === 'release-root' || op === 'release-source') return;
      throw Error('Unexpected transport operation ' + op);
    },
  };
  const host = createApplicationHost(),
    resources = createResourceService(transport, mediaServices());
  resources.bindHost?.(host.authenticate);
  const cabinet = await resources.prepare('primary', 'open');
  resources.use(cabinet);
  const actors = new Map();
  function register(key) {
    host.register({
      key,
      title: key,
      start(ctx) {
        actors.set(ctx.id, ctx);
        return {};
      },
    });
  }
  function acquire(id, definition, request) {
    const ctx = actors.get(id);
    const authority = ctx.grant
      ? { grant: ctx.grant }
      : { owner: id, definition, signal: ctx.signal };
    return resources.acquire({
      ...authority,
      request,
      present() {
        throw Error('Headless participant cannot mount');
      },
    });
  }
  const routes = () => cabinet.workspace.routes ?? cabinet.workspace.windows;
  function delayNextRead() {
    let enter, resume;
    const entered = new Promise((resolve) => {
      enter = resolve;
    });
    const gate = new Promise((resolve) => {
      resume = resolve;
    });
    waiting = { enter, gate };
    return { entered, resume };
  }
  register('archive/index@1');
  register('printing/reader@1');
  return {
    system,
    disk,
    resources,
    host,
    actors,
    acquire,
    routes,
    cabinet,
    delayNextRead,
    failNextRead() {
      failRead = true;
    },
  };
}
const a = 'archive/index@1',
  b = 'printing/reader@1';
test('headless acquisition persists an Application and a resource reference without creating Window geometry', async () => {
  const f = await fixture(),
    id = await f.host.launch(a),
    lease = await f.acquire(id, a, { key: 'letter.ink' });
  await f.resources.saveArrangement(f.host.snapshot);
  const file = JSON.parse((await f.system.read('workspace.json')).bytes);
  assert.deepEqual(
    file.blocks.filter((r) => r.type === 'core/window@1'),
    [],
  );
  assert.deepEqual(file.placements, []);
  assert.equal(f.routes().find((r) => r.id === lease.route).instanceId, id);
  assert.equal(file.relations.find((e) => e.id === lease.route).object.owner, 'writer');
  assert.equal(f.cabinet.workspace.windows.length, 0);
  lease.release(true);
  await f.host.shutdown();
});
test('another definition, a sibling instance and forged owner strings cannot acquire an existing route', async () => {
  const f = await fixture(),
    one = await f.host.launch(a),
    two = await f.host.launch(a),
    foreign = await f.host.launch(b);
  const first = await f.acquire(one, a, { key: 'letter.ink' }),
    id = first.route;
  await assert.rejects(f.acquire(foreign, b, { route: id }));
  await assert.rejects(f.acquire(two, a, { route: id }));
  await assert.rejects(
    f.resources.acquire({
      grant: { id: one },
      owner: one,
      definition: a,
      signal: new AbortController().signal,
      request: { route: id },
      present() {},
    }),
  );
  assert.equal(
    f.routes().some((r) => r.id === id),
    true,
  );
  const sibling = await f.acquire(two, a, { key: 'letter.ink' });
  assert.notEqual(sibling.route, id);
  assert.equal(sibling.lease.epoch, first.lease.epoch);
  sibling.release();
  first.release(true);
  await f.host.shutdown();
});
test('a restored owner reserves its route before an asynchronous open and releases that reservation after failure or cancellation', async () => {
  const f = await fixture(),
    owner = await f.host.launch(a),
    first = await f.acquire(owner, a, { key: 'letter.ink' }),
    id = first.route;
  first.release(true);
  await f.host.shutdown();
  const arrangement = { schema: 2, instances: [{ id: owner, definition: a, routes: [id] }] };
  await f.host.restore(arrangement);
  const delayed = f.delayNextRead(),
    opening = f.acquire(owner, a, { route: id });
  await delayed.entered;
  const competing = f.acquire(owner, a, { route: id });
  const outcome = await Promise.race([
    competing.then(
      () => 'allowed',
      () => 'refused',
    ),
    Promise.resolve().then(() => new Promise((resolve) => setImmediate(() => resolve('pending')))),
  ]);
  delayed.resume();
  const renewed = await opening;
  assert.equal(outcome, 'refused');
  renewed.release(true);
  await f.host.close(owner);
  await f.host.restore(arrangement);
  f.failNextRead();
  await assert.rejects(f.acquire(owner, a, { route: id }), /Fixture read failed/);
  const slow = f.delayNextRead(),
    cancelled = f.acquire(owner, a, { route: id });
  await slow.entered;
  await f.host.close(owner);
  await f.host.restore(arrangement);
  const successor = f.acquire(owner, a, { route: id });
  const rejection = assert.rejects(cancelled);
  slow.resume();
  await rejection;
  const live = await successor;
  first.release();
  renewed.release();
  assert.equal(f.routes().find((r) => r.id === id).document.owner, 'writer');
  live.release();
  assert.equal(f.routes().length, 0);
  await f.host.shutdown();
});
test('canonical ownership repairs a stale layout without assigning it to a same-definition sibling', async () => {
  const f = await fixture(),
    one = await f.host.launch(a),
    first = await f.acquire(one, a, { key: 'letter.ink' }),
    id = first.route;
  const stale = { schema: 2, instances: [{ id: 'other', definition: a, routes: [id] }] };
  const repaired = reconcileArrangement(stale, f.routes());
  assert.deepEqual(repaired.instances.find((r) => r.id === 'other').routes, []);
  assert.deepEqual(repaired.instances.find((r) => r.id === one).routes, [id]);
  first.release();
  await f.host.shutdown();
});

test('replaying the owner ID on a fresh launch does not reissue the saved route grant', async () => {
  const f = await fixture(),
    owner = await f.host.launch(a),
    client = await f.acquire(owner, a, { key: 'letter.ink' }),
    id = client.route;
  client.release(true);
  await f.host.shutdown();
  await f.host.launch(a, { id: owner, routes: [id] });
  await assert.rejects(f.acquire(owner, a, { route: id }));
  await f.host.shutdown();
  const layout = { schema: 2, instances: [{ id: owner, definition: a, routes: [id] }] };
  await f.host.restore(layout);
  const restored = await f.acquire(owner, a, { route: id });
  assert.equal(restored.route, id);
  restored.release(true);
  await f.host.shutdown();
});

test('the delegated participant object lacks Cabinet administration and an unrelated host cannot mint a grant', async () => {
  const f = await fixture(),
    ports = f.resources.participants;
  for (const key of ['bindHost', 'use', 'prepare', 'release', 'saveArrangement'])
    assert.equal(ports[key], undefined);
  for (const key of ['workspace', 'system', 'resolver'])
    assert.equal(ports.current[key], undefined);
  assert.throws(() => ports.transport.call('release-root', { root: ports.current.id }));
  assert.throws(() => f.resources.bindHost(() => undefined));
  const other = createApplicationHost();
  let forged;
  other.register({
    key: a,
    title: a,
    start(context) {
      forged = context.grant;
      return {};
    },
  });
  await other.launch(a);
  await assert.rejects(
    ports.acquire({ grant: forged, request: { key: 'letter.ink' }, present() {} }),
  );
  assert.equal(f.routes().length, 0);
  await other.shutdown();
  await f.host.shutdown();
});

test('removing a canonical route during a pending read cannot resurrect that route', async () => {
  const f = await fixture(),
    owner = await f.host.launch(a),
    first = await f.acquire(owner, a, { key: 'letter.ink' }),
    id = first.route;
  first.release(true);
  await f.host.shutdown();
  await f.host.restore({ schema: 2, instances: [{ id: owner, definition: a, routes: [id] }] });
  const read = f.delayNextRead(),
    pending = f.acquire(owner, a, { route: id });
  await read.entered;
  f.cabinet.workspace.removeResourceRoute(id, { id: owner, definition: a });
  read.resume();
  await assert.rejects(pending, /route changed/);
  assert.deepEqual(f.routes(), []);
  await f.host.shutdown();
});

test('several resource edges share one participant and ordinary resource input bypasses Workspace capture', async () => {
  const f = await fixture(),
    owner = await f.host.launch(a);
  const first = await f.acquire(owner, a, { key: 'letter.ink' }),
    second = await f.acquire(owner, a, { duplicate: first });
  await f.resources.saveArrangement(f.host.snapshot);
  const bytes = (await f.system.read('workspace.json')).bytes,
    file = JSON.parse(bytes);
  assert.equal(file.schema, 2);
  assert.equal(
    file.blocks.filter((b) => b.type === 'core/application@1' && b.data.instance === owner).length,
    1,
  );
  assert.equal(file.relations.filter((e) => e.role === 'core/opens@1').length, 2);
  assert.equal(file.placements.length, 0);
  const revision = f.cabinet.workspace.revision;
  const measured = f.cabinet.workspace;
  let inventoryReads = 0,
    captures = 0;
  const descriptor = Object.getOwnPropertyDescriptor(measured, 'routes');
  Object.defineProperty(measured, 'routes', {
    ...descriptor,
    get() {
      inventoryReads++;
      return descriptor.get.call(this);
    },
  });
  const save = measured.save;
  measured.save = (...args) => {
    captures++;
    return save.apply(measured, args);
  };
  const editor = first.lease.editor(first.lease.first);
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'new' }, editor.revision);
  assert.deepEqual([inventoryReads, captures, measured.revision], [0, 0, revision]);
  assert.equal((await f.system.read('workspace.json')).bytes, bytes);
  first.release();
  assert.equal(second.lease.closed, false);
  assert.equal(f.routes().length, 1);
  second.release(true);
  await f.host.shutdown();
});

/** Give the private coordinator a real restored Workspace route and authenticated host.
 * The public setup creates the durable fixture. All contenders thereafter use the same
 * coordinator and Cabinet so a successful reacquisition observes its occupation map. */
async function restoreRouteForPrivateRetirement() {
  const f = await fixture();
  const owner = await f.host.launch(a);
  const seed = await f.acquire(owner, a, { key: 'letter.ink' });
  const id = seed.route;
  seed.release(true);
  await f.host.shutdown();
  const arrangement = { schema: 2, instances: [{ id: owner, definition: a, routes: [id] }] };
  await f.host.restore(arrangement);
  const coordinator = createRouteOwnership();
  coordinator.bindHost(f.host.authenticate);
  const reserve = () => coordinator.reserve(f.actors.get(owner).grant, f.cabinet, id);
  return { f, owner, arrangement, reserve, id };
}

test('obsolete private removal leaves the successor exclusive and never invokes the writer', async () => {
  const { f, reserve, id } = await restoreRouteForPrivateRetirement();
  const old = reserve();
  old.release('RetainMembership');
  const successor = reserve();
  const writer = f.cabinet.workspace;
  const remove = writer.removeResourceRoute.bind(writer);
  let removals = 0;
  writer.removeResourceRoute = (...args) => {
    removals++;
    return remove(...args);
  };
  old.release('RemoveMembership');
  assert.equal(removals, 0);
  assert.ok(writer.getResourceRoute(id));
  assert.throws(reserve, /already acquired/);
  successor.release('RemoveMembership');
  assert.equal(removals, 1);
  assert.equal(writer.getResourceRoute(id), undefined);
  await f.host.shutdown();
});

test('aborting a pending claim retains the record and immediately releases occupation', async () => {
  const { f, owner, arrangement, reserve, id } = await restoreRouteForPrivateRetirement();
  reserve();
  await f.host.close(owner);
  assert.ok(f.cabinet.workspace.getResourceRoute(id));
  await f.host.restore(arrangement);
  const successor = reserve();
  assert.throws(reserve, /already acquired/);
  successor.release('RemoveMembership');
  assert.equal(f.cabinet.workspace.getResourceRoute(id), undefined);
  await f.host.shutdown();
});

test('public release retains on true, removes on false or omission, and cleans up after a writer exception', async () => {
  const f = await fixture();
  const owner = await f.host.launch(a);
  const writer = f.cabinet.workspace;
  const first = await f.acquire(owner, a, { key: 'letter.ink' });
  const id = first.route;
  first.release(true);
  assert.ok(writer.getResourceRoute(id));

  const current = await f.acquire(owner, a, { route: id });
  const remove = writer.removeResourceRoute.bind(writer);
  const failure = Error('Workspace writer refused removal');
  let attempts = 0;
  writer.removeResourceRoute = () => {
    attempts++;
    throw failure;
  };
  assert.throws(() => current.release(false), (error) => error === failure);
  assert.equal(current.lease.closed, true);
  current.release();
  assert.equal(attempts, 1);
  assert.ok(writer.getResourceRoute(id));
  writer.removeResourceRoute = remove;
  // The newly launched grant had no restoration list. Reacquiring also needs the
  // previous admission to survive the writer failure as well as the token to be free.
  const successor = await f.acquire(owner, a, { route: id });
  successor.release();
  assert.equal(writer.getResourceRoute(id), undefined);
  await f.host.shutdown();
});

test('direct first Document Save can precede admission of a live client at explicit publication', async () => {
  const f = await fixture();
  const owner = await f.host.launch(a);
  const client = await f.acquire(owner, a, { key: 'new.ink', create: true });
  assert.equal(client.lease.stored, false);
  assert.equal(client.route, undefined);
  await client.lease.save();
  assert.equal(client.lease.stored, true);
  assert.equal(client.route, undefined);
  assert.deepEqual(f.routes(), []);

  await f.resources.saveArrangement(f.host.snapshot);
  assert.equal(f.cabinet.workspace.getResourceRoute(client.route).key, 'new.ink');
  const saved = JSON.parse((await f.system.read('workspace.json')).bytes);
  assert.ok(saved.relations.some((edge) => edge.id === client.route));
  client.release(true);
  await f.host.shutdown();
});
