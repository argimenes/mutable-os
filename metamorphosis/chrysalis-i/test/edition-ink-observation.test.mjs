/** Exercise the edition provider with real drawing ownership. The adversarial DOM hook
 * runs synchronously at the presentation write so a nested refresh can overtake it.
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted edition.
 * [Registration](../../ontology/glossary.md#term-registration) — one observer enrolment.
 * [Property](../../ontology/glossary.md#term-property) — annotation whose ID groups drawings.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { createInkEmphasis, installEditionInk } from '../extensions/edition-ink.mjs';
import { editionProperties } from '../media/vocabulary.mjs';
import { createOwnedDrawing } from '../html/owned-drawing.ts';
import { editionCapabilities } from '../extensions/edition-context.mts';
import { editionPorts } from '../extensions/edition-ports.mts';
import { borrowContextOffer } from '../desktop/capabilities.mts';

test('duplicate receiver registrations each replay and withdraw independently', () => {
  const ink = createInkEmphasis(), levels = [], owner = Symbol();
  const receive = level => levels.push(level);
  const old = ink.observe(7, receive), peer = ink.observe(7, receive);
  ink.request(owner, [7]);
  old();
  old();
  ink.request(owner);
  peer();
  assert.deepEqual(levels, [false, false, true, true, false]);
});

test('last-listener withdrawal and stale revokers preserve a successor on the same Property', () => {
  const ink = createInkEmphasis(), levels = [], owner = Symbol();
  const old = ink.observe(7, () => {});
  old();
  ink.observe(7, value => levels.push(value));
  old();
  ink.request(owner, [7]);
  assert.deepEqual(levels, [false, true]);
});

test('joining an active Property and reentrant registration sample immediately and once', () => {
  const ink = createInkEmphasis(), owner = Symbol(), joined = [];
  ink.observe(7, level => {
    if (level) ink.observe(7, current => joined.push(current));
  });
  ink.request(owner, [7]);
  assert.deepEqual(joined, [true]);
  ink.request(owner, [7]);
  assert.deepEqual(joined, [true]);
  ink.request(owner);
  assert.deepEqual(joined, [true, false]);
});

test('borrow withdrawal refreshes a live drawing but edition abort suppresses cleanup callbacks', () => {
  for (const retireMount of [false, true]) {
    const mount = new AbortController(), borrow = new AbortController();
    const ink = createInkEmphasis(mount.signal), levels = [];
    const offers = editionCapabilities({ resonance: false, signal: mount.signal, emphasise: ink.request });
    const reader = borrowContextOffer(offers.get(editionPorts.mentions.key), borrow.signal);
    const old = ink.observe(7, level => levels.push(level));
    reader.emphasise(Symbol(), [7]);
    if (retireMount) mount.abort();
    else borrow.abort();
    assert.deepEqual(levels, retireMount ? [false, true] : [false, true, false]);
    mount.abort();
    ink.observe(7, () => levels.push('late'))();
    const successor = createInkEmphasis(new AbortController().signal), fresh = [];
    successor.observe(7, level => fresh.push(level));
    old();
    successor.request(Symbol(), [7]);
    assert.deepEqual(fresh, [false, true]);
    assert.ok(!levels.includes('late'));
  }
});

test('withdrawal and mount retirement in a refresh exclude pending peers', () => {
  for (const retireMount of [false, true]) {
    const mount = new AbortController(), ink = createInkEmphasis(mount.signal), entries = [];
    let stopPeer;
    ink.observe(7, value => {
      if (value) retireMount ? mount.abort() : stopPeer();
    });
    stopPeer = ink.observe(7, value => entries.push(value));
    ink.request(Symbol(), [7]);
    assert.deepEqual(entries, [false]);
  }
});

/** Insert an independent consumer between the native renderer's registration and its
 * Boolean setter. Keep the actual provider, renderer, retained SVG and disposer in use. */
function nativeDrawing(t, subscribe) {
  const dom = new JSDOM('<svg></svg>');
  t.after(() => dom.window.close());
  const svg = dom.window.document.querySelector('svg'), registry = new Map();
  installEditionInk({ registerStandoffRenderer: (type, renderer) => registry.set(type, renderer) },
    { observe: subscribe });
  const type = editionProperties.entityReference;
  const slice = { header: { type, id: 7 }, segment: { id: 1 },
    fragments: [{ key: 'one', width: 20, x: 1, laneY: 4 }] };
  const work = { rendererUpdates: 0, rendererFailures: 0, svgCreated: 0, svgRemoved: 0, svgUpdated: 0 };
  const drawing = createOwnedDrawing(svg, slice, work);
  return { svg, render: () => drawing.render(slice, registry.get(type).render), dispose: drawing.dispose };
}

test('initial receiver retires its drawing then refreshes before its revoker returns', t => {
  const ink = createInkEmphasis(), peer = [], trace = [];
  const requester = Symbol();
  let releases = 0, eligibilityReads = 0;
  ink.observe(7, level => peer.push(level));
  const drawing = nativeDrawing(t, (id, set, live) => {
    const withdraw = ink.observe(id, level => {
      trace.push(['entered', level]);
      set(level);
      drawing.dispose();
      ink.request(requester, [7]);
      trace.push(['finished', level]);
    }, () => { eligibilityReads++; return live(); });
    return () => { releases++; withdraw(); };
  });
  drawing.render();
  const readsAtHandoff = eligibilityReads;
  ink.request(requester);
  drawing.dispose();
  assert.deepEqual(trace, [['entered', false], ['finished', false]]);
  assert.equal(releases, 1);
  assert.equal(eligibilityReads, readsAtHandoff, 'late handle removed stale registration');
  assert.deepEqual(peer, [false, true, false]);
  assert.equal(drawing.svg.children.length, 0);
});

test('nested requests match the independent union at entry and on the settled native SVG group', t => {
  const ink = createInkEmphasis(), interests = new Map(), entries = [];
  const pointer = Symbol(), reader = Symbol();
  const expected = () => [...interests.values()].some(ids => ids.includes(7));
  function request(owner, ids) {
    interests.set(owner, ids);
    ink.request(owner, ids);
  }
  const drawing = nativeDrawing(t, (id, set, live) => ink.observe(id, value => {
    entries.push([value, expected()]);
    set(value);
  }, live));
  drawing.render();
  const laterPeer = [];
  ink.observe(7, level => laterPeer.push([level, expected()]));
  const group = drawing.svg.firstElementChild, paths = [...group.children];
  const toggle = group.classList.toggle.bind(group.classList);
  let reenter = true;
  group.classList.toggle = (name, value) => {
    // Separate the start of the outer write from its effect on the real DOM.
    if (value && reenter) {
      reenter = false;
      request(pointer, []);
    }
    return toggle(name, value);
  };
  request(pointer, [7]);
  assert.equal(group.classList.contains('ink-emphasised'), expected());
  request(pointer, [7]);
  request(reader, [7]);
  request(pointer, []);
  request(reader, []);
  assert.deepEqual(entries.map(([actual]) => actual), [false, true, false, true, true, true, false]);
  assert.deepEqual(laterPeer.slice(0, 3), [[false, false], [false, false], [false, false]]);
  for (const [actual, oracle] of [...entries, ...laterPeer]) assert.equal(actual, oracle);
  assert.equal(group.classList.contains('ink-emphasised'), expected());
  paths.forEach((path, index) => assert.equal(group.children[index], path));
  drawing.dispose();
});

test('initial and later failures detach before a reentrant throwing diagnostic', async t => {
  for (const failure of ['initial throw', 'refresh throw', 'rejected return']) {
    const ink = createInkEmphasis(), owner = Symbol(), peer = [], failed = [];
    let reports = 0;
    const diagnostic = t.mock.method(console, 'error', () => {
      if (++reports === 1) ink.request(owner, failure === 'initial throw' ? [7] : []);
      throw Error('diagnostic failed');
    });
    ink.observe(7, level => peer.push(level));
    const stop = ink.observe(7, level => {
      failed.push(level);
      if (failure === 'initial throw' || level) {
        if (failure === 'rejected return') return Promise.reject(Error('async observer'));
        throw Error('observer failed');
      }
    });
    if (failure !== 'initial throw') ink.request(owner, [7]);
    const current = [];
    ink.observe(7, level => current.push(level))();
    assert.deepEqual(current, [failure === 'initial throw']);
    ink.request(owner, failure === 'initial throw' ? [] : [7]);
    assert.equal(reports, 1);
    assert.deepEqual(failed, failure === 'initial throw' ? [false] : [false, true]);
    assert.deepEqual(peer, failure === 'initial throw' ? [false, true, false] : [false, true, false, true]);
    stop();
    diagnostic.mock.restore();
    await new Promise(resolve => setImmediate(resolve)); // Node's test runner also detects unhandled rejection.
  }
});

/** Count point reads and enumeration at the edition's actual Property group indexes.
 * Discover each index on its first known header insertion. Restrict probes to those
 * maps, leaving registration cohorts and requester sets free to perform local work. */
test('one request visits one Property group with 1 or 64 unrelated editions and groups', t => {
  for (const population of [1, 64]) {
    const ink = createInkEmphasis(), editions = [ink], indexes = new Set();
    const originalSet = Map.prototype.set;
    const discovery = t.mock.method(Map.prototype, 'set', function (key, value) {
      if (key === 707) indexes.add(this);
      return originalSet.call(this, key, value);
    });
    let peers = 0, affected = 0;
    const requester = Symbol();
    for (let i = 0; i < population; i++) editions.push(createInkEmphasis());
    for (const edition of editions) {
      edition.observe(707, () => peers++);
      for (let i = 0; i < population; i++) edition.observe(1000 + i, () => peers++);
    }
    ink.observe(7, () => affected++);
    discovery.mock.restore();
    assert.equal(indexes.size, editions.length);
    peers = affected = 0;
    let pointReads = 0, enumerations = 0;
    for (const index of indexes) {
      index.get = function (key) { pointReads++; return Map.prototype.get.call(this, key); };
      for (const method of ['keys', 'values', 'entries', 'forEach', Symbol.iterator]) {
        index[method] = function (...args) {
          enumerations++;
          return Map.prototype[method].apply(this, args);
        };
      }
    }
    ink.request(requester, [7]);
    assert.deepEqual({ pointReads, enumerations, affected, peers },
      { pointReads: 1, enumerations: 0, affected: 1, peers: 0 });
    t.diagnostic(JSON.stringify({ population, pointReads, enumerations, affected, peers }));
  }
});
