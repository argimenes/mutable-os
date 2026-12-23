/** Isolated, in-memory design probe using the installed Cabinet SQLite engine
 * and stock canonical reader. Proposed SQL is exercised as a standalone
 * expression. No product change, persistent Cabinet or qualification claim.
 * Glossary: ../../../ontology/glossary.md#concept-entity, #term-revision.
 */
import Database from 'better-sqlite3';
import { canonicalEntityPage } from '../../../../src/knowledge-sqlite/cardex-query.mjs';

const db = new Database(':memory:');
db.exec(`CREATE TABLE Entity(guid TEXT PRIMARY KEY, name TEXT, nameKey TEXT,
  typename TEXT, revision INTEGER DEFAULT 0, description TEXT, createdUtc TEXT, deletedUtc TEXT);
  CREATE INDEX IX_Entity_Name ON Entity(nameKey);
  CREATE INDEX IX_Entity_Created ON Entity(createdUtc);
  CREATE TABLE EntityAlias(guid TEXT, entityGuid TEXT, origin TEXT, alias TEXT, aliasKey TEXT);`);
const examples = [
  ['a', 'same', '2024-01-01T00:00:00.000Z'],
  ['b', 'same', '2024-01-01T00:00:00.000Z'],
  ['c', 'alpha', '2025-01-01T00:00:00.000Z'],
  ['d', 'last', null],
  ['e', 'last', '2024-01-01T24:00:00.000Z'],
  ['f', 'last', '2023-02-29T00:00:00.000Z'],
  ['g', 'last', '2024-02-29T00:00:00.000Z'],
  ['h', 'last', '2024-01-01T00:00:00Z'],
  ['i', 'last', '2024-01-01T00:00:00.000+00:00'],
  ['j', '\uE000', '2024-02-30T00:00:00.000Z'],
  ['k', '\u{10000}', '0000-01-01T00:00:00.000Z'],
];
const insert = db.prepare('INSERT INTO Entity(guid,name,nameKey,createdUtc) VALUES(?,?,?,?)');
for (const [id, name, stamp] of examples) insert.run(id, name, name, stamp);
const request = { term: 'same', field: 'name', match: 'exact', sort: 'name', limit: 20, connection: 'design-probe' };
const stock = canonicalEntityPage(db, request);
const ignoredDirection = canonicalEntityPage(db, { ...request, term: '', direction: 'desc' });
let stockDate;
try { canonicalEntityPage(db, { ...request, sort: 'created' }); } catch (error) { stockDate = error.message; }
const historic = "CASE WHEN strftime('%Y-%m-%dT%H:%M:%fZ',e.createdUtc)=e.createdUtc THEN e.createdUtc END";
const proposed = "CASE WHEN typeof(e.createdUtc)='text' AND length(e.createdUtc)=24 AND substr(e.createdUtc,12,2) BETWEEN '00' AND '23' AND strftime('%Y-%m-%dT%H:%M:%fZ',e.createdUtc)=e.createdUtc COLLATE BINARY THEN e.createdUtc END";
const values = db.prepare(`SELECT guid,createdUtc,${historic} AS historic,${proposed} AS proposed FROM Entity e ORDER BY guid`).all();
const orders = {};
const plans = {};
for (const direction of ['ASC', 'DESC']) {
  const dateOrder = `(addedUtc IS NULL) ASC, addedUtc COLLATE BINARY ${direction}, e.guid COLLATE BINARY ASC`;
  const select = `SELECT e.guid,${proposed} AS addedUtc FROM Entity e WHERE e.deletedUtc IS NULL ORDER BY ${dateOrder}`;
  orders[direction] = db.prepare(select).all().map(row => row.guid);
  orders['name' + direction] = db.prepare(`SELECT e.guid FROM Entity e ORDER BY e.nameKey COLLATE BINARY ${direction}, e.guid COLLATE BINARY ASC`).all().map(row => row.guid);
  plans['cabinet' + direction] = db.prepare('EXPLAIN QUERY PLAN ' + select + ' LIMIT 20').all();
  plans['members' + direction] = db.prepare(`EXPLAIN QUERY PLAN SELECT e.guid,${proposed} AS addedUtc FROM json_each(?) m CROSS JOIN Entity e ON e.guid=m.value WHERE e.deletedUtc IS NULL ORDER BY ${dateOrder}`).all(JSON.stringify(['a','c','d']));
}
console.log(JSON.stringify({ sqlite: db.prepare('SELECT sqlite_version() AS version').get().version,
  baseline: { stock: stock.rows.map(row => row.id), directionIgnored: ignoredDirection.rows.map(row => row.id), date: stockDate },
  values, orders, plans }, null, 2));
db.close();
