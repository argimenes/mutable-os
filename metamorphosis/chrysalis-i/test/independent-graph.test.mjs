/** Real composition controls without Gloss or a Document in the neutral registry.
 * Glossary. [Placement](../../ontology/glossary.md#term-placement) is indexed after
 * detachment. [Text gaps](../../ontology/glossary.md#term-text-gap) count Unicode scalars. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as native from '../index.ts';
import { foundationBatch, types } from '../extensions/foundation.ts';
import { composite, installTopology } from '../extensions/topology.ts';
import { createViews } from '../html.ts';

const container = composite.container, text = types.text;
const K = { id: 'K', type: container };
const paragraph = (id, value = '') => ({ id, type: text, text: value });
const blocks = [K, paragraph('A'), paragraph('B'), { ...K, id: 'N' }, paragraph('C', ' Ω ')];
const edge = (to, from = 'K') => ({ from, to, role: 'content' });
const edges = [edge('A'), edge('B'), edge('N'), edge('C', 'N')];
const seed = { root: 'K', blocks, edges };
function vocabulary() {
  const registry = native.createRegistry();
  const base = foundationBatch();
  registry.install({ ...base, blocks: base.blocks.filter(b => b.key === text) });
  installTopology(registry, ['container']);
  return registry;
}
function graph(t, input = seed) {
  assert.equal(typeof native.createIndependentGraph, 'function', 'missing live independent graph admission');
  const lifetime = native.createIndependentGraph(vocabulary(), input);
  t.after(() => lifetime.dispose());
  return lifetime;
}
const children = (g, p = g.root) => g.targets(p, 'content');
const order = (g, p) => children(g, p).map(r => r.id).join('');
const change = (value, end = 0) => ({ kind: 'replace', text: value, start: 0, end });
const move = (child, parent, index) => ({ kind: 'move', child, parent, index });
const insert = (block, parent, index) => ({ kind: 'insert', block, parent, index });
const remove = child => ({ kind: 'remove', child });
const act = (g, command) => g.dispatch(command, g.revision);
const edit = (g, target, cmd) => g.editor(target).dispatch(cmd, g.revision);

/** Read through native role and editor ports, deliberately outside the typing measurement. */
function image(g, ref = g.root) {
  const record = { id: ref.id, type: g.type(ref), settings: g.settings(ref), properties: g.blockProperties(ref) };
  if (record.type !== text) return { ...record, children: children(g, ref).map(r => image(g, r)) };
  const editor = g.editor(ref);
  return { ...record, text: editor.read(), marks: editor.marks() };
}

test('baseline discriminator: native singleton and owned runtime alone cannot admit null-owner K with children', () => {
  const registry = vocabulary();
  assert.throws(() => registry.block(types.document));
  assert.throws(() => registry.block('gloss/container@1'));
  const single = native.createIndependentBlock(registry, { ...K, owner: null });
  assert.equal(single.targets, undefined);
  single.dispose();
  const owned = owner => ({ blocks: blocks.map(b => ({ ...b, owner })),
    edges: edges.map(e => ({ role: e.role, from: { owner, id: e.from }, to: { owner, id: e.to } })) });
  assert.throws(() => native.createRuntime(registry, owned(null)), /identity/);
  assert.throws(() => native.createRuntime(registry, owned('control')), /ownership root/);
});

test('designated cold root is independent of enumeration, lawful rank order and root type', t => {
  const g = graph(t).borrow();
  assert.equal(g.root.owner, null);
  assert.equal(g.revision, 0);
  assert.equal(g.canUndo, false);
  assert.equal(g.save, undefined);
  assert.equal(g.checkpoint, undefined);
  assert.equal(order(g), 'ABN');
  assert.equal(order(g, children(g)[2]), 'C');
  assert.deepEqual(image(graph(t, { ...seed, blocks: blocks.toReversed() }).borrow()), image(g));
  assert.equal(order(graph(t, { ...seed, edges: [edges[1], edges[0], ...edges.slice(2)] }).borrow()), 'BAN');
  const leaf = graph(t, { root: 'T', blocks: [paragraph('T')], edges: [] }).borrow();
  assert.equal(leaf.editor(leaf.root).target.owner, null);
  for (const candidate of [
    { root: 'missing' }, { root: 'A' }, { blocks: [...blocks, K] }, { edges: edges.slice(1) },
    { edges: [...edges, edges[0]] }, { edges: [...edges, edge('K', 'N')] },
    { edges: [edge('A', 'B'), ...edges.slice(1)] }, { edges: [edge('Z'), ...edges] },
    { edges: [{ ...edges[0], role: 'missing' }, ...edges.slice(1)] },
    { blocks: [K, { id: 'A', type: text }, ...blocks.slice(2)] },
  ]) assert.throws(() => native.createIndependentGraph(vocabulary(), { ...seed, ...candidate }));
});

test('six native effects, restored child reverses sibling move, observer cannot skip replay', t => {
  const lifetime = graph(t), g = lifetime.borrow(), observer = lifetime.borrow({ readOnly: true });
  const [a,b] = children(g), stale = g.editor(a);
  const states = [image(g)], events = [];
  observer.subscribe(() => events.push(image(observer)));
  function record() {
    states.push(image(g));
    assert.deepEqual(events.at(-1), states.at(-1));
    assert.equal(g.revision, states.length - 1);
  }
  edit(g,a,change('a🙂')); record();
  assert.equal(stale.length, 2);
  edit(g,b,change('two')); record();
  edit(g,a,{ kind:'annotate', type: types.bold, start:1, end:2 }); record();
  assert.equal(stale.marks().length, 1);
  act(g,insert(paragraph('X'), g.root,2)); record();
  act(g,move(b,g.root,0)); record();
  act(g,remove(a)); record();
  assert.equal(order(g), 'BXN');
  assert.throws(() => stale.read());
  act(g,{kind:'undo'});
  assert.deepEqual(image(g), states[5]);
  const restored = children(g)[1];
  assert.notEqual(restored, a);
  assert.throws(() => stale.dispatch(change('late'),g.revision));
  assert.throws(() => act(g,remove(a)));
  assert.throws(() => edit(observer,restored,{kind:'undo'}));
  assert.throws(() => act(observer,{kind:'undo'}));
  assert.equal(g.revision, 7);
  edit(g,restored,{kind:'undo'});
  assert.equal(order(g),'ABXN');
  assert.deepEqual(image(g),states[4]);
  for (let i=3;i>=0;i--) {
    act(g,{kind:'undo'});
    assert.deepEqual(image(g),states[i]);
  }
  assert.equal(g.canUndo,false);
  for (let i=1;i<=6;i++) {
    act(g,{kind:'redo'});
    assert.deepEqual(image(g),states[i]);
  }
  assert.equal(g.revision,18);
  assert.equal(events.length,18);
  console.log('six effects', JSON.stringify(states), 'publications', events.length);
});

test('different issuers, stale revision, invalid topology, seed withdrawal and retirement are atomic', t => {
  const lifetime = graph(t), g = lifetime.borrow(), other = graph(t).borrow();
  const [a,b,n] = children(g), [c] = children(g,n), before = image(g);
  const denied = lifetime.borrow({readOnly:true});
  assert.throws(() => g.editor(children(other)[0]), /foreign/i);
  assert.throws(() => act(g,move(a,other.root,1)), /foreign/i);
  assert.throws(() => g.editor({...a}));
  assert.throws(() => act(denied,remove(a)));
  assert.throws(() => edit(denied,a,change('forbidden')));
  for (const command of [move(g.root,n,0),move(n,n,0),move(b,g.root,88),remove(g.root),remove(n),
    insert(paragraph('A'),g.root,0),insert(paragraph('Z'),a,0),move(c,a,0)])
    assert.throws(() => act(g,command));
  const control = new AbortController(), temporary = lifetime.borrow({signal:control.signal});
  const candidate = paragraph('Z');
  Object.defineProperty(candidate, 'text', {enumerable:true,get() { control.abort(); return 'withdrawn'; }});
  assert.throws(() => act(temporary,insert(candidate,g.root,0)));
  assert.deepEqual(image(g),before);
  assert.equal(g.revision,0);
  assert.equal(g.canUndo,false);
  assert.equal(act(g,move(a,g.root,0)).changed,false);
  act(g,move(c,g.root,1));
  assert.equal(order(g),'ACBN');
  assert.equal(g.parent(c).parent,g.root);
  assert.throws(() => g.dispatch(remove(a),0));
  act(g,{kind:'undo'});
  assert.deepEqual(image(g),before);
  assert.equal(g.parent(c).parent,n);
  act(g,move(c,g.root,3));
  assert.equal(g.canRedo,false);
  act(g,remove(n));
  assert.throws(() => act(g,insert({...K,id:'N'},g.root,0)));
  assert.deepEqual(image(other),before);
  lifetime.dispose();
  assert.throws(() => g.type(a));
  assert.equal(other.revision,0);
});

test('shared registered composition mount is available', () => {
  assert.equal(typeof createViews().mountComposition,'function');
});
