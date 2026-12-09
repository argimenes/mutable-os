/** Drive a deterministic occurrence frame queue with real DOM Range boundary storage and a
 * controlled layout oracle. Chromium separately qualifies actual shaped rectangles.
 *
 * Glossary
 * [Fragment](../../ontology/glossary.md#term-fragment) — one line's local measured range rectangle.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — independent cache and frame lifetime.
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — demand visits and native reads as unrelated ranges increase.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { createFrameCoordinator } from '../html/frame-coordinator.ts';
import { createOccurrenceGeometry } from '../html/occurrence-geometry.ts';

function makeHost(frame, failed) {
  const dom = new JSDOM('<article><div></div><svg></svg></article>');
  const view = dom.window,
    doc = view.document,
    surface = doc.querySelector('div'),
    overlay = doc.querySelector('svg');
  const text = doc.createTextNode('a'.repeat(6000));
  surface.append(text);
  surface.style.fontSize = '10px';
  surface.style.lineHeight = '20px';
  const state = { width: 40, translate: 0, scale: 1, top: 0 };
  const frames = new Map();
  let next = 0,
    reads = 0,
    browserObserver;
  view.requestAnimationFrame = (receive) => {
    frames.set(++next, receive);
    return next;
  };
  view.cancelAnimationFrame = (id) => frames.delete(id);
  view.ResizeObserver = class {
    constructor(receive) {
      browserObserver = receive;
    }
    observe() {}
    disconnect() {
      browserObserver = undefined;
    }
  };
  overlay.getScreenCTM = () => ({
    a: state.scale,
    d: state.scale,
    b: 0,
    c: 0,
    e: state.translate,
    f: state.top,
  });
  view.Range.prototype.getClientRects = function () {
    reads++;
    const rects = [];
    const width = state.width;
    for (let u = this.startOffset; u <= this.endOffset; ) {
      const line = Math.floor(u / width),
        next = Math.min(this.endOffset, (line + 1) * width);
      rects.push(
        new view.DOMRect(
          state.translate + (u % width) * state.scale,
          state.top + line * 14 * state.scale,
          (next - u) * state.scale,
          10 * state.scale,
        ),
      );
      if (next === this.endOffset) break;
      u = next;
    }
    return rects;
  };
  const published = [];
  let prepare = () => {},
    measured = () => {},
    present = () => {};
  const geometry = createOccurrenceGeometry({
    frame,
    failed,
    surface,
    overlay,
    projection: { length: () => text.length, boundaryAt: (offset) => ({ node: text, offset }) },
    prepare: () => prepare(),
    measured: (keys, generation) => measured(keys, generation),
    present: (keys, generation) => {
      published.push({ keys, generation });
      present(keys, generation);
    },
  });
  function flush() {
    const batch = [...frames.values()];
    frames.clear();
    for (const fn of batch) fn();
  }
  return {
    geometry,
    state,
    frames,
    flush,
    published,
    get reads() {
      return reads;
    },
    setPrepare: (fn) => {
      prepare = fn;
    },
    setMeasured: (fn) => {
      measured = fn;
    },
    setPresent: (fn) => {
      present = fn;
    },
    widthChange(width) {
      state.width = width;
      browserObserver([{ target: surface, contentRect: { width } }]);
    },
    close() {
      geometry.dispose();
      dom.window.close();
    },
  };
}
const span = (start, end) => () => ({ start, end });

test('coalesced frame shares coincident ranges, stable lanes and paint-only snapshots', () => {
  const h = makeHost(),
    g = h.geometry;
  try {
    g.stage('left', span(1, 9));
    g.stage('same', span(1, 9));
    g.stage('adjacent', span(9, 13));
    g.invalidateText(4);
    g.invalidateLayout();
    g.requestFrame();
    assert.equal(h.frames.size, 1);
    assert.equal(g.read('same').status, 'pending');
    h.flush();
    assert.equal(g.work().measurementPasses, 1);
    assert.equal(g.work().cacheMisses, 2);
    assert.deepEqual(
      ['left', 'same', 'adjacent'].map((k) => g.read(k).fragments[0].lane),
      [0, 1, 0],
    );
    const reads = h.reads;
    g.invalidateOverlay('same');
    h.flush();
    assert.equal(h.reads, reads);
    g.remove('left');
    g.stage('new', span(2, 6));
    h.flush();
    assert.deepEqual(
      ['same', 'new'].map((k) => g.read(k).fragments[0].lane),
      [1, 0],
    );
    g.invalidateLayout();
    assert.equal(g.read('same').status, 'pending');
    h.flush();
    const before = g.work();
    h.state.translate = 71;
    h.state.scale = 2;
    h.state.top = 20;
    assert.equal(g.read('same').fragments[0].x, 1);
    assert.equal(g.work().layoutReads, before.layoutReads);
    const caret = g.caretViewportRect(10);
    assert.equal(caret.x, 91);
    assert.equal(caret.top, 20);
    h.state.translate = 100;
    assert.equal(g.caretViewportRect(10).x, 120);
  } finally {
    h.close();
  }
});

test('damaged suffix visits the same demanded intervals as the unrelated measured prefix grows', () => {
  const observations = [];
  for (const prefix of [0, 180]) {
    const h = makeHost(),
      g = h.geometry;
    try {
      for (let i = 0; i < prefix; i++) g.stage('prior' + i, span(i * 3, i * 3 + 1));
      g.stage('affected', span(3020, 3024));
      h.flush();
      const prior = g.work();
      g.invalidateText(3000);
      g.invalidateText(3200);
      h.flush();
      const now = g.work();
      observations.push([
        now.demandVisits - prior.demandVisits,
        now.cacheMisses - prior.cacheMisses,
        h.frames.size,
      ]);
    } finally {
      h.close();
    }
  }
  assert.deepEqual(observations, [
    [1, 1, 0],
    [1, 1, 0],
  ]);
});

test('damage during publication schedules a fresh generation and disposal cancels queued work', () => {
  const h = makeHost(),
    g = h.geometry;
  try {
    let once = false;
    h.setPresent(() => {
      if (once) return;
      once = true;
      g.invalidateLayout();
      assert.equal(g.read('s').status, 'pending');
      h.state.width = 3;
    });
    g.stage('s', span(1, 8));
    h.flush();
    assert.equal(h.frames.size, 1);
    h.flush();
    assert.equal(g.read('s').fragments.length, 3);
    assert.equal(h.frames.size, 0);
    h.setPrepare(() => {
      g.stage('staged', span(20, 24));
      g.invalidateOverlay('s');
    });
    g.requestFrame();
    h.flush();
    assert.equal(h.frames.size, 0);
    assert.equal(g.read('staged').status, 'exact');
    g.invalidateLayout();
    const reads = h.reads;
    g.dispose();
    h.flush();
    assert.equal(h.reads, reads);
    assert.equal(g.read('s').status, 'unavailable');
  } finally {
    h.close();
  }
});

test('overflow retains actual assignments and lane growth converges in two frames', () => {
  const h = makeHost(),
    g = h.geometry;
  try {
    for (let i = 0; i < 7; i++) g.stage('coincident' + i, span(1, 6));
    h.flush();
    assert.equal(h.frames.size, 1);
    h.flush();
    assert.equal(h.frames.size, 0);
    const boxes = Array.from({ length: 7 }, (_, i) => g.read('coincident' + i).fragments[0]);
    assert.deepEqual(
      boxes.map((b) => b.lane),
      [0, 1, 2, 3, 4, 5, 6],
    );
    assert.equal(boxes[4].overflow, true);
    assert.equal(boxes[3].overflow, false);
    assert.equal(boxes[6].laneY, boxes[3].laneY);
    assert.equal(g.work().gutterWrites, 1);
    assert.equal(g.work().measurementPasses, 2);
  } finally {
    h.close();
  }
});

test('scalar-only rebasing advances the published generation while equal rectangles retain their lane', () => {
  const h = makeHost(),
    g = h.geometry;
  let scalar = 2;
  try {
    g.stage('mark', () => ({ start: 3, end: 7, sourceStart: scalar, sourceEnd: scalar + 4 }));
    g.stage('prefix', span(0, 1));
    h.flush();
    const before = g.read('mark'),
      claims = g.work().laneClaims;
    scalar++;
    g.invalidateText(3);
    h.flush();
    assert.ok(g.read('mark').generation > before.generation);
    assert.strictEqual(g.read('mark').fragments, before.fragments);
    assert.deepEqual(h.published.at(-1).keys, ['mark']);
    assert.equal(g.work().laneClaims, claims);
  } finally {
    h.close();
  }
});

test('withdrawing an earlier measured demand inside a later read never publishes its retired snapshot', () => {
  const h = makeHost(),
    g = h.geometry;
  let withdraw = true;
  try {
    g.stage('removed', span(2, 5));
    g.stage('survivor', () => {
      if (withdraw) {
        withdraw = false;
        assert.equal(g.read('removed').status, 'pending');
        g.remove('removed');
      }
      return { start: 4, end: 9 };
    });
    h.flush();
    assert.equal(g.read('removed').status, 'unavailable');
    assert.deepEqual(h.published, []);
    h.flush();
    assert.deepEqual(h.published.at(-1).keys, ['survivor']);
    assert.equal(g.read('survivor').fragments[0].lane, 0);
  } finally {
    h.close();
  }
});

/** Several geometry scopes share the test clock; only its owner advances native frames. */
function makeSharedFrame() {
  const pending = new Map();
  let sequence = 0;
  const coordinator = createFrameCoordinator({
    request(callback) {
      pending.set(++sequence, callback);
      return sequence;
    },
    cancel(id) {
      pending.delete(id);
    },
  });
  return {
    coordinator,
    pending,
    flush() {
      const batch = [...pending.values()];
      pending.clear();
      for (const callback of batch) callback();
    },
  };
}

test('two occurrences perform all layout before native measure and paint, with targeted synchronous reconciliation', () => {
  const { coordinator, pending, flush } = makeSharedFrame();
  const scope = coordinator.scope(),
    a = makeHost(scope),
    b = makeHost(scope);
  const trace = [];
  try {
    for (const [name, h] of [
      ['a', a],
      ['b', b],
    ]) {
      h.setPrepare(() => trace.push(name + ':layout:' + scope.phase()));
      h.geometry.stage('s', () => {
        trace.push(name + ':measure:' + scope.phase());
        return { start: 2, end: 3 };
      });
      h.setPresent(() => {
        trace.push(name + ':paint:' + scope.phase());
        assert.equal(h.geometry.caretViewportRect(2), undefined);
      });
    }
    assert.equal(pending.size, 1);
    assert.ok(a.geometry.caretViewportRect(3));
    assert.deepEqual(trace, ['a:layout:layout']);
    assert.equal(b.reads, 0);
    flush();
    assert.deepEqual(trace, [
      'a:layout:layout',
      'b:layout:layout',
      'a:measure:measure',
      'b:measure:measure',
      'a:paint:paint',
      'b:paint:paint',
    ]);
    assert.equal(pending.size, 0);
  } finally {
    a.close();
    b.close();
    scope.dispose();
  }
});

test('a failed preparation or measurement invalidates dependent geometry and leaves a peer paintable', () => {
  const { coordinator, pending, flush } = makeSharedFrame();
  const scope = coordinator.scope(),
    errors = [],
    a = makeHost(scope, (e) => errors.push(e.message)),
    b = makeHost(scope);
  try {
    a.setPrepare(() => {
      throw Error('layout');
    });
    a.geometry.stage('a', span(2, 4));
    b.geometry.stage('b', span(5, 7));
    flush();
    assert.deepEqual(errors, ['layout']);
    assert.equal(a.geometry.read('a').status, 'unavailable');
    assert.equal(b.geometry.read('b').status, 'exact');
    assert.equal(pending.size, 0);
    a.setPrepare(() => {});
    a.geometry.stage('a', () => {
      throw Error('read');
    });
    flush();
    assert.deepEqual(errors, ['layout', 'read']);
    assert.equal(pending.size, 0);
    a.geometry.stage('a', span(4, 5));
    flush();
    assert.equal(a.geometry.read('a').status, 'exact');
    assert.equal(a.published.length, 1);
    assert.equal(b.published.length, 1);
  } finally {
    a.close();
    b.close();
    scope.dispose();
  }
});

test('coincident demands added in a later cadence still reserve their new lane depth on a full geometry cache hit', () => {
  const h = makeHost(),
    g = h.geometry;
  try {
    g.stage('initial', span(2, 7));
    h.flush();
    assert.equal(h.frames.size, 0);
    const before = g.work();
    for (let i = 0; i < 4; i++) g.stage('peer' + i, span(2, 7));
    h.flush();
    assert.equal(g.work().measurementPasses, before.measurementPasses);
    assert.equal(h.frames.size, 1);
    h.flush();
    assert.equal(h.frames.size, 0);
    assert.equal(g.work().gutterWrites, 1);
  } finally {
    h.close();
  }
});

test('a peer measure invalidating an installed span withholds stale paint and publishes the next coherent generation', () => {
  const { coordinator, pending, flush } = makeSharedFrame();
  const scope = coordinator.scope(),
    a = makeHost(scope),
    b = makeHost(scope);
  const observed = [];
  let end = 3,
    invalidate = true;
  try {
    a.setMeasured((keys, generation) => {
      assert.equal(scope.phase(), 'measure');
      assert.equal(a.geometry.read('s').status, 'exact');
      observed.push(generation);
    });
    a.geometry.stage('s', () => ({ start: 1, end }));
    b.geometry.stage('peer', () => {
      if (invalidate) {
        invalidate = false;
        end = 5;
        a.geometry.invalidateText(0);
      }
      return { start: 1, end: 3 };
    });
    flush();
    assert.equal(observed.length, 1);
    assert.deepEqual(a.published, []);
    assert.equal(a.geometry.read('s').status, 'pending');
    assert.equal(b.published.length, 1);
    flush();
    assert.ok(observed[1] > observed[0]);
    assert.equal(a.published[0].generation, observed[1]);
    assert.equal(pending.size, 0);
  } finally {
    a.close();
    b.close();
    scope.dispose();
  }
});

test('a deferred paint key republishes exact coverage when its remeasurement compares equal', () => {
  const { coordinator, pending, flush } = makeSharedFrame();
  const scope = coordinator.scope(),
    a = makeHost(scope),
    b = makeHost(scope);
  const states = [];
  try {
    a.setMeasured((keys, generation) => states.push([a.geometry.read('s').status, generation]));
    a.geometry.stage('s', span(2, 4));
    b.geometry.stage('peer', () => {
      a.geometry.invalidateText(0);
      assert.equal(a.geometry.read('s').status, 'pending');
      return { start: 2, end: 4 };
    });
    flush();
    assert.equal(a.published.length, 0);
    flush();
    assert.deepEqual(states, [
      ['exact', 1],
      ['exact', 1],
    ]);
    assert.equal(a.published.length, 1);
    assert.equal(pending.size, 0);
  } finally {
    a.close();
    b.close();
    scope.dispose();
  }
});
