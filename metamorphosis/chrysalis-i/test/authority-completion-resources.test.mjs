/** Bilateral qualification of explicit resource retirement. These independent Applications
 * can restore before or after their file becomes available. The oracle reads the public
 * Workspace graph, compares authored bytes, and reopens the acknowledged arrangement.
 *
 * Glossary
 * [Lease](../../ontology/glossary.md#term-lease) — access held by an admitted resource client.
 * [Workspace](../../ontology/glossary.md#term-workspace-layout) — canonical enduring resource membership.
 * [Registry](../../ontology/glossary.md#term-registry) — installed vocabulary inspected by a reader.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createApplicationHost, reconcileArrangement } from '@metamorphosis/chrysalis-i1/desktop';
import { createResourceService } from '@metamorphosis/chrysalis-i1/desktop/resources';
import {
  createResolver,
  memoryStorage,
  openWorkspace,
} from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';

const definition = 'reading-room/proof-table@1';
/** Create acknowledged resources in a real Workspace. A switchable absent-file adapter
 * withholds the native bytes while the test keeps the original generation available for recovery. */
async function cabinetFixture() {
  const files = memoryStorage(),
    system = memoryStorage(),
    media = mediaServices();
  const unavailable = new Set(),
    originals = new Map(),
    routeIds = {};
  let heldRead;
  const workspace = await openWorkspace(system, 'workspace.json', media);
  const resolver = createResolver({ ...media, storage: files });
  const records = [
    { id: 'proofreader', definition, routes: [] },
    { id: 'neighbour', definition, routes: [] },
  ];
  for (const [key, owner] of [
    ['page.ink', records[0]],
    ['folio.ink', records[0]],
    ['sibling.ink', records[1]],
  ]) {
    const lease = await resolver.create(key, { text: key });
    await lease.save();
    originals.set(key, (await files.read(key)).bytes);
    const route = workspace.addResourceRoute(owner, lease);
    routeIds[key] = route;
    owner.routes.push(route);
    lease.close();
  }
  await workspace.save();
  await system.replace('desktop.json', null, JSON.stringify({ schema: 2, instances: records }));
  const transport = {
    storage(_root, privateFiles) {
      return privateFiles
        ? system
        : {
            ...files,
            async read(key) {
              if (heldRead?.key === key) {
                const held = heldRead;
                heldRead = undefined;
                held.started();
                await held.barrier;
              }
              return unavailable.has(key) ? null : files.read(key);
            },
          };
    },
    async call(op) {
      if (op === 'activate') return { id: 'root', choice: 'choice', name: 'Review cabinet' };
      if (op === 'release-root' || op === 'release-source') return;
      throw Error('Unexpected operation ' + op);
    },
  };
  /** Start a fresh host on the same Cabinet bytes. The app chooses whether a missing
   * resource fails its startup, or remains an unresolved member of its running instance. */
  async function open({ fail = false, register = true } = {}) {
    const resources = createResourceService(transport, media),
      byInstance = new Map(),
      diagnostics = [];
    const host = createApplicationHost({
      abandonRoutes: (owner, routes) => resources.abandonRoutes?.(owner, routes),
      report: (e) => diagnostics.push(String(e)),
      present: () => ({
        body: {},
        bounds: () => ({ x: 0, y: 0, width: 100, height: 100, z: 1 }),
        activate() {},
        close() {},
      }),
    });
    resources.bindHost(host.authenticate);
    const root = await resources.prepare('choice', 'open');
    resources.use(root);
    const participant = resources.participants;
    function install() {
      return host.register({
        key: definition,
        title: 'Proof table',
        async start(ctx, input) {
          const state = {
            ctx,
            byRoute: new Map(),
            unresolved: new Set(input.routes ?? []),
            canClose: true,
          };
          byInstance.set(ctx.id, state);
          for (const route of [...state.unresolved]) {
            try {
              const client = await participant.acquire({
                grant: ctx.grant,
                request: { route },
                present() {
                  throw Error('Unexpected mount');
                },
              });
              state.unresolved.delete(route);
              state.byRoute.set(route, client);
            } catch (error) {
              if (fail) throw error;
            }
          }
          return {
            canClose: () => state.canClose,
            routes: () => [...state.unresolved, ...state.byRoute.keys()],
          };
        },
      });
    }
    if (register) install();
    const arrangement = JSON.parse((await system.read('desktop.json')).bytes);
    await host.restore(reconcileArrangement(arrangement, root.workspace.routes));
    return {
      host,
      resources,
      root,
      participant,
      byInstance,
      diagnostics,
      install,
      publish: () => resources.saveArrangement(host.snapshot),
      async suspend() {
        assert.equal(await host.shutdown(() => resources.saveArrangement(host.snapshot)), true);
        await resources.release(root);
      },
    };
  }
  async function assertOriginalFiles() {
    for (const [key, bytes] of originals) assert.equal((await files.read(key)).bytes, bytes);
  }
  /** Hold exactly one native read so a caller can probe a real in-flight reservation. */
  function holdRead(key) {
    let started, release;
    const entered = new Promise((resolve) => {
      started = resolve;
    });
    const barrier = new Promise((resolve) => {
      release = resolve;
    });
    heldRead = { key, started, barrier };
    return { entered, release };
  }
  return { open, media, unavailable, routeIds, assertOriginalFiles, holdRead };
}

test('explicit closure retires live and unresolved memberships of exactly one owner, while refusal and temporary suspension retain them', async () => {
  const f = await cabinetFixture();
  f.unavailable.add('folio.ink');
  const first = await f.open(),
    target = first.byInstance.get('proofreader');
  const missing = f.routeIds['folio.ink'],
    live = f.routeIds['page.ink'],
    sibling = f.routeIds['sibling.ink'];
  assert.equal(target.unresolved.has(missing), true);
  target.ctx.window().close();
  assert.equal(target.ctx.signal.aborted, false);
  assert.ok(first.root.workspace.getResourceRoute(missing));
  assert.ok(first.root.workspace.getResourceRoute(live));
  target.canClose = false;
  assert.equal(await first.host.close('proofreader'), false);
  assert.ok(first.root.workspace.getResourceRoute(missing));
  target.canClose = true;
  await first.suspend();
  const second = await f.open();
  assert.ok(second.byInstance.get('proofreader').unresolved.has(missing));
  assert.equal(await second.host.close('proofreader'), true);
  const remaining = second.root.workspace.routes.map((r) => r.id);
  await second.suspend();
  f.unavailable.clear();
  const cold = await f.open();
  assert.deepEqual(
    { remaining, restored: cold.host.snapshot().instances.map((r) => r.id) },
    { remaining: [sibling], restored: ['neighbour'] },
  );
  await cold.suspend();
  await f.assertOriginalFiles();
});

test('failed startup, missing provider and withdrawal retain membership for a later reinstallation', async () => {
  const f = await cabinetFixture();
  f.unavailable.add('folio.ink');
  const failed = await f.open({ fail: true });
  assert.equal(failed.byInstance.get('proofreader').ctx.signal.aborted, true);
  assert.ok(failed.root.workspace.getResourceRoute(f.routeIds['folio.ink']));
  await failed.suspend();
  const absent = await f.open({ register: false });
  assert.equal(absent.byInstance.size, 0);
  assert.equal(absent.root.workspace.routes.length, 3);
  await absent.suspend();
  f.unavailable.clear();
  const recovery = await f.open();
  assert.equal(recovery.byInstance.get('proofreader').byRoute.size, 2);
  await recovery.host.withdraw(definition);
  assert.ok(recovery.byInstance.get('proofreader').ctx.signal.aborted);
  assert.equal(recovery.root.workspace.routes.length, 3);
  recovery.install();
  await recovery.host.retryUnavailable();
  assert.equal(recovery.byInstance.get('proofreader').byRoute.size, 2);
  await recovery.suspend();
  await f.assertOriginalFiles();
});

test('an independent consumer can abandon one unavailable membership only with its owning live grant', async () => {
  const f = await cabinetFixture();
  f.unavailable.add('folio.ink');
  const world = await f.open();
  const missing = f.routeIds['folio.ink'],
    live = f.routeIds['page.ink'],
    sibling = f.routeIds['sibling.ink'];
  const target = world.byInstance.get('proofreader'),
    other = world.byInstance.get('neighbour');
  const abandon = (grant, id) => world.participant.abandonRoute(grant, id);
  await assert.rejects(async () => abandon(other.ctx.grant, missing));
  await assert.rejects(async () => abandon(target.ctx.grant, live));
  await abandon(target.ctx.grant, missing);
  target.unresolved.delete(missing);
  assert.deepEqual(new Set(world.root.workspace.routes.map((r) => r.id)), new Set([live, sibling]));
  await world.suspend();
  await assert.rejects(async () => abandon(target.ctx.grant, live));
  const cold = await f.open();
  assert.deepEqual([...cold.byInstance.get('proofreader').byRoute.keys()], [live]);
  await cold.suspend();
  await f.assertOriginalFiles();
});

test('a participant consumes trusted vocabulary installed after it acquired the read port, without receiving any installation operations', async () => {
  const f = await cabinetFixture(),
    world = await f.open(),
    view = world.participant.media.registry;
  const key = 'reading-room/marginalia@1',
    text = view.block('core/text@1');
  const descriptor = { ...text, key };
  f.media.registry.install({ blocks: [descriptor] });
  assert.equal(view.block(key).key, key);
  assert.throws(() => view.block('reading-room/unknown@1'));
  const mutationPorts = {
    install: typeof view.install,
    register: typeof world.participant.media.commands?.register,
    contribute: typeof world.participant.media.commands?.contribute,
  };
  assert.deepEqual(mutationPorts, {
    install: 'undefined',
    register: 'undefined',
    contribute: 'undefined',
  });
  await world.suspend();
});

test('a fresh generation cannot abandon inherited memberships by replaying the saved instance ID', async () => {
  const f = await cabinetFixture(),
    world = await f.open();
  await world.suspend();
  const root = await world.resources.prepare('choice', 'open');
  world.resources.use(root);
  const route = f.routeIds['folio.ink'];
  // No host.restore call admits the previously saved arrangement to this new generation.
  // The exact same ID and route may still be supplied by a caller in a fresh launch.
  await world.host.launch(definition, { id: 'proofreader', routes: [route] });
  const fresh = world.byInstance.get('proofreader');
  assert.equal(fresh.byRoute.size, 0);
  let refused = false;
  try {
    await world.participant.abandonRoute(fresh.ctx.grant, route);
  } catch {
    refused = true;
  }
  await world.host.close('proofreader');
  const survivors = root.workspace.routes.map((r) => r.key).sort();
  assert.deepEqual(
    { refused, survivors },
    { refused: true, survivors: ['folio.ink', 'page.ink', 'sibling.ink'] },
  );
  await world.host.shutdown();
  await world.resources.release(root);
  await f.assertOriginalFiles();
});

test('deliberate dormant retirement uses the retained record while an absent provider cannot supply a live client', async () => {
  const f = await cabinetFixture();
  f.unavailable.add('folio.ink');
  const absent = await f.open({ register: false });
  assert.equal(absent.byInstance.size, 0);
  assert.equal(await absent.host.close('proofreader'), true);
  assert.deepEqual(
    absent.root.workspace.routes.map((r) => r.key),
    ['sibling.ink'],
  );
  await absent.suspend();
  const recovered = await f.open();
  assert.deepEqual([...recovered.byInstance.keys()], ['neighbour']);
  await recovered.suspend();
  await f.assertOriginalFiles();
});

test('an in-flight opening and a locally retained route both obey their original generations', async () => {
  const f = await cabinetFixture();
  f.unavailable.add('folio.ink');
  const world = await f.open(),
    target = world.byInstance.get('proofreader');
  const present = () => () => {};
  const missing = f.routeIds['folio.ink'];
  f.unavailable.clear();
  const hold = f.holdRead('folio.ink');
  const pending = world.participant.acquire({
    grant: target.ctx.grant,
    request: { route: missing },
    present,
  });
  await hold.entered;
  try {
    await assert.rejects(async () => world.participant.abandonRoute(target.ctx.grant, missing));
  } finally {
    hold.release();
  }
  const recovered = await pending;
  assert.equal(recovered.route, missing);
  const fresh = await world.participant.acquire({
    grant: target.ctx.grant,
    request: { duplicate: recovered },
    present,
  });
  assert.notEqual(fresh.route, missing);
  const extra = fresh.route;
  fresh.release(true);
  // This additional route was created by the live grant after startup. The provider
  // never included it in its restore input or returned instance.routes() list.
  assert.ok(world.root.workspace.getResourceRoute(extra));
  assert.equal(await world.host.close('proofreader'), true);
  assert.equal(world.root.workspace.getResourceRoute(extra), undefined);
  assert.deepEqual(
    world.root.workspace.routes.map((r) => r.key),
    ['sibling.ink'],
  );
  await world.suspend();
  await f.assertOriginalFiles();
});
