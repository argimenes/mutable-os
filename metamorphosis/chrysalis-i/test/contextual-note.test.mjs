/** DW-018. Exercise the native command, admission and persistence through real leases.
 * Glossary. [Gap](../../ontology/glossary.md#term-text-gap) counts Unicode scalars from source start.
 * [Lease](../../ontology/glossary.md#term-lease) is one actor's access to one resident writer. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { mediaServices } from '../media/convert.mjs';
import { commandKey, createResolver, memoryStorage } from '../application/index.mjs';
import { createRuntime } from '../index.ts';
import { commandAdmission } from '../application/commands.mts';
import { createResidentLease } from '../application/lease.mts';
import { types } from '../extensions/foundation.ts';
import { inkBlocks, inkMarks, inkNoteEdges } from '../extensions/ink-repertoire.mts';
import { inkAddNote, inkInsert } from '../extensions/ink-repertoire-commands.mts';
import * as notes from '../extensions/ink-note-composition.mts';

const [north, south] = inkNoteEdges;
const wording = 'A😀e\u0301Z';
const send = (l, target, key, args = {}) =>
  l.dispatch(target, key, args, { epoch: l.epoch, revision: l.revision });
const replay = (l, direction) => send(l, l.root, commandKey(direction));
const insert = (l, ref, text) => send(l, ref, commandKey('replace'), { start: 0, end: 0, text });
const children = (l, parent) => l.targets(parent, 'content');
const use = (l) => l.semantics.properties(inkMarks.note)[0];

/** The Page and its source are both real stock insertions, including on a disabled writer. */
function seedPage(l) {
  send(l, l.root, inkInsert, { type: inkBlocks.page });
  const page = children(l, l.root).find((b) => l.type(b) === inkBlocks.page);
  const source = children(l, page)[0];
  insert(l, source, wording);
  return { page, source };
}
async function fixture(t) {
  const services = mediaServices(),
    storage = memoryStorage(),
    grants = [];
  const resolver = createResolver({
    ...services,
    storage,
    authorize: ({ action, target }) => {
      grants.push([action, target.id]);
      return true;
    },
  });
  const l = await resolver.create('Source.ink');
  t.after(() => {
    if (!l.closed) l.close({ discard: true });
  });
  const { page, source } = seedPage(l);
  await l.save();
  return {
    l,
    registry: services.registry,
    page,
    source,
    grants,
    read: async () => JSON.parse((await storage.read('Source.ink')).bytes),
    open: () => resolver.openIndependentResource('Source.ink'),
  };
}
function compose(registry, l, rich = false) {
  const draft = notes.beginNoteDraft(registry, l),
    g = draft.graph,
    editor = g.editor(g.root);
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'abcd' }, g.revision);
  if (rich)
    for (const [type, start, end] of [
      [types.bold, 0, 3],
      [types.italic, 1, 4],
    ])
      editor.dispatch({ kind: 'annotate', type, start, end }, g.revision);
  assert.equal(draft.captures, 0);
  return draft;
}
function choose(l, source, role, affinity) {
  const point = notes.captureNotePoint(l, source, 4);
  assert.equal(point.character, 3);
  return notes.chooseNotePlacement(point, role, affinity);
}
/** Observe complete snapshots outside approval callbacks. No assertions hidden in listeners. */
function inventory(l, page) {
  return [
    l.semantics.properties(),
    inkNoteEdges.map((r) =>
      l.targets(page, r).map((g) => [g.id, children(l, g).map((n) => [n.id, l.editor(n).read()])]),
    ),
  ];
}
test('N1 plain north and marked south install coherently and replay exactly', async (t) => {
  const { l, page, source, registry, grants } = await fixture(t);
  for (const [role, affinity, rich] of [
    [north, 'after', false],
    [south, 'before', true],
  ]) {
    if (rich) {
      send(l, page, inkAddNote, { role });
      insert(l, children(l, l.targets(page, role)[0])[0], 'abcd');
      await l.save();
    }
    const prior = inventory(l, page),
      rev = l.revision,
      work = l.work().transactions;
    const draft = compose(registry, l, rich),
      choice = choose(l, source, role, affinity);
    const publications = [];
    const off = l.subscribeOwner('revision', () =>
      publications.push([l.revision, l.dirty, inventory(l, page)]),
    );
    grants.length = 0;
    assert.equal(l.dirty, false);
    const n = draft.commit(choice);
    off();
    const after = inventory(l, page);
    assert.deepEqual(publications, [[rev + 1, true, after]]);
    assert.equal(l.work().transactions, work + 1);
    assert.equal(draft.captures, 1);
    assert.deepEqual(grants.slice(-3), [
      ['edit', source.id],
      ['edit', l.root.id],
      ['structure', l.root.id],
    ]);
    const groups = l.targets(page, role),
      group = groups[0];
    assert.equal(groups.length, 1);
    assert.equal(l.type(group), inkBlocks.notes);
    const members = children(l, group);
    assert.equal(members.length, rich ? 2 : 1);
    assert.equal(members.at(-1).id, n.id);
    if (rich) assert.deepEqual(after[1][1][0][1][0], prior[1][1][0][1][0]);
    assert.equal(l.editor(n).read(), 'abcd');
    const properties = l.semantics.properties().slice(prior[0].length),
      point = properties.pop();
    assert.deepEqual(
      properties.map((p) => [p.type, p.owner.block, p.segments[0].block, p.segments[0].anchor]),
      rich
        ? [
            [types.bold, n.id, n.id, { kind: 'range', start: 0, end: 3 }],
            [types.italic, n.id, n.id, { kind: 'range', start: 1, end: 4 }],
          ]
        : [],
    );
    assert.equal(point.type, inkMarks.note);
    assert.equal(point.value, n.id);
    assert.deepEqual(point.owner, { kind: 'block', block: source.id });
    assert.equal(point.segments.length, 1);
    assert.equal(point.segments[0].block, source.id);
    assert.deepEqual(point.segments[0].anchor, { kind: 'point', at: 4, affinity });
    assert.equal(l.editor(source).read(), wording);
    console.log(role, affinity, JSON.stringify({ grants, point, publications: publications.length }));
    replay(l, 'undo');
    assert.equal(l.dirty, false);
    assert.deepEqual(inventory(l, page), prior);
    replay(l, 'redo');
    assert.deepEqual(inventory(l, page), after);
    await l.save();
  }
});

/** Use the normal admission service. Interpose only at its two actual seams to
 * deliver a ticket through a sibling lease or redirect the detached placement.
 * The resolver normally enables semantic editing, so build this resident with
 * the native runtime option explicitly set. There is no storage in N2. */
function residentFixture(t, semanticAuthoring) {
  const { registry, commands } = mediaServices(),
    admission = commandAdmission(commands);
  const owner = crypto.randomUUID(),
    root = { owner, id: 'root' },
    first = { owner, id: 'text' };
  const runtime = createRuntime(
    registry,
    {
      blocks: [
        { ...root, type: types.document },
        { ...first, type: types.text, text: '' },
      ],
      edges: [{ from: root, role: 'content', to: first }],
    },
    { semanticAuthoring, blockProperties: true, historyLimit: 512 },
  );
  const resident = {
    owner,
    root: root.id,
    first,
    runtime,
    authority: runtime.documentAuthority(root),
    epoch: crypto.randomUUID(),
  };
  const residency = { key: 'Source.ink', releaseClient: (cleanup) => cleanup(), stored: () => false };
  let intervention = '',
    seedChecked = false;
  const authorize = ({ action, target }) => {
    if (action === 'edit' && target.id === root.id) seedChecked = true;
    return !(intervention === 'deny' && seedChecked && action === 'structure');
  };
  const lease = (commands) =>
    createResidentLease(resident, root, {}, residency, { registry, commands, authorize });
  const sibling = lease(admission);
  const l = lease({
    ...admission,
    dispatch(request, context, options) {
      if (request.key === notes.inkCreateLinkedNote) {
        if (intervention === 'issuer')
          return sibling.dispatch(
            context.state().target,
            request.key,
            request.args,
            request.expected,
            options.origin,
            options.input,
            options.current,
          );
        if (intervention === 'redirect') {
          const destination = l.targets(page, south)[0];
          const original = context;
          context = {
            ...original,
            assemble(plan, ...args) {
              plan.place.at(-1).parent = destination.id;
              return original.assemble(plan, ...args);
            },
          };
        }
      }
      return admission.dispatch(request, context, options);
    },
  });
  t.after(() => {
    l.close({ discard: true });
    sibling.close({ discard: true });
    runtime.dispose();
  });
  const { page, source } = seedPage(l);
  for (const role of [north, south]) send(l, page, inkAddNote, { role });
  return {
    l,
    page,
    source,
    registry,
    sibling,
    intervene(mode) {
      seedChecked = false;
      intervention = mode;
    },
  };
}
test('N2 stale, last grant, redirected plan, actual issuer and first-only guard preserve Redo', (t) => {
  for (const enabled of [true, false]) {
    const { l, page, source, registry, sibling, intervene } = residentFixture(t, enabled);
    const draft = compose(registry, l);
    const stale = choose(l, source, north, 'after');
    let deliveries = 0;
    l.subscribeOwner('revision', () => deliveries++);
    insert(l, source, 'x');
    replay(l, 'undo');
    const state = () => [
      l.revision,
      l.dirty,
      l.oldestUndoableRevision,
      l.work().transactions,
      deliveries,
      l.editor(source).read(),
      inventory(l, page),
    ];
    function refuse(mode, choice, message) {
      intervene(mode);
      const before = state();
      assert.throws(
        () => draft.commit(choice),
        (e) => {
          assert.match(e.message, message);
          console.log(mode, e.message, 'at', l.revision, 'deliveries', deliveries);
          return true;
        },
      );
      assert.deepEqual(state(), before);
      assert.equal(draft.graph.editor(draft.graph.root).read(), 'abcd');
    }
    if (enabled) {
      refuse('stale', stale, /Source changed/);
      const fresh = choose(l, source, north, 'after');
      refuse('deny', fresh, /Primitive action unavailable/);
      refuse('redirect', fresh, /Changed joint point plan/);
      assert.notEqual(l, sibling);
      assert.deepEqual([l.owner, l.epoch, l.revision], [sibling.owner, sibling.epoch, sibling.revision]);
      refuse('issuer', fresh, /Wrong joint point issuer/);
    } else refuse('disabled', choose(l, source, inkNoteEdges[2], 'before'), /Semantic authoring disabled/);
    intervene('');
    replay(l, 'redo');
    assert.equal(l.editor(source).read(), 'x' + wording);
    draft.discard();
  }
});
test('N3 native save, fresh independent Open and unlink preserve editable Note', async (t) => {
  const { l, registry, page, source, read, open } = await fixture(t);
  const n = compose(registry, l, true).commit(choose(l, source, south, 'before'));
  const original = inventory(l, page);
  await l.save();
  const saved = await read();
  const id = l.semantics.authoredId(use(l).id);
  l.close();
  const next = await open();
  assert.notEqual(next.epoch, l.epoch);
  assert.deepEqual(inventory(next, page), original);
  assert.equal(next.semantics.authoredId(use(next).id), id);
  assert.equal(use(next).value, n.id);
  assert.equal(next.editor(source).read(), wording);
  await next.save();
  assert.deepEqual((await read()).standoff, saved.standoff);
  assert.deepEqual((await read()).relations, saved.relations);
  console.log('reopened', n.id, JSON.stringify(saved.standoff));
  next.semantics.dispatch({ kind: 'removeProperty', property: use(next).id }, next.revision);
  assert.equal(use(next), undefined);
  insert(next, n, '!');
  assert.equal(next.editor(n).read(), '!abcd');
  next.close({ discard: true });
});
