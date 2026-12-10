/** Independent failure-path probes of the public hosting interface. Each test uses
 * application-owned state and observable effects, without inspecting registry tables.
 *
 * Glossary
 * [Application](../../ontology/glossary.md#concept-application) — an independently registered participant.
 * [Lease](../../ontology/glossary.md#term-lease) — authority valid for one source lifetime.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createApplicationHost, defineScopedCapability } from '@metamorphosis/chrysalis-i1/desktop';

const sourceKey = 'review/colour-source@1';
const port = 'review/colour@1';
const colour = defineScopedCapability(port, (value) => typeof value === 'function');

test('independent guards can distinguish forgetting a reading set from temporarily releasing it', async () => {
  for (const reason of ['close', 'shutdown', 'withdraw']) {
    const host = createApplicationHost();
    const observed = [];
    let lifetime, readerHasConsented = false;
    host.register({
      key: sourceKey,
      title: 'Reader with an unavailable volume',
      start(ctx) {
        lifetime = ctx.signal;
        return {
          canClose(group, intent) {
            assert.deepEqual([...group], [ctx.id]);
            observed.push(intent);
            return intent !== 'close' || readerHasConsented;
          },
        };
      },
    });
    const reader = await host.launch(sourceKey);
    if (reason === 'close') {
      assert.equal(await host.close(reader), false);
      assert.equal(lifetime.aborted, false);
      readerHasConsented = true;
      assert.equal(await host.close(reader), true);
      assert.deepEqual(observed, ['close', 'close']);
    } else {
      const released = reason === 'shutdown' ? await host.shutdown() : await host.withdraw(sourceKey);
      assert.equal(released, true);
      assert.deepEqual(observed, [reason]);
    }
    assert.equal(lifetime.reason, reason);
  }
});

/** Register a source offering one synchronous operation to another application.
 * Keep a caller-supplied bind hook for the physical-input precedence witness. */
function registerColourSource(host, bind) {
  host.register({
    key: sourceKey,
    title: 'Colour source',
    start(context) {
      bind?.(context);
      context.publish(new Map([colour.provide(() => () => 'ochre')]));
      return {};
    },
  });
}

test('an expired instance cannot close a new occupant of its restored identity', async () => {
  const host = createApplicationHost();
  const contexts = [];
  const key = 'review/labels@1';
  host.register({
    key,
    title: 'Labels',
    start(ctx) {
      contexts.push(ctx);
      return {};
    },
  });
  const id = await host.launch(key, { id: 'same-label' });
  await host.close(id);
  await host.launch(key, { id });
  await Promise.resolve()
    .then(() => contexts[0].close())
    .catch(() => {});
  assert.equal(contexts[1].signal.aborted, false);
  assert.equal(host.snapshot().instances[0]?.id, id);
  await host.shutdown();
});

test('an unavailable provider keeps its saved identity against a fresh launch', async () => {
  const host = createApplicationHost();
  const offline = {
    id: 'saved-label',
    definition: 'review/offline@1',
    state: { version: 17 },
    routes: ['canonical-route'],
  };
  await host.restore({ schema: 2, instances: [offline] });
  host.register({
    key: 'review/online@1',
    title: 'Online provider',
    start() {
      return {};
    },
  });
  await assert.rejects(host.launch('review/online@1', { id: offline.id }));
  assert.deepEqual(host.snapshot().instances, [offline]);
  await host.shutdown();
});

test('a registration release handle only withdraws the registration that issued it', async () => {
  const host = createApplicationHost();
  const definition = {
    key: 'review/replaceable@1',
    title: 'Replaceable',
    start() {
      return {};
    },
  };
  const release = host.register(definition);
  await release();
  host.register({ ...definition });
  const id = await host.launch(definition.key);
  await Promise.resolve()
    .then(release)
    .catch(() => {});
  assert.equal(host.running(definition.key), true);
  assert.equal(host.snapshot().instances[0]?.id, id);
  await host.shutdown();
});

test('withdrawal and close ask a dependent with pending work before any release', async () => {
  const host = createApplicationHost();
  registerColourSource(host);
  const source = await host.launch(sourceKey);
  let dirty = true,
    dependent;
  host.register({
    key: 'review/swatch@1',
    title: 'Swatch',
    requires: [port],
    start(ctx) {
      dependent = ctx;
      return {
        dirty: () => dirty,
        canClose: () => !dirty,
        capture: () => ({ draft: 'unsaved correction' }),
      };
    },
  });
  const swatch = await host.launch('review/swatch@1');
  assert.equal(await host.withdraw(sourceKey), false);
  assert.equal(await host.close(source), false);
  assert.deepEqual(
    host.snapshot().instances.map((row) => row.id),
    [source, swatch],
  );
  assert.equal(dependent.signal.aborted, false);
  dirty = false;
  await host.shutdown();
});

test('a later guard cannot approve using a temporary survivor while an earlier guard awaits', async () => {
  const host = createApplicationHost();
  const borrowerEntered = Promise.withResolvers(), resumeBorrower = Promise.withResolvers();
  let survivor = false, sourceGuardEntries = 0, sourceScope, borrowerScope;
  host.register({
    key: sourceKey,
    title: 'Colour source',
    start(ctx) {
      sourceScope = ctx;
      ctx.publish(new Map([colour.provide(() => () => 'ochre')]));
      return {
        dirty: () => true,
        closeRevision: () => survivor ? 'shared' : 'last writer',
        canClose() {
          sourceGuardEntries++;
          const safe = survivor;
          // The peer may leave after the decision, restoring the original token.
          // A final comparison alone would now match the pre-group snapshot.
          queueMicrotask(() => { survivor = false; });
          return safe;
        },
      };
    },
  });
  const source = await host.launch(sourceKey);
  host.register({
    key: 'review/swatch@1',
    title: 'Swatch',
    requires: [port],
    start(ctx) {
      borrowerScope = ctx;
      return { async canClose() {
        borrowerEntered.resolve();
        await resumeBorrower.promise;
        return true;
      } };
    },
  });
  await host.launch('review/swatch@1');
  const attempt = host.close(source);
  await borrowerEntered.promise;
  survivor = true;
  resumeBorrower.resolve();
  assert.equal(await attempt, false);
  assert.equal(sourceGuardEntries, 0);
  assert.equal(sourceScope.signal.aborted, false);
  assert.equal(borrowerScope.signal.aborted, false);
});

test('one provider cannot remove a dirty peer from the closing group reported to its guard', async () => {
  const host = createApplicationHost();
  const witness = [];
  host.register({
    key: sourceKey,
    title: 'Colour source',
    start(ctx) {
      ctx.publish(new Map([colour.provide(() => () => 'ochre')]));
      return {
        dirty: () => true,
        canClose(closing) {
          witness.push([...closing].sort());
          return !closing.has(ctx.id); // An affected dirty owner vetoes this operation.
        },
      };
    },
  });
  const source = await host.launch(sourceKey);
  host.register({
    key: 'review/swatch@1',
    title: 'Swatch',
    requires: [port],
    start() {
      return {
        canClose(group) {
          // Native Set iteration normally hands callbacks the original mutable Set.
          group.forEach((_value, _key, receiver) => receiver.delete?.(source));
          group.delete?.(source);
          return true;
        },
      };
    },
  });
  const peer = await host.launch('review/swatch@1');
  assert.equal(await host.close(source), false);
  const both = [source, peer].sort();
  assert.deepEqual(witness, [both]);
  assert.deepEqual(host.snapshot().instances.map((record) => record.id).sort(), both);
});

test('failed starter publication preserves the previous source and its pinned peer', async () => {
  // The real DOM manager requests activation while mounting a provider's new window.
  // Exercise the same re-entrant callback before its asynchronous starter commits.
  const host = createApplicationHost({
    present(request) {
      request.focus();
      return {
        body: {},
        activate() {},
        close() {},
        bounds: () => ({ x: 0, y: 0, width: 300, height: 250, z: 1 }),
      };
    },
  });
  registerColourSource(host);
  await host.launch(sourceKey);
  let borrower;
  host.register({
    key: 'review/palette@1',
    title: 'Palette',
    requires: [port],
    start(ctx) {
      borrower = ctx;
      return {};
    },
  });
  await host.launch('review/palette@1');
  const before = host.snapshot();
  host.register({
    key: 'review/failed-source@1',
    title: 'Broken colour source',
    start(ctx) {
      ctx.window();
      ctx.publish(new Map([colour.provide(() => () => 'wrong colour')]));
      throw Error('unavailable pigment');
    },
  });
  await assert.rejects(host.launch('review/failed-source@1'), /unavailable pigment/);
  assert.equal(borrower.signal.aborted, false);
  assert.equal(borrower.capability(port)(), 'ochre');
  assert.deepEqual(host.snapshot(), before);
  await host.shutdown();
});

test('a focused gesture wins over a source action with a different command key', async () => {
  const host = createApplicationHost();
  const recipients = [];
  registerColourSource(host, (ctx) =>
    ctx.bind({
      key: 'review/source-action',
      gesture: 'Mod+k',
      run: () => recipients.push('source'),
    }),
  );
  await host.launch(sourceKey);
  host.register({
    key: 'review/foreground@1',
    title: 'Foreground',
    start(ctx) {
      ctx.bind({
        key: 'review/foreground-action',
        gesture: 'Mod+k',
        run: () => recipients.push('foreground'),
      });
      return {};
    },
  });
  await host.launch('review/foreground@1');
  await host.route('Mod+k');
  assert.deepEqual(recipients, ['foreground']);
  await host.shutdown();
});

test('source replacement expires borrowed authority while preserving an unsaved independent draft', async () => {
  const host = createApplicationHost();
  let publisher,
    borrower,
    borrowedScope,
    dirty = true;
  host.register({
    key: sourceKey,
    title: 'Source',
    start(ctx) {
      publisher = ctx;
      ctx.publish(new Map([colour.provide(() => () => 'old')]));
      return {};
    },
  });
  host.register({
    key: 'review/pigment-draft@1',
    title: 'Independent pigment draft',
    requires: [port],
    start(ctx) {
      borrower = ctx;
      borrowedScope = ctx.sourceSignal;
      return {
        dirty: () => dirty,
        canClose: () => !dirty,
        capture: () => ({ notes: 'owned by the borrower' }),
      };
    },
  });
  await host.launch(sourceKey);
  const id = await host.launch('review/pigment-draft@1');
  publisher.publish(new Map([colour.provide(() => () => 'replacement')]));
  assert.equal(borrowedScope.aborted, true);
  assert.equal(borrower.signal.aborted, false);
  assert.deepEqual(host.snapshot().instances.find((instance) => instance.id === id)?.state, {
    notes: 'owned by the borrower',
  });
  assert.equal(await host.close(id), false);
  dirty = false;
  await host.shutdown();
});

test('restoring presentation depth preserves the borrower and the independent contextual source', async () => {
  // A real visual activation re-enters the host as physical focus. A restoration
  // adapter can set presentation depth independently via its restoreDepth method.
  const host = createApplicationHost({
    present(request) {
      const bounds = { ...request.bounds };
      let raising = false;
      return {
        body: {},
        bounds: () => bounds,
        close() {},
        restoreDepth: (z) => {
          bounds.z = z;
        },
        activate() {
          if (raising) return;
          raising = true;
          try {
            request.focus();
          } finally {
            raising = false;
          }
        },
      };
    },
  });
  host.register({
    key: sourceKey,
    title: 'Colour source',
    start(ctx) {
      ctx.window();
      ctx.publish(new Map([colour.provide(() => () => ctx.id)]));
      return {};
    },
  });
  host.register({
    key: 'review/viewer@1',
    title: 'Pinned viewer',
    requires: [port],
    start(ctx) {
      ctx.window();
      return { capture: () => ({ source: ctx.capability(port)() }) };
    },
  });
  const makeBounds = (z) => ({ x: 4, y: 6, width: 180, height: 220, z });
  const records = [
    { id: 'first', definition: sourceKey, bounds: makeBounds(1) },
    { id: 'second', definition: sourceKey, bounds: makeBounds(2) },
    { id: 'viewer', definition: 'review/viewer@1', sourceId: 'first', bounds: makeBounds(3) },
  ];
  await host.restore({ schema: 2, instances: records, sourceId: 'first', focused: 'viewer' });
  const arrangement = host.snapshot();
  assert.equal(arrangement.sourceId, 'first');
  assert.equal(arrangement.focused, 'viewer');
  assert.deepEqual(arrangement.instances.find((row) => row.id === 'viewer')?.state, {
    source: 'first',
  });
  await host.shutdown();
});

test('optional source inspection expires the exact publication borrowed by an independent participant', async () => {
  const host = createApplicationHost();
  let inspector;
  host.register({
    key: 'review/library@1',
    title: 'Library',
    start(ctx, input) {
      ctx.publish(
        new Map([
          colour.provide((scope) => () => {
            scope.throwIfAborted();
            return input.state;
          }),
        ]),
      );
      return {};
    },
  });
  host.register({
    key: 'review/optional@1',
    title: 'Optional reader',
    start(ctx) {
      inspector = ctx;
      return {};
    },
  });
  await host.launch('review/library@1', { state: 'first' });
  await host.launch('review/optional@1');
  const borrowed = inspector.capability(port);
  assert.equal(borrowed(), 'first');
  await host.launch('review/library@1', { state: 'next' });
  assert.throws(borrowed);
  assert.equal(inspector.capability(port)(), 'next');
  assert.equal(inspector.signal.aborted, false);
  await host.shutdown();
});

test('changing the caller-owned Map cannot mutate an already published generation', async () => {
  const host = createApplicationHost();
  const ports = new Map([colour.provide(() => () => 'published')]);
  host.register({
    key: sourceKey,
    title: 'Source',
    start(ctx) {
      ctx.publish(ports);
      return {};
    },
  });
  await host.launch(sourceKey);
  let borrower;
  host.register({
    key: 'review/pinned@1',
    title: 'Pinned',
    requires: [port],
    start(ctx) {
      borrower = ctx;
      return {};
    },
  });
  await host.launch('review/pinned@1');
  ports.set(port, () => 'silent replacement');
  assert.equal(borrower.capability(port)(), 'published');
  assert.equal(borrower.sourceSignal.aborted, false);
  await host.shutdown();
});

test('edits admitted during Workspace publication retain dirty state and their guarded instance', async () => {
  for (const alreadyDirty of [false, true]) {
    const host = createApplicationHost();
    let revision = alreadyDirty ? 1 : 0;
    let scope;
    host.register({
      key: 'review/manuscript@1',
      title: 'Manuscript',
      start(ctx) {
        scope = ctx;
        return {
          dirty: () => revision > 0,
          closeRevision: () => revision,
          canClose: () => true,
          capture: () => ({ revision }),
        };
      },
    });
    const id = await host.launch('review/manuscript@1');
    const gate = Promise.withResolvers(),
      writeStarted = Promise.withResolvers();
    const closing = host.shutdown(async () => {
      writeStarted.resolve();
      await gate.promise;
    });
    await writeStarted.promise;
    // Simulate native editing while a conditional Workspace write awaits storage.
    // A prior discard choice covers the old revision, even when already dirty.
    revision++;
    gate.resolve();
    assert.equal(await closing, false);
    assert.equal(scope.signal.aborted, false);
    assert.deepEqual(host.snapshot().instances.find((row) => row.id === id)?.state, { revision });
    await host.shutdown();
  }
});

test('failed provider migrations and detached snapshot consumers cannot mutate dormant records', async () => {
  const host = createApplicationHost({ report() {} });
  const record = {
    id: 'future-state',
    definition: 'review/future@1',
    state: { version: 20, text: 'unsaved private annotations' },
    routes: ['claim'],
  };
  await host.restore({ schema: 2, instances: [record] });
  const external = host.snapshot().instances[0];
  external.state.text = 'changed in a detached export';
  external.routes.length = 0;
  assert.deepEqual(host.snapshot().instances, [record]);
  const release = host.register({
    key: record.definition,
    title: 'Incompatible provider',
    start(_ctx, input) {
      input.state.text = 'unfinished trial migration';
      input.routes.length = 0;
      throw Error('newer version unsupported');
    },
  });
  await host.retryUnavailable();
  assert.deepEqual(host.snapshot().instances, [record]);
  await release();
  let received;
  host.register({
    key: record.definition,
    title: 'Reinstated provider',
    start(_ctx, input) {
      received = input.state;
      return { capture: () => received };
    },
  });
  // A request for the reserved ID must use the complete saved input or leave it dormant.
  await host.launch(record.definition, { id: record.id }).catch(() => {});
  if (!host.running(record.definition)) await host.retryUnavailable();
  assert.deepEqual(received, record.state);
  await host.shutdown();
});

test('a registered class provider retains its private receiver and a detached declaration', async () => {
  const host = createApplicationHost();
  const kinds = ['proof/page'];
  class PageDefinition {
    /** Provider-private state, accessible only when the starter keeps its original receiver. */
    #label = 'folio';
    /** Registration identity captured before the caller mutates the declaration. */
    key = 'review/page@1';
    get title() {
      return 'Page';
    }
    get handles() {
      return kinds;
    }
    start() {
      return { capture: () => this.#label };
    }
  }
  const definition = new PageDefinition();
  host.register(definition);
  kinds.push('later');
  definition.start = () => {
    throw Error('mutated after admission');
  };
  const id = await host.launch('review/page@1');
  assert.equal(host.snapshot().instances.find((r) => r.id === id).state, 'folio');
  assert.equal(host.discover()[0].title, 'Page');
  assert.deepEqual(host.discover()[0].handles, ['proof/page']);
  await host.shutdown();
});

test('cold restoration cannot replay an in-memory-only launch argument', async () => {
  const host = createApplicationHost();
  let delivered = false;
  host.register({
    key: 'review/live-action',
    title: 'Live action',
    start(_context, input) {
      if (input.argument !== undefined) delivered = true;
      return {};
    },
  });
  const layout = {
    schema: 2,
    instances: [
      {
        id: 'restored',
        definition: 'review/live-action',
        argument: { action: 'new live request' },
      },
    ],
  };
  // Both atomic rejection and admission after dropping the transient field protect
  // the boundary. An opaque provider-owned state object may still contain any JSON.
  await host.restore(layout).catch(() => {});
  assert.equal(delivered, false);
  assert.ok(host.snapshot().instances.every((row) => !Object.hasOwn(row, 'argument')));
  await host.shutdown();
});
