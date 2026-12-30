/** Native independent Gloss controls using disposable media leases.
 * Glossary. [Block](../../ontology/glossary.md#concept-block) is a native individual.
 * [Gap](../../ontology/glossary.md#term-text-gap) counts preceding Unicode scalars. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createIndependentGraph } from '../index.ts';
import { mediaServices } from '../media/convert.mjs';
import { newDocument, createResolver, memoryStorage, commandKey } from '../application/index.mjs';
import * as extension from '../extensions/gloss.mts';
const { gloss, glossMember } = extension;
const G = { id: 'G', type: gloss.container };
const text = (id, value = '') => ({ id, type: 'core/text@1', text: value });
const container = (id) => ({ id, type: 'core/container@1', settings: { label: ' G: Ω ' } });
const edge = (to, from = 'G') => ({ from, to, role: 'content' });
const empty = { root: 'G', blocks: [G], edges: [] };
const children = (g, p = g.root) => g.targets(p, 'content');
const act = (g, cmd) => g.dispatch(cmd, g.revision);
const insert = (g, block, parent = g.root, index = children(g, parent).length) =>
  act(g, { kind: 'insert', block, parent, index });
const replace = (value, end = 0) => ({ kind: 'replace', text: value, start: 0, end });
const mark = (type, start, end) => ({ kind: 'annotate', type: 'core/' + type + '@1', start, end });
const undo = (l, key = 'undo') =>
  l.dispatch(l.root, commandKey(key), {}, { epoch: l.epoch, revision: l.revision });
const uses = (l) => l.semantics.properties(gloss.use);
async function fixture(t, authorize) {
  const services = mediaServices(),
    storage = memoryStorage(),
    file = newDocument(crypto.randomUUID(), 'five words again');
  await storage.replace('Source.ink', null, JSON.stringify(file));
  const resolver = createResolver({ ...services, storage, authorize });
  const open = () => resolver.openIndependentResource('Source.ink');
  const l = await open();
  t.after(() => {
    if (!l.closed) l.close({ discard: true });
  });
  const read = async () => JSON.parse((await storage.read('Source.ink')).bytes);
  const range = { block: l.first.id, start: 5, end: 10 };
  const start = () => extension.beginGlossDraft(services.registry, l, range);
  return { services, l, open, start, read, range };
}
test('D5 same declaration admits an empty root then ordered native descendants', () => {
  const { registry } = mediaServices();
  const lifetime = createIndependentGraph(registry, empty),
    g = lifetime.borrow();
  assert.equal(g.root.owner, null);
  insert(g, container('N'));
  insert(g, text('C'), children(g)[0]);
  assert.equal(children(g, children(g)[0])[0].id, 'C');
  assert.throws(() => act(g, { kind: 'remove', child: g.root }));
  assert.throws(() => insert(g, { ...G, id: 'other' }));
  lifetime.dispose();
});
test('Type and Text share native history without a Document effect', async (t) => {
  const { l, start } = await fixture(t);
  const draft = start(),
    g = draft.graph;
  const a = g.editor(children(g)[0]);
  draft.setType('atelier: Ω');
  a.dispatch(replace('workshop Ω🙂'), g.revision);
  draft.setType('');
  assert.equal(draft.type(), undefined);
  a.dispatch({ kind: 'undo' }, g.revision);
  assert.equal(draft.type(), 'atelier: Ω');
  act(g, { kind: 'undo' });
  assert.equal(a.read(), '');
  assert.equal(l.revision, 0);
  assert.equal(draft.captures, 0);
  draft.discard();
});
test('R4 one receiving edit preserves two overlapping local marks plus the exact first use', async (t) => {
  const { l, start, read, open } = await fixture(t);
  const draft = start(),
    g = draft.graph,
    editor = g.editor(children(g)[0]);
  for (const operation of [replace('abcd'), mark('bold', 0, 3), mark('italic', 1, 4)])
    editor.dispatch(operation, g.revision);
  let deliveries = 0;
  l.subscribeOwner('revision', () => deliveries++);
  const result = draft.commit();
  assert.equal(deliveries, 1);
  assert.equal(l.revision, 1);
  const props = l.semantics.properties();
  assert.equal(props.length, 3);
  assert.equal(uses(l)[0].value, result.id);
  const block = children(l, result)[0];
  assert.deepEqual(
    props
      .slice(0, 2)
      .map((p) => [p.type, p.owner.block, p.segments[0].anchor.start, p.segments[0].anchor.end]),
    [
      ['core/bold@1', block.id, 0, 3],
      ['core/italic@1', block.id, 1, 4],
    ],
  );
  assert.equal(new Set(props.map((p) => p.id)).size, 3);
  assert.equal(new Set(props.flatMap((p) => p.segments.map((s) => s.id))).size, 3);
  undo(l);
  assert.equal(l.semantics.properties().length, 0);
  undo(l, 'redo');
  assert.deepEqual(l.semantics.properties(), props);
  await l.save();
  const saved = await read();
  l.close();
  const again = await open();
  assert.equal(again.semantics.properties().length, 3);
  await again.save();
  assert.deepEqual((await read()).standoff, saved.standoff);
  again.close();
  console.log('R4', JSON.stringify(props));
});
import { inkInsert, inkDelete } from '../extensions/ink-repertoire-commands.mts';
import { StandoffCatalogue } from '../core/standoff.ts';
import { argumentsOf } from '../application/index.mjs';
import { withLocalIntent, observeFirstInstallation } from '../core/local-references.ts';
const send = (l, ref, key, args = {}) => l.dispatch(ref, key, args, { epoch: l.epoch, revision: l.revision });
const change = (l, ref, start, end, text) => send(l, ref, commandKey('replace'), { start, end, text });
const roots = (l) => l.targets(l.root, gloss.role);
function additional(l) {
  send(l, l.root, inkInsert, { type: 'core/text@1' });
  return children(l).at(-1);
}
/** The native counters remain separate from deliberate qualification reads. */
function state(l) {
  return [
    l.revision,
    l.dirty,
    l.oldestUndoableRevision,
    l.work().transactions,
    roots(l),
    l.semantics.properties(),
  ];
}
function refused(l, run, pattern) {
  const before = state(l);
  assert.throws(run, pattern);
  assert.deepEqual(state(l), before);
}
test('D5 no vocabulary shortcut, required child, foreign address, root movement and stale activation', () => {
  const sample = glossMember();
  const fixture = {
    ...sample,
    role: 'trial/items@1',
    descriptors: [],
    use: { ...sample.use, key: 'trial/use@1' },
    authoring: undefined,
    receiver: {
      ...sample.receiver,
      key: 'trial/host@1',
      capabilities: ['trial/host@1', 'composition.host'],
      roles: sample.receiver.roles.map((role) => ({ ...role, min: 1 })),
    },
  };
  const trial = { ...empty, blocks: [{ id: 'G', type: fixture.receiver.key }] };
  const valid = { ...trial, blocks: [...trial.blocks, text('X')], edges: [edge('X')] };
  const opt = mediaServices([fixture]).registry;
  assert.throws(() => createIndependentGraph(opt, trial), /missing role/);
  assert.throws(() =>
    createIndependentGraph(mediaServices([{ ...fixture, independentRoot: undefined }]).registry, valid),
  );
  const hold = createIndependentGraph(opt, valid);
  const g = hold.borrow();
  assert.throws(() => act(g, { kind: 'remove', child: children(g)[0] }));
  assert.equal(g.revision, 0);
  hold.dispose();
  const registry = mediaServices().registry;
  assert.throws(() =>
    createIndependentGraph(registry, { root: 'K', blocks: [container('K'), G], edges: [edge('G', 'K')] }),
  );
  const one = createIndependentGraph(registry, empty),
    two = createIndependentGraph(registry, empty);
  const graph = one.borrow();
  insert(graph, container('N'));
  const child = children(graph)[0];
  assert.throws(() => act(graph, { kind: 'move', parent: child, child: graph.root, index: 0 }));
  for (const ref of [two.borrow().root, { ...graph.root }]) assert.throws(() => graph.type(ref));
  act(graph, { kind: 'remove', child });
  act(graph, { kind: 'undo' });
  assert.throws(() => graph.type(child));
  assert.equal(children(graph)[0].id, child.id);
  one.dispose();
  two.dispose();
});
test('empty Gloss, closed profile and revocable sibling presentation', async (t) => {
  const { l, start } = await fixture(t);
  const draft = start(),
    g = draft.graph;
  const scope = new AbortController(),
    sibling = draft.borrow(scope.signal);
  const a = children(g)[0],
    editor = sibling.editor(a);
  scope.abort();
  assert.throws(() => editor.dispatch(replace('late'), 0));
  const live = g.editor(a);
  refused(l, () => insert(g, Object.defineProperty(text('bad'), 'opaque', { value: 42 })), /opaque/);
  for (const [name, block] of [
    ['opaque', { ...text('bad'), properties: [{ id: 'p', type: gloss.type, value: 'X', opaque: true }] }],
    ['external', { ...container('bad'), settings: { external: 'G' } }],
    ['links', { ...text('bad'), links: ['other'] }],
    ['relationship', { ...text('bad'), relationship: 'other' }],
    ['descriptor', { ...text('bad'), properties: [{ id: 'P', type: gloss.type, value: 'X' }] }],
    ['missing', { id: 'bad', type: 'missing/provider@1' }],
  ])
    refused(l, () => insert(g, block), new RegExp(name));
  for (const invalid of [
    { meta: { origin: 'G' } },
    { value: false },
    { point: 'left' },
    { point: 'right' },
    { block: 'other' },
    { type: gloss.use },
  ])
    refused(l, () => live.dispatch({ ...mark('bold', 0, 1), ...invalid }, 0), /Unsupported/);
  assert.throws(() => draft.setType('  '));
  assert.equal(g.revision, 0);
  act(g, { kind: 'remove', child: a });
  assert.equal(children(l, draft.commit()).length, 0);
  assert.equal(uses(l).length, 1);
  assert.throws(() => g.type(g.root));
});
/** Compare authored values under one independently constructed ID map.
 * Property and Segment handles are separately unique. Strict equality of the
 * receiving image is tested again after replay, without any normalisation. */
function inventory(l, root) {
  const records = [];
  function visit(ref) {
    const type = l.type(ref);
    const list = type === 'core/text@1' ? [] : children(l, ref);
    records.push({
      id: ref.id,
      type,
      properties: l.blockProperties(ref),
      settings: l.settings(ref),
      text: type === 'core/text@1' ? l.editor(ref).read() : undefined,
      sequence: list.map((r) => r.id),
    });
    list.forEach(visit);
  }
  visit(root);
  return { records, properties: l.semantics.properties() };
}
test('principal five Blocks, deliberate order, exact marked Unicode, one writer and independent wire', async (t) => {
  const { l, start, read, open, services } = await fixture(t);
  send(l, l.first, commandKey('annotate'), { type: 'core/italic@1', start: 0, end: 4 });
  await l.save();
  const before = await read(),
    d0 = state(l);
  const draft = start(),
    g = draft.graph,
    a = children(g)[0],
    editor = g.editor(a);
  draft.setType('atelier');
  editor.dispatch(replace('workshop Ω🙂'), g.revision);
  editor.dispatch(mark('bold', 10, 11), g.revision);
  insert(g, text('text', '  B  '));
  insert(g, container('N'));
  const [, b, n] = children(g);
  insert(g, text('C', 'C'), n);
  act(g, { kind: 'move', child: b, parent: g.root, index: 0 });
  act(g, { kind: 'undo' });
  assert.deepEqual(children(g), [a, b, n]);
  act(g, { kind: 'redo' });
  assert.deepEqual(children(g), [b, a, n]);
  const descriptor = g.blockProperties(g.root)[0];
  assert.equal(g.canUndo, true);
  assert.equal(g.canRedo, false);
  assert.deepEqual(state(l), d0);
  await l.save();
  assert.deepEqual(await read(), before);
  const observations = [];
  const stop = l.subscribeOwner('revision', () => observations.push(inventory(l, roots(l)[0])));
  const result = draft.commit();
  stop();
  const actual = inventory(l, result);
  assert.deepEqual(observations, [actual]);
  const { records, properties } = actual;
  const [root, B, A, N, C] = records;
  assert.equal(new Set(records.map((x) => x.id)).size, 5);
  assert.ok(records.every((x) => !['G', 'A', 'text', 'N', 'C', l.root.id].includes(x.id)));
  assert.deepEqual(
    records.map((x) => x.type),
    [gloss.container, 'core/text@1', 'core/text@1', 'core/container@1', 'core/text@1'],
  );
  assert.deepEqual(
    records.map((x) => x.sequence),
    [[B.id, A.id, N.id], [], [], [C.id], []],
  );
  assert.deepEqual(
    records.map((x) => x.text),
    [undefined, '  B  ', 'workshop Ω🙂', undefined, 'C'],
  );
  assert.deepEqual(
    records.map((x) => x.settings),
    [{}, {}, {}, container('N').settings, {}],
  );
  assert.notEqual(root.properties[0].id, descriptor.id);
  assert.deepEqual(
    records.map((x) => x.properties),
    [[{ ...descriptor, id: root.properties[0].id }], [], [], [], []],
  );
  assert.deepEqual(properties[0], d0[5][0]);
  const [, bold, use] = properties;
  assert.deepEqual(properties, [
    properties[0],
    {
      document: l.owner,
      id: bold.id,
      type: 'core/bold@1',
      order: bold.order,
      value: true,
      meta: {},
      owner: { kind: 'block', block: A.id },
      segments: [
        { id: bold.segments[0].id, order: 0, block: A.id, anchor: { kind: 'range', start: 10, end: 11 } },
      ],
    },
    {
      document: l.owner,
      id: use.id,
      type: gloss.use,
      order: use.order,
      value: root.id,
      meta: {},
      owner: { kind: 'document' },
      segments: [
        { id: use.segments[0].id, order: 0, block: l.first.id, anchor: { kind: 'range', start: 5, end: 10 } },
      ],
    },
  ]);
  assert.equal(l.editor(l.first).read(), 'five words again');
  assert.equal(l.revision, d0[0] + 1);
  assert.equal(l.work().transactions, d0[3] + 1);
  assert.equal(l.dirty, true);
  assert.deepEqual(await read(), before);
  undo(l);
  assert.deepEqual(roots(l), []);
  assert.deepEqual(l.semantics.properties(), d0[5]);
  assert.equal(l.dirty, false);
  undo(l, 'redo');
  assert.deepEqual(inventory(l, result), actual);
  assert.equal(l.revision, d0[0] + 3);
  assert.equal(draft.captures, 1);
  await l.save();
  const saved = await read();
  assert.equal(saved.relations.length, before.relations.length + 5);
  assert.equal(saved.blocks.length, before.blocks.length + 5);
  console.log('principal', JSON.stringify(actual));
  l.close();
  const next = await open();
  assert.deepEqual(inventory(next, result), actual);
  await next.save();
  assert.deepEqual(await read(), saved);
  change(next, next.first, 5, 10, 'longer');
  assert.equal(uses(next)[0].id, use.id);
  assert.equal(uses(next)[0].segments[0].id, use.segments[0].id);
  change(next, next.first, 5, 11, '');
  assert.equal(uses(next).length, 0);
  assert.deepEqual(roots(next), [result]);
  const preview = extension.previewRemoval(next, services.registry, result);
  extension.confirmRemoval(next, preview);
  assert.equal(roots(next).length, 0);
  undo(next);
  assert.deepEqual(inventory(next, result).records, records);
  next.close({ discard: true });
});
test('R1 distinguish changed revision, equal-looking replacement, retirement, fresh nomination and withdrawal', async (t) => {
  const { l, start, range, open } = await fixture(t);
  const other = additional(l);
  const d = start();
  d.setType('kept');
  change(l, other, 0, 0, 'untouched peer');
  assert.equal(d.status(), 'reconfirm');
  refused(l, () => d.commit());
  d.reconfirm();
  assert.equal(d.status(), 'ready');
  assert.equal(d.captures, 0);
  d.commit();
  assert.equal(uses(l).length, 1);
  assert.equal(l.editor(other).read(), 'untouched peer');
  const next = start();
  change(l, l.first, 5, 10, '');
  change(l, l.first, 5, 5, 'words');
  assert.equal(next.status(), 'changed');
  refused(l, () => next.reconfirm());
  refused(l, () => next.commit());
  next.selectSource(range);
  send(l, l.first, inkDelete);
  assert.equal(next.status(), 'unavailable');
  refused(l, () => next.commit());
  undo(l);
  assert.equal(next.status(), 'changed');
  next.selectSource({ block: other.id, start: 0, end: 9 });
  next.commit();
  assert.equal(uses(l).at(-1).segments[0].block, other.id);
  const last = start();
  last.setType('before close');
  const sibling = await open();
  l.close({ discard: true });
  assert.equal(last.status(), 'withdrawn');
  assert.throws(() => last.selectSource(range));
  refused(sibling, () => last.commit());
  assert.equal(last.type(), 'before close');
  last.discard();
  sibling.close();
});
test('R1 last actual structure grant follows source and seed checks, reentry and newer draft refuse', async (t) => {
  let hook = () => true;
  const { l, start } = await fixture(t, (grant) => hook(grant));
  const peer = additional(l),
    d = start();
  const g = d.graph,
    editor = g.editor(children(g)[0]);
  editor.dispatch(replace('abcd'), 0);
  editor.dispatch(mark('bold', 0, 3), 1);
  const log = [];
  for (const [kind, id] of [
    ['structure', l.root.id],
    ['edit', l.root.id],
    ['edit', l.first.id],
  ]) {
    let denied = false;
    hook = ({ action, target }) => !(action === kind && target.id === id && (denied = true));
    refused(l, () => d.commit());
    assert.ok(denied);
  }
  let race = false;
  hook = ({ action, target }) => {
    log.push([action, target.id]);
    if (action === 'structure' && log.some(([kind, id]) => kind === 'edit' && id === l.root.id)) {
      race = true;
      assert.throws(() => d.commit());
      assert.throws(() => d.discard());
      editor.dispatch(replace('late '), g.revision);
    }
    return true;
  };
  refused(l, () => d.commit(), /Draft changed/);
  assert.ok(race);
  assert.equal(editor.read(), 'late abcd');
  console.log('actual final grants', JSON.stringify(log));
  const controller = new AbortController();
  let checked = false;
  hook = ({ action, target }) => {
    if (action === 'edit' && target.id === l.root.id) checked = true;
    if (checked && action === 'structure') controller.abort();
    return true;
  };
  refused(l, () => d.commit(controller.signal));
  assert.equal(d.status(), 'ready');
  hook = ({ action, target }) => action !== 'edit' || target.id !== peer.id;
  d.commit();
  assert.equal(uses(l).length, 1);
  assert.equal(d.status(), 'committed');
});
test('R3 observer failure and missing public return after install cannot duplicate Commit', async (t) => {
  const { l, range, services } = await fixture(t);
  // A fixture wrapper drops the real synchronous return after native publication.
  const lost = Object.create(l, {
    dispatch: {
      value(...args) {
        l.dispatch(...args);
        throw Error('lost return');
      },
    },
  });
  const draft = extension.beginGlossDraft(services.registry, lost, range);
  let delivered = 0;
  l.subscribeOwner('revision', () => {
    delivered++;
    throw Error('subscriber failed');
  });
  const root = draft.commit();
  assert.deepEqual(roots(l), [root]);
  assert.equal(delivered, 1);
  assert.equal(draft.status(), 'committed');
  refused(l, () => draft.commit());
  assert.equal(draft.captures, 1);
});
test('R3 later draft edit from publication remains separately available', async (t) => {
  const { l, start } = await fixture(t);
  const draft = start(),
    g = draft.graph,
    a = g.editor(children(g)[0]);
  l.subscribeOwner('revision', () => a.dispatch(replace('later'), g.revision));
  const result = draft.commit();
  assert.equal(draft.status(), 'retained');
  assert.equal(a.read(), 'later');
  assert.equal(l.editor(children(l, result)[0]).read(), '');
  refused(l, () => draft.commit());
  draft.discard();
});
test('R3 installer fault seals writer, blocks retry and discard, retains independent work', async (t) => {
  const { l, start } = await fixture(t);
  const draft = start();
  draft.setType('retained');
  let notifications = 0;
  l.subscribeOwner('revision', () => notifications++);
  const original = StandoffCatalogue.prototype.installSemanticPatch;
  try {
    StandoffCatalogue.prototype.installSemanticPatch = function () {
      throw Error('fixture interruption');
    };
    assert.throws(() => draft.commit(), /unresolved/);
  } finally {
    StandoffCatalogue.prototype.installSemanticPatch = original;
  }
  assert.equal(notifications, 0);
  assert.equal(draft.status(), 'unresolved');
  assert.match(draft.inspect(), /interrupted/);
  assert.equal(draft.type(), 'retained');
  assert.throws(() => draft.commit());
  assert.throws(() => draft.discard());
  assert.throws(() => l.revision);
});
test('tiny input accounting excludes unrelated Document size and full captures', async (t) => {
  const runs = [];
  for (const count of [0, 8]) {
    const { l, start } = await fixture(t);
    for (let index = 0; index < count; index++) additional(l);
    const draft = start(),
      g = draft.graph,
      a = g.editor(children(g)[0]);
    const before = l.work(),
      local = draft.work();
    let deliveries = 0;
    a.subscribe(() => deliveries++);
    a.dispatch(replace('Ω'), 0);
    const after = draft.work();
    assert.deepEqual(l.work(), before);
    assert.equal(draft.captures, 0);
    assert.equal(deliveries, 1);
    const delta = Object.fromEntries(
      Object.entries(after)
        .filter(([k, v]) => v !== local[k])
        .map(([k, v]) => [k, v - local[k]]),
    );
    runs.push(delta);
    assert.equal(delta.transactions, 1);
    draft.commit();
    assert.equal(draft.captures, 1);
  }
  assert.deepEqual(runs[0], runs[1]);
  console.log('Ω local increments for 0 and 8 peers, D counters unchanged', JSON.stringify(runs));
});
test('cold and staged receiver reject malformed membership, generic seed, collision, old endpoint and second member', async (t) => {
  const { services, l, read, start } = await fixture(t);
  const root = start().commit();
  await l.save();
  const wire = await read();
  const before = wire.relations.find((r) => r.role === gloss.role);
  for (const deform of [
    (f) =>
      f.relations.splice(
        f.relations.findIndex((r) => r.id === before.id),
        1,
      ),
    (f, r) => (r.role = 'content'),
    (f, r) => (r.subject = 'text'),
    (f, r) => (r.object.owner = 'another'),
    (f, r) => f.relations.push({ ...r, id: crypto.randomUUID(), order: 1 }),
  ]) {
    const changed = structuredClone(wire);
    deform(
      changed,
      changed.relations.find((r) => r.id === before.id),
    );
    const storage = memoryStorage();
    await storage.replace('Bad.ink', null, JSON.stringify(changed));
    await assert.rejects(createResolver({ ...services, storage }).openIndependentResource('Bad.ink'));
  }
  let alter = () => {};
  services.commands.register({
    key: 'trial/joint@1',
    action: 'structure',
    contextual: true,
    targetKind: 'standoff.text',
    args: argumentsOf(),
    prepare() {
      // Fixture-only internal provider challenges the same protected boundary.
      const seed = {
        type: gloss.use,
        value: 'G',
        meta: {},
        owner: { kind: 'document' },
        segments: [{ block: 'text', order: 0, anchor: { kind: 'range', start: 5, end: 10 } }],
      };
      const plan = {
        kind: 'assemble',
        create: [text('A', 'abc'), G, container('N')],
        place: [
          { child: 'G', parent: l.root.id, role: gloss.role, index: 1 },
          { child: 'N', parent: 'G', role: 'content', index: 0 },
          { child: 'A', parent: 'N', role: 'content', index: 0 },
        ],
        standoff: [],
      };
      const mode = alter(plan, seed);
      if (mode === 'wire') return { ...plan, joint: true };
      if (mode !== 'ordinary') observeFirstInstallation(plan);
      return withLocalIntent(plan, { kind: 'first', epoch: l.epoch, seed });
    },
  });
  const invoke = () => send(l, l.first, 'trial/joint@1');
  for (const perturb of [
    () => 'wire',
    () => 'ordinary',
    (p, s) => (s.value = root.id),
    (p, s) => (s.segments[0].block = 'A'),
    (p, s) => p.standoff.push(s),
    (p) => (p.create[0] = { ...G, id: 'A' }),
    (p) => (p.create[0] = text('text', 'abc')),
    (p) => (p.place[2].child = 'text'),
    (p) => (p.place[2].parent = l.root.id),
    (p) => (p.place[0].parent = root.id),
    (p) => (p.place[0].role = 'content'),
    (p) => (p.place[1].parent = 'N'),
    (p) => (p.retire = [root.id]),
    (p) => (p.truncate = { block: 'text', at: 5 }),
    (p) =>
      p.standoff.push({
        type: 'core/bold@1',
        value: true,
        meta: {},
        owner: { kind: 'block', block: 'A' },
        segments: [{ block: 'text', order: 0, anchor: { kind: 'range', start: 1, end: 2 } }],
      }),
  ]) {
    alter = perturb;
    refused(l, invoke);
  }
  alter = () => {};
  invoke();
  assert.equal(roots(l)[1].id, 'G');
  assert.equal(uses(l)[1].value, 'G');
  assert.equal(children(l, children(l, roots(l)[1])[0])[0].id, 'A');
  undo(l);
  refused(l, invoke);
});
test('registration identity, provider reentry and source expiry during actual invocation', async (t) => {
  const { services, l, range } = await fixture(t);
  const foreign = extension.beginGlossDraft(mediaServices().registry, l, range);
  refused(l, () => foreign.commit(), /provider/);
  foreign.discard();
  let onRead;
  const registry = {
    ...services.registry,
    annotation(key) {
      if (onRead) {
        const run = onRead;
        onRead = undefined;
        run();
      }
      return services.registry.annotation(key);
    },
  };
  const d = extension.beginGlossDraft(registry, l, range);
  onRead = () => d.setType('intervening');
  refused(l, () => d.commit(), /Draft changed/);
  assert.equal(d.type(), 'intervening');
  onRead = () => change(l, l.first, 0, 0, 'x');
  assert.throws(() => d.commit());
  assert.equal(l.revision, 1);
  assert.equal(roots(l).length, 0);
  assert.equal(d.status(), 'changed');
  d.selectSource({ ...range, start: 6, end: 11 });
  onRead = () => l.close({ discard: true });
  assert.throws(() => d.commit());
  assert.equal(d.status(), 'withdrawn');
  d.discard();
});
test('retired marked Text stays outside captured image, replay gets fresh activation and placement', async (t) => {
  const { start, l } = await fixture(t);
  const d = start(),
    g = d.graph;
  const old = children(g)[0],
    a = g.editor(old);
  a.dispatch(replace('abc'), 0);
  a.dispatch(mark('bold', 0, 2), 1);
  act(g, { kind: 'remove', child: old });
  act(g, { kind: 'undo' });
  assert.throws(() => a.read());
  assert.equal(g.editor(children(g)[0]).marks().length, 1);
  act(g, { kind: 'redo' });
  const root = d.commit();
  assert.equal(d.status(), 'committed');
  assert.deepEqual(children(l, root), []);
  assert.deepEqual(l.semantics.properties(), uses(l));
});
test('R3 compare receiver by identity after publication, no retry on incomplete delivery', async (t) => {
  const { l, services, range } = await fixture(t);
  // Fixture-only reader hides one installed mark after acknowledgement.
  const defective = Object.create(l, {
    semantics: {
      value: {
        property() {
          return undefined;
        },
      },
    },
  });
  const d = extension.beginGlossDraft(services.registry, defective, range);
  d.setType('kept');
  const result = d.commit();
  assert.deepEqual(roots(l), [result]);
  assert.equal(d.status(), 'retained');
  assert.match(d.notice, /Native range/);
  assert.equal(d.type(), 'kept');
  refused(l, () => d.commit());
  d.discard();
});

test('Q1 hidden annotation metadata refuses before projection on a valid native range', async (t) => {
  const { l, start, read } = await fixture(t);
  const draft = start(),
    g = draft.graph,
    a = g.editor(children(g)[0]);
  a.dispatch(replace('abcd'), g.revision);
  // Leave a redo branch that an unintended successful annotation would destroy.
  draft.setType('redo witness');
  act(g, { kind: 'undo' });
  let local = 0,
    textChanges = 0,
    receiving = 0;
  g.subscribe(() => local++);
  a.subscribe(() => textChanges++);
  l.subscribeOwner('revision', () => receiving++);
  const image = async () => ({
    G: [
      g.revision,
      g.canUndo,
      g.canRedo,
      draft.work().transactions,
      local,
      textChanges,
      children(g),
      g.blockProperties(g.root),
      a.read(),
      a.marks(),
      draft.captures,
    ],
    D: [
      state(l),
      receiving,
      l.editor(l.first).read(),
      l
        .describe(l.root)
        .filter((c) => c.action === 'history')
        .map((c) => [c.key, c.available]),
      await read(),
    ],
  });
  const before = await image();
  const intent = mark('bold', 0, 1);
  Object.defineProperty(intent, 'meta', { enumerable: false, value: { origin: 'unsupported' } });
  let refusal;
  try {
    a.dispatch(intent, g.revision);
  } catch (error) {
    refusal = error.message;
  }
  const after = await image();
  console.log(
    'Q1',
    JSON.stringify({
      before: before.G,
      after: after.G,
      refusal,
      receivingUnchanged: JSON.stringify(before.D) === JSON.stringify(after.D),
      history: after.D[3],
    }),
  );
  assert.match(refusal ?? '', /Unsupported annotation\.meta/);
  assert.deepEqual(after, before);
  a.dispatch(mark('bold', 0, 1), g.revision);
  const positive = await image();
  assert.deepEqual(positive.D, before.D);
  assert.deepEqual(positive.G.slice(0, 6), [before.G[0] + 1, true, false, before.G[3] + 1, 1, 1]);
  assert.deepEqual(
    a.marks().map(({ type, start, end }) => [type, start, end]),
    [['core/bold@1', 0, 1]],
  );
  assert.equal(draft.captures, 0);
  console.log('Q1 valid', JSON.stringify(positive.G));
  act(g, { kind: 'undo' });
  assert.equal(a.marks().length, 0);
  assert.ok(g.canRedo);
  draft.discard();
});
