/** Differential witness for Entity search admission across real native publication.
 * Glossary: [Cabinet](../../ontology/glossary.md#concept-cabinet),
 * [revision](../../ontology/glossary.md#term-revision) — owner observation basis.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import Database from 'better-sqlite3';
import { randomUUID } from 'node:crypto';
import { migrate } from '../../../src/knowledge-sqlite/schema.mjs';
import { canonicalEntityPage } from '../../../src/knowledge-sqlite/cardex-query.mjs';
import { sqlRevision } from '../../../src/knowledge-sqlite/reconcile.mjs';
import { prepareNativeDocumentDelta } from '../host/native-index-projection.mjs';
import { commitNativeDocumentDelta } from '../../../src/knowledge-sqlite/native-block-index.mjs';
import { newDocument } from '../application/profile.mts';
import { mediaServices } from '../media/convert.mjs';

test('native index publication does not invalidate an unchanged canonical Entity observation', () => {
  const db = new Database(':memory:');
  try {
    const { vaultGuid: cabinet } = migrate(db, 'mutable', { fresh: true });
    const request = { connection: 'witness', term: 'unmatched author', field: 'name-or-alias', match: 'contains', sort: 'name', limit: 10 };
    const page = canonicalEntityPage(db, request);
    assert.equal(page.total, 0);
    const prior = sqlRevision(db);
    const image = newDocument(randomUUID(), 'Unrelated native saved wording');
    const plan = prepareNativeDocumentDelta(db, { image, key: 'Other.ink', token: 'generation-1', cabinet }, mediaServices().registry);
    commitNativeDocumentDelta(db, plan, () => {});
    assert.equal(db.prepare('SELECT generation FROM NativeStandoffSource').get().generation, 'generation-1');
    assert.notEqual(sqlRevision(db), prior);
    console.log(JSON.stringify({ beforeDatabase: prior, afterDatabase: sqlRevision(db), actualNativeGeneration: 'generation-1' }));
    const admitted = canonicalEntityPage(db, { ...request, limit: 100, rankOnly: true, members: [], consistency: page.consistency });
    assert.equal(admitted.consistency, page.consistency);
    assert.equal(admitted.total, 0);
  } finally { db.close(); }
});
