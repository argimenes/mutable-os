/** Compare the registered date provider with independent readings of historical bytes.
 * Real manual-save coverage uses a disposable Cabinet and a new host for cold reopen.
 *
 * Glossary
 * [Property](../../ontology/glossary.md#term-property) — an independently identified scholarly annotation.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — zero-based Unicode scalar boundary in one Block.
 * [Cabinet](../../ontology/glossary.md#concept-cabinet) — directory that owns the explicitly saved native file.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import * as fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCabinetHost } from '@metamorphosis/chrysalis-i1/cabinet';
import { interpretDocument } from '@metamorphosis/chrysalis-i1/media';
import * as scholarly from '@metamorphosis/chrysalis-i1/media/providers';

const originals = new URL('../../verification/emergence-ic1/specimens/date/', import.meta.url);
const dateType = 'mutable/tei-date@1';
const sourceDate = 'tei/core/date';

/** Recover the marked source words independently by counting scalars from the beginning
 * of each Text Block and including both source Cells. No native conversion participates. */
function readHistoricalDates(source) {
  const dates = [];
  for (const block of source.document.blocks) {
    const marks = block.properties?.standoffProperties ?? [];
    const characters = [...(block.inline ?? []).map(atom => atom.text).join('')];
    for (const mark of marks) {
      if (mark.type === sourceDate) {
        const words = characters.slice(mark.start, mark.end + 1).join('');
        dates.push({ block, mark, words });
      }
    }
  }
  return dates;
}

/** Read one unchanged archival copy through the public converter and compare all its
 * date fields against the original owner, authored metadata, ID and selected words. */
async function compareDateSpecimen(label) {
  const bytes = await fs.readFile(new URL(label + '.ink', originals));
  const { file, report } = await interpretDocument(bytes);
  assert.equal(report.status, 'editable', label + ' — ' + report.uncertainties.join(', '));
  const observations = [];
  for (const { block, mark, words } of readHistoricalDates(JSON.parse(bytes))) {
    const header = file.standoff.find(row => row.id === mark.id);
    assert.equal(header?.type, dateType);
    assert.equal(header.value, mark.value);
    assert.equal(header.meta.valuePresent, Object.hasOwn(mark, 'value'));
    const { type, id, value, start, end, ...authored } = mark;
    assert.deepEqual(header.meta.authored, authored);
    assert.equal(header.meta.legacyType, sourceDate);
    const segment = header.segments[0];
    assert.equal(segment.block, block.id);
    assert.deepEqual(segment.anchor, { kind: 'range', start, end: end + 1 });
    const text = file.blocks.find(row => row.id === block.id).data.text;
    assert.equal([...text].slice(segment.anchor.start, segment.anchor.end).join(''), words);
    observations.push({ header, words });
  }
  assert.equal(file.standoff.filter(header => header.type === dateType).length, observations.length);
  return observations;
}

test('historical date readers preserve original day, month, year and undecoded lexical values', async () => {
  // These words and values were transcribed directly from the named source files.
  const cases = [
    ['month', '18th June', '1497-06-18', 'day'],
    ['month', 'November of 1496', '1496-11', 'month'],
    ['year', '1421', '1421', 'year'],
    ['overlap', '19th May', undefined, undefined],
    ['clock', '14 in the morning (10 a.m.)', '1497-10-29 10:00:00 UTC+1', undefined],
    ['bracket', '8th December', '1495-12-08]', undefined],
  ];
  for (const [label, words, lexical, precision] of cases) {
    const records = await compareDateSpecimen(label);
    const { header } = records.find(row => row.words === words);
    const date = scholarly.readTeiDate(header);
    assert.equal(date.lexical, lexical, words);
    assert.equal(date.precision, precision, words);
    if (lexical && !precision) assert.match(date.diagnostic, /\S/);
  }
  const [{ header }] = await compareDateSpecimen('numbered');
  assert.equal(scholarly.readTeiDate(header).precision, undefined);
  assert.match(scholarly.readTeiDate(header).diagnostic, /\S/);
});

test('ambiguous calendar interpretations leave the source metadata intact and give a diagnostic', async () => {
  const bytes = await fs.readFile(new URL('overlap.ink', originals));
  for (const metadata of [['when|1496-13'], ['when|1496-11', 'when|1497'], ['when|'], ['calendar|Florentine', 'when|1496-11']]) {
    const source = JSON.parse(bytes);
    const [{ mark }] = readHistoricalDates(source);
    mark.metadata = metadata;
    const { file, report } = await interpretDocument(JSON.stringify(source));
    if (report.status === 'protected') {
      assert.match(report.uncertainties.join(' '), /date|when|calendar/i);
      continue;
    }
    const header = file.standoff.find(item => item.id === mark.id);
    assert.deepEqual(header.meta.authored.metadata, metadata);
    const reading = scholarly.readTeiDate(header);
    assert.match(reading.diagnostic, /\S/);
    assert.equal(reading.precision, undefined);
  }
});

test('source and cold native reports identify the same undecoded date with a registered presentation', async () => {
  const original = await fs.readFile(new URL('bracket.ink', originals));
  const source = await interpretDocument(original);
  const [{ mark }] = readHistoricalDates(JSON.parse(original));
  const reopened = await interpretDocument(JSON.stringify(source.file));
  for (const result of [source, reopened]) {
    assert.equal(result.report.status, 'editable');
    assert.ok(!result.report.unrenderedTypes.includes(sourceDate));
    const note = result.report.interpretationNotes.find(row => row.property === mark.id);
    assert.match(note.diagnostic, /\S/);
    assert.deepEqual(result.file.standoff.find(header => header.id === mark.id).meta.authored.metadata, ['when|1495-12-08]']);
  }
});

test('an unfamiliar TEI value field remains distinguishable from an unqualified source date', async () => {
  const source = JSON.parse(await fs.readFile(new URL('overlap.ink', originals)));
  const [{ mark }] = readHistoricalDates(source);
  mark.value = 'circa 1490?';
  const { file, report } = await interpretDocument(JSON.stringify(source));
  if (report.status === 'protected') {
    assert.match(report.uncertainties.join(' '), /date|value/i);
    return;
  }
  const header = file.standoff.find(item => item.id === mark.id);
  assert.equal(header.value, 'circa 1490?');
  const reading = scholarly.readTeiDate(header);
  assert.equal(reading.precision, undefined);
  assert.match(reading.diagnostic, /\S/);
});

test('overlapping date and Time IDs survive scalar boundary edits, Undo, Redo, manual Save and cold reopen', async t => {
  const source = new URL('overlap.ink', originals);
  const originalBytes = await fs.readFile(source);
  const block = JSON.parse(originalBytes).document.blocks.find(row => row.inline);
  const marks = block.properties.standoffProperties;
  const date = marks.find(row => row.type === sourceDate);
  const time = marks.find(row => row.type === 'codex/time-reference');
  assert.notEqual(date.id, time.id);
  assert.deepEqual([date.start, date.end, time.start, time.end], [0, 7, 0, 7]);
  const home = await fs.mkdtemp(path.join(tmpdir(), 'date-fidelity-'));
  t.after(() => fs.rm(home, { recursive: true, force: true }));
  let fileOperations = 0;
  const host = createCabinetHost({ atStage() { fileOperations++; } });
  const grant = await host.selectFile(fileURLToPath(source));
  const external = await host.openMedia(grant);
  assert.equal(external.kind, 'external');
  await host.create(path.join(home, 'Cabinet'));
  const writer = await host.adopt(external, 'Entry.ink');
  const editor = writer.editor(writer.first);
  const onDisk = path.join(home, 'Cabinet', 'Entry.ink');
  const acknowledged = await fs.readFile(onDisk);
  const before = fileOperations;
  /** Check both interpretations through the live reader after each edit. Outer
   * boundaries exclude insertions. Inserting one supplementary scalar shifts by one. */
  function compareOverlap(resource, start, end, words) {
    for (const [mark, type] of [[date, dateType], [time, 'mutable/time-reference@1']]) {
      // Runtime IDs belong to one resident load. The captured file below provides
      // the independent comparison against stable scholarly IDs across cold loads.
      const header = resource.semantics.headers(type).find(row => row.order === marks.indexOf(mark));
      assert.ok(header, type);
      const property = resource.semantics.property(header.id);
      assert.equal(property.type, type);
      assert.equal(property.value, mark.value);
      assert.deepEqual(property.meta.authored.metadata, mark.metadata);
      assert.deepEqual(property.segments[0].anchor, { kind: 'range', start, end });
      assert.equal([...resource.editor(resource.first).read()].slice(start, end).join(''), words);
    }
  }
  const dispatch = command => editor.dispatch(command, editor.revision);
  compareOverlap(writer, 0, 8, '19th May');
  dispatch({ kind: 'replace', start: 0, end: 0, text: '𝄞' });
  compareOverlap(writer, 1, 9, '19th May');
  dispatch({ kind: 'replace', start: 9, end: 9, text: '!' });
  compareOverlap(writer, 1, 9, '19th May');
  dispatch({ kind: 'replace', start: 3, end: 3, text: '-' });
  compareOverlap(writer, 1, 10, '19-th May');
  dispatch({ kind: 'undo' });
  compareOverlap(writer, 1, 9, '19th May');
  dispatch({ kind: 'redo' });
  compareOverlap(writer, 1, 10, '19-th May');
  assert.equal(writer.dirty, true);
  assert.equal(fileOperations, before);
  assert.deepEqual(await fs.readFile(onDisk), acknowledged);
  await writer.save();
  assert.equal(writer.dirty, false);
  const saved = JSON.parse(await fs.readFile(onDisk));
  for (const mark of [date, time]) {
    const persisted = saved.standoff.find(header => header.id === mark.id);
    assert.ok(persisted, mark.id);
    assert.equal(persisted.segments[0].id, 'segment/' + mark.id);
    assert.equal(persisted.segments[0].block, block.id);
    assert.deepEqual(persisted.segments[0].anchor, { kind: 'range', start: 1, end: 10 });
    assert.deepEqual(persisted.meta.authored.metadata, mark.metadata);
  }
  writer.close();
  external.resource.close();
  grant.release();
  host.close();
  const coldHost = createCabinetHost();
  await coldHost.open(path.join(home, 'Cabinet'));
  const cold = await coldHost.openDocument('Entry.ink');
  compareOverlap(cold, 1, 10, '19-th May');
  cold.close();
  coldHost.close();
  assert.deepEqual(await fs.readFile(source), originalBytes);
});
