/** Exercise waiters and retirement on the actual native Resolver with a
 * controlled source response. No browser timing or filesystem work is inferred
 * from these counts.
 *
 * Glossary
 * [Pin](../../../ontology/glossary.md#term-pin) — one outstanding use of a slot.
 * [Epoch](../../../ontology/glossary.md#term-epoch) — one reconstructed runtime lifetime.
 * [Binding](../../../ontology/glossary.md#term-binding) — verified path and acknowledged generation.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRegistry } from '@metamorphosis/chrysalis-i1';
import { installFoundation } from '@metamorphosis/chrysalis-i1/foundation';
import { commandRegistry, createResolver, installCommands, memoryStorage, newDocument } from '@metamorphosis/chrysalis-i1/application';

const key = 'sample.ink';

/** Supply stable exact source evidence and count fidelity derivations, which
 * run once immediately before each successful native reconstruction here. */
async function createNativeFixture() {
  const registry = createRegistry();
  installFoundation(registry);
  const storage = memoryStorage();
  const commands = commandRegistry();
  installCommands(commands);
  const file = newDocument('resident-owner', 'stored text');
  const bytes = JSON.stringify(file);
  const { token } = await storage.replace(key, null, bytes);
  const source = { kind: 'native', owner: file.owner, root: file.root, bytes, token, observation: 'original' };
  const counts = { fidelity: 0 };
  return { registry, storage, commands, source, counts };
}

/** Model an asynchronous checked read with an independent cancellation signal
 * supplied by the Resolver. The witness controls when that response arrives. */
function readControlledSource() {
  const delivery = Promise.withResolvers();
  const calls = [];
  return {
    calls, deliver: delivery.resolve,
    read(filename, request) {
      calls.push({ filename, ...request });
      return delivery.promise;
    },
  };
}

test('joining an Explorer acquisition shares one pending source with independent withdrawal and retirement', async () => {
  const { registry, storage, commands, source, counts } = await createNativeFixture();
  const firstSource = readControlledSource();
  const resolver = createResolver({
    registry, storage, commands,
    readDocumentSource: async () => source,
    describeFidelity: () => { counts.fidelity++; return 'fidelity'; },
  });
  const firstScope = new AbortController();
  const peerScope = new AbortController();
  const first = resolver.openOfferedResource(key, firstSource.read, firstScope.signal);
  const peer = resolver.open(key, { signal: peerScope.signal });
  const secondLease = resolver.openOfferedResource(key, () => assert.fail('cold peer read again'), new AbortController().signal);
  assert.equal(firstSource.calls.length, 1);
  assert.equal(firstSource.calls[0].observation, undefined);
  firstScope.abort();
  await assert.rejects(first, { name: 'AbortError' });
  assert.equal(firstSource.calls[0].signal.aborted, false);
  firstSource.deliver(source);
  const [one, two] = await Promise.all([peer, secondLease]);
  const epoch = one.epoch;
  assert.notEqual(one, two);
  assert.equal(two.epoch, epoch);
  assert.equal(counts.fidelity, 1);
  assert.equal(resolver.readFidelity(key, epoch), 'fidelity');
  one.close();
  assert.equal(two.editor(two.first).read(), 'stored text');
  two.close();
  assert.equal(resolver.currentResidentLocation(source.owner), undefined);
  assert.equal(resolver.readFidelity(key, epoch), undefined);
  assert.equal(firstSource.calls[0].signal.aborted, true);
  const fresh = await resolver.open(key);
  assert.notEqual(fresh.epoch, epoch);
  assert.equal(counts.fidelity, 2);
  fresh.close();
});

test('exact offer conflicts leave the writer and token intact and a late proof cannot undo final discard', async () => {
  const { registry, storage, commands, source } = await createNativeFixture();
  const resolver = createResolver({
    registry, storage, commands, readDocumentSource: async () => source,
  });
  const writer = await resolver.open(key);
  const epoch = writer.epoch;
  writer.editor(writer.first).dispatch({ kind: 'replace', start: 0, end: 0, text: 'dirty ' }, writer.revision);
  const lifetime = new AbortController();
  const metadata = [];
  const matching = await resolver.openOfferedResource(key, async (_, request) => {
    metadata.push(request.observation);
    return { ...source, observation: 'renewed' };
  }, lifetime.signal);
  assert.equal(matching.epoch, epoch);
  matching.close();
  for (const [candidate, expected] of [
    [{ ...source, owner: 'changed-owner' }, /different Document/],
    [{ ...source, token: 'changed-token' }, /different saved generation/],
  ]) {
    await assert.rejects(resolver.openOfferedResource(key, async (_, request) => {
      metadata.push(request.observation);
      return candidate;
    }, lifetime.signal), expected);
    assert.equal(resolver.readAcknowledgedGeneration(key, epoch), source.token);
    assert.equal(writer.editor(writer.first).read(), 'dirty stored text');
  }
  assert.deepEqual(metadata, ['original', 'renewed', 'renewed']);
  const late = readControlledSource();
  const awaiting = resolver.openOfferedResource(key, late.read, lifetime.signal);
  await Promise.resolve();
  assert.equal(late.calls.length, 1);
  writer.close({ discard: true });
  const replacement = await resolver.open(key);
  assert.notEqual(replacement.epoch, epoch);
  late.deliver({ kind: 'unchanged' });
  await assert.rejects(awaiting, /retired/);
  assert.equal(replacement.editor(replacement.first).read(), 'stored text');
  replacement.close();
});
