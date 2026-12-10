/** Independent probes of publicly discoverable application metadata and operational
 * result delivery. Each supplier owns its observed effects. The probes never reach
 * into the host's resident, registration or publication tables.
 *
 * Glossary
 * [Application](../../ontology/glossary.md#concept-application) — host-admitted participant with an independent lifetime.
 * [Capability](../../ontology/glossary.md#term-capability) — a declared operation or portable description.
 * [Lease](../../ontology/glossary.md#term-lease) — access bounded by the lifetime of its owner.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createApplicationHost,
  defineScopedCapability,
} from '@metamorphosis/chrysalis-i1/desktop';

test('discovery reveals descriptive facts while only an admitted launch can run a privileged starter', async () => {
  const host = createApplicationHost(),
    receipts = [],
    impressions = [],
    retirements = [];
  const key = 'review/edition-press@1',
    handles = ['proof-sheet'];
  let inspector;
  const release = host.register({
    key,
    title: 'Edition press',
    icon: 'press',
    handles,
    start(ctx) {
      receipts.push({ id: ctx.id, valid: !!host.authenticate(ctx.grant) });
      ctx.bind({ key: 'review/print', run: () => impressions.push(ctx.id) });
      return {
        dispose() {
          retirements.push(ctx.id);
        },
      };
    },
  });
  host.register({
    key: 'review/desk@1',
    title: 'Desk',
    start(ctx) {
      inspector = ctx;
      return {};
    },
  });
  const reader = await host.launch('review/desk@1');
  try {
    const hostMetadata = host.discover().find((d) => d.key === key);
    const metadata = inspector.discover().find((d) => d.key === key);
    assert.equal(metadata.title, 'Edition press');
    assert.equal(metadata.icon, 'press');
    assert.deepEqual(metadata.handles, ['proof-sheet']);
    // The historical starter closed over the private receipt array and could
    // run with another participant's context, before the press had any instance.
    if (typeof metadata.start === 'function') metadata.start(inspector, {});
    assert.deepEqual(
      receipts,
      [],
      'Discovery invoked a composition-injected privileged closure',
    );
    assert.equal('start' in metadata, false);
    assert.equal('start' in hostMetadata, false);
    assert.doesNotThrow(() => structuredClone(metadata));
    handles.push('later-installation');
    try {
      metadata.handles.push('corrupted');
    } catch {}
    try {
      metadata.title = 'corrupted';
    } catch {}
    assert.equal(
      host.discover().find((d) => d.key === key).title,
      'Edition press',
    );
    assert.deepEqual(inspector.discover().find((d) => d.key === key).handles, [
      'proof-sheet',
    ]);
    const first = await inspector.launch(key);
    assert.notEqual(first, reader);
    assert.deepEqual(receipts, [{ id: first, valid: true }]);
    const oldTarget = host.captureTarget(first);
    await host.close(first);
    const second = await host.launch(key, { id: first });
    await assert.rejects(
      Promise.resolve().then(() => host.execute('review/print', oldTarget)),
    );
    assert.notEqual(oldTarget, host.captureTarget(second));
    assert.deepEqual(impressions, []);
    await host.execute('review/print', host.captureTarget(second));
    assert.deepEqual(impressions, [second]);
    assert.deepEqual(receipts, [
      { id: first, valid: true },
      { id: second, valid: true },
    ]);
    await release();
    assert.deepEqual(retirements, [first, second]);
    assert.equal(
      host.discover().some((d) => d.key === key),
      false,
    );
  } finally {
    await host.shutdown();
  }
});

test('resource offer matching through metadata still addresses the already-running eligible instance', async () => {
  const host = createApplicationHost(),
    opened = [];
  const key = 'review/archive@1';
  host.register({
    key,
    title: 'Archive',
    handles: ['proof-slip'],
    start(ctx) {
      return {
        open(request) {
          opened.push([ctx.id, request.value]);
        },
      };
    },
  });
  const original = await host.launch(key);
  await host.open({ kind: 'proof-slip', value: 'folio' });
  assert.deepEqual(opened, [[original, 'folio']]);
  assert.equal(host.snapshot().instances.length, 1);
  await host.shutdown();
});

test('malformed JavaScript metadata cannot deliver a callable under a descriptive field', async () => {
  const host = createApplicationHost();
  let privilegedCalls = 0;
  const privileged = () => ++privilegedCalls;
  for (const invalid of [
    { title: privileged },
    { handles: [privileged] },
    { requires: [{ run: privileged }] },
  ]) {
    const key = 'review/bad-' + Object.keys(invalid)[0];
    try {
      host.register({
        key,
        title: 'Plain description',
        start() {
          return {};
        },
        ...invalid,
      });
    } catch {}
  }
  function inspect(value) {
    if (typeof value === 'function') return value();
    if (value && typeof value === 'object')
      for (const field of Object.values(value)) inspect(field);
  }
  for (const d of host.discover())
    for (const field of ['title', 'requires', 'handles']) inspect(d[field]);
  assert.equal(privilegedCalls, 0);
  await host.shutdown();
});

/** Start two foreign providers under the real host. The supplier can end its independent
 * resource lifetime synchronously while its operational method or accessor is running. */
async function borrowPort(createPort) {
  const host = createApplicationHost(),
    resource = new AbortController();
  const token = defineScopedCapability(
    'review/observation@1',
    (v) => !!v && typeof v === 'object',
  );
  let borrower, instance;
  host.register({
    key: 'review/source@1',
    title: 'Source',
    start(ctx) {
      ctx.publish(
        new Map([
          token.provide(
            () => createPort((reason) => resource.abort(reason)),
            resource.signal,
          ),
        ]),
      );
      return {};
    },
  });
  host.register({
    key: 'review/reader@1',
    title: 'Reader',
    requires: [token.key],
    start(ctx) {
      borrower = ctx;
      return {};
    },
  });
  host.focus(await host.launch('review/source@1'));
  instance = await host.launch('review/reader@1');
  try {
    return { port: token.read(borrower), host, instance, resource };
  } catch (reason) {
    await host.shutdown();
    throw reason;
  }
}

for (const kind of [
  'getter',
  'nested getter',
  'returned getter',
  'method',
  'asynchronous method',
]) {
  test(
    'revocation during ' +
      kind +
      ' suppresses delivery and preserves previously committed effects',
    async () => {
      const effects = [];
      const { port, host } = await borrowPort((revoke) => {
        function look() {
          effects.push('entered');
          revoke();
          return 'late information';
        }
        const nested = {
          get measurement() {
            return look();
          },
        };
        return {
          get measurement() {
            return look();
          },
          nested,
          child() {
            return nested;
          },
          measure: look,
          async later() {
            await Promise.resolve();
            return look();
          },
        };
      });
      const observed = [];
      try {
        let value;
        if (kind === 'getter') value = port.measurement;
        else if (kind === 'nested getter') value = port.nested.measurement;
        else if (kind === 'returned getter') value = port.child().measurement;
        else if (kind === 'method') value = port.measure();
        else value = await port.later();
        observed.push(value);
      } catch {}
      assert.deepEqual(
        effects,
        ['entered'],
        'the operation was admitted before it revoked itself',
      );
      assert.deepEqual(observed, [], 'an expired borrow returned a value');
      assert.throws(() => port.measure());
      await host.shutdown();
    },
  );
}

test('callbacks receive live data and suppress a return value when revocation happens inside the callback', async () => {
  const providerReplies = [],
    borrowerInputs = [];
  const { port, host } = await borrowPort((revoke) => ({
    visit(visitor) {
      const result = visitor('live argument', revoke);
      if (result !== undefined) providerReplies.push(result);
    },
  }));
  try {
    port.visit((value, end) => {
      borrowerInputs.push(value);
      end();
      return 'reply after expiry';
    });
  } catch {}
  assert.deepEqual(
    borrowerInputs,
    ['live argument'],
    'the already-admitted notification still ran',
  );
  assert.deepEqual(
    providerReplies,
    [],
    'the callback handed back data after retiring its borrow',
  );
  await host.shutdown();
});

test('revocation during payload preparation prevents a retained callback receiving that payload', async () => {
  const deliveries = [];
  let deliver;
  const { port, host, resource } = await borrowPort(() => ({
    observe(callback) {
      deliver = callback;
    },
  }));
  port.observe((value) => deliveries.push(value));
  deliver(['live']);
  // Readonly array projections can do work as an item is read. Refusing accessor
  // items up front and detecting revocation during conversion are both coherent.
  const payload = [];
  Object.defineProperty(payload, 0, {
    enumerable: true,
    get() {
      resource.abort();
      return 'late';
    },
  });
  try {
    deliver(payload);
  } catch {}
  assert.deepEqual(deliveries, [['live']]);
  await host.shutdown();
});

test('a retiring callback cannot deliver its private exception to a publisher', async () => {
  let seen;
  const { port, host, resource } = await borrowPort(() => ({
    visit(callback) {
      try {
        callback();
      } catch (reason) {
        seen = reason;
      }
    },
  }));
  const privateFailure = Object.assign(new Error('private after retirement'), {
    receipt: {},
  });
  port.visit(() => {
    resource.abort();
    throw privateFailure;
  });
  assert.notEqual(
    seen,
    privateFailure,
    'expired callback returned its original exception',
  );
  assert.notEqual(
    seen?.message,
    privateFailure.message,
    'expired callback returned its diagnostic',
  );
  await host.shutdown();
});

test('array results stop at expiry while already delivered scalar data remains usable', async () => {
  const { port, host } = await borrowPort((revoke) => ({
    recent() {
      return ['first'];
    },
    observe() {
      return [
        'first',
        {
          get next() {
            revoke();
            return 'expired';
          },
        },
      ];
    },
  }));
  const historical = port.recent();
  const values = port.observe();
  assert.throws(() => values[1].next);
  assert.deepEqual(historical, ['first']);
  await host.shutdown();
});

test('setters preserve completed effects and check consumer-owned property values on delivery', async () => {
  const measured = [];
  const { port, host, resource } = await borrowPort(() => ({
    set input(value) {
      measured.push('entered');
      measured.push(value.score);
    },
  }));
  port.input = { score: 1 };
  assert.throws(() => {
    port.input = {
      get score() {
        resource.abort();
        return 2;
      },
    };
  });
  assert.deepEqual(measured, ['entered', 1, 'entered']);
  assert.throws(() => {
    port.input = { score: 3 };
  });
  await host.shutdown();
});

test('a factory that revokes while failing cannot deliver its stale diagnostic', async () => {
  const privateFailure = new Error('failure from expired factory');
  await assert.rejects(
    borrowPort((revoke) => {
      revoke();
      throw privateFailure;
    }),
    (reason) => reason.message !== privateFailure.message,
  );
});

test('live operational refusals expose portable diagnostics exclusively', async () => {
  const extra = { detail: {} };
  const { port, host } = await borrowPort(() => ({
    refuse() {
      const failure = Object.assign(new Error('working failure'), {
        name: extra,
        code: 13,
        extra,
      });
      throw failure;
    },
  }));
  assert.throws(
    () => port.refuse(),
    (reason) =>
      reason.message === 'working failure' &&
      reason.code === 13 &&
      typeof reason.name === 'string' &&
      !('extra' in reason),
  );
  await host.shutdown();
});

test('recycling a presenter adapter does not renew an obsolete mount or its close handle', async () => {
  const requests = [];
  let context,
    closes = 0;
  const reusable = {
    body: {},
    bounds() {
      return { x: 0, y: 0, width: 10, height: 10, z: 1 };
    },
    activate() {},
    close() {
      closes++;
    },
  };
  const host = createApplicationHost({
    present(events) {
      requests.push(events);
      return reusable;
    },
  });
  host.register({
    key: 'review/reusable',
    title: 'Reading room',
    start(ctx) {
      context = ctx;
      return {};
    },
  });
  await host.launch('review/reusable');
  const first = context.window();
  first.close();
  const second = context.window();
  requests[0].focus();
  assert.equal(
    host.snapshot().focused,
    undefined,
    'late first-mount event gained physical input',
  );
  first.close();
  assert.equal(closes, 1, 'late first-mount handle closed a newer surface');
  requests[1].focus();
  assert.equal(host.snapshot().focused, context.id);
  second.close();
  assert.equal(closes, 2);
  await host.shutdown();
});

test('a custom resource abort reason stays with its provider during and after a getter', async () => {
  const privateReason = { retry() {} };
  const { port, host } = await borrowPort((revoke) => ({
    get reading() {
      revoke(privateReason);
      return 'late';
    },
  }));
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.throws(
      () => port.reading,
      (reason) => {
        assert.notEqual(reason, privateReason);
        return reason.name === 'AbortError' && !('retry' in reason);
      },
    );
  }
  await host.shutdown();
});

test('failure projection never invokes diagnostic accessors that can throw another private value', async () => {
  const privateValue = { receipt: {} },
    attempts = [];
  const { port, host } = await borrowPort(() => ({
    read() {
      const failure = new Error();
      for (const key of ['message', 'name', 'code']) {
        Object.defineProperty(failure, key, {
          get() {
            attempts.push(key);
            throw privateValue;
          },
        });
      }
      throw failure;
    },
  }));
  assert.throws(
    () => port.read(),
    (reason) => reason !== privateValue && reason instanceof Error,
  );
  assert.deepEqual(attempts, []);
  await host.shutdown();
});
