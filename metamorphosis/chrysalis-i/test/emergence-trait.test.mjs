/** Read a complete Landucci footnote through the public media and Application contracts.
 * Its two distinct historical Trait attributions coexist with separate Entity references.
 * Direct scalar slices and independent file bytes are the oracles for conversion and replay.
 *
 * Glossary
 * [Trait](../../ontology/glossary.md#concept-trait) — An attributed characteristic represented by an identified Claim.
 * [Property](../../ontology/glossary.md#term-property) — The authored annotation carrying a target and its own identity.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — A zero-based Unicode scalar boundary in one Text Block.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createResolver, memoryStorage } from '@metamorphosis/chrysalis-i1/application';
import { interpretDocument, mediaServices } from '@metamorphosis/chrysalis-i1/media';
import * as providers from '@metamorphosis/chrysalis-i1/media/providers';

const specimen = new URL('../../verification/emergence-ic1/specimens/trait-landucci-footnote.ink', import.meta.url);
const trait = 'mutable/trait-reference@1';
const entity = 'mutable/entity-reference@1';
const historicalTrait = 'codex/trait-reference';

/** Check the archival digest before deriving any expected value from the specimen. */
async function readFootnote() {
  const bytes = await readFile(specimen);
  const digest = createHash('sha256').update(bytes).digest('hex');
  assert.equal(digest, 'bdda70b72a6985aa4384d65163f598917027e8db94bb873f95ed413296edcdaa');
  const source = JSON.parse(bytes);
  const block = source.document.blocks.find((item) => item.type === 'standoff-editor-block');
  return { bytes, source, block, marks: block.properties.standoffProperties };
}

test('Landucci footnote preserves its two Trait Claim targets, extents and detached source metadata', async () => {
  const { bytes, source, block, marks } = await readFootnote();
  const { file, report } = await interpretDocument(bytes);
  assert.equal(report.status, 'editable', report.uncertainties.join('; '));
  assert.equal(file.owner, source.resourceId);
  assert.equal(file.blocks.find((b) => b.id === block.id).data.text, block.inline[0].text);
  assert.equal(file.standoff.length, marks.length);
  const passages = [];
  for (const [index, original] of marks.entries()) {
    const header = file.standoff[index];
    assert.equal(header.id, original.id);
    assert.equal(header.order, index);
    assert.equal(header.type, original.type === historicalTrait ? trait : entity);
    assert.equal(header.value, original.value);
    assert.equal(header.meta.legacyType, original.type);
    assert.deepEqual(header.meta.authored.metadata, original.metadata);
    assert.equal(header.meta.authored.zeroPoint, original.zeroPoint);
    assert.equal(header.owner.block, block.id);
    assert.equal(header.segments.length, 1);
    const segment = header.segments[0];
    assert.equal(segment.block, block.id);
    assert.deepEqual(segment.anchor, { kind: 'range', start: original.start, end: original.end + 1 });
    if (header.type === trait) {
      passages.push([...block.inline[0].text].slice(segment.anchor.start, segment.anchor.end).join(''));
      assert.ok(report.unresolvedReferences.some((r) =>
        r.property === original.id && r.type === original.type && r.target === original.value));
    }
  }
  assert.deepEqual(passages, ['Milanese', 'cardinal']);
  assert.deepEqual(await readFile(specimen), bytes);
});

test('a malformed portable Trait target stays protected while a well-formed unknown identity survives', async () => {
  const { source, marks } = await readFootnote();
  const mark = marks.find((p) => p.type === historicalTrait);
  // Case belongs to the original authored spelling. A valid GUID need not resolve in this Cabinet.
  const unknown = 'FFFFFFFF-CAFE-4123-8000-000000000001';
  mark.value = unknown;
  const { file, report } = await interpretDocument(JSON.stringify(source));
  assert.equal(report.status, 'editable', report.uncertainties.join('; '));
  assert.equal(file.standoff.find((p) => p.id === mark.id).value, unknown);
  for (const bad of [undefined, null, '', 'Virtuous', {}, 12, '00000000-0000-0000-0000-000000000000']) {
    if (bad === undefined) delete mark.value;
    else mark.value = bad;
    const result = await interpretDocument(JSON.stringify(source));
    assert.equal(result.report.status, 'protected');
    assert.equal(result.file, undefined);
    assert.match(result.report.uncertainties.join(' '), /trait/i);
  }
  const invalidNative = structuredClone(file);
  invalidNative.standoff.find((p) => p.id === mark.id).value = 'Virtuous';
  assert.equal((await interpretDocument(JSON.stringify(invalidNative))).report.status, 'protected');
});

test('overlapping Trait edits, replay and cold Save retain durable identities with no Knowledge provider', async () => {
  const { source, block, marks } = await readFootnote();
  const [first, second] = marks.filter((p) => p.type === historicalTrait);
  // Controlled extension of the real fixture. Two Traits share editor-supplied words
  // and overlap an Entity. Their unrelated IDs, lexical targets and metadata stay independent.
  second.start = first.start + 2;
  second.end = first.end;
  first.metadata = { label: 'shared display label', source: ['editor', 4] };
  second.metadata = { label: 'shared display label', source: ['commentator', 2] };
  marks[0].start = first.start;
  marks[0].end = first.end;
  const { file, report } = await interpretDocument(JSON.stringify(source));
  assert.equal(report.status, 'editable', report.uncertainties.join('; '));
  const calls = [];
  const storage = memoryStorage((stage) => calls.push(stage));
  const resolver = createResolver({ ...mediaServices(), storage });
  const lease = await resolver.create('footnote.ink', { seed: file });
  const editor = lease.editor({ owner: source.resourceId, id: block.id });
  const before = lease.semantics.headers(trait).map((h) => lease.semantics.property(h.id));
  assert.equal(before.length, 2);
  const anchor = () => before.map((p) => lease.semantics.property(p.id).segments[0].anchor);
  const positions = () => anchor().map(({ start, end }) => [start, end]);
  assert.deepEqual(positions(), [[31, 39], [33, 39]]);
  assert.equal(lease.semantics.query(block.id, { kind: 'at', at: 34 }).length, 3);
  calls.length = 0;
  // An insertion outside both ranges shifts them by one scalar despite the surrogate pair.
  editor.dispatch({ kind: 'replace', start: 0, end: 0, text: '🌿' }, lease.revision);
  assert.deepEqual(positions(), [[32, 40], [34, 40]]);
  editor.dispatch({ kind: 'replace', start: 36, end: 36, text: 'XY' }, lease.revision);
  assert.deepEqual(positions(), [[32, 42], [34, 42]]);
  editor.dispatch({ kind: 'undo' }, lease.revision);
  assert.deepEqual(positions(), [[32, 40], [34, 40]]);
  editor.dispatch({ kind: 'redo' }, lease.revision);
  assert.deepEqual(positions(), [[32, 42], [34, 42]]);

  const revision = lease.revision;
  assert.throws(() => lease.semantics.dispatch({
    kind: 'updateProperty', property: before[0].id, value: 'shared display label',
  }, revision));
  assert.equal(lease.revision, revision);
  assert.deepEqual(calls, []);
  const finalText = editor.read();
  await lease.save();
  assert.equal(lease.dirty, false);
  const stored = JSON.parse((await storage.read('footnote.ink')).bytes);
  for (const [index, original] of [first, second].entries()) {
    const saved = stored.standoff.find((p) => p.id === original.id);
    assert.equal(saved.type, trait);
    assert.equal(saved.value, original.value);
    assert.deepEqual(saved.meta.authored.metadata, original.metadata);
    assert.deepEqual(saved.segments[0].anchor, anchor()[index]);
    assert.equal(saved.segments[0].id, file.standoff.find((p) => p.id === original.id).segments[0].id);
  }
  lease.close();
  const reopened = await createResolver({ ...mediaServices(), storage }).open('footnote.ink');
  assert.equal(reopened.editor(reopened.first).read(), finalText);
  assert.deepEqual(reopened.semantics.headers(trait).map((p) => p.value), [first.value, second.value]);
  reopened.close();
});

test('an independent Trait inspector resolves only the exact attribution and retains unavailable targets', async () => {
  // Independently archived graph families both use the label “painter”. The selected
  // Claim GUIDs also occur in source annotations. This reader owns no Document writer.
  const graph = new URL('../../../data/graph/nodes/', import.meta.url);
  const claims = JSON.parse(await readFile(new URL('claims.json', graph), 'utf8'));
  const agents = JSON.parse(await readFile(new URL('agents.json', graph), 'utf8'));
  const one = '32b47f17-a68b-4a7e-88d4-2cecaf7aa193';
  const two = 'cf7b2b01-b368-43d6-8e48-9cb1761ae02c';
  const matchingEntity = agents.find((record) => record.Guid === '0589e0df-49ee-44c8-84e5-db6c6052e11a');
  const label = 'painter';
  assert.equal(matchingEntity.Name, label);
  const members = new Map(claims.map((row) => [
    row.Guid, { id: row.Guid, name: row.Name, type: row.Role },
  ]));
  for (const id of [one, two]) {
    assert.equal(members.get(id).type, 'Trait');
    assert.equal(members.get(id).name, label);
  }
  const reads = [];
  const readTrait = async (id) => { reads.push(id); return members.get(id); };
  const inspect = providers.inspectTraitReference;
  assert.equal(typeof inspect, 'function');
  for (const id of [two, one]) {
    const header = Object.freeze({ type: trait, value: id });
    const resolved = await inspect(header, readTrait);
    assert.equal(resolved.status, 'resolved');
    assert.equal(resolved.target, id);
    assert.deepEqual(resolved.record, members.get(id));
    for (const misleading of [
      { id: matchingEntity.Guid, name: matchingEntity.Name, type: matchingEntity.AgentType },
      { id, name: label, type: 'Person' },
      { id, name: label, type: 'Opinion' },
      members.get(id === one ? two : one),
    ]) {
      assert.equal((await inspect(header, () => misleading)).status, 'unresolved');
    }
    assert.equal((await inspect(header, () => undefined)).status, 'unresolved');
    const getterFailure = { id, type: 'Trait', get name() { throw Error('Reader expired'); } };
    assert.equal((await inspect(header, () => getterFailure)).status, 'unavailable');
    for (const reader of [undefined, async () => { throw Error('Cabinet unavailable'); }]) {
      const result = await inspect(header, reader);
      assert.equal(result.status, 'unavailable');
      assert.equal(result.target, id);
    }
  }
  for (const header of [{ type: entity, value: one }, { type: trait, value: 'not a target' }]) {
    assert.equal((await inspect(header, readTrait)).status, 'invalid');
  }
  const entityTarget = await inspect({ type: trait, value: matchingEntity.Guid }, readTrait);
  assert.equal(entityTarget.status, 'unresolved');
  assert.deepEqual(reads, [two, one, matchingEntity.Guid]);
});

test('a public author can create a Trait and change its exact target without a catalogue', async () => {
  const { source, block, marks } = await readFootnote();
  const [first, second] = marks.filter((mark) => mark.type === historicalTrait);
  const { file } = await interpretDocument(JSON.stringify(source));
  const storage = memoryStorage();
  const resolver = createResolver({ ...mediaServices(), storage });
  const lease = await resolver.create('authoring.ink', { seed: file });
  const apply = (command) => lease.semantics.dispatch(command, lease.revision);
  const { property } = apply({
    kind: 'createProperty',
    type: trait,
    owner: { kind: 'block', block: block.id },
    value: first.value,
    meta: { editorNote: 'Independent reading' },
    segments: [{ block: block.id, anchor: { kind: 'range', start: 0, end: 8 } }],
  });
  const created = lease.semantics.property(property);
  apply({ kind: 'updateProperty', property, value: second.value });
  const revised = lease.semantics.property(property);
  assert.equal(revised.id, created.id);
  assert.equal(revised.value, second.value);
  assert.deepEqual(revised.segments, created.segments);
  assert.deepEqual(revised.meta, created.meta);
  const editor = lease.editor(lease.first);
  editor.dispatch({ kind: 'undo' }, lease.revision);
  assert.equal(lease.semantics.property(property).value, first.value);
  editor.dispatch({ kind: 'redo' }, lease.revision);
  await lease.save();
  lease.close();
  const reopened = await createResolver({ ...mediaServices(), storage }).open('authoring.ink');
  const recovered = reopened.semantics.headers(trait).filter((p) => p.meta.editorNote === 'Independent reading');
  assert.equal(recovered.length, 1);
  assert.equal(recovered[0].value, second.value);
  reopened.close();
});

test('independent editions share a valid archive load and can retry an unavailable catalogue', async () => {
  const target = '79120191-ed02-4504-8dae-034d3a13ee39';
  const original = Object.freeze({ type: trait, value: target });
  const valid = { [target]: null }; // The archive may identify a Trait with no display label.
  for (const unavailable of [null, [], { [target]: 47 }, new Error('network offline')]) {
    let loads = 0;
    const read = providers.createArchiveTraitReader(async () => {
      loads++;
      if (loads > 1) return valid;
      if (unavailable instanceof Error) throw unavailable;
      return unavailable;
    });
    const initial = await Promise.all([
      providers.inspectTraitReference(original, read), providers.inspectTraitReference(original, read),
    ]);
    assert.deepEqual(initial.map((result) => result.status), ['unavailable', 'unavailable']);
    assert.equal(loads, 1);
    const retry = await providers.inspectTraitReference(original, read);
    assert.equal(retry.status, 'resolved');
    assert.equal(retry.record.id, target);
    assert.equal(retry.record.name, null);
    assert.equal((await providers.inspectTraitReference(original, read)).status, 'resolved');
    assert.equal(loads, 2);
  }
});
