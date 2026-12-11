/** Exercise Scry.ChangedTermExpansion with an independently supplied passage port.
 * Glossary. [Occurrence](../../../ontology/glossary.md#term-occurrence) — source retaining selected scalar intervals.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { mountScry } from '../../mutable/instruments.mjs';

test('Scry expands the last literal term across a contextual command', async t => {
  const dom = new JSDOM('<main></main>');
  const before = globalThis.document;
  globalThis.document = dom.window.document;
  const lifetime = new AbortController();
  t.after(() => { lifetime.abort(); globalThis.document = before; dom.window.close(); });
  const panel = document.querySelector('main');
  const initial = { block: 'block', start: 1, end: 2 }, current = { block: 'block', start: 4, end: 8 };
  let preview;
  mountScry(panel, { capture: () => ({
    initial: 'old', selection: initial,
    find: term => term === 'new' ? [current] : [initial],
    label: hit => String(hit.start),
    preview(hits) { preview = hits; return () => {}; },
  }) }, { observe() { return () => {}; } }, lifetime.signal, () => {});
  const input = panel.querySelector('input');
  const settle = () => new Promise(resolve => setImmediate(resolve));
  input.value = '*new'; input.oninput();
  await settle();
  assert.deepEqual(preview, [initial]);
  input.value = '/expand'; input.oninput();
  await settle();
  [...panel.querySelectorAll('button')].find(button => button.textContent === 'Expand to all matching passages').click();
  await settle();
  assert.deepEqual(preview, [current]);
});

test('Scry ignores a superseded lookup without resetting the selected passage', async t => {
  const dom = new JSDOM('<main></main>');
  const prior = globalThis.document;
  globalThis.document = dom.window.document;
  const lifetime = new AbortController();
  t.after(() => { lifetime.abort(); globalThis.document = prior; dom.window.close(); });
  const panel = document.querySelector('main');
  const selected = { block: 'block', start: 1, end: 2 };
  const requests = new Map();
  let preview;
  mountScry(panel, { capture: () => ({
    initial: '', selection: selected, find: () => [],
    preview(hits) { preview = hits; return () => {}; },
  }) }, {
    observe() { return () => {}; },
    search(_kind, { term }) { return new Promise(resolve => requests.set(term, resolve)); },
  }, lifetime.signal, () => {});
  const input = panel.querySelector('input');
  input.value = '@old'; input.oninput();
  input.value = '@new'; input.oninput();
  requests.get('new')({ rows: [{ id: 'new', name: 'New candidate' }] });
  await new Promise(resolve => setImmediate(resolve));
  requests.get('old')({ rows: [{ id: 'old', name: 'Old candidate' }] });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(panel.querySelector('.query-results').textContent, 'New candidate');
  assert.deepEqual(preview, [selected]);
});
