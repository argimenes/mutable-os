/** Validate host-owned wire fields and preserve provider authority when restoring a
 * multi-source arrangement. These probes use only the public host and migration adapter.
 *
 * Glossary
 * [Workspace](../../ontology/glossary.md#term-workspace-layout) — saved instance placement and resource routes.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createApplicationHost, reconcileArrangement } from '@metamorphosis/chrysalis-i1/desktop';
import { migrateBundledArrangement } from '../mutable/providers/ib-migration.mjs';

test('malformed hosting fields and unknown wire versions fail before changing live or saved instances', async () => {
  const host = createApplicationHost();
  host.register({ key: 'review/shelf@1', title: 'Shelf', start: () => ({}) });
  await host.launch('review/shelf@1');
  const before = host.snapshot();
  for (const field of [
    { routes: 'bad' },
    { sourceId: 55 },
    { bounds: { x: 0, y: 0, width: 0, height: 50, z: 1 } },
  ]) {
    const layout = {
      schema: 2,
      instances: [
        { id: 'valid', definition: 'offline' },
        { id: 'invalid', definition: 'offline', ...field },
      ],
    };
    assert.throws(() => reconcileArrangement(layout, []));
    await assert.rejects(host.restore(layout));
    assert.deepEqual(host.snapshot(), before);
  }
  assert.throws(() => migrateBundledArrangement({ schema: 3, windows: [], tools: [] }));
  await host.shutdown();
});

test('background recovery retains each explicitly pinned observer across two unrelated source instances', async () => {
  const host = createApplicationHost();
  host.register({
    key: 'pigments',
    title: 'Pigments',
    start(ctx) {
      ctx.publish(new Map([['label', ctx.id]]));
      return {};
    },
  });
  host.register({
    key: 'swatch',
    title: 'Swatch',
    requires: ['label'],
    start(ctx) {
      return { capture: () => ctx.capability('label') };
    },
  });
  const layout = {
    schema: 2,
    sourceId: 'blue',
    focused: 'viewer-red',
    instances: [
      { id: 'blue', definition: 'pigments' },
      { id: 'red', definition: 'pigments' },
      { id: 'viewer-red', definition: 'swatch', sourceId: 'red' },
      { id: 'viewer-blue', definition: 'swatch', sourceId: 'blue' },
    ],
  };
  await host.restore(layout);
  const saved = host.snapshot();
  assert.equal(saved.focused, 'viewer-red');
  assert.equal(saved.sourceId, 'blue');
  assert.deepEqual(
    saved.instances.filter((r) => r.definition === 'swatch').map((r) => r.state),
    ['red', 'blue'],
  );
  await host.shutdown();
});
