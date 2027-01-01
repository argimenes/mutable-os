/** Q1 · One real authoring history, two native Editions. Control observer order
 * separately from browser dimensions, which belong to Q2.
 * Glossary. [Segment](../../ontology/glossary.md#term-segment) is one identified placement.
 * [Viewport](../../ontology/glossary.md#term-viewport) owns one virtualised role. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { fixture } from '../qualification/concertina/browser.mjs';
import { createRenderingEnvironments } from '../html.ts';
import { mountBlockViewport } from '../html/block-viewport.ts';
import { mountEditionOccurrence, editionPorts } from '../extensions/edition.mts';
import { borrowContextOffer } from '../desktop/capabilities.mts';

/** Record real registrations. An already captured delivery can run after disconnect. */
const observers = new Set();
class ControlledResize {
  targets = new Set();
  constructor(receive) {
    this.receive = receive;
    observers.add(this);
  }
  observe(el) {
    this.targets.add(el);
  }
  unobserve(el) {
    this.targets.delete(el);
  }
  disconnect() {
    this.targets.clear();
  }
}
function delivery(target, height) {
  const source = [...observers].filter((observer) => observer.targets.has(target));
  assert.equal(source.length, 1);
  return () => source[0].receive([{ target, borderBoxSize: [{ blockSize: height }] }]);
}

/** Drive stock demand with a measured neighbour and inspect its leading spacer.
 * At top 1000 both measured children are absent, so the gap exposes their sum. */
function verifyRowRestoration(refs) {
  const scroll = document.createElement('div');
  document.body.append(scroll);
  Object.defineProperty(scroll, 'clientHeight', { value: 130 });
  const frames = new Map();
  const frame = {
    enqueue(phase, key, run) {
      frames.set(key, run);
    },
  };
  function settle() {
    for (let i = 0; frames.size && i < 20; i++) {
      const work = [...frames.values()];
      frames.clear();
      work.forEach((run) => run());
    }
    assert.equal(frames.size, 0);
  }
  const viewport = mountBlockViewport({
    host: scroll,
    scroll,
    frame,
    mountChild(ref, flow, before) {
      const element = document.createElement('div');
      flow.insertBefore(element, before);
      return { element, releaseOccurrence() {} };
    },
  });
  viewport.setChildren(refs);
  const flow = scroll.firstElementChild;
  flow.getBoundingClientRect = () => ({ top: -scroll.scrollTop });
  settle();
  const [row, neighbour] = flow.children;
  const lateNormal = delivery(row, 300);
  lateNormal();
  delivery(neighbour, 202)();
  settle();
  const claim = viewport.beginTransientExtent(refs[0], assert.fail);
  const compressed = delivery(row, 67);
  compressed();
  settle();
  claim.invalidateOrdinary();
  const stale = delivery(row, 70);
  stale();
  claim.release();
  delivery(row, 420)();
  settle();
  lateNormal();
  compressed();
  stale();
  settle();
  function moveTo(top) {
    scroll.scrollTop = top;
    scroll.dispatchEvent(new window.Event('scroll'));
    settle();
  }
  moveTo(1100);
  assert.ok(!row.isConnected);
  assert.equal(flow.firstElementChild.style.height, '622px');
  viewport.setChildren(refs);
  settle();
  assert.equal(flow.firstElementChild.style.height, '622px');
  moveTo(0);
  const replacement = flow.firstElementChild;
  assert.notEqual(replacement, row);
  const next = viewport.beginTransientExtent(refs[0], assert.fail);
  delivery(replacement, 50)();
  settle();
  next.invalidateOrdinary();
  next.release();
  const lateRestoration = delivery(replacement, 410);
  moveTo(1100);
  assert.equal(flow.firstElementChild.style.height, '246px');
  moveTo(0);
  delivery(flow.firstElementChild, 420)();
  lateRestoration();
  settle();
  moveTo(1100);
  assert.equal(flow.firstElementChild.style.height, '622px');
  viewport.close();
  console.log(
    'R1 ordinary 300, transient 67, restored 420, provisional 44, neighbour 202. Stale deliveries rejected.',
  );
}

test('live union, editable Page and lossless withdrawal', async (t) => {
  const { window: w } = new JSDOM('<main></main><aside></aside>', {
    pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
  });
  t.after(() => w.close());
  w.AbortSignal.any ??= (signals) => {
    const c = new w.AbortController();
    for (const s of signals)
      if (s.aborted) c.abort();
      else s.addEventListener('abort', () => c.abort(), { once: true });
    return c.signal;
  };
  w.ResizeObserver = ControlledResize;
  for (const key of [
    'AbortController',
    'AbortSignal',
    'Node',
    'HTMLElement',
    'HTMLButtonElement',
    'HTMLInputElement',
    'document',
    'window',
    'ResizeObserver',
    'Option',
    'Range',
    'DOMRect',
    'MutationObserver',
  ])
    globalThis[key] = w[key];
  Object.assign(globalThis, {
    CSS: { highlights: new Map() },
    Highlight: Set,
    getComputedStyle: w.getComputedStyle.bind(w),
  });
  const { l, registry, first, second, skip, keep, long, page, end, a, b } = await fixture(null, true);
  t.after(() => l.close({ discard: true }));
  const signal = new AbortController();
  // Count native root and Page child enumerations, excluding fixture setup.
  const calls = new Map();
  const lease = Object.create(l, {
    targets: {
      value(ref, role) {
        calls.set(ref.id, (calls.get(ref.id) ?? 0) + 1);
        return l.targets(ref, role);
      },
    },
  });
  const mount = (host) =>
    mountEditionOccurrence(lease, host, { registry, environment: createRenderingEnvironments() });
  const edition = mount(document.querySelector('main')),
    peer = mount(document.querySelector('body > aside'));
  t.after(() => {
    signal.abort();
    peer.close();
    edition.close();
  });
  const borrow = (view) =>
    borrowContextOffer(view.capabilities.get(editionPorts.mentions.key), signal.signal);
  const source = borrow(edition);
  const rows = [];
  const groups = source.observe((keys) => rows.push(...keys), signal.signal);
  const state = () => [l.revision, l.dirty, l.work().transactions];
  const clean = state();
  console.log(
    'Native membership',
    [...groups.values()].map((g) => [g.size, [...g.values()].flat().length]),
  );
  assert.equal(groups.get(a).size, 5);
  assert.equal([...groups.get(a).values()].flat().length, 6);
  const focus = () => edition.surfaceFor(first.id).restore(0, 0);
  focus();
  let status,
    reports = 0;
  const reader = source.concertina(
    signal.signal,
    (result) => {
      status = result;
      reports++;
    },
    assert.fail,
  );
  const remote = borrow(peer);
  remote.observe(() => {}, signal.signal);
  const foreign = remote.concertina(signal.signal, () => {}, assert.fail);
  assert.equal(reader.toggle(foreign.row(a)), false);
  const toggle = (key) => reader.toggle(reader.row(key));
  const folded = (ref) =>
    Array.from(document.querySelectorAll('main [data-concertina-fold]')).some(
      (host) => host.dataset.block === ref.id,
    );
  toggle([...groups.keys()].find((key) => key !== a && key !== b));
  assert.equal(status.locations, 0);
  assert.equal(status.selected.length, 1);
  reader.full();
  toggle(a);
  assert.deepEqual([status.locations, status.outside], [5, 1]);
  console.log('A', status.message, 'folds', folded(skip), folded(keep), folded(second));
  assert.ok(folded(skip) && !folded(keep) && folded(second));
  assert.equal(document.querySelectorAll('body > aside [data-concertina-fold]').length, 0);
  toggle(b);
  assert.equal(status.locations, 6);
  const expected = l.semantics
    .properties('legacy/entity-reference@1')
    .flatMap((p) => p.segments)
    .filter((s) => [first.id, second.id, long.id].includes(s.block))
    .sort(
      (x, y) =>
        [first.id, second.id, long.id].indexOf(x.block) - [first.id, second.id, long.id].indexOf(y.block) ||
        (x.anchor.at ?? x.anchor.start) - (y.anchor.at ?? y.anchor.start) ||
        x.id - y.id,
    );
  for (const [i, s] of expected.entries()) {
    if (i) reader.step(1);
    assert.equal(status.current.segment, s.id);
    assert.deepEqual({ ...status.current.anchor }, { ...s.anchor });
  }
  toggle(a);
  assert.equal(status.locations, 1);
  assert.equal(status.current.block, second.id);
  toggle(a);
  toggle(b);
  assert.deepEqual(state(), clean);
  while (status.ordinal < status.locations) reader.step(1);
  const before = status.current.anchor.start;
  const unchanged = peer.surfaceFor(second.id).element;
  let unrelatedReads = 0;
  const bounds = unchanged.getBoundingClientRect.bind(unchanged);
  unchanged.getBoundingClientRect = () => {
    unrelatedReads++;
    return bounds();
  };
  calls.clear();
  rows.length = 0;
  l.editor(long).dispatch({ kind: 'replace', start: 0, end: 0, text: 'X' }, l.revision);
  assert.equal(status.current.anchor.start, before + 1);
  assert.deepEqual(rows, []);
  const firstLink = l.semantics
    .properties('legacy/entity-reference@1')
    .find((p) => p.segments[0].block === first.id);
  l.semantics.dispatch({ kind: 'removeProperty', property: firstLink.id }, l.revision);
  assert.deepEqual(rows, [a]);
  assert.equal(groups.get(a).size, 4);
  assert.equal(status.locations, 4);
  assert.equal(calls.get(l.root.id) ?? 0, 0);
  assert.equal(calls.get(page.id) ?? 0, 0);
  assert.deepEqual(state(), [clean[0] + 2, true, clean[2] + 2]);
  assert.equal(unrelatedReads, 0);
  console.log(
    'Rebase and removal: zero extra root/Page walks or unrelated synchronous peer reads, changed rows',
    rows.length,
  );
  signal.abort();
  const stopped = reports;
  await new Promise((resolve) => w.requestAnimationFrame(() => w.requestAnimationFrame(resolve)));
  assert.equal(reports, stopped);
  assert.equal(document.querySelectorAll('[data-concertina-fold]').length, 0);
  verifyRowRestoration([page, end, first]);
});
