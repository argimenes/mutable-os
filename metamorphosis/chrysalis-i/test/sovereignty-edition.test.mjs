/** Examine retained Document ports and writer admission independently of Desktop chrome.
 * Deliberate final-grant revocation must leave the actual resource revision and membership
 * unchanged. Typing counters observe the same public mention port used by LER.
 *
 * Glossary
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — work counted as unrelated input increases.
 * [Lease](../../ontology/glossary.md#term-lease) — revocable actor access to one writer.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createResolver, memoryStorage } from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { approveCapturedProperty, editionPorts } from '@metamorphosis/chrysalis-i1/edition';
import { types as foundationTypes } from '@metamorphosis/chrysalis-i1/foundation';
import { createApplicationHost } from '@metamorphosis/chrysalis-i1/desktop';
import { editionCapabilities } from '../extensions/edition-context.mts';
import { entityTypes } from '../extensions/edition-mentions.mjs';

/** Construct a borrowing context over an owned publication. Revocation leaves the source
 * mounted so the test distinguishes a closed borrower from a discarded Document lease. */
async function borrowPublishedPorts(source) {
  const host = createApplicationHost();
  let publisher, reader;
  host.register({
    key: 'local/edition',
    title: 'Edition',
    start(context) {
      publisher = context;
      context.publish(editionCapabilities(source));
      return {};
    },
  });
  host.register({
    key: 'local/reader',
    title: 'Reader',
    start(context) {
      reader = context;
      return {};
    },
  });
  await host.launch('local/edition');
  await host.launch('local/reader');
  return { ctx: reader, end: () => publisher.publish(undefined), shutdown: () => host.shutdown() };
}
test('public mention observer does no inventory work on pure text rebases and releases its read interests', async () => {
  for (const population of [8, 4096]) {
    let headersRead = 0,
      propertiesRead = 0,
      changed = 0,
      receive;
    const headers = Array.from({ length: population }, (_, id) => ({
      id,
      type: entityTypes[0],
      value: 'entity-' + id,
      segments: [{ id }],
    }));
    const semantics = {
      headers(type) {
        headersRead++;
        return type === entityTypes[0] ? headers : [];
      },
      property(id) {
        propertiesRead++;
        return headers[id];
      },
    };
    const surface = {
      signal: new AbortController().signal,
      editor: {
        target: { id: 'body' },
        subscribe(fn) {
          receive = fn;
          return () => { receive = undefined; };
        },
      },
    };
    const inks = new Map();
    const source = {
      signal: new AbortController().signal,
      lease: { semantics, editor: () => surface.editor },
      surfaces: new Map([['body', surface]]),
      resonance: false,
      emphasise(owner, props) {
        if (props) inks.set(owner, [...props]);
        else inks.delete(owner);
      },
    };
    const grant = await borrowPublishedPorts(source);
    const port = editionPorts.mentions.read(grant.ctx);
    assert.ok(port);
    assert.equal('lease' in port, false);
    const groups = port.observe(() => changed++, new AbortController().signal);
    assert.equal(groups.size, population);
    headersRead = propertiesRead = 0;
    receive({
      headers: [],
      properties: [{ kind: 'reanchored', before: { segment: 1 }, after: { segment: 1 } }],
    });
    assert.deepEqual([headersRead, propertiesRead, changed], [0, 0, 0]);
    port.emphasise(Symbol('reader'), [1]);
    assert.equal(inks.size, 1);
    grant.end();
    assert.equal(inks.size, 0);
    assert.equal(receive, undefined);
    assert.throws(() => port.rows([1]), { name: 'AbortError' });
    await grant.shutdown();
  }
});
test('retained passage link loses authority inside the final grant without retiring the owning resource', async () => {
  let revoke;
  const resolver = createResolver({
    ...mediaServices(),
    storage: memoryStorage(),
    authorize(request) {
      if (request.action === 'edit') revoke?.();
      return true;
    },
  });
  const lease = await resolver.create('edition.ink', { text: 'Florence and Florence.' });
  try {
    const editor = lease.editor({ owner: lease.root.owner, id: 'text' });
    const surface = {
      signal: new AbortController().signal,
      editor,
      selection: () => ({ anchor: 0, head: 8 }),
    };
    const grant = await borrowPublishedPorts({
      lease,
      signal: new AbortController().signal,
      surfaces: new Map([['text', surface]]),
      selected: () => surface,
      order: new Map([['text', 0]]),
      authoring: true,
      demonstration: false,
    });
    // Looking up the raw name must confer exactly the scoped operation. A caller
    // cannot retain the publisher's factory and substitute a fresh lifetime later.
    const raw = grant.ctx.capability(editionPorts.passages.key);
    assert.equal(typeof raw, 'object');
    assert.deepEqual(Object.keys(raw), ['capture']);
    const capture = raw.capture(new AbortController().signal);
    const hits = capture.find('Florence');
    assert.equal(hits.length, 2);
    assert.equal(typeof capture.link, 'function');
    const revision = lease.revision;
    revoke = grant.end;
    assert.throws(() => capture.link({ id: 'local-reference' }, hits), { name: 'AbortError' });
    assert.equal(lease.revision, revision);
    assert.equal(lease.closed, false);
    assert.deepEqual(lease.semantics.headers(entityTypes[0]), []);
    assert.throws(() => capture.find('Florence'), { name: 'AbortError' });
    assert.throws(() => raw.capture(new AbortController().signal), { name: 'AbortError' });
    await grant.shutdown();
  } finally {
    lease.close({ discard: true });
  }
});
test('Agent.ApprovalAtNativeBoundary refuses retirement inside the real Document writer admission', async t => {
  let atWriter;
  let authorizations = 0;
  const resolver = createResolver({
    ...mediaServices(),
    storage: memoryStorage(),
    authorize(request) {
      if (request.action === 'edit') {
        authorizations++;
        atWriter?.();
      }
      return true;
    },
  });
  const lease = await resolver.create('proposal.ink', { text: '🙂 Florence and Siena.' });
  await lease.save();
  t.after(() => lease.close({ discard: true }));
  const editor = lease.editor({ owner: lease.root.owner, id: 'text' });
  const surface = {
    signal: new AbortController().signal,
    editor,
    selection: () => ({ anchor: 2, head: 10 }),
    composing: () => false,
  };
  const effect = Object.freeze({ type: foundationTypes.italic, owner: 'block', accepts: value => value === true });
  const other = Object.freeze({ ...effect });
  const grant = await borrowPublishedPorts({
    lease, signal: new AbortController().signal, surfaces: new Map([['text', surface]]),
    selected: () => surface, order: new Map([['text', 0]]), authoring: true,
    approvedCaptureEffects: [effect], demonstration: false,
  });
  t.after(() => grant.shutdown());
  const source = editionPorts.passages.read(grant.ctx);
  const capture = source.capture(new AbortController().signal);
  const scope = new AbortController();
  const revision = lease.revision;
  const authorizeBefore = authorizations;
  const confirm = (contract, evidence, lifetime = scope.signal) => approveCapturedProperty(contract, evidence, true, lifetime);
  assert.equal(capture.sourceEvidence.quote, 'Florence');

  const foreignCapture = source.capture(new AbortController().signal);
  assert.throws(() => capture.installApprovedProperty(confirm(effect, foreignCapture.sourceEvidence)), /does not match/);
  assert.throws(() => capture.installApprovedProperty(confirm(other, capture.sourceEvidence)), /does not match/);
  assert.equal(authorizations, authorizeBefore);
  const interrupted = confirm(effect, capture.sourceEvidence);
  atWriter = () => scope.abort();
  assert.throws(() => capture.installApprovedProperty(interrupted), { name: 'AbortError' });
  assert.ok(authorizations > authorizeBefore, 'Reached the native writer before retirement');
  assert.equal(lease.revision, revision);
  assert.deepEqual(lease.semantics.headers(foundationTypes.italic), []);
  assert.equal(lease.dirty, false);

  atWriter = undefined;
  const live = new AbortController().signal;
  const approval = confirm(effect, capture.sourceEvidence, live);
  capture.installApprovedProperty(approval);
  const [property] = lease.semantics.headers(foundationTypes.italic);
  const installed = lease.semantics.property(property.id);
  assert.equal(installed.value, true);
  assert.deepEqual(installed.segments[0].anchor, { kind: 'range', start: 2, end: 10 });
  assert.equal(lease.revision, revision + 1);
  assert.equal(lease.dirty, true);
  assert.throws(() => capture.installApprovedProperty(approval), /Source changed/);
  assert.equal(lease.semantics.headers(foundationTypes.italic).length, 1);
});
test('source shape validation refuses a provider advertising a wrong operation', () => {
  const ctx = {
    sourceSignal: new AbortController().signal,
    capability: () => () => ({ capture: 17 }),
  };
  assert.throws(() => editionPorts.passages.read(ctx), /capability|source port/i);
});

test('a retained optional Document summary expires when a different still-mounted source becomes current', async () => {
  const host = createApplicationHost();
  let inspector;
  for (const title of ['North', 'South']) {
    host.register({
      key: 'publisher/' + title,
      title,
      start(ctx) {
        const source = { signal: ctx.signal, title, lease: { semantics: { headers: () => [] } } };
        ctx.publish(editionCapabilities(source));
        return {};
      },
    });
  }
  host.register({
    key: 'reader/optional',
    title: 'Optional reader',
    start(ctx) {
      inspector = ctx;
      return {};
    },
  });
  const first = await host.launch('publisher/North');
  await host.launch('reader/optional');
  const old = editionPorts.summary.read(inspector);
  assert.equal(old.inspect().title, 'North');
  await host.launch('publisher/South');
  assert.equal(editionPorts.summary.read(inspector).inspect().title, 'South');
  assert.throws(() => old.inspect(), { name: 'AbortError' });
  host.focus(first);
  assert.equal(editionPorts.summary.read(inspector).inspect().title, 'North');
  assert.throws(() => old.inspect(), { name: 'AbortError' });
  await host.shutdown();
});
