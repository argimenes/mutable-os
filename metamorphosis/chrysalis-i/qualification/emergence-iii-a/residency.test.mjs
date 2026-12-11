/** Qualify the six III-A scenarios through independent Application registrations.
 * Deferred gates expose activation and result delivery without browser timing.
 * Glossary
 * [Resident Service](../../../ontology/glossary.md#concept-resident-service) — a runtime participant outside Workspace retirement.
 * [Capability](../../../ontology/glossary.md#term-capability) — the declared operations acquired by a consumer.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as desktop from '@metamorphosis/chrysalis-i1/desktop';

/** Build a checked fixture offer through the same admission path as an extension. */
function offer(key, open) {
  return desktop.defineServiceCapability(key, value => value !== undefined).provide(open);
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((complete, refuse) => { resolve = complete; reject = refuse; });
  return { promise, resolve, reject };
}

function registerConsumer(host) {
  const consumers = new Map();
  host.register({ key: 'consumer', title: 'Consumer', start(context) {
    consumers.set(context.id, context);
    return {};
  } });
  return async () => consumers.get(await host.launchBackground('consumer'));
}

test('Service.IndependentLifecycleAxes', async () => {
  const windows = [];
  const host = desktop.createApplicationHost({ present(request) {
    windows.push(request.id);
    return { body: {}, activate() {}, bounds: () => ({x:0,y:0,w:10,h:10,z:0}), close() {} };
  } });
  let startupCount = 0;
  host.register({ key: 'transient', title: 'Transient', presentation: 'headless', start(ctx) {
    assert.throws(() => ctx.window(), /headless/i);
    return {};
  } });
  host.register({ key: 'background', title: 'Background', presentation: 'headless',
    resident: { activation: 'explicit', provides: ['count'] }, singleton: false, start() {
      startupCount++;
      return { services: new Map([offer('count', () => startupCount)]) };
    },
  });
  host.register({ key: 'display', title: 'Display', presentation: 'optional',
    resident: { provides: ['display'] }, start(ctx) {
      ctx.window();
      return { services: new Map([offer('display', () => true)]) };
    },
  });
  assert.equal(windows.length, 0);
  assert.equal(host.running('display'), false);
  await host.startServices();
  assert.equal(startupCount, 0);
  assert.equal(windows.length, 1);
  const first = await host.launch('background');
  const second = await host.launchBackground('background');
  assert.notEqual(first, second);
  const transient = await host.launch('transient');
  assert.equal(startupCount, 2);
  assert.equal(windows.length, 1);
  assert.deepEqual(host.snapshot().instances.map(row => row.id), [transient]);
  await host.retireWorkspace();
  assert.equal(host.running('transient'), false);
  assert.equal(host.running('display'), true);
  assert.equal(host.running('background'), true);
  assert.equal(windows.length, 1);
  await host.shutdown();
});

test('Service.ReadinessBeforeAcquisition', async () => {
  const diagnostics = [];
  const host = desktop.createApplicationHost({ report: reason => diagnostics.push(reason.message) });
  const makeConsumer = registerConsumer(host);
  const left = await makeConsumer();
  const right = await makeConsumer();
  const admission = deferred();
  const started = deferred();
  const peerStarted = deferred();
  const dependentStarted = deferred();
  const release = [];
  const withdraw = host.register({ key: 'delayed', title: 'Delayed', resident: { provides: ['delayed'] },
    async start(ctx) {
      ctx.own(() => release.push('first'));
      started.resolve();
      await admission.promise;
      return { services: new Map([offer('delayed', () => true)]) };
    },
  });
  host.register({ key: 'peer', title: 'Peer', resident: { provides: ['peer'] }, start() {
    peerStarted.resolve();
    return { services: new Map([offer('peer', () => true)]) };
  } });
  host.register({ key: 'dependent', title: 'Dependent', resident: { provides: ['child'], requires: ['peer'] },
    start(ctx) {
      assert.equal(ctx.service('peer'), true);
      dependentStarted.resolve();
      return { services: new Map([offer('child', () => true)]) };
    },
  });
  assert.equal(host.serviceStatus('delayed'), 'registered');
  const boot = host.startServices();
  try {
    await started.promise;
    assert.equal(host.serviceStatus('delayed'), 'starting');
    assert.equal(left.service('delayed'), undefined);
    assert.equal(right.service('delayed'), undefined);
    await peerStarted.promise;
    await dependentStarted.promise;
  } finally {
    admission.resolve();
    await boot;
  }
  assert.equal(host.serviceStatus('delayed'), 'ready');
  assert.equal(left.service('delayed'), true);
  assert.equal(right.service('delayed'), true);
  await withdraw();
  host.register({ key: 'failing', title: 'Failing', resident: { provides: ['delayed'] },
    async start(ctx) {
      ctx.own(() => release.push('failed'));
      throw Error('Controlled startup failure');
    },
  });
  await host.startServices();
  assert.equal(host.serviceStatus('delayed'), 'registered');
  assert.equal(right.service('delayed'), undefined);
  assert.equal(right.service('child'), true);
  assert.deepEqual(release, ['first', 'failed']);
  assert.deepEqual(diagnostics, ['Controlled startup failure']);
  await host.shutdown();
});

test('Service.OptionalDependencyAbsence', async () => {
  const host = desktop.createApplicationHost();
  const consumer = await registerConsumer(host)();
  host.register({ key: 'source', title: 'Source', resident: { provides: ['source'] },
    start: () => ({ services: new Map([offer('source', () => 'available')]) }),
  });
  host.register({ key: 'dependent', title: 'Dependent',
    resident: { provides: ['result'], requires: ['source'], optional: ['hint'] },
    start(ctx) {
      const source = ctx.service('source');
      const hint = ctx.service('hint');
      assert.equal(hint, undefined);
      return { services: new Map([offer('result', () => ({ source, hint }))]) };
    },
  });
  await host.startServices();
  assert.deepEqual(host.discover().find(row => row.key === 'dependent').resident.optional, ['hint']);
  assert.equal(host.serviceStatus('hint'), 'unregistered');
  assert.equal(host.serviceStatus('result'), 'ready');
  assert.deepEqual({ ...consumer.service('result') }, { source: 'available', hint: undefined });
  await host.shutdown();
});

/** The unchanged consumer reads one typed contract from either provider. The
 * original provider's deliberately delayed callback has no self-imposed guard. */
function contract() {
  return desktop.defineServiceCapability('sample/reading@1', port =>
    typeof port?.read === 'function' && typeof port?.observe === 'function');
}

test('Service.ReplacedActivationLateDelivery', async () => {
  const reading = contract();
  const host = desktop.createApplicationHost();
  const delayed = deferred();
  let announce;
  const withdraw = host.register({ key: 'original', title: 'Original', resident: { provides: [reading.key] },
    start: () => ({ services: new Map([reading.provide(() => ({
      read: () => delayed.promise, observe: receive => { announce = receive; },
    }))]) }),
  });
  const consumer = await registerConsumer(host)();
  await host.startServices();
  const old = reading.read(consumer);
  let lateCallbacks = 0;
  old.observe(() => lateCallbacks++);
  const oldResult = old.read();
  const expired = assert.rejects(oldResult, { name: 'AbortError' });
  await withdraw();
  host.register({ key: 'independent-alternative', title: 'Alternative', resident: { provides: [reading.key] },
    start: () => ({ services: new Map([reading.provide(() => ({
      async read() { return 'replacement'; }, observe() {},
    }))]) }),
  });
  await host.startServices();
  const newRead = reading.read(consumer);
  delayed.resolve('original');
  announce('late');
  await expired;
  assert.equal(lateCallbacks, 0);
  assert.equal(await newRead.read(), 'replacement');
  await host.shutdown();
});

test('Service.AcquisitionGrantWithdrawal', async () => {
  const reading = contract();
  const host = desktop.createApplicationHost();
  const makeConsumer = registerConsumer(host);
  const alice = await makeConsumer();
  const bob = await makeConsumer();
  const aliceGrant = new AbortController();
  const bobGrant = new AbortController();
  const permissions = new Map([[alice.grant, aliceGrant.signal], [bob.grant, bobGrant.signal]]);
  const deferredOperations = [];
  const committed = [];
  const entered = [];
  host.register({ key: 'licensed-reader', title: 'Licensed reader',
    resident: { provides: [reading.key,'side'] },
    start: () => ({ services: new Map([
      reading.provide((scope, commit) => ({
        read(value) {
          entered.push(value);
          commit(() => committed.push(value));
          const result = deferred();
          deferredOperations.push(result);
          return result.promise;
        },
        observe() {},
      }), { authorize: grant => permissions.get(grant) }),
      offer('side', () => 'separate'),
    ]) }),
  });
  await host.startServices();
  assert.throws(() => reading.read({ service: () => false }), /Invalid capability/);
  const unlicensed = await makeConsumer();
  assert.throws(() => reading.read(unlicensed), /denied/);
  const left = reading.read(alice);
  const right = reading.read(bob);
  const first = assert.rejects(left.read('Alice'), { name: 'AbortError' });
  const second = right.read('Bob');
  aliceGrant.abort();
  assert.throws(() => left.read('rejected'), { name: 'AbortError' });
  assert.equal(alice.signal.aborted, false);
  assert.equal(alice.service('side'), 'separate');
  assert.equal(host.serviceStatus(reading.key), 'ready');
  deferredOperations[0].resolve('suppressed');
  deferredOperations[1].resolve('delivered');
  await first;
  assert.equal(await second, 'delivered');
  assert.deepEqual(committed, ['Alice', 'Bob']);
  assert.deepEqual(entered, ['Alice', 'Bob']);
  await host.shutdown();
});

test('Service.RequiredDependencyRetirement', async () => {
  const host = desktop.createApplicationHost();
  const consumer = await registerConsumer(host)();
  const provision = (key, capability, value, requires) => ({
    key, title: key, resident: { provides: [capability], requires },
    start(ctx) {
      const captured = requires?.length ? ctx.service(requires[0])() : value;
      return { services: new Map([offer(capability, () => () => captured)]) };
    },
  });
  const removeUpstream = host.register(provision('upstream', 'upstream', 'first'));
  host.register(provision('dependent', 'middle', undefined, ['upstream']));
  host.register(provision('downstream', 'derived', undefined, ['middle']));
  host.register(provision('unrelated', 'side', 'unrelated'));
  await host.startServices();
  const middle = await host.launchBackground('dependent');
  const downstream = await host.launchBackground('downstream');
  const old = consumer.service('derived');
  const side = consumer.service('side');
  assert.equal(old(), 'first');
  await removeUpstream();
  assert.throws(old, { name: 'AbortError' });
  assert.equal(consumer.service('derived'), undefined);
  assert.equal(host.running('dependent'), true);
  assert.equal(host.serviceStatus('middle'), 'blocked');
  assert.equal(host.serviceStatus('derived'), 'blocked');
  assert.equal(side(), 'unrelated');
  host.register(provision('replacement', 'upstream', 'second'));
  await host.startServices();
  assert.equal(consumer.service('upstream')(), 'second');
  assert.equal(consumer.service('derived'), undefined);
  assert.throws(old, { name: 'AbortError' });
  await assert.rejects(host.launchBackground('dependent'), /blocked/);
  await host.close(downstream);
  await host.close(middle);
  await host.startServices();
  assert.equal(consumer.service('derived')(), 'second');
  assert.throws(old, { name: 'AbortError' });
  await host.shutdown();
});


test('a starter with a retired required generation cannot publish a late capability', async () => {
  const diagnostics = [];
  const host = desktop.createApplicationHost({ report: reason => diagnostics.push(reason.message) });
  const consumer = await registerConsumer(host)();
  const withdraw = host.register({ key: 'upstream', title: 'Upstream', resident: { provides: ['upstream'] },
    start: () => ({ services: new Map([offer('upstream', () => true)]) }),
  });
  const started = deferred();
  const finish = deferred();
  const releases = [];
  host.register({ key: 'dependent', title: 'Dependent', resident: { provides: ['dependent'], requires: ['upstream'] },
    async start(ctx) {
      assert.equal(ctx.service('upstream'), true);
      ctx.own(() => releases.push('startup-owned'));
      started.resolve();
      await finish.promise;
      return { services: new Map([offer('dependent', () => true)]), dispose: () => releases.push('returned-instance') };
    },
  });
  const boot = host.startServices();
  await started.promise;
  await withdraw();
  assert.equal(host.serviceStatus('dependent'), 'blocked');
  assert.equal(consumer.service('dependent'), undefined);
  finish.resolve();
  await boot;
  assert.equal(consumer.service('dependent'), undefined);
  assert.deepEqual(releases, ['startup-owned', 'returned-instance']);
  assert.deepEqual(diagnostics, ['Required Service retired during startup']);
  await host.shutdown();
});

test('withdrawing an individual operation or borrow leaves eligible peers in the same Application', async () => {
  const reading = contract();
  const host = desktop.createApplicationHost();
  const consumer = await registerConsumer(host)();
  host.register({ key: 'local', title: 'Local', resident: { provides: [reading.key] },
    start() {
      return { services: new Map([reading.provide(scope => ({
        async read(operation) {
          const signal = operation ? AbortSignal.any([scope.signal, operation]) : scope.signal;
          signal.throwIfAborted();
          return 'available';
        },
        observe() {},
      }))]) };
    },
  });
  await host.startServices();
  const acquisition = new AbortController();
  const port = reading.read(consumer, acquisition.signal);
  const peer = reading.read(consumer);
  const operation = new AbortController();
  operation.abort();
  await assert.rejects(port.read(operation.signal), { name: 'AbortError' });
  assert.equal(await port.read(), 'available');
  acquisition.abort();
  assert.throws(() => port.read(), { name: 'AbortError' });
  assert.equal(await peer.read(), 'available');
  assert.equal(consumer.signal.aborted, false);
  await host.shutdown();
});

test('Service.IndependentConsumerRetirement', async () => {
  const reading = contract();
  const host = desktop.createApplicationHost();
  const makeConsumer = registerConsumer(host);
  const one = await makeConsumer();
  const two = await makeConsumer();
  const results = new Map([['one', deferred()], ['two', deferred()]]);
  host.register({ key: 'shared', title: 'Shared', resident: { provides: [reading.key] },
    start: () => ({ services: new Map([reading.provide(() => ({
      read: key => results.get(key).promise, observe() {},
    }))]) }),
  });
  await host.startServices();
  const retired = assert.rejects(reading.read(one).read('one'), { name: 'AbortError' });
  const eligible = reading.read(two).read('two');
  await one.close();
  assert.equal(host.running('shared'), true);
  assert.equal(host.serviceStatus(reading.key), 'ready');
  results.get('one').resolve('late');
  results.get('two').resolve('retained');
  await retired;
  assert.equal(await eligible, 'retained');
  await host.shutdown();
});

test('a Workspace round trip expires a contextual borrow of a runtime identity', async () => {
  const install = () => {
    const instances = [];
    const host = desktop.createApplicationHost({ present() {
      return { body: {}, activate() {}, bounds: () => ({ x:0,y:0,w:10,h:10,z:0 }), close() {} };
    } });
    host.register({ key: 'runtime-context', title: 'Runtime context', presentation: 'optional',
      suppliesContext: true, resident: { provides: [] }, start(ctx) {
        ctx.window();
        ctx.publish(new Map([['runtime-context', ctx.id]]));
        return {};
      },
    });
    host.register({ key: 'workspace-client', title: 'Workspace client', requires: ['runtime-context'],
      start(ctx) {
        instances.push({ value: ctx.capability('runtime-context'), expired: ctx.sourceSignal.aborted });
        return {};
      },
    });
    return { host, instances };
  };

  const original = install();
  await original.host.startServices();
  const previousPublisher = await original.host.launch('runtime-context');
  const borrower = await original.host.launch('workspace-client');
  assert.deepEqual(original.instances, [{ value: previousPublisher, expired: false }]);
  const image = original.host.snapshot();
  assert.equal(image.sourceId, undefined);
  assert.equal(image.instances[0].sourceId, undefined);
  assert.equal(image.instances[0].sourceExpired, true);
  await original.host.shutdown();

  const restored = install();
  await restored.host.startServices();
  assert.notEqual(await restored.host.launch('runtime-context'), previousPublisher);
  await restored.host.restore(image);
  assert.equal(restored.host.snapshot().instances[0].id, borrower);
  assert.deepEqual(restored.instances, [{ value: undefined, expired: true }]);
  await restored.host.shutdown();
});

test('withdrawing a composed required grant blocks dependent exports while the provider stays ready', async () => {
  const reading = contract();
  const host = desktop.createApplicationHost();
  const grant = new AbortController();
  const independentGrant = new AbortController();
  host.register({ key: 'licensed', title: 'Licensed', resident: { provides: [reading.key] },
    start: () => ({ services: new Map([reading.provide(() => ({
      read: () => 'licensed', observe() {},
    }), { authorize: recipient => host.authenticate(recipient)?.definition === 'admitted-dependent'
      ? grant.signal : independentGrant.signal })]) }),
  });
  host.register({ key: 'admitted-dependent', title: 'Dependent',
    resident: { provides: ['summary'], requires: [reading.key] }, start(ctx) {
      const value = reading.read(ctx).read();
      return { services: new Map([offer('summary', () => () => value)]) };
    },
  });
  await host.startServices();
  const consumer = await registerConsumer(host)();
  const summary = consumer.service('summary');
  assert.equal(summary(), 'licensed');
  grant.abort();
  assert.equal(host.serviceStatus('summary'), 'blocked');
  assert.equal(consumer.service('summary'), undefined);
  assert.throws(summary, { name: 'AbortError' });
  assert.equal(host.running('admitted-dependent'), true);
  assert.equal(host.serviceStatus(reading.key), 'ready');
  assert.equal(reading.read(consumer).read(), 'licensed');
  await host.shutdown();
});

test('a grant-backed requirement must be acquired before its dependant publishes', async () => {
  const reading = contract();
  const reports = [];
  const host = desktop.createApplicationHost({ report: error => reports.push(error.message) });
  const grant = new AbortController();
  host.register({ key: 'grant-port', title: 'Grant port', resident: { provides: [reading.key] },
    start: () => ({ services: new Map([reading.provide(() => ({
      read: () => 'admitted', observe() {},
    }), { authorize: () => grant.signal })]) }),
  });
  const withdraw = host.register({ key: 'unprepared', title: 'Unprepared',
    resident: { provides: ['uses-grant'], requires: [reading.key] }, start(ctx) {
      return { services: new Map([offer('uses-grant', () => () => reading.read(ctx).read())]) };
    },
  });
  await host.startServices();
  const consumer = await registerConsumer(host)();
  assert.equal(host.serviceStatus(reading.key), 'ready');
  assert.equal(consumer.service('uses-grant'), undefined);
  assert.deepEqual(reports, ['Acquire required Service during startup: ' + reading.key]);
  await withdraw();
  host.register({ key: 'prepared', title: 'Prepared',
    resident: { provides: ['uses-grant'], requires: [reading.key] }, start(ctx) {
      const port = reading.read(ctx);
      return { services: new Map([offer('uses-grant', () => () => port.read())]) };
    },
  });
  await host.startServices();
  assert.equal(consumer.service('uses-grant')(), 'admitted');
  await host.shutdown();
});

test('a failed required port opening does not enrol a grant', async () => {
  const reading = contract();
  const reports = [];
  const host = desktop.createApplicationHost({ report: error => reports.push(error.message) });
  const grant = new AbortController();
  host.register({ key: 'grant-port', title: 'Grant port', resident: { provides: [reading.key] },
    start: () => ({ services: new Map([reading.provide(() => {
      throw Error('Port open refused');
    }, { authorize: () => grant.signal })]) }),
  });
  host.register({ key: 'dependent', title: 'Dependent',
    resident: { provides: ['result'], requires: [reading.key] }, start(ctx) {
      assert.throws(() => reading.read(ctx), /Port open refused/);
      return { services: new Map([offer('result', () => 'unsafe')]) };
    },
  });
  await host.startServices();
  const consumer = await registerConsumer(host)();
  assert.equal(host.serviceStatus(reading.key), 'ready');
  assert.equal(consumer.service('result'), undefined);
  assert.deepEqual(reports, ['Acquire required Service during startup: ' + reading.key]);
  await host.shutdown();
});
