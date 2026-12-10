/** Independently exercise focus, command and borrowing authority through the public
 * package. Each case uses distinct owners and checks that the unintended owner keeps
 * its previous state even after refusal, cancellation or delayed completion.
 *
 * Glossary
 * [Application](../../ontology/glossary.md#concept-application) — independently installed participant.
 * [Capability](../../ontology/glossary.md#term-capability) — descriptive data or an explicitly granted operation.
 * [Lease](../../ontology/glossary.md#term-lease) — access limited to one live owner.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createApplicationHost,
  defineCapability,
  defineScopedCapability,
} from '@metamorphosis/chrysalis-i1/desktop';

const role = 'review/shelf-label@1';

/** Install an independent metadata publisher. The test owns only its admitted public
 * context, while its displayed shelf label belongs to the individual participant. */
function installShelf(host, key, label) {
  let context;
  host.register({
    key,
    title: label,
    start(ctx) {
      context = ctx;
      ctx.publish(new Map([[role, label]]));
      return {};
    },
  });
  return () => context;
}

test('a background publication cannot redirect a focused shelf or a following reader', async () => {
  const host = createApplicationHost();
  const a = installShelf(host, 'proof/shelf-a', 'first');
  installShelf(host, 'proof/shelf-b', 'second');
  const left = await host.launch('proof/shelf-a'),
    right = await host.launch('proof/shelf-b');
  host.focus(left);
  host.focus(right);
  const before = host.snapshot();
  assert.equal(before.sourceId, right);
  await Promise.resolve().then(() => a().publish(new Map([[role, 'revised background metadata']])));
  assert.equal(host.snapshot().focused, right);
  assert.equal(host.snapshot().sourceId, right);
  await host.shutdown();
});

test('a slow starter cannot replace a later user activation or selected source', async () => {
  const host = createApplicationHost();
  installShelf(host, 'proof/initial', 'initial');
  const selected = await host.launch('proof/initial');
  host.focus(selected);
  const late = Promise.withResolvers(),
    entered = Promise.withResolvers();
  host.register({
    key: 'proof/late',
    title: 'Late shelf',
    async start(ctx) {
      entered.resolve();
      await late.promise;
      ctx.publish(new Map([[role, 'late']]));
      return {};
    },
  });
  const starting = host.launch('proof/late');
  await entered.promise;
  installShelf(host, 'proof/chosen', 'chosen');
  const chosen = await host.launch('proof/chosen');
  host.focus(chosen);
  late.resolve();
  await starting;
  assert.equal(host.snapshot().focused, chosen);
  assert.equal(host.snapshot().sourceId, chosen);
  await host.shutdown();
});

test('restoring one publishing window as focused preserves the other explicit source', async () => {
  const host = createApplicationHost();
  installShelf(host, 'proof/a', 'first');
  installShelf(host, 'proof/b', 'second');
  await host.restore({
    schema: 2,
    focused: 'A',
    sourceId: 'B',
    instances: [
      { id: 'A', definition: 'proof/a' },
      { id: 'B', definition: 'proof/b' },
    ],
  });
  assert.deepEqual([host.snapshot().focused, host.snapshot().sourceId], ['A', 'B']);
  await host.shutdown();
});

test('explicit command execution cannot fall through a missing, unavailable, withdrawn or ambiguous target', async () => {
  const host = createApplicationHost();
  const calls = [];
  let allowPeer = true;
  host.register({
    key: 'proof/source',
    title: 'Command owner',
    start(ctx) {
      ctx.publish(new Map([[role, 'source']]));
      for (const key of ['review/apply', 'review/only-source'])
        ctx.bind({ key, run: () => calls.push('source:' + key) });
      return {};
    },
  });
  host.register({
    key: 'proof/peer',
    title: 'Peer',
    start(ctx) {
      ctx.bind({
        key: 'review/apply',
        available: () => allowPeer,
        run: () => calls.push('peer:review/apply'),
      });
      return {};
    },
  });
  const source = await host.launch('proof/source'),
    peer = await host.launch('proof/peer');
  host.focus(source);
  host.focus(peer);
  await host.execute('review/apply', peer);
  await host.execute('review/apply', source);
  const before = [...calls];
  allowPeer = false;
  const outcomes = await Promise.allSettled([
    host.execute('review/only-source', peer),
    host.execute('review/apply', peer),
    host.execute('review/apply', 'unrecognised-instance'),
    host.execute('review/apply', 'proof/peer'),
  ]);
  await host.withdraw('proof/peer');
  outcomes.push(...(await Promise.allSettled([host.execute('review/apply', peer)])));
  assert.deepEqual(calls, before);
  assert.deepEqual(
    outcomes.map((o) => o.status),
    Array(5).fill('rejected'),
  );
  await host.shutdown();
});

test('declarative metadata cannot smuggle a mutable or callable grant through ordinary publication', async () => {
  const host = createApplicationHost();
  let leaked,
    dispatches = 0;
  host.register({
    key: 'proof/grant',
    title: 'Producer',
    start(ctx) {
      const unsafe = { metadata: { apply: () => ++dispatches } };
      ctx.publish(new Map([[role, unsafe]]));
      return {};
    },
  });
  host.register({
    key: 'proof/reader',
    title: 'Reader',
    requires: [role],
    start(ctx) {
      leaked = ctx.capability(role)?.metadata?.apply;
      return {};
    },
  });
  try {
    const id = await host.launch('proof/grant');
    host.focus(id);
    await host.launch('proof/reader');
  } catch {}
  await host.shutdown();
  if (leaked)
    try {
      leaked();
    } catch {}
  assert.equal(dispatches, 0);
});

test('a descriptive record is detached from its publisher and consumers', async () => {
  const host = createApplicationHost();
  const label = defineCapability(
    role,
    (value) => !!value && typeof value === 'object' && typeof value.display?.name === 'string',
  );
  const owned = { display: { name: 'original' } };
  let read;
  host.register({
    key: 'proof/data',
    title: 'Metadata',
    start(ctx) {
      ctx.publish(new Map([label.provide(owned)]));
      return {};
    },
  });
  host.register({
    key: 'proof/reader',
    title: 'Reader',
    requires: [role],
    start(ctx) {
      read = () => label.read(ctx);
      return {};
    },
  });
  const id = await host.launch('proof/data');
  host.focus(id);
  await host.launch('proof/reader');
  owned.display.name = 'changed without publication';
  assert.equal(read().display.name, 'original');
  try {
    read().display.name = 'changed by consumer';
  } catch {}
  assert.equal(read().display.name, 'original');
  await host.shutdown();
});

test('explicit focused and contextual commands select separate owners and reject a reused instance grant', async () => {
  const host = createApplicationHost(),
    calls = [];
  for (const name of ['source', 'focused']) {
    host.register({
      key: 'review/' + name,
      title: name,
      start(ctx) {
        if (name === 'source') ctx.publish(new Map([[role, name]]));
        ctx.bind({ key: 'review/advance', run: () => calls.push(name) });
        return {};
      },
    });
  }
  const source = await host.launch('review/source', { id: 'same-id' }),
    focused = await host.launch('review/focused');
  host.selectContext(source);
  host.focus(focused);
  await host.executeFocused('review/advance');
  await host.executeContextual('review/advance');
  assert.deepEqual(calls, ['focused', 'source']);
  const previous = host.captureTarget(source);
  assert.equal(
    host.authenticate(previous),
    undefined,
    'Command addressing must not mint a resource acquisition grant',
  );
  await host.close(source);
  await host.launch('review/source', { id: source });
  await assert.rejects(Promise.resolve().then(() => host.execute('review/advance', previous)));
  const current = host.captureTarget(source);
  await assert.rejects(
    Promise.resolve().then(() => host.execute('review/advance', { ...current })),
  );
  await host.execute('review/advance', current);
  assert.deepEqual(calls, ['focused', 'source', 'source']);
  await host.shutdown();
});

test('a captured operational callback checks admission and unresolved results after publication replacement', async () => {
  const host = createApplicationHost();
  const deferred = Promise.withResolvers(),
    begun = Promise.withResolvers();
  const key = 'review/inspect@1';
  const token = defineScopedCapability(
    key,
    (value) => !!value && typeof value.inspect === 'function',
  );
  let publisher,
    borrower,
    admissions = 0;
  host.register({
    key: 'review/source',
    title: 'Source',
    start(ctx) {
      publisher = ctx;
      ctx.publish(
        new Map([
          token.provide(() => ({
            async inspect() {
              admissions++;
              begun.resolve();
              await deferred.promise;
              return 'superseded label';
            },
          })),
        ]),
      );
      return {};
    },
  });
  host.register({
    key: 'review/inspection',
    title: 'Inspection',
    requires: [key],
    start(ctx) {
      borrower = ctx;
      return {};
    },
  });
  const id = await host.launch('review/source');
  host.focus(id);
  await host.launch('review/inspection');
  const port = token.read(borrower),
    savedCallback = port.inspect;
  const pending = savedCallback.call(port);
  await begun.promise;
  publisher.publish(new Map([token.provide(() => ({ inspect: async () => 'next generation' }))]));
  deferred.resolve();
  const outcome = await Promise.allSettled([
    pending,
    Promise.resolve().then(() => savedCallback.call(port)),
  ]);
  assert.deepEqual(
    outcome.map((r) => r.status),
    ['rejected', 'rejected'],
  );
  assert.equal(admissions, 1);
  await host.shutdown();
});

test('the commit guard refuses provider-owned side effects after borrower closure', async () => {
  const host = createApplicationHost();
  const key = 'review/annotate@1';
  const operation = defineScopedCapability(key, (v) => !!v && typeof v.append === 'function');
  const marks = [];
  let borrower;
  const started = Promise.withResolvers(),
    pending = Promise.withResolvers();
  host.register({
    key: 'review/edition',
    title: 'Edition',
    start(ctx) {
      ctx.publish(
        new Map([
          operation.provide((_scope, commit) => ({
            async append(text) {
              started.resolve();
              await pending.promise;
              return commit(() => marks.push(text));
            },
          })),
        ]),
      );
      return {};
    },
  });
  host.register({
    key: 'review/annotator',
    title: 'Annotator',
    requires: [key],
    start(ctx) {
      borrower = ctx;
      return {};
    },
  });
  const source = await host.launch('review/edition');
  host.focus(source);
  const first = await host.launch('review/annotator');
  const old = operation.read(borrower),
    work = old.append('stale');
  await started.promise;
  await host.close(first);
  pending.resolve();
  await assert.rejects(work);
  assert.deepEqual(marks, []);
  await host.launch('review/annotator');
  await operation.read(borrower).append('current');
  assert.deepEqual(marks, ['current']);
  await host.shutdown();
});

test('callback delivery and operations received through an observer expire with the borrower', async () => {
  const host = createApplicationHost(),
    events = [],
    mutations = [];
  const role = 'review/observe@1';
  const subscription = defineScopedCapability(
    role,
    (v) => !!v && typeof v.subscribe === 'function',
  );
  let emit, borrower, retained;
  host.register({
    key: 'review/events',
    title: 'Events',
    start(ctx) {
      ctx.publish(
        new Map([
          subscription.provide(() => ({
            subscribe(listener) {
              emit = (label) => listener({ label, mark: () => mutations.push(label) });
            },
          })),
        ]),
      );
      return {};
    },
  });
  host.register({
    key: 'review/watcher',
    title: 'Watcher',
    requires: [role],
    start(ctx) {
      borrower = ctx;
      return {};
    },
  });
  const source = await host.launch('review/events');
  host.focus(source);
  const reader = await host.launch('review/watcher');
  subscription.read(borrower).subscribe((item) => {
    events.push(item.label);
    retained = item.mark;
  });
  emit('active');
  retained();
  await host.close(reader);
  // Some providers signal expired work; others silently cancel delivery.
  try {
    emit('late');
  } catch {}
  try {
    retained();
  } catch {}
  assert.deepEqual({ events, mutations }, { events: ['active'], mutations: ['active'] });
  await host.shutdown();
});

test('an exceptional capability exit preserves its diagnosis without leaking a retry operation after revocation', async () => {
  const host = createApplicationHost();
  const key = 'review/publish-record';
  const token = defineScopedCapability(
    key,
    (v) => !!v && typeof v.synchronous === 'function' && typeof v.deferred === 'function',
  );
  const mutations = [];
  let reader;
  function refuse() {
    throw Object.assign(Error('Review conflict'), {
      code: 'conflict',
      retry: () => mutations.push('stale retry'),
    });
  }
  host.register({
    key: 'review/record',
    title: 'Record',
    start(ctx) {
      ctx.publish(
        new Map([
          token.provide(() => ({
            synchronous: refuse,
            async deferred() {
              return refuse();
            },
          })),
        ]),
      );
      return {};
    },
  });
  host.register({
    key: 'review/user',
    title: 'User',
    requires: [key],
    start(ctx) {
      reader = token.read(ctx);
      return {};
    },
  });
  host.focus(await host.launch('review/record'));
  const owner = await host.launch('review/user');
  const failures = await Promise.allSettled([
    Promise.resolve().then(() => reader.synchronous()),
    reader.deferred(),
  ]);
  // Both refusals occurred while the borrower was live. Holding a diagnostic is
  // legitimate; a retry offered on that diagnostic cannot outlive its authority.
  const retained = [];
  for (const outcome of failures) {
    assert.equal(outcome.status, 'rejected');
    assert.match(outcome.reason.message, /Review conflict/);
    assert.equal(outcome.reason.code, 'conflict');
    if (typeof outcome.reason.retry === 'function') retained.push(outcome.reason.retry);
  }
  await host.close(owner);
  for (const retry of retained)
    try {
      retry();
    } catch {}
  assert.deepEqual(mutations, []);
  await host.shutdown();
});

test('an independent operational provider can detach ordinary structured request records', async () => {
  const host = createApplicationHost();
  const token = defineScopedCapability('review/quote@1', (v) => typeof v === 'function');
  let submit;
  host.register({
    key: 'review/quotes',
    title: 'Quotes',
    start(ctx) {
      ctx.publish(new Map([token.provide(() => (request) => structuredClone(request))]));
      return {};
    },
  });
  host.register({
    key: 'review/inquiries',
    title: 'Inquiries',
    requires: [token.key],
    start(ctx) {
      submit = token.read(ctx);
      return {};
    },
  });
  host.focus(await host.launch('review/quotes'));
  await host.launch('review/inquiries');
  const request = { label: 'B', pages: [7, 9] };
  const received = submit(request);
  request.pages.push(12);
  assert.deepEqual(
    { label: received.label, pages: [...received.pages] },
    { label: 'B', pages: [7, 9] },
  );
  await host.shutdown();
});
