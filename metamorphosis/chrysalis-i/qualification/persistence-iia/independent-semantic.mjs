/** Compare Cabinet inspection with imported records and independently measure
 * queries issued by the host. Run with a path to the original read-only store.
 * Synthetic population growth is confined to a newly created specimen.
 *
 * Glossary
 * [Trait](../../../ontology/glossary.md#concept-trait) — Claim attributing a characteristic to a subject.
 * [Bounded work](../../../ontology/glossary.md#term-bounded-work) — measured work as unrelated material increases.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import Database from 'better-sqlite3';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';
import { extractHistoricalKnowledge, specimens } from './historical-extract.mjs';

const root = realpathSync(mkdtempSync(join(tmpdir(), 'knowledge-independent-semantic-')));
const sample = join(root, 'extract'), file = join(sample, '.mutable', 'mutable.db');

/** Instrument completed SELECT calls issued by the actual SQLite driver. Counts
 * include schema, revision and incidence reads. Replay those exact SQL strings and
 * parameters with a read-only progress handler to measure query VM instruction
 * counts separately. A second SQLite build can choose a different plan. */
function measureInspection(read) {
  const connection = new Database(':memory:');
  const proto = Object.getPrototypeOf(connection.prepare('SELECT 1'));
  connection.close();
  const statements = [];
  const original = { get: proto.get, all: proto.all };
  let result;
  try {
    for (const op of Object.keys(original)) {
      proto[op] = function (...args) {
        const response = original[op].call(this, ...args);
        if (this.database.name === file && this.reader) statements.push({
          sql: this.source, args, rows: op === 'get' ? Number(response !== undefined) : response.length,
        });
        return response;
      };
    }
    result = read();
  } finally { Object.assign(proto, original); }
  // Only read statements captured from this disposable fixture are replayed.
  assert.ok(statements.length, 'Count at least one read on the opened SQLite handle');
  const replay = JSON.parse(execFileSync('python3', ['-c', `
import json,pathlib,sqlite3,sys
data=json.load(sys.stdin)
db=sqlite3.connect(pathlib.Path(data['file']).as_uri()+'?mode=ro',uri=True)
db.execute('SELECT name FROM sqlite_schema').fetchall()
instructions=0
def count():
 global instructions
 instructions+=1
 return 0
db.set_progress_handler(count,1)
for stmt in data['statements']:
 db.execute(stmt['sql'],stmt['args']).fetchall()
print(json.dumps({'sqlite':sqlite3.sqlite_version,'vmInstructions':instructions}))
`], { input: JSON.stringify({ file, statements }), encoding: 'utf8' }));
  return { result, work: { driverSelects: statements.length, driverRows: statements.reduce((n, s) => n + s.rows, 0),
    replaySQLite: replay.sqlite, replayVmInstructions: replay.vmInstructions } };
}

/** Compare the canonical result with the exact authored attribution and its
 * dependency rows. Two additional decoded results preserve a non-Trait Claim
 * and the direction of an independent Relationship. */
function checkHistoricalResults(host, original) {
  const { result: trait, work: exact } = measureInspection(
    () => host.inspect('claims', original.originalAnnotation.lexicalValue, 'codex/trait-reference'),
  );
  assert.equal(trait.status, 'resolved'); assert.equal(trait.complete, true);
  const record = trait.record;
  assert.equal(record.cabinet, original.cabinet);
  assert.equal(record.id, specimens.trait);
  assert.equal(record.type, 'Trait'); assert.equal(record.expression, 'unfortunate');
  assert.ok(record.attributes.legacyImport.importRun);
  assert.equal(record.evidence[0].authoredPropertyId, original.originalAnnotation.id);
  assert.equal(record.evidence[0].sourceContentHash.length, 64);
  const subject = record.participants.find(row => row.role === 'Subject');
  const characteristic = record.qualifiers.find(row => row.role === 'type-of');
  assert.equal(subject.name, 'The country round Prato');
  assert.equal(characteristic.name, 'unfortunate');
  assert.equal(characteristic.target.id, '6f55ecdb-e1a9-4dc7-b881-9d801c65c924');
  const time = record.qualifiers.find(row => row.role === 'at-time').time;
  assert.deepEqual([time.startYear, time.startMonth, time.startDay, time.startHour], [1471, 5, 27, null]);
  const event = host.inspect('claims', specimens.event, 'codex/claim-reference');
  assert.equal(event.status, 'resolved'); assert.equal(event.record.type, 'Event');
  assert.deepEqual(event.record.participants.map(row => row.role), ['With', 'With', 'Subject', 'Object']);
  assert.equal(host.inspect('claims', specimens.event, 'codex/trait-reference').status, 'unqualified');
  const edge = host.inspect('relationships', specimens.relationship);
  assert.equal(edge.status, 'resolved'); assert.equal(edge.record.type, 'dominant-in');
  assert.deepEqual(edge.record.endpoints.map(row => [row.role, row.target.id]), [
    ['source', '5d9cbd12-a35b-4b1c-9130-36c6786145b2'], ['target', '11f07073-6d01-42de-891e-b8fe2d5d613f'],
  ]);
  const endpointIds = edge.record.endpoints.map(row => row.target.id);
  assert.deepEqual(host.resolve(endpointIds).map(row => row.id), endpointIds);
  return { exact, records: {
    trait: { id: record.id, revision: record.revision, expression: record.expression, subject, characteristic,
      time: { year: time.startYear, month: time.startMonth, day: time.startDay, precision: time.precision },
      attribution: record.attribution, evidence: record.evidence.map(row => row.guid) },
    event: { id: event.record.id, expression: event.record.expression, roles: event.record.participants.map(row => row.role) },
    relationship: { id: edge.record.id, type: edge.record.type, endpoints: edge.record.endpoints },
  } };
}

try {
  const original = extractHistoricalKnowledge(process.argv[2], sample);
  const evidence = { exact: [], firstPage: [], sparseFilter: [] };
  let records;
  for (const additional of [0, 4096]) {
    if (additional) {
      const disposable = new Database(file);
      try {
        const insert = disposable.prepare('INSERT INTO Claim(guid,typename,expression) VALUES (?,?,?)');
        disposable.transaction(() => {
          for (let i = 0; i < additional; i++) insert.run(randomUUID(), 'Synthetic', 'unrelated population');
        })();
      } finally { disposable.close(); }
    }
    const host = openCabinetKnowledge(sample);
    try {
      const before = host.inspect('claims', specimens.trait);
      const historical = checkHistoricalResults(host, original);
      records = historical.records;
      const page = measureInspection(() => host.search({ limit: 1 }, 'claims'));
      assert.equal(page.result.rows.length, 1); assert.equal(page.result.hasMore, true);
      const sparse = measureInspection(() => host.search({ limit: 1, term: 'absent search term' }, 'claims'));
      assert.equal(sparse.result.rows.length, 0);
      const after = host.inspect('claims', specimens.trait);
      assert.deepEqual(after, before);
      evidence.exact.push({ additional, ...historical.exact });
      evidence.firstPage.push({ additional, ...page.work });
      evidence.sparseFilter.push({ additional, ...sparse.work });
    } finally { host.close(); }
  }
  for (const work of [evidence.exact, evidence.firstPage]) {
    assert.equal(work[0].driverSelects, work[1].driverSelects);
    assert.equal(work[0].driverRows, work[1].driverRows);
    assert.equal(work[0].replayVmInstructions, work[1].replayVmInstructions);
  }

  // Fault controls run after the historical results were recorded. Distinct,
  // synthetic interventions qualify retirement, ambiguity and bounded coverage.
  const disposable = new Database(file);
  try {
    const trait = disposable.prepare('SELECT attributes FROM Claim WHERE guid=?').get(specimens.trait);
    const attributes = JSON.parse(trait.attributes);
    attributes.legacyImport.sourceRecords.push(attributes.legacyImport.sourceRecords[0]);
    const duplicateBinding = JSON.stringify(attributes);
    disposable.prepare('UPDATE Claim SET attributes=? WHERE guid=?').run(duplicateBinding, specimens.trait);
    disposable.prepare("UPDATE Entity SET deletedUtc='2026-12-11' WHERE guid=?").run(records.trait.subject.target.id);
    const insert = disposable.prepare('INSERT INTO ClaimParticipant(guid,claimGuid,entityGuid,role,ordinal) VALUES (?,?,?,?,?)');
    disposable.transaction(() => {
      for (let ordinal = 2; ordinal < 103; ordinal++) insert.run(randomUUID(), specimens.trait, records.trait.subject.target.id, 'Synthetic', ordinal);
    })();
  } finally { disposable.close(); }
  const host = openCabinetKnowledge(sample);
  try {
    assert.equal(host.inspect('claims', specimens.trait, 'codex/trait-reference').status, 'ambiguous');
    const inspection = host.inspect('claims', specimens.trait);
    assert.equal(inspection.complete, false);
    assert.equal(inspection.record.participants.length, 100);
    assert.equal(inspection.record.participants.find(row => row.role === 'Subject').status, 'retired');
    assert.equal(host.inspect('claims', randomUUID()).status, 'missing');
  } finally { host.close(); }
  // Print compact detached results; the extract holds all original attributes.
  for (const endpoint of [records.trait.subject, records.trait.characteristic]) delete endpoint.incidence;
  console.log(JSON.stringify({ records, work: evidence,
    syntheticControls: ['ambiguous import binding', 'retired subject', 'missing Claim', '103 participants truncated to 100 with complete=false'] }, null, 2));
} finally { rmSync(root, { recursive: true, force: true }); }
