/** Sample existing identifier formats from immutable SQL read snapshots.
 * Glossary. [Cabinet](../../../ontology/glossary.md#concept-cabinet) — database authority supplying historical records.
 */
import Database from 'better-sqlite3';

const filename = process.argv[2];
if (!filename) throw Error('Supply the historical current database');
const database = new Database(filename, { readonly: true, fileMustExist: true });
const modern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
try {
  const sample = database.transaction(() => ['Entity', 'Claim', 'Relationship', 'Actor'].map(table => {
    const ids = new Set(['ASC', 'DESC'].flatMap(direction =>
      database.prepare(`SELECT guid FROM ${table} ORDER BY guid ${direction} LIMIT 256`).pluck().all()));
    return { table, sampled: ids.size,
      nonV4Uuid: [...ids].filter(value => uuid.test(value) && !modern.test(value)).length,
      otherFormats: [...ids].filter(value => !uuid.test(value)).length };
  })).deferred();
  console.log(JSON.stringify({ scope: 'first and last 256 GUIDs by indexed lexical order per table', sample }, null, 2));
} finally { database.close(); }
