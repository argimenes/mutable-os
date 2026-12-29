/** Construction I. Each memory binding is local to this test.
 * Glossary. [Order](../../ontology/glossary.md#term-order) is local to a role.
 * [Text gap](../../ontology/glossary.md#term-text-gap) counts preceding Unicode scalars. */
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRuntime } from '../index.ts';
import { argumentsOf } from '../application/index.mjs';
import { withLocalIntent } from '../core/local-references.ts';
import { inkDelete } from '../extensions/ink-repertoire-commands.mts';
import { createViews } from '../html.ts';
import assert from 'node:assert/strict';
import { newDocument, createResolver, memoryStorage, commandKey } from '../application/index.mjs';
import { makeBlock, relation } from '../application/profile.mts';
import { mediaServices } from '../media/convert.mjs';
import { gloss, glossMember, incidentMember, previewRemoval, confirmRemoval } from '../extensions/gloss.mts';
import { wireTree, liveFolioTree } from '../extensions/folio-profile.mjs';
import { captureBlockCopy, blockCopyReaderForLease, commitBlockCopy } from '../extensions/block-copy.mts';
const text = 'core/text@1',
  ids = (rows) => rows.map((r) => r.id);
const ref = (l, id) => ({ owner: l.owner, id }),
  kids = (l, id = l.root.id) => l.targets(ref(l, id), 'content');
const capture = (l, id) => captureBlockCopy(blockCopyReaderForLease(l), ref(l, id));
const state = (l) => [l.revision, l.dirty, l.oldestUndoableRevision, l.work().transactions];
const history = (l, k) => l.dispatch(l.root, commandKey(k), {}, { epoch: l.epoch, revision: l.revision });
const desc = (type, value) => ({ id: crypto.randomUUID(), type, value, meta: {} });
function add(f, id, type, data = {}, parent = f.root, role = 'content', properties = []) {
  const e = relation(crypto.randomUUID(), 'owned', role, parent, f.owner, id);
  e.order = f.relations.filter((x) => x.subject === parent && x.role === e.role).length;
  f.blocks.push({ ...makeBlock(id, type, data), properties });
  f.relations.push(e);
}
async function environment(entries, services = mediaServices()) {
  const storage = memoryStorage();
  for (const [key, f] of Object.entries(entries))
    await storage.replace(key + '.ink', null, JSON.stringify(f));
  const resolver = createResolver({ ...services, storage });
  return {
    resolver,
    open: (key) => resolver.openIndependentResource(key + '.ink'),
    registry: services.registry,
    async save(l, key) {
      await l.save();
      return JSON.parse((await storage.read(key + '.ink')).bytes);
    },
  };
}
import { navigatorFor } from '../navigation.ts';
import { createIndependentBlock } from '../index.ts';
test('cold Text follows principal entry through permutation, rank exchange and reopen', async () => {
  const image = newDocument(crypto.randomUUID(), 'AAA');
  image.schema = 2;
  image.blocks[1].id = image.relations[0].object.id = 'A';
  add(image, 'B', text, { text: ' B Ω ' });
  add(image, 'C', text, { text: 'CCC' });
  add(image, 'G', gloss.container, {}, image.root, gloss.role, [desc(gloss.type, 'atelier')]);
  add(image, 'T', text, { text: 'workshop' }, 'G');
  const seed = await environment({ seed: image }),
    l = await seed.open('seed');
  const segment = (block, start, end) => ({ block, anchor: { kind: 'range', start, end } });
  const mark = (l, type, value, segments) =>
    l.semantics.dispatch(
      { kind: 'createProperty', owner: { kind: 'document' }, type, value, segments },
      l.revision,
    );
  mark(l, gloss.use, 'G', [segment('A', 0, 2)]);
  const wire = await seed.save(l, 'seed');
  l.close();
  function permute(list) {
    const f = structuredClone(wire);
    f.blocks = [...list].map((i) => f.blocks.find((b) => b.id === (i === 'D' ? f.root : i)));
    return f;
  }
  const first = permute('DABCGT'),
    second = permute('TCGBDA'),
    swapped = structuredClone(first);
  function rank(f, id) {
    return f.relations.find((e) => e.object.id === id);
  }
  rank(swapped, 'A').order = 2;
  rank(swapped, 'C').order = 0;
  for (const [key, f] of Object.entries({ first, second, swapped })) {
    const { open, save, registry } = await environment({ source: f, target: newDocument() });
    const source = await open('source'),
      target = await open('target');
    function view(a, file) {
      const stored = wireTree(file, registry),
        live = liveFolioTree(a, registry);
      const enter = (r) => navigatorFor(registry, a, r).enter(r).path.at(-1).id;
      const row = {
        entry: enter(a.root),
        glossEntry: enter(ref(a, 'G')),
        order: ids(kids(a)).join(''),
        first: a.first.id,
        member: ids(a.targets(a.root, gloss.role)),
        children: ids(kids(a, 'G')),
        use: a.semantics.properties(gloss.use).map((h) => [h.value, h.segments[0].block]),
      };
      for (const tree of [stored, live]) {
        assert.equal(tree.children(file.root).join(''), row.order);
        assert.equal(tree.supplementary('T'), true);
        assert.deepEqual(tree.children('G'), ['T']);
      }
      assert.equal(row.entry, row.order[0]);
      assert.equal(row.glossEntry, 'T');
      assert.deepEqual(row.member, ['G']);
      assert.deepEqual(row.use, [['G', 'A']]);
      return row;
    }
    const before = view(source, f);
    assert.equal(before.order, key === 'swapped' ? 'CBA' : 'ABC');
    const prior = [state(source), state(target)];
    assert.throws(() => capture(source, 'G'), /Copy requires/);
    assert.throws(() => capture(source, 'A'), /No copy policy/);
    assert.deepEqual([state(source), state(target)], prior);
    commitBlockCopy(target, capture(source, 'B'));
    assert.equal(target.editor(kids(target)[1]).read(), ' B Ω ');
    const saved = await save(source, 'source'),
      again = await open('source');
    const after = view(again, saved);
    console.log(
      key,
      before,
      'saved',
      ids(saved.blocks)
        .map((i) => (i === saved.root ? 'D' : i))
        .join(''),
      'reopened',
      after.order,
      after.first,
    );
    assert.deepEqual(after, before);
    assert.equal(after.first, after.entry);
    // The CLI enters through the real media host. Use only this test's
    // disposable saved bytes. A live selection is never inferred here.
    const directory = await mkdtemp(join(tmpdir(), 'entry-'));
    try {
      const filename = join(directory, 'order.ink');
      await writeFile(filename, JSON.stringify(saved));
      const cli = fileURLToPath(new URL('../media/cli.mjs', import.meta.url));
      const result = JSON.parse(
        execFileSync(process.execPath, ['--experimental-transform-types', cli, 'inspect', filename], {
          encoding: 'utf8',
        }),
      );
      assert.equal(result.firstText, after.entry === 'A' ? 'AAA' : 'CCC');
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
    assert.equal(
      again.semantics.authoredId(again.semantics.properties(gloss.use)[0].id),
      source.semantics.authoredId(source.semantics.properties(gloss.use)[0].id),
    );
    source.close();
    again.close();
    target.close({ discard: true });
  }
  const tie = structuredClone(first);
  rank(tie, 'B').order = 0;
  await assert.rejects((await environment({ tie })).open('tie'), (e) => {
    console.log('tie refusal', e.message);
    return true;
  });
});
test('non-Text entry excludes later Text and an explicit target remains available', async () => {
  const services = mediaServices();
  services.registry.install({
    blocks: [
      {
        key: 'probe/figure@1',
        roles: services.registry.block(text).roles,
        capabilities: ['navigation.focus', 'document.content'],
      },
    ],
  });
  const f = newDocument();
  f.blocks[1].type = 'probe/figure@1';
  f.blocks[1].data = {};
  for (const later of [false, true]) {
    if (later) add(f, 'later', text, { text: 'deliberate' });
    const env = await environment({ fig: f }, services),
      a = await env.open('fig');
    assert.equal(a.first, undefined);
    assert.equal(navigatorFor(env.registry, a, a.root).enter(a.root).path.at(-1).id, 'text');
    a.close();
    if (later) {
      const reader = await env.resolver.openReadOnlyResource('fig.ink', { owner: f.owner, id: 'later' });
      assert.equal(reader.target.id, 'later');
      reader.close();
    }
  }
});
test('closed entry policy cannot be bypassed to find hidden Text', async () => {
  const services = mediaServices();
  let entries = 0;
  const container = services.registry.block('core/container@1');
  services.registry.install({
    blocks: [
      {
        ...container,
        key: 'probe/gate@1',
        navigation: {
          ...container.navigation,
          enter: () => {
            entries++;
            return [];
          },
        },
      },
    ],
  });
  const f = newDocument();
  f.blocks[1].type = 'probe/gate@1';
  f.blocks[1].data = {};
  add(f, 'hidden', text, { text: 'ineligible' }, 'text');
  const a = await (await environment({ gate: f }, services)).open('gate');
  assert.equal(a.first, undefined);
  assert.equal(entries, 1);
  const editor = a.editor(ref(a, 'hidden'));
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'x' }, a.revision);
  assert.equal(a.first, undefined);
  assert.equal(entries, 1, 'typing and hint reads never re-run cold navigation');
  a.close({ discard: true });
});
test('retired cold hint stays absent until the same Text returns on Undo', async () => {
  const f = newDocument();
  add(f, 'next', text, { text: 'next' });
  const a = await (await environment({ hint: f })).open('hint'),
    first = a.first;
  a.dispatch(first, inkDelete, {}, { epoch: a.epoch, revision: a.revision });
  assert.equal(a.first, undefined);
  history(a, 'undo');
  assert.deepEqual(a.first, first);
  a.close();
});
/** Extend only the explicit fixture with a second declared endpoint family.
 * Repeated fields naming the same target must not duplicate retirements. */
function network() {
  const e = incidentMember(),
    q = incidentMember(),
    key = 'probe/citation@1',
    data = 'probe/cites@1';
  q.role = 'probe/citations@1';
  q.receiver = { ...q.receiver, key, capabilities: [key] };
  q.descriptors = [{ ...q.descriptors[0], key: data, group: data, appliesTo: [key] }];
  q.references = { property: data, fields: { source: gloss.link, target: gloss.link } };
  const f = newDocument(crypto.randomUUID(), 'source');
  f.schema = 2;
  for (const g of ['G', 'H']) {
    add(f, g, gloss.container, {}, f.root, gloss.role);
    add(f, g + 't', text, { text: 'content' }, g);
  }
  const ends = (source, target) => ({ source, target, predicate: 'mentions' });
  add(f, 'E', gloss.link, {}, f.root, gloss.links, [desc(gloss.ends, ends('G', 'H'))]);
  add(f, 'Q', key, {}, f.root, q.role, [desc(data, ends('E', 'E'))]);

  add(f, 'other', gloss.link, {}, f.root, gloss.links, [desc(gloss.ends, ends('H', 'H'))]);
  return { q, e, f, key, data, ends };
}
test('writer refuses direct-only trusted retirement independently of confirmation preview', async () => {
  const { q, e, f } = network(),
    services = mediaServices([glossMember(), e, q]);
  services.commands.register({
    key: 'probe/incomplete@1',
    action: 'structure',
    targetKind: 'block',
    contextual: true,
    args: argumentsOf(),
    prepare() {
      return withLocalIntent(
        { kind: 'assemble', place: [], retire: ['Gt', 'G', 'E'] },
        { kind: 'remove', id: 'G', uses: [] },
      );
    },
  });
  const l = await (await environment({ demo: f }, services)).open('demo');
  const before = state(l);
  assert.throws(
    () => l.dispatch(l.root, 'probe/incomplete@1', {}, { epoch: l.epoch, revision: l.revision }),
    /closure|reference/i,
  );
  assert.deepEqual(state(l), before);
  l.close();
});
test('required edge chain is explicit, reversible and independently openable at each Save', async () => {
  const { q, e, f, data } = network();
  let denied = false,
    calls = [];
  const env = await environment(
    { demo: f },
    {
      ...mediaServices([glossMember(), e, q]),
      authorize: ({ action, target }) => {
        calls.push([action, target.id]);
        return !(denied && action === 'structure');
      },
    },
  );
  const l = await env.open('demo'),
    preview = () => previewRemoval(l, env.registry, ref(l, 'G'));
  let publications = 0;
  l.subscribeOwner('revision', () => publications++);
  const cancelled = preview();
  assert.deepEqual(ids(cancelled.edges), ['E', 'Q']);
  assert.equal(cancelled.edges[1].required[0].id, 'E');
  assert.deepEqual(
    cancelled.edges[1].required.map((r) => r.field),
    ['source', 'target'],
  );
  assert.equal(l.dirty, false);
  assert.equal(publications, 0);
  const stale = preview();
  l.semantics.dispatch(
    {
      kind: 'createProperty',
      owner: { kind: 'document' },
      type: gloss.use,
      value: 'G',
      segments: [{ block: 'text', anchor: { kind: 'range', start: 0, end: 2 } }],
    },
    l.revision,
  );
  const clean = (f) => JSON.parse(JSON.stringify(f, (k, v) => (k === 'rev' ? undefined : v)));
  async function check(saved) {
    const file = await env.save(l, 'demo'),
      fresh = await env.open('demo');
    assert.deepEqual(ids(fresh.targets(fresh.root, gloss.role)), saved ? ['G', 'H'] : ['H']);
    assert.deepEqual(ids(fresh.targets(fresh.root, gloss.links)), saved ? ['E', 'other'] : ['other']);
    assert.deepEqual(ids(fresh.targets(fresh.root, q.role)), saved ? ['Q'] : []);
    assert.equal(fresh.semantics.properties(gloss.use).length, saved ? 1 : 0);
    if (saved)
      assert.equal(fresh.blockProperties(ref(fresh, 'Q')).find((p) => p.type === data).value.target, 'E');
    fresh.close();
    return clean(file);
  }
  const before = await check(true),
    initial = state(l);
  assert.throws(() => confirmRemoval(l, stale));
  assert.throws(() => confirmRemoval(l, { ...preview(), edges: [] }));
  denied = true;
  assert.throws(() => confirmRemoval(l, preview()));
  denied = false;
  assert.deepEqual(state(l), initial);
  assert.equal(publications, 1);
  assert.deepEqual(await check(true), before);
  const chosen = preview();
  calls = [];
  confirmRemoval(l, chosen);
  assert.ok(!calls.some(([a, id]) => a === 'edit' && ['H', 'Ht', 'other'].includes(id)));
  assert.equal(publications, 2);
  assert.equal(l.revision, initial[0] + 1);
  const after = await check(false);
  history(l, 'undo');
  assert.deepEqual(await check(true), before);
  history(l, 'redo');
  assert.deepEqual(await check(false), after);
  l.close();
});
test('cycle discovery visits each dependent once and leaves unrelated links', async () => {
  const { e, q, f, data, key, ends } = network();
  q.references.fields.target = key;
  f.blocks.find((b) => b.id === 'Q').properties[0].value.target = 'Q2';
  add(f, 'Q2', key, {}, f.root, q.role, [desc(data, ends('other', 'Q'))]);
  const env = await environment({ demo: f }, mediaServices([glossMember(), e, q]));
  const l = await env.open('demo'),
    p = previewRemoval(l, env.registry, ref(l, 'G'));
  assert.deepEqual(ids(p.edges), ['E', 'Q', 'Q2']);
  confirmRemoval(l, p);
  await env.save(l, 'demo');
  const other = await env.open('demo');
  assert.deepEqual(ids(other.targets(other.root, gloss.links)), ['other']);
  other.close();
  l.close();
});
test('registered native Text presentation is required, and independent containers cannot borrow it', () => {
  const { registry } = mediaServices(),
    views = createViews();
  for (const type of [text, 'core/container@1']) {
    const block = createIndependentBlock(registry, {
      owner: null,
      id: 'one',
      type,
      ...(type === text ? { text: 'abc' } : {}),
    });
    assert.throws(
      () => views.mountIndependentText(block, {}),
      /missing independent Text view|not an independent Text/,
    );
    block.dispose();
  }
});

test('required inbound reference without explicit dependent policy obstructs the plan, not other thoughts', async () => {
  const { e, q, f } = network();
  delete q.authoring.dependentRelationship;
  const env = await environment({ demo: f }, mediaServices([glossMember(), e, q]));
  const l = await env.open('demo'),
    before = state(l);
  assert.throws(() => previewRemoval(l, env.registry, ref(l, 'G')), /Q.*source requires E/);
  assert.deepEqual(state(l), before);
  l.close();
});

test('read-only, closed and transferred independent ports cannot mutate their former individual', () => {
  const { registry } = mediaServices();
  const block = createIndependentBlock(registry, { owner: null, id: 'one', type: text, text: 'local' });
  const views = createViews();
  let issued,
    deliveries = 0,
    closures = 0;
  views.registerIndependentText(text, (port) => {
    issued = port.editor();
    issued.subscribe(
      () => deliveries++,
      () => closures++,
    );
  });
  const dom = new JSDOM('<main></main>', { pretendToBeVisual: true });
  const host = dom.window.document.querySelector('main');
  const change = { kind: 'replace', start: 0, end: 0, text: '!' };
  const release = views.mountIndependentText(block, host, true);
  assert.throws(() => issued.dispatch(change, 0), /read-only/);
  release();
  const retired = issued;
  views.mountIndependentText(block, host);
  assert.throws(() => retired.dispatch(change, 0), /closed/);
  issued.dispatch(change, 0);
  assert.equal(deliveries, 1);
  const root = { owner: 'receiving', id: 'D' },
    peer = { owner: root.owner, id: 'p' };
  const runtime = createRuntime(registry, {
    blocks: [
      { ...root, type: 'core/document@1' },
      { ...peer, type: text, text: 'here' },
    ],
    edges: [{ from: root, to: peer, role: 'content' }],
  });
  try {
    runtime.adoptIndependentBlock(
      root,
      block,
      { parent: 'D', role: 'content', index: 1 },
      { sourceRevision: 1, targetRevision: 0 },
    );
    assert.equal(closures, 1);
    assert.equal(host.childElementCount, 0);
    assert.throws(() => issued.dispatch(change, 1), /closed|retired/);
    assert.equal(runtime.editor({ owner: root.owner, id: 'one' }).read(), '!local');
    assert.throws(() => views.mountIndependentText(block, host), /retired|independent/);
  } finally {
    runtime.dispose();
    dom.window.close();
  }
});
