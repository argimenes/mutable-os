/** Qualify III-A.1 at the public host and scoped capability boundaries.
 * Glossary. [Resident Service](../../../ontology/glossary.md#concept-resident-service) supplies generation-scoped operations.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { createApplicationHost, defineServiceCapability } from '@metamorphosis/chrysalis-i1/desktop';

function deferred() {
  let resolve, reject;
  const promise = new Promise((complete, refuse) => { resolve = complete; reject = refuse; });
  return { promise, resolve, reject };
}

function registerPort(host, definition, key, offer, requires) {
  return host.register({
    key: definition, title: definition, resident: { provides: [key], requires },
    start: context => ({ services: new Map([offer(context)]) }),
  });
}

async function consumer(host, definition) {
  let context;
  host.register({ key: definition, title: definition, start(value) { context = value; return {}; } });
  await host.launchBackground(definition);
  return context;
}

test('Service.RawFactoryBoundary', async () => {
  const diagnostics = [];
  const host = createApplicationHost({ report: error => diagnostics.push(error.message) });
  let effects = 0;
  const raw = () => ({ direct: () => effects++, nested: { act: () => effects++ } });
  Object.assign(raw, { trusted: true, authority: 'self-declared' });
  registerPort(host, 'unqualified', 'unsafe', () => ['unsafe', raw]);
  const checked = defineServiceCapability('checked', value => typeof value?.act === 'function');
  let notify, callbackCount = 0;
  registerPort(host, 'checked', checked.key, () => checked.provide(() => ({
    act: () => 'eligible',
    nested: { act: () => effects++ },
    subscribe(receiver) { notify = receiver; },
  })));
  await host.startServices();
  const client = await consumer(host, 'consumer');
  assert.equal(client.service('unsafe'), undefined);
  assert.ok(diagnostics.some(message => /factory|admit/i.test(message)));
  const stop = new AbortController();
  const port = checked.read(client, stop.signal);
  const direct = port.act;
  const nested = port.nested.act;
  port.subscribe(() => callbackCount++);
  notify();
  assert.equal(callbackCount, 1);
  stop.abort();
  assert.throws(direct, { name: 'AbortError' });
  assert.throws(nested, { name: 'AbortError' });
  notify();
  assert.equal(callbackCount, 1);
  assert.equal(effects, 0);
  assert.equal(checked.read(client).act(), 'eligible');
  await host.shutdown();
});

test('collection arguments gate callback delivery and opaque request objects are refused', async () => {
  const host = createApplicationHost();
  const checked = defineServiceCapability('collections', value => typeof value?.subscribe === 'function');
  let callbacks;
  registerPort(host, 'collections', checked.key, () => checked.provide(() => ({
    subscribe(input) { callbacks = input; },
  })));
  await host.startServices();
  const client = await consumer(host, 'consumer');
  const lifetime = new AbortController();
  const port = checked.read(client, lifetime.signal);
  let deliveries = 0;
  const notify = () => { deliveries++; };
  const input = new Map([['nested', new Set([notify])]]);
  port.subscribe(input);
  const [deliver] = callbacks.get('nested');
  deliver();
  assert.equal(deliveries, 1);
  assert.throws(() => port.subscribe(new (class Opaque { notify = notify; })()), /Unsupported capability argument/);
  lifetime.abort();
  deliver();
  assert.equal(deliveries, 1);
  await host.shutdown();
});

test('diagnostic property traps cannot throw private values through the borrow', async () => {
  const host = createApplicationHost();
  const checked = defineServiceCapability('diagnostics', value => typeof value?.read === 'function');
  const privateOperation = () => 'private';
  const error = new Proxy(new Error('failure'), { getOwnPropertyDescriptor() { throw privateOperation; } });
  registerPort(host, 'diagnostics', checked.key, () => checked.provide(() => ({ read() { throw error; } })));
  await host.startServices();
  const client = await consumer(host, 'consumer');
  assert.throws(() => checked.read(client).read(), { message: 'Context operation failed' });
  await host.shutdown();
});

test('Service.RequiredNonGrantPortFailure', async () => {
  const failures = [];
  const host = createApplicationHost({ report: error => failures.push(error.message) });
  const source = defineServiceCapability('source', value => typeof value?.read === 'function');
  const result = defineServiceCapability('result', value => typeof value?.read === 'function');
  let mode = 'throw', released = 0;
  registerPort(host, 'source', source.key, () => source.provide(() => {
    if (mode === 'throw') throw Error('opening failed');
    return mode === 'invalid' ? {} : { read: () => 'admitted' };
  }));
  registerPort(host, 'healthy', 'healthy', () => defineServiceCapability('healthy', Boolean).provide(() => true));
  const client = await consumer(host, 'consumer');
  for (const attempt of ['throw', 'invalid', 'eligible']) {
    mode = attempt;
    const withdraw = registerPort(host, 'dependant', result.key, ctx => {
      let acquired;
      ctx.own(() => released++);
      try { acquired = source.read(ctx); } catch (error) {
        if (mode === 'eligible') throw error;
      }
      return result.provide(() => ({ read: () => acquired?.read() }));
    }, [source.key]);
    await host.startServices();
    assert.equal(host.serviceStatus(source.key), 'ready');
    assert.equal(client.service('healthy'), true);
    if (mode === 'eligible') assert.equal(result.read(client).read(), 'admitted');
    else {
      assert.equal(result.read(client), undefined);
      assert.notEqual(host.serviceStatus(result.key), 'ready');
    }
    await withdraw();
  }
  assert.equal(released, 3);
  assert.equal(failures.length, 2);
  await host.shutdown();
});

test('Service.RequiredAcquisitionLifetimeLoss', async () => {
  const host = createApplicationHost();
  const source = defineServiceCapability('source', value => typeof value?.read === 'function');
  const output = defineServiceCapability('output', value => typeof value?.read === 'function');
  const pending = deferred();
  const stop = new AbortController();
  registerPort(host, 'source', source.key, () => source.provide(() => ({ read: () => 'available' })));
  registerPort(host, 'dependent', output.key, ctx => {
    const port = source.read(ctx, stop.signal);
    return output.provide(() => ({ async read() { await pending.promise; return port.read(); } }));
  }, [source.key]);
  await host.startServices();
  const client = await consumer(host, 'independent');
  const admitted = output.read(client);
  const operation = assert.rejects(admitted.read(), { name: 'AbortError' });
  stop.abort();
  assert.equal(host.serviceStatus(output.key), 'blocked');
  assert.throws(() => admitted.read(), { name: 'AbortError' });
  assert.equal(host.running('dependent'), true);
  assert.equal(source.read(client).read(), 'available');
  pending.resolve();
  await operation;
  await host.shutdown();
});

test('Service.ReadinessAdmissionRace', async () => {
  const source = defineServiceCapability('source', value => typeof value?.read === 'function');
  const output = defineServiceCapability('output', value => typeof value?.read === 'function');
  for (const phase of ['open', 'validation', 'present']) {
    const gate = new AbortController();
    const host = createApplicationHost({ report() {}, present: () => ({
      body: {}, activate() {}, close() {}, bounds: () => ({}),
      ready() {
        assert.notEqual(host.serviceStatus(output.key), 'ready', 'presenter reentry');
        if (phase === 'present') gate.abort();
      },
    }) });
    const provider = defineServiceCapability(source.key, value => {
      if (phase === 'validation') gate.abort();
      return typeof value?.read === 'function';
    });
    registerPort(host, 'source', source.key, () => provider.provide(() => {
      if (phase === 'open') gate.abort();
      return { read: () => 'old' };
    }));
    let disposed = 0;
    host.register({ key: 'dependent', title: 'Dependent', presentation: 'optional',
      resident: { provides: [output.key], requires: [source.key] }, start(ctx) {
        ctx.own(() => disposed++);
        try { source.read(ctx, gate.signal); } catch { /* Diagnostic must not establish readiness. */ }
        ctx.window();
        return { services: new Map([output.provide(() => ({ read: () => 'unexpected' }))]) };
      },
    });
    await host.startServices();
    assert.notEqual(host.serviceStatus(output.key), 'ready', phase);
    assert.equal(disposed, 1, phase);
    await host.shutdown();
  }
});

test('Service.NonCooperativeBootCancellation', async () => {
  for (const settle of ['resolve', 'reject']) {
    let disposed = 0, downstream = 0, completed = false;
    const entered = deferred(), finished = deferred();
    const host = createApplicationHost({ report: error => assert.fail(error) });
    const stalled = defineServiceCapability('stall', Boolean);
    host.register({ key: 'stalled', title: 'Stalled', resident: { provides: [stalled.key] },
      async start(ctx) {
        entered.resolve(ctx.signal);
        await finished.promise;
        return { services: new Map([stalled.provide(() => true)]), dispose() { disposed++; } };
      },
    });
    registerPort(host, 'downstream', 'downstream', ctx => {
      downstream++;
      stalled.read(ctx);
      return defineServiceCapability('downstream', Boolean).provide(() => true);
    }, [stalled.key]);
    registerPort(host, 'peer', 'peer', () => defineServiceCapability('peer', Boolean).provide(() => true));
    const boot = host.startServices().then(() => { completed = true; });
    const life = await entered.promise;
    await nextTurn();
    assert.equal(host.serviceStatus('peer'), 'ready');
    try {
      assert.equal(await host.shutdown(), true);
      await nextTurn();
      assert.equal(life.aborted, true);
      assert.equal(completed, true);
    } finally {
      finished[settle](Error('late rejection'));
      await boot;
      await nextTurn();
    }
    assert.equal(downstream, 0);
    assert.equal(disposed, settle === 'resolve' ? 1 : 0);
    assert.equal(host.serviceStatus(stalled.key), 'registered');
  }
});

test('Service.VetoedBootCancellation', async () => {
  const host = createApplicationHost();
  const entered = deferred(), finish = deferred();
  let veto = true;
  host.register({ key: 'guard', title: 'Guard', start: () => ({ canClose: () => !veto }) });
  await host.launchBackground('guard');
  const port = defineServiceCapability('port', Boolean);
  host.register({ key: 'pending', title: 'Pending', resident: { provides: [port.key] }, async start(ctx) {
    entered.resolve(ctx.signal);
    await finish.promise;
    return { services: new Map([port.provide(() => true)]) };
  } });
  const boot = host.startServices();
  const life = await entered.promise;
  assert.equal(await host.shutdown(), false);
  assert.equal(life.aborted, false);
  assert.equal(host.startServices(), boot);
  finish.resolve();
  await boot;
  assert.equal(host.serviceStatus(port.key), 'ready');
  veto = false;
  assert.equal(await host.shutdown(), true);
});

test('Service.ComposedRetirementAndOutcome', async () => {
  for (const committedBeforeRetirement of [false, true]) {
    const host = createApplicationHost();
    const staged = deferred(), allowCommit = deferred(), committed = deferred(), allowDelivery = deferred();
    const entries = new Map();
    const work = defineServiceCapability('work', value => typeof value?.apply === 'function');
    const dependent = defineServiceCapability('dependent', value => typeof value?.apply === 'function');
    registerPort(host, 'ledger', work.key, () => work.provide((scope, commit) => ({
      async apply(key, actor, controlled) {
        if (controlled) { staged.resolve(); await allowCommit.promise; }
        commit(() => entries.set(key, actor));
        if (controlled) { committed.resolve(); await allowDelivery.promise; }
        return 'delivered';
      },
    })));
    let lease = new AbortController();
    registerPort(host, 'dependent', dependent.key, ctx => {
      const upstream = work.read(ctx, lease.signal);
      return dependent.provide(() => ({ apply: (key, actor, controlled) =>
        upstream.apply(key, actor, controlled) }));
    }, [work.key]);
    await host.startServices();
    const id = await host.launchBackground('dependent');
    const peer = await consumer(host, 'peer');
    const old = dependent.read(peer);
    const oldResult = assert.rejects(old.apply('original', 'original actor', true), { name: 'AbortError' });
    await staged.promise;
    if (committedBeforeRetirement) {
      allowCommit.resolve();
      await committed.promise;
    }
    try {
      lease.abort();
      assert.equal(host.serviceStatus(dependent.key), 'blocked');
      assert.throws(() => old.apply('extra', 'intruder'), { name: 'AbortError' });
      assert.equal(await work.read(peer).apply('peer', 'peer actor', false), 'delivered');
      await host.close(id);
      lease = new AbortController();
      assert.notEqual(await host.launchBackground('dependent'), id);
      assert.equal(await dependent.read(peer).apply('successor', 'successor actor', false), 'delivered');
    } finally {
      allowCommit.resolve();
      allowDelivery.resolve();
      await oldResult;
    }
    assert.equal(entries.get('original'), committedBeforeRetirement ? 'original actor' : undefined);
    assert.deepEqual([...entries.keys()].sort(), committedBeforeRetirement ? ['original', 'peer', 'successor'] : ['peer', 'successor']);
    await host.shutdown();
  }
});

test('published lifetime signals carry detached diagnoses', async () => {
  const host = createApplicationHost();
  const source = new AbortController();
  const port = defineServiceCapability('lifetime', value => value?.lifetime instanceof AbortSignal);
  registerPort(host, 'lifetime', port.key, () => port.provide(() => ({ lifetime: source.signal })));
  await host.startServices();
  const caller = await consumer(host, 'consumer');
  const borrow = new AbortController();
  const first = port.read(caller, borrow.signal).lifetime;
  const second = port.read(caller).lifetime;
  const privateReason = { write: () => assert.fail('Abort reason carried an operation') };
  borrow.abort(privateReason);
  assert.equal(first.aborted, true);
  assert.equal(first.reason.name, 'AbortError');
  assert.equal(second.aborted, false);
  source.abort(privateReason);
  assert.equal(second.aborted, true);
  assert.equal(second.reason.name, 'AbortError');
  assert.equal(first.reason.write, undefined);
  assert.equal(second.reason.write, undefined);
  await host.shutdown();
});

test('a checked factory is admitted only under its declared capability key', async () => {
  const diagnostics = [];
  const host = createApplicationHost({ report: error => diagnostics.push(error.message) });
  const port = defineServiceCapability('declared', value => typeof value?.read === 'function');
  const checkedOffer = () => port.provide(() => ({ read: () => 'valid' }));
  registerPort(host, 'alias', 'other-key', () => ['other-key', checkedOffer()[1]]);
  registerPort(host, 'original', port.key, checkedOffer);
  await host.startServices();
  const caller = await consumer(host, 'consumer');
  assert.equal(caller.service('other-key'), undefined);
  assert.equal(port.read(caller).read(), 'valid');
  assert.match(diagnostics[0], /other-key/);
  await host.shutdown();
});
