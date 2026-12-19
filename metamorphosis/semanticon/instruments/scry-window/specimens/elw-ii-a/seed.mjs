/** Extend the actual ELW II disposable fixture with a native linked-wording
 * comparison Document and a separate unsupported multi-extent example.
 * Seed writes use the same Graph and native Resolver owners.
 * Glossary. [Entity](../../../../../ontology/glossary.md#concept-entity) —
 * Cabinet-qualified canonical record. [Text gap](../../../../../ontology/glossary.md#term-text-gap)
 * — Block-local scalar endpoint. */
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import Database from 'better-sqlite3';
import { seedDisposableCabinet } from '../scry-window-i/seed.mjs';
import { createResolver } from '../../../../../chrysalis-i/application/index.mjs';
import { mediaServices } from '../../../../../chrysalis-i/media/convert.mjs';
import { localFolder } from '../../../../../chrysalis-i/host/folder.mjs';
import { openCabinetKnowledge } from '../../../../../chrysalis-i/host/cabinet-knowledge.mjs';
import { editionProperties } from '../../../../../chrysalis-i/media/vocabulary.mjs';

export const linkedFilename = 'Imperial Links.ink';
export const partialFilename = 'Partial Link Coverage.ink';
const initial = 'Imperial correspondence\nThe visitor opens the imperial papers.\n'
  + 'The first note addresses the Emperor. A second note names the Emperor.\n'
  + 'A Roman record names the Emperor. An unlinked quotation repeats the Emperor.\n'
  + 'The margin says new witness. The unlinked consul waits. The reader is present.\n';

function addNativeLink(edition, target, wording, occurrences) {
  const editor = edition.editor(edition.first);
  const block = edition.first.id;
  const text = editor.read();
  const segments = occurrences.map(index => {
    let at = -1;
    for (let i = 0; i <= index; i++) {
      at = text.indexOf(wording, at + 1);
      if (at < 0) throw Error('Fixture occurrence absent');
    }
    return { block, anchor: { kind: 'range', start: editor.scalarAt(at), end: editor.scalarAt(at + wording.length) } };
  });
  const receipt = edition.semantics.dispatch({ kind: 'createProperty', owner: { kind: 'block', block },
    type: editionProperties.entityReference, value: target, segments }, edition.revision);
  if (!receipt.changed) throw Error('Fixture reference was not installed');
  return receipt.property;
}

export async function seedRefinementCabinet(scratch) {
  const original = await seedDisposableCabinet(scratch);
  const graph = openCabinetKnowledge(original.cabinet);
  const grant = { actor: original.actor, check() {}, checkOrigin() {} };
  const make = (name, description) => graph.write({
    id: randomUUID(), operationId: randomUUID(), expected: null,
    fields: { name, type: 'Person', description },
  }, () => {}, grant).record;
  let napoleon, augustus, leonardos;
  try {
    napoleon = make('Napoleon', 'French Emperor; two passages in this example are deliberately linked.');
    augustus = make('Augustus', 'Roman Emperor; the same wording independently links to this Entity.');
    leonardos = graph.search({ term: 'Leonardo', limit: 100, canonical: { field: 'name', match: 'contains' } }).rows;
    if (leonardos.length !== 22) throw Error('Expected prior 22 Leonardo records');
    graph.deliverAudit();
  } finally { graph.close(); }

  // Represent an unknown historical creation date in this disposable fixture
  // using the existing nullable column. No runtime or user data is backfilled.
  const database = new Database(join(original.cabinet, '.mutable', 'mutable.db'));
  try {
    database.prepare('UPDATE Entity SET createdUtc=NULL WHERE guid=?').run(original.archivist.id);
  } finally { database.close(); }

  const resolver = createResolver({ ...mediaServices(), storage: await localFolder(original.cabinet) });
  const linkedProse = initial + leonardos.map((_, i) => `Catalogue ${String(i + 1).padStart(2, '0')}: catalogued subject.`).join('\n');
  const edition = await resolver.create(linkedFilename, { text: linkedProse });
  const partial = await resolver.create(partialFilename, {
    text: 'Partial source. One note names the Emperor. Another divided title and divided title belong to one collective link.',
  });
  try {
    addNativeLink(edition, napoleon.target, 'the Emperor', [0]);
    addNativeLink(edition, napoleon.target, 'the Emperor', [1]);
    addNativeLink(edition, augustus.target, 'the Emperor', [2]);
    for (let i = 0; i < leonardos.length; i++)
      addNativeLink(edition, leonardos[i].target, 'catalogued subject', [i]);
    addNativeLink(partial, napoleon.target, 'the Emperor', [0]);
    addNativeLink(partial, augustus.target, 'divided title', [0, 1]);
    await edition.save();
    await partial.save();
    const fixture = { ...original, linkedFilename, linkedBlock: edition.first.id, linkedOwner: edition.owner,
      linkedProse, partialFilename, partialBlock: partial.first.id, partialOwner: partial.owner,
      napoleon, augustus, leonardos, seedEntityWrites: original.seedEntityWrites + 2 };
    await writeFile(join(scratch, 'fixture.json'), JSON.stringify(fixture, null, 2));
    return fixture;
  } finally {
    edition.close();
    partial.close();
  }
}
