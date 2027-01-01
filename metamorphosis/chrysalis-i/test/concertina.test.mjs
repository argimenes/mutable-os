/** Q1 · One real authoring history, two native Editions. Control observer order
 * separately from browser dimensions, which belong to Q2.
 * Glossary. [Segment](../../ontology/glossary.md#term-segment) is one identified placement.
 * [Viewport](../../ontology/glossary.md#term-viewport) owns one virtualised role. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { inkInsert, inkCreateTypes } from '../extensions/ink-repertoire-commands.mts';
import { commandKey } from '../application/index.mjs';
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
  // Coexisting temporary native demand and a cue must not poison either estimate.
  moveTo(0);
  let temporary = true;
  const rows = viewport.beginTransientRows({
    mode: (ref) =>
      !temporary ? 'ordinary' : ref === refs[0] ? 'temporary' : ref === refs[1] ? 'cue' : 'ordinary',
    mountCue(ref, host) {
      host.textContent = 'Expand';
      return () => host.replaceChildren();
    },
    onReading() {},
    onLoss: assert.fail,
  });
  rows.change(refs.slice(0, 2));
  settle();
  assert.equal(viewport.beginTransientExtent(refs[0], assert.fail), undefined);
  const [native, cue] = flow.children;
  assert.equal(cue.textContent, 'Expand');
  const staleCue = delivery(cue, 28),
    staleBand = delivery(native, 82);
  staleCue();
  staleBand();
  settle();
  rows.invalidateOrdinary(refs[1]);
  moveTo(1100);
  assert.equal(flow.firstElementChild.style.height, '110px');
  temporary = false;
  rows.change(refs.slice(0, 2));
  moveTo(0);
  // At the top a 420px restored first row can place its neighbour outside
  // overscan. Request the actual child before delivering a native size.
  viewport.reveal(refs[1]);
  delivery(flow.children[0], 430)();
  delivery(flow.children[1], 225)();
  settle();
  staleCue();
  staleBand();
  settle();
  rows.release();
  settle();
  moveTo(1100);
  assert.equal(flow.firstElementChild.style.height, '655px');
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
  const {
    l,
    registry,
    first,
    second,
    skip,
    keep,
    long,
    page,
    end,
    a,
    b,
    last,
    leo,
    cell,
    note,
    tabHit,
    tabText,
    glossText,
  } = await fixture(null, true);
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
  toggle([...groups.keys()].find((key) => key !== a && key !== b && key !== leo));
  console.log('Cold outside-only', status.message);
  assert.equal(status.locations, 1);
  assert.equal(status.current.block, last.id);
  reader.step(1);
  assert.equal(status.ordinal, 1);
  assert.equal(status.selected.length, 1);
  reader.full();
  toggle(a);
  assert.equal(status.locations, 6);
  console.log('A', status.message, 'folds', folded(skip), folded(keep), folded(second));
  assert.ok(folded(skip) && !folded(keep) && folded(second));
  assert.equal(document.querySelectorAll('body > aside [data-concertina-fold]').length, 0);
  toggle(b);
  assert.equal(status.locations, 7);
  const expected = l.semantics
    .properties('legacy/entity-reference@1')
    .flatMap((p) => p.segments)
    .filter(
      (s) =>
        [first.id, second.id, long.id, last.id].includes(s.block) &&
        [a, b].includes(l.semantics.segment(s.id).header.value),
    )
    .sort(
      (x, y) =>
        [first.id, second.id, long.id, last.id].indexOf(x.block) -
          [first.id, second.id, long.id, last.id].indexOf(y.block) ||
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
  assert.equal(status.current.block, long.id); // successor of removed B
  reader.step(-1);
  assert.equal(status.current.block, first.id);
  reader.step(-1);
  assert.equal(status.current.block, last.id);
  reader.step(1);
  assert.equal(status.current.block, first.id);
  for (let n = 0; n < 6 && status.current.block !== long.id; n++) reader.step(1);
  assert.equal(status.current.block, long.id);
  reader.step(1);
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
  assert.equal(status.locations, 5);
  assert.equal(calls.get(l.root.id) ?? 0, 0);
  assert.equal(calls.get(page.id) ?? 0, 0);
  assert.deepEqual(state(), [clean[0] + 2, true, clean[2] + 2]);
  assert.equal(unrelatedReads, 0);
  console.log(
    'Rebase and removal: zero extra root/Page walks or unrelated synchronous peer reads, changed rows',
    rows.length,
  );
  // A last-reference removal revokes only that key, including through Undo.
  toggle(b);
  const link = l.semantics.properties('legacy/entity-reference@1').find((p) => p.value === b);
  l.semantics.dispatch({ kind: 'removeProperty', property: link.id }, l.revision);
  assert.deepEqual([...status.selected], [a]);
  l.dispatch(l.root, commandKey('undo'), {}, { epoch: l.epoch, revision: l.revision });
  assert.ok(reader.row(b));
  assert.deepEqual([...status.selected], [a]);
  const prior = status.current.segment;
  l.semantics.dispatch(
    {
      kind: 'createProperty',
      type: 'legacy/entity-reference@1',
      value: a,
      owner: { kind: 'document' },
      segments: [{ block: first.id, anchor: { kind: 'range', start: 0, end: 3 } }],
    },
    l.revision,
  );
  assert.equal(status.locations, 6);
  assert.equal(status.current.segment, prior);
  reader.full();
  toggle(leo);
  assert.equal(status.current.block, cell.id);
  reader.step(1);
  assert.equal(status.current.block, note.id);
  const section = edition.surfaceFor(tabText.id).element;
  section.dispatchEvent(new w.Event('compositionstart', { bubbles: true }));
  reader.step(1);
  assert.equal(status.ordinal, 2);
  assert.ok(status.deferred);
  section.dispatchEvent(new w.Event('compositionend', { bubbles: true }));
  reader.retry();
  assert.equal(status.current.block, tabHit.id);
  reader.step(1);
  assert.equal(status.current.block, glossText.id);
  const glossStart = status.current.anchor.start;
  l.editor(glossText).dispatch({ kind: 'replace', start: 0, end: 0, text: 'X' }, l.revision);
  assert.equal(status.current.anchor.start, glossStart + 1);
  assert.equal(document.querySelectorAll('body > aside [data-concertina-gloss]').length, 0);
  reader.step(1);
  assert.equal(status.current.block, cell.id);
  console.log('L1–L3, grid, Note, deferred Tab and resident Gloss passed');
  signal.abort();
  const stopped = reports;
  await new Promise((resolve) => w.requestAnimationFrame(() => w.requestAnimationFrame(resolve)));
  assert.equal(reports, stopped);
  assert.equal(document.querySelectorAll('[data-concertina-fold]').length, 0);
  verifyRowRestoration([page, end, first]);
  const flat = await fixture(null, false, true);
  const host = document.createElement('article');
  document.body.append(host);
  const simple = mountEditionOccurrence(flat.l, host, {
    registry: flat.registry,
    environment: createRenderingEnvironments(),
  });
  const life = new AbortController();
  t.after(() => {
    life.abort();
    simple.close();
    flat.l.close({ discard: true });
  });
  const list = borrowContextOffer(simple.capabilities.get(editionPorts.mentions.key), life.signal);
  list.observe(() => {}, life.signal);
  const cursor = list.concertina(
    life.signal,
    (s) => {
      status = s;
    },
    assert.fail,
  );
  cursor.toggle(cursor.row(a));
  assert.equal(status.hasPages, false);
  assert.equal(status.locations, 2);
  assert.ok(host.querySelectorAll('[data-concertina-fold]').length >= 2);
  cursor.step(-1);
  assert.equal(status.current.block, flat.two.id);
  // First Page changes the reduction boundary, not the existing reader.
  const changeScope = (command, args) =>
    flat.l.dispatch(flat.l.root, command, args, { epoch: flat.l.epoch, revision: flat.l.revision });
  changeScope(inkInsert, { type: inkCreateTypes.Page });
  await Promise.resolve();
  assert.equal(status.hasPages, true);
  assert.equal(status.current.block, flat.two.id);
  assert.equal(host.querySelectorAll('[data-concertina-fold]').length, 1);
  changeScope(commandKey('undo'), {});
  await Promise.resolve();
  assert.equal(status.hasPages, false);
  assert.equal(status.current.block, flat.two.id);
  assert.ok(host.querySelectorAll('[data-concertina-fold]').length >= 2);
  console.log('Pageless → mixed → pageless preserved the direct and nested hits');
  cursor.full();
  assert.equal(host.querySelectorAll('[data-concertina-fold]').length, 0);
});
