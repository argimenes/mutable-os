/** Qualify one local consumer through the installed SDK and Document owner.
 * Glossary
 * [Lease](../../../ontology/glossary.md#term-lease) — the owner's revocable native access.
 * [Capability](../../../ontology/glossary.md#term-capability) — a declared behaviour or a separately acquired operation.
 * [Workspace](../../../ontology/glossary.md#term-workspace-layout) — owner of the native route records in this witness.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { argumentsOf, memoryStorage, newDocument } from '@metamorphosis/chrysalis-i1/application';
import { createApplicationHost } from '@metamorphosis/chrysalis-i1/desktop';
import { createResourceService } from '@metamorphosis/chrysalis-i1/desktop/resources';
import { createDocumentGateway, requireDocumentGateway } from '@metamorphosis/chrysalis-i1/desktop/document-access';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';

const participantKey = 'sample/discovery-reader@1';
const extensionKey = 'sample/independent@2';
const extensionService = 'sample/independent-service@1';
const extensionCommand = 'sample/independent-command@2';

/** Compose headless participants over actual Cabinet resource admission and a
 * disposable in-memory storage adapter. The trusted fixture retains writer
 * probes and supplies only selected reader functions to the consumer. */
async function openDiscoveryFixture(t) {
  const files = memoryStorage();
  const system = memoryStorage();
  const reads = { file: 0, system: 0 };
  const writes = { file: 0, system: 0 };
  for (const name of ['eligible', 'protected']) {
    const image = newDocument(name, 'Representative Text');
    if (name === 'eligible') {
      image.standoff.push({
        id: 'existing-bold', type: 'mutable/bold@1', value: true, meta: {},
        segments: [{ id: 'existing-segment', block: 'text', anchor: { kind: 'range', start: 1, end: 5 } }],
      });
    }
    await files.replace(name + '.ink', null, JSON.stringify(image));
  }
  const transport = {
    storage(_root, internal) {
      const storage = internal ? system : files;
      const kind = internal ? 'system' : 'file';
      return {
        async read(key) {
          reads[kind]++;
          return storage.read(key);
        },
        async replace(key, previous, image) {
          writes[kind]++;
          return storage.replace(key, previous, image);
        },
      };
    },
    async call(operation, request) {
      if (operation === 'activate') return { id: 'cabinet', choice: 'fixture', name: 'Discovery fixture' };
      if (operation === 'inspect') return {
        name: request.key, source: request.key, token: 'stored',
        text: (await files.read(request.key)).bytes,
      };
      if (operation === 'release-source' || operation === 'release-root') return;
      assert.fail('Unexpected transport operation ' + operation);
    },
  };
  const media = mediaServices();
  const resources = createResourceService(transport, media);
  const gateway = createDocumentGateway(resources.participants);
  const host = createApplicationHost({
    authorityManagedServices: [gateway.authorityAdapter],
    present: () => assert.fail('Discovery requested presentation'),
    report: reason => assert.fail(reason),
  });
  resources.bindHost(host.authenticate);
  host.register(gateway);
  const cabinet = await resources.prepare('fixture', 'open');
  resources.use(cabinet);
  await host.startServices();
  const contexts = new Map();
  host.register({
    key: participantKey,
    title: 'Discovery reader',
    presentation: 'headless',
    start(context) {
      contexts.set(context.id, context);
      return {};
    },
  });
  const first = contexts.get(await host.launch(participantKey));
  const second = contexts.get(await host.launch(participantKey));
  const documents = requireDocumentGateway(first);
  const peerDocuments = requireDocumentGateway(second);

  function acquireFixtureClient(gateway, context, key) {
    return gateway.acquire({
      grant: context.grant,
      request: { key },
      present: () => assert.fail('Discovery hoisted an occurrence'),
    });
  }
  const client = await acquireFixtureClient(documents, first, 'eligible.ink');
  const peer = await acquireFixtureClient(peerDocuments, second, 'protected.ink');
  const author = client.lease;
  author.editor(author.first).dispatch({ kind: 'replace', start: 0, end: 0, text: 'Prepared ' }, 0);
  // This trusted hand-off uses the participant's already admitted Document.
  // Bind the root explicitly so command discovery needs no Text editor.
  const reader = await cabinet.resolver.openReadOnlyResource(client.key, author.root, first.signal);
  t.after(async () => {
    reader.close();
    client.release(true);
    peer.release(true);
    await host.shutdown();
    await resources.release(cabinet);
  });
  const consumer = {
    applications: first.discover,
    serviceStatus: host.serviceStatus,
    blockTypes: media.registry.describeBlockTypes,
    commands: reader.describe.bind(reader, reader.root),
    // Only the admitted caller's grant is bound to the Document owner reader.
    resources: () => documents.describeDocumentRoutes(first.grant),
  };
  return {
    host, resources, media, cabinet, client, peer, author, reader, contexts,
    first, second, documents, peerDocuments, consumer, reads, writes,
  };
}

/** Capture authored state and measured work outside the discovery operations.
 * Text and mark probes are used in both snapshots, with work sampled separately. */
function readAuthoredState(lease) {
  const editor = lease.editor(lease.first);
  return {
    revision: lease.revision,
    oldestUndoable: lease.oldestUndoableRevision,
    dirty: lease.dirty,
    text: editor.read(),
    marks: editor.intersect(0, editor.length),
  };
}

test('Agent Access I headless discovery', async t => {
  const fixture = await openDiscoveryFixture(t);
  const { host, cabinet, consumer, client, peer, author, reader, first, second, documents, peerDocuments } = fixture;

  await t.test('AA-I-1 · detached owner-provided descriptions and native availability', () => {
    const descriptions = {
      applications: consumer.applications(),
      blocks: consumer.blockTypes(),
      commands: consumer.commands(),
      resources: consumer.resources(),
    };
    assert.deepEqual(structuredClone(descriptions), descriptions);
    const decoded = JSON.parse(JSON.stringify(descriptions));
    assert.equal(decoded.applications.find(entry => entry.key === 'mutable/document-gateway@1').resident.provides[0], 'mutable/document-access@1');
    assert.equal(consumer.serviceStatus('mutable/document-access@1'), 'ready');
    assert.ok(decoded.blocks.some(entry => entry.key === 'core/text@1'));
    const save = decoded.commands.find(entry => entry.key === 'core/save@1');
    assert.deepEqual([save.action, save.targetKind, save.args.type, save.available], ['save', 'document', 'object', false]);
    assert.deepEqual(decoded.resources, [{
      id: client.route, definition: participantKey, key: 'eligible.ink',
      document: author.root, availability: 'live',
    }]);
    assert.equal(cabinet.workspace.windows.length, 0);
    assert.equal(reader.epoch, author.epoch);
    descriptions.resources[0].document.id = 'Detached control';
    descriptions.commands.find(entry => entry.key === save.key).args.type = 'string';
    assert.deepEqual(consumer.resources(), decoded.resources);
    assert.equal(consumer.commands().find(entry => entry.key === save.key).args.type, 'object');
    t.diagnostic('AA-I-1 observed live admitted route, ready Document provider, detached JSON and Save described as unavailable on the read lease.');
  });

  await t.test('AA-I-2 · independent registration appears through the same readers', () => {
    const stop = () => assert.fail('Discovery invoked executable extension behaviour');
    const before = [consumer.applications(), consumer.blockTypes(), consumer.commands()];
    host.register({
      key: extensionKey, title: 'Extension application',
      resident: { provides: [extensionService], activation: 'explicit' }, start: stop,
    });
    fixture.media.registry.install({ blocks: [{
      key: extensionKey, capabilities: ['sample.part'], roles: [], validateData: stop,
    }] });
    fixture.media.commands.register({
      key: extensionCommand, title: 'Extension command', action: 'structure',
      args: argumentsOf({ label: { type: 'string' } }), applicable: stop, prepare: stop,
    });
    for (const rows of before) {
      assert.ok(rows.every(entry => entry.key !== extensionKey && entry.key !== extensionCommand));
    }
    const application = consumer.applications().find(entry => entry.key === extensionKey);
    assert.deepEqual(application.resident.provides, [extensionService]);
    assert.equal(consumer.serviceStatus(extensionService), 'registered');
    assert.deepEqual(consumer.blockTypes().find(entry => entry.key === extensionKey), {
      key: extensionKey, capabilities: ['sample.part'], roles: [],
    });
    const command = consumer.commands().find(entry => entry.key === extensionCommand);
    assert.equal(command.args.properties.label.type, 'string');
    assert.equal(command.available, false);
    t.diagnostic('AA-I-2 observed exact extension keys through three existing matching readers. Provider stayed registered and all executable sentinels stayed idle.');
  });

  await t.test('AA-I-3 · scoped resource discovery grants no native mutation', async () => {
    const route = client.route;
    const peerRoute = peer.route;
    const authored = readAuthoredState(author);
    assert.deepEqual([authored.revision, authored.oldestUndoable, authored.dirty], [1, 1, true]);
    assert.equal(authored.marks.length, 1);
    const work = author.work();
    const activity = structuredClone({ reads: fixture.reads, writes: fixture.writes });
    const shell = { revision: cabinet.workspace.revision, dirty: cabinet.workspace.dirty };
    assert.deepEqual(consumer.resources().map(row => row.id), [route]);
    assert.deepEqual(peerDocuments.describeDocumentRoutes(second.grant).map(row => row.id), [peerRoute]);
    assert.throws(() => documents.describeDocumentRoutes(second.grant), /different Application/);
    assert.throws(() => fixture.resources.participants.describeDocumentRoutes({}), /live Application grant/);
    assert.ok(consumer.commands().every(command => !command.available));
    assert.ok(consumer.resources().every(row => typeof row.document.owner === 'string'));
    assert.deepEqual(author.work(), work);
    assert.deepEqual(readAuthoredState(author), authored);
    assert.deepEqual({ reads: fixture.reads, writes: fixture.writes }, activity);
    assert.deepEqual(fixture.writes, { file: 0, system: 0 });
    assert.deepEqual({ revision: cabinet.workspace.revision, dirty: cabinet.workspace.dirty }, shell);

    // Retire only the peer; the consumer's own route and state remain valid.
    const copied = peerDocuments.describeDocumentRoutes(second.grant);
    peer.release(true);
    const dormant = peerDocuments.describeDocumentRoutes(second.grant);
    assert.deepEqual(dormant.map(row => [row.id, row.availability]), [[peerRoute, 'unknown']]);
    assert.equal(copied[0].availability, 'live');
    assert.deepEqual(consumer.resources().map(row => [row.id, row.availability]), [[route, 'live']]);
    await host.close(second.id);
    assert.throws(() => peerDocuments.describeDocumentRoutes(second.grant), reason => reason === second.signal.reason);
    await host.restore({ schema: 2, instances: [{ id: second.id, definition: participantKey, routes: [peerRoute] }] });
    const restored = fixture.contexts.get(second.id);
    assert.notEqual(restored.grant, second.grant);
    const restoredDocuments = requireDocumentGateway(restored);
    assert.deepEqual(restoredDocuments.describeDocumentRoutes(restored.grant), dormant);
    assert.deepEqual(consumer.resources().map(row => row.id), [route]);
    assert.equal(first.signal.aborted, false);
    assert.equal(cabinet.workspace.windows.length, 0);
    t.diagnostic('AA-I-3 observed own and sibling isolation, no reads or writes during discovery, unchanged revision/history/dirty/Text/Standoff/work, retained and restored unknown status, and borrower expiry.');
  });
});
