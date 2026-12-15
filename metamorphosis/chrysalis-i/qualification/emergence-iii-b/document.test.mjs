/** Qualify native Document admission and Adoption with the shipping Gateway,
 * ResourceService and file authority. Held filesystem calls mark exact phases.
 * Glossary. [Adoption](../../../ontology/glossary.md#concept-adoption) publishes an external working image under a new Cabinet binding.
 * [Lease](../../../ontology/glossary.md#term-lease) is a client's independent native access.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { syncBuiltinESMExports } from 'node:module';
import { test } from 'node:test';
import { createApplicationHost } from '@metamorphosis/chrysalis-i1/desktop';
import { createResourceService } from '@metamorphosis/chrysalis-i1/desktop/resources';
import { makeBlock, newDocument, relation } from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { createDesktopFileService } from '../../mutable/cabinet-service.mjs';
import { createDocumentGateway, documentAccess } from '../../mutable/document-gateway.mts';

function hold() {
  const entered = Promise.withResolvers();
  const resume = Promise.withResolvers();
  return { entered: entered.promise, resume: resume.resolve, pause() {
    entered.resolve();
    return resume.promise;
  } };
}

/** Open the same files as Mutable's Desktop. Only routing HTTP into the actual
 * host dispatcher is replaced. The fixture never allocates a Window. */
async function documentCabinet(t) {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'mutable-iii-b-documents-'));
  await fs.mkdir(path.join(home, 'Cabinet', '.mutable'), { recursive: true });
  const root = await fs.realpath(path.join(home, 'Cabinet'));
  const source = path.join(home, 'source.ink');
  const asset = path.join(home, 'plate.png');
  const document = newDocument('outside', 'original source');
  document.blocks.push(makeBlock('plate-content', 'legacy/image@1', { url: 'plate.png', alt: 'ink drawing' }));
  document.relations.push(relation('plate-link', 'owned', 'content', document.root, 'outside', 'plate-content', 1));
  const original = JSON.stringify(document);
  const assetBytes = Buffer.from([0, 255, 1, 6]);
  await fs.writeFile(source, original);
  await fs.writeFile(asset, assetBytes);
  await fs.writeFile(path.join(root, 'peer.ink'), JSON.stringify(newDocument('peer', 'peer text')));
  await fs.writeFile(path.join(root, 'delayed.ink'), JSON.stringify(newDocument('delayed', 'pending text')));
  const file = createDesktopFileService([{ kind: 'cabinet', location: root },
    { kind: 'external', location: source }, { kind: 'external', location: asset }]);
  const [cabinetChoice, sourceChoice, assetChoice] = await file({ op: 'choices' });
  let pauseNativeRead;
  const transport = {
    async call(op, body, signal) {
      return file({ op, ...body }, () => signal?.throwIfAborted());
    },
    storage(selected, system) {
      return {
        async read(key) {
          if (!system && key === 'delayed.ink') await pauseNativeRead?.pause();
          return (await file({ op: system ? 'system-read' : 'read', root: selected, key })) ?? undefined;
        },
        replace(key, expected, bytes) {
          return file({ op: system ? 'system-write' : 'replace', root: selected, key, expected, bytes });
        },
      };
    },
  };
  const resources = createResourceService(transport, mediaServices());
  const cabinet = await resources.prepare(cabinetChoice.id, 'open');
  resources.use(cabinet);
  const documentGateway = createDocumentGateway(resources.participants);
  const host = createApplicationHost({ authorityManagedServices: [documentGateway.authorityAdapter] });
  resources.bindHost(host.authenticate);
  const startGateway = () => host.register(documentGateway);
  let withdraw = startGateway();
  async function registerOwner(key) {
    let context;
    host.register({ key, title: key, start(ctx) { context = ctx; return {}; } });
    await host.launch(key);
    return context;
  }
  t.after(async () => {
    pauseNativeRead?.resume();
    await host.shutdown();
    await resources.release(cabinet);
    file.releaseSession();
    await fs.rm(home, { recursive: true, force: true });
  });
  const owner = await registerOwner('owner');
  const peer = await registerOwner('peer');
  await host.startServices();
  return { root, source, asset, original, assetBytes, sourceChoice, assetChoice, resources, host,
    cabinet, owner, peer, withdraw: () => withdraw(), async restart() {
      withdraw = startGateway();
      await host.startServices();
    }, holdNativeRead() { return pauseNativeRead = hold(); } };
}

function acquire(port, context, request, negotiation) {
  return port.acquire({ grant: context.grant, request, negotiation, present() {
    assert.fail('Headless admission must not create a presentation');
  } });
}
function appendText(client, extra) {
  const editor = client.lease.editor(client.lease.first);
  const end = Array.from(editor.read()).length;
  editor.dispatch({ kind: 'replace', start: end, end, text: extra }, editor.revision);
}

/** Count successfully constructed native opens before ResourceService can
 * dispose them. Suppressing the final Promise alone cannot pass this test. */
test('DocumentGateway.NarrowNegotiationRetirement', { timeout: 10000 }, async t => {
  const x = await documentCabinet(t);
  const port = x.owner.service(documentAccess);
  const peerPort = x.peer.service(documentAccess);
  const peerClient = await acquire(peerPort, x.peer, { key: 'peer.ink' });
  const ownerClient = await acquire(port, x.owner, { key: 'peer.ink' });
  appendText(peerClient, ' unsaved');
  assert.equal(ownerClient.lease.dirty, true);
  const scope = new AbortController();
  const read = x.holdNativeRead();
  const resolver = x.cabinet.resolver;
  const nativeSettled = Promise.withResolvers();
  let delayedLeases = 0;
  x.cabinet.resolver = { ...resolver, async open(key, options) {
    try {
      const lease = await resolver.open(key, options);
      if (key === 'delayed.ink') delayedLeases++;
      return lease;
    } finally {
      if (key === 'delayed.ink') nativeSettled.resolve();
    }
  } };
  const refusal = assert.rejects(acquire(port, x.owner, { key: 'delayed.ink' }, scope.signal),
    { name: 'AbortError' });
  await read.entered;
  scope.abort();
  read.resume();
  await refusal;
  await nativeSettled.promise;
  assert.equal(delayedLeases, 0, 'the native resolver constructed a lease after retirement');
  await assert.rejects(acquire(port, x.peer, { key: 'peer.ink' }), /different Application/);
  await x.withdraw();
  await assert.rejects(port.save(peerClient), /unavailable to this borrower/);
  assert.equal(ownerClient.lease.dirty, true);
  await peerPort.save(peerClient);
  assert.match(await fs.readFile(path.join(x.root, 'peer.ink'), 'utf8'), /unsaved/);
  await x.restart();
  const replacement = x.owner.service(documentAccess);
  assert.notEqual(replacement, port);
  const fresh = await acquire(replacement, x.owner, { key: 'delayed.ink' });
  assert.equal(delayedLeases, 1);
  assert.equal(fresh.lease.editor(fresh.lease.first).read(), 'pending text');
  fresh.release();
});

/** When reached, pause the actual filesystem before first save staging or
 * after the successful exclusive Document link. Never alter the bytes. */
function holdAdoptionAt(t, root, destination, phase) {
  const gate = hold();
  const method = phase === 'before' ? 'open' : 'link';
  const original = fs[method];
  const target = path.join(root, destination);
  fs[method] = async (...args) => {
    if (phase === 'before' && path.dirname(args[0]) === root &&
        path.basename(args[0]).startsWith('.chrysalis-')) await gate.pause();
    const result = await original(...args);
    if (phase === 'after' && args[1] === target) await gate.pause();
    return result;
  };
  syncBuiltinESMExports();
  t.after(() => { gate.resume(); fs[method] = original; syncBuiltinESMExports(); });
  return gate;
}

for (const phase of ['before', 'after']) {
  test('DocumentGateway.AdoptionRetirementAcrossCommit ' + phase, { timeout: 10000 }, async t => {
    const x = await documentCabinet(t);
    const port = x.owner.service(documentAccess);
    const peerPort = x.peer.service(documentAccess);
    const draft = await acquire(port, x.owner, { external: x.sourceChoice.id });
    const peer = await acquire(peerPort, x.peer, { key: 'peer.ink' });
    appendText(draft, ' edited');
    appendText(peer, ' independent');
    const destination = 'adopted.ink';
    const adopted = path.join(x.root, destination);
    const copiedAsset = path.join(x.root, 'plate.png');
    const gate = holdAdoptionAt(t, x.root, destination, phase);
    const outcome = port.adopt(draft, destination, async locator => {
      assert.equal(locator, 'plate.png');
      return x.assetChoice.id;
    }).then(value => ({ value }), reason => ({ reason }));
    await Promise.race([gate.entered, outcome.then(result => {
      assert.fail('Adoption settled before the controlled boundary: ' + (result.reason ?? result.value));
    })]);
    // Assets are already public in both cases. The journal owns their
    // rollback until a complete authoritative Document exists.
    assert.deepEqual(await fs.readFile(copiedAsset), x.assetBytes);
    if (phase === 'before') await assert.rejects(fs.stat(adopted), { code: 'ENOENT' });
    else assert.match(await fs.readFile(adopted, 'utf8'), /original source edited/);
    assert.equal(await x.withdraw(), true);
    assert.equal(x.owner.service(documentAccess), undefined);
    gate.resume();
    assert.equal((await outcome).reason, 'withdraw');
    await x.restart();
    assert.deepEqual((await fs.readdir(path.join(x.root, '.mutable'))).filter(name => name.startsWith('adoption-')), []);
    assert.equal(await fs.readFile(x.source, 'utf8'), x.original);
    assert.deepEqual(await fs.readFile(x.asset), x.assetBytes);
    assert.equal(peer.lease.dirty, true);
    await peerPort.save(peer);
    if (phase === 'before') {
      await assert.rejects(fs.stat(adopted), { code: 'ENOENT' });
      await assert.rejects(fs.stat(copiedAsset), { code: 'ENOENT' });
    } else {
      const next = x.owner.service(documentAccess);
      const reopened = await acquire(next, x.owner, { key: destination });
      assert.equal(reopened.lease.editor(reopened.lease.first).read(), 'original source edited');
      assert.deepEqual(await fs.readFile(copiedAsset), x.assetBytes);
      const freshDraft = await acquire(next, x.owner, { external: x.sourceChoice.id });
      await assert.rejects(next.adopt(freshDraft, destination, async () => x.assetChoice.id), /Destination exists/);
    }
  });
}
