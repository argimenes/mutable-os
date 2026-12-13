/** Cabinet-owned enrolments and outgoing relations. The host supplies verified
 * saved observations. Only those replace derived membership. The existing
 * ledger owns attributed Graph mutations and their equivalent receipts.
 *
 * Glossary
 * [Standoff Property](../../metamorphosis/ontology/glossary.md#concept-standoff-property) — an identified authored mark.
 * [Revision](../../metamorphosis/ontology/glossary.md#term-revision) — row version guarding a selected relation edit.
 */
import { randomUUID } from 'node:crypto';
import { expected, guid, historicalGuid } from './canonical-ledger.mjs';
import { sqlRevision } from './reconcile.mjs';

/** Admit the durable Document/Property pair. The file key, offsets and text
 * generation have no part in the uniqueness constraint. */
function requireSourceIdentity(document, property) {
  historicalGuid(document);
  if (typeof property !== 'string' || !property || property.length > 512)
    throw Error('Choose an exact persisted Property ID');
}

const markById = (db, id) => db.prepare('SELECT * FROM CardexStandoffMark WHERE guid=?').get(guid(id));

/** Replace one reconstructable observation after the host verifies its source.
 * A native withdrawal writes an observation with no authored target membership. */
function installObservation(db, id, observation) {
  db.prepare(`
    INSERT INTO CardexStandoffWitness(markGuid,fileKey,sourceFingerprint,observed,authoredEntityGuid)
    VALUES (?,?,?,?,?) ON CONFLICT(markGuid) DO UPDATE SET fileKey=excluded.fileKey,
      sourceFingerprint=excluded.sourceFingerprint, observed=excluded.observed, authoredEntityGuid=excluded.authoredEntityGuid
    WHERE fileKey!=excluded.fileKey OR sourceFingerprint!=excluded.sourceFingerprint OR
      observed!=excluded.observed OR authoredEntityGuid IS NOT excluded.authoredEntityGuid
  `).run(id, observation.key, observation.token, observation.status, observation.entity ?? null);
}

/** Read one enrolled mark and its first 32 outgoing relations, or one bounded
 * inverse page. Inverse pages use mark UUID order and an owner revision token.
 * Saved results describe observations and confer no current navigation right. */
/* <site id="cardex-standoff.read-enrolled-scope" contributes="assertion:CardexStandoffInverseInquiry"/> */
export function readCardexStandoff(db, request) {
  return db.transaction(() => {
    if (request.kind === 'inverse') {
      const { mode, target, after, revision } = request;
      const limit = request.limit ?? 12;
      historicalGuid(target.id);
      if ((mode !== 'authored-target' && mode !== 'enrichment-target') ||
          !['entities', 'claims'].includes(target.family) || !Number.isInteger(limit) || limit < 1 || limit > 32)
        throw Error('Choose an admitted inverse Standoff query');
      if (after !== undefined) guid(after);
      const current = sqlRevision(db);
      if (revision !== undefined && revision !== current)
        return { status: 'stale', coverage: 'enrolled-only', rows: [] };
      const rows = mode === 'authored-target'
        ? target.family === 'claims' ? [] : db.prepare(`
            SELECT markGuid AS id, fileKey AS label, observed FROM CardexStandoffWitness
            WHERE authoredEntityGuid=? AND markGuid>? ORDER BY markGuid LIMIT ?
          `).all(target.id, after ?? '', limit + 1)
        : db.prepare(`
            SELECT selected.markGuid AS id, w.fileKey AS label, w.observed FROM (
              SELECT DISTINCT markGuid FROM CardexStandoffRelation
              WHERE ${target.family === 'claims' ? 'targetClaimGuid' : 'targetEntityGuid'}=? AND markGuid>?
              ORDER BY markGuid LIMIT ?
            ) selected JOIN CardexStandoffWitness w ON w.markGuid=selected.markGuid ORDER BY selected.markGuid
          `).all(target.id, after ?? '', limit + 1);
      const page = rows.slice(0, limit);
      return { status: 'available', coverage: 'enrolled-only', rows: page, revision: current,
        ...(rows.length > limit && { next: page.at(-1).id }) };
    }
    let mark;
    if (request.kind === 'source') {
      requireSourceIdentity(request.document, request.property);
      mark = db.prepare('SELECT * FROM CardexStandoffMark WHERE documentGuid=? AND propertyId=?')
        .get(request.document, request.property);
    } else if (request.kind === 'record') mark = markById(db, request.id);
    else throw Error('Unknown Standoff inspection');
    if (!mark) return null;
    const source = db.prepare(`
      SELECT m.documentGuid AS document,m.propertyId AS property,w.fileKey AS key,
        w.sourceFingerprint AS generation,w.observed,w.authoredEntityGuid AS authoredEntity
      FROM CardexStandoffMark m JOIN CardexStandoffWitness w ON w.markGuid=m.guid WHERE m.guid=?
    `).get(mark.guid);
    const associations = db.prepare(`
      SELECT r.guid AS id,r.role,r.revision,r.createdByActorGuid,r.lastUpdatedByActorGuid,
        iif(r.targetClaimGuid IS NULL,'entities','claims') AS family,
        coalesce(r.targetClaimGuid,r.targetEntityGuid) AS targetId,
        coalesce(c.expression,e.name,r.targetClaimGuid,r.targetEntityGuid) AS label
      FROM CardexStandoffRelation r LEFT JOIN Claim c ON c.guid=r.targetClaimGuid
        LEFT JOIN Entity e ON e.guid=r.targetEntityGuid
      WHERE r.markGuid=? ORDER BY r.guid LIMIT 33
    `).all(mark.guid);
    return { id: mark.guid, createdByActorGuid: mark.createdByActorGuid, source,
      associations: associations.slice(0, 32), associationsComplete: associations.length < 33 };
  }).deferred();
}

/** Install an independent outgoing relation, or mutate just the selected
 * relation under its own row revision. Targets are existing canonical rows. */
function changeOutgoingRelation(db, context, request) {
  const mark = markById(db, request.markId);
  if (!mark) throw Error('Enrolled Standoff mark unavailable');
  const { associationId, target, role } = request;
  let prior;
  if (associationId !== undefined) {
    prior = db.prepare('SELECT revision FROM CardexStandoffRelation WHERE guid=? AND markGuid=?')
      .get(guid(associationId), mark.guid);
    if (!prior || prior.revision !== expected(request.expected))
      throw Error('Standoff relation revision changed');
  } else if (request.expected !== null || request.kind === 'withdraw') {
    throw Error('Choose the current Standoff relation');
  }
  const id = associationId ?? randomUUID();
  if (request.kind === 'withdraw') {
    context.change('CardexStandoffRelation', id, () =>
      db.prepare('DELETE FROM CardexStandoffRelation WHERE guid=? AND markGuid=?').run(id, mark.guid));
    return { id };
  }
  if (request.kind !== 'associate' || typeof role !== 'string' || !role.trim() ||
      role !== role.trim() || role.length > 80 || !['claims', 'entities'].includes(target?.family))
    throw Error('Choose an exact enrichment target and role');
  const targetId = historicalGuid(target.id);
  const entity = target.family === 'entities' ? targetId : null;
  const claim = target.family === 'claims' ? targetId : null;
  const available = entity
    ? db.prepare('SELECT guid FROM Entity WHERE guid=? AND deletedUtc IS NULL').get(entity)
    : db.prepare('SELECT guid FROM Claim WHERE guid=?').get(claim);
  if (!available) throw Error('Enrichment target unavailable or retired');
  context.change('CardexStandoffRelation', id, () => {
    if (prior) {
      db.prepare(`UPDATE CardexStandoffRelation SET role=?,targetEntityGuid=?,targetClaimGuid=?,
        revision=revision+1,lastUpdatedByActorGuid=?,modifiedUtc=? WHERE guid=? AND markGuid=?`)
        .run(role, entity, claim, context.actorGuid, context.now, id, mark.guid);
    } else {
      db.prepare(`INSERT INTO CardexStandoffRelation
        (guid,markGuid,role,targetEntityGuid,targetClaimGuid,createdByActorGuid,createdUtc,lastUpdatedByActorGuid,modifiedUtc)
        VALUES (?,?,?,?,?,?,?,?,?)`).run(id, mark.guid, role, entity, claim, context.actorGuid, context.now, context.actorGuid, context.now);
    }
  });
  return { id };
}

/** Route explicit enrolment and relation commands through the Cabinet ledger.
 * The host check fences the caller and its acknowledged source. A replay uses
 * the original logical receipt and does not adopt newly observed content. */
/* <site id="cardex-standoff.commit-independent-knowledge" contributes="assertion:CardexStandoffDualIdentity assertion:CardexStandoffEnrichmentAuthority"/> */
export function commitCardexStandoff(db, ledger, request, admission) {
  const { check, actor, observation } = admission;
  const result = ledger.mutate(request, context => {
    if (request.kind !== 'enrol') return changeOutgoingRelation(db, context, request);
    const { document, property } = request;
    requireSourceIdentity(document, property);
    if (observation?.status !== 'verified-saved') throw Error('Selected authored Entity reference is unavailable');
    const existing = db.prepare('SELECT guid FROM CardexStandoffMark WHERE documentGuid=? AND propertyId=?')
      .get(document, property);
    if (existing) return { id: existing.guid };
    const id = randomUUID();
    context.change('CardexStandoffMark', id, () =>
      db.prepare('INSERT INTO CardexStandoffMark VALUES (?,?,?,?,?)')
        .run(id, document, property, context.actorGuid, context.now));
    installObservation(db, id, observation);
    return { id };
  }, check, actor);
  return { id: result.id };
}

/** Install an independently verified saved projection. Refusal leaves the last
 * observation and every independent Graph row intact. */
/* <site id="cardex-standoff.refresh-derived-membership" contributes="assertion:CardexStandoffWitnessMaintenance"/> */
export function refreshCardexStandoff(db, id, source, check) {
  return db.transaction(() => {
    check();
    const mark = markById(db, id);
    if (!mark || mark.documentGuid !== source.document || mark.propertyId !== source.property)
      throw Error('Enrolled Standoff source changed');
    installObservation(db, id, source);
    check();
  }).immediate();
}
