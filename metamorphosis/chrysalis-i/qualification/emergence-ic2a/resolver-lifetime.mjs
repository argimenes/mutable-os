/** Exercise an independently supplied resolver which borrows existing writer or
 * withdrawal authority. On return its caller must expose a coherent view or
 * retire that view. No builder-owned validation or counters enter these checks.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — the mounted editor under observation.
 * [Property](../../../ontology/glossary.md#term-property) — the one authored header whose resolver runs.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { createRegistry, createRuntime } from '../../index.ts';
import { installFoundation, trialGraph, types, refs } from '../../extensions/foundation.ts';
import { createViews, mountText } from '../../html.ts';

/** Build one disposable view environment, restoring realm-specific DOM bindings after release. */
function makeFixture(t) {
  const dom = new JSDOM('<main></main>');
  for (const name of ['document', 'Option', 'AbortController']) {
    const prior = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, {
      configurable: true,
      writable: true,
      value: dom.window[name],
    });
    t.after(() =>
      prior ? Object.defineProperty(globalThis, name, prior) : delete globalThis[name],
    );
  }
  t.after(() => dom.window.close());
  const registry = createRegistry();
  installFoundation(registry);
  const runtime = createRuntime(registry, trialGraph('abcd')),
    editor = runtime.editor(refs.text);
  const owner = runtime.documentAuthority(refs.document);
  owner.semantics.dispatch(
    {
      kind: 'createProperty',
      type: types.red,
      value: 2,
      owner: { kind: 'document' },
      segments: [{ block: refs.text.id, anchor: { kind: 'range', start: 1, end: 3 } }],
    },
    owner.revision,
  );
  const views = createViews();
  views.register(types.text, (v) => mountText(v, []));
  t.after(() => runtime.dispose());
  return {
    views,
    editor,
    root: dom.window.document.querySelector('main'),
    mount() {
      const close = views.mount(runtime, refs.text, dom.window.document.querySelector('main'));
      t.after(close);
    },
  };
}

test('a synchronous canonical edit during first native style resolution preserves the live passage', async (t) => {
  const f = makeFixture(t);
  let entered = false;
  f.views.registerStandoffRenderer(types.red, {
    resolveRunStyle() {
      if (!entered) {
        entered = true;
        f.editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'X' }, f.editor.revision);
      }
      return { fontScale: 2 };
    },
  });
  f.mount();
  assert(entered);
  // A host can explicitly decline reentry or retire an invalidated projection.
  // A continuing editable projection must include the entire committed splice.
  const surface = f.root.querySelector('.flow');
  if (surface) {
    assert.equal(surface.textContent, f.editor.read());
    // A layout queued from the nested commit can finish the interrupted binding.
    await new Promise((done) => setTimeout(done, 70));
    const native = surface.querySelector('span');
    assert.equal(native?.textContent, 'bc');
    assert.equal(native.style.fontSize, '2em');
  } else assert(f.root.querySelector('[role=alert]'));
});

test('self-withdrawal inside the returned style getter cannot put retired size back on the passage', (t) => {
  const f = makeFixture(t);
  let reads = 0;
  const withdraw = f.views.registerStandoffRenderer(types.red, {
    resolveRunStyle() {
      return {
        get fontScale() {
          reads++;
          withdraw();
          return 2;
        },
      };
    },
  });
  f.mount();
  assert.equal(reads, 1);
  assert.equal(f.root.querySelector('.flow').textContent, 'abcd');
  assert.equal(f.root.querySelector('.flow span'), null);
});

test('a throwing field or reentrant date reader cannot escape the dialog failure boundary', async (t) => {
  const { openScholarlyInspection } = await import(
    '../../extensions/edition-scholarly-inspection.mjs'
  );
  const f = makeFixture(t);
  const view = f.root.ownerDocument.defaultView;
  view.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  view.HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.remove();
  };
  const hits = [
    {
      header: {
        id: 1,
        type: 'mutable/tei-date@1',
        value: null,
        meta: { authored: { metadata: ['when|1490'] } },
      },
    },
  ];
  const lifetime = new AbortController();
  openScholarlyInspection(f.root, hits, lifetime.signal, undefined, () => ({
    get lexical() {
      throw Error('Independently supplied date placeholder failed');
    },
  }));
  assert.match(f.root.querySelector('p').textContent, /unavailable|could not/i);
  lifetime.abort();
  let retiredRow, before;
  const second = new AbortController();
  openScholarlyInspection(f.root, hits, second.signal, undefined, () => {
    retiredRow = f.root.querySelector('p');
    second.abort();
    before = retiredRow.textContent;
    return { lexical: 'answer supplied after retirement' };
  });
  assert.equal(retiredRow.isConnected, false);
  assert.equal(retiredRow.textContent, before);
});
