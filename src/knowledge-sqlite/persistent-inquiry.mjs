/** Cabinet SQLite owns Query identity, execution order and exact membership.
 * The existing canonical ledger installs the command receipt in the same
 * transaction. The Entity predicate is borrowed from ordinary native search.
 *
 * Glossary
 * [Cabinet](../../metamorphosis/ontology/glossary.md#concept-cabinet) — durable scope of these rows.
 * [Revision](../../metamorphosis/ontology/glossary.md#term-revision) — definition version or durable Knowledge basis as named.
 * [Entity](../../metamorphosis/ontology/glossary.md#concept-entity) — exact historical GUID stored in membership.
 */
import { createHash, randomUUID } from 'node:crypto';
import { expected, guid, historicalGuid } from './canonical-ledger.mjs';
import { compileNativeEntitySearch } from './cardex-query.mjs';

const profile = 'native-entity-search@1';
const actorScope = "coalesce(actorGuid,'')=coalesce(?,'')";
const qualifiedActorScope = "coalesce(q.actorGuid,'')=coalesce(?,'')";
const maxMembers = 1000;
// Explicit synchronous evaluation can examine only a bounded store population.
// These are conservative row ceilings, not calibrated latency guarantees.
// Ordinary search never pays these checks or inherits these limits.
const maxEntityRows = 20000;
const maxAliasRows = 40000;
const latestSequence = '(SELECT newest.sequence FROM QueryExecution newest WHERE newest.queryGuid=q.guid ORDER BY newest.sequence DESC LIMIT 1)';

/** Capture the admitted lexical filter and drop presentation parameters.
 * NFKC and lowercase are the native literal predicate transformations. */
export function canonicalInquiryDefinition(input) {
  const v1 = input?.profile === profile && typeof input.deleted === 'boolean';
  const v2 = input?.profile === 'native-entity-search@2' && ['active', 'deleted', 'all'].includes(input.status);
  if ((!v1 && !v2) ||
      typeof input.term !== 'string' || input.term.length > 1000 || input.term.includes('\0'))
    throw Error('Choose a supported native Entity search');
  const term = input.term.normalize('NFKC').toLowerCase();
  if (term.length > 1000) throw Error('Canonical search text exceeds the supported length');
  return JSON.stringify(v1 ? { profile, term, deleted: input.deleted } : { profile: input.profile, term, status: input.status });
}

/** Capture canonical command content before it reaches the receipt ledger.
 * Actor attribution always comes from the host admission. */
export function qualifyInquiryCommand(change) {
  const operationId = guid(change?.operationId);
  switch (change.kind) {
    case 'issue': return { kind: 'issue', operationId, definition: canonicalInquiryDefinition(change.definition) };
    case 'run': return { kind: 'run', operationId, id: guid(change.id), revision: expected(change.revision) };
    case 'revise': return { kind: 'revise', operationId, id: guid(change.id), revision: expected(change.revision),
      definition: canonicalInquiryDefinition(change.definition) };
    case 'rename': {
      const name = typeof change.name === 'string' ? change.name.trim() : '';
      if (!name || name.length > 160 || name.includes('\0') || typeof change.expectedName !== 'string' || change.expectedName.length > 160)
        throw Error('Choose a Query name of 1 to 160 characters');
      return { kind: 'rename', operationId, id: guid(change.id), name, expectedName: change.expectedName };
    }
    default: throw Error('Choose an admitted Query command');
  }
}

const definitionKey = definition => createHash('sha256').update(definition).digest('hex');

function findScopedQuery(db, actorGuid, definition) {
  return db.prepare('SELECT * FROM Query WHERE ' + actorScope + ' AND definitionKey=? AND definition=?')
    .get(actorGuid, definitionKey(definition), definition);
}

function readScopedQuery(db, actorGuid, id) {
  return db.prepare('SELECT * FROM Query WHERE guid=? AND ' + actorScope).get(guid(id), actorGuid);
}

/** Return the persisted Knowledge change token in this admitted lineage.
 * An absent token carries unknown freshness rather than a transient substitute. */
/* <site id="inquiry.read-durable-knowledge-basis" contributes="assertion:InquiryDurableFreshness"/> */
function durableBasis(db) {
  return db.prepare("SELECT value FROM SchemaInfo WHERE key='persistentInquiryKnowledgeRevisionV1'").pluck().get() ?? null;
}

/** Capture the complete ordered GUID set in the open write transaction. Stop
 * before materialisation when input or match budgets are exceeded. A refusal
 * can retain issuance under the ledger, but cannot publish an execution. */
function evaluateInquiryMembers(db, definition) {
  if (db.prepare('SELECT 1 FROM Entity LIMIT 1 OFFSET ?').get(maxEntityRows) ||
      db.prepare('SELECT 1 FROM EntityAlias LIMIT 1 OFFSET ?').get(maxAliasRows))
    return { message: 'The Cabinet exceeds the recorded search evaluation budget.' };
  const { where, args } = compileNativeEntitySearch(JSON.parse(definition));
  const members = db.prepare('SELECT e.guid FROM Entity e WHERE ' + where + ' ORDER BY e.guid LIMIT ?')
    .pluck().all(...args, maxMembers + 1);
  if (members.length > maxMembers) return { message: 'More than 1,000 matches. Narrow the search to record its answers.' };
  return { members, knowledgeBasis: durableBasis(db) };
}

/** Install one successful observation and dependent membership under the
 * ledger's write reservation. The immutable sequence defines latest success. */
function installInquiryExecution(db, context, query) {
  const evaluation = evaluateInquiryMembers(db, query.definition);
  if (!evaluation.members) return { status: 'unrecorded', queryId: query.guid, message: evaluation.message };
  const id = randomUUID();
  const evaluatedAt = new Date().toISOString();
  context.change('QueryExecution', id, () => {
    db.prepare(`INSERT INTO QueryExecution
      (guid,queryGuid,definition,definitionRevision,evaluatedAt,knowledgeBasis,actorGuid,memberCount)
      VALUES (?,?,?,?,?,?,?,?)`).run(id, query.guid, query.definition, query.definitionRevision,
      evaluatedAt, evaluation.knowledgeBasis, context.actorGuid, evaluation.members.length);
    const insert = db.prepare('INSERT INTO QueryResultMember VALUES (?,?)');
    for (const entity of evaluation.members) insert.run(id, entity);
  });
  return { status: 'recorded', queryId: query.guid, executionId: id, memberCount: evaluation.members.length };
}

/** Install or replay one logical Inquiry command. Scope and revision checks
 * precede any authored effect. Only explicit issue and run advance issuance. */
/* <site id="inquiry.commit-query-and-execution" contributes="assertion:IndependentInquirySurvival assertion:InquiryExecutionCoherence assertion:InquirySovereignCapability"/> */
export function commitPersistentInquiry(db, ledger, request, admission) {
  const { check, actor } = admission;
  const { revision: _shortLived, ...outcome } = ledger.mutate(request, context => {
    let query = request.kind === 'issue'
      ? findScopedQuery(db, context.actorGuid, request.definition)
      : readScopedQuery(db, context.actorGuid, request.id);
    if (request.kind === 'issue' && !query) {
      const id = randomUUID();
      const name = 'Entity Search · ' + context.now.replace('T', ' ').replace(/\.\d+Z$/, ' UTC');
      context.change('Query', id, () => db.prepare(`INSERT INTO Query
        (guid,name,definition,definitionKey,firstIssuedAt,lastIssuedAt,actorGuid)
        VALUES (?,?,?,?,?,?,?)`).run(id, name, request.definition, definitionKey(request.definition),
        context.now, context.now, context.actorGuid));
      query = readScopedQuery(db, context.actorGuid, id);
    } else if (!query) {
      throw Error('Query unavailable in the current Actor scope');
    } else if (request.kind === 'issue' || request.kind === 'run') {
      if (request.kind === 'run' && request.revision !== query.definitionRevision) throw Error('Query definition changed');
      context.change('Query', query.guid, () =>
        db.prepare('UPDATE Query SET lastIssuedAt=max(lastIssuedAt,?) WHERE guid=?').run(context.now, query.guid));
    } else if (request.kind === 'rename') {
      if (query.name !== request.expectedName) throw Error('Query name changed');
      if (query.name !== request.name) context.change('Query', query.guid, () =>
        db.prepare('UPDATE Query SET name=? WHERE guid=?').run(request.name, query.guid));
      return { status: 'edited', queryId: query.guid };
    } else {
      if (request.revision !== query.definitionRevision) throw Error('Query definition changed');
      if (query.definition !== request.definition) {
        if (findScopedQuery(db, context.actorGuid, request.definition)) throw Error('This Query already exists in the current Actor scope');
        context.change('Query', query.guid, () => db.prepare(`UPDATE Query
          SET definition=?,definitionKey=?,definitionRevision=definitionRevision+1 WHERE guid=?`)
          .run(request.definition, definitionKey(request.definition), query.guid));
      }
      return { status: 'edited', queryId: query.guid };
    }
    check();
    return installInquiryExecution(db, context, query);
  }, check, actor);
  return outcome;
}

function queryView({ guid: id, name, definition, definitionRevision, firstIssuedAt, lastIssuedAt, actorGuid }) {
  return { id, name, definition: JSON.parse(definition), definitionRevision, firstIssuedAt, lastIssuedAt, actorGuid };
}

/** Compare recorded and current bases only inside one admitted read snapshot.
 * A superseded definition is historical even when its Knowledge basis matches. */
function executionView(row, query, latest, basis) {
  if (!row) return null;
  const definitionChanged = row.definitionRevision !== query.definitionRevision;
  const known = basis !== null && row.knowledgeBasis !== null;
  return { id: row.guid, evaluatedAt: row.evaluatedAt, knowledgeBasis: row.knowledgeBasis,
    definitionRevision: row.definitionRevision, definition: JSON.parse(row.definition), memberCount: row.memberCount,
    historical: definitionChanged || row.sequence !== latest,
    freshness: definitionChanged ? 'possibly stale' : !known ? 'unknown' :
      row.knowledgeBasis === basis ? 'current' : 'possibly stale' };
}

function boundedPage(rows, limit, present, cursor) {
  const page = rows.slice(0, limit);
  return { rows: page.map(present), ...(rows.length > limit && { next: cursor(page.at(-1)) }) };
}

/** Read one scoped snapshot. Historical Entity rows are resolved by an exact
 * left join only for the selected page. Inverse reads start at their covering
 * Entity/execution index and never invoke the definition evaluator. */
/* <site id="inquiry.read-recorded-membership" contributes="assertion:InquiryDurableFreshness assertion:InquiryReciprocalMembership assertion:InquiryBoundedWork"/> */
export function readPersistentInquiry(db, request, actorGuid) {
  const limit = request.limit ?? 12;
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 32) throw Error('Choose a bounded Query page');
  return db.transaction(() => {
    const basis = durableBasis(db);
    if (request.kind === 'list') {
      const rows = db.prepare('SELECT * FROM Query WHERE ' + actorScope + ' AND guid>? ORDER BY guid LIMIT ?')
        .all(actorGuid, request.after === undefined ? '' : guid(request.after), limit + 1);
      return boundedPage(rows, limit, queryView, row => row.guid);
    }
    if (request.kind === 'inverse') {
      const mode = request.mode ?? 'latest';
      if (mode !== 'latest' && mode !== 'historical') throw Error('Choose latest or historical membership');
      const isLatest = `x.sequence=${latestSequence} AND x.definitionRevision=q.definitionRevision`;
      const rows = db.prepare(`SELECT x.*, q.name, q.definitionRevision AS currentDefinitionRevision,
        ${latestSequence} AS latest FROM QueryResultMember m JOIN QueryExecution x ON x.guid=m.executionGuid
        JOIN Query q ON q.guid=x.queryGuid WHERE m.entityGuid=? AND m.executionGuid>? AND ${qualifiedActorScope}
        AND ${mode === 'latest' ? '(' + isLatest + ')' : 'NOT (' + isLatest + ')'}
        ORDER BY m.executionGuid LIMIT ?`)
        .all(historicalGuid(request.entityId), request.after === undefined ? '' : guid(request.after), actorGuid, limit + 1);
      return boundedPage(rows, limit, row => ({ queryId: row.queryGuid, name: row.name, executionId: row.guid,
        ...executionView(row, { definitionRevision: row.currentDefinitionRevision }, row.latest, basis) }), row => row.guid);
    }
    if (request.kind === 'members') {
      const executionId = guid(request.executionId);
      const admitted = db.prepare(`SELECT x.memberCount FROM QueryExecution x JOIN Query q ON q.guid=x.queryGuid
        WHERE x.guid=? AND ${qualifiedActorScope}`).get(executionId, actorGuid);
      if (!admitted) return null;
      const rows = db.prepare(`SELECT m.entityGuid AS id,e.guid AS present,e.name,e.deletedUtc
        FROM QueryResultMember m LEFT JOIN Entity e ON e.guid=m.entityGuid
        WHERE m.executionGuid=? AND m.entityGuid>? ORDER BY m.entityGuid LIMIT ?`)
        .all(executionId, request.after === undefined ? '' : historicalGuid(request.after), limit + 1);
      return { total: admitted.memberCount, ...boundedPage(rows, limit, row => ({
        id: row.id, name: row.name, status: !row.present ? 'missing' : row.deletedUtc ? 'retired' : 'resolved',
      }), row => row.id) };
    }
    if (request.kind !== 'inspect' && request.kind !== 'history') throw Error('Choose an admitted Query read');
    const query = readScopedQuery(db, actorGuid, request.id);
    if (!query) return null;
    const latest = db.prepare('SELECT * FROM QueryExecution WHERE queryGuid=? ORDER BY sequence DESC LIMIT 1').get(query.guid);
    if (request.kind === 'history') {
      const before = request.before === undefined ? Number.MAX_SAFE_INTEGER : expected(request.before);
      const rows = db.prepare('SELECT * FROM QueryExecution WHERE queryGuid=? AND sequence<? ORDER BY sequence DESC LIMIT ?')
        .all(query.guid, before, limit + 1);
      return boundedPage(rows, limit, row => executionView(row, query, latest?.sequence, basis), row => row.sequence);
    }
    const execution = request.executionId === undefined ? latest :
      db.prepare('SELECT * FROM QueryExecution WHERE queryGuid=? AND guid=?').get(query.guid, guid(request.executionId));
    if (request.executionId !== undefined && !execution) return null;
    return { query: queryView(query), execution: executionView(execution, query, latest?.sequence, basis), currentKnowledgeBasis: basis };
  })();
}
