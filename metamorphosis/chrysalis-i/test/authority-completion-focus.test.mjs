/** Qualify the public host/presenter protocol without a browser. The adapter can
 * acknowledge a request later, decline silently or deliver a callback after teardown.
 * The real-browser companion tests what the production adapter actually reports.
 *
 * Glossary
 * [Window](../../ontology/glossary.md#term-window-pane) — one mounted optional presentation.
 * [Command](../../ontology/glossary.md#term-command) — a named action on one resident Application.
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — counts independent of unrelated residents.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const { createApplicationHost } = await import(
  process.env.MUTABLE_AUTHORITY_PACKAGE
    ? pathToFileURL(resolve(process.env.MUTABLE_AUTHORITY_PACKAGE, 'desktop/host.mts')).href
    : '@metamorphosis/chrysalis-i1/desktop'
);

/** Return one controllable physical adapter. Each request captures precisely one
 * mounted surface and can be replayed after that surface has closed. No mock method
 * infers focus from activation, readiness or a request to focus. */
function makePresenter() {
  // Mount-order history, retained for delayed adapter notification tests after retirement.
  const requests = [];
  const host = createApplicationHost({
    present(events) {
      // Per-mount cumulative calls. A focus attempt never counts as an acquisition.
      const counts = { ready: 0, closed: 0, attempts: 0 };
      requests.push({ events, counts });
      return {
        body: {},
        bounds: () => ({ x: 0, y: 0, width: 100, height: 100, z: 1 }),
        activate() {},
        focusInput() {
          counts.attempts++;
        },
        ready() {
          counts.ready++;
        },
        close() {
          counts.closed++;
        },
      };
    },
  });
  return { host, requests };
}

test('presentation readiness and notification validity belong to one mount generation', async () => {
  const { host, requests } = makePresenter();
  let app, window;
  host.register({
    key: 'review/notes',
    title: 'Notes',
    start(ctx) {
      app = ctx;
      window = ctx.window();
      assert.equal(requests[0].counts.ready, 0, 'Provider startup has not returned');
      return {};
    },
  });
  const id = await host.launch('review/notes');
  assert.deepEqual(requests[0].counts, { ready: 1, closed: 0, attempts: 1 });
  assert.equal(host.snapshot().focused, undefined, 'Request was never confirmed');
  requests[0].events.focus();
  assert.equal(host.snapshot().focused, id, 'Delayed actual acquisition');
  window.close();
  assert.equal(host.snapshot().focused, undefined);
  assert.equal(requests[0].counts.closed, 1);
  assert.equal(app.signal.aborted, false);
  const second = app.window();
  assert.equal(requests[1].counts.ready, 1);
  requests[1].events.focus();
  for (const late of ['blur', 'activate', 'focus', 'close']) requests[0].events[late]();
  window.close();
  await Promise.resolve();
  assert.equal(requests[1].counts.closed, 0);
  assert.equal(host.snapshot().focused, id);
  second.close();
  assert.equal(requests[1].counts.closed, 1);
  assert.equal(host.snapshot().focused, undefined);
});

test('logical command focus remains available in an expressly presentation-free host', async () => {
  const host = createApplicationHost();
  let received;
  host.register({
    key: 'review/search',
    title: 'Search',
    start(ctx) {
      ctx.bind({
        key: 'review/search',
        run() {
          received = ctx.id;
        },
      });
      return {};
    },
  });
  const id = await host.launch('review/search');
  await host.executeFocused('review/search');
  assert.equal(received, id);
});

test('a confirmed keypress checks availability and enters one binding with 1 and 100 live Windows', async () => {
  const charges = [];
  for (const count of [1, 100]) {
    const { host, requests } = makePresenter();
    // One owner ID per availability check or actual handler entry for this packet.
    const checks = [],
      entries = [];
    host.register({
      key: 'review/bounded',
      title: 'Input witness',
      start(ctx) {
        ctx.window();
        ctx.bind({
          key: 'review/mark',
          gesture: 'Mod+j',
          available() {
            checks.push(ctx.id);
            return true;
          },
          run() {
            entries.push(ctx.id);
          },
        });
        return {};
      },
    });
    for (let i = 0; i < count; i++)
      await host.launchBackground('review/bounded', { id: 'window-' + i });
    const target = 'window-' + (count - 1);
    host.focus(target);
    requests.at(-1).events.focus();
    assert.equal(host.route('Mod+j'), 'consume');
    assert.deepEqual([...new Set(checks)], [target]);
    assert.deepEqual(entries, [target]);
    charges.push({
      checks: checks.length,
      entries: entries.length,
      focusRequests: requests.reduce((sum, record) => sum + record.counts.attempts, 0),
    });
  }
  assert.deepEqual(charges[0], { checks: 2, entries: 1, focusRequests: 1 });
  assert.deepEqual(charges[1], charges[0]);
});
