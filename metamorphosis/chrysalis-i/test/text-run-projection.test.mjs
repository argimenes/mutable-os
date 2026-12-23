/** Compare the occurrence's native runs with the existing authored range policy, including
 * independently withdrawing two coincident styles. Geometry reads never enter this oracle.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one rendering of shared authored text.
 * [UTF-16 gap](../../ontology/glossary.md#term-utf16-unit) — native text offset from the surface origin.
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — local edit work compared as remote runs grow.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createTextProjection } from '../html/text-projection.ts';
import { projectMarkAcrossReplacement } from '../core/ranges.ts';

function createExample(t, text) {
  const dom = new JSDOM('<main contenteditable></main>');
  t.after(() => dom.window.close());
  const host = dom.window.document.querySelector('main');
  const projection = createTextProjection(host, text);
  return { host, projection, document: host.ownerDocument };
}

test('independent crossing and coincident styles preserve directed selections and repair legacy Range endpoints', (t) => {
  const { host, projection: p, document } = createExample(t, 'A🌿BCD');
  const range = document.createRange();
  const fix = () => {
    const a = p.boundaryAt(1),
      b = p.boundaryAt(5);
    range.setStart(a.node, a.offset);
    range.setEnd(b.node, b.offset);
  };
  fix();
  const release = p.subscribeRepartition(fix);
  const original = host.firstChild;
  const selection = document.getSelection();
  selection.setBaseAndExtent(original, 5, original, 1);
  p.setRunStyle('a', 1, 5, { fontWeight: 'bold' });
  p.setRunStyle('b', 1, 5, { fontWeight: 'bold' });
  p.setRunStyle('i', 3, 6, { fontStyle: 'italic' });
  p.removeRunStyle('a');
  assert.equal(p.offsetAt(selection.anchorNode, selection.anchorOffset), 5);
  assert.equal(p.offsetAt(selection.focusNode, selection.focusOffset), 1);
  assert.equal(range.toString(), '🌿BC');
  assert.equal(p.boundaryAt(3).node.parentElement.style.fontWeight, 'bold');
  assert.equal(p.boundaryAt(3).node.parentElement.style.fontStyle, 'italic');
  assert.equal(p.substringData(1, 4), '🌿BC');
  for (const key of ['b', 'i']) p.removeRunStyle(key);
  assert.equal(range.toString(), '🌿BC');
  assert.equal(host.childNodes.length, 1);
  release();
  p.dispose();
});

test('style repair never restores an inactive Text selection over a focused control', (t) => {
  const { host, projection, document } = createExample(t, 'abcdef');
  const selection = document.getSelection();
  selection.setBaseAndExtent(host.firstChild, 4, host.firstChild, 2);
  const button = document.createElement('button');
  document.body.append(button);
  button.focus();
  let repairs = 0;
  const restore = selection.setBaseAndExtent.bind(selection);
  selection.setBaseAndExtent = (...args) => { repairs++; return restore(...args); };
  projection.setRunStyle('moved', 1, 3, { fontWeight: 'bold' });
  assert.equal(repairs, 0);
  assert.equal(document.activeElement, button);
  assert.equal(host.textContent, 'abcdef');
});

test('replacements agree with canonical edge policy across random overlapping styles', (t) => {
  let text = 'abcdefghijklm';
  const { host, projection: p } = createExample(t, text);
  const marks = new Map();
  let seed = 5;
  const random = (n) => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % n;
  for (let step = 0; step < 350; step++) {
    if (text.length && random(3) === 0) {
      const a = random(text.length),
        b = a + 1 + random(text.length - a);
      const id = String(random(12)),
        style = +id % 2 ? 'fontStyle' : 'fontWeight';
      marks.set(id, { start: a, end: b, style });
      p.setRunStyle(
        id,
        a,
        b,
        style === 'fontStyle' ? { fontStyle: 'italic' } : { fontWeight: 'bold' },
      );
    } else {
      const a = random(text.length + 1),
        b = a + random(Math.min(5, text.length - a) + 1);
      const added = 'Z'.repeat(random(4));
      if (a === b && !added) continue;
      p.replaceData(a, b - a, added);
      text = text.slice(0, a) + added + text.slice(b);
      for (const [id, mark] of marks) {
        const next = projectMarkAcrossReplacement(mark, a, b, added.length, {
          includeStart: false,
          includeEnd: false,
        });
        if (next) marks.set(id, next);
        else marks.delete(id);
      }
    }
    assert.equal(host.textContent, text, 'text at edit ' + step);
    assert.equal(p.length(), text.length);
    for (let i = 0; i < text.length; i++) {
      const { node, offset } = p.boundaryAt(i);
      assert.equal(p.offsetAt(node, offset), i);
      for (const style of ['fontStyle', 'fontWeight']) {
        const expected = [...marks.values()].some(
          (m) => m.style === style && m.start <= i && i < m.end,
        );
        assert.equal(
          !!node.parentElement.style[style],
          expected,
          'edit ' + step + ' unit ' + i + ' ' + style,
        );
      }
    }
  }
});

test('interior edits preserve native nodes and avoid touching remote styled runs', (t) => {
  for (const extras of [0, 240]) {
    const { host, projection: p } = createExample(t, 'local text' + ' ab'.repeat(extras));
    for (let i = 0; i < extras; i++)
      p.setRunStyle(String(i), 11 + 3 * i, 12 + 3 * i, { fontStyle: 'italic' });
    const mutation = new host.ownerDocument.defaultView.MutationObserver(() => {});
    mutation.observe(host, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });
    let repartitions = 0;
    p.subscribeRepartition(() => repartitions++);
    const initial = p.boundaryAt(2).node;
    p.replaceData(2, 0, 'x');
    assert.equal(p.boundaryAt(2).node, initial);
    assert.deepEqual(
      mutation.takeRecords().map((r) => [r.type, r.target === initial]),
      [['characterData', true]],
    );
    assert.equal(repartitions, 0);
    mutation.disconnect();
    p.dispose();
  }
});

test('native composition suspends committed geometry through cancellation, a refused commit and disposal', async (t) => {
  const { host, projection, document } = createExample(t, 'abcd');
  const previous = globalThis.AbortController;
  globalThis.AbortController = document.defaultView.AbortController;
  t.after(() => {
    globalThis.AbortController = previous;
  });
  const { bindNativeEditingGateway } = await import('../html/gateway.ts');
  const { createRegistry, createRuntime } = await import('@metamorphosis/chrysalis-i1');
  const { installFoundation, trialGraph, refs } = await import(
    '@metamorphosis/chrysalis-i1/foundation'
  );
  const registry = createRegistry();
  installFoundation(registry);
  const runtime = createRuntime(registry, trialGraph('abcd'));
  t.after(() => runtime.dispose());
  const editor = runtime.editor(refs.text);
  const published = [],
    errors = [];
  const refusing = Object.create(editor, {
    dispatch: {
      value(command, ...args) {
        if (command.kind === 'replace' && command.text === 'refuse')
          throw Error('refused proposal');
        return editor.dispatch(command, ...args);
      },
    },
  });
  const gateway = bindNativeEditingGateway(
    host,
    projection,
    refusing,
    (e) => errors.push(e),
    () => {},
    {
      compositionChanged(active) {
        published.push([active, host.textContent]);
      },
    },
  );
  const unsubscribe = editor.subscribe((delta) => gateway.apply(delta));
  t.after(unsubscribe);
  function start() {
    const { node, offset } = projection.boundaryAt(1);
    document.getSelection().setBaseAndExtent(node, offset, node, offset);
    host.dispatchEvent(new document.defaultView.CompositionEvent('compositionstart'));
    host.textContent = 'provisional browser draft';
  }
  function end(data) {
    host.dispatchEvent(new document.defaultView.CompositionEvent('compositionend', { data }));
  }
  start();
  end('');
  start();
  end('refuse');
  start();
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'X' }, editor.revision);
  assert.equal(host.textContent, 'Xabcd');
  assert.equal(editor.read(), 'Xabcd');
  assert.deepEqual(published, [
    [true, 'abcd'],
    [false, 'abcd'],
    [true, 'abcd'],
    [false, 'abcd'],
    [true, 'abcd'],
    [false, 'Xabcd'],
  ]);
  assert(errors.some((error) => error.includes('refused proposal')));
  start();
  gateway.dispose();
  end('must not commit');
  assert.equal(published.at(-1)[0], false);
  assert.equal(editor.read(), 'Xabcd');
});

test('moving a short style between distant runs excludes the untouched middle from range repair', (t) => {
  const { projection: p } = createExample(t, 'a'.repeat(1000));
  p.setRunStyle('movable', 2, 5, { fontWeight: 'bold' });
  p.setRunStyle('middle', 500, 501, { fontStyle: 'italic' });
  const repairs = [];
  p.subscribeRepartition((start, end) => repairs.push([start, end]));
  p.setRunStyle('movable', 990, 992, { fontWeight: 'bold' });
  assert(repairs.length >= 2);
  assert(repairs.every(([start, end]) => end < 500 || start > 501));
});


test('two-splice projection publishes only coherent styled text and preserves sparse generated coordinate mapping',t=>{
  const {host,projection:p,document}=createExample(t,'A🌿BCD');
  p.setRunStyle('inside',1,5,{fontWeight:'bold'});
  const first=document.createElement('span'),second=document.createElement('span');
  first.textContent='[[';second.textContent=']]';
  p.setGeneratedRuns([{element:first,unit:1},{element:second,unit:5}]);
  assert.equal(p.length(),6);assert.equal(p.substringData(0,6),'A🌿BCD');
  assert.equal(p.offsetAt(first,0),1);assert.equal(p.offsetAt(second,0),5);
  p.clearGeneratedRuns();
  let deliveries=0;
  p.subscribeRepartition(()=>{deliveries++;assert.equal(host.textContent,'A[[🌿BC]]D');});
  p.replaceSurroundData([
    {at:4,unit:5,removed:'',removedScalars:0,inserted:']]',insertedScalars:2},
    {at:1,unit:1,removed:'',removedScalars:0,inserted:'[[',insertedScalars:2},
  ]);
  assert.equal(host.textContent,'A[[🌿BC]]D');assert.ok(deliveries>0);
});
