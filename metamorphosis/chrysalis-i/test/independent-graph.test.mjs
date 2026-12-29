/** Real composition controls without Gloss or a Document in the neutral registry.
 * Glossary. [Placement](../../ontology/glossary.md#term-placement) is indexed after
 * detachment. [Text gaps](../../ontology/glossary.md#term-text-gap) count Unicode scalars. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as native from '../index.ts';
import { foundationBatch, types } from '../extensions/foundation.ts';
import { composite, installTopology } from '../extensions/topology.ts';
import { createViews } from '../html.ts';

const container = composite.container,
  text = types.text;
const K = { id: 'K', type: container };
const paragraph = (id, value = '') => ({ id, type: text, text: value });
const blocks = [K, paragraph('A'), paragraph('B'), { ...K, id: 'N' }, paragraph('C', ' Ω ')];
const edge = (to, from = 'K') => ({ from, to, role: 'content' });
const edges = [edge('A'), edge('B'), edge('N'), edge('C', 'N')];
const seed = { root: 'K', blocks, edges };
function vocabulary() {
  const registry = native.createRegistry();
  const base = foundationBatch();
  registry.install({ ...base, blocks: base.blocks.filter((b) => b.key === text) });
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
const order = (g, p) =>
  children(g, p)
    .map((r) => r.id)
    .join('');
const change = (value, end = 0) => ({ kind: 'replace', text: value, start: 0, end });
const move = (child, parent, index) => ({ kind: 'move', child, parent, index });
const insert = (block, parent, index) => ({ kind: 'insert', block, parent, index });
const remove = (child) => ({ kind: 'remove', child });
const act = (g, command) => g.dispatch(command, g.revision);
const edit = (g, target, cmd) => g.editor(target).dispatch(cmd, g.revision);

/** Read through native role and editor ports, deliberately outside the typing measurement. */
function image(g, ref = g.root) {
  const record = {
    id: ref.id,
    type: g.type(ref),
    settings: g.settings(ref),
    properties: g.blockProperties(ref),
  };
  if (record.type !== text) return { ...record, children: children(g, ref).map((r) => image(g, r)) };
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
  const owned = (owner) => ({
    blocks: blocks.map((b) => ({ ...b, owner })),
    edges: edges.map((e) => ({ role: e.role, from: { owner, id: e.from }, to: { owner, id: e.to } })),
  });
  assert.throws(() => native.createRuntime(registry, owned(null)), /identity/);
  assert.throws(() => native.createRuntime(registry, owned('control')), /ownership root/);
});

test('designated cold root is independent of enumeration, lawful rank order and root type', (t) => {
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
    { root: 'missing' },
    { root: 'A' },
    { blocks: [...blocks, K] },
    { edges: edges.slice(1) },
    { edges: [...edges, edges[0]] },
    { edges: [...edges, edge('K', 'N')] },
    { edges: [edge('A', 'B'), ...edges.slice(1)] },
    { edges: [edge('Z'), ...edges] },
    { edges: [{ ...edges[0], role: 'missing' }, ...edges.slice(1)] },
    { blocks: [K, { id: 'A', type: text }, ...blocks.slice(2)] },
  ])
    assert.throws(() => native.createIndependentGraph(vocabulary(), { ...seed, ...candidate }));
});

test('six native effects, restored child reverses sibling move, observer cannot skip replay', (t) => {
  const lifetime = graph(t),
    g = lifetime.borrow(),
    observer = lifetime.borrow({ readOnly: true });
  const [a, b] = children(g),
    stale = g.editor(a);
  const states = [image(g)],
    events = [];
  observer.subscribe(() => events.push(image(observer)));
  function record() {
    states.push(image(g));
    assert.deepEqual(events.at(-1), states.at(-1));
    assert.equal(g.revision, states.length - 1);
  }
  edit(g, a, change('a🙂'));
  record();
  assert.equal(stale.length, 2);
  edit(g, b, change('two'));
  record();
  edit(g, a, { kind: 'annotate', type: types.bold, start: 1, end: 2 });
  record();
  assert.equal(stale.marks().length, 1);
  act(g, insert(paragraph('X'), g.root, 2));
  record();
  act(g, move(b, g.root, 0));
  record();
  act(g, remove(a));
  record();
  assert.equal(order(g), 'BXN');
  assert.throws(() => stale.read());
  act(g, { kind: 'undo' });
  assert.deepEqual(image(g), states[5]);
  const restored = children(g)[1];
  assert.notEqual(restored, a);
  assert.throws(() => stale.dispatch(change('late'), g.revision));
  assert.throws(() => act(g, remove(a)));
  assert.throws(() => g.editor(a));
  assert.throws(() => edit(observer, restored, { kind: 'undo' }));
  assert.throws(() => act(observer, { kind: 'undo' }));
  assert.equal(g.revision, 7);
  edit(g, restored, { kind: 'undo' });
  assert.equal(order(g), 'ABXN');
  assert.deepEqual(image(g), states[4]);
  for (let i = 3; i >= 0; i--) {
    act(g, { kind: 'undo' });
    assert.deepEqual(image(g), states[i]);
  }
  assert.equal(g.canUndo, false);
  for (let i = 1; i <= 6; i++) {
    act(g, { kind: 'redo' });
    assert.deepEqual(image(g), states[i]);
  }
  assert.equal(g.revision, 18);
  assert.equal(events.length, 18);
  console.log('six effects', JSON.stringify(states), 'publications', events.length);
});

test('different issuers, stale revision, invalid topology, seed withdrawal and retirement are atomic', (t) => {
  const lifetime = graph(t),
    g = lifetime.borrow(),
    other = graph(t).borrow();
  const [a, b, n] = children(g),
    [c] = children(g, n),
    before = image(g);
  const denied = lifetime.borrow({ readOnly: true });
  assert.throws(() => g.editor(children(other)[0]), /foreign/i);
  assert.throws(() => act(g, move(a, other.root, 1)), /foreign/i);
  assert.throws(() => g.editor({ ...a }));
  assert.throws(() => act(denied, remove(a)));
  assert.throws(() => edit(denied, a, change('forbidden')));
  for (const command of [
    move(g.root, n, 0),
    move(n, n, 0),
    move(b, g.root, 88),
    remove(g.root),
    remove(n),
    insert(paragraph('A'), g.root, 0),
    insert(paragraph('Z'), a, 0),
    move(c, a, 0),
  ])
    assert.throws(() => act(g, command));
  const control = new AbortController(),
    temporary = lifetime.borrow({ signal: control.signal });
  const candidate = paragraph('Z');
  Object.defineProperty(candidate, 'text', {
    enumerable: true,
    get() {
      control.abort();
      return 'withdrawn';
    },
  });
  assert.throws(() => act(temporary, insert(candidate, g.root, 0)));
  assert.deepEqual(image(g), before);
  assert.equal(g.revision, 0);
  assert.equal(g.canUndo, false);
  assert.equal(act(g, move(a, g.root, 0)).changed, false);
  act(g, move(c, g.root, 1));
  assert.equal(order(g), 'ACBN');
  assert.equal(g.parent(c).parent, g.root);
  assert.throws(() => g.dispatch(remove(a), 0));
  act(g, { kind: 'undo' });
  assert.deepEqual(image(g), before);
  assert.equal(g.parent(c).parent, n);
  act(g, move(c, g.root, 3));
  assert.equal(g.canRedo, false);
  act(g, remove(n));
  assert.throws(() => act(g, insert({ ...K, id: 'N' }, g.root, 0)));
  assert.deepEqual(image(other), before);
  lifetime.dispose();
  assert.throws(() => g.type(a));
  assert.equal(other.revision, 0);
});

test('shared registered composition mount is available', () => {
  assert.equal(typeof createViews().mountComposition, 'function');
});

test('empty entry, registered stop, inherent minima and child-root entry', async (t) => {
  const { navigationForTopology } = await import('../navigation.ts');
  const registry = vocabulary();
  const g = graph(t, { root: 'K', blocks: [K], edges: [] }).borrow();
  const navigation = navigationForTopology(registry, g, g.root);
  assert.equal(navigation.enter(g.root).kind, 'stop');
  for (const [i, b] of blocks.slice(1, 4).entries()) act(g, insert(b, g.root, i));
  const [a, , n] = children(g);
  act(g, insert(blocks[4], n, 0));
  assert.deepEqual(image(g), image(graph(t).borrow()));
  assert.equal(navigation.enter(g.root).path.at(-1), a);
  assert.equal(navigationForTopology(registry, g, n).enter(n).path.at(-1), children(g, n)[0]);
  assert.equal(navigationForTopology(registry, g, g.root, () => false).enter(g.root).kind, 'stop');
  const host = registry.block(container);
  const gated = 'probe/gate@1',
    required = 'probe/required@1';
  registry.install({
    blocks: [
      { ...host, key: gated, navigation: { enter: () => [], step: () => 'stop' } },
      {
        ...host,
        key: required,
        roles: host.roles.map((r) =>
          r.name === 'content' && r.end === 'subject' ? { ...r, min: 1, max: 1 } : r,
        ),
      },
    ],
  });
  const make = (type, rest) =>
    native.createIndependentGraph(registry, {
      root: 'K',
      blocks: [{ ...K, type }, ...rest],
      edges: rest.map((b) => edge(b.id)),
    });
  assert.throws(() => make(required, []), /missing role/);
  assert.throws(() => make(required, blocks.slice(1, 3)), /maximum/);
  const exact = make(required, [blocks[1]]);
  t.after(() => exact.dispose());
  const held = exact.borrow();
  assert.throws(() => act(held, remove(children(held)[0])), /cardinality/);
  assert.throws(() => act(held, insert(blocks[2], held.root, 1)), /cardinality/);
  assert.equal(held.revision, 0);
  const lifetime = make(gated, [blocks[1]]);
  t.after(() => lifetime.dispose());
  const focus = 'probe/focus@1';
  registry.install({
    blocks: [{ ...host, key: focus, capabilities: [...host.capabilities, 'navigation.focus'] }],
  });
  const nontext = make(focus, []);
  t.after(() => nontext.dispose());
  const eligible = nontext.borrow();
  assert.equal(
    navigationForTopology(registry, eligible, eligible.root).enter(eligible.root).path.at(-1),
    eligible.root,
  );
  assert.throws(() => eligible.editor(eligible.root));
  const stopped = lifetime.borrow();
  assert.equal(navigationForTopology(registry, stopped, stopped.root).enter(stopped.root).kind, 'stop');
});

test('last authority check covers native edits and Undo, deltas use the restored activation', (t) => {
  const lifetime = graph(t),
    g = lifetime.borrow(),
    [a] = children(g);
  const prior = g.editor(a);
  const first = new AbortController(),
    p = lifetime.borrow({ signal: first.signal }).editor(a);
  assert.throws(() =>
    p.dispatch(
      {
        ...change('x'),
        get text() {
          first.abort();
          return 'x';
        },
      },
      0,
    ),
  );
  assert.equal(g.revision, 0);
  edit(g, a, change(' 🙂 '));
  assert.equal(prior.unitAt(2), 3);
  assert.equal(prior.scalarAt(3), 2);
  assert.equal(edit(g, a, change(' 🙂 ', 3)).changed, false);
  const second = new AbortController(),
    revocable = lifetime.borrow({ signal: second.signal }).editor(a);
  assert.throws(() =>
    revocable.dispatch({ kind: 'undo' }, 1, {
      get occurrence() {
        second.abort();
        return {};
      },
    }),
  );
  assert.equal(g.revision, 1);
  act(g, remove(a));
  act(g, { kind: 'undo' });
  const restored = children(g)[0],
    editor = g.editor(restored);
  assert.equal(editor.target, restored);
  let seen,
    during,
    rejected = false;
  editor.subscribe((delta) => {
    seen = delta;
    during = editor.publishing;
    try {
      lifetime.dispose();
    } catch {
      rejected = true;
    }
  });
  editor.subscribe(() => {
    throw Error('broken projection');
  });
  edit(g, restored, change('replaced', 3));
  assert.equal(seen.target, restored);
  assert.equal(seen, during);
  assert.equal(editor.publishing, undefined);
  assert.equal(rejected, true);
  assert.ok(lifetime.work().listenerFailures > 0);
  assert.throws(() => prior.read());
  act(g, { kind: 'undo' });
  assert.equal(editor.read(), ' 🙂 ');
  edit(g, restored, change('', 3));
  assert.equal(editor.read(), '');
  assert.equal(g.canRedo, false);
});

test('static Container needs no Text subscription, missing and failed providers release mounts', async (t) => {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<main/>', { pretendToBeVisual: true });
  t.after(() => dom.window.close());
  const surface = dom.window.document.querySelector('main');
  const lifetime = graph(t, { root: 'K', blocks: [K], edges: [] }),
    g = lifetime.borrow({ readOnly: true });
  assert.throws(() => createViews().mountComposition(g, g.root, surface), /Missing composition/);
  let releases = 0;
  const views = createViews(),
    abort = new AbortController();
  views.registerOrdered(container, (port) => {
    port.onClose(() => releases++);
    assert.equal(port.moveChild, undefined);
    port.host.textContent = 'static';
    if (releases === 0) throw Error('provider failed');
  });
  assert.throws(() => views.mountComposition(g, g.root, surface), /provider failed/);
  assert.equal(surface.childElementCount, 0);
  const release = views.mountComposition(
    lifetime.borrow({ readOnly: true, signal: abort.signal }),
    g.root,
    surface,
  );
  assert.equal(surface.textContent, 'static');
  abort.abort();
  release();
  assert.equal(surface.childElementCount, 0);
  views.mountComposition(g, g.root, surface);
  lifetime.dispose();
  assert.equal(surface.childElementCount, 0);
  assert.equal(releases, 3);
});

test('colliding singletons, receiving adoption and separate Document Opens stay independent', async (t) => {
  const { createResolver, memoryStorage, newDocument } = await import('../application/index.mjs');
  const { mediaServices } = await import('../media/convert.mjs');
  const storage = memoryStorage(),
    env = createResolver({ ...mediaServices(), storage });
  await storage.replace('demo.ink', null, JSON.stringify(newDocument(crypto.randomUUID(), 'Document')));
  const d = await env.openIndependentResource('demo.ink'),
    peer = await env.openIndependentResource('demo.ink');
  t.after(() => {
    d.close();
    peer.close();
  });
  const registry = native.createRegistry();
  registry.install(foundationBatch());
  const root = { owner: 'receiver', id: 'D' },
    child = { owner: 'receiver', id: 'T' };
  const runtime = native.createRuntime(registry, {
    blocks: [
      { ...root, type: types.document },
      { ...child, type: text, text: 'here' },
    ],
    edges: [{ from: root, role: 'content', to: child }],
  });
  t.after(() => runtime.dispose());
  const lifetime = graph(t),
    g = lifetime.borrow(),
    [a] = children(g);
  const start = [d.revision, peer.revision, d.dirty, peer.dirty];
  for (const value of ['one', 'two']) {
    const single = native.createIndependentBlock(registry, { owner: null, ...paragraph('A', value) });
    t.after(() => single.dispose());
    assert.throws(() => g.editor(single.reference), /Foreign/);
    assert.equal(single.editor.read(), value);
  }
  assert.throws(() =>
    runtime.adoptIndependentBlock(
      root,
      a,
      { parent: 'D', role: 'content', index: 1 },
      { sourceRevision: 0, targetRevision: 0 },
    ),
  );
  await d.save();
  const saved = (await storage.read('demo.ink')).bytes;
  edit(g, a, change('separate'));
  act(g, { kind: 'undo' });
  lifetime.dispose();
  assert.deepEqual([d.revision, peer.revision, d.dirty, peer.dirty], start);
  assert.deepEqual((await storage.read('demo.ink')).bytes, saved);
});

test('native typing work with 2 and 32 unrelated siblings', (t) => {
  function measure(count) {
    const texts = Array.from({ length: count + 1 }, (_, i) => paragraph('T' + i));
    const lifetime = graph(t, { root: 'K', blocks: [K, ...texts], edges: texts.map((b) => edge(b.id)) });
    const g = lifetime.borrow(),
      [target] = children(g);
    let structure = 0,
      deltas = 0;
    g.subscribeStructure(g.root, () => structure++);
    g.editor(target).subscribe(() => deltas++);
    const before = lifetime.work();
    edit(g, target, change('Ω'));
    const costs = Object.fromEntries(Object.entries(lifetime.work()).map(([k, v]) => [k, v - before[k]]));
    console.log(
      'siblings',
      count,
      'role deliveries',
      structure,
      'Text deltas',
      deltas,
      JSON.stringify(costs),
    );
    assert.equal(structure, 0);
    assert.equal(deltas, 1);
    assert.equal(costs.transactions, 1);
    assert.equal(costs.textReads + costs.markReads, 0);
    return costs;
  }
  assert.deepEqual(measure(2), measure(32));
});
