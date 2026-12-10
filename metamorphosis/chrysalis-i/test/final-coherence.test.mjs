/** Replay the investigation with mounted public consumers and a controllable host frame.
 * The fixed rectangle is an ordering oracle. Native line shaping has a separate Chrome gate.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one local mount and cursor origin.
 * [Fragment](../../ontology/glossary.md#term-fragment) — measured rectangle in local CSS pixels.
 * [Publication](../../ontology/glossary.md#term-publication) — observation of installed state.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { createRuntime, createRegistry } from '../index.ts';
import { refs, types, installFoundation, trialGraph } from '../extensions/foundation.ts';
import { createRenderingEnvironments, createViews, mountText } from '../html.ts';
import { createGeometryObservation } from '../html/geometry-observation.ts';
import { mountAnnotationMinimap } from '../qualification/i5c/minimap.mjs';
import { mountSourceReadout } from '../qualification/i5c/source-readout.mjs';

/** Supply one Window and one controllable clock. Every actual Range in this fixture
 * resolves to its UTF-16 offsets in a single physical row. Release all mounts after test. */
function makeHost(t) {
  const dom = new JSDOM('<main></main><aside></aside><svg></svg><output></output>', {
    runScripts: 'outside-only',
  });
  t.after(() => dom.window.close());
  const view = dom.window,
    doc = view.document,
    handles = new Map();
  let next = 0;
  view.requestAnimationFrame = (cb) => {
    handles.set(++next, cb);
    return next;
  };
  view.cancelAnimationFrame = (id) => handles.delete(id);
  view.SVGElement.prototype.getScreenCTM = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
  view.Range.prototype.getClientRects = function () {
    return [new view.DOMRect(this.startOffset, 0, this.endOffset - this.startOffset, 12)];
  };
  function advance() {
    const scheduled = [...handles.values()];
    handles.clear();
    for (const cb of scheduled) cb();
  }
  function drain() {
    for (let i = 0; handles.size && i < 12; i++) advance();
    assert.equal(handles.size, 0, 'host returned to idle');
  }
  return { view, doc, handles, advance, drain };
}
const saved = {
  ref: { owner: 'doc', id: 'line' },
  type: 'proof/text@1',
  settings: {},
  blockPropertiesEnabled: false,
  blockProperties: [],
  inheritedBlockProperties: [],
  revision: 7,
  interval: { start: 0, end: 3 },
  text: 'abc',
  segments: [
    {
      header: {
        document: 'doc',
        owner: { kind: 'block', block: 'line' },
        id: 'mark',
        type: 'proof/ink@1',
        value: 'red',
        order: 0,
        meta: {},
      },
      segment: { id: 's', block: 'line', order: 0, anchor: { kind: 'range', start: 0, end: 2 } },
    },
  ],
};
/** Each call builds a distinct registry. Only the explicitly passed host capability is shared. */
function mountSaved(h, environments, selector, renderer, source = saved) {
  const views = createViews(undefined, undefined, { environments });
  const withdraw = views.registerStandoffRenderer('proof/ink@1', renderer);
  let port;
  views.register(saved.type, (view) =>
    mountText(view, [], {
      presentation: (p) => {
        port = p;
      },
    }),
  );
  const close = views.mountRetrieved(source, h.doc.querySelector(selector));
  return { port, close, withdraw };
}

test('independent registries share one host phase order and retain private provider, scope and cancellation', (t) => {
  const h = makeHost(t),
    environments = createRenderingEnvironments();
  assert.equal(environments.phase(h.view), 'idle');
  assert.equal(h.handles.size, 0);
  const a = mountSaved(h, environments, 'main', { placement: 'none', render() {} });
  const b = mountSaved(h, environments, 'aside', { render() {} });
  assert.equal(h.handles.size, 1);
  h.drain();
  assert.equal(a.port.metrics().laneClaims, 0);
  assert.equal(b.port.metrics().laneClaims, 1);
  const trace = [],
    key = {};
  const aChild = a.port.frame.reactions(),
    bChild = b.port.frame.reactions();
  bChild.enqueue('paint', key, () => trace.push(environments.phase(h.view)));
  aChild.enqueue('measure', key, () => trace.push(environments.phase(h.view)));
  aChild.enqueue('layout', key, () => trace.push(environments.phase(h.view)));
  bChild.enqueue('measure', key, () => trace.push('cancelled'));
  bChild.cancel('measure', key);
  const isolated = createRenderingEnvironments().scope(h.view, assert.fail);
  isolated.enqueue('layout', {}, () => {});
  assert.equal(h.handles.size, 2);
  isolated.dispose();
  assert.equal(h.handles.size, 1);
  h.drain();
  assert.deepEqual(trace, ['layout', 'measure', 'paint']);
  aChild.enqueue('layout', key, () => trace.push('closed'));
  bChild.enqueue('paint', key, () => trace.push('survived'));
  a.close();
  h.drain();
  assert.equal(trace.at(-1), 'survived');
  assert.equal(trace.includes('closed'), false);
  assert.equal(b.port.slice('s').source.kind, 'saved');
  b.close();
});

test('revocation precedes callbacks across the entire subtree, including cleanup and diagnostics', (t) => {
  const h = makeHost(t),
    errors = [],
    log = [],
    env = createRenderingEnvironments();
  const root = env.scope(h.view, (e) => errors.push(e.message)),
    a = root.reactions((e) => errors.push(e.message)),
    b = root.reactions(),
    peer = env.scope(h.view, assert.fail);
  const key = {};
  b.enqueue('layout', key, () => log.push('revived'));
  a.own(() => {
    log.push(b.reconcileLayout(key));
    a.own(() => log.push('late'));
    root.dispose();
  });
  const early = a.own(() => log.push('early'));
  early();
  early();
  a.own(() => {
    throw Error('cleanup');
  });
  peer.enqueue('paint', key, () => log.push('peer'));
  root.dispose();
  root.dispose();
  h.drain();
  assert.deepEqual(log, ['early', false, 'late', 'peer']);
  assert.deepEqual(errors, ['cleanup']);
  peer.dispose();
});

test('async, foreign and hostile thenables fail once in scheduled and reconciled Layout', async (t) => {
  const h = makeHost(t),
    env = createRenderingEnvironments(),
    root = env.scope(h.view, assert.fail);
  let getterReads = 0,
    drained = 0,
    releases = 0;
  const cases = [
    async () => {
      await 0;
      throw Error('rejected');
    },
    () => h.view.Promise.reject(Error('foreign rejection')),
    () => Promise.resolve('fulfilled'),
    () => ({
      get then() {
        getterReads++;
        return (_, reject) => {
          drained++;
          reject(Error('deferred'));
        };
      },
    }),
    () => ({
      get then() {
        throw Error('getter failure');
      },
    }),
  ];
  for (const cb of cases) {
    const errors = [],
      key = {},
      child = root.reactions((e) => errors.push(e.message));
    child.own(() => releases++);
    child.enqueue('layout', key, cb);
    if (releases % 2 === 0) assert.equal(child.reconcileLayout(key), false);
    else h.advance();
    assert.equal(child.closed, true);
    assert.equal(errors.length, 1);
  }
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(getterReads, 1);
  assert.equal(drained, 1);
  assert.equal(releases, cases.length);
  assert.equal(root.work().failedReactions, cases.length);
  root.dispose();
});

test('late Minimap initializes without a new measurement and failed Paint retires its subscription', (t) => {
  const h = makeHost(t),
    env = createRenderingEnvironments();
  const mounted = mountSaved(h, env, 'main', { placement: 'none', render() {} });
  h.drain();
  const p = mounted.port,
    errors = [],
    svg = h.doc.querySelector('body > svg');
  const mini = mountAnnotationMinimap(p, svg);
  const before = p.metrics();
  h.drain();
  assert.equal(mini.work().visibleSegments, 1);
  assert.equal(p.metrics().layoutReads, before.layoutReads);
  const bad = mountAnnotationMinimap(
    {
      ...p,
      frame: { reactions: () => p.frame.reactions((e) => errors.push(e.message)) },
      slice() {
        throw Error('failed read');
      },
    },
    svg,
  );
  h.drain();
  const stopped = bad.work();
  p.invalidateLayout();
  const pending = p.metrics(),
    clock = p.frame.work();
  for (let i = 0; i < 10; i++) {
    assert.equal(p.slice('s'), undefined);
    p.snapshot();
  }
  assert.deepEqual(p.metrics(), pending);
  assert.deepEqual(p.frame.work(), clock);
  h.drain();
  assert.deepEqual(errors, ['failed read']);
  assert.deepEqual(bad.work(), stopped);
  mounted.withdraw();
  h.drain();
  assert.equal(mini.work().visibleSegments, 0);
  mounted.close();
  const again = mountSaved(h, env, 'main', { render() {} });
  assert.notEqual(again.port.snapshot().occurrence, p.snapshot().occurrence);
  again.close();
});

test('snapshot cursor, withdrawal and bounded reset survive nested mutations during initialization and delivery', (t) => {
  const h = makeHost(t),
    env = createRenderingEnvironments(),
    root = env.scope(h.view, assert.fail);
  const rows = new Map([['a', { id: 'a' }]]);
  let scans = 0;
  const feed = createGeometryObservation(
    Symbol(),
    () => {
      scans++;
      return [...rows.values()];
    },
    (id) => rows.get(id),
  );
  const first = [],
    peer = [],
    joined = [];
  let stopPeer;
  feed.observe(root.reactions(), (notice) => {
    first.push(notice);
    if (first.length === 1) {
      rows.set('b', { id: 'b' });
      feed.publish(['b']);
    }
    if (notice.kind === 'delta' && notice.removed.includes('a')) {
      stopPeer();
      rows.set('c', { id: 'c' });
      feed.publish(['c']);
      feed.observe(root.reactions(), (n) => joined.push(n));
      rows.delete('b');
      feed.publish(['b']);
    }
  });
  stopPeer = feed.observe(root.reactions(), (n) => peer.push(n));
  rows.delete('a');
  feed.publish(['a']);
  assert.deepEqual(
    first.map((n) => [n.kind, n.sequence]),
    [
      ['reset', 0],
      ['delta', 1],
      ['delta', 2],
      ['reset', 4],
    ],
  );
  assert.deepEqual(first[2].removed, ['a']);
  assert.deepEqual(
    first[3].rows.map((r) => r.id),
    ['c'],
  );
  assert.deepEqual(
    peer.map((n) => n.sequence),
    [1],
  );
  assert.deepEqual(
    joined.map((n) => n.sequence),
    [3, 4],
  );
  const failures = [],
    cleanup = [];
  const failing = root.reactions((error) => failures.push(error.message));
  failing.own(() => cleanup.push('retired'));
  feed.observe(failing, () => {
    throw Error('initial receive');
  });
  assert.deepEqual(failures, ['initial receive']);
  assert.deepEqual(cleanup, ['retired']);
  const before = scans;
  feed.publish(['c']);
  assert.equal(scans, before);
  const last = first.at(-1);
  assert.equal(last.previous, 4);
  assert.deepEqual(feed.snapshot().rows, last.rows);
  feed.dispose();
  root.dispose();
});

test('coincident raw leases share stroke measurements, rebind independently and expire with either owner', (t) => {
  const h = makeHost(t),
    env = createRenderingEnvironments(),
    mounted = mountSaved(h, env, 'main', { render() {} });
  const { port: p } = mounted,
    owner = p.frame.reactions(),
    independent = env.scope(h.view, assert.fail);
  const interval = { start: 0, end: 2 },
    a = p.requestFragments(owner, interval),
    b = p.requestFragments(independent, interval);
  h.drain();
  assert.equal(p.metrics().cacheMisses, 1);
  assert.equal(p.metrics().cacheHits, 2);
  assert.equal(p.metrics().laneClaims, 1);
  assert.equal(a.read().fragments[0].lane, -1);
  assert.equal(b.read().status, 'exact');
  assert.throws(() => a.update({ start: -1, end: 1 }), RangeError);
  a.update({ start: 1, end: 2 });
  assert.equal(a.read().status, 'pending');
  assert.equal(b.read().status, 'exact');
  h.drain();
  assert.equal(p.metrics().cacheMisses, 2);
  assert.equal(p.metrics().laneClaims, 1);
  owner.dispose();
  assert.equal(a.read(), undefined);
  mounted.withdraw();
  h.drain();
  assert.equal(b.read().status, 'exact');
  mounted.close();
  assert.equal(b.read(), undefined);
  assert.throws(() => b.update(interval), /Expired/);
  b.release();
  independent.dispose();
});

test('writer fences, batched retirement and selected-passage readout use current semantic and physical dependencies', (t) => {
  const h = makeHost(t);
  for (const [key, value] of Object.entries({
    document: h.doc,
    Option: h.view.Option,
    AbortController: h.view.AbortController,
  })) {
    const prior = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => {
      if (prior) Object.defineProperty(globalThis, key, prior);
      else delete globalThis[key];
    });
  }
  const registry = createRegistry();
  installFoundation(registry);
  const runtime = createRuntime(registry, trialGraph('abcd')),
    owner = runtime.documentAuthority(refs.document),
    editor = runtime.editor(refs.text);
  function createInk(value, intervals) {
    const { property } = owner.semantics.dispatch(
      {
        kind: 'createProperty',
        type: types.red,
        owner: { kind: 'document' },
        value,
        segments: intervals.map(([start, end]) => ({
          block: refs.text.id,
          anchor: { kind: 'range', start, end },
        })),
      },
      owner.revision,
    );
    return { property, ids: owner.semantics.property(property).segments.map((s) => s.id) };
  }
  const red = createInk('red', [
      [0, 1],
      [2, 3],
    ]),
    green = createInk('green', [[1, 2]]);
  let p,
    initialObserver = true,
    earliest;
  const notices = [];
  const beforeMount = editor.subscribe(() => {
    if (!initialObserver) return;
    initialObserver = false;
    earliest = p.slice(red.ids[0]);
    p.observeCurrent(p.frame.reactions(), (n) => notices.push(n));
  });
  const views = createViews();
  let onPaint;
  views.registerStandoffRenderer(types.red, {
    placement: 'none',
    render(slice) {
      onPaint?.(slice);
    },
  });
  views.register(types.text, (v) =>
    mountText(v, [], {
      presentation: (inspection) => {
        p = inspection;
      },
    }),
  );
  const close = views.mount(runtime, refs.text, h.doc.querySelector('main'));
  h.drain();
  const start = p.slice(red.ids[0]),
    stable = p.slice(green.ids[0]);
  const pinned = p.requestFragments(p.frame, { start: 0, end: 1 });
  h.drain();
  const metrics = p.metrics();
  const visible = [];
  for (const [phase, value] of [
    ['measure', 'blue'],
    ['paint', 'purple'],
  ]) {
    p.frame.enqueue(phase, {}, () => {
      owner.semantics.dispatch(
        { kind: 'updateProperty', property: red.property, value },
        owner.revision,
      );
      visible.push([p.slice(red.ids[0]), p.slice(green.ids[0])]);
    });
    h.drain();
    const joined = p.slice(red.ids[0]);
    assert.equal(joined.header.value, value);
    assert.equal(joined.revision, owner.revision);
    assert.equal(joined.generation, start.generation);
    assert.equal(p.metrics().layoutReads, metrics.layoutReads);
  }
  assert.equal(earliest, undefined);
  assert.deepEqual(visible, [
    [undefined, stable],
    [undefined, stable],
  ]);
  assert.equal(pinned.read(), undefined);
  assert.ok(
    notices.some((n) =>
      n.rows.some((r) => r.id === green.ids[0] && r.slice?.header.value === 'green'),
    ),
  );
  const publicRow = notices.at(-1).rows[0];
  assert.equal(Object.isFrozen(publicRow), true);
  const readout = mountSourceReadout(p, editor, h.doc.querySelector('output'));
  p.frame.enqueue('measure', {}, () => readout.inspectPassage({ start: 0, end: 3 }));
  h.drain();
  assert.match(h.doc.querySelector('output').textContent, /passage fragments 1/);
  // The first provider commits during its actual Paint. Its peer must skip the
  // superseded joined image until the next Layout repairs the shared header.
  const paintTrace = [];
  onPaint = (slice) => {
    paintTrace.push([slice.header.value, owner.semantics.property(red.property).value]);
    if (paintTrace.length === 1)
      owner.semantics.dispatch(
        { kind: 'updateProperty', property: red.property, value: 'violet' },
        owner.revision,
      );
  };
  owner.semantics.dispatch(
    { kind: 'updateProperty', property: red.property, value: 'orange' },
    owner.revision,
  );
  h.advance();
  assert.deepEqual(paintTrace, [['orange', 'orange']]);
  h.drain();
  assert.deepEqual(paintTrace.slice(1), [
    ['violet', 'violet'],
    ['violet', 'violet'],
  ]);
  onPaint = undefined;
  const transitions = [];
  p.observeCurrent(p.frame.reactions(), (n) => {
    if (n.kind === 'delta' && n.removed.length)
      transitions.push([n.removed, p.snapshot().rows.map((r) => r.id)]);
  });
  owner.semantics.dispatch({ kind: 'removeProperty', property: red.property }, owner.revision);
  h.drain();
  assert.equal(transitions.length, 1);
  assert.deepEqual(transitions[0][0].toSorted(), red.ids.toSorted());
  assert.deepEqual(transitions[0][1], green.ids);
  const revision = owner.revision;
  p.invalidateLayout();
  assert.equal(p.slice(green.ids[0]), undefined);
  h.drain();
  assert.equal(owner.revision, revision);
  assert.equal(p.slice(green.ids[0]).header.value, 'green');
  readout.dispose();
  close();
  beforeMount();
  assert.equal(owner.revision, revision);
  runtime.dispose();
});

test('a thenable drawing loses its capability and leaves another mount eligible', async (t) => {
  const h = makeHost(t),
    env = createRenderingEnvironments(),
    trace = [];
  const bad = mountSaved(h, env, 'main', {
    async render(_, drawing) {
      drawing.path('inside', 'M0 0H2', 'red');
      await 0;
      try {
        drawing.remove('inside');
      } catch (error) {
        trace.push(error.message);
      }
      throw Error('late failure');
    },
  });
  const good = mountSaved(h, env, 'aside', { render() {} });
  h.drain();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(trace, ['Expired Segment drawing']);
  assert.equal(bad.port.metrics().rendererFailures, 1);
  assert.equal(bad.port.slice('s'), undefined);
  assert.equal(good.port.slice('s').status, 'exact');
  assert.equal(h.doc.querySelector('main path'), null);
  good.close();
  bad.close();
});

test('equal remeasurement with 1 or 64 observed rows performs one cache miss and zero unnecessary paints', (t) => {
  for (const count of [1, 64]) {
    const h = makeHost(t),
      env = createRenderingEnvironments();
    const segments = Array.from({ length: count }, (_, i) => ({
      header: { ...saved.segments[0].header, id: 'header' + i },
      segment: { ...saved.segments[0].segment, id: 's' + i },
    }));
    const a = mountSaved(
      h,
      env,
      'main',
      { placement: 'none', render() {} },
      { ...saved, segments },
    );
    h.drain();
    const batches = [];
    a.port.observeCurrent(a.port.frame, (n) => batches.push(n));
    a.port.invalidateLayout();
    const before = a.port.metrics();
    h.drain();
    const after = a.port.metrics();
    assert.equal(after.cacheMisses - before.cacheMisses, 1);
    assert.equal(after.geometryDeltas - before.geometryDeltas, 0);
    assert.equal(after.rendererUpdates - before.rendererUpdates, 0);
    assert.equal(batches.length, 1);
    a.port.invalidateLayout();
    const late = [];
    a.port.observeCurrent(a.port.frame, (n) => late.push(n));
    assert.ok(late[0].rows.every((row) => !row.slice));
    h.drain();
    assert.equal(late.at(-1).rows.length, count);
    assert.ok(late.at(-1).rows.every((row) => row.slice?.status === 'exact'));
    assert.equal(a.port.metrics().rendererUpdates, after.rendererUpdates);
    a.port.invalidateLayout();
    a.port.requestCurrent('s0');
    h.drain();
    assert.deepEqual(
      late.at(-1).rows.map((row) => row.id),
      ['s0'],
    );
    assert.equal(a.port.metrics().rendererUpdates, after.rendererUpdates);
    a.close();
  }
});

test('releasing one raw reader during a native range read cancels its image and installation callback', (t) => {
  const h = makeHost(t),
    env = createRenderingEnvironments();
  const a = mountSaved(h, env, 'main', { placement: 'none', render() {} });
  h.drain();
  const owner = a.port.frame.reactions(),
    interval = { start: 1, end: 3 },
    events = [];
  const raw = a.port.requestFragments(owner, interval, () => events.push('obsolete'));
  const survivor = a.port.requestFragments(a.port.frame, interval, () => events.push('survivor'));
  const read = h.view.Range.prototype.getClientRects;
  h.view.Range.prototype.getClientRects = function () {
    owner.dispose();
    return read.call(this);
  };
  h.drain();
  assert.deepEqual(events, ['survivor']);
  assert.equal(raw.read(), undefined);
  assert.equal(survivor.read().status, 'exact');
  assert.equal(a.port.metrics().laneClaims, 0);
  a.close();
});

test('a lazily mounted second registry defers its metric effect during the first registry’s Measure', (t) => {
  const h = makeHost(t),
    environments = createRenderingEnvironments();
  const first = mountSaved(h, environments, 'main', { render() {} });
  const registry = createRegistry();
  installFoundation(registry);
  const views = createViews(undefined, undefined, { environments });
  const phases = [];
  views.registerBlockEffect(registry, types.fontSize, ({ content }, winner) => {
    phases.push([environments.phase(h.view), winner.value]);
    content.style.fontSize = winner.value + 'px';
    return () => {
      content.style.fontSize = '';
    };
  });
  views.register(types.text, (port) => {
    // This Block view relies on the default host effect scheduling without acquiring a frame.
    port.presentBlockProperties({ content: port.host, semantics: port.host });
  });
  const target = h.doc.querySelector('aside');
  let size = 13,
    changed;
  const snapshot = { ...saved, type: types.text, blockPropertiesEnabled: true, segments: [] };
  const close = views.mountRetrieved(snapshot, target, {
    occurrence: {
      id: 'proof',
      properties: () => [{ id: 'size', type: types.fontSize, value: size }],
      subscribe(notify) {
        changed = notify;
        return () => {
          changed = undefined;
        };
      },
    },
  });
  h.drain();
  assert.equal(target.style.fontSize, '13px');
  const inspected = [];
  first.port.frame.enqueue('measure', {}, () => {
    size = 21;
    changed();
    inspected.push(target.style.fontSize);
  });
  h.advance();
  assert.deepEqual(inspected, ['13px']);
  h.drain();
  assert.equal(target.style.fontSize, '21px');
  assert.deepEqual(phases, [
    ['idle', 13],
    ['layout', 21],
  ]);
  close();
  first.close();
});

test('the final stroke releases its measured gutter while a coincident raw consumer stays mounted', (t) => {
  const h = makeHost(t),
    env = createRenderingEnvironments();
  const a = mountSaved(h, env, 'main', { render() {} });
  a.port.surface.style.fontSize = '12px';
  a.port.surface.style.lineHeight = '12px';
  const raw = a.port.requestFragments(a.port.frame, { start: 0, end: 2 });
  h.drain();
  assert.equal(a.port.metrics().gutterWrites, 1);
  assert.match(a.port.surface.style.lineHeight, /calc/);
  a.withdraw();
  h.drain();
  assert.equal(a.port.metrics().gutterWrites, 2);
  assert.equal(a.port.surface.style.lineHeight, '12px');
  assert.equal(raw.read().status, 'exact');
  a.close();
});

test('independently registered ink renderer retires before pending paint and remounts on the same Segment', t => {
  const host = makeHost(t), environments = createRenderingEnvironments();
  let registrations = 0, withdrawals = 0, currentSetter;
  const renderer = {
    render(slice, drawing) {
      drawing.ink('stroke', 'M0 0h2', 'red', set => {
        registrations++;
        currentSetter = set;
        set(true);
        return () => { withdrawals++; };
      });
    },
  };
  const pending = mountSaved(host, environments, 'main', renderer);
  assert.ok(host.handles.size);
  pending.close();
  host.drain();
  assert.equal(registrations, 0);
  const mounted = mountSaved(host, environments, 'main', renderer);
  host.drain();
  assert.equal(registrations, 1);
  assert.ok(host.doc.querySelector('g.ink-emphasised'));
  const retiredSetter = currentSetter;
  mounted.close();
  const next = mountSaved(host, environments, 'main', renderer);
  host.drain();
  retiredSetter(false);
  assert.equal(registrations, 2);
  assert.equal(withdrawals, 1);
  assert.ok(host.doc.querySelector('g.ink-emphasised'));
  next.close();
  assert.equal(withdrawals, 2);
});


test('throwing independent ink withdrawal leaves no SVG and permits sibling cleanup', t => {
  const host = makeHost(t), environments = createRenderingEnvironments();
  const releases = [], reports = [];
  t.mock.method(console, 'error', (message, reason) => {
    reports.push(reason.message);
    throw Error('diagnostic failed');
  });
  const renderer = {
    render(slice, drawing) {
      drawing.ink('stroke', 'M0 0h2', 'red', set => {
        set(true);
        return () => {
          releases.push(slice.segment.id);
          if (releases.length === 1) throw Error('withdrawal failed');
        };
      });
    },
  };
  const first = saved.segments[0];
  const source = { ...saved, segments: [
    first,
    { ...first, segment: { ...first.segment, id: 'peer' } },
  ] };
  const mounted = mountSaved(host, environments, 'main', renderer, source);
  host.drain();
  const groups = [...host.doc.querySelectorAll('g.ink-emphasised')];
  assert.equal(groups.length, 2);
  mounted.withdraw();
  host.drain();
  assert.deepEqual(new Set(releases), new Set(['s', 'peer']));
  assert.deepEqual(reports, ['withdrawal failed']);
  for (const group of groups) {
    assert.equal(group.isConnected, false);
    assert.equal(group.children.length, 0);
  }
  mounted.close();
  assert.equal(releases.length, 2);
});
