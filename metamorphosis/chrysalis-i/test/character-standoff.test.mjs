/** Qualify the public character view and the production scalar writer together.
 * Static expected gaps, wire fields and text distinguish conversion from the
 * existing scalar interpretation. Each test uses only disposable memory.
 *
 * Glossary
 * [Text gap](../../ontology/glossary.md#term-text-gap) — A boundary measured from the beginning of the Block in a named unit.
 * [Affinity](../../ontology/glossary.md#term-affinity) — The side a point follows when text is inserted at its gap.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRegistry, readCharacterStandoff } from '@metamorphosis/chrysalis-i1';
import { installFoundation, types } from '@metamorphosis/chrysalis-i1/foundation';
import { newDocument, parseFile } from '../application/profile.mts';
import { reconstruct } from '../application/document.mts';

/** Open an ephemeral Document through native admission and release it after the test. */
function openDocument(t, file) {
  const registry = createRegistry();
  installFoundation(registry);
  const resident = reconstruct(registry, parseFile(JSON.stringify(file), 'document'), false);
  t.after(() => resident.runtime.dispose());
  return resident;
}

const range = (start, end) => ({ kind: 'range', start, end });
const point = (at, affinity) => ({ kind: 'point', at, affinity });

test('CharacterBoundary: whole-character creation and one-step range and point movement', (t) => {
  for (const [character, boundary] of [['A', 1], ['é', 1], ['e\u0301', 2], ['𝄞', 1], ['👩\u200d💻', 3]]) {
    const resident = openDocument(t, newDocument('characters', character + 'X'));
    const editor = resident.runtime.editor(resident.first);
    const { semantics } = resident.authority;
    let view = readCharacterStandoff(editor);
    assert.equal(view.count, 2);
    assert.equal(view.characterAt(0), character);
    assert.equal(view.characterAt(1), 'X');
    assert.equal(view.toScalarGap(1), boundary);
    assert.equal(view.toCharacterGap(boundary), 1);
    assert.equal(view.adjacentGap(0, 'previous'), undefined);
    assert.equal(view.adjacentGap(2, 'next'), undefined);
    assert.throws(() => view.characterAt(2), RangeError);
    assert.throws(() => view.toScalarAnchor(range(1, 1)), RangeError);
    if (boundary > 1) {
      assert.throws(() => view.requireCharacterAnchor(range(0, 1)), /inside a character/);
      assert.throws(() => view.requireCharacterAnchor(point(1, 'after')), /inside a character/);
    }
    const added = semantics.dispatch({
      kind: 'createProperty', owner: { kind: 'block', block: 'text' }, type: types.red, value: 'mark',
      segments: [
        { block: 'text', anchor: view.toScalarAnchor(range(0, 1)) },
        { block: 'text', anchor: view.toScalarAnchor(point(0, 'before')) },
      ],
    }, view.revision);
    assert.throws(() => view.toScalarGap(1), /Text changed/);
    const initial = semantics.property(added.property);
    assert.deepEqual(initial.segments.map(s => s.anchor), [range(0, boundary), point(0, 'before')]);
    for (const original of initial.segments) {
      view = readCharacterStandoff(editor);
      const { anchor } = view.readAnchor(original.anchor);
      const destination = anchor.kind === 'range'
        ? range(view.adjacentGap(anchor.start, 'next'), view.adjacentGap(anchor.end, 'next'))
        : point(view.adjacentGap(anchor.at, 'next'), anchor.affinity);
      semantics.dispatch({
        kind: 'setAnchor', property: initial.id, segment: original.id, block: 'text',
        anchor: view.toScalarAnchor(destination),
      }, view.revision);
    }
    const moved = semantics.property(initial.id);
    assert.deepEqual(moved.segments.map(s => s.id), initial.segments.map(s => s.id));
    assert.deepEqual(moved.segments.map(s => s.anchor), [range(boundary, boundary + 1), point(boundary, 'before')]);
    assert.equal(editor.read(), character + 'X');
  }
});

test('SavedCoordinate and EditChangesBoundary: exact wire anchors through insertion, history and retargeting', (t) => {
  const file = newDocument('anchors', 'eX');
  file.schema = 2;
  file.standoff = [
    ['base', range(0, 1)],
    ['after-letter', range(1, 2)],
    ['before', point(1, 'before')],
    ['after', point(1, 'after')],
  ].map(([id, anchor], order) => ({
    id, type: types.red, order, owner: { kind: 'block', block: 'text' }, value: id, meta: {},
    segments: [{ block: 'text', id: id + '-segment', order: 0, anchor }],
  }));
  const resident = openDocument(t, file);
  const editor = resident.runtime.editor(resident.first);
  const { semantics } = resident.authority;
  /** Read all four fixtures from the same current character view. */
  const inspect = () => {
    const view = readCharacterStandoff(editor);
    return semantics.properties().map(property => view.readAnchor(property.segments[0].anchor));
  };
  const exact = (anchor) => ({ kind: 'exact', anchor });
  const original = [exact(range(0, 1)), exact(range(1, 2)), exact(point(1, 'before')), exact(point(1, 'after'))];
  const afterAccent = [
    { kind: 'interior' }, exact(range(1, 2)), { kind: 'interior' }, exact(point(1, 'after')),
  ];
  assert.deepEqual(inspect(), original);
  editor.dispatch({ kind: 'replace', start: 1, end: 1, text: '\u0301' }, editor.revision);
  assert.deepEqual(inspect(), afterAccent);
  resident.authority.replay('undo', editor.revision);
  assert.deepEqual(inspect(), original);
  resident.authority.replay('redo', editor.revision);
  assert.deepEqual(inspect(), afterAccent);
  const [base, , before] = semantics.properties();
  semantics.dispatch({ kind: 'updateProperty', property: base.id, value: 'edited' }, editor.revision);
  const saved = JSON.parse(resident.wire.capture().bytes);
  assert.equal(saved.blocks.find(block => block.id === 'text').data.text, 'e\u0301X');
  assert.deepEqual(saved.standoff.map(p => p.segments[0].anchor), [
    range(0, 1), range(2, 3), point(1, 'before'), point(2, 'after'),
  ]);
  assert.equal(saved.standoff[0].value, 'edited');
  const reopened = openDocument(t, saved);
  assert.deepEqual(JSON.parse(reopened.wire.capture().bytes), saved);
  const coldEditor = reopened.runtime.editor(reopened.first);
  const coldView = readCharacterStandoff(coldEditor);
  const coldWriter = reopened.authority.semantics;
  const [coldBase, , coldPoint] = coldWriter.properties();
  assert.deepEqual(coldView.readAnchor(coldPoint.segments[0].anchor), { kind: 'interior' });
  coldWriter.dispatch({
    kind: 'setAnchor', property: coldPoint.id, segment: coldPoint.segments[0].id, block: 'text',
    anchor: coldView.toScalarAnchor(point(1, 'before')),
  }, coldView.revision);
  const moved = JSON.parse(reopened.wire.capture().bytes);
  assert.deepEqual(moved.standoff[2], {
    ...saved.standoff[2], segments: [{ ...saved.standoff[2].segments[0], anchor: point(2, 'before') }],
  });
  coldWriter.dispatch({ kind: 'removeProperty', property: coldBase.id }, coldEditor.revision);
  assert.equal(coldWriter.property(coldBase.id), undefined);
  assert.equal(before.segments[0].anchor.at, 1);
});

test('SharedBoundaryWork: a cluster crosses a TextBuffer leaf and typing never requests this view', (t) => {
  const prefix = 'a'.repeat(4095);
  const text = prefix + 'e\u0301' + '👩‍💻'.repeat(800);
  const resident = openDocument(t, newDocument('long-character-block', text));
  const editor = resident.runtime.editor(resident.first);
  let fullReads = 0;
  const source = {
    get revision() { return editor.revision; },
    read() { fullReads++; return editor.read(); },
    readRange: (start, end) => editor.readRange(start, end),
  };
  const view = readCharacterStandoff(source);
  assert.equal(view.characterAt(4095), 'e\u0301');
  assert.equal(view.toCharacterGap(4096), undefined);
  assert.equal(view.toScalarGap(4096), 4097);
  for (let index = 0; index < 100; index++) {
    assert.equal(view.readAnchor(point(4096, 'after')).kind, 'interior');
    assert.equal(view.characterAt(4096), '👩‍💻');
  }
  assert.equal(fullReads, 1);
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text: 'y' }, editor.revision);
  assert.equal(fullReads, 1);
  assert.throws(() => view.readAnchor(point(4096, 'after')), /Text changed/);
  const current = readCharacterStandoff(source);
  assert.equal(current.characterAt(4096), 'e\u0301');
  assert.equal(fullReads, 2);
});


test('bounded header traversal visits at most its step and inspects only the sole segment', (t) => {
  const resident = openDocument(t, newDocument('bounded', 'abc'));
  const { semantics } = resident.authority;
  for (let index = 0; index < 2100; index++) {
    semantics.dispatch({
      kind: 'createProperty', owner: { kind: 'block', block: 'text' }, type: types.red,
      value: String(index), segments: [{ block: 'text', anchor: range(0, 1) }],
    }, resident.authority.revision);
  }
  const revision = resident.authority.revision;
  const cursor = semantics.openHeaderTraversal(types.red, revision);
  const first = cursor.next();
  assert.equal(first.visited, 128);
  assert.equal(first.rows.length, 128);
  assert.equal(first.done, false);
  assert.equal(semantics.inspectPropertyExtents(first.rows[0].id, revision).kind, 'single');
  const second = cursor.next(100);
  assert.equal(second.visited, 100);
  assert.equal(second.rows.length, 100);
  const ids = new Set([...first.rows, ...second.rows].map(row => row.id));
  for (;;) {
    const step = cursor.next();
    assert.ok(step.visited <= 128);
    for (const row of step.rows) ids.add(row.id);
    if (step.done) break;
  }
  assert.equal(ids.size, 2100);
  cursor.close();
  const retired = semantics.openHeaderTraversal(types.red, revision);
  resident.authority.replay('undo', revision);
  assert.throws(() => retired.next(), /revision|expired|closed/i);
});
