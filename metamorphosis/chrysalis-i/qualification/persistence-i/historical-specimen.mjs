/** Copy one historical Entity and its aliases/Actor provenance. The historical
 * database an independent reader opens read-only is sampled in one transaction.
 * The destination is newly migrated and holds only the selected records.
 *
 * Glossary. [Entity](../../../ontology/glossary.md#concept-entity) — a canonical record with a durable source GUID.
 */
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { migrate, validateSchema } from '../../../../src/knowledge-sqlite/schema.mjs';

const [, , sourcePath, destination] = process.argv;
if (!sourcePath || !destination) throw Error('Supply a historical current store and a new disposable destination');
const id = '671ee7e7-ae1b-4a5a-9591-b40203d5108f';
const source = new Database(sourcePath, { readonly: true, fileMustExist: true });
let snapshot;
try {
  snapshot = source.transaction(() => {
    const identity = validateSchema(source, 'mutable').vaultGuid;
    const entity = source.prepare('SELECT * FROM Entity WHERE guid=?').get(id);
    if (!entity || entity.name !== 'Florence') throw Error('Historical Florence specimen unavailable');
    const aliases = source.prepare('SELECT * FROM EntityAlias WHERE entityGuid=?').all(id);
    const actors = [...new Set([entity, ...aliases].flatMap(row => [row.createdByActorGuid, row.lastUpdatedByActorGuid]).filter(Boolean))]
      .map(guid => source.prepare('SELECT * FROM Actor WHERE guid=?').get(guid)).filter(Boolean);
    return { identity, entity, aliases, actors };
  })();
} finally { source.close(); }
const home = path.join(destination, '.mutable');
fs.mkdirSync(destination);
fs.mkdirSync(home);
const copy = new Database(path.join(home, 'mutable.db'));
try {
  migrate(copy, 'mutable', { fresh: true, vaultGuid: snapshot.identity });
  copy.transaction(() => {
    for (const [table, records] of [['Actor', snapshot.actors], ['Entity', [snapshot.entity]], ['EntityAlias', snapshot.aliases]]) {
      for (const record of records) {
        const { id: _localRowId, ...columns } = record;
        const names = Object.keys(columns);
        copy.prepare('INSERT INTO ' + table + '(' + names.join(',') + ') VALUES(' + names.map(() => '?').join(',') + ')')
          .run(...Object.values(columns));
      }
    }
  })();
} finally { copy.close(); }
console.log(JSON.stringify({ originalId: id, originalRevision: snapshot.entity.revision,
  aliasesCopied: snapshot.aliases.length, actorsCopied: snapshot.actors.length,
  scope: 'one historical Entity and its aliases/Actors from a consistent read transaction' }));
