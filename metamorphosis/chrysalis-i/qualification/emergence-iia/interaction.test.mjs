/** Discriminating controls for brush admission, competing input and resolution.
 * Glossary. [Input frame](../../../ontology/glossary.md#term-input-frame) — active gesture scope with independent test providers.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { JSDOM } from 'jsdom';
import { cabinetKnowledgeTarget, entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { createOccurrenceInputModes } from '../../extensions/occurrence-input.mts';
import { armSemanticBrush, linkCapturedSelection } from '../../mutable/semantic-authoring.mjs';
import { mountLER } from '../../mutable/ler.mjs';

const settle = () => new Promise(resolve => setImmediate(resolve));
const qualified = () => cabinetKnowledgeTarget(randomUUID(), 'entities', randomUUID());
const entity = target => ({ id: target.id, cabinet: target.cabinet, target, name: 'Florence' });

test('Competing frames, modal retirement and composition preserve the ordinary input gateway', t => {
  const dom = new JSDOM('<section><div tabindex="0"></div></section><button>Peer</button>');
  t.after(() => dom.window.close());
  const { document, KeyboardEvent } = dom.window;
  const element = document.querySelector('div'), scroll = element.parentElement;
  const source = new AbortController();
  const upper = new AbortController();
  let composing = false;
  let ordinary = 0, lower = 0, chosen = 0;
  element.addEventListener('keydown', () => { ordinary++; });
  element.focus();
  const borrow = createOccurrenceInputModes(scroll, () => ({ element, signal: source.signal, composing: () => composing }));
  borrow({ handle() { lower++; return 'consume'; } }, source.signal);
  borrow({ handle() { chosen++; return 'consume'; } }, upper.signal);
  const key = (target, gesture, detail) => target.dispatchEvent(new KeyboardEvent('keydown', {
    key: gesture, bubbles: true, cancelable: true, ...detail,
  }));
  assert.equal(key(element, 'Enter'), false);
  assert.deepEqual([ordinary, lower, chosen], [0, 0, 1]);
  upper.abort();
  assert.equal(key(element, 'Enter'), false);
  assert.deepEqual([ordinary, lower, chosen], [0, 1, 1]);
  composing = true;
  assert.equal(key(element, 'Enter'), true);
  composing = false;
  assert.equal(key(element, 'Enter', { isComposing: true }), true);
  assert.deepEqual([ordinary, lower, chosen], [2, 1, 1]);
  const peer = document.querySelector('button');
  peer.focus();
  assert.equal(key(peer, 'Enter'), true);
  assert.equal(lower, 1);
  source.abort();
  element.focus();
  assert.equal(key(element, 'Enter'), true);
  assert.deepEqual([ordinary, lower, chosen], [3, 1, 1]);
  const fresh = new AbortController();
  let successor = 0;
  const borrowReplacement = createOccurrenceInputModes(scroll, () => ({ element, signal: fresh.signal, composing: () => false }));
  borrowReplacement({ handle() { successor++; return 'consume'; } }, fresh.signal);
  assert.equal(key(element, 'Enter'), false);
  assert.equal(successor, 1);
  fresh.abort();
});

test('A pending brush refuses changed ranges, duplicate events and late results after cancellation', async () => {
  const scope = new AbortController();
  const target = qualified(), record = entity(target);
  let span, handle, writes = 0, calls = 0, errors = [], selection, release;
  const source = {
    borrowInput(mode, signal) {
      handle = mode.handle;
      signal.addEventListener('abort', () => mode.ended(), { once: true });
    },
    capture() {
      const confirmed = selection;
      return { selection: confirmed, current: () => selection === confirmed, link() { writes++; }, restore() {} };
    },
  };
  const knowledge = { resolveReferences() {
    calls++;
    return new Promise(resolve => { release = () => resolve([{ status: 'resolved', record }]); });
  } };
  armSemanticBrush(source, knowledge, record, scope.signal, () => {}, error => errors.push(error.message));
  assert.equal(handle({ gesture: 'Enter' }), 'consume');
  await settle();
  assert.equal(calls, 0);
  span = selection = { block: 'a', start: 2, end: 3 };
  assert.equal(handle({ gesture: 'Enter' }), 'consume');
  assert.equal(handle({ gesture: 'Enter' }), 'suppress');
  assert.equal(handle({ gesture: 'Enter', repeat: true }), 'suppress');
  assert.equal(calls, 1);
  selection = { block: 'a', start: 2, end: 4 };
  release();
  await settle();
  assert.deepEqual(errors, ['The confirmed selection changed. Select text and try again.']);
  assert.equal(writes, 0);
  selection = span;
  handle({ gesture: 'Enter' });
  release();
  await settle();
  assert.equal(writes, 1);
  handle({ gesture: 'Enter' });
  handle({ gesture: 'Escape' });
  release();
  await settle();
  assert.equal(writes, 1);
  assert.equal(errors.length, 1);
  assert.equal(handle({ gesture: 'Enter' }), 'suppress');
  scope.abort();
});

test('Qualified admission rejects equal GUIDs from another Cabinet and an expired capture', async () => {
  const scope = new AbortController();
  const target = qualified(), record = entity(target);
  let writes = 0;
  const capture = {
    selection: { block: 'a', start: 1, end: 3 },
    current: () => !scope.signal.aborted,
    link() { writes++; }, restore() {},
  };
  const wrong = entity({ ...target, cabinet: randomUUID() });
  const lookup = { resolveReferences: async () => [{ status: 'resolved', record: wrong }] };
  await assert.rejects(linkCapturedSelection(lookup, capture, record, scope.signal, false), /unavailable/);
  scope.abort();
  assert.equal(await linkCapturedSelection(lookup, capture, record, scope.signal, false), false);
  assert.equal(writes, 0);
});

test('LER keeps local rows and qualified inspection when Knowledge disappears', async t => {
  const dom = new JSDOM('<main></main><div id="notice"></div>');
  const prior = { document: globalThis.document, Option: globalThis.Option };
  Object.assign(globalThis, { document: dom.window.document, Option: dom.window.Option });
  const signal = new AbortController(), knowledgeLife = new AbortController();
  t.after(() => { signal.abort(); Object.assign(globalThis, prior); dom.window.close(); });
  const target = qualified(), key = entityReferenceKey(target), record = entity(target);
  let navigated, inspected;
  const panel = document.querySelector('main');
  mountLER(panel, {
    observe: () => new Map([[key, new Map([[4, [9]]])]]),
    rows: () => [{ id: 9, block: 'a', text: 'An original local passage' }],
    excerpts() {}, emphasise() {},
    navigate(id) { navigated = id; },
  }, {
    resolveReferences: async () => [{ status: 'resolved', record }],
    observe() { return () => {}; },
  }, signal.signal, {
    knowledgeLifetime: knowledgeLife.signal, inspect(value) { inspected = value; },
    passages: { observeSelection(changed) { changed(true); } },
  });
  await settle();
  panel.querySelector('.group-title').click();
  await settle();
  assert.equal(panel.querySelector('[aria-label="Link selection to Florence"]').disabled, false);
  knowledgeLife.abort();
  await settle();
  assert.match(panel.textContent, /Target unavailable/);
  assert.equal(panel.querySelector('[aria-label^="Link selection"]').disabled, true);
  panel.querySelector('.mention').click();
  panel.querySelector('[aria-label^="Inspect"]').click();
  await settle();
  assert.equal(navigated, 9);
  assert.deepEqual(inspected, target);
});
