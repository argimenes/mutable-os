/** Independent resource participation witnesses. Storage contains real SDK wire
 * Documents and Workspace bytes. No presenter or private registry is installed.
 *
 * Glossary
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — selected directory and its system storage.
 * [Workspace](../../ontology/glossary.md#term-workspace-layout) — canonical record of participation in its Cabinet.
 * [Lease](../../ontology/glossary.md#term-lease) — one client's admitted access to a resident Document.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createApplicationHost } from '@metamorphosis/chrysalis-i1/desktop';
import { createResourceService } from '@metamorphosis/chrysalis-i1/desktop/resources';
import { memoryStorage } from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';

/** Prepare an isolated in-memory Cabinet using the same public interfaces as a native
 * directory. All clients get the real resolver, not a stubbed ownership decision. */
async function openReviewCabinet() {
  const files = memoryStorage(),
    system = memoryStorage();
  const transport = {
    storage: (_root, privateFiles) => (privateFiles ? system : files),
    async call(name, body) {
      if (name === 'activate') return { id: 'root', name: 'Review Cabinet', choice: 'chosen' };
      if (name === 'inspect') {
        const entry = await files.read(body.key);
        return { ...entry, text: entry.bytes, source: 'temporary', name: body.key };
      }
      if (name === 'release-root' || name === 'release-source') return;
      throw Error('Unexpected operation: ' + name);
    },
  };
  const resources = createResourceService(transport, mediaServices());
  const participants = resources.participants ?? resources;
  const host = createApplicationHost();
  resources.bindHost?.(host.authenticate);
  const cabinet = await resources.prepare('chosen', 'open');
  resources.use(cabinet);
  const contexts = new Map();
  for (const definition of ['review/archive', 'review/independent']) {
    host.register({
      key: definition,
      title: definition,
      start(ctx) {
        contexts.set(ctx.id, { ctx, definition });
        return {};
      },
    });
  }
  /** The historical control accepted strings. The current implementation must
   * authenticate the admitted generation even though the oracle uses identical owners. */
  async function acquire(instance, request) {
    const { ctx, definition } = contexts.get(instance);
    const authority = ctx.grant
      ? { grant: ctx.grant }
      : { owner: instance, definition, signal: ctx.signal };
    return participants.acquire({
      ...authority,
      request,
      present() {
        throw Error('Headless resource was mounted');
      },
    });
  }
  return { host, resources, participants, system, files, cabinet, acquire };
}

test('two independent providers can share a Document but cannot annex its existing canonical route', async () => {
  const { host, resources, acquire, cabinet } = await openReviewCabinet();
  const owner = await host.launch('review/archive'),
    foreign = await host.launch('review/independent'),
    sibling = await host.launch('review/archive');
  const client = await acquire(owner, { create: true, key: 'edition.ink' });
  await resources.save(client);
  const id = client.route;
  assert.ok(id);
  const probes = await Promise.allSettled([
    acquire(foreign, { route: id }),
    acquire(sibling, { route: id }),
    acquire(owner, { route: id }),
  ]);
  for (const result of probes) if (result.status === 'fulfilled') result.value.release(false);
  const refs = cabinet.workspace.routes ?? cabinet.workspace.windows;
  assert.ok(
    refs.some((row) => row.id === id),
    'An unauthorised join removed the live canonical route',
  );
  assert.deepEqual(
    probes.map((result) => result.status),
    ['rejected', 'rejected', 'rejected'],
  );
  const independent = await acquire(foreign, { key: 'edition.ink' });
  assert.equal(independent.lease.owner, client.lease.owner);
  assert.notEqual(independent.route, id);
  independent.release(false);
  assert.ok((cabinet.workspace.routes ?? cabinet.workspace.windows).some((row) => row.id === id));
  client.release(true);
  await host.shutdown();
});

test('headless acquisition retains one canonical route and no persistent Window or geometry', async () => {
  const { host, resources, acquire, cabinet, system, files } = await openReviewCabinet();
  const owner = await host.launch('review/archive', { id: 'headless-writer' });
  const client = await acquire(owner, { create: true, key: 'headless.ink' });
  await resources.save(client);
  const original = (await files.read('headless.ink')).bytes;
  await resources.saveArrangement(host.snapshot);
  const route = (cabinet.workspace.routes ?? cabinet.workspace.windows).find(
    (row) => row.id === client.route,
  );
  const image = JSON.parse((await system.read('workspace.json')).bytes);
  const windows = image.blocks.filter((block) => block.type === 'core/window@1');
  assert.deepEqual(
    { canonicalInstance: route.instanceId, bounds: route.bounds, windowCount: windows.length },
    { canonicalInstance: owner, bounds: undefined, windowCount: 0 },
  );
  assert.equal((await files.read('headless.ink')).bytes, original);
  client.release(true);
  await host.shutdown();
});

test('participant service cannot obtain a system writer or replace its Cabinet authenticator', async () => {
  const { participants, host } = await openReviewCabinet();
  assert.equal(participants.bindHost, undefined);
  assert.equal(participants.transport.storage, undefined);
  assert.equal(participants.current.system, undefined);
  assert.equal(participants.current.workspace, undefined);
  assert.equal(participants.current.resolver, undefined);
  await assert.rejects(
    Promise.resolve().then(() =>
      participants.transport.call('system-write', {
        root: 'root',
        key: 'workspace.json',
        bytes: 'unexpected',
        expected: null,
      }),
    ),
    /administrative authority/,
  );
  await host.shutdown();
});
