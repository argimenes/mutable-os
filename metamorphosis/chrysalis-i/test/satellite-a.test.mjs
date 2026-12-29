/** Native Stage A discriminators through real managed leases.
 * Glossary. [Property](../../ontology/glossary.md#term-property) identifies a use.
 * [Gap](../../ontology/glossary.md#term-text-gap) counts Unicode scalars from Block start. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newDocument,
  createResolver,
  memoryStorage,
  argumentsOf,
  commandKey,
} from '../application/index.mjs';
import { mediaServices } from '../media/convert.mjs';
import { inkDelete, inkInsert, inkAddNote } from '../extensions/ink-repertoire-commands.mts';

const fresh = () => newDocument(crypto.randomUUID(), 'five words again');
const role = 'gloss/items@1',
  kind = 'gloss/container@1',
  mark = 'gloss/use@1',
  label = 'gloss/type@1';
const linkRole = 'gloss/links@1';
/** Each Open has a separate history and epoch but shares the conditional file binding. */
async function example(file = fresh(), authorize, services = mediaServices()) {
  const storage = memoryStorage(),
    key = 'Native.ink';
  await storage.replace(key, null, JSON.stringify(file));
  const resolver = createResolver({ ...services, storage, authorize });
  const open = () => resolver.openIndependentResource(key);
  const lease = await open();
  async function save(l = lease) {
    await l.save();
    return JSON.parse((await storage.read(key)).bytes);
  }
  return { lease, open, save, storage, key };
}
const send = (l, r, key, args = {}) => l.dispatch(r, key, args, { epoch: l.epoch, revision: l.revision });
const create = (l, raw = 'atelier: workshop', choice = 'prefix') =>
  send(l, l.first, 'gloss/create@1', {
    block: l.first.id,
    start: 5,
    end: 10,
    wording: 'words',
    epoch: l.epoch,
    revision: l.revision,
    raw,
    choice,
  });
const replay = (l, key) => send(l, l.root, commandKey(key));
const roots = (l) => l.targets(l.root, role);
const uses = (l) => l.semantics.properties(mark);
const body = (l, g) => l.targets(g, 'content')[0];
const ids = (rows) => rows.map((r) => r.id);

test('native first use targets the container, with exact type and independent text', async () => {
  const { lease: l, open, save } = await example();
  const seen = [];
  l.subscribeOwner('revision', () => seen.push([roots(l).length, uses(l).length]));
  create(l);
  assert.deepEqual(seen, [[1, 1]]);
  const [g] = roots(l),
    t = body(l, g);
  assert.equal(l.type(g), kind);
  assert.equal(l.type(t), 'core/text@1');
  assert.equal(l.editor(t).read(), ' workshop');
  assert.equal(l.blockProperties(g)[0].value, 'atelier');
  assert.equal(uses(l)[0].value, g.id);
  replay(l, 'undo');
  assert.deepEqual(seen.at(-1), [0, 0]);
  replay(l, 'redo');
  assert.deepEqual(roots(l), [g]);
  assert.deepEqual(body(l, g), t);
  await save();
  const other = await open();
  assert.deepEqual(roots(other), [g]);
  assert.equal(other.editor(t).read(), ' workshop');
});

test('ordinary Ink retirement with structure alone adds no edit or read grant', async () => {
  let restrict = false;
  const calls = [];
  const { lease: l } = await example(fresh(), ({ action, target }) => {
    if (restrict) calls.push([action, target.id]);
    return !restrict || action === 'structure';
  });
  send(l, l.root, inkInsert, { type: 'core/text@1' });
  const before = l.targets(l.root, 'content'),
    work = l.work();
  restrict = true;
  send(l, before[0], inkDelete);
  restrict = false;
  assert.ok(calls.length > 0);
  assert.ok(calls.every(([action, id]) => action === 'structure' && id === l.root.id));
  assert.equal(l.work().changedSegments, work.changedSegments);
  assert.equal(l.work().segmentVisits, work.segmentVisits);
  assert.deepEqual(l.targets(l.root, 'content'), before.slice(1));
  replay(l, 'undo');
  assert.deepEqual(l.targets(l.root, 'content'), before);
  replay(l, 'redo');
  assert.deepEqual(l.targets(l.root, 'content'), before.slice(1));
});

import { readFile } from 'node:fs/promises';
import { makeBlock, relation } from '../application/profile.mts';
import {
  gloss,
  glossMember,
  incidentMember,
  interpretDraft,
  previewRemoval,
  confirmRemoval,
} from '../extensions/gloss.mts';
import { owned } from '../extensions/topology.ts';
import { wireTree, liveFolioTree, readFolioComposition } from '../extensions/folio-profile.mjs';
import { captureBlockCopy, blockCopyReaderForLease } from '../extensions/block-copy.mts';
import { inkBlocks, inkMarks, inkNoteEdges } from '../extensions/ink-repertoire.mts';
import { interpretDocument } from '../media/convert.mjs';
const ref = (l, id) => ({ owner: l.owner, id });
const replace = (l, block, start, end, text) => send(l, block, commandKey('replace'), { start, end, text });
const value = (type, value) => ({ id: crypto.randomUUID(), type, value, meta: {} });
/** Add one real native sibling at the end of its own role. */
function add(f, id, type, role, parent = f.root, properties = [], data = {}) {
  const edge = relation(crypto.randomUUID(), 'owned', role, parent, f.owner, id);
  edge.order = f.relations.filter((r) => r.subject === parent && r.role === edge.role).length;
  f.blocks.push({ ...makeBlock(id, type, data), properties });
  f.relations.push(edge);
}
function thought(f, id, child = id + 't', text = ' workshop') {
  add(f, id, kind, role, f.root, [value(label, 'atelier')]);
  add(f, child, 'core/text@1', 'content', id, [], { text });
}
function link(f, id, source, target) {
  add(f, id, gloss.link, linkRole, f.root, [value(gloss.ends, { source, target, predicate: 'related' })]);
}
// Only evidence that exercises the provisional carrier installs its provider.
const fixtureServices = () => mediaServices([glossMember(), incidentMember()]);
function network() {
  const f = fresh();
  f.schema = 2;
  for (const id of ['G', 'H', 'J']) thought(f, id);
  for (const [id, s, t] of [
    ['loop', 'G', 'G'],
    ['out1', 'G', 'H'],
    ['out2', 'G', 'H'],
    ['in', 'H', 'G'],
    ['other', 'H', 'J'],
  ])
    link(f, id, s, t);
  return f;
}
function associate(l, id, start = 5, end = 10) {
  l.semantics.dispatch(
    {
      kind: 'createProperty',
      owner: { kind: 'document' },
      type: mark,
      value: id,
      segments: [{ block: 'text', anchor: { kind: 'range', start, end } }],
    },
    l.revision,
  );
}
/** Compare authored identities, positions and values independently of advancing revision counters. */
function authored(f) {
  return JSON.parse(JSON.stringify(f, (k, v) => (k === 'rev' ? undefined : v)));
}
function refused(l, attempt) {
  const before = () => [
    l.revision,
    l.dirty,
    l.oldestUndoableRevision,
    l.work().transactions,
    roots(l),
    uses(l),
  ];
  const state = before();
  let calls = 0;
  const off = l.subscribeOwner('revision', () => calls++);
  assert.throws(attempt);
  off();
  assert.equal(calls, 0);
  assert.deepEqual(before(), state);
}
test('compact choices are lossless even for Unicode and nested colons', () => {
  for (const raw of ['atelier: workshop', 'why: this: phrase', '  æ 🖋 :  word\n:尾  ']) {
    assert.deepEqual(interpretDraft({ raw, choice: 'plain' }), { text: raw, type: undefined });
    const { type, text } = interpretDraft({ raw, choice: 'prefix' });
    assert.equal(type + ':' + text, raw);
  }
  for (const raw of ['  : thought', ': bare', 'bare'])
    assert.throws(() => interpretDraft({ raw, choice: 'prefix' }));
  assert.deepEqual(interpretDraft({ raw: 'a:b', named: ' X:Y ', choice: 'named' }), {
    text: 'a:b',
    type: ' X:Y ',
  });
});
test('native scalar insertion edges, interior, complete replacement, deletion and replay', async () => {
  const { lease: l } = await example();
  create(l);
  const [g] = roots(l),
    [original] = uses(l);
  for (const [start, end, text, s, e] of [
    [5, 5, 'a🌐', 7, 12],
    [7, 7, 'xy', 5, 12],
    [10, 10, 'ab', 5, 10],
    [5, 10, 'xyz', 5, 8],
    [5, 10, ''],
  ]) {
    replace(l, l.first, start, end, text);
    const [use] = uses(l);
    if (!text) assert.equal(use, undefined);
    else {
      assert.equal(use.id, original.id);
      assert.equal(use.segments[0].id, original.segments[0].id);
      assert.deepEqual(use.segments[0].anchor, { kind: 'range', start: s, end: e });
    }
    assert.equal(l.editor(body(l, g)).read(), ' workshop');
    replay(l, 'undo');
    assert.deepEqual(uses(l), [original]);
  }
});
test('exact incident closure, cancellation, stale and denied confirmation, bypass, replay and fresh Open', async () => {
  let denied;
  const services = fixtureServices();
  services.commands.register({
    key: 'probe/remove@1',
    targetKind: 'block',
    contextual: true,
    action: 'structure',
    args: argumentsOf(),
    prepare() {
      return { kind: 'assemble', place: [], retire: ['Gt', 'G'] };
    },
  });
  const {
    lease: l,
    open,
    save,
  } = await example(network(), ({ action, target }) => action !== 'edit' || target.id !== denied, services);
  const preview = (id) => previewRemoval(l, services.registry, ref(l, id));
  const cancel = preview('G');
  assert.equal(l.dirty, false);
  assert.equal(cancel.edges.length, 4);
  associate(l, 'G');
  associate(l, 'G', 11, 16);
  const original = await save();
  const sibling = await open();
  const stale = preview('G');
  confirmRemoval(l, preview('H'));
  replay(l, 'undo');
  refused(l, () => confirmRemoval(l, stale));
  refused(l, () => send(l, l.root, 'probe/remove@1'));
  refused(l, () => send(l, ref(l, 'G'), 'gloss/delete@1', { ticket: 'made-up' }));
  refused(l, () =>
    l.changeBlockProperty(
      ref(l, 'out1'),
      { kind: 'set', type: gloss.ends, value: { source: 'text', target: 'H', predicate: 'related' } },
      l.revision,
    ),
  );
  refused(l, () => associate(l, 'Gt'));
  refused(l, () => associate(l, 'absent'));
  denied = 'text';
  refused(l, () => confirmRemoval(l, preview('G')));
  denied = undefined;
  const proof = preview('G');
  assert.deepEqual(ids(proof.edges), ['loop', 'out1', 'out2', 'in']);
  assert.equal(proof.uses.length, 2);
  confirmRemoval(l, proof);
  assert.deepEqual(ids(roots(l)), ['H', 'J']);
  assert.deepEqual(ids(l.targets(l.root, linkRole)), ['other']);
  assert.deepEqual(uses(l), []);
  assert.equal(l.editor(l.first).read(), 'five words again');
  assert.equal(roots(sibling).length, 3);
  const result = await save();
  replay(l, 'undo');
  assert.deepEqual(authored(await save()), authored(original));
  replay(l, 'redo');
  assert.deepEqual(authored(await save()), authored(result));
  const after = await open();
  assert.deepEqual(ids(roots(after)), ['H', 'J']);
  assert.deepEqual(ids(after.targets(after.root, linkRole)), ['other']);
});
test('native split and loss of one source requires no mutation grant on a surviving part', async () => {
  let deny;
  const calls = [];
  const services = fixtureServices();
  services.commands.register({
    key: 'probe/split@1',
    targetKind: 'standoff.text',
    contextual: true,
    action: 'structure',
    args: argumentsOf(),
    prepare(_, s) {
      return {
        kind: 'assemble',
        create: [{ id: 'right', type: 'core/text@1', text: s.readRange(7, s.length()) }],
        place: [{ child: 'right', parent: s.root.id, role: 'content', index: 1 }],
        truncate: { block: 'text', at: 7, toNewBlock: 'right' },
      };
    },
  });
  const {
    lease: l,
    save,
    open,
  } = await example(
    network(),
    ({ action, target }) => {
      if (deny) calls.push([action, target.id]);
      return target.id !== deny;
    },
    services,
  );
  associate(l, 'G');
  const before = uses(l);
  send(l, l.first, 'probe/split@1');
  const split = uses(l);
  assert.equal(split[0].id, before[0].id);
  assert.equal(split[0].segments.length, 2);
  replay(l, 'undo');
  assert.deepEqual(uses(l), before);
  replay(l, 'redo');
  assert.deepEqual(uses(l), split);
  deny = 'text';
  refused(l, () => send(l, l.first, inkDelete));
  calls.length = 0;
  deny = 'right';
  send(l, l.first, inkDelete);
  deny = undefined;
  assert.ok(calls.every(([, id]) => id !== 'right'));
  assert.equal(uses(l)[0].id, split[0].id);
  assert.equal(uses(l)[0].segments[0].id, split[0].segments[1].id);
  replay(l, 'undo');
  assert.deepEqual(uses(l), split);
  replay(l, 'redo');
  send(l, ref(l, 'right'), inkDelete);
  const [empty] = l.targets(l.root, 'content');
  assert.ok(!['text', 'right'].includes(empty.id));
  assert.equal(l.editor(empty).read(), '');
  assert.deepEqual(uses(l), []);
  replay(l, 'undo');
  assert.equal(uses(l)[0].segments[0].id, split[0].segments[1].id);
  replay(l, 'redo');
  assert.deepEqual(l.targets(l.root, 'content'), [empty]);
  await save();
  const reopened = await open();
  assert.deepEqual(ids(roots(reopened)), ['G', 'H', 'J']);
  assert.equal(reopened.targets(reopened.root, linkRole).length, 5);
  assert.equal(reopened.editor(ref(l, 'Gt')).read(), ' workshop');
  assert.equal(reopened.blockProperties(ref(l, 'G'))[0].value, 'atelier');
});

/** An independent provider with its own composition and no reference semantics. */
function plates() {
  return {
    role: 'plate/items@1',
    receiver: {
      key: 'plate/container@1',
      capabilities: ['plate/container@1', 'composition.host'],
      roles: [owned('content', 'document.content', 'subject')],
      movableRoles: ['content'],
      validateData: () => true,
    },
  };
}
function plate(f) {
  add(f, 'plate', plates().receiver.key, plates().role);
  add(f, 'caption', 'core/text@1', 'content', 'plate', [], { text: 'independent' });
}
test('independent installations, undiluted principal membership and malformed declarations', async () => {
  for (const contributions of [[plates()], [glossMember()], [plates(), glossMember()]]) {
    const f = fresh();
    if (contributions.some((c) => c.role !== role)) plate(f);
    const { lease: l, save, open } = await example(f, undefined, mediaServices(contributions));
    if (contributions.some((c) => c.role === role)) create(l);
    await save();
    const next = await open();
    assert.deepEqual(ids(next.targets(next.root, 'content')), ['text']);
    for (const { role: r } of contributions) assert.equal(next.targets(next.root, r).length, 1);
  }
  for (const r of [role, 'content', 'core/content@1', 'bogus'])
    assert.throws(() => mediaServices([{ ...plates(), role: r }, glossMember()]));
  for (const r of [role, 'unknown/items@1']) {
    const f = fresh();
    plate(f);
    f.relations[1].role = r;
    await assert.rejects(example(f, undefined, mediaServices([plates(), glossMember()])));
  }
});
test('stored and live Folio exclude supplementary roots and descendants from every frame', async () => {
  const f = JSON.parse(
    await readFile(
      new URL('../../verification/folio-spatial-fidelity-i/evidence/initial.ink', import.meta.url),
      'utf8',
    ),
  );
  const services = mediaServices([plates(), glossMember()]);
  const stored = () => readFolioComposition(wireTree(f, services.registry));
  const live = async () =>
    readFolioComposition(liveFolioTree((await example(f, undefined, services)).lease, services.registry));
  const base = stored();
  plate(f);
  thought(f, 'G');
  assert.deepEqual(stored(), base);
  assert.deepEqual(await live(), base);
  const frame = f.blocks.find((b) => Array.isArray(b.data.pages)).data.pages[0].frames[0];
  const original = frame.block;
  for (const id of ['G', 'Gt', 'plate', 'caption']) {
    frame.block = id;
    assert.throws(stored);
    await assert.rejects(live());
  }
  frame.block = original;
  const membership = f.relations.find((e) => e.object.id === 'plate');
  for (const wrong of [role, 'unknown/docs@1']) {
    membership.role = wrong;
    assert.throws(stored);
    await assert.rejects(live());
  }
});
test('original bytes survive missing provider, structured copy refuses unknown closure and managed Save is last successful', async () => {
  const { lease: l, open, save, storage, key } = await example();
  create(l, 'literal: plain', 'plain');
  await save();
  const bytes = (await storage.read(key)).bytes;
  const missing = mediaServices([]);
  const { report, file } = await interpretDocument(bytes, missing);
  assert.equal(file, undefined);
  assert.match(report.uncertainties.join(' '), /Restore the provider/);
  await assert.rejects(createResolver({ ...missing, storage }).openIndependentResource(key));
  assert.equal((await storage.read(key)).bytes, bytes);
  assert.throws(() => captureBlockCopy(blockCopyReaderForLease(l), l.first));
  const sibling = await open();
  const [g] = roots(sibling);
  replace(l, body(l, g), 0, 0, 'first ');
  await save();
  assert.equal(sibling.editor(body(sibling, g)).read(), 'literal: plain');
  replace(sibling, body(sibling, g), 0, 0, 'second ');
  await save(sibling);
  const reopened = await open();
  assert.equal(reopened.editor(body(reopened, g)).read(), 'second literal: plain');
  assert.deepEqual(reopened.blockProperties(g), []);
});
test('Ink Page point, Note edit and unlink keep native ownership', async () => {
  const { lease: l } = await example();
  send(l, l.root, inkInsert, { type: inkBlocks.page });
  const page = l.targets(l.root, 'content').find((b) => l.type(b) === inkBlocks.page);
  send(l, page, inkAddNote, { role: inkNoteEdges[0] });
  const source = body(l, page),
    note = body(l, l.targets(page, inkNoteEdges[0])[0]);
  l.semantics.dispatch(
    {
      kind: 'createProperty',
      type: inkMarks.note,
      value: note.id,
      owner: { kind: 'block', block: source.id },
      segments: [{ block: source.id, anchor: { kind: 'point', at: 0, affinity: 'after' } }],
    },
    l.revision,
  );
  replace(l, note, 0, 0, 'margin');
  const [point] = l.semantics.properties(inkMarks.note);
  assert.equal(point.value, note.id);
  l.semantics.dispatch({ kind: 'removeProperty', property: point.id }, l.revision);
  assert.deepEqual(l.semantics.properties(inkMarks.note), []);
  assert.equal(l.editor(note).read(), 'margin');
});

/** Margins remove one record group from an already saved image for accounting
 * only. Never attempt to admit or persist the incomplete counterfactual. */
function measureImage(image, first, last, edge) {
  const bytes = (f) => Buffer.byteLength(JSON.stringify(f, null, 2));
  const difference = (edit) => {
    const f = structuredClone(image);
    edit(f);
    return bytes(image) - bytes(f);
  };
  function omit(f, ids) {
    f.blocks = f.blocks.filter((b) => !ids.includes(b.id));
    f.relations = f.relations.filter((e) => !ids.includes(e.object.id));
  }
  const rootCost = (pair) => difference((f) => omit(f, pair));
  const type = difference((f) => (f.blocks.find((b) => b.id === first[0]).properties = []));
  const both = difference((f) => (f.standoff = []));
  const additional = difference((f) => f.standoff.pop());
  return {
    bytes: bytes(image),
    blocks: image.blocks.length,
    owned: image.relations.length,
    untyped: rootCost(first) - type,
    type,
    typedFirst: rootCost(first),
    typedLast: rootCost(last),
    firstUse: both - additional,
    additional,
    relation: difference((f) => omit(f, [edge])),
  };
}
/** Measure actual native cumulative work deltas without adding a sampling service. */
function delta(l, action) {
  const before = l.work();
  action();
  return Object.fromEntries(Object.entries(l.work()).map(([key, n]) => [key, n - before[key]]));
}
test('fixed source, two uses, one self-link, unrelated typing and final denial at 1 and 100', async (t) => {
  const rows = [];
  for (const count of [1, 100]) {
    const f = fresh();
    f.schema = 2;
    const source = crypto.randomUUID();
    f.blocks[1].id = source;
    f.relations[0].object.id = source;
    const pairs = Array.from({ length: count }, () => [crypto.randomUUID(), crypto.randomUUID()]);
    for (const [g, child] of pairs) thought(f, g, child, ' ' + 'w'.repeat(39));
    const edge = crypto.randomUUID();
    link(f, edge, pairs[0][0], pairs[0][0]);
    f.blocks.at(-1).properties[0].value.predicate = 'supports';
    let deny = false;
    const calls = [];
    const { lease: l, save } = await example(
      f,
      ({ action, target }) => {
        if (deny) calls.push([action, target.id === f.root ? 'root' : 'source']);
        return !deny || action !== 'edit' || target.id !== f.root;
      },
      fixtureServices(),
    );
    for (const [start, end] of [
      [5, 10],
      [11, 16],
    ])
      l.semantics.dispatch(
        {
          kind: 'createProperty',
          owner: { kind: 'document' },
          type: mark,
          value: pairs[0][0],
          segments: [{ block: source, anchor: { kind: 'range', start, end } }],
        },
        l.revision,
      );
    const image = await save();
    const sizes = measureImage(image, pairs[0], pairs.at(-1), edge);
    deny = true;
    const denied = delta(l, () => assert.throws(() => create(l)));
    deny = false;
    assert.ok(calls.some(([action, target]) => action === 'edit' && target === 'source'));
    assert.deepEqual(calls.at(-1), ['edit', 'root']);
    assert.equal(l.dirty, false);
    assert.equal(denied.transactions, 0);
    assert.deepEqual(await save(), image);
    const typing = delta(l, () => replace(l, l.first, 16, 16, '!'));
    const slots = [roots(l).length];
    create(l);
    slots.push(roots(l).length);
    assert.deepEqual(slots, [count, count + 1]);
    t.diagnostic(JSON.stringify({ count, ...sizes, slots, typing, denied, calls }));
    rows.push({ typing, denied });
  }
  assert.deepEqual(rows[0], rows[1]);
});

test('cold endpoint, placement and protected seed checks reject an incomplete candidate before writing', async () => {
  const invalid = network();
  invalid.blocks.find((b) => b.id === 'loop').properties[0].value.target = 'Gt';
  await assert.rejects(example(invalid, undefined, fixtureServices()), /reference target/);
  const services = fixtureServices();
  const placement = { block: 'copy', order: 0, anchor: { kind: 'range', start: 0, end: 1 } };
  services.commands.register({
    key: 'probe/seed@1',
    targetKind: 'block',
    contextual: true,
    action: 'structure',
    args: argumentsOf(),
    prepare(_, s) {
      return {
        kind: 'assemble',
        create: [{ id: 'copy', type: 'core/text@1', text: 'x' }],
        place: [{ child: 'copy', parent: s.root.id, role: 'content', index: 1 }],
        standoff: [{ owner: { kind: 'document' }, type: mark, meta: {}, value: 'G', segments: [placement] }],
      };
    },
  });
  const { lease: l, save } = await example(network(), undefined, services);
  refused(l, () => send(l, l.root, 'probe/seed@1'));
  refused(l, () => associate(l, 'G', 2, 2));
  associate(l, 'G');
  refused(l, () =>
    l.semantics.dispatch({ kind: 'updateProperty', property: uses(l)[0].id, value: 'H' }, l.revision),
  );
  const image = await save();
  image.standoff[0].value = 'Gt';
  await assert.rejects(example(image, undefined, fixtureServices()), /local reference/);
});
test('reordered wire, secondary source closure, reversal and new use invalidate the exact preview', async () => {
  const f = network(),
    services = fixtureServices();
  f.blocks.unshift(
    f.blocks.splice(
      f.blocks.findIndex((b) => b.id === 'Gt'),
      1,
    )[0],
  );
  const { lease: l, save } = await example(f, undefined, services);
  assert.equal(l.first.id, 'text');
  const preview = () => previewRemoval(l, services.registry, ref(l, 'G'));
  const prior = preview();
  associate(l, 'G');
  refused(l, () => confirmRemoval(l, prior));
  l.semantics.dispatch(
    {
      kind: 'createProperty',
      owner: { kind: 'document' },
      type: mark,
      value: 'J',
      segments: [{ block: 'Gt', anchor: { kind: 'range', start: 1, end: 5 } }],
    },
    l.revision,
  );
  const before = await save();
  const p = preview();
  assert.equal(p.sources.length, 1);
  confirmRemoval(l, p);
  assert.deepEqual(ids(roots(l)), ['H', 'J']);
  assert.deepEqual(uses(l), []);
  replay(l, 'undo');
  assert.deepEqual(authored(await save()), authored(before));
});

test('structure permission alone cannot author seeds or truncate existing Text', async () => {
  const services = mediaServices();
  for (const action of ['seed', 'truncate']) {
    services.commands.register({
      key: 'probe/' + action + '@1',
      targetKind: 'block',
      contextual: true,
      action: 'structure',
      args: argumentsOf(),
      prepare(_, s) {
        const extra = action === 'seed' ? { standoff: [] } : { truncate: { block: 'text', at: 7 } };
        return {
          kind: 'assemble',
          create: [{ id: 'extra', type: 'core/text@1', text: 'body' }],
          place: [{ child: 'extra', parent: s.root.id, role: 'content', index: 1 }],
          ...extra,
        };
      },
    });
  }
  let restrict = false;
  const calls = [];
  const { lease: l } = await example(
    fresh(),
    ({ action, target }) => {
      if (restrict && action === 'edit') calls.push(target.id);
      return !restrict || action === 'structure';
    },
    services,
  );
  restrict = true;
  for (const action of ['seed', 'truncate']) refused(l, () => send(l, l.root, 'probe/' + action + '@1'));
  assert.deepEqual(calls, [l.root.id, l.first.id]);
  assert.equal(l.editor(l.first).read(), 'five words again');
  assert.deepEqual(ids(l.targets(l.root, 'content')), ['text']);
});

test('normal installation omits all incident fixture ends and preserves unsupported bytes', async () => {
  const normal = mediaServices();
  assert.throws(() => normal.registry.block(gloss.link));
  assert.equal(normal.registry.blockProperty(gloss.ends), undefined);
  assert.ok(!normal.registry.block('core/document@1').roles.some((r) => r.name === gloss.links));
  const { storage, key, save } = await example(network(), undefined, fixtureServices());
  await save();
  const { bytes } = await storage.read(key);
  const { file, report } = await interpretDocument(bytes, normal);
  assert.equal(file, undefined);
  assert.match(report.uncertainties.join(' '), /Restore the provider/);
  await assert.rejects(createResolver({ ...normal, storage }).openIndependentResource(key));
  assert.equal((await storage.read(key)).bytes, bytes);
});

/** Neutral contribution. Its own optional range uses impose no creation
 * sequence and no extension-specific restriction on native retargeting. */
function specimen() {
  return {
    role: 'specimen/items@1',
    receiver: {
      ...plates().receiver,
      key: 'specimen/root@1',
      capabilities: ['specimen/root@1', 'composition.host'],
    },
    use: {
      key: 'specimen/use@1',
      label: 'Specimen',
      anchorKinds: ['range'],
      includeStart: false,
      includeEnd: false,
      replaced: 'coverReplacement',
      deleted: 'removeSegment',
      finalSegment: 'retireProperty',
      validateValue: (v) => typeof v === 'string',
    },
  };
}
for (const together of [false, true])
  test(
    'independent reference-capable creation and revision ' + (together ? 'with Gloss' : 'alone'),
    async () => {
      const p = specimen(),
        services = mediaServices(together ? [p, glossMember()] : [p]);
      const type = p.use.key;
      for (const operation of ['create', 'remove', 'incomplete', 'bypass']) {
        services.commands.register({
          key: 'specimen/' + operation + '@1',
          action: 'structure',
          targetKind: 'block',
          contextual: true,
          args: argumentsOf(),
          prepare(_, s) {
            if (operation === 'remove') return { kind: 'assemble', place: [], retire: ['caption', 'P'] };
            if (operation === 'incomplete') return { kind: 'assemble', place: [], retire: ['P'] };
            if (operation === 'bypass')
              return {
                kind: 'assemble',
                create: [{ id: 'false', type: kind }],
                place: [{ child: 'false', parent: s.root.id, role, index: 0 }],
              };
            return {
              kind: 'assemble',
              create: [
                { id: 'P', type: p.receiver.key },
                { id: 'Q', type: p.receiver.key },
                { id: 'caption', type: 'core/text@1', text: 'illustration' },
              ],
              place: [
                { child: 'P', parent: s.root.id, role: p.role, index: 0 },
                { child: 'Q', parent: s.root.id, role: p.role, index: 1 },
                { child: 'caption', parent: 'P', role: 'content', index: 0 },
              ],
            };
          },
        });
      }
      let deny = false;
      const {
        lease: l,
        open,
        save,
      } = await example(fresh(), ({ action }) => !deny || action !== 'edit', services);
      const run = (op) => send(l, l.root, 'specimen/' + op + '@1');
      const members = (a) => ids(a.targets(a.root, p.role)),
        records = (a) => a.semantics.properties(type);
      deny = true;
      run('create');
      deny = false;
      assert.deepEqual(members(l), ['P', 'Q']);
      assert.deepEqual(records(l), []);
      assert.deepEqual(l.blockProperties(ref(l, 'P')), []);
      if (together) {
        assert.throws(() => run('bypass'));
        create(l);
        assert.equal(uses(l).length, 1);
      }
      await save();
      const a = await open();
      assert.deepEqual(members(a), ['P', 'Q']);
      assert.deepEqual(records(a), []);
      assert.equal(a.editor(body(a, ref(a, 'P'))).read(), 'illustration');
      const part = (start, end) => ({ block: 'text', anchor: { kind: 'range', start, end } });
      const use = {
        kind: 'createProperty',
        type,
        value: 'P',
        owner: { kind: 'document' },
        segments: [part(5, 10)],
      };
      const dispatch = (c) => l.semantics.dispatch(c, l.revision);
      function reject(attempt) {
        const before = [l.revision, l.dirty, l.work().transactions, members(l), records(l)];
        assert.throws(attempt);
        assert.deepEqual([l.revision, l.dirty, l.work().transactions, members(l), records(l)], before);
      }
      for (const invalid of [
        { value: 'caption' },
        { value: 'other-owner/P' },
        { owner: { kind: 'block', block: 'text' } },
        { segments: [part(2, 2)] },
        { segments: [{ ...part(0, 1), block: 'P' }] },
      ])
        reject(() => dispatch({ ...use, ...invalid }));
      reject(() => run('incomplete'));
      deny = true;
      reject(() => dispatch(use));
      deny = false;
      dispatch(use);
      const [record] = records(l);
      const property = record.id;
      assert.equal(record.value, 'P');
      assert.ok(l.semantics.authoredId(property) !== 'P');
      reject(() => run('remove'));
      send(l, l.first, inkDelete);
      assert.deepEqual(records(l), []);
      assert.deepEqual(members(l), ['P', 'Q']);
      replay(l, 'undo');
      assert.deepEqual(records(l), [record]);
      const update = (value) => dispatch({ kind: 'updateProperty', property, value });
      reject(() => update('caption'));
      if (together) reject(() => update(roots(l)[0].id));
      deny = true;
      reject(() => update('Q'));
      deny = false;
      update('Q');
      assert.equal(records(l)[0].value, 'Q');
      replay(l, 'undo');
      assert.deepEqual(records(l), [record]);
      dispatch({ kind: 'addSegment', property, ...part(11, 16) });
      assert.equal(records(l)[0].segments.length, 2);
      dispatch({ kind: 'removeSegment', property, segment: records(l)[0].segments[1].id });
      assert.deepEqual(records(l), [record]);
      const attached = await save();
      assert.equal(records(await open())[0].value, 'P');
      dispatch({ kind: 'removeProperty', property });
      assert.deepEqual(members(l), ['P', 'Q']);
      replay(l, 'undo');
      assert.deepEqual(authored(await save()), authored(attached));
      replay(l, 'redo');
      await save();
      const detached = await open();
      assert.deepEqual(records(detached), []);
      assert.deepEqual(members(detached), ['P', 'Q']);
      run('remove');
      assert.deepEqual(members(l), ['Q']);
      replay(l, 'undo');
      assert.deepEqual(members(l), ['P', 'Q']);
    },
  );

import { createIndependentBlock } from '../index.ts';
import { admitDocumentImage } from '../application/document.mts';
test('native draft boundary: independent history exists, required peers and missing receiving parent refuse', () => {
  const { registry } = mediaServices(),
    f = fresh(),
    root = { owner: f.owner, id: f.root };
  const { runtime } = admitDocumentImage(registry, f, false);
  const destination = runtime.documentAuthority(root);
  const draft = createIndependentBlock(registry, { owner: null, id: 'draft', type: 'core/text@1', text: '' });
  const editor = draft.editor;
  let deliveries = 0,
    closed = 0;
  editor.subscribe(
    () => {},
    () => closed++,
  );
  destination.subscribeOwner('revision', () => deliveries++);
  try {
    assert.throws(
      () => createIndependentBlock(registry, { owner: null, id: 'G', type: kind }),
      /missing role/,
    );
    editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'workshop Ω' }, editor.revision);
    editor.dispatch({ kind: 'undo' }, editor.revision);
    assert.equal(editor.read(), '');
    editor.dispatch({ kind: 'redo' }, editor.revision);
    assert.equal(editor.read(), 'workshop Ω');
    assert.throws(
      () =>
        runtime.adoptIndependentBlock(
          root,
          draft,
          { parent: 'G', role: 'content', index: 0 },
          { sourceRevision: editor.revision, targetRevision: destination.revision },
        ),
      /unknown block/i,
    );
    assert.deepEqual(draft.reference, { owner: null, id: 'draft' });
    assert.equal(editor.read(), 'workshop Ω');
    assert.equal(destination.revision, 0);
    assert.equal(destination.dirty, false);
    assert.equal(deliveries, 0);
    assert.deepEqual(runtime.targets(root, role), []);
    assert.deepEqual(ids(runtime.targets(root, 'content')), ['text']);
  } finally {
    draft.dispose();
    runtime.dispose();
  }
  assert.equal(closed, 1);
  assert.throws(() => editor.read());
});

test('Gloss composition uses native Text insertion and guards reorder by membership and current structure grant', async () => {
  let denied = false;
  const { lease: l, save, open } = await example(fresh(), ({ action }) => !denied || action !== 'structure');
  create(l);
  const [g] = roots(l);
  const insert = () => send(l, g, inkInsert, { type: 'core/text@1' });
  const reorder = (child, offset) => send(l, g, 'gloss/reorder@1', { child, offset });
  const children = (a) => ids(a.targets(g, 'content'));
  denied = true;
  refused(l, insert);
  denied = false;
  insert();
  const [first, last] = children(l);
  assert.ok(first !== last);
  refused(l, () => reorder('text', 1));
  refused(l, () => reorder(first, -1));
  denied = true;
  refused(l, () => reorder(last, -1));
  denied = false;
  reorder(last, -1);
  assert.deepEqual(children(l), [last, first]);
  replay(l, 'undo');
  assert.deepEqual(children(l), [first, last]);
  replay(l, 'redo');
  await save();
  assert.deepEqual(children(await open()), [last, first]);
});
