/** Creates an isolated native Cabinet for authorial review of IMP-I-008.
 * Existing user files and identity are untouched. Imported aliases are fixture data.
 * Glossary: [Cabinet](../../ontology/glossary.md#concept-cabinet),
 * [Entity](../../ontology/glossary.md#concept-entity).
 */
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { openCabinetKnowledge } from '../../chrysalis-i/host/cabinet-knowledge.mjs';
import { createLocalIdentity } from '../../chrysalis-i/host/local-identity.mjs';
import { localFolder } from '../../chrysalis-i/host/folder.mjs';
import { createResolver } from '../../chrysalis-i/application/index.mjs';
import { mediaServices } from '../../chrysalis-i/media/convert.mjs';

const Database = createRequire(new URL('../../chrysalis-i/package.json', import.meta.url))('better-sqlite3');
const scratch = await mkdtemp(join(tmpdir(), 'inline-entity-authorial-'));
const folder = join(scratch, 'Cabinet');
const settings = join(scratch, 'Settings');
await mkdir(join(folder, '.mutable'), { recursive: true });
const identity = await createLocalIdentity(await localFolder(settings));
const profile = await identity.request({ op: 'identity-create', name: 'Authorial Play', actorName: 'Authorial Play' });
const { participation } = await identity.request({ op: 'identity-select', profileId: profile.profiles[0].id });
const actor = identity.captureWrite(participation, participation).actor;
const graph = openCabinetKnowledge(folder);
const grant = { actor, check() {}, checkOrigin() {} };
/** Seed a canonical Entity through its Graph owner and return its stored record. */
function createEntity(name, description) {
  return graph.write({ id: randomUUID(), operationId: randomUUID(), expected: null,
    fields: { name, type: 'Person', description } }, () => {}, grant).record;
}
const painter = createEntity('Leonardo', 'Florentine painter and inventor');
const collector = createEntity('Isabella', 'Collector of Renaissance art');
graph.deliverAudit();
graph.close();
identity.close();
const db = new Database(join(folder, '.mutable', 'mutable.db'));
try {
  const alias = db.prepare('INSERT INTO EntityAlias(guid,entityGuid,alias,aliasKey,origin) VALUES (?,?,?,?,?)');
  alias.run(randomUUID(), painter.id, 'the painter', 'the painter', 'imported');
  alias.run(randomUUID(), collector.id, 'the collector', 'the collector', 'imported');
} finally { db.close(); }
const repository = createResolver({ ...mediaServices(), storage: await localFolder(folder) });
const inquiry = await repository.create('Inquiry.ink', { text: 'Correspondence\n\nThe witness describes the painter. A later letter names the painter again.\nThe curator spoke to the collector and the donor.\nA fresh note credits the recipient. Leonardo is mentioned nearby.\nCafe\u0301 noir concludes the letter.' });
await inquiry.save();
inquiry.close();
await writeFile(join(scratch, 'specimen.json'), JSON.stringify({ folder, settings, painter: painter.target,
  collector: collector.target, executable: process.env.IEL_EXECUTABLE ?? null }, null, 2));
console.log(JSON.stringify({ scratch, folder, settings }));
