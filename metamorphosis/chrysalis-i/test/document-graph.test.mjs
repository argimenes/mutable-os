/** Exercise a headless extension's owner, relationships and text capabilities through
 * the semantic SDK. Assertions made after delivery also verify that throwing observer
 * assertions cannot be mistaken for a successful test by the channel's failure isolation.
 *
 * Glossary
 * [Document owner](../../ontology/glossary.md#term-owner) — the authority for one graph's local identities and history.
 * [Publication](../../ontology/glossary.md#term-publication) — the first observation of coherent installed state.
 * [Placement](../../ontology/glossary.md#term-placement) — a child's index in its parent's ordered role.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRegistry, createRuntime } from '../index.ts';
import { Properties } from '../core/properties.ts';

const owner = 'sample';
const root = { owner, id: 'root' };
const rootType = 'review/owner@1';
const textType = 'review/text@1';
const paragraph = { owner, id: 'first' };
const next = { owner, id: 'next' };
const markType = 'review/mark@1';

/** Register a Document that permits zero paragraphs, and a reference role separate
 * from ownership. Different owners may reuse a local ID. No presentation is mounted. */
function registryForHeadlessDocuments() {
  const registry = createRegistry();
  registry.install({
    blocks: [
      {
        key: rootType,
        capabilities: ['owner.root', 'document'],
        movableRoles: ['body'],
        roles: [
          { name: 'body', kind: 'owned', end: 'subject', peer: 'paragraph', min: 0, max: Infinity },
          {
            name: 'also',
            kind: 'reference',
            end: 'subject',
            peer: 'paragraph',
            min: 0,
            max: Infinity,
          },
        ],
      },
      {
        key: textType,
        capabilities: ['standoff.text', 'paragraph'],
        roles: [
          { name: 'body', kind: 'owned', end: 'object', peer: 'document', min: 1, max: 1 },
          {
            name: 'also',
            kind: 'reference',
            end: 'object',
            peer: 'document',
            min: 0,
            max: Infinity,
          },
        ],
      },
    ],
    annotations: [{ key: markType, label: 'test mark', includeStart: false, includeEnd: false }],
  });
  return registry;
}

/** Add one text-capable child after the supplied number of preceding siblings. */
function createParagraph(ref, text, index) {
  return {
    create: [{ id: ref.id, type: textType, text }],
    place: [{ child: ref.id, parent: root.id, role: 'body', index }],
  };
}

const rootSeed = { ...root, type: rootType };
const firstSeed = { ...paragraph, type: textType, text: 'abcd' };
const bodyEdge = { from: root, role: 'body', to: paragraph };

test('a root with no text owns creation, removal, stable replay and dirty identity', () => {
  const runtime = createRuntime(registryForHeadlessDocuments(), { blocks: [rootSeed], edges: [] });
  const document = runtime.documentAuthority(root);
  assert.equal(document.revision, 0);
  assert.equal(document.dirty, false);
  assert.deepEqual(runtime.targets(root, 'body'), []);
  runtime.assemble(root, createParagraph(paragraph, 'first', 0), 0);
  const editor = runtime.editor(paragraph);
  const lookups = runtime.work().blockReads;
  assert.equal(runtime.editorIfAvailable(root), undefined);
  assert.equal(runtime.editorIfAvailable(paragraph), editor);
  assert.equal(runtime.work().blockReads - lookups, 2);
  const [ref] = runtime.targets(root, 'body');
  let closes = 0;
  editor.subscribe(
    () => {},
    () => closes++,
  );
  assert.equal(runtime.documentAuthority(paragraph), document);
  assert.equal(runtime.editorRevision(paragraph), undefined);
  assert.equal(runtime.relationshipRevision(paragraph), 1);
  document.history.checkpoint()();
  runtime.assemble(root, { retire: [paragraph.id], place: [] }, 1);
  assert.deepEqual(runtime.members(owner), [root]);
  assert.equal(document.dirty, true);
  assert.throws(() => editor.read());
  assert.throws(() => runtime.editorIfAvailable(paragraph), /unknown block/);
  document.replay('undo', 2);
  assert.equal(runtime.targets(root, 'body')[0], ref);
  assert.equal(runtime.editor(paragraph), editor);
  assert.equal(document.dirty, false);
  document.replay('redo', 3);
  document.replay('undo', 4);
  document.replay('undo', 5);
  assert.equal(closes, 0);
  runtime.dispose();
  assert.equal(closes, 1);
  assert.throws(() => document.revision);
});

test('the first text subscriber sees stamped ownership, text metadata and coherent history on commit and replay', () => {
  const runtime = createRuntime(registryForHeadlessDocuments(), {
    blocks: [rootSeed, firstSeed],
    edges: [bodyEdge],
  });
  const document = runtime.documentAuthority(root);
  const first = runtime.editor(paragraph);
  first.dispatch({ kind: 'annotate', start: 0, end: 1, type: markType }, 0);
  const [mark] = first.marks();
  document.history.checkpoint()();
  const observations = [];
  const phases = [];
  const failures = [];
  let latest;
  first.subscribe(
    (delta) => {
      latest = delta;
      const [original, added] = runtime.targets(root, 'body');
      const record = {
        text: first.read(),
        revision: document.revision,
        contentRevision: runtime.editorRevision(original),
        rootRevision: runtime.relationshipRevision(root),
        dirty: document.dirty,
        canUndo: document.history.canUndo,
        canRedo: document.history.canRedo,
        sourceDetailAvailable: first.publishing === delta && first.mark(mark.id).end === 1,
        newParent: added && runtime.parent(added).parent.id,
        newRelationshipRevision: added && runtime.relationshipRevision(added),
      };
      observations.push(record);
      document.replay('undo', delta.revision);
    },
    undefined,
    (reason) => failures.push(reason),
  );
  runtime.subscribeStructure(root, (event) => phases.push([event.revision, event.phase]));
  // This observer remains eligible across all three publications.
  const surviving = [];
  first.subscribe((delta) =>
    surviving.push([delta.revision, runtime.relationshipRevision(root), first.read()]),
  );
  const plan = createParagraph(next, 'tail', 1);
  plan.truncate = { block: paragraph.id, at: 2 };
  runtime.assemble(root, plan, 1);
  assert.deepEqual(observations, [
    {
      text: 'ab',
      revision: 2,
      contentRevision: 2,
      rootRevision: 2,
      dirty: true,
      canUndo: true,
      canRedo: false,
      sourceDetailAvailable: true,
      newParent: 'root',
      newRelationshipRevision: 2,
    },
  ]);
  assert.equal(failures.length, 1);
  assert.equal(first.publishing, undefined);
  assert.throws(() => first.detail(latest, mark.id), /outside target publication/);
  document.replay('undo', 2);
  assert.equal(document.dirty, false);
  document.replay('redo', 3);
  assert.deepEqual(surviving, [
    [2, 2, 'ab'],
    [3, 3, 'abcd'],
    [4, 4, 'ab'],
  ]);
  assert.deepEqual(phases, [
    [2, 'release'],
    [2, 'mount'],
    [3, 'release'],
    [3, 'mount'],
    [4, 'release'],
    [4, 'mount'],
  ]);
  assert.equal(runtime.work().listenerFailures, 1);
  runtime.dispose();
});

test('admission rejects ill-formed candidates, false restored clocks and retirement of referenced targets without changing the graph', () => {
  const registry = registryForHeadlessDocuments();
  for (const settings of [null, ['unexpected'], { toJSON: () => 4 }]) {
    assert.throws(
      () => createRuntime(registry, { blocks: [{ ...rootSeed, settings }], edges: [] }),
      /settings must be a JSON object/,
    );
  }
  assert.throws(
    () => createRuntime(registry, { blocks: [{ ...rootSeed, marks: [] }], edges: [] }),
    /marks/,
  );
  assert.throws(
    () => createRuntime(registry, { blocks: [{ ...rootSeed, contentRevision: 0 }], edges: [] }),
    /requires text/,
  );
  assert.throws(
    () =>
      createRuntime(
        registry,
        { blocks: [{ ...rootSeed, relationshipRevision: 2 }], edges: [] },
        { revision: 1 },
      ),
    /revision/,
  );
  const graph = {
    blocks: [
      { ...rootSeed, relationshipRevision: 3 },
      { ...firstSeed, contentRevision: 2 },
    ],
    edges: [bodyEdge, { ...bodyEdge, role: 'also' }],
  };
  const runtime = createRuntime(registry, graph, { revision: 5 });
  assert.equal(runtime.relationshipRevision(root), 3);
  assert.equal(runtime.editorRevision(paragraph), 2);
  const document = runtime.documentAuthority(root);
  for (const plan of [
    createParagraph(next, '\uD800', 1),
    {
      ...createParagraph(next, 'ok', 1),
      create: [{ id: next.id, type: textType, text: 'ok', marks: [] }],
    },
    {
      ...createParagraph(next, 'ok', 1),
      create: [{ id: next.id, type: textType, text: 'ok', relationshipRevision: 0 }],
    },
    { place: [], retire: [paragraph.id] },
  ]) {
    assert.throws(() => runtime.assemble(root, plan, 5));
    assert.equal(document.revision, 5);
    assert.deepEqual(runtime.members(owner), [root, paragraph]);
  }
  const nestedErrors = [];
  let truncateReads = 0;
  const conflicting = {
    place: [],
    retire: [paragraph.id],
    get truncate() {
      truncateReads++;
      try {
        runtime.move(root, { child: paragraph.id, parent: root.id, role: 'body', index: 0 }, 5);
      } catch (error) {
        nestedErrors.push(error);
      }
      return { block: paragraph.id, at: 0 };
    },
  };
  assert.throws(() => runtime.assemble(root, conflicting, 5), /truncate and retire/);
  assert.equal(truncateReads, 1);
  assert.equal(nestedErrors.length, 1);
  assert.equal(document.history.canUndo, false);
  assert.deepEqual(runtime.targets(root, 'also'), [paragraph]);
  assert.deepEqual(runtime.parent(paragraph), { parent: root, role: 'body' });
  runtime.dispose();
});

test('the last inactive history hold closes after observer delivery and finalisation', () => {
  const runtime = createRuntime(
    registryForHeadlessDocuments(),
    { blocks: [rootSeed], edges: [] },
    { historyLimit: 1 },
  );
  const document = runtime.documentAuthority(root);
  runtime.assemble(root, createParagraph(paragraph, 'a', 0), 0);
  const editor = runtime.editor(paragraph);
  const events = [];
  editor.subscribe(
    () => {},
    () => {
      events.push(['closed', document.revision, runtime.members(owner).map((ref) => ref.id)]);
      document.replay('undo', document.revision);
    },
  );
  runtime.assemble(root, { place: [], retire: [paragraph.id] }, 1);
  // The earlier creation is evicted, but retirement can still restore this exact editor.
  assert.deepEqual(events, []);
  document.replay('undo', 2);
  assert.equal(runtime.editor(paragraph), editor);
  document.replay('redo', 3);
  document.subscribeOwner('revision', (state) => events.push(['owner', state.revision]));
  runtime.assemble(root, createParagraph(next, 'b', 0), 4);
  assert.deepEqual(events, [
    ['owner', 5],
    ['closed', 5, ['root', 'next']],
  ]);
  assert.equal(runtime.work().listenerFailures, 1);
  runtime.dispose();
  assert.equal(events.length, 2);
});

test('runtime disposes two headless owners before an editor-close callback can mutate the other', () => {
  const second = { owner: 'second', id: 'root' };
  const runtime = createRuntime(registryForHeadlessDocuments(), {
    blocks: [rootSeed, { ...second, type: rootType }, firstSeed],
    edges: [bodyEdge],
  });
  const secondDocument = runtime.documentAuthority(second);
  const outcomes = [];
  runtime.editor(paragraph).subscribe(
    () => {},
    () => {
      try {
        secondDocument.replay('undo', 0);
        outcomes.push('accepted');
      } catch {
        outcomes.push('closed');
      }
    },
  );
  runtime.dispose();
  runtime.dispose();
  assert.deepEqual(outcomes, ['closed']);
});

test('text and Property revision maintenance stays bounded as unrelated Blocks grow', () => {
  const readings = [];
  for (const unrelated of [0, 512]) {
    const blocks = [rootSeed, firstSeed];
    const edges = [bodyEdge];
    for (let i = 0; i < unrelated; i++) {
      const ref = { owner, id: 'padding' + i };
      blocks.push({ ...ref, type: textType, text: 'x' });
      edges.push({ from: root, role: 'body', to: ref });
    }
    const runtime = createRuntime(registryForHeadlessDocuments(), { blocks, edges });
    const first = runtime.editor(paragraph);
    const before = runtime.work();
    first.dispatch({ kind: 'annotate', start: 0, end: 1, type: markType }, 0);
    first.dispatch({ kind: 'replace', start: 2, end: 3, text: 'Z' }, 1);
    const after = runtime.work();
    assert.equal(runtime.editorRevision(paragraph), 2);
    assert.equal(runtime.relationshipRevision(root), undefined);
    if (unrelated) assert.equal(runtime.editorRevision({ owner, id: 'padding0' }), undefined);
    readings.push([
      after.blockReads - before.blockReads,
      after.deliveries - before.deliveries,
      after.textReads - before.textReads,
      after.markReads - before.markReads,
    ]);
    runtime.dispose();
  }
  assert.deepEqual(readings, [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ]);
});

test('restored and created text use the same metadata rule for ordinary edits and replay', () => {
  const runtime = createRuntime(registryForHeadlessDocuments(), {
    blocks: [rootSeed, firstSeed],
    edges: [bodyEdge],
  });
  const document = runtime.documentAuthority(root);
  runtime.assemble(root, createParagraph(next, 'abcd', 1), 0);
  const first = runtime.editor(paragraph);
  const second = runtime.editor(next);
  const revisions = [];
  for (const editor of [first, second]) {
    assert.equal(runtime.editorRevision(editor.target), undefined);
    const observed = [];
    editor.subscribe((delta) =>
      observed.push([delta.revision, runtime.editorRevision(editor.target)]),
    );
    editor.dispatch({ kind: 'replace', start: 0, end: 1, text: 'X' }, document.revision);
    editor.dispatch({ kind: 'annotate', start: 0, end: 1, type: markType }, document.revision);
    document.replay('undo', document.revision);
    document.replay('redo', document.revision);
    revisions.push(observed);
  }
  assert.deepEqual(revisions, [
    [
      [2, 2],
      [3, 3],
      [4, 4],
      [5, 5],
    ],
    [
      [6, 6],
      [7, 7],
      [8, 8],
      [9, 9],
    ],
  ]);
  assert.equal(runtime.editorRevision(paragraph), 5);
  assert.equal(runtime.relationshipRevision(next), 1);
  runtime.dispose();
});

test('cold admission checks restored components and every owner against one captured baseline', () => {
  const registry = registryForHeadlessDocuments();
  const second = { ...rootSeed, owner: 'other' };
  const graph = {
    blocks: [rootSeed, second, { ...firstSeed, contentRevision: 5 }],
    edges: [bodyEdge],
  };
  let revisionReads = 0;
  assert.throws(
    () =>
      createRuntime(registry, graph, {
        get revision() {
          return ++revisionReads >= 3 ? 5 : 0;
        },
      }),
    /invalid restored Block revision/,
  );
  assert.equal(revisionReads, 1);
  const inspections = { revision: 0, unsaved: 0, limit: 0 };
  const runtime = createRuntime(registry, graph, {
    get revision() {
      inspections.revision++;
      return 5;
    },
    get unsaved() {
      inspections.unsaved++;
      return true;
    },
    get historyLimit() {
      inspections.limit++;
      return 1;
    },
  });
  assert.deepEqual(inspections, { revision: 1, unsaved: 1, limit: 1 });
  assert.equal(runtime.documentAuthority(root).revision, 5);
  assert.equal(runtime.documentAuthority(second).revision, 5);
  assert.equal(runtime.editorRevision(paragraph), 5);
  runtime.dispose();
});

test('a reference getter cannot observe a sealed owner after a failed installation', () => {
  const runtime = createRuntime(registryForHeadlessDocuments(), {
    blocks: [rootSeed, firstSeed],
    edges: [bodyEdge],
  });
  const editor = runtime.editor(paragraph);
  // Only the unexpected internal fault is injected. Admission, sealed state and
  // the outer caller's graph query all pass through the real runtime.
  const install = Properties.prototype.installPropertyChanges;
  let fault;
  try {
    Properties.prototype.installPropertyChanges = () => {
      throw Error('simulated installer fault');
    };
    const target = {
      owner,
      get id() {
        try {
          editor.dispatch({ kind: 'replace', start: 0, end: 1, text: 'z' }, 0);
        } catch (error) {
          fault = error;
        }
        return root.id;
      },
    };
    assert.throws(
      () => runtime.type(target),
      (error) => error.code === 'installation-failed',
    );
    assert.equal(fault?.code, 'installation-failed');
  } finally {
    Properties.prototype.installPropertyChanges = install;
    runtime.dispose();
  }
});
