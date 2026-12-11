/** Qualify the existing Document authority through its production Gateway.
 * The test composes two independently registered Applications over an isolated
 * Cabinet image and deliberately delays transport, never the editor.
 *
 * Glossary
 * [Lease](../../../ontology/glossary.md#term-lease) — one client's native authority to work on a resident Document.
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — file and Workspace scope of the disposable provider.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApplicationHost } from '@metamorphosis/chrysalis-i1/desktop';
import { createResourceService } from '@metamorphosis/chrysalis-i1/desktop/resources';
import { memoryStorage, newDocument } from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { createDocumentGateway, requireDocumentGateway } from '../../mutable/document-gateway.mts';

/** Hold the transport after entry and let the test deliver its receipt explicitly. */
function pauseTransport() {
  const entered = Promise.withResolvers();
  const result = Promise.withResolvers();
  return { entered: entered.promise, reply: result.resolve, respond() {
    entered.resolve();
    return result.promise;
  } };
}

/** Compose the actual Gateway and resource authority, intercepting only the
 * handoff from that authority so the test can compare opaque client identities. */
async function createCabinetFixture() {
  const disk = memoryStorage();
  const system = memoryStorage();
  for (const [key, text] of [['letter.ink', 'original'], ['delayed.ink', 'second document']])
    await disk.replace(key, null, JSON.stringify(newDocument(key, text)));

  const nativeRead = pauseTransport();
  const listing = pauseTransport();
  const pick = pauseTransport();
  const describeFile = async key => ({
    name: key, source: key, token: (await disk.read(key)).token, text: (await disk.read(key)).bytes,
  });
  const transport = {
    storage(_root, internal) {
      if (internal) return system;
      return {
        ...disk,
        async read(key) {
          // Hold the native resolver after media inspection but before the
          // resource authority can admit a Workspace route or deliver a client.
          if (key === 'delayed.ink') await nativeRead.respond();
          return disk.read(key);
        },
      };
    },
    async call(op, body) {
      if (op === 'activate') return { id: 'root', choice: 'fixture', name: 'Fixture' };
      if (op === 'inspect') return describeFile(body.key);
      if (op === 'list') return listing.respond();
      if (op === 'pick') return pick.respond();
      if (op === 'release-root' || op === 'release-source') return;
      assert.fail('Unexpected Cabinet request ' + op);
    },
  };
  const resources = createResourceService(transport, mediaServices());
  const handoffs = [];
  const participants = {
    ...resources.participants,
    get current() { return resources.participants.current; },
    get busy() { return resources.participants.busy; },
    async acquire(input) {
      const client = await resources.participants.acquire(input);
      handoffs.push(client);
      return client;
    },
  };
  const definition = createDocumentGateway(participants);
  const host = createApplicationHost({
    authorityManagedServices: definition.authorityAdapter ? [definition.authorityAdapter] : [],
  });
  resources.bindHost(host.authenticate);
  const cabinet = await resources.prepare('fixture', 'open');
  resources.use(cabinet);
  return { host, resources, definition, cabinet, handoffs, disk, nativeRead, listing, pick };
}

/** Register two structurally independent consumers. They acquire their own
 * Application grants and no test path constructs a presentation. */
async function registerClient(host, key) {
  let context;
  host.register({ key, title: key, start(ctx) {
    context = ctx;
    return {};
  } });
  await host.launch(key);
  return context;
}

function acquire(port, context, request) {
  return port.acquire({
    grant: context.grant, request,
    present() { assert.fail('A native lease allocated a Window'); },
  });
}

function appendText(client, text) {
  const editor = client.lease.editor(client.lease.first);
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text }, editor.revision);
  return editor;
}

test('Service.AuthorityManagedAdapterIdentity preserves native Document ownership across Gateway retirement', async () => {
  const fixture = await createCabinetFixture();
  const { host, resources, definition, cabinet, disk, handoffs, nativeRead, listing, pick } = fixture;
  const withdraw = host.register(definition);
  try {
    await host.startServices();
    const first = await registerClient(host, 'independent/letter-writer');
    const peer = await registerClient(host, 'independent/letter-peer');
    const firstPort = requireDocumentGateway(first);
    const peerPort = requireDocumentGateway(peer);
    const a = await acquire(firstPort, first, { key: 'letter.ink' });
    const b = await acquire(peerPort, peer, { duplicate: a });
    assert.equal(a, handoffs[0]);
    assert.equal(b, handoffs[1]);
    assert.notEqual(a.lease, b.lease);
    assert.equal(a.lease.epoch, b.lease.epoch);
    const retiredEditor = appendText(a, 'pending ');

    const negotiating = acquire(firstPort, first, { key: 'delayed.ink' });
    const lateList = firstPort.list();
    const latePicker = firstPort.transport.call('pick', { kind: 'external' });
    const settles = Promise.allSettled([negotiating, lateList, latePicker]);
    await Promise.all([nativeRead.entered, listing.entered, pick.entered]);

    await withdraw();
    assert.equal(a.lease.closed, false);
    assert.equal(b.lease.closed, false);
    assert.equal(b.lease.dirty, true);
    nativeRead.reply();
    listing.reply(['expired folder list']);
    pick.reply('expired external file choice');
    const results = await settles;
    assert.deepEqual(results.map(outcome => outcome.status), ['rejected', 'rejected', 'rejected']);
    assert.deepEqual({
      handedOff: handoffs.some(client => client.key === 'delayed.ink'),
      routeCreated: cabinet.workspace.routes.some(route => route.key === 'delayed.ink'),
    }, { handedOff: false, routeCreated: false });

    host.register(definition);
    await host.startServices();
    const freshPort = requireDocumentGateway(peer);
    assert.equal(freshPort.isClient(a), true);
    const fresh = await acquire(freshPort, peer, { duplicate: a });
    assert.equal(fresh, handoffs.at(-1));
    assert.equal(fresh.lease.epoch, a.lease.epoch);
    assert.equal(await first.close(), true);
    assert.equal(a.lease.closed, true);
    assert.equal(resources.isClient(a), false);
    assert.throws(() => retiredEditor.read(), /closed|expired|retired/i);
    assert.equal(fresh.lease.dirty, true);
    await freshPort.save(fresh);
    const saved = await disk.read('letter.ink');
    assert.ok(saved.bytes.includes('pending original'));
    assert.equal(b.lease.dirty, false);

    // Another writer changes the storage token after the acknowledged Save.
    // The newly negotiated client must still go through native conditional Save.
    await disk.replace('letter.ink', saved.token, saved.bytes + '\n');
    appendText(fresh, 'unacknowledged ');
    await assert.rejects(freshPort.save(fresh), /changed|conflict/i);
    assert.equal((await disk.read('letter.ink')).bytes, saved.bytes + '\n');
    const editor = fresh.lease.editor(fresh.lease.first);
    editor.dispatch({ kind: 'undo' }, editor.revision);
    assert.equal(await peer.close(), true);
    assert.equal(b.lease.closed, true);
    assert.equal(fresh.lease.closed, true);
  } finally {
    await host.shutdown();
    await resources.release(cabinet);
  }
});
