/** Detached Claim and Relationship reads owned by the Cabinet Knowledge authority.
 * Glossary
 * [Claim](../../ontology/glossary.md#concept-claim) — authored statement with separately identified incidences.
 * [Trait](../../ontology/glossary.md#concept-trait) — a Claim whose characteristic is recorded by the type-of qualifier.
 */
import { cabinetKnowledgeTarget, isCabinetKnowledgeTarget, historicalRelationshipSource, importedRelationshipNamespace } from '@metamorphosis/chrysalis-i1/knowledge/identity'; '@metamorphosis/chrysalis-i1/knowledge/identity';

function attribution(row) {
  return {
    createdByActorGuid: row.createdByActorGuid, createdUtc: row.createdUtc,
    lastUpdatedByActorGuid: row.lastUpdatedByActorGuid, modifiedUtc: row.modifiedUtc,
  };
}

/** Return compact discovery rows with lookahead. Each request holds one SQL read
 * snapshot and returns at most 100 rows. Literal filtering and OFFSET may scan. */
export function discoverSemanticRecords(db, cabinet, kind, query = {}) {
  const family = discoveryFamilies[kind];
  if (!family || !Object.hasOwn(discoveryFamilies, kind)) throw Error('Unsupported Knowledge family');
  const { limit = 30, offset = 0, term = '' } = query;
  if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset) ||
      offset < 0 || offset > 1000000 || typeof term !== 'string' || term.length > 512)
    throw Error('Invalid semantic discovery page');
  const { table, label } = family;
  const filter = term ? `WHERE instr(lower(guid || ' ' || coalesce(typename,'') || ' ' || ${label}), ?) > 0` : '';
  const args = term ? [term.toLowerCase()] : [];
  const rows = db.prepare(`SELECT guid AS id, typename AS type, revision, substr(${label}, 1, 512) AS name
    FROM ${table} ${filter} ORDER BY guid LIMIT ? OFFSET ?`).all(...args, limit + 1, offset);
  return {
    rows: rows.slice(0, limit).map(row => ({
      ...row, name: row.name || row.type || row.id, cabinet,
      target: cabinetKnowledgeTarget(cabinet, kind, row.id),
    })),
    hasMore: rows.length > limit,
  };
}

// SQL identifiers are internal and constant. Only the page values are bound.
const discoveryFamilies = Object.freeze({
  claims: { table: 'Claim', label: "coalesce(expression, '')" },
  relationships: { table: 'Relationship', label: 'typename' },
});

/** Translate qualified predicates into the existing canonical Claim query.
 * The cursor and revision describe the same Cabinet page sequence. */
/* <site id="realignment.inquire-cabinet-claims" contributes="assertion:RealignmentRoleAwareInquiry"/> */
export function inquireCabinetClaims(foundation, query) {
  const cabinet = foundation.vaultGuid;
  if (query?.cabinet !== cabinet) throw Error('Choose the active Cabinet');
  function predicates(entries = []) {
    if (!Array.isArray(entries) || entries.length > 32) throw Error('Too many Claim predicates');
    return entries.map(({ role, entity }) => {
      if (!isCabinetKnowledgeTarget(entity, 'entities') || entity.cabinet !== cabinet)
        throw Error('Choose an Entity in this Cabinet');
      if (typeof role !== 'string' || !role.trim() || role.length > 256) throw Error('Specify an exact role');
      return { role, entityGuid: entity.id };
    });
  }
  const { typename, limit = 30, after, revision } = query;
  const result = foundation.semantics({
    op: 'query', recordType: 'Claim', limit, after, revision,
    filters: typename ? { typename } : {},
    participants: predicates(query.participants), qualifiers: predicates(query.qualifiers),
  });
  return {
    cabinet, complete: result.complete, hasMore: !result.complete,
    nextAfter: result.nextAfter, revision: result.revision,
    rows: result.items.map(row => ({
      id: row.guid, target: cabinetKnowledgeTarget(cabinet, 'claims', row.guid),
      name: row.expression || row.typename || row.guid, type: row.typename, revision: row.revision,
    })),
  };
}

/** Enforce a common byte limit after joining a detached exact-read result. */
function limitInspectionResponse(result) {
  if (Buffer.byteLength(JSON.stringify(result)) > 2 * 1024 * 1024)
    throw Error('Joined Knowledge response exceeds the inspection budget');
  return result;
}

/** Prove the historical assertion and its direction using the retained source
 * records. The Cabinet calls this under its exact inspection transaction.
 * A same-ID Entity, an incomplete incidence set or an unknown import convention
 * supplies no fallback identity. */
/* <site id="realignment.resolve-imported-association" contributes="assertion:RealignmentAssociationCitationIdentity"/> */
function inspectImportedAssociation(db, cabinet, id, describeEndpoint) {
  const row = db.prepare('SELECT * FROM Entity WHERE guid=?').get(id);
  if (!row) return { status: 'missing' };
  if (row.typename !== 'RelationAssertion') return { status: 'unqualified' };
  if (row.deletedUtc) return { status: 'retired' };
  const evidence = JSON.parse(row.attributes)?.legacyImport;
  if (evidence?.rule !== 'RelationAssertion-preservation-v1' || !Array.isArray(evidence.sourceRecords))
    return { status: 'unqualified' };
  const originals = evidence.sourceRecords.filter(source => source?.file === 'graph/nodes/meta-relations.json' &&
    source.legacyGuid === id && source.record?.Guid === id);
  if (originals.length !== 1) return { status: originals.length ? 'ambiguous' : 'unqualified' };
  if (originals[0].record.IsDeleted) return { status: 'retired' };

  const incidences = db.prepare(`
    SELECT * FROM Relationship WHERE targetEntityGuid=? AND typename IN ('dominant-in', 'subordinate-in')
    ORDER BY typename, guid LIMIT 101
  `).all(id);
  const connections = evidence.sourceConnections;
  if (!Array.isArray(connections) || !incidences.length || incidences.length > 100 ||
      incidences.length !== connections.length) return { status: 'unqualified' };
  const endpointRoles = new Set();
  for (const incidence of incidences) {
    const imported = JSON.parse(incidence.attributes)?.legacyImport;
    const dominant = incidence.typename === 'dominant-in';
    if (imported?.rule !== 'RelationAssertion-incidence-preservation-v1' ||
        imported.snapshot !== evidence.snapshot || !imported.sourceRecords?.some(source =>
          source.file === 'graph/edges/agent_is_related_metarelation.json' &&
          source.record?.MetaRelation?.Guid === id && source.record.Agent?.Guid === incidence.sourceEntityGuid &&
          source.record.Relation?.IsDominant === dominant)) return { status: 'unqualified' };
    endpointRoles.add(JSON.stringify([incidence.sourceEntityGuid, dominant]));
  }
  for (const source of connections)
    if (source.MetaRelation?.Guid !== id ||
        !endpointRoles.delete(JSON.stringify([source.Agent?.Guid, source.Relation?.IsDominant])))
      return { status: 'unqualified' };
  if (endpointRoles.size) return { status: 'unqualified' };
  return { status: 'resolved', complete: true, record: {
    id, cabinet, target: { cabinet, namespace: importedRelationshipNamespace, family: 'relationships', id },
    name: evidence.definition?.Name ?? row.name, type: 'RelationAssertion', revision: row.revision,
    endpoints: incidences.map(incidence => describeEndpoint(incidence.sourceEntityGuid,
      incidence.typename === 'dominant-in' ? 'dominant' : 'subordinate')),
  } };
}

/** Inspect one canonical record and its joined dependencies in a single read
 * transaction. Claims reuse canonicalSemantics' per-incidence bounds and wire
 * format. Relationships use the unique canonical GUID and preserve direction. */
/* <site id="persistence.inspect-semantic-record" contributes="assertion:PersistentSemanticInspection"/> */
export function inspectSemanticRecord(foundation, db, kind, id, source) {
  const cabinet = foundation.vaultGuid;
  return db.transaction(() => {
    const consistency = foundation.knowledgeRevision();
    const resolveEntity = db.prepare('SELECT name,deletedUtc,typename FROM Entity WHERE guid=?');
    const readTime = db.prepare('SELECT * FROM Time WHERE entityGuid=?');
    const timeExtension = entityGuid => {
      const row = readTime.get(entityGuid);
      if (!row) return;
      delete row.id;
      if (row.attributes !== null) row.attributes = JSON.parse(row.attributes);
      return row;
    };
    /** Each incidence contributes one indexed Entity lookup. Repeated endpoints
     * reuse the detached value only for this read transaction. */
    const entities = new Map();
    function describeEndpoint(entityGuid, role, incidence) {
      if (!entities.has(entityGuid)) {
        const row = resolveEntity.get(entityGuid);
        entities.set(entityGuid, {
          target: cabinetKnowledgeTarget(cabinet, 'entities', entityGuid),
          status: !row ? 'missing' : row.deletedUtc ? 'retired' : 'resolved',
          name: row?.name,
          time: row?.typename === 'Time' ? timeExtension(entityGuid) : undefined,
        });
      }
      return { ...entities.get(entityGuid), role, incidence };
    }
    const common = { id, cabinet, target: cabinetKnowledgeTarget(cabinet, kind, id) };
    if (kind === 'relationships' && source === historicalRelationshipSource)
      return limitInspectionResponse({ ...inspectImportedAssociation(db, cabinet, id, describeEndpoint), consistency });
    if (kind === 'claims') {
      const { record, complete } = foundation.semantics({ op: 'get', recordType: 'Claim', guid: id });
      if (!record) return { status: 'missing', consistency };
      if (source) {
        // A lexical ID under an archive convention needs actual import evidence.
        // A Cabinet-local Claim with the same GUID is insufficient.
        const sources = record.attributes?.legacyImport?.sourceRecords;
        const bindings = Array.isArray(sources) ? sources.filter(entry =>
          entry?.file === 'graph/nodes/claims.json' && entry.legacyGuid === id) : [];
        if (bindings.length !== 1)
          return { status: bindings.length ? 'ambiguous' : 'unqualified', consistency };
        if (source === 'codex/trait-reference' &&
            (record.typename !== 'Trait' || bindings[0].record?.Role !== 'Trait'))
          return { status: 'unqualified', consistency };
        if (bindings[0].record?.IsDeleted) return { status: 'retired', consistency };
      }
      const describeIncidence = incidence => describeEndpoint(incidence.entityGuid, incidence.role, incidence);
      return limitInspectionResponse({
        status: 'resolved', complete, consistency,
        record: {
          ...common, revision: record.revision, type: record.typename ?? undefined,
          name: record.expression || record.typename || id, expression: record.expression,
          attributes: record.attributes, attribution: attribution(record), evidence: record.evidence,
          participants: record.participants.map(describeIncidence),
          qualifiers: record.qualifiers.map(describeIncidence),
        },
      });
    }
    if (kind !== 'relationships' || source) throw Error('Unsupported semantic inspection');
    const relationship = db.prepare('SELECT * FROM Relationship WHERE guid=?').get(id);
    if (!relationship) return { status: 'missing', consistency };
    return limitInspectionResponse({
      status: 'resolved', complete: true, consistency,
      record: {
        ...common, revision: relationship.revision, name: relationship.typename, type: relationship.typename,
        attributes: JSON.parse(relationship.attributes), attribution: attribution(relationship),
        endpoints: [
          describeEndpoint(relationship.sourceEntityGuid, 'source'),
          describeEndpoint(relationship.targetEntityGuid, 'target'),
        ],
      },
    });
  }).deferred();
}
