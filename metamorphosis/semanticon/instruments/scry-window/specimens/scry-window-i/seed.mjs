/** Create the real disposable Cabinet used by stock and candidate Window play.
 * The fixture setup reuses the accepted Phase II native Resolver/Graph seed
 * pattern and Inline II's disposable Profile. Only setup inserts imported aliases
 * directly; all play uses the admitted stock host. The caller allocates scratch.
 * Glossary: [Cabinet](../../../../../ontology/glossary.md#concept-cabinet);
 * [Entity](../../../../../ontology/glossary.md#concept-entity);
 * [Text gap](../../../../../ontology/glossary.md#term-text-gap) (Block-local scalar).
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import Database from 'better-sqlite3';
import { createResolver } from '../../../../../chrysalis-i/application/index.mjs';
import { mediaServices } from '../../../../../chrysalis-i/media/convert.mjs';
import { localFolder } from '../../../../../chrysalis-i/host/folder.mjs';
import { createLocalIdentity } from '../../../../../chrysalis-i/host/local-identity.mjs';
import { openCabinetKnowledge } from '../../../../../chrysalis-i/host/cabinet-knowledge.mjs';
import { editionProperties } from '../../../../../chrysalis-i/media/vocabulary.mjs';

export const filename = 'Correspondence.ink';
export const prose = 'Correspondence\nA note for the Cabinet\n\nThe archivist writes that he waited through the storm.\n'
  + 'A later letter mentions the painter. Café noir is offered.\n'
  + 'The third letter identifies the collector. A page mentions the botanist.\n'
  + 'A fresh note credits the donor and the recipient together across a long sentence that wraps in this edition.\n'
  + 'The final leaf describes the reader. The index names the witness.';

/** Seed the finite authorial comparison fixture and return actual qualified
 * identities and the native stored Block ID. All writes are made before play,
 * in a newly allocated Cabinet and settings directory. No user Cabinet
 * or Profile is accessed and no automatic reset overwrites stored work.
 */
export async function seedDisposableCabinet(scratch) {
  const cabinet = join(scratch, 'Cabinet');
  await mkdir(join(cabinet, '.mutable'), { recursive: true });
  const identity = await createLocalIdentity(await localFolder(join(scratch, 'settings')));
  const creation = await identity.request({ op: 'identity-create', name: 'Scry Window I disposable', actorName: 'Specimen author' });
  const selection = await identity.request({ op: 'identity-select', profileId: creation.profiles[0].id });
  const actor = selection.profiles.find(row => row.id === selection.profileId).actor;
  identity.close();

  const graph = openCabinetKnowledge(cabinet);
  const grant = { actor, check() {}, checkOrigin() {} };
  const make = (name, type, description) => graph.write({
    id: randomUUID(), operationId: randomUUID(), expected: null,
    fields: { name, type, description },
  }, () => {}, grant).record;
  let painter, archivist, botanist;
  try {
    painter = make('Leonardo da Vinci', 'Person', 'Florentine painter and inventor. Worked in Florence and Milan.');
    archivist = make('Leonardo da Vinci', 'Person', 'Milanese archivist and witness. Keeper of local correspondence.');
    botanist = make('Botanist', 'Person', 'Already referenced by an authored Mention in this edition.');
    for (let index = 1; index <= 20; index++) {
      make('Leonardo folio ' + String(index).padStart(2, '0'), 'Manuscript',
        'Catalogued leaf of correspondence, prepared for candidate comparison.');
    }
    graph.deliverAudit();
  } finally { graph.close(); }
  const database = new Database(join(cabinet, '.mutable', 'mutable.db'));
  try {
    const alias = database.prepare('INSERT INTO EntityAlias(guid,entityGuid,alias,aliasKey,origin) VALUES (?,?,?,?,?)');
    alias.run(randomUUID(), painter.id, 'the painter', 'the painter', 'imported');
    alias.run(randomUUID(), painter.id, 'Léonard', 'léonard', 'imported');
    alias.run(randomUUID(), archivist.id, 'the archivist', 'the archivist', 'imported');
  } finally { database.close(); }

  const resolver = createResolver({ ...mediaServices(), storage: await localFolder(cabinet) });
  const edition = await resolver.create(filename, { text: prose });
  const peer = await resolver.create('Peer.ink', { text: 'A separate edition reports an unrelated passage for input focus.' });
  const block = edition.first.id;
  const text = edition.editor(edition.first);
  const offset = prose.indexOf('the botanist');
  const mention = edition.semantics.dispatch({
    kind: 'createProperty', owner: { kind: 'block', block },
    type: editionProperties.entityReference, value: botanist.target,
    segments: [{ block, anchor: { kind: 'range', start: text.scalarAt(offset), end: text.scalarAt(offset + 'the botanist'.length) } }],
  }, edition.revision);
  await edition.save();
  await peer.save();
  const fixture = { cabinet, filename, block, owner: edition.owner, peerBlock: peer.first.id,
    painter, archivist, botanist, actor, seedMention: mention.property, seedEntityWrites: 23 };
  edition.close();
  peer.close();
  await writeFile(join(scratch, 'fixture.json'), JSON.stringify(fixture, null, 2));
  return fixture;
}
