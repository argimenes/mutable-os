/** Black-box qualification of independently authored Applications. All architectural
 * operations below enter through the public Desktop SDK. Instance state is observed
 * through an explicit Workspace capture or the independent provider's own display.
 *
 * Glossary
 * [Definition](../../ontology/glossary.md#term-definition) — a provider's installed Application starter.
 * [Capability](../../ontology/glossary.md#term-capability) — an explicitly offered operation borrowed from the contextual source.
 * [Workspace](../../ontology/glossary.md#term-workspace-layout) — saved working arrangement with opaque Application state.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createApplicationHost, defineScopedCapability } from '@metamorphosis/chrysalis-i1/desktop';
import {
  createCollationTally,
  tallyCommandKey,
  tallyDefinitionKey,
  tallyGesture,
} from '../qualification/sovereignty/collation-tally.mts';

/** Observe the detached Application payload and identity that a shell can persist. */
function instanceRecord(host, id) {
  return host.snapshot().instances.find((entry) => entry.id === id);
}

test('A · an empty Desktop admits no providers and survives shutdown and restore', async () => {
  const first = createApplicationHost({});
  assert.equal(first.discover().length, 0);
  assert.deepEqual(first.snapshot().instances, []);
  const empty = first.snapshot();
  await first.shutdown();
  const reopened = createApplicationHost({});
  await reopened.restore(empty);
  assert.equal(reopened.discover().length, 0);
  assert.deepEqual(reopened.snapshot().instances, []);
  await reopened.shutdown();
});

test('C/E · an independently registered headless tally owns two focused command and persistence scopes', async () => {
  const host = createApplicationHost({});
  host.register(createCollationTally(false));
  assert.equal(host.discover().length, 1);
  const first = await host.launch(tallyDefinitionKey);
  const second = await host.launch(tallyDefinitionKey);
  assert.notEqual(first, second);
  host.focus(first);
  await host.execute(tallyCommandKey);
  host.focus(second);
  await host.route(tallyGesture);
  await host.execute(tallyCommandKey);
  const stored = host.snapshot();
  assert.deepEqual(instanceRecord(host, first).state, { version: 1, sheets: 1 });
  assert.deepEqual(instanceRecord(host, second).state, { version: 1, sheets: 2 });
  await host.shutdown();

  const restored = createApplicationHost({});
  restored.register(createCollationTally(false));
  await restored.restore(structuredClone(stored));
  assert.deepEqual(instanceRecord(restored, second).state, { version: 1, sheets: 2 });
  assert.deepEqual(instanceRecord(restored, first).state, { version: 1, sheets: 1 });
  await restored.close(second);
  assert.equal(instanceRecord(restored, second), undefined);
  restored.focus(first);
  await restored.route(tallyGesture);
  assert.equal(instanceRecord(restored, first).state.sheets, 2);
  await restored.shutdown();
});

test('F · a Desktop without a saved provider preserves its identity and opaque state through another save', async () => {
  const complete = createApplicationHost({});
  complete.register(createCollationTally(false));
  const id = await complete.launch(tallyDefinitionKey);
  complete.focus(id);
  await complete.execute(tallyCommandKey);
  const saved = complete.snapshot();
  await complete.shutdown();

  const contracted = createApplicationHost({});
  await contracted.restore(saved);
  assert.equal(contracted.discover().length, 0);
  const savedWhileAbsent = structuredClone(contracted.snapshot());
  assert.deepEqual(
    savedWhileAbsent.instances.find((record) => record.id === id),
    saved.instances[0],
  );
  await contracted.shutdown();

  const reinstated = createApplicationHost({});
  reinstated.register(createCollationTally(false));
  await reinstated.restore(savedWhileAbsent);
  reinstated.focus(id);
  await reinstated.execute(tallyCommandKey);
  assert.equal(instanceRecord(reinstated, id).state.sheets, 2);
  await reinstated.shutdown();
});

test('G · a failing starter relinquishes its owned callbacks and signal but leaves a peer usable', async () => {
  const host = createApplicationHost({});
  host.register(createCollationTally(false));
  const peer = await host.launch(tallyDefinitionKey);
  let scope;
  let released = 0;
  host.register({
    key: 'proof/fault@1',
    title: 'Failure witness',
    start(context) {
      scope = context;
      context.own(() => {
        released += 1;
      });
      throw Error('Unable to initialise witness');
    },
  });
  await assert.rejects(host.launch('proof/fault@1'), /initialise witness/);
  assert.equal(scope.signal.aborted, true);
  assert.equal(released, 1);
  assert.deepEqual(
    host.snapshot().instances.map((r) => r.id),
    [peer],
  );
  host.focus(peer);
  await host.execute(tallyCommandKey);
  assert.equal(instanceRecord(host, peer).state.sheets, 1);
  await host.shutdown();
  assert.equal(released, 1);
});

test('G · a veto preserves live commands and state until the owning instance accepts closure', async () => {
  const host = createApplicationHost({});
  let dirty = true;
  let released = 0;
  host.register({
    key: 'proof/pending-review@1',
    title: 'Pending review',
    start(context) {
      context.bind({
        key: 'proof/acknowledge@1',
        run: () => {
          dirty = false;
        },
      });
      context.own(() => {
        released += 1;
      });
      return { canClose: () => !dirty, capture: () => ({ dirty }) };
    },
  });
  const id = await host.launch('proof/pending-review@1');
  assert.equal(await host.close(id), false);
  assert.equal(released, 0);
  assert.deepEqual(instanceRecord(host, id).state, { dirty: true });
  host.focus(id);
  await host.execute('proof/acknowledge@1');
  await host.close(id);
  assert.equal(released, 1);
  assert.equal(instanceRecord(host, id), undefined);
  await host.shutdown();
});

test('G · a focused inspector borrows its source until replacement; delayed results cannot reach its successor', async () => {
  const host = createApplicationHost({});
  const capability = 'collation/read-sheet-label@1';
  const label = defineScopedCapability(capability, (value) => typeof value === 'function');
  let source;
  let inspector;
  let releaseLookup;
  const released = [];
  const published = [];
  host.register({
    key: 'proof/sheet-source@1',
    title: 'Sheet source',
    start(context) {
      source = context;
      context.publish(new Map([label.provide(() => () => 'folio A')]));
      return {};
    },
  });
  host.register({
    key: 'proof/source-inspector@1',
    title: 'Source inspector',
    requires: [capability],
    start(context) {
      inspector = context;
      const inspect = context.capability(capability);
      assert.equal(typeof inspect, 'function');
      const label = inspect();
      context.own(() => released.push(label));
      const pending = new Promise((resolve) => {
        releaseLookup = resolve;
      });
      pending.then(() => {
        if (!context.signal.aborted) published.push(label);
      });
      return {};
    },
  });
  const sourceId = await host.launch('proof/sheet-source@1');
  host.focus(sourceId);
  const inspectorId = await host.launch('proof/source-inspector@1');
  host.focus(inspectorId);
  const previousInspector = inspector;
  const finishPreviousLookup = releaseLookup;
  assert.equal(inspector.capability(capability)(), 'folio A');
  source.publish(new Map([label.provide(() => () => 'folio B')]));
  assert.equal(previousInspector.signal.aborted, true);
  assert.deepEqual(released, ['folio A']);
  finishPreviousLookup();
  await Promise.resolve();
  assert.deepEqual(published, []);
  host.focus(sourceId);
  await host.launch('proof/source-inspector@1');
  assert.equal(inspector.capability(capability)(), 'folio B');
  releaseLookup();
  await Promise.resolve();
  assert.deepEqual(published, ['folio B']);
  await host.shutdown();
  assert.deepEqual(released, ['folio A', 'folio B']);
  assert.equal(source.signal.aborted, true);
});

test('F · live withdrawal preserves the last tally and removes its executable command registration', async () => {
  const host = createApplicationHost({});
  host.register(createCollationTally(false));
  const instance = await host.launch(tallyDefinitionKey);
  host.focus(instance);
  await host.execute(tallyCommandKey);
  await host.withdraw(tallyDefinitionKey);
  assert.equal(host.discover().length, 0);
  // A dormant record can remain in a snapshot, but it cannot accept gestures.
  await host.route(tallyGesture);
  assert.equal(instanceRecord(host, instance).state.sheets, 1);
  const restorePoint = host.snapshot();
  const replacement = createApplicationHost({});
  replacement.register(createCollationTally(false));
  await replacement.restore(restorePoint);
  replacement.focus(instance);
  await replacement.execute(tallyCommandKey);
  assert.equal(instanceRecord(replacement, instance).state.sheets, 2);
  await replacement.shutdown();
  await host.shutdown();
});

test('G · a veto during grouped shutdown preserves every instance, including ones that agreed to close', async () => {
  const host = createApplicationHost({});
  const scopes = [];
  let allowDiscard = false;
  host.register({
    key: 'proof/review-stage@1',
    title: 'Review stage',
    start(context, input) {
      scopes.push(context.signal);
      return { canClose: () => allowDiscard || input.state !== 'hold', capture: () => input.state };
    },
  });
  const first = await host.launch('proof/review-stage@1', { state: 'ready' });
  const second = await host.launch('proof/review-stage@1', { state: 'hold' });
  assert.equal(await host.shutdown(), false);
  assert.equal(
    scopes.some((s) => s.aborted),
    false,
  );
  assert.deepEqual(
    host.snapshot().instances.map((r) => r.id),
    [first, second],
  );
  allowDiscard = true;
  assert.equal(await host.shutdown(), true);
  assert.ok(scopes.every((scope) => scope.aborted));
});

test('G · a failed restore retains its unsupported state without preventing a compatible sibling from reopening', async () => {
  const producer = createApplicationHost({});
  producer.register(createCollationTally(false));
  const incompatibleId = await producer.launch(tallyDefinitionKey);
  const compatibleId = await producer.launch(tallyDefinitionKey);
  const newer = producer.snapshot();
  const futureState = { version: 42, counterCodec: { pages: [1, 2, 3] } };
  newer.instances.find((record) => record.id === incompatibleId).state = futureState;
  await producer.shutdown();

  const errors = [];
  const consumer = createApplicationHost({ report: (e) => errors.push(String(e)) });
  consumer.register(createCollationTally(false));
  await consumer.restore(newer);
  assert.deepEqual(instanceRecord(consumer, incompatibleId).state, futureState);
  consumer.focus(compatibleId);
  await consumer.execute(tallyCommandKey);
  assert.equal(instanceRecord(consumer, compatibleId).state.sheets, 1);
  assert.ok(errors.some((message) => message.includes('Unrecognised saved collation tally')));
  await consumer.shutdown();
});

test('C · independently declared handlers receive typed resource offers without requiring a Document session', async () => {
  const host = createApplicationHost({});
  const offers = [];
  host.register({
    key: 'collation/slip-box@1',
    title: 'Collation slip box',
    handles: ['collation-slip'],
    start() {
      return {
        open(request) {
          offers.push(structuredClone(request));
        },
      };
    },
  });
  const slip = { kind: 'collation-slip', value: { sheet: 'A3r' } };
  await host.open(slip);
  assert.deepEqual(offers, [slip]);
  assert.equal(host.snapshot().instances.length, 1);
  await assert.rejects(host.open({ kind: 'unsupported-shelf', value: 'B' }));
  assert.deepEqual(offers, [slip]);
  await host.shutdown();
});

test('C/G · a focused input charges no capture or applicability queries to unrelated running Applications', async () => {
  for (const population of [1, 128]) {
    const host = createApplicationHost({});
    let foreignChecks = 0,
      foreignCaptures = 0,
      accepted = 0;
    host.register({
      key: 'collation/background@1',
      title: 'Unrelated scope',
      start(context) {
        context.bind({
          key: 'collation/check-sheet@1',
          gesture: 'Mod+j',
          available() {
            foreignChecks++;
            return true;
          },
          run() {
            throw Error('Unfocused scope received input');
          },
        });
        return {
          capture() {
            foreignCaptures++;
            return { version: 1 };
          },
        };
      },
    });
    for (let i = 0; i < population; i++) await host.launch('collation/background@1');
    host.register({
      key: 'collation/foreground@1',
      title: 'Current scope',
      start(context) {
        context.bind({
          key: 'collation/check-sheet@1',
          gesture: 'Mod+j',
          run() {
            accepted++;
          },
        });
        return {};
      },
    });
    host.focus(await host.launch('collation/foreground@1'));
    foreignChecks = foreignCaptures = 0;
    await host.route('Mod+j');
    assert.deepEqual([accepted, foreignChecks, foreignCaptures], [1, 0, 0]);
    await host.shutdown();
  }
});

test('G · retired provider authority expires across reuse of its persisted instance ID', async () => {
  const host = createApplicationHost({});
  const generations = [];
  const definition = {
    key: 'collation/recollect@1',
    title: 'Recollection',
    start(context) {
      generations.push(context);
      return {};
    },
  };
  host.register(definition);
  const id = await host.launch(definition.key);
  assert.equal(await host.close(id), true);
  await host.launch(definition.key, { id });
  await assert.rejects(async () => generations[0].close());
  assert.equal(generations[1].signal.aborted, false);
  assert.equal(instanceRecord(host, id).definition, definition.key);
  await host.shutdown();
});

test('F · a live unrelated provider cannot claim the dormant identity of a missing definition', async () => {
  const host = createApplicationHost({});
  host.register(createCollationTally(false));
  const shelved = {
    id: 'shelved-instance',
    definition: 'uninstalled/archive@1',
    routes: ['cabinet/retained-owner'],
    state: { version: 4, shelf: 'A' },
  };
  await host.restore({ schema: 2, instances: [shelved] });
  await assert.rejects(host.launch(tallyDefinitionKey, { id: shelved.id }));
  assert.deepEqual(instanceRecord(host, shelved.id), shelved);
  await host.shutdown();
});

test('G · scope retirement during asynchronous startup releases late acquisitions and prevents resurrection', async () => {
  const host = createApplicationHost({});
  let notifyEntered;
  const entered = new Promise((resolve) => {
    notifyEntered = resolve;
  });
  let resume;
  const permitted = new Promise((resolve) => {
    resume = resolve;
  });
  const released = [];
  host.register({
    key: 'collation/deferred-start@1',
    title: 'Deferred start',
    async start(context) {
      context.own(() => released.push('early'));
      notifyEntered(context);
      await permitted;
      context.own(() => released.push('late'));
      return { dispose: () => released.push('instance') };
    },
  });
  const starting = host.launch('collation/deferred-start@1');
  const context = await entered;
  assert.equal(await host.shutdown(), true);
  assert.equal(context.signal.aborted, true);
  assert.deepEqual(released, ['early']);
  resume();
  await assert.rejects(starting);
  assert.deepEqual(released, ['early', 'late', 'instance']);
  assert.deepEqual(host.snapshot().instances, []);
});
