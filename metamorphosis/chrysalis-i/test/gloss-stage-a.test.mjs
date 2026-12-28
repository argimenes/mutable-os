/** Stage A admission through real command leases. Replay, closure and byte
 * checks inspect native records independently of the mounted projection.
 * Glossary. [Property](../../ontology/glossary.md#term-property) identifies a use.
 * [Segment](../../ontology/glossary.md#term-segment) identifies one part. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newDocument,
  commandKey,
  createResolver,
  memoryStorage,
  argumentsOf,
} from '../application/index.mjs';
import { mediaServices } from '../media/convert.mjs';
import { inkDelete } from '../extensions/ink-repertoire-commands.mts';

const path = 'Stage.ink';
const definitions = 'gloss/definitions@1',
  links = 'gloss/relations@1',
  mark = 'gloss/attachment@1';

/** Open an isolated native image. Grant denials can be injected after acquisition. */
async function specimen(
  file = newDocument(crypto.randomUUID(), 'five words again'),
  authorize,
  services = mediaServices(),
) {
  const storage = memoryStorage();
  await storage.replace(path, null, JSON.stringify(file));
  const resolver = createResolver({ ...services, storage, authorize });
  const open = () => resolver.openIndependentResource(path);
  const lease = await open();
  return {
    lease,
    open,
    storage,
    async save() {
      await lease.save();
      return JSON.parse((await storage.read(path)).bytes);
    },
  };
}
const run = (l, ref, key, args = {}) => l.dispatch(ref, key, args, { epoch: l.epoch, revision: l.revision });
const capture = (l) => ({
  block: l.first.id,
  start: 5,
  end: 10,
  wording: 'words',
  revision: l.revision,
  epoch: l.epoch,
});
const create = (l) =>
  run(l, l.first, 'gloss/create@1', { ...capture(l), raw: 'motif: water', interpretation: 'prefix' });
const members = (l, role = definitions) => l.targets(l.root, role);
const uses = (l) => l.semantics.properties(mark);
const replay = (l, kind) => run(l, l.root, commandKey(kind));

test('atomic first use and scalar boundary/replacement policy survive replay', async () => {
  const { lease: l, save, open } = await specimen();
  const seen = [];
  l.subscribeOwner('revision', () => seen.push([members(l).length, uses(l).length]));
  create(l);
  assert.deepEqual(seen, [[1, 1]]);
  const [u] = uses(l);
  const [part] = u.segments;
  assert.equal(u.value, members(l)[0].id);
  replay(l, 'undo');
  assert.deepEqual(seen.at(-1), [0, 0]);
  replay(l, 'redo');
  for (const [start, end, text, expected] of [
    [5, 5, '𐌰x', [7, 12]],
    [10, 10, 'xx', [5, 10]],
    [7, 7, 'xx', [5, 12]],
    [5, 10, 'new', [5, 8]],
    [5, 10, '', null],
  ]) {
    run(l, l.first, commandKey('replace'), { start, end, text });
    assert.equal(members(l).length, 1);
    if (expected) {
      const [now] = uses(l);
      assert.equal(now.id, u.id);
      assert.equal(now.segments[0].id, part.id);
      const { start: a, end: b } = now.segments[0].anchor;
      assert.deepEqual([a, b], expected);
    } else assert.equal(uses(l).length, 0);
    replay(l, 'undo');
    assert.deepEqual(uses(l)[0], u);
  }
  const saved = await save();
  assert.equal(saved.standoff[0].value, u.value);
  const reopened = await open();
  assert.equal(members(reopened)[0].id, u.value);
  assert.equal(reopened.semantics.authoredId(uses(reopened)[0].id), saved.standoff[0].id);
});

test('retire sole annotated source, replay with exact empty successor', async () => {
  const { lease: l } = await specimen();
  create(l);
  const original = l.first,
    before = uses(l);
  run(l, original, inkDelete);
  const [fresh] = members(l, 'content');
  assert.notEqual(fresh.id, original.id);
  assert.equal(l.editor(fresh).read(), '');
  assert.equal(uses(l).length, 0);
  assert.equal(members(l).length, 1);
  replay(l, 'undo');
  assert.deepEqual(uses(l), before);
  assert.equal(l.editor(original).read(), 'five words again');
  replay(l, 'redo');
  assert.deepEqual(members(l, 'content'), [fresh]);
});

import { readFile } from 'node:fs/promises';
import { gloss, previewGlossDeletion, confirmGlossDeletion } from '../extensions/gloss.mts';
import { captureBlockCopy, blockCopyReaderForLease } from '../extensions/block-copy.mts';
import { wireTree, liveFolioTree, readFolioComposition } from '../extensions/folio-profile.mjs';
import { interpretDocument } from '../media/convert.mjs';
import { createRegistry } from '../index.ts';
import { installFoundation } from '../extensions/foundation.ts';

/** Build native data directly so relationship admission is tested without
 * adding any relationship authoring operation. */
function addMember(f, id, ends) {
  f.schema = 2;
  const type = ends ? gloss.relation : gloss.definition;
  const role = ends ? links : definitions;
  const value = ends ?? { raw: 'motif:' + 'x'.repeat(42), interpretation: 'prefix' };
  f.blocks.push({
    id,
    type,
    rev: 0,
    data: {},
    properties: [
      { id: crypto.randomUUID(), type: ends ? gloss.endpoints : gloss.articulation, value, meta: {} },
    ],
  });
  f.relations.push({
    id: crypto.randomUUID(),
    kind: 'owned',
    role,
    subject: f.root,
    object: { owner: f.owner, id },
    order: f.relations.filter((e) => e.role === role).length,
  });
}
function fixture(f = newDocument(crypto.randomUUID(), 'five words again')) {
  for (const id of ['G', 'H', 'J']) addMember(f, id);
  for (const [id, source, target] of [
    ['loop', 'G', 'G'],
    ['out', 'G', 'H'],
    ['parallel', 'G', 'H'],
    ['in', 'H', 'G'],
    ['other', 'H', 'J'],
  ])
    addMember(f, id, { source, target, predicate: 'relates' });
  return f;
}
function attach(l, value, start = 5, end = 10) {
  return l.semantics.dispatch(
    {
      kind: 'createProperty',
      owner: { kind: 'document' },
      type: mark,
      value,
      segments: [{ block: 'text', anchor: { kind: 'range', start, end } }],
    },
    l.revision,
  );
}
const ids = (refs) => refs.map((r) => r.id);
const state = (l) => [
  l.revision,
  l.dirty,
  l.work().transactions,
  ids(members(l)),
  ids(members(l, links)),
  uses(l),
];

test('first refusal and confirmed incident closure are indivisible across history and storage', async () => {
  let denied = 'text';
  const {
    lease: l,
    save,
    open,
  } = await specimen(fixture(), ({ action, target }) => action !== 'edit' || target.id !== denied);
  let delivered = 0;
  l.subscribeOwner('revision', () => delivered++);
  const untouched = state(l);
  assert.throws(
    () =>
      run(l, l.first, 'gloss/create@1', {
        ...capture(l),
        epoch: 'expired',
        raw: 'x',
        interpretation: 'plain',
      }),
    /Open changed/,
  );
  assert.throws(() => create(l), /authority|forbidden/i);
  assert.deepEqual(state(l), untouched);
  assert.equal(delivered, 0);
  denied = '';
  const [g] = members(l);
  attach(l, 'G');
  attach(l, 'G', 0, 4);
  attach(l, 'H', 0, 4);
  const preview = () => previewGlossDeletion(l, g);
  const oldEdges = preview();
  confirmGlossDeletion(l, previewGlossDeletion(l, members(l)[1]));
  assert.deepEqual(ids(preview().edges), ['loop']);
  assert.throws(() => confirmGlossDeletion(l, oldEdges), /Stale/);
  replay(l, 'undo');
  const stale = preview();
  attach(l, 'G', 11, 16);
  assert.throws(() => confirmGlossDeletion(l, stale), /Stale/);
  replay(l, 'undo');
  const before = await save();
  const baseline = state(l),
    events = delivered;
  const cancel = preview();
  assert.deepEqual(ids(cancel.edges), ['loop', 'out', 'parallel', 'in']);
  assert.equal(cancel.uses.length, 2);
  assert.throws(() => confirmGlossDeletion(l, structuredClone(cancel)), /Stale/);
  assert.throws(() => run(l, g, 'gloss/delete@1', { ticket: 'fake' }));
  assert.throws(() =>
    l.changeBlockProperty(g, { kind: 'remove', id: l.blockProperties(g)[0].id }, l.revision),
  );
  assert.throws(() => l.moveChild(l.root, definitions, g, 2));
  assert.throws(() =>
    l.semantics.dispatch({ kind: 'updateProperty', property: uses(l)[0].id, value: 'H' }, l.revision),
  );
  assert.throws(() => attach(l, 'not-present'));
  assert.throws(() => attach(l, 'G', 5, 5));
  assert.throws(() =>
    l.semantics.dispatch(
      {
        kind: 'createProperty',
        owner: { kind: 'block', block: 'text' },
        type: mark,
        value: 'G',
        segments: [{ block: 'text', anchor: { kind: 'range', start: 0, end: 4 } }],
      },
      l.revision,
    ),
  );
  assert.throws(() =>
    l.changeBlockProperty(
      members(l, links)[0],
      { kind: 'set', type: gloss.endpoints, value: { source: 'J', target: 'G', predicate: 'other' } },
      l.revision,
    ),
  );
  assert.throws(
    () => captureBlockCopy(blockCopyReaderForLease(l), l.first),
    /copy|standoff|unsupported|outside|association/i,
  );
  denied = 'text';
  assert.throws(() => confirmGlossDeletion(l, preview()), /authority|forbidden/i);
  assert.deepEqual(state(l), baseline);
  assert.equal(delivered, events);
  denied = '';
  const remove = () => confirmGlossDeletion(l, preview());
  remove();
  assert.equal(delivered, events + 1);
  assert.deepEqual(ids(members(l)), ['H', 'J']);
  assert.deepEqual(ids(members(l, links)), ['other']);
  assert.deepEqual(
    uses(l).map((u) => u.value),
    ['H'],
  );
  assert.equal(l.editor(l.first).read(), 'five words again');
  replay(l, 'undo');
  const restored = await save();
  for (const key of ['standoff', 'relations']) assert.deepEqual(restored[key], before[key]);
  const descriptors = (f) => f.blocks.map(({ id, properties }) => ({ id, properties }));
  assert.deepEqual(descriptors(restored), descriptors(before));
  replay(l, 'redo');
  const after = await save();
  const fresh = await open();
  assert.deepEqual(ids(members(fresh)), ['H', 'J']);
  assert.deepEqual(ids(members(fresh, links)), ['other']);
  assert.deepEqual(
    uses(fresh).map((p) => fresh.semantics.authoredId(p.id)),
    ids(after.standoff),
  );
});

test('split across two sources, retire one with a read-only surviving part and replay', async () => {
  const services = mediaServices();
  services.commands.register({
    key: 'test/split@1',
    title: 'Split',
    targetKind: 'standoff.text',
    contextual: true,
    action: 'structure',
    args: argumentsOf(),
    prepare(_, ctx) {
      return {
        kind: 'assemble',
        create: [{ id: 'right', type: 'core/text@1', text: ctx.readRange(7, ctx.length()) }],
        place: [{ child: 'right', parent: ctx.root.id, role: 'content', index: 1 }],
        truncate: { block: 'text', at: 7, toNewBlock: 'right' },
      };
    },
  });
  let denied = '';
  const {
    lease: l,
    save,
    open,
  } = await specimen(fixture(), ({ action, target }) => action !== 'edit' || target.id !== denied, services);
  const text = l.first;
  attach(l, 'G');
  const original = uses(l);
  run(l, text, 'test/split@1');
  const [split] = uses(l);
  assert.equal(split.id, original[0].id);
  assert.deepEqual(
    split.segments.map((s) => [s.block, s.anchor.start, s.anchor.end]),
    [
      ['text', 5, 7],
      ['right', 0, 3],
    ],
  );
  assert.notEqual(split.segments[0].id, split.segments[1].id);
  replay(l, 'undo');
  assert.deepEqual(uses(l), original);
  replay(l, 'redo');
  assert.deepEqual(uses(l), [split]);
  denied = 'text';
  const before = state(l);
  assert.throws(() => run(l, text, inkDelete), /authority|forbidden/i);
  assert.deepEqual(state(l), before);
  denied = 'right';
  run(l, text, inkDelete);
  assert.equal(uses(l)[0].id, split.id);
  assert.deepEqual(uses(l)[0].segments, [split.segments[1]]);
  assert.equal(members(l, links).length, 5);
  denied = '';
  replay(l, 'undo');
  assert.deepEqual(uses(l), [split]);
  replay(l, 'redo');
  await save();
  const fresh = await open();
  assert.deepEqual(
    uses(fresh)[0].segments.map((s) => s.block),
    ['right'],
  );
  run(fresh, fresh.first, inkDelete);
  assert.equal(uses(fresh).length, 0);
  assert.equal(members(fresh, links).length, 5);
  assert.equal(members(fresh).length, 3);
});

import { inkInsert, inkAddNote } from '../extensions/ink-repertoire-commands.mts';
import { inkBlocks, inkMarks, inkNoteEdges } from '../extensions/ink-repertoire.mts';

test('stored and live Folio use the same principal tree and refuse bad members and frames', async () => {
  const f = JSON.parse(
    await readFile(
      new URL('../../verification/folio-spatial-fidelity-i/evidence/initial.ink', import.meta.url),
      'utf8',
    ),
  );
  const expected = readFolioComposition(wireTree(f));
  const services = mediaServices();
  // Preserve the exact schema 1 owner convention in the schema 2 fixture.
  for (const p of f.standoff) p.owner = { kind: 'block', block: p.segments[0].block };
  fixture(f);
  const read = (file) => readFolioComposition(wireTree(file, services.registry));
  assert.deepEqual(read(f), expected);
  const { lease } = await specimen(f, undefined, services);
  assert.deepEqual(readFolioComposition(liveFolioTree(lease, services.registry)), expected);
  assert.throws(() => wireTree(f));
  for (const role of [links, 'unknown/role@1', 'core/content@1']) {
    const bad = structuredClone(f);
    bad.relations.find((e) => e.object.id === 'G').role = role;
    assert.throws(() => read(bad));
    await assert.rejects(specimen(bad));
  }
  f.blocks
    .find((b) => Array.isArray(b.data.pages))
    .data.pages[0].frames.splice(0, 0, {
      id: 'bad',
      block: 'G',
      range: 'whole',
      x: 0,
      y: 0,
      width: 1,
      height: 1,
    });
  assert.throws(() => read(f));
  const { lease: badLive } = await specimen(f);
  assert.throws(() => readFolioComposition(liveFolioTree(badLive, services.registry)));
});

test('provider absence protects native bytes, restoration reopens exact records, sibling is independent', async () => {
  const { lease: l, save, open, storage } = await specimen(fixture());
  attach(l, 'G');
  const image = await save();
  const bytes = (await storage.read(path)).bytes;
  const registry = createRegistry();
  installFoundation(registry);
  const services = { ...mediaServices(), registry };
  const protectedImage = await interpretDocument(bytes, services);
  assert.equal(protectedImage.report.status, 'protected');
  assert.match(protectedImage.report.uncertainties.join(' '), /Restore the provider/);
  await assert.rejects(createResolver({ ...services, storage }).open(path));
  assert.deepEqual((await storage.read(path)).bytes, bytes);
  const restored = await interpretDocument(bytes);
  assert.equal(restored.report.status, 'editable');
  assert.deepEqual(restored.file, image);
  const sibling = await open();
  const edit = (lease, raw) =>
    lease.changeBlockProperty(
      members(lease)[0],
      { kind: 'set', type: gloss.articulation, value: { raw, interpretation: 'plain' } },
      lease.revision,
    );
  const wording = (lease) => lease.blockProperties(members(lease)[0])[0].value.raw;
  const prior = wording(sibling);
  edit(l, 'one');
  await save();
  assert.equal(wording(sibling), prior);
  assert.equal(wording(await open()), 'one');
  edit(sibling, 'two');
  assert.equal(wording(l), 'one');
  await sibling.save();
  assert.equal(wording(await open()), 'two');
});

test('native Page Note keeps its independent point link, wording and unlink', async () => {
  const { lease: l } = await specimen();
  run(l, l.root, inkInsert, { type: inkBlocks.page });
  const page = members(l, 'content').at(-1);
  const [source] = l.targets(page, 'content');
  run(l, page, inkAddNote, { role: inkNoteEdges[0] });
  const [edge] = l.targets(page, inkNoteEdges[0]);
  const [target] = l.targets(edge, 'content');
  const anchor = { kind: 'point', at: 0, affinity: 'after' };
  const { property } = l.semantics.dispatch(
    {
      kind: 'createProperty',
      type: inkMarks.note,
      owner: { kind: 'block', block: source.id },
      value: target.id,
      segments: [{ block: source.id, anchor }],
    },
    l.revision,
  );
  run(l, target, commandKey('replace'), { start: 0, end: 0, text: 'Independent note' });
  assert.deepEqual(l.semantics.property(property).segments[0].anchor, anchor);
  assert.throws(() => run(l, target, inkDelete), /held/);
  l.semantics.dispatch({ kind: 'removeProperty', property }, l.revision);
  assert.equal(l.semantics.headers(inkMarks.note).length, 0);
  assert.equal(l.editor(target).read(), 'Independent note');
});

/** Hold native format, text, owner and UUID lengths constant. Differences
 * remove one record group only. No edited counterfactual is installed. */
test('1 versus 100 equal-length definitions, marginal bytes, structural and unrelated typing work', async () => {
  const base = newDocument(crypto.randomUUID(), 'five words again');
  const source = crypto.randomUUID();
  base.blocks[1].id = source;
  base.relations[0].object.id = source;
  base.schema = 2;
  const bytes = (f) => Buffer.byteLength(JSON.stringify(f, null, 2));
  const trials = [];
  for (const count of [1, 100]) {
    const f = structuredClone(base);
    for (let i = 0; i < count; i++) addMember(f, crypto.randomUUID());
    const g = f.blocks[2].id;
    const edge = crypto.randomUUID();
    addMember(f, edge, { source: g, target: g, predicate: 'supports' });
    for (const r of f.relations.slice(1)) r.id = 'membership/' + r.object.id;
    let deny = false;
    const { lease: l, save } = await specimen(
      f,
      ({ action, target }) => !deny || action !== 'edit' || target.id !== source,
    );
    function use() {
      l.semantics.dispatch(
        {
          kind: 'createProperty',
          owner: { kind: 'document' },
          type: mark,
          value: g,
          segments: [{ block: source, anchor: { kind: 'range', start: 1, end: 4 } }],
        },
        l.revision,
      );
    }
    use();
    use();
    const full = await save();
    const minus = (id) =>
      bytes(full) -
      bytes({
        ...full,
        blocks: full.blocks.filter((b) => b.id !== id),
        relations: full.relations.filter((e) => e.object.id !== id),
      });
    const noUses = { ...full, standoff: [] };
    const single = { ...full, standoff: full.standoff.slice(0, 1) };
    const metric = {
      count,
      bytes: bytes(full),
      base: bytes(base),
      blocks: full.blocks.length,
      memberships: full.relations.length,
      definition: minus(g),
      last: minus(f.blocks[count + 1].id),
      relation: minus(edge),
      use: bytes(single) - bytes(noUses),
      additional: bytes(full) - bytes(single),
    };
    let events = 0;
    l.subscribeOwner('revision', () => events++);
    const before = l.work();
    run(l, l.first, commandKey('replace'), { start: 15, end: 15, text: 'a' });
    const after = l.work();
    metric.typing = Object.fromEntries(
      [
        'blockReads',
        'textReads',
        'deliveries',
        'transactions',
        'markReads',
        'segmentVisits',
        'changedSegments',
      ].map((k) => [k, after[k] - before[k]]),
    );
    const revision = l.revision;
    const slots = members(l).length;
    const add = () =>
      run(l, l.first, 'gloss/create@1', {
        ...capture(l),
        block: source,
        raw: 'motif:' + 'x'.repeat(42),
        interpretation: 'prefix',
      });
    deny = true;
    const start = l.work();
    assert.throws(add, /authority|forbidden/i);
    assert.equal(l.revision, revision);
    assert.equal(events, 1);
    metric.denied = {
      revision: l.revision - revision,
      transactions: l.work().transactions - start.transactions,
      deliveries: l.work().deliveries - start.deliveries,
    };
    deny = false;
    add();
    metric.definitionSlots = [slots, members(l).length];
    assert.equal(metric.definitionSlots[1], count + 1);
    console.log('native', JSON.stringify(metric));
    trials.push(metric);
  }
  assert.deepEqual(trials[0].typing, trials[1].typing);
  assert.deepEqual(trials[0].denied, trials[1].denied);
});
