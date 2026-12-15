/** Qualify scoped input, command discovery and compound structure edits through independent
 * providers. Fixtures capture invocations from a concrete occurrence and compare persisted
 * graph content across history and restart. Generated hierarchy edits use a separate walk
 * over wire relationships to check reading order. */

/**
 * Glossary
 * [Invocation](../../ontology/glossary.md#term-invocation) — An occurrence, target, selection and revision captured for discovery or
 * command execution.
 * [Scope](../../ontology/glossary.md#term-input-scope) — A temporary input mode in a stack with an owning occurrence.
 * [Provider](../../ontology/glossary.md#term-provider) — An independently registered lookup or command contribution.
 * [Reading order](../../ontology/glossary.md#term-reading-order) — Preorder traversal of the authored hierarchy.
 * [Compound edit](../../ontology/glossary.md#term-compound-edit) — Multiple coordinated primitives admitted as one reversible change.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry } from '@metamorphosis/chrysalis-i1';
import { installFoundation } from '@metamorphosis/chrysalis-i1/foundation';
import { installTopology } from '@metamorphosis/chrysalis-i1/topology';
import { createViews } from '@metamorphosis/chrysalis-i1/html';
import {
  argumentsOf,
  captureInvocation,
  commandRegistry,
  createResolver,
  inputGateway,
  installCommands,
  installMoveCommand,
  lookupRegistry,
  memoryStorage,
} from '@metamorphosis/chrysalis-i1/application';
import { installLabBlocks, laboratory } from '../host/topology-lab.mjs';
import { installAuthoring } from '../host/authoring-commands.mjs';

/** Install the lab’s authoring commands and create one memory-backed document. Modify the
 * seed before admission when a case needs unusual roles or fields. Return invocation
 * helpers and a save helper that reads durable bytes back from storage. */
async function openAuthoringFixture(authorize, modify) {
  const registry = createRegistry();
  const commands = commandRegistry();
  const storage = memoryStorage();
  installFoundation(registry);
  installTopology(registry);
  installLabBlocks(registry, createViews());
  installCommands(commands);
  installMoveCommand(commands);
  installAuthoring(commands);
  const resolver = createResolver({ registry, commands, storage, authorize });
  const seed = laboratory('trial');
  modify?.(seed);
  const lease = await resolver.create('trial.ink', { seed });
  const createOwnerRef = (id) => ({ owner: lease.owner, id });
  const capture = (id, input = { anchor: 0, head: 0 }, signal = new AbortController().signal) =>
    captureInvocation(lease, createOwnerRef(id), input, signal);
  const invoke = (cmd, id, input, args) => capture(id, input).invoke(cmd, args);
  const children = (id, role) => lease.targets(createOwnerRef(id), role).map((r) => r.id);
  // The lease acknowledges the manual save before the fixture reads the bytes. Returning
  // parsed file content keeps persistent Block and relationship checks independent of live
  // navigation indexes.
  const save = async () => {
    await lease.save();
    return JSON.parse((await storage.read('trial.ink')).bytes);
  };
  return {
    /** Live lease for the trial.ink Document admitted from the optionally modified seed. */
    lease,

    /** Definition registry used to admit the trial and resolve its Block and topology policies. */
    registry,

    /** Command registry with foundation, move and authoring actions installed. */
    commands,

    /** In-memory storage holding the saved trial.ink envelope. */
    storage,

    /** Document resolver for this fixture’s registry, storage, commands and authorization callback. */
    resolver,

    /** Qualify a Block ID with the opened lease’s owner. */
    ref: createOwnerRef,

    /** Capture a command invocation at a Block with directed scalar gaps and the supplied cancellation signal. */
    capture,

    /** Capture the target and selection, then invoke the registered command with its arguments. */
    invoke,

    /** Return ordered target Block IDs for a Block and relationship role. */
    children,

    /** Manually save the live lease, read back trial.ink and return its parsed durable envelope. */
    save,
  };
}
/** Project persisted graph content for equality checks across revisions. Revision metadata
 * is intentionally omitted while relationships and standoff records remain in the
 * comparison. */
const authoredContent = (file) => ({
  /** Persisted Block records with each revision field omitted for cross-revision content comparison. */
  blocks: file.blocks.map(({ rev, ...b }) => b),

  /** Persisted relationships compared in their original order. */
  relations: file.relations,

  /** Persisted standoff Property records compared across the captured files. */
  standoff: file.standoff,
});
test('scope stack suspends and resumes parents, delegates by priority, expires with its provider', () => {
  const gateway = inputGateway();
  const firstOccurrence = {};
  const secondOccurrence = {};
  const seen = [];
  const packet = { gesture: 'Down' };
  const fallback = () => {
    seen.push('native');
    return 'native';
  };
  gateway.bind('Down', () => {
    seen.push('navigation');
    return 'consume';
  });
  const off = gateway.bind(
    'Down',
    () => {
      seen.push('preview');
      return 'delegate';
    },
    10,
  );
  const withdraw = gateway.register('palette', (_, ctx) => {
    seen.push(ctx);
    return 'consume';
  });
  gateway.register('field', () => 'native');
  gateway.enter(firstOccurrence, 'palette', 'parent', (reason) => seen.push(reason));
  const finish = gateway.enter(firstOccurrence, 'field', {}, (reason) => seen.push(reason));
  assert.equal(gateway.route(packet, firstOccurrence, fallback), 'native');
  assert.equal(gateway.route(packet, secondOccurrence, fallback), 'consume');
  finish('cancel');
  off();
  assert.equal(gateway.route(packet, firstOccurrence, fallback), 'consume');
  withdraw();
  assert.equal(gateway.route({ gesture: 'Printable' }, firstOccurrence, fallback), 'native');
  assert.deepEqual(seen, ['preview', 'navigation', 'cancel', 'parent', 'withdrawn', 'native']);
  const bad = gateway.bind('Down', async () => 'consume', 99);
  assert.throws(() => gateway.route(packet, secondOccurrence), /synchronous/);
  bad();
});
test('independent lookup providers obey the same cancellation, failure, withdrawal and ordering contract', async () => {
  for (const name of ['one', 'two']) {
    const providers = lookupRegistry();
    const owner = new AbortController();
    const pending = [];
    const off = providers.register(
      name,
      (q, signal) => new Promise((resolve, reject) => pending.push({ q, signal, resolve, reject })),
    );
    const lookup = providers.session(owner.signal);
    const results = [];
    const errors = [];
    const search = (q) =>
      lookup.search(
        name,
        q,
        (r) => results.push(r),
        (e) => errors.push(e.message),
      );
    const first = search('old');
    const next = search('new');
    assert(pending[0].signal.aborted);
    pending[1].resolve([{ key: name }]);
    await next;
    pending[0].resolve(['stale']);
    await first;
    const empty = search('none');
    pending[2].resolve([]);
    await empty;
    const fail = search('failure');
    pending[3].reject(Error('fixture failure'));
    await fail;
    const cancelled = search('withdraw');
    off();
    pending[4].resolve(['late']);
    await cancelled;
    assert.deepEqual(results, [[{ key: name }], []]);
    assert.deepEqual(errors, ['fixture failure', 'Lookup provider withdrawn']);
    const dispose = providers.register(name, () => new Promise((r) => pending.push(r)));
    const closed = search('close');
    owner.abort();
    pending[5](['too late']);
    await closed;
    assert.equal(results.length, 2);
    dispose();
  }
});
test('reading-order promotion preserves a subtree, following siblings, identity and opaque data through exact history and restart', async () => {
  const { lease, invoke, children, save, resolver, ref } = await openAuthoringFixture(
    undefined,
    (file) => {
      file.blocks.find((b) => b.id === 'reeds').data.label = 'retained';
    },
  );
  const before = authoredContent(await save());
  const editVersion = lease.revision;
  const events = [];
  lease.subscribeStructure(ref('itinerary'), () => events.push(children('samples', 'items')));
  invoke('list/outdent@1', 'reeds-text');
  assert.equal(lease.revision, editVersion + 1);
  assert.deepEqual(children('itinerary', 'items'), ['bank', 'reeds', 'estuary']);
  assert.deepEqual(children('samples', 'items'), ['stem', 'silt']);
  assert(events.every((ids) => ids.join() === 'stem,silt'));
  const after = authoredContent(await save());
  invoke('core/undo@1', 'opening');
  assert.deepEqual(authoredContent(await save()), before);
  invoke('core/redo@1', 'opening');
  assert.deepEqual(authoredContent(await save()), after);
  lease.close();
  const reopened = await resolver.open('trial.ink');
  assert.equal(reopened.settings(ref('reeds')).label, 'retained');
  assert.equal(reopened.parent(ref('silt')).parent.id, 'samples');
  assert.equal(reopened.route('owns-features'), undefined);
  reopened.close();
});
test('selected consecutive sibling moves use one transaction and preserve individual children', async () => {
  const { lease, ref, children, invoke, save } = await openAuthoringFixture();
  const before = authoredContent(await save());
  invoke('list/outdent@1', 'reeds-text', { items: ['reeds', 'silt'] });
  assert.deepEqual(children('itinerary', 'items'), ['bank', 'reeds', 'silt', 'estuary']);
  assert.equal(lease.parent(ref('stem')).parent.id, 'samples');
  invoke('list/indent@1', 'reeds-text', { items: ['reeds', 'silt'] });
  const newList = children('bank', 'content')[1];
  assert.deepEqual(children(newList, 'items'), ['reeds', 'silt']);
  const revision = lease.revision;
  assert.throws(() => invoke('list/outdent@1', 'reeds-text', { items: ['silt', 'reeds'] }));
  assert.equal(lease.revision, revision);
  invoke('core/undo@1', 'opening');
  invoke('core/undo@1', 'opening');
  assert.deepEqual(authoredContent(await save()), before);
  lease.close();
});
test('split and list exit preserve scalar gaps, content, empty-container retirement and reversible placement', async () => {
  const { lease, ref, invoke, save, children } = await openAuthoringFixture();
  const editor = lease.editor(ref('estuary-text'));
  editor.dispatch(
    { kind: 'replace', start: 0, end: editor.length, text: '😀estuary' },
    lease.revision,
  );
  const before = authoredContent(await save());
  const split = invoke('list/split@1', 'estuary-text', { anchor: 1, head: 1 });
  const newText = split.focus.id;
  const held = lease.editor(ref(newText));
  assert.equal(editor.read(), '😀');
  assert.equal(held.read(), 'estuary');
  const newItem = lease.parent(ref(newText)).parent.id;
  assert.equal(children('itinerary', 'items').at(-1), newItem);
  invoke('core/undo@1', 'opening');
  assert.throws(() =>
    held.dispatch({ kind: 'replace', start: 0, end: 0, text: 'expired' }, lease.revision),
  );
  assert.deepEqual(authoredContent(await save()), before);
  invoke('core/redo@1', 'opening');
  invoke('list/boundary@1', newText);
  assert.equal(lease.parent(ref(newText)).parent.id, lease.root.id);
  assert(!children('itinerary', 'items').includes(newItem));
  invoke('core/undo@1', 'opening');
  assert.equal(lease.parent(ref(newText)).parent.id, newItem);
  lease.close({ discard: true });
});
test('the registered list command transfers a crossing Document Property and saves both active targets', async () => {
  const { lease, invoke, save } = await openAuthoringFixture();
  const source = 'estuary-text';
  const { property } = lease.semantics.dispatch({
    kind: 'createProperty', owner: { kind: 'document' }, type: 'trial/red@1', value: 'crossing',
    segments: [{ block: source, anchor: { kind: 'range', start: 0, end: 3 } }],
  }, lease.revision);
  const before = lease.semantics.property(property);
  const receipt = invoke('list/split@1', source, { anchor: 1, head: 1 });
  const saved = (await save()).standoff.find(header => header.value === 'crossing');
  assert.deepEqual(saved.segments.map(segment => [segment.block, segment.anchor]), [
    [source, { kind: 'range', start: 0, end: 1 }],
    [receipt.focus.id, { kind: 'range', start: 0, end: 2 }],
  ]);
  invoke('core/undo@1', 'opening');
  assert.deepEqual(lease.semantics.property(property), before);
  lease.close({ discard: true });
});
test('compound refusal leaves previous graph, dirty and revision intact including a late invalid edge or annotated split', async () => {
  let canEdit = true;
  const { commands, lease, ref, invoke, save } = await openAuthoringFixture(
    ({ action }) => action !== 'edit' || canEdit,
  );
  const editor = lease.editor(ref('reeds-text'));
  editor.dispatch({ kind: 'annotate', type: 'trial/red@1', start: 2, end: 5 }, lease.revision);
  const base = authoredContent(await save());
  const version = lease.revision;
  assert.throws(() => invoke('list/split@1', 'reeds-text', { anchor: 3, head: 3 }));
  canEdit = false;
  assert.throws(() => invoke('list/split@1', 'reeds-text', { anchor: 7, head: 7 }), {
    code: 'forbidden',
  });
  commands.register({
    key: 'test/invalid@1',
    action: 'structure',
    args: argumentsOf(),
    prepare: () => ({
      kind: 'assemble',
      create: [{ id: 'draft', type: 'example/list@1' }],
      place: [
        { child: 'draft', parent: 'bank', role: 'content', index: 1 },
        { child: 'bank', parent: 'draft', role: 'items', index: 0 },
      ],
    }),
  });
  assert.throws(() => invoke('test/invalid@1', lease.root.id), /cyclic/);
  assert.throws(() => lease.type(ref('draft')));
  assert.equal(lease.dirty, false);
  assert.equal(lease.revision, version);
  assert.deepEqual(authoredContent(await save()), base);
  lease.close();
});
test('one registry supports exposures, independent metadata, aliases, tag and relation queries, revalidation and withdrawal', async () => {
  let grant = true;
  const { commands, lease, capture, invoke, ref } = await openAuthoringFixture(
    ({ action }) => action !== 'structure' || grant,
  );
  const source = capture('reeds-text');
  for (const modality of ['keyboard', 'menu', 'slash'])
    assert.equal(source.discover({ modality, query: 'outdent' })[0].status, 'available');
  const off = commands.contribute('independent', 'list/outdent@1', {
    tags: ['trial'],
    aliases: ['raise'],
    modalities: ['toolbar'],
  });
  assert.deepEqual(
    source
      .discover({ query: 'raise', tag: 'trial', category: 'List editing', modality: 'toolbar' })
      .map((c) => c.key),
    ['list/outdent@1'],
  );
  assert.deepEqual(
    source.discover({ related: { key: 'list/indent@1', kind: 'antonym' } }).map((c) => c.key),
    ['list/outdent@1'],
  );
  assert(source.discover({ sharesTags: 'list/outdent@1' }).length >= 2);
  assert.throws(() => commands.contribute('x', 'list/outdent@1', { action: 'save' }));
  grant = false;
  assert.equal(source.discover({ query: 'raise' })[0].status, 'forbidden');
  assert.throws(() => source.invoke('list/outdent@1'), { code: 'forbidden' });
  off();
  assert.deepEqual(source.discover({ modality: 'toolbar' }), []);
  grant = true;
  const editor = lease.editor(ref('reeds-text'));
  editor.dispatch({ kind: 'annotate', type: 'trial/red@1', start: 0, end: 4 }, lease.revision);
  const atMark = capture('reeds-text', { anchor: 1, head: 3, hit: 2 });
  assert.deepEqual(
    new Set(atMark.discover({ query: 'delete', modality: 'menu' }).map((c) => c.key)),
    new Set(['text/delete@1', 'annotation/retire@1']),
  );
  const signal = new AbortController();
  const held = capture('opening', {}, signal.signal);
  signal.abort();
  assert.throws(() => held.invoke('core/save@1'), /closed/);
  assert.throws(() => source.invoke('list/outdent@1'), /changed/);
  const withdrawal = commands.register({
    key: 'ext/point@1',
    args: argumentsOf(),
    action: 'edit',
    prepare: () => ({ kind: 'replace', start: 0, end: 0, text: 'X' }),
  });
  commands.contribute('third', 'ext/point@1', { modalities: ['menu'] });
  assert(atMark.discover({ modality: 'menu' }).some((c) => c.key === 'ext/point@1'));
  withdrawal();
  assert.throws(() => atMark.invoke('ext/point@1'), { code: 'unsupported' });
  assert.throws(() => invoke('block/grid@1', 'opening', {}, { columns: 0 }), { code: 'invalid' });
  lease.close({ discard: true });
});
test('collective annotation validates the last scalar range before any publication', async () => {
  const { lease, ref, capture } = await openAuthoringFixture();
  const editor = lease.editor(ref('opening'));
  const ranges = [
    { start: 0, end: 2 },
    { start: 4, end: 7 },
  ];
  const events = [];
  editor.subscribe((d) => events.push(d.properties.length));
  const dispatchSelectionCommand = (ranges) =>
    capture('opening', { ranges }).invoke('annotation/collect@1', { type: 'trial/blue@1' });
  const rev = lease.revision;
  assert.throws(() => dispatchSelectionCommand([...ranges, { start: 8, end: 1000 }]));
  assert.equal(lease.revision, rev);
  assert.deepEqual(events, []);
  dispatchSelectionCommand(ranges);
  assert.deepEqual(events, [2]);
  assert.equal(editor.marks().length, 2);
  editor.dispatch({ kind: 'undo' }, lease.revision);
  assert.deepEqual(events, [2, 2]);
  assert.equal(editor.marks().length, 0);
  lease.close({ discard: true });
});
test('ordinary input visits no discovery predicates, unrelated bindings, text snapshots or topology projections', async () => {
  const { lease, commands, ref } = await openAuthoringFixture();
  const g = inputGateway();
  let probes = 0;
  for (let i = 0; i < 1000; i++) {
    commands.register({
      key: 'test/probe' + i + '@1',
      action: 'edit',
      args: argumentsOf(),
      applicable: () => {
        probes++;
        return true;
      },
      prepare: () => ({ kind: 'remove', id: 1 }),
    });
    g.bind('F' + i, () => {
      probes++;
      return 'delegate';
    });
  }
  const editor = lease.editor(ref('opening'));
  const before = lease.work();
  for (let i = 0; i < 40; i++) {
    g.route({ gesture: 'x' }, editor, () => 'native');
    editor.dispatch({ kind: 'replace', start: i, end: i, text: 'x' }, editor.revision);
  }
  const after = lease.work();
  assert.equal(probes, 0);
  for (const k of ['blockReads', 'textReads', 'markReads']) assert.equal(after[k], before[k], k);
  assert.equal(after.transactions - before.transactions, 40);
  lease.close({ discard: true });
});

test('both laboratory lookup implementations can replace each other without a change to the session', async () => {
  const { installMockLookups } = await import('../host/mock-lookups.mjs');
  const providers = lookupRegistry();
  installMockLookups(providers);
  for (const name of providers.keys()) {
    const controller = new AbortController();
    const session = providers.session(controller.signal);
    const values = [];
    const errors = [];
    const lookup = (q) =>
      session.search(
        name,
        q,
        (v) => values.push(v),
        (e) => errors.push(e.message),
      );
    const stale = lookup('Dodgson');
    await lookup('absent');
    await stale;
    assert.deepEqual(values, [[]]);
    await lookup('Carroll');
    assert(values[1].every((c) => c.label && c.type.startsWith('trial/')));
    assert(values[1].length);
    if (name === 'Notebook') {
      await lookup('!');
      assert.deepEqual(errors, ['Notebook lookup failed']);
    }
    const closing = lookup('Dodgson');
    controller.abort();
    await closing;
    assert.equal(values.length, 2);
  }
});

test('disposal during command preparation cancels admission and an independent context query expires with its lease', async () => {
  const { commands, lease, capture, resolver } = await openAuthoringFixture();
  const life = new AbortController();
  const peer = await resolver.open('trial.ink');
  let state;
  commands.register({
    key: 'external/prepare@1',
    args: argumentsOf(),
    action: 'edit',
    contextual: true,
    prepare: (_, ctx) => {
      state = ctx;
      life.abort();
      return { kind: 'replace', start: 0, end: 0, text: 'late' };
    },
  });
  const before = lease.revision;
  assert.throws(() => capture('opening', {}, life.signal).invoke('external/prepare@1'), /closed/);
  assert.equal(lease.revision, before);
  lease.close();
  assert.throws(() => state.parent(state.target), /expired/);
  peer.close({ discard: true });
});
test('a created Grid accepts edits, sparse original wire identities survive and reconstruction restores new content and ranges', async () => {
  const { lease, ref, invoke, save, children, resolver } = await openAuthoringFixture();
  const before = authoredContent(await save());
  invoke('block/grid@1', 'opening', {}, { columns: 2 });
  const grid = children('sequence', 'content')[1];
  const [cell] = children(grid, 'content');
  const text = lease.editor(ref(cell));
  text.dispatch({ kind: 'replace', start: 0, end: 0, text: '🌊 bank' }, lease.revision);
  text.dispatch({ kind: 'annotate', type: 'trial/red@1', start: 0, end: 1 }, lease.revision);
  const after = authoredContent(await save());
  for (let i = 0; i < 3; i++) invoke('core/undo@1', 'opening');
  assert.deepEqual(authoredContent(await save()), before);
  for (let i = 0; i < 3; i++) invoke('core/redo@1', 'opening');
  assert.deepEqual(authoredContent(await save()), after);
  lease.close();
  const reopen = await resolver.open('trial.ink');
  assert.equal(reopen.editor(ref(cell)).read(), '🌊 bank');
  assert.equal(reopen.editor(ref(cell)).marks().length, 1);
  assert.equal(reopen.route('membership/' + cell).subject, grid);
  reopen.close();
});

test('List traversal inside a Grid exhausts the List before the outer spatial step', async () => {
  const { navigatorFor } = await import('@metamorphosis/chrysalis-i1/navigation');
  const { lease, registry, ref } = await openAuthoringFixture(undefined, (seed) => {
    const edge = seed.relations.find((r) => r.object.id === 'itinerary');
    Object.assign(edge, { subject: 'north-east', role: 'core/content@1', order: 2 });
  });
  const solver = navigatorFor(registry, lease, lease.root);
  const down = (id) => solver.resolve(ref(id), { direction: 'down', advance: true }).path.at(-1).id;
  for (const [from, to] of [
    ['bank-text', 'reeds-text'],
    ['reeds-text', 'stem-text'],
    ['stem-text', 'silt-text'],
    ['silt-text', 'estuary-text'],
    ['estuary-text', 'south-east'],
  ])
    assert.equal(down(from), to);
  lease.close({ discard: true });
});

test('withdrawing a nested mode releases other participants even if one disposer fails', () => {
  const gateway = inputGateway();
  const scope = {};
  const released = [];
  const off = gateway.register('temporary', () => 'suppress');
  gateway.enter(scope, 'temporary', {}, () => {
    released.push(1);
  });
  gateway.enter(scope, 'temporary', {}, () => {
    throw Error('cleanup fixture');
  });
  gateway.enter({}, 'temporary', {}, () => {
    released.push(2);
  });
  assert.throws(off, AggregateError);
  assert.deepEqual(released, [1, 2]);
  assert.equal(gateway.route({ gesture: 'x' }, scope), 'delegate');
});
test('a withdrawn lookup result expires even while its source revision remains current', async () => {
  const { lease, capture } = await openAuthoringFixture();
  const providers = lookupRegistry();
  const off = providers.register('test', async () => ['candidate']);
  const session = providers.session(new AbortController().signal);
  let ticket;
  await session.search(
    'test',
    '',
    (_, signal) => {
      ticket = signal;
    },
    () => {},
  );
  const invocation = capture('opening', { ranges: [{ start: 0, end: 1 }] });
  const before = lease.revision;
  off();
  assert.throws(() =>
    invocation.invoke('annotation/collect@1', { type: 'trial/blue@1' }, undefined, ticket),
  );
  assert.equal(lease.revision, before);
  lease.close({ discard: true });
});

test('generated indent and outdent sequences preserve independently traversed wire reading order', async () => {
  const { capture, invoke, save, lease } = await openAuthoringFixture();
  /** Determine reading order by traversing the saved containment relationships. Keeping
   * this independent of the command’s own navigation and move code can reveal a reorder
   * even when undo succeeds. */
  function readingOrderFromWire(file) {
    const byParent = Map.groupBy(
      file.relations.filter((r) => r.kind === 'owned'),
      (r) => r.subject,
    );
    const visit = (id) => [
      id,
      ...(byParent.get(id) ?? [])
        .sort((a, b) => a.order - b.order)
        .flatMap((e) => visit(e.object.id)),
    ];
    return visit('itinerary').filter((id) => id.endsWith('-text'));
  }
  const original = await save();
  const expected = readingOrderFromWire(original);
  let seed = 1543;
  for (let i = 0; i < 24; i++) {
    const available = expected.flatMap((id) =>
      capture(id)
        .discover({ modality: 'keyboard', tag: 'hierarchy' })
        .filter(
          (c) => ['list/indent@1', 'list/outdent@1'].includes(c.key) && c.status === 'available',
        )
        .map((c) => [id, c.key]),
    );
    seed = (seed * 16807) % 2147483647;
    const [id, key] = available[seed % available.length];
    invoke(key, id);
    assert.deepEqual(readingOrderFromWire(await save()), expected);
  }
  for (let i = 0; i < 24; i++) invoke('core/undo@1', 'opening');
  assert.deepEqual(authoredContent(await save()), authoredContent(original));
  lease.close();
});

test('generated membership IDs cannot collide with arbitrary original relation or new Block IDs', async () => {
  const { commands, lease, invoke, save } = await openAuthoringFixture(undefined, (file) => {
    file.relations[0].id = 'membership/x';
  });
  commands.register({
    key: 'fixture/create@1',
    action: 'structure',
    args: argumentsOf(),
    prepare: () => ({
      kind: 'assemble',
      create: ['x', 'membership/x'].map((id) => ({ id, type: 'core/text@1', text: '' })),
      place: ['x', 'membership/x'].map((child, index) => ({
        child,
        parent: 'sequence',
        role: 'content',
        index,
      })),
    }),
  });
  invoke('fixture/create@1', lease.root.id);
  const file = await save();
  const relationIds = file.relations.map((r) => r.id);
  assert.equal(new Set(relationIds).size, relationIds.length);
  for (const r of file.relations) assert.deepEqual(lease.route(r.id), r);
  assert.equal(lease.route('membership1/opening'), undefined);
  lease.close();
});

test('final authorization observes cancellation of either captured lifetime on a still-live Document', async () => {
  for (const cancel of ['interaction', 'preparation', 'neither']) {
    const interaction = new AbortController();
    const preparation = new AbortController();
    let prepared = false;
    const { commands, lease, capture } = await openAuthoringFixture(() => {
      if (prepared && cancel === 'interaction') interaction.abort();
      if (prepared && cancel === 'preparation') preparation.abort();
      return true;
    });
    const key = 'review/captured-edit@1';
    commands.register({
      key,
      args: argumentsOf(),
      action: 'edit',
      prepare() {
        prepared = true;
        return { kind: 'replace', start: 0, end: 0, text: 'x' };
      },
    });
    const editor = lease.editor({ owner: lease.owner, id: 'opening' });
    const textBefore = editor.read();
    const revision = lease.revision;
    const invocation = capture('opening', {}, interaction.signal);
    const invoke = () => invocation.invoke(key, {}, undefined, preparation.signal);
    if (cancel === 'neither') {
      assert.equal(invoke().revision, revision + 1);
      assert.equal(editor.read(), 'x' + textBefore);
    } else {
      assert.throws(invoke, (error) => error.code === 'stale');
      assert.equal(lease.revision, revision);
      assert.equal(editor.read(), textBefore);
    }
    lease.close({ discard: true });
  }
});

test('a final grant can release the lease, withdraw a command or commit a peer edit before admission', async () => {
  for (const expected of ['disposed', 'unsupported', 'stale']) {
    let duringGrant;
    const { lease, resolver, commands, capture, ref } = await openAuthoringFixture(() => {
      // Consume the hook before the peer edit requests its own authorization.
      const change = duringGrant;
      duringGrant = undefined;
      change?.();
      return true;
    });
    const peer = await resolver.open('trial.ink');
    const editor = peer.editor(ref('opening'));
    const textBefore = editor.read();
    const revision = peer.revision;
    const key = 'review/live-command@1';
    const releaseCommand = commands.register({
      key,
      args: argumentsOf(),
      action: 'edit',
      prepare() {
        if (expected === 'disposed') duringGrant = () => lease.close();
        if (expected === 'unsupported') duringGrant = releaseCommand;
        if (expected === 'stale')
          duringGrant = () =>
            editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'p' }, revision);
        return { kind: 'replace', start: 0, end: 0, text: 'z' };
      },
    });
    assert.throws(
      () => capture('opening').invoke(key),
      (error) => error.code === expected,
    );
    assert.equal(peer.revision, revision + Number(expected === 'stale'));
    assert.equal(editor.read(), (expected === 'stale' ? 'p' : '') + textBefore);
    if (!lease.closed) lease.close();
    peer.close({ discard: true });
  }
});

test('a legacy annotation validator expiring its invocation refuses before the writer commits', async () => {
  const { registry, lease, capture } = await openAuthoringFixture();
  const lifetime = new AbortController();
  let validations = 0;
  const key = 'review/legacy-schema@1';
  registry.install({ annotations: [{
    key, label: 'Legacy schema', includeStart: false, includeEnd: false,
    validateValue(value) {
      validations++;
      lifetime.abort();
      return value === true;
    },
  }] });
  const version = lease.revision;
  const target = capture('reeds-text', { anchor: 1, head: 2 }, lifetime.signal);
  assert.throws(() => target.invoke('core/annotate@1', { type: key, start: 1, end: 2 }), { code: 'stale' });
  assert.equal(validations, 1);
  assert.equal(lease.revision, version);
  assert.deepEqual(lease.semantics.headers(key), []);
  lease.close({ discard: true });
});
