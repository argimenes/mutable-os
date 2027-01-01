/** DW-007. One real stock owner per witness. The observer captures data before assertions.
 * Glossary. [Gap](../../ontology/glossary.md#term-text-gap) counts scalars in one Text.
 * [Lease](../../ontology/glossary.md#term-lease) represents one actor on its resident. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { mediaServices } from '../media/convert.mjs';
import { commandKey, createResolver, memoryStorage } from '../application/index.mjs';
import { createRuntime } from '../index.ts';
import { commandAdmission } from '../application/commands.mts';
import { createResidentLease } from '../application/lease.mts';
import { types } from '../extensions/foundation.ts';
import { inkBlocks, inkMarks } from '../extensions/ink-repertoire.mts';
import { inkInsert } from '../extensions/ink-repertoire-commands.mts';
import { capturePassage, previewRemoval, resolveOrigin } from '../extensions/ink-ghost.mts';
const send = (l, target, key, args = {}) =>
  l.dispatch(target, key, args, { epoch: l.epoch, revision: l.revision });
const replay = (l, key) => send(l, l.root, commandKey(key));
const children = (l, p = l.root) => l.targets(p, 'content');
const group = (l) => children(l).find((r) => l.type(r) === inkBlocks.retainedFragments);
const points = (l) => l.semantics.properties(inkMarks.retainedPoint);
const origins = (l) => l.semantics.properties(inkMarks.restoredFrom);
const insert = (l, s, at, text) => send(l, s, commandKey('replace'), { start: at, end: at, text });
const cut = (l, s, a = 1, b = 3) => capturePassage(l, s, a, b).unwrite();
const bold = 'mutable/bold@1',
  italic = 'mutable/italics@1';
function seed(l) {
  const receiver = children(l)[0];
  insert(l, receiver, 0, 'copy');
  send(l, l.root, inkInsert, { type: inkBlocks.page });
  const s = children(
    l,
    children(l).find((r) => l.type(r) === inkBlocks.page),
  )[0];
  insert(l, s, 0, 'A🌱BC');
  for (const [type, start] of [
    [bold, 1],
    [italic, 2],
  ])
    l.semantics.dispatch(
      {
        kind: 'createProperty',
        owner: { kind: 'block', block: s.id },
        value: true,
        type,
        segments: [{ block: s.id, anchor: { kind: 'range', start, end: 3 } }],
      },
      l.revision,
    );
  return { s, receiver };
}
async function fixture(t) {
  const storage = memoryStorage(),
    grants = [],
    access = { deny: '' };
  const resolver = createResolver({
    ...mediaServices(),
    storage,
    authorize: ({ action, target }) => {
      grants.push([action, target.id]);
      return action !== 'edit' || target.id !== access.deny;
    },
  });
  const l = await resolver.create('Passage.ink');
  t.after(() => {
    if (!l.closed) l.close({ discard: true });
  });
  const refs = seed(l);
  await l.save();
  return {
    l,
    ...refs,
    grants,
    access,
    open: () => resolver.openIndependentResource('Passage.ink'),
    read: async () => JSON.parse((await storage.read('Passage.ink')).bytes),
  };
}
/** Include all fixture content, topology, settings and native extents for inverse comparisons. */
function inventory(l) {
  function visit(ref) {
    return [
      ref.id,
      l.type(ref),
      l.settings(ref),
      [types.text, inkBlocks.retainedText].includes(l.type(ref)) ? l.editor(ref).read() : null,
      children(l, ref).map(visit),
    ];
  }
  return [visit(l.root), l.semantics.properties()];
}
/** Check one publication at first observation, then exact native inverse and replay. */
function one(l, action, undo = () => {}) {
  const before = inventory(l),
    clean = !l.dirty,
    r = l.revision,
    work = l.work().transactions,
    seen = [];
  const off = l.subscribeOwner('revision', () => seen.push([l.revision, l.dirty, inventory(l)]));
  action();
  off();
  const after = inventory(l);
  assert.deepEqual(seen, [[r + 1, true, after]]);
  assert.equal(l.work().transactions, work + 1);
  replay(l, 'undo');
  assert.equal(!l.dirty, clean);
  assert.deepEqual(inventory(l), before);
  undo();
  replay(l, 'redo');
  assert.deepEqual(inventory(l), after);
}
function styles(l, ref, offset) {
  const marks = l.semantics
    .properties()
    .filter((p) => p.owner.block === ref.id && [bold, italic].includes(p.type));
  assert.deepEqual(
    marks.map((p) => [p.type, p.value, p.segments[0].anchor]),
    [
      [bold, true, { kind: 'range', start: offset, end: offset + 2 }],
      [italic, true, { kind: 'range', start: offset + 1, end: offset + 2 }],
    ],
  );
}
test('G1 interior cut transfers stock marks and leaves a before point', async (t) => {
  const { l, s, receiver } = await fixture(t);
  one(l, () => cut(l, s));
  const g = group(l),
    [f] = children(l, g);
  assert.equal(l.editor(s).read(), 'AC');
  assert.equal(l.editor(f).read(), '🌱B');
  const meta = l.settings(f).legacyTextMetadata.ghost;
  assert.equal(meta.sourceDocumentId, l.owner);
  assert.equal(meta.sourceBlockId, s.id);
  assert.equal(meta.sourcePageId, l.parent(s).parent.id);
  assert.ok(Number.isFinite(Date.parse(meta.retiredAt)));
  styles(l, f, 0);
  const [p] = points(l);
  assert.equal(l.semantics.properties().length, 3);
  assert.equal(p.value, f.id);
  assert.equal(p.owner.block, s.id);
  assert.deepEqual(p.segments[0].anchor, { kind: 'point', at: 1, affinity: 'before' });
  let unrelated = 0;
  const off = l.editor(receiver).subscribe(() => unrelated++);
  const before = l.work();
  insert(l, s, 1, 'X');
  off();
  const after = l.work();
  for (const key of ['markReads', 'textReads', 'segmentVisits'])
    assert.equal(after[key] - before[key], 0, key);
  const work = before.transactions;
  assert.equal(l.editor(s).read(), 'AXC');
  assert.equal(points(l)[0].segments[0].anchor.at, 1);
  assert.equal(unrelated, 0);
  assert.equal(l.work().transactions, work + 1);
  console.log(
    'adjacent insertion, whole text reads, mark inventories and segment visits zero, unrelated deliveries',
    unrelated,
  );
  replay(l, 'undo');
});
test('G2 surviving attribution, optional association and independent Open', async (t) => {
  const { l, s, receiver, access, grants, read, open } = await fixture(t);
  cut(l, s);
  const g = group(l),
    [f] = children(l, g),
    P = points(l);
  one(l, () => capturePassage(l, receiver, 4, 4).restore(f.id));
  assert.deepEqual(points(l), P);
  assert.equal(l.editor(f).read(), '🌱B');
  styles(l, receiver, 4);
  const [origin] = origins(l);
  assert.equal(origin.value, f.id);
  assert.equal(origin.owner.block, receiver.id);
  assert.deepEqual(origin.segments[0].anchor, { kind: 'range', start: 4, end: 6 });
  one(
    l,
    () => previewRemoval(l, f.id).confirm(),
    () => assert.equal(resolveOrigin(l, f.id).id, f.id),
  );
  assert.equal(resolveOrigin(l, f.id), undefined);
  assert.deepEqual(points(l), []);
  assert.deepEqual(origins(l), [origin]);
  assert.equal(l.editor(receiver).read(), 'copy🌱B');
  cut(l, s, 0, 1);
  const [other] = children(l, g);
  assert.notEqual(other.id, f.id);
  const metadata = l.settings(other);
  l.semantics.dispatch({ kind: 'removeProperty', property: points(l)[0].id }, l.revision);
  access.deny = s.id;
  grants.length = 0;
  one(l, () => capturePassage(l, receiver, 6, 6).restore(other.id));
  assert.deepEqual(points(l), []);
  assert.deepEqual(l.settings(other), metadata);
  assert.equal(l.editor(other).read(), 'A');
  one(
    l,
    () => previewRemoval(l, other.id).confirm(),
    () => assert.deepEqual(points(l), []),
  );
  assert.ok(!grants.some(([a, id]) => a === 'edit' && id === s.id));
  assert.equal(l.editor(s).read(), 'C');
  assert.deepEqual(children(l, g), []);
  assert.deepEqual(
    origins(l).map((p) => p.value),
    [f.id, other.id],
  );
  assert.equal(l.editor(receiver).read(), 'copy🌱BA');
  assert.deepEqual(origins(l)[0], origin);
  await l.save();
  const saved = await read();
  l.close();
  const next = await open();
  assert.notEqual(next.epoch, l.epoch);
  assert.equal(group(next).id, g.id);
  assert.deepEqual(children(next, g), []);
  assert.deepEqual(points(next), []);
  assert.equal(next.editor(receiver).read(), 'copy🌱BA');
  styles(next, receiver, 4);
  for (const id of [f.id, other.id]) assert.equal(resolveOrigin(next, id), undefined);
  assert.deepEqual(
    origins(next).map((p) => p.value),
    [f.id, other.id],
  );
  await next.save();
  const reopened = await read();
  assert.deepEqual(reopened.standoff, saved.standoff);
  assert.deepEqual(reopened.relations, saved.relations);
  insert(next, receiver, 7, '!');
  assert.equal(next.editor(receiver).read(), 'copy🌱BA!');
  next.close({ discard: true });
});

/** Redirect only the real registered request through a second client of this same runtime. */
test('G3 crossing style, final source denial and wrong issuing lease preserve Redo', (t) => {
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
    { semanticAuthoring: true, blockProperties: true, historyLimit: 512 },
  );
  const resident = {
    owner,
    root: root.id,
    first,
    runtime,
    authority: runtime.documentAuthority(root),
    epoch: crypto.randomUUID(),
  };
  const residency = { key: 'Passage.ink', releaseClient: (f) => f(), stored: () => false };
  let mode = '',
    deny = '',
    deliveries = 0;
  const client = (commands) =>
    createResidentLease(resident, root, {}, residency, {
      registry,
      commands,
      authorize: ({ action, target }) => !(mode === 'deny' && action === 'edit' && target.id === deny),
    });
  const sibling = client(admission);
  const l = client({
    ...admission,
    dispatch(request, context, options) {
      if (mode === 'issuer' && request.key === 'ink/unwrite@1')
        return sibling.dispatch(
          context.state().target,
          request.key,
          request.args,
          request.expected,
          options.origin,
          options.input,
          options.current,
        );
      return admission.dispatch(request, context, options);
    },
  });
  t.after(() => {
    l.close({ discard: true });
    sibling.close({ discard: true });
    runtime.dispose();
  });
  const { s } = seed(l);
  deny = s.id;
  l.subscribeOwner('revision', () => deliveries++);
  insert(l, s, 0, 'x');
  replay(l, 'undo');
  assert.notEqual(l, sibling);
  assert.deepEqual([l.owner, l.epoch, l.revision], [sibling.owner, sibling.epoch, sibling.revision]);
  const state = () => [
    inventory(l),
    l.revision,
    l.dirty,
    l.oldestUndoableRevision,
    l.work().transactions,
    deliveries,
  ];
  for (const [name, a, why] of [
    ['crossing', 2, /crossing/i],
    ['deny', 1, /Semantic editing authority/],
    ['issuer', 1, /Wrong retained issuer/],
  ]) {
    mode = name;
    const before = state();
    assert.throws(
      () => cut(l, s, a, 3),
      (e) => {
        console.log(name, e.message);
        assert.match(e.message, why);
        return true;
      },
    );
    assert.deepEqual(state(), before);
  }
  mode = '';
  replay(l, 'redo');
  assert.equal(l.editor(s).read(), 'xA🌱BC');
});
