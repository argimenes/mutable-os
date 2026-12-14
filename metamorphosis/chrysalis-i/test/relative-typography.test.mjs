/** Check the public renderer boundary, native composition and original source carriers.
 * Glossary
 * [Property](../../ontology/glossary.md#term-property) — an identified authored instruction.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted passage and its native runs.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { StandoffRenderers } from '../html/standoff-rendering.ts';
import { createTextProjection } from '../html/text-projection.ts';
import { interpretDocument } from '@metamorphosis/chrysalis-i1/media';

test('value-dependent registration admits only positive finite relative metrics', () => {
  const registry = new StandoffRenderers();
  registry.register('test/size@1', { resolveRunStyle: (header) => ({ fontScale: header.value }) });
  const registration = registry.lookup('test/size@1');
  assert.equal(registration.effect, 'text-metrics');
  assert.equal(registration.geometryDependency, 'none');
  for (const value of [0, -1, Infinity, NaN, '2em'])
    assert.throws(() => registration.provider.resolveRunStyle({ value }));
  assert.equal(registration.provider.resolveRunStyle({ value: 2 }).fontScale, 2);
});

test('native size precedence survives reversed binding order and same-extent replacement', () => {
  for (const reverse of [false, true]) {
    const dom = new JSDOM('<main></main>');
    const surface = dom.window.document.querySelector('main');
    const p = createTextProjection(surface, 'AשלוםBC');
    const size = () => p.boundaryAt(3).node.parentElement.style.fontSize;
    const declarations = [
      ['later', 2, 5],
      ['earlier', 0.8, 1],
    ];
    for (const [key, fontScale, order] of reverse ? declarations.reverse() : declarations)
      p.setRunStyle(key, 1, 6, { fontScale, order });
    p.setRunStyle('super', 2, 5, {
      verticalAlign: 'super',
      fontStyle: 'italic',
      fontWeight: 'bold',
    });
    assert.equal(size(), '1.56em');
    const text = p.boundaryAt(3).node;
    p.setRunStyle('later', 1, 6, { fontScale: 1.5, order: 5 });
    assert.equal(size(), '1.17em');
    assert.equal(p.boundaryAt(3).node, text);
    p.removeRunStyle('later');
    assert.equal(Number.parseFloat(size()).toFixed(3), '0.624');
    p.removeRunStyle('super');
    assert.equal(size(), '0.8em');
    dom.window.close();
  }
});

test('native range colour repaints only, preserves Text identity, and follows authored order', () => {
  const dom = new JSDOM('<main></main>');
  const surface = dom.window.document.querySelector('main');
  const projection = createTextProjection(surface, 'AשלוםBC');
  const update = (key, color, order) => projection.reconcileRunStyles(new Map([
    [key, { start: 1, end: 5, style: { color, order } }],
  ]));
  assert.equal(update('later', 'red', 5), false);
  const text = projection.boundaryAt(3).node;
  assert.equal(update('earlier', 'blue', 1), false);
  assert.equal(text.parentElement.style.color, 'red');
  assert.equal(update('later', '#118844', 5), false);
  assert.equal(projection.boundaryAt(3).node, text);
  assert.equal(text.parentElement.style.color, 'rgb(17, 136, 68)');
  assert.equal(projection.reconcileRunStyles(new Map([['later', null]])), false);
  assert.equal(text.parentElement.style.color, 'blue');
  assert.equal(surface.textContent, 'AשלוםBC');
  dom.window.close();
});

test('a paired Landucci size retains both historical identities and reports its visual disposition', async () => {
  const original = await readFile(
    new URL(
      '../../../vaults/imported/documents/luca-landucci_diary/1507-02-08-[9353314c].ink',
      import.meta.url,
    ),
  );
  const { file, report } = await interpretDocument(original);
  assert.equal(report.status, 'editable', report.uncertainties.join(', '));
  const id = 'be49606c-67ea-4263-85df-331bc2410f10';
  const mark = file.standoff.find((row) => row.id === id);
  assert.equal(mark.value, '0.8em');
  assert.deepEqual(mark.segments[0].anchor, { kind: 'range', start: 0, end: 12 });
  assert.equal(
    file.blocks.flatMap((row) => row.properties).find((row) => row.id === id).value,
    '0.8em',
  );
  assert.ok(report.interpretationNotes.some((row) => row.property === id));
});

test('moving equally spelled assertions keeps their independently bound conventions after cold reopen', async (t) => {
  const { createDateConventions, readTeiDate } = await import(
    '@metamorphosis/chrysalis-i1/media/providers'
  );
  const { createCabinetHost } = await import('@metamorphosis/chrysalis-i1/cabinet');
  const fs = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const path = await import('node:path');
  const home = await fs.mkdtemp(path.join(tmpdir(), 'bound-date-'));
  t.after(() => fs.rm(home, { recursive: true, force: true }));
  const source = await readFile(
    new URL('../../verification/emergence-ic1/specimens/date/month.ink', import.meta.url),
  );
  const conventions = createDateConventions();
  const releases = new Map();
  for (const tradition of ['annunciation', 'january', 'destination']) {
    const id = 'edition/' + tradition + '@1';
    releases.set(
      id,
      conventions.register(id, () => ({ precision: tradition })),
    );
  }
  const newHome = path.join(home, 'Destination');
  const destination = createCabinetHost();
  await destination.create(newHome);
  destination.close();
  const destinationDefaults = { cabinet: 'edition/destination@1' };
  assert.equal(
    conventions.bindNewDate({}, destinationDefaults).dateConvention,
    'edition/destination@1',
  );
  for (const tradition of ['annunciation', 'january']) {
    const { file } = await interpretDocument(source);
    const header = file.standoff.find((row) => row.type === 'mutable/tei-date@1');
    const id = 'edition/' + tradition + '@1';
    header.meta = conventions.bindNewDate(header.meta, {
      cabinet: 'edition/january@1',
      document: id,
    });
    const cabinet = path.join(home, tradition);
    const host = createCabinetHost();
    await host.create(cabinet);
    await fs.writeFile(path.join(cabinet, 'Entry.ink'), JSON.stringify(file));
    host.close();
    const movedName = tradition + '.ink';
    await fs.rename(path.join(cabinet, 'Entry.ink'), path.join(newHome, movedName));
    const reopened = createCabinetHost();
    await reopened.open(newHome);
    const lease = await reopened.openDocument(movedName);
    const bound = lease.semantics.headers(header.type).find((row) => row.order === header.order);
    assert.equal(bound.meta.dateConvention, id);
    assert.deepEqual(bound.meta.authored.metadata, header.meta.authored.metadata);
    assert.equal(conventions.read(bound).precision, tradition);
    releases.get(id)();
    assert.match(conventions.read(bound).diagnostic, /Unavailable bound/);
    assert.match(readTeiDate(bound).diagnostic, /Unavailable bound/);
    lease.close();
    reopened.close();
  }
});

test('a different-ID full-width declaration or duplicate Block candidate stays protected', async () => {
  const bytes = await readFile(
    new URL(
      '../../../vaults/imported/documents/luca-landucci_diary/1507-02-08-[9353314c].ink',
      import.meta.url,
    ),
  );
  for (const duplicate of [false, true]) {
    const source = JSON.parse(bytes);
    const block = source.document.blocks.find(
      (b) => b.id === 'cc21fa42-f316-4427-8ddb-b6a32a1d42ff',
    );
    const carrier = block.properties.blockProperties.find((p) => p.type === 'block/font/size');
    if (duplicate) block.properties.blockProperties.push({ ...carrier, id: 'second' });
    else carrier.id = 'unrelated';
    const { report } = await interpretDocument(JSON.stringify(source));
    assert.equal(report.status, 'protected');
    assert.match(report.uncertainties.join(' '), /Unresolved Block and Standoff/);
  }
});

test('historical null retains its source extent and diagnostic on cold native inspection', async () => {
  const bytes = await readFile(
    new URL(
      '../../../vaults/imported/documents/luca-landucci_diary/1541-08-01-[7134c575].ink',
      import.meta.url,
    ),
  );
  const first = await interpretDocument(bytes);
  assert.equal(first.report.status, 'editable');
  const cold = await interpretDocument(JSON.stringify(first.file));
  for (const { file, report } of [first, cold]) {
    const header = file.standoff.find((row) => row.id === '16e6cd39-9a91-45ad-9e9d-528c61f5d09d');
    assert.equal(header.value, null);
    assert.deepEqual(header.meta.sourceExtent, { start: 54, end: 81 });
    assert.deepEqual(header.segments[0].anchor, { kind: 'range', start: 54, end: 82 });
    assert.match(
      report.interpretationNotes.find((row) => row.property === header.id).diagnostic,
      /without a numeric/,
    );
  }
});
