/** Canonical interpretations of one Property in one observed saved Document.
 * The Cabinet ledger owns installed attribution, audit and equivalent retries.
 * The host independently verifies the physical source before a new commit.
 *
 * Glossary
 * [Property](../../metamorphosis/ontology/glossary.md#term-property) — persisted authored identity within a Document.
 * [Commit](../../metamorphosis/ontology/glossary.md#term-commit) — installation of interpretation and operation receipt.
 */
import { randomUUID } from 'node:crypto';
import { expected, guid, historicalGuid } from './canonical-ledger.mjs';

/** Prepare a lookup for interpretations of exact saved Property generations.
 * The returned reader shares one indexed statement during its caller's query
 * scope. The caller compares the stored lexical value with the authored file. */
export function prepareReferenceInterpretationLookup(db) {
  const query = db.prepare(`
    -- <site id="reconciliation.find-exact-source" contributes="assertion:AttributedReferenceReconciliation assertion:CrossLanguageArchitecturalTraceability assertion:VerticalArchitecturalRealisationTrace"/>
    SELECT * FROM ReferenceReconciliation
    WHERE documentGuid = ? AND propertyId = ? AND sourceFingerprint = ?
    ORDER BY guid
  `);
  return source => query.all(source.document, source.property, source.fingerprint);
}

/** Install one initial interpretation against a verified saved source. The
 * target revision is checked in the same transaction as the new record. The
 * historical Document and canonical Entity stay outside the mutation set. */
export function confirmReferenceInterpretation(db, ledger, request, { check, verifySource, actor, prior }) {
  const { operationId, source, target, revision } = request;
  guid(operationId);
  historicalGuid(source.document);
  historicalGuid(target);
  expected(revision);
  if (typeof source.property !== 'string' || !source.property || source.property.length > 1024 ||
      typeof source.lexical !== 'string' || !source.lexical || source.lexical.length > 4096 ||
      !/^[a-f0-9]{64}$/.test(source.fingerprint)) throw Error('Invalid historical Property evidence');
  const intent = { op: 'confirm-reference', operationId, source, target, revision, actorGuid: prior?.actorGuid ?? actor?.id };
  const result = ledger.mutate(intent, context => {
    verifySource();
    const original = db.prepare('SELECT deletedUtc FROM Entity WHERE guid = ?').get(source.lexical);
    if (original && !original.deletedUtc)
      throw Error('The authored reference already identifies an available Entity. Edit the annotation to change it.');
    const findCandidate = db.prepare(`
      -- <site id="reconciliation.read-target-revision" contributes="assertion:VerticalArchitecturalRealisationTrace assertion:AttributedReferenceReconciliation"/>
      SELECT revision, deletedUtc FROM Entity WHERE guid = ?;
    `);
    const entity = findCandidate.get(target);
    if (!entity || entity.deletedUtc) throw Error('Candidate Entity is unavailable or retired');
    if (entity.revision !== revision) throw Error('Candidate Entity revision changed. Select the candidate again.');
    if (prepareReferenceInterpretationLookup(db)(source).length)
      throw Error('This saved Property already has an interpretation. Inspect the current evidence.');
    const id = randomUUID();
    const insert = db.prepare(`
      -- <site id="reconciliation.install-attributed-association" contributes="assertion:VerticalArchitecturalRealisationTrace assertion:AttributedReferenceReconciliation"/>
      INSERT INTO ReferenceReconciliation
        (guid, documentGuid, propertyId, lexical, sourceFingerprint, targetGuid, actorGuid, confirmedUtc, operationGuid)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
    `);
    context.change('ReferenceReconciliation', id, () =>
      insert.run(id, source.document, source.property, source.lexical, source.fingerprint, target,
        context.actorGuid, context.now, operationId));
    return { association: db.prepare('SELECT * FROM ReferenceReconciliation WHERE guid = ?').get(id) };
  }, check, actor);
  return { association: result.association, committed: !prior };
}
