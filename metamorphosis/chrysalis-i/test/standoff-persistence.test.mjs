/** Exercise the production manual-capture and cold-reconstruction boundaries with independent
 * wire expectations. The fixture uses opaque nonnumeric IDs, supplementary scalars and
 * ranks that differ from array indexes so a lossy conversion is visible.
 *
 * Glossary
 * [Segment](../../ontology/glossary.md#term-segment) — one identified anchor in the current target Block.
 * [Checkpoint](../../ontology/glossary.md#term-checkpoint) — acknowledgement of the content state encoded at capture.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — a Unicode scalar boundary measured from the start of one target.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRegistry } from '@metamorphosis/chrysalis-i1';
import { installFoundation, types } from '@metamorphosis/chrysalis-i1/foundation';
import {
  captureInvocation,
  commandRegistry,
  createResolver,
  indexSavedTextBlocks,
  installCommands,
  memoryStorage,
  retrieveAnnotatedBlock,
} from '@metamorphosis/chrysalis-i1/application';
import { installAuthoring } from '../host/authoring-commands.mjs';
import { makeBlock, newDocument, parseFile, relation } from '../application/profile.mts';
import { reconstruct } from '../application/document.mts';

/** Build two text targets and canonical wire records independent of the live session IDs. */
function makeEdition() {
  const file = newDocument('edition', 'x🌿yz');
  file.schema = 2;
  file.blocks.push(makeBlock('other', types.text, { text: 'AB' }));
  file.relations.push(
    relation('other-edge', 'owned', 'content', file.root, file.owner, 'other', 1),
  );
  file.standoff = [
    {
      id: 'folio-local',
      owner: { kind: 'block', block: 'text' },
      order: 3,
      type: types.blue,
      value: 'blue',
      meta: {},
      extensionField: [12, 'local'],
      segments: [
        {
          id: 'folio-end',
          block: 'text',
          order: 5,
          anchor: { kind: 'point', at: 4, affinity: 'before' },
        },
      ],
    },
    {
      id: 'p52',
      owner: { kind: 'document' },
      order: 7,
      type: types.red,
      value: { entity: 'ink' },
      meta: { page: 4 },
      extensionField: { witness: 12 },
      segments: [
        {
          id: 'revision-mark',
          block: 'text',
          order: 2,
          anchor: { kind: 'range', start: 1, end: 3 },
        },
        {
          id: 's91',
          block: 'other',
          order: 8,
          anchor: { kind: 'point', at: 1, affinity: 'after' },
        },
      ],
    },
  ];
  return file;
}

/** Decode bytes through lexical, schema and semantic admission, establishing a fresh writer. */
function reopenFile(file, configure = () => {}) {
  const registry = createRegistry();
  installFoundation(registry);
  configure(registry);
  return reconstruct(registry, parseFile(JSON.stringify(file), 'document'), false);
}

test('replace and annotate publishes the new text and its typed extent as one history unit', () => {
  const file = newDocument('atomic', 'a moss z');
  const resident = reopenFile(file);
  try {
    const editor = resident.runtime.editor(resident.first);
    const { semantics } = resident.authority;
    const replacement = { kind: 'replaceAndAnnotate', block: resident.first.id,
      anchor: 6, head: 2, replacement: 'linden', spec: { type: types.red, value: { label: 'tree' } } };
    const containing = semantics.dispatch({ kind: 'createProperty', type: types.blue, value: true,
      owner: { kind: 'block', block: resident.first.id },
      segments: [{ block: resident.first.id, anchor: { kind: 'range', start: 0, end: 8 } }] }, 0);
    const observations = [];
    editor.subscribe(delta => observations.push({
      revision: delta.revision, text: editor.read(), properties: semantics.headers(types.red).length,
    }));
    const receipt = semantics.dispatch(replacement, containing.revision);
    assert.deepEqual(observations, [{ revision: 2, text: 'a linden z', properties: 1 }]);
    assert.deepEqual(semantics.property(receipt.property).segments[0].anchor, { kind: 'range', start: 2, end: 8 });
    assert.deepEqual(semantics.property(containing.property).segments[0].anchor, { kind: 'range', start: 0, end: 10 });
    editor.dispatch({ kind: 'undo' }, receipt.revision);
    assert.equal(editor.read(), 'a moss z');
    assert.equal(semantics.property(receipt.property), undefined);
    editor.dispatch({ kind: 'redo' }, editor.revision);
    assert.equal(editor.read(), 'a linden z');
    assert.equal(semantics.property(receipt.property).value.label, 'tree');
    const revision = editor.revision;
    assert.throws(() => semantics.dispatch({ ...replacement, anchor: 8, replacement: '\u0301' }, revision), /grapheme/);
    assert.equal(editor.revision, revision);
    assert.equal(editor.read(), 'a linden z');
  } finally {
    resident.runtime.dispose();
  }
});

test('would-retire replacement refuses both effects and equal wording only installs the typed Property', () => {
  const file = newDocument('atomic-refusal', 'a moss z');
  const type = 'test/retained-clause@1';
  const resident = reopenFile(file, registry => registry.install({
    annotations: [{ key: type, label: 'Protected clause', includeStart: false, includeEnd: false,
      replaced: 'retireSegment', finalSegment: 'refuseRemoval' }],
  }));
  try {
    const { semantics } = resident.authority;
    const editor = resident.runtime.editor(resident.first);
    const block = resident.first.id;
    const protectedMark = semantics.dispatch({ kind: 'createProperty', type, value: true,
      owner: { kind: 'block', block },
      segments: [{ block, anchor: { kind: 'range', start: 2, end: 6 } }] }, 0);
    const command = { kind: 'replaceAndAnnotate', block, anchor: 2, head: 6,
      replacement: 'linden', spec: { type: types.red, value: 'plant' } };
    assert.throws(() => semantics.dispatch(command, protectedMark.revision), /retire/);
    assert.equal(resident.authority.revision, 1);
    assert.equal(editor.read(), 'a moss z');
    assert.equal(semantics.headers(types.red).length, 0);
    assert.equal(semantics.property(protectedMark.property).value, true);
    const changes = [];
    editor.subscribe(delta => changes.push(delta));
    const equal = semantics.dispatch({ ...command, replacement: 'moss' }, 1);
    assert.equal(editor.read(), 'a moss z');
    assert.equal(changes.length, 1);
    assert.equal(changes[0].splice, undefined);
    assert.equal(semantics.property(equal.property).value, 'plant');
  } finally {
    resident.runtime.dispose();
  }
});

test('atomic replacement rechecks the capture epoch and occurrence after the target grant', async () => {
  const registry = createRegistry();
  installFoundation(registry);
  const storage = memoryStorage();
  const file = newDocument('leased-replacement', 'ABC');
  await storage.replace('atomic.ink', null, JSON.stringify(file));
  let admit;
  const resolver = createResolver({ registry, commands: commandRegistry(), storage, authorize({ action }) {
    if (action === 'edit') admit?.();
    return true;
  } });
  const lease = await resolver.open('atomic.ink');
  try {
    const lifetime = new AbortController();
    const source = { target: lease.first, epoch: lease.epoch, revision: lease.revision, anchor: 0, head: 1 };
    const property = { type: types.red, value: 'letter' };
    assert.throws(() => lease.semantics.replaceAndAnnotate({ ...source, epoch: 'old' }, 'DE', property), { code: 'stale' });
    admit = () => lifetime.abort();
    assert.throws(() => lease.semantics.replaceAndAnnotate({ ...source, lifetime: lifetime.signal }, 'DE', property), { name: 'AbortError' });
    assert.equal(lease.revision, 0);
    assert.equal(lease.editor(lease.first).read(), 'ABC');
    assert.equal(lease.semantics.headers(types.red).length, 0);
    const receipt = lease.semantics.replaceAndAnnotate(source, 'DE', property);
    assert.equal(lease.revision, 1);
    assert.equal(lease.editor(lease.first).read(), 'DEBC');
    assert.equal(lease.semantics.property(receipt.property).value, 'letter');
  } finally {
    lease.close({ discard: true });
  }
});

test('save records the current target, semantic header, opaque IDs and authored ranks after replay', async () => {
  const file = makeEdition();
  const resident = reopenFile(file);
  const { semantics } = resident.authority;
  const original = semantics.property(52);
  assert.equal(original.order, 7);
  assert.deepEqual(
    original.segments.map((segment) => segment.order),
    [2, 8],
  );
  const moved = { kind: 'range', start: 0, end: 2 };
  semantics.dispatch(
    {
      kind: 'setAnchor',
      property: 52,
      segment: original.segments[0].id,
      block: 'other',
      anchor: moved,
    },
    resident.authority.revision,
  );
  resident.authority.replay('undo', resident.authority.revision);
  assert.deepEqual(semantics.property(52), original);
  resident.authority.replay('redo', resident.authority.revision);
  semantics.dispatch(
    { kind: 'updateProperty', property: 52, value: { entity: 'proof' }, meta: { page: 7 } },
    resident.authority.revision,
  );
  const capture = resident.wire.capture();
  const expected = structuredClone(file.standoff);
  expected[1].segments[0].block = 'other';
  expected[1].segments[0].anchor = moved;
  expected[1].value = { entity: 'proof' };
  expected[1].meta = { page: 7 };
  const saved = JSON.parse(capture.bytes);
  assert.deepEqual(saved.standoff, expected);
  assert.deepEqual(
    saved.blocks.filter((block) => block.id !== saved.root).map((block) => block.rev),
    [3, 4],
  );
  // A later digest must stay dirty when the earlier capture receives its acknowledgement.
  semantics.dispatch({ kind: 'removeProperty', property: 52 }, resident.authority.revision);
  capture.acknowledge();
  assert.equal(resident.authority.dirty, true);
  resident.runtime.dispose();
  // The search result consumes these exact saved bytes after the editable runtime is gone.
  const registry = createRegistry();
  installFoundation(registry);
  const rows = new Map();
  await indexSavedTextBlocks(capture.bytes, registry, {
    write: async (key, bytes) => rows.set(key, bytes),
  });
  const fragment = await retrieveAnnotatedBlock(
    { read: async (key) => rows.get(key) },
    { owner: file.owner, id: 'other' },
    { interval: { start: 0, end: 2 }, expectedRevision: saved.rev },
  );
  assert.equal(fragment.text, 'AB');
  assert.deepEqual(
    fragment.segments.map((hit) => hit.segment.id),
    ['revision-mark', 's91'],
  );
  assert.equal(fragment.segments[0].header, fragment.segments[1].header);
  assert.equal(fragment.segments[0].header.id, 'p52');
  assert.deepEqual(fragment.segments[0].header.owner, { kind: 'document' });
  assert.deepEqual(fragment.segments[0].header.value, { entity: 'proof' });
  const cold = reopenFile(saved);
  assert.equal(cold.authority.semantics.property(52).segments[0].block, 'other');
  assert.deepEqual(JSON.parse(cold.wire.capture().bytes), saved);
  cold.runtime.dispose();
});

test('legacy single-range ownership and colliding opaque fields survive explicit profile promotion', () => {
  const file = newDocument('legacy', 'ABC');
  file.standoff = [
    {
      id: 'note',
      type: types.red,
      value: ['opaque'],
      meta: {},
      owner: 'an extension field',
      order: { legacy: true },
      legacyFields: 'another extension field',
      segments: [{ id: 'where', block: 'text', anchor: { kind: 'range', start: 0, end: 1 } }],
    },
  ];
  const resident = reopenFile(file);
  const { semantics } = resident.authority;
  const [legacy] = semantics.properties();
  assert.deepEqual(legacy.owner, { kind: 'block', block: 'text' });
  assert.deepEqual(JSON.parse(resident.wire.capture().bytes), file);
  semantics.dispatch(
    {
      kind: 'addSegment',
      property: legacy.id,
      block: 'text',
      anchor: { kind: 'point', at: 2, affinity: 'after' },
    },
    resident.authority.revision,
  );
  const promoted = JSON.parse(resident.wire.capture().bytes);
  assert.equal(promoted.schema, 2);
  assert.deepEqual(promoted.standoff[0].legacyFields, {
    owner: file.standoff[0].owner,
    order: file.standoff[0].order,
    legacyFields: 'another extension field',
  });
  assert.equal(promoted.standoff[0].id, 'note');
  assert.equal(promoted.standoff[0].segments[0].id, 'where');
  assert.deepEqual(promoted.standoff[0].owner, { kind: 'block', block: 'text' });
  resident.runtime.dispose();
  const cold = reopenFile(promoted);
  assert.deepEqual(JSON.parse(cold.wire.capture().bytes), promoted);
  cold.runtime.dispose();
});

test('unsupported versions, ambiguous identities and invalid owner, point or range refuse cold admission', () => {
  for (const [reason, mutate] of [
    [
      'unrecognised schema',
      (file) => {
        file.schema = 3;
      },
    ],
    [
      'missing semantic owner',
      (file) => {
        delete file.standoff[0].owner;
      },
    ],
    [
      'cross-target Block owner',
      (file) => {
        file.standoff[0].owner.block = 'other';
      },
    ],
    [
      'missing target',
      (file) => {
        file.standoff[1].segments[0].block = 'absent';
      },
    ],
    [
      'duplicate segment',
      (file) => {
        file.standoff[0].segments[0].id = 's91';
      },
    ],
    [
      'empty range',
      (file) => {
        file.standoff[1].segments[0].anchor.end = 1;
      },
    ],
    [
      'point past scalar EOF',
      (file) => {
        file.standoff[0].segments[0].anchor.at = 5;
      },
    ],
    [
      'incompatible version 1 shape',
      (file) => {
        file.schema = 1;
      },
    ],
  ]) {
    const file = makeEdition();
    mutate(file);
    assert.throws(() => reopenFile(file), undefined, reason);
  }
});

test('lease grants cover every header target and both sides of reassignment before mutation', async () => {
  const registry = createRegistry();
  installFoundation(registry);
  const commands = commandRegistry();
  installCommands(commands);
  installAuthoring(commands);
  const storage = memoryStorage();
  const file = makeEdition();
  // Two overlapping segments of the same Property at a hit should offer one choice. An
  // unrelated local Property on the same scalar remains after retiring the shared header.
  file.standoff[0].segments[0].anchor = { kind: 'range', start: 0, end: 3 };
  file.standoff[1].segments.push({
    id: 'point-same-hit',
    block: 'text',
    order: 9,
    anchor: { kind: 'point', at: 1, affinity: 'before' },
  });
  await storage.replace('edition.ink', null, JSON.stringify(file));
  let denyOther = true;
  let duringOtherGrant;
  const grants = [];
  const resolver = createResolver({
    registry,
    commands,
    storage,
    authorize({ actor, action, target }) {
      if (action !== 'edit') return true;
      grants.push(target.id);
      if (target.id === 'other') {
        duringOtherGrant?.();
        return !denyOther;
      }
      return true;
    },
  });
  const lease = await resolver.open('edition.ink');
  const peer = await resolver.open('edition.ink');
  const { semantics } = lease;
  assert.deepEqual(Object.keys(semantics).sort(), [
    'authoredId',
    'dispatch',
    'handleForAuthoredId',
    'headers',
    'inspectPropertyExtents',
    'openHeaderTraversal',
    'properties',
    'property',
    'query',
    'replaceAndAnnotate',
    'segment',
  ]);
  assert.equal(semantics.handleForAuthoredId(semantics.authoredId(52)), 52);
  assert.equal(semantics.handleForAuthoredId('not-authored'), undefined);
  const original = semantics.property(52);
  assert.deepEqual(
    semantics.headers(types.red).map((header) => header.id),
    [52],
  );
  assert.equal(semantics.segment(original.segments[0].id).header.id, 52);
  for (const command of [
    { kind: 'updateProperty', property: 52, value: 'forbidden' },
    {
      kind: 'setAnchor',
      property: 52,
      segment: original.segments[0].id,
      block: 'other',
      anchor: { kind: 'range', start: 0, end: 1 },
    },
    { kind: 'removeProperty', property: 52 },
  ]) {
    grants.length = 0;
    assert.throws(() => semantics.dispatch(command, lease.revision), { code: 'forbidden' });
    assert.deepEqual([...new Set(grants)].sort(), ['other', 'text']);
    assert.equal(lease.revision, 0);
    assert.equal(lease.dirty, false);
    assert.deepEqual(semantics.property(52), original);
  }

  // A captured invocation expires during another participant’s successful edit grant.
  // It can be retried only through a new capture. The writer has installed no prefix.
  denyOther = false;
  const controller = new AbortController();
  const capture = () => captureInvocation(lease, lease.first, { hit: 1 }, controller.signal);
  const menu = capture()
    .discover()
    .find((command) => command.key === 'annotation/retire@1');
  assert.equal(menu.choices.length, 2);
  assert.equal(menu.choices.filter((choice) => choice.args.id === 52).length, 1);
  duringOtherGrant = () => controller.abort();
  assert.throws(() => capture().invoke('annotation/retire@1', { id: 52 }), { code: 'stale' });
  assert.equal(lease.revision, 0);

  // This actor may even close its own lease during an unconstrained typed dispatch.
  const closingTraversal = semantics.openHeaderTraversal(types.red, lease.revision);
  duringOtherGrant = () => lease.close();
  assert.throws(() => semantics.dispatch({ kind: 'removeProperty', property: 52 }, 0), {
    code: 'disposed',
  });
  assert.throws(() => semantics.property(52), { code: 'disposed' });
  assert.throws(() => semantics.headers(types.red), { code: 'disposed' });
  assert.throws(() => closingTraversal.next(), { code: 'disposed' });
  assert.throws(() => semantics.inspectPropertyExtents(52, 0), { code: 'disposed' });
  assert.throws(() => semantics.segment(original.segments[0].id), { code: 'disposed' });
  assert.deepEqual(peer.semantics.property(52), original);
  duringOtherGrant = undefined;
  const next = captureInvocation(peer, peer.first, { hit: 1 }, new AbortController().signal);
  next.invoke('annotation/retire@1', { id: 52 });
  assert.equal(peer.semantics.property(52), undefined);
  assert.equal(peer.semantics.properties().length, 1);
  assert.equal(peer.editor(peer.first).read(), 'x🌿yz');
  assert.equal(peer.editor({ owner: peer.owner, id: 'other' }).read(), 'AB');
  assert.equal(peer.revision, 1);
  await peer.save();
  peer.close();
});

test('a header update checks and publishes to the same two participants as unrelated saved content grows', async () => {
  const registry = createRegistry();
  installFoundation(registry);
  for (const unrelated of [0, 128]) {
    const file = makeEdition();
    for (let index = 0; index < unrelated; index++) {
      const id = 'sibling-' + index;
      file.blocks.push(makeBlock(id, types.text, { text: 'x' }));
      file.relations.push(relation(id, 'owned', 'content', file.root, file.owner, id, index + 2));
      file.standoff.push({
        id,
        owner: { kind: 'block', block: id },
        order: index + 10,
        type: types.red,
        value: true,
        meta: {},
        segments: [
          { id: 'extent-' + index, block: id, anchor: { kind: 'range', start: 0, end: 1 } },
        ],
      });
    }
    const calls = [];
    const storage = memoryStorage();
    await storage.replace('edition.ink', null, JSON.stringify(file));
    const originalBytes = (await storage.read('edition.ink')).bytes;
    const commands = commandRegistry();
    installCommands(commands);
    const resolver = createResolver({
      registry,
      commands,
      storage,
      authorize({ target }) {
        calls.push(target.id);
        return true;
      },
    });
    const lease = await resolver.open('edition.ink');
    const notified = [];
    for (const block of file.blocks.slice(1)) {
      lease.editor({ owner: file.owner, id: block.id }).subscribe(() => notified.push(block.id));
    }
    calls.length = 0;
    const before = lease.work();
    lease.semantics.dispatch({ kind: 'updateProperty', property: 52, value: 'revised' }, 0);
    const after = lease.work();
    assert.deepEqual(calls.sort(), ['other', 'text']);
    assert.deepEqual(notified.sort(), ['other', 'text']);
    for (const field of ['blockReads', 'textReads', 'markReads', 'segmentVisits']) {
      assert.equal(after[field] - before[field], 0, field);
    }
    assert.equal(after.deliveries - before.deliveries, 2);
    assert.equal(after.transactions - before.transactions, 1);
    assert.equal((await storage.read('edition.ink')).bytes, originalBytes);
    lease.close({ discard: true });
  }
});

test('writer admission guarantees serializable semantic payloads and a reconstructible ownership shape', () => {
  const resident = reopenFile(makeEdition());
  const { semantics } = resident.authority;
  assert.throws(() =>
    semantics.dispatch(
      { kind: 'updateProperty', property: 52, value: Number.MAX_SAFE_INTEGER + 1 },
      0,
    ),
  );
  assert.equal(resident.authority.revision, 0);
  const command = {
    kind: 'createProperty',
    owner: { kind: 'document' },
    type: types.red,
    value: null,
    segments: [{ block: 'text', anchor: { kind: 'range', start: 0, end: 1 } }],
  };
  assert.throws(() =>
    semantics.dispatch({ ...command, owner: { kind: 'document', arbitrary: true } }, 0),
  );
  assert.equal(resident.authority.revision, 0);
  semantics.dispatch(command, 0);
  const saved = JSON.parse(resident.wire.capture().bytes);
  assert.deepEqual(saved.standoff.at(-1).owner, { kind: 'document' });
  const cold = reopenFile(saved);
  assert.deepEqual(cold.authority.semantics.properties(), semantics.properties());
  cold.runtime.dispose();
  resident.runtime.dispose();
});

test('an exhausted legacy identity namespace can still reopen, edit its text and save existing marks', () => {
  const file = newDocument('legacy-max', 'ABC');
  const upper = Number.MAX_SAFE_INTEGER;
  file.standoff.push({
    id: 'p' + upper,
    type: types.blue,
    value: true,
    meta: {},
    segments: [{ id: 's' + upper, block: 'text', anchor: { kind: 'range', start: 1, end: 3 } }],
  });
  const resident = reopenFile(file);
  const editor = resident.runtime.editor(resident.first);
  assert.equal(editor.mark(upper).segment, upper);
  assert.throws(() => editor.dispatch({ kind: 'annotate', start: 0, end: 1, type: types.red }, 0));
  assert.equal(resident.authority.revision, 0);
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'X' }, 0);
  const captured = JSON.parse(resident.wire.capture().bytes);
  assert.deepEqual(captured.standoff[0], {
    ...file.standoff[0],
    segments: [{ ...file.standoff[0].segments[0], anchor: { kind: 'range', start: 2, end: 4 } }],
  });
  resident.runtime.dispose();
});

test('a discontinuous saved header at the numeric limit recovers all admitted segments', () => {
  const file = makeEdition();
  file.standoff[1].id = 'p' + Number.MAX_SAFE_INTEGER;
  file.standoff[1].segments[1].id = 's' + Number.MAX_SAFE_INTEGER;
  const resident = reopenFile(file);
  const header = resident.authority.semantics.property(Number.MAX_SAFE_INTEGER);
  assert.equal(header.segments.length, 2);
  assert.equal(header.segments[1].id, Number.MAX_SAFE_INTEGER);
  assert.deepEqual(JSON.parse(resident.wire.capture().bytes).standoff, file.standoff);
  resident.runtime.dispose();
});

test('a local Mark key cannot alias a different Property sharing its segment handle during transfer or reopen', () => {
  const file = makeEdition();
  // Header p91 and segment s91 deliberately share a number, target and point gap.
  file.standoff[0].id = 'p91';
  const resident = reopenFile(file);
  const editor = resident.runtime.editor(resident.first);
  const { authority } = resident;
  const { semantics } = authority;
  const first = semantics.property(52).segments[0].id;
  const anchor = { kind: 'point', at: 4, affinity: 'before' };
  semantics.dispatch(
    { kind: 'setAnchor', property: 52, segment: 91, block: 'text', anchor },
    authority.revision,
  );

  // Resolve identity through each SDK, never by comparing the two numeric namespaces.
  function inspectLocalKeys(editor, semantics) {
    const marks = editor.marks();
    assert.equal(new Set(marks.map((mark) => mark.id)).size, marks.length);
    for (const mark of marks) assert.equal(editor.mark(mark.id).segment, mark.segment);
    assert.deepEqual(semantics.segment(91).segment.anchor, anchor);
    assert.equal(semantics.segment(91).header.id, 52);
    assert.equal(semantics.property(91).type, types.blue);
    return marks.find((mark) => mark.segment === 91).id;
  }
  const key = inspectLocalKeys(editor, semantics);
  assert.throws(
    () => editor.dispatch({ kind: 'remove', id: key }, authority.revision),
    /identified semantic removal/,
  );
  semantics.dispatch({ kind: 'removeSegment', property: 52, segment: first }, authority.revision);
  assert.equal(inspectLocalKeys(editor, semantics), key);
  authority.replay('undo', authority.revision);
  assert.equal(inspectLocalKeys(editor, semantics), key);
  authority.replay('redo', authority.revision);
  assert.equal(inspectLocalKeys(editor, semantics), key);
  const saved = JSON.parse(resident.wire.capture().bytes);
  resident.runtime.dispose();

  // Reacquire local keys after reconstruction. Only the explicitly identified records
  // survive this boundary, even when a former additional extent is now the first one.
  const reopened = reopenFile(saved);
  inspectLocalKeys(reopened.runtime.editor(reopened.first), reopened.authority.semantics);
  reopened.runtime.dispose();
});

/** Admit coincident ranks in deliberately unsorted arrays. Values and scalar end gaps name
 * the hits independently of both the cold codec and the session's numeric handles. */
function equalRankEdition() {
  const file = newDocument('tied-order', 'abcdef');
  file.schema = 2;
  function segment(id, order, end) {
    return { id, order, block: 'text', anchor: { kind: 'range', start: 0, end } };
  }
  function property(id, order, segments) {
    return {
      id,
      order,
      value: id,
      segments,
      meta: {},
      type: types.red,
      owner: { kind: 'document' },
      foreign: { id },
    };
  }
  file.standoff = [
    property('alpha', 1, [segment('first', 1, 1), segment('early', 0, 2), segment('s2', 1, 3)]),
    property('beta', 0, [segment('beta-only', 0, 4)]),
    property('p2', 1, [segment('p2-only', 0, 5)]),
  ];
  return file;
}

test('authored Property and Segment ties survive changing runtime handles and repeated captures', async () => {
  let file = equalRankEdition();
  const expectedHeaders = ['beta', 'alpha', 'p2'];
  const expectedSegments = ['beta-only', 'early', 'first', 's2', 'p2-only'];
  const expectedHits = [
    ['beta', 4],
    ['alpha', 2],
    ['alpha', 1],
    ['alpha', 3],
    ['p2', 5],
  ];
  const registry = createRegistry();
  installFoundation(registry);
  const allocations = [];
  for (let cycle = 0; cycle < 4; cycle++) {
    const resident = reopenFile(file);
    try {
      const { semantics } = resident.authority;
      const headers = semantics.headers(types.red);
      const alpha = headers.find((header) => header.value === 'alpha');
      allocations.push([
        alpha.id,
        semantics.property(alpha.id).segments.find((s) => s.anchor.end === 1).id,
      ]);
      const live = semantics.query('text', { kind: 'block' });
      assert.deepEqual(
        {
          headers: headers.map((h) => h.value),
          segments: semantics.property(alpha.id).segments.map((s) => s.anchor.end),
          hits: live.map(({ header, segment }) => [header.value, segment.anchor.end]),
        },
        { headers: expectedHeaders, segments: [2, 1, 3], hits: expectedHits },
        'live cycle ' + cycle,
      );

      const rows = new Map();
      await indexSavedTextBlocks(JSON.stringify(file), registry, {
        write: async (key, bytes) => rows.set(key, bytes),
      });
      for (const options of [undefined, { interval: { start: 0, end: 1 } }]) {
        const retrieved = await retrieveAnnotatedBlock(
          { read: async (key) => rows.get(key) },
          { owner: file.owner, id: 'text' },
          options,
        );
        assert.deepEqual(
          retrieved.segments.map((hit) => hit.segment.id),
          expectedSegments,
        );
        assert.deepEqual(
          retrieved.segments.map(({ header, segment }) => [header.id, segment.anchor.end]),
          expectedHits,
        );
      }
      file = JSON.parse(resident.wire.capture().bytes);
      assert.deepEqual(
        file.standoff.map((p) => [p.id, p.foreign.id]),
        expectedHeaders.map((id) => [id, id]),
      );
      assert.deepEqual(
        file.standoff.flatMap((p) => p.segments.map((s) => s.id)),
        expectedSegments,
      );
    } finally {
      resident.runtime.dispose();
    }
  }
  assert.notDeepEqual(allocations[0][0], allocations[1][0], 'Property handle changes on reopen');
  assert.notDeepEqual(allocations[0][1], allocations[1][1], 'Segment handle changes on reopen');
});

test('retiring and replaying tied Properties and Segments preserves authored precedence', () => {
  const resident = reopenFile(equalRankEdition());
  try {
    const { authority } = resident;
    const { semantics } = authority;
    const alpha = semantics.headers(types.red).find((h) => h.value === 'alpha').id;
    const first = semantics.property(alpha).segments.find((s) => s.anchor.end === 1).id;
    const read = () =>
      semantics.query('text', { kind: 'block' }).map((hit) => hit.segment.anchor.end);
    const complete = [4, 2, 1, 3, 5];
    for (const [command, remaining] of [
      [{ kind: 'removeProperty', property: alpha }, [4, 5]],
      [{ kind: 'removeSegment', property: alpha, segment: first }, [4, 2, 3, 5]],
      [{ kind: 'updateProperty', property: alpha, meta: { updated: true } }, complete],
    ]) {
      semantics.dispatch(command, authority.revision);
      assert.deepEqual(read(), remaining);
      authority.replay('undo', authority.revision);
      assert.deepEqual(read(), complete);
      authority.replay('redo', authority.revision);
      assert.deepEqual(read(), remaining);
      authority.replay('undo', authority.revision);
    }
  } finally {
    resident.runtime.dispose();
  }
});
