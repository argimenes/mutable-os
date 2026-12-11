/** Build a disposable reader specimen from original imported records. The source
 * handle is read-only. All dependent rows are selected in the same SQLite read
 * transaction. Local integer row IDs are meaningful only within their own database.
 *
 * Glossary
 * [Claim](../../../ontology/glossary.md#concept-claim) — an identified attribution with ordered participants and qualifiers.
 * [Trait](../../../ontology/glossary.md#concept-trait) — a Claim whose characteristic is an identified Concept.
 * [Cabinet](../../../ontology/glossary.md#concept-cabinet) — owner of the source namespace qualified by the database identity.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import Database from 'better-sqlite3';
import { migrate, validateSchema } from '../../../../src/knowledge-sqlite/schema.mjs';

export const specimens = Object.freeze({
  /** Event Claim with Subject, Object and two With participants. */
  event: 'c7a21d85-e92b-4867-8ca9-7697f56ba4ee',
  /** Trait Claim explicitly targeted by a genuine authored diary annotation. */
  trait: '0049d422-cc5f-4528-bc61-a6dc38d5fc4b',
  /** The directed dominant-in edge sharing the Trait’s AccordingTo participant. */
  relationship: 'a9e36c7f-b87a-4d28-b9e1-ea5e97e7c1ad',
  /** Entity used by Persistence I to qualify historical identity continuity. */
  florence: '671ee7e7-ae1b-4a5a-9591-b40203d5108f',
});

/** Read the rows required for these two Claims and one edge. Keep all children
 * and all canonical participant, qualifier, endpoint, time, alias and actor rows.
 * Resource and Block identities in evidence remain external authored references. */
function readSpecimenRows(db) {
  const identity = validateSchema(db, 'mutable').vaultGuid;
  const readClaims = table => db.prepare(
    'SELECT * FROM ' + table + ' WHERE claimGuid IN (?,?) ORDER BY id',
  ).all(specimens.event, specimens.trait);
  const claim = db.prepare('SELECT * FROM Claim WHERE guid IN (?,?) ORDER BY id').all(specimens.event, specimens.trait);
  const participants = readClaims('ClaimParticipant'), qualifiers = readClaims('ClaimQualifier');
  const evidence = readClaims('ClaimEvidence');
  const edge = db.prepare('SELECT * FROM Relationship WHERE guid=?').get(specimens.relationship);
  assert.equal(claim.length, 2);
  assert.ok(edge);
  const entityIds = [...new Set([
    ...participants.map(row => row.entityGuid), ...qualifiers.map(row => row.entityGuid),
    edge.sourceEntityGuid, edge.targetEntityGuid, specimens.florence,
  ])];
  const placeholders = entityIds.map(() => '?').join(',');
  const readEntityRows = (table, column) => db.prepare(
    'SELECT * FROM ' + table + ' WHERE ' + column + ' IN (' + placeholders + ') ORDER BY id',
  ).all(...entityIds);
  const rows = {
    Actor: [], Entity: readEntityRows('Entity', 'guid'),
    EntityAlias: readEntityRows('EntityAlias', 'entityGuid'), Time: readEntityRows('Time', 'entityGuid'),
    Claim: claim, ClaimParticipant: participants, ClaimQualifier: qualifiers,
    ClaimEvidence: evidence, Relationship: [edge],
  };
  assert.equal(rows.Entity.length, entityIds.length);
  const actorIds = new Set(Object.values(rows).flatMap(list => list.flatMap(
    row => [row.createdByActorGuid, row.lastUpdatedByActorGuid].filter(Boolean),
  )));
  const unresolvedActors = [];
  for (const id of actorIds) {
    const record = db.prepare('SELECT * FROM Actor WHERE guid=?').get(id);
    if (record) rows.Actor.push(record);
    else unresolvedActors.push(id);
  }
  return { identity, rows, unresolvedActors };
}

/** Create a fresh sample containing unchanged logical rows, their provenance
 * and exact foreign keys. The destination must be new. Its missing audit store
 * distinguishes this inspection fixture from a writable database recovery point. */
export function extractHistoricalKnowledge(sourcePath, destination) {
  const source = new Database(sourcePath, { readonly: true, fileMustExist: true });
  let snapshot;
  try { snapshot = source.transaction(() => readSpecimenRows(source))(); }
  finally { source.close(); }
  const { rows, identity, unresolvedActors } = snapshot;
  const home = path.join(destination, '.mutable');
  fs.mkdirSync(destination);
  fs.mkdirSync(home);
  const copy = new Database(path.join(home, 'mutable.db'));
  try {
    migrate(copy, 'mutable', { fresh: true, vaultGuid: identity });
    copy.pragma('foreign_keys = ON');
    copy.transaction(() => {
      for (const [table, records] of Object.entries(rows)) {
        for (const record of records) {
          const { id: _sourceRowId, ...fields } = record;
          const columns = Object.keys(fields);
          copy.prepare('INSERT INTO ' + table + '(' + columns.join(',') + ') VALUES (' +
            columns.map(() => '?').join(',') + ')').run(...Object.values(fields));
        }
      }
    })();
    assert.deepEqual(copy.pragma('foreign_key_check'), []);
  } finally { copy.close(); }

  // Verify the archived source bytes separately, since native files and SQL rows
  // have separate consistency boundaries. Only the digest-matching original
  // annotation is used for the scholarly inspection witness.
  const evidence = rows.ClaimEvidence.find(row => row.claimGuid === specimens.trait);
  const provenance = JSON.parse(evidence.attributes).legacyImport;
  const bytes = fs.readFileSync(path.join(path.dirname(sourcePath), 'imports', provenance.snapshot, 'source', provenance.sourceFile));
  const digest = createHash('sha256').update(bytes).digest('hex');
  assert.equal(digest, provenance.sourceHash);
  const document = JSON.parse(bytes);
  const block = document.children.find(child => child.id === evidence.blockGuid);
  const property = block.standoffProperties.find(prop => prop.id === evidence.authoredPropertyId);
  assert.equal(property.type, 'codex/trait-reference');
  assert.equal(property.value, specimens.trait);
  assert.equal(Array.from(block.text).slice(property.start, property.end + 1).join(''), evidence.excerpt);
  return {
    cabinet: identity, sourceRead: 'single read-only SQLite transaction',
    extracted: Object.fromEntries(Object.entries(rows).map(([table, records]) => [table, records.length])),
    unresolvedActors, externalAuthoredResources: [...new Set(rows.ClaimEvidence.map(row => row.resourceGuid))],
    ids: specimens, originalAnnotation: { file: provenance.sourceFile, sha256: digest,
      resource: document.id, block: block.id, id: property.id, type: property.type, lexicalValue: property.value,
      inclusiveScalarStart: property.start, inclusiveScalarEnd: property.end, excerpt: evidence.excerpt },
  };
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const [, , source, destination] = process.argv;
  if (!source || !destination) throw Error('Supply a read-only historical store and a new disposable directory');
  console.log(JSON.stringify(extractHistoricalKnowledge(source, destination), null, 2));
}
