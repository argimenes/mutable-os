/** Qualify exact historical identities on a private disposable copy of the audited
 * SQLite graph. The read-only connection supplies an online backup. No exported
 * graph rows, names from the private source or Cabinet credentials are emitted.
 *
 * Glossary
 * [Claim](../../../ontology/glossary.md#concept-claim) — statement with separately identified roles.
 * [Relationship](../../../ontology/glossary.md#concept-relationship) — identified directional association.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import { openCabinetKnowledge } from '../../host/cabinet-knowledge.mjs';

const input = process.argv[2];
if (!input) throw Error('Pass the database path of the disposable audit Cabinet.');
const root = await mkdtemp(path.join(tmpdir(), 'semantic-realignment-historical-'));
const marker = path.join(root, '.mutable');
const copy = path.join(marker, 'mutable.db');
const digest = async file => createHash('sha256').update(await readFile(file)).digest('hex');
const before = await digest(input);
try {
  await mkdir(marker);
  const source = new Database(input, { readonly: true });
  try { await source.backup(copy); } finally { source.close(); }
  const store = openCabinetKnowledge(root);
  try {
    const cases = [
      ['52b3f0ab-f516-4fa3-bc62-6673565236ed', 'codex/claim-reference',
        ['AccordingTo', 'From', 'Object', 'Subject', 'To']],
      ['8b9429e0-639a-44af-8ea5-80ac47058529', 'codex/trait-reference', ['AccordingTo', 'Subject']],
      ['c7153db2-a3fc-4596-866d-7dee2f9c090a', 'codex/trait-reference', ['AccordingTo', 'Subject']],
      ['c35bd8ce-c5dd-4fc0-8024-2884818101b7', 'codex/trait-reference', ['AccordingTo', 'Subject']],
    ];
    const roles = [];
    const speakers = [];
    for (const [id, convention, expected] of cases) {
      const result = store.inspect('claims', id, convention);
      assert.equal(result.status, 'resolved', id);
      const record = result.record;
      assert.deepEqual(record.participants.map(incidence => incidence.role).sort(), expected, id);
      const subject = record.participants.find(row => row.role === 'Subject');
      const qualifier = record.qualifiers.find(row => row.role === 'type-of');
      assert.ok(qualifier, id);
      const page = store.inquireClaims({
        cabinet: store.cabinet, limit: 100,
        participants: [{ role: 'Subject', entity: subject.target }],
        qualifiers: [{ role: 'type-of', entity: qualifier.target }],
      });
      assert.ok(page.rows.some(row => row.id === id), id);
      roles.push({ id, participantRoles: expected, matchesConjunction: true });
      speakers.push(record.participants.find(row => row.role === 'AccordingTo').target.id);
    }
    assert.notEqual(speakers[2], speakers[3]);
    const association = '5f38040c-5607-447b-af2b-ef62db6cc9bc';
    const exposed = store.inspect('relationships', association, 'codex/meta-relation-reference');
    assert.equal(exposed.status, 'resolved');
    assert.equal(exposed.record.target.namespace, 'mutable/imported-meta-relation@1');
    assert.deepEqual(exposed.record.endpoints.map(row => row.role), ['dominant', 'subordinate']);
    assert.equal(store.inspect('relationships', association).status, 'missing');
    assert.equal(store.inspect('relationships', '671ee7e7-ae1b-4a5a-9591-b40203d5108f',
      'codex/meta-relation-reference').status, 'unqualified');
    const after = await digest(input);
    assert.equal(after, before);
    console.log(JSON.stringify({ sourceDatabaseSha256: before, unchanged: true, claims: roles,
      separateSavonarolaSpeakers: true, association: { id: association, roles: exposed.record.endpoints.map(row => row.role),
        doesNotResolveAsCanonicalRelationship: true, ordinaryEntityRejected: true } }, null, 2));
  } finally { store.close(); }
} finally {
  await rm(root, { recursive: true, force: true });
}
