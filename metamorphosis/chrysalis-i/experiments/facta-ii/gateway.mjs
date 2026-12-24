/** Private experimental Facta adapter of existing Cabinet Knowledge transport.
 * The composition only admits Reader, Entity, Claim and binary Relationship
 * writer operations. New Statement kinds use separately scoped experimental
 * commands; no generic SQL or mutation endpoint is given to the UI.
 * Glossary: ../../../ontology/glossary.md#concept-cabinet, #concept-claim.
 */
import { randomUUID } from 'node:crypto';
import { createCabinetKnowledgeAccess } from '../../mutable/persistent-knowledge.mjs';
import {
  cabinetKnowledgeTarget,
  isCabinetKnowledgeTarget,
} from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { factaAddress } from './store.mjs';
import {
  addressKey,
  parseAddressKey,
  field,
  string,
  incidence,
  toJSON,
  list,
  valueAst,
  parse,
} from './codec.mjs';
import { executeQuery, queryText, rolePredicate } from './query.mjs';

function entityAddress(store, id) {
  return factaAddress(store.cabinetId, 'entity', id);
}
function statementAddress(store, id) {
  return factaAddress(store.cabinetId, 'statement', id);
}
function sdkEntity(store, target) {
  if (!isCabinetKnowledgeTarget(target, 'entities') || target.cabinet !== store.cabinetId)
    throw Error('Choose a qualified Entity in this Facta Cabinet');
  return entityAddress(store, target.id);
}
function entityProjection(store, record) {
  return {
    id: record.address.id,
    cabinet: store.cabinetId,
    target: cabinetKnowledgeTarget(store.cabinetId, 'entities', record.address.id),
    name: field(record, 'name'),
    type: field(record, 'typename'),
    description: field(record, 'description'),
    deleted: record.status === 'retired',
    revision: record.revision,
    aliases: record.fields.aliases?.v?.map((item) => toJSON(item).name),
    addedUtc: record.attribution.createdUtc,
  };
}
function familyOf(record) {
  return field(record, 'statementKind') === 'relationship' ? 'relationships' : 'claims';
}
function semanticType(record) {
  const type = record.fields.semanticType;
  return type?.t === 'reference' ? type.v.id : type?.v;
}
function statementProjection(store, record) {
  const family = familyOf(record),
    kind = field(record, 'statementKind');
  return {
    id: record.address.id,
    cabinet: store.cabinetId,
    target: cabinetKnowledgeTarget(store.cabinetId, family, record.address.id),
    type: kind === 'trait' ? 'Trait' : (semanticType(record) ?? kind),
    name: field(record, 'expression') ?? semanticType(record) ?? kind,
    expression: field(record, 'expression') ?? null,
    revision: record.revision,
    attribution: {
      createdByActorGuid: record.attribution.creationActor,
      createdUtc: record.attribution.createdUtc,
    },
    evidence: [],
  };
}
function details(store, record) {
  const result = statementProjection(store, record);
  const refs = record.incidences.filter((i) => i.target.t === 'reference');
  const labels = new Map(
    store
      .readRecords([
        ...new Set(
          refs.filter((i) => i.target.v.cabinet === store.cabinetId).map((i) => addressKey(i.target.v)),
        ),
      ])
      .map((r) => [addressKey(r.address), r]),
  );
  const described = refs.map((i) => {
    const actual = labels.get(addressKey(i.target.v));
    return {
      family: i.family,
      role: i.role === 'facta/unspecified@1' ? null : i.role,
      target: cabinetKnowledgeTarget(i.target.v.cabinet, 'entities', i.target.v.id),
      name: actual ? field(actual, 'name') : undefined,
      status: !actual ? 'missing' : actual.status === 'retired' ? 'retired' : 'resolved',
      incidence: { guid: i.id, attributes: null },
      order: i.order,
    };
  });
  const ordered = (rows) => rows.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  if (result.target.family === 'relationships')
    result.endpoints = ordered(described.filter((i) => i.family === 'participant'));
  else {
    result.participants = ordered(described.filter((i) => i.family === 'participant'));
    result.qualifiers = ordered(described.filter((i) => i.family === 'qualifier'));
  }
  return result;
}
// Seek after the last returned identity. Drive both lookups from the
// bounded ordered index so neither the owner nor binding can lead a scan.
export function sourceHeaderSql() {
  return `SELECT i.native_sort_key AS boundary,t.token AS key,h.logical_owner_key AS owner,h.local_id AS mark,b.label AS path
    FROM facta_incidence_compact i
    CROSS JOIN facta_address_token t ON t.id=i.record_id
    CROSS JOIN facta_current h ON h.physical_id=i.record_id AND h.state='active'
    CROSS JOIN facta_current b ON b.logical_owner_key=h.logical_owner_key AND b.record_kind='document-binding'
    WHERE i.family='native-mark' AND i.role_key='referent'
    AND i.target_id=(SELECT id FROM facta_address_token WHERE token=?)
    AND i.native_sort_key>? ORDER BY i.native_sort_key LIMIT 31`;
}
/** Return at most 30 qualified references and their current segments.
 * A continuation belongs to one referent and activation. Reuse the same
 * boundary for Refresh. The extra row is only a lookahead. */
export function sourcePage(store, entity, cursor = 0) {
  store.live();
  const target = addressKey(entity);
  if (
    entity.cabinet !== store.cabinetId ||
    entity.namespace !== 'facta/entity@1' ||
    entity.owner !== null ||
    (cursor !== 0 &&
      (cursor?.target !== target ||
        cursor?.activation !== store.activation ||
        typeof cursor?.key !== 'string'))
  )
    throw Error('Invalid or expired saved-source continuation');
  return store.db.transaction(() => {
    const headers = store.prepare(sourceHeaderSql()).all(target, cursor === 0 ? '' : cursor.key);
    const current = headers.slice(0, 30),
      segments = store
        .prepare(
          `SELECT s.* FROM json_each(?) p JOIN facta_standoff_index s ON s.header_key=p.value ORDER BY s.header_key,s.segment_key`,
        )
        .all(JSON.stringify(current.map((h) => h.key)));
    const byHeader = new Map(current.map((h) => [h.key, []]));
    for (const segment of segments) byHeader.get(segment.header_key).push(segment);
    return {
      rows: current.map((h) => {
        const extents = byHeader.get(h.key),
          single = extents.length === 1 && extents[0].anchor_kind === 'range' ? extents[0] : undefined;
        return {
          kind: 'native',
          document: h.owner,
          property: h.mark,
          path: h.path,
          title: null,
          blocks: [...new Set(extents.map((s) => parseAddressKey(s.target_key).id))],
          ...(single
            ? { coordinate: 'scalar-half-open', startGap: single.start_gap, endGap: single.end_gap }
            : {}),
        };
      }),
      coverage: 'current',
      next:
        headers.length > 30
          ? { key: current.at(-1).boundary, target, activation: store.activation }
          : null,
    };
  })();
}

/** Adapt CARDex's existing numeric interface to First, Refresh and More.
 * Keep the current and next boundaries per displayed target on its reader.
 * A number alone never requests a scan to an unseen position. */
function inspectSavedPage(store, ticket, entity, index) {
  const key = addressKey(entity);
  const previous = ticket.sources.get(key);
  const cursor = index === 0 ? 0 : previous?.get(index);
  if (cursor === undefined) throw Error('Choose First or More for this Entity');
  const page = sourcePage(store, entity, cursor);
  const retained = new Map([[index, cursor]]);
  if (page.next) retained.set(index + 1, page.next);
  if (page.next || index !== 0) ticket.sources.set(key, retained);
  else ticket.sources.delete(key);
  return { ...page, next: page.next ? index + 1 : null };
}

/** Existing native Entity lexical discovery, bounded at the owner. The
 * canonical ELW strict observation path is intentionally unavailable pending
 * a Facta-specific observation/reassessment contract. */
function searchEntities(store, ticket, query = {}) {
  if (query.canonical) throw Error('Facta spike has no canonical ELW observation profile');
  const {
    term = '',
    limit = 30,
    offset = 0,
    status = query.deleted ? 'deleted' : 'active',
    orderBy = query.sort ?? 'name',
    direction = 'asc',
    eligibleKind,
  } = query;
  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100 ||
    !Number.isInteger(offset) ||
    offset < 0 ||
    offset > 1000000 ||
    !['active', 'deleted', 'all'].includes(status) ||
    !['asc', 'desc'].includes(direction) ||
    typeof term !== 'string' ||
    term.length > 1000
  )
    throw Error('Invalid Entity page');
  if (!['name', 'type', 'id'].includes(orderBy))
    throw Error('Date Added order unavailable in Facta spike');
  const conditions = ["n.record_kind IN ('entity','time')"],
    args = [];
  if (status !== 'all') {
    conditions.push('n.state=?');
    args.push(status === 'deleted' ? 'retired' : 'active');
  }
  if (eligibleKind) {
    conditions.push('n.type_key=?');
    args.push(eligibleKind);
  }
  if (term) {
    conditions.push(`(instr(lower(n.label),lower(?))>0 OR instr(lower(coalesce(n.type_key,'')),lower(?))>0 OR instr(lower(n.local_id),lower(?))>0 OR EXISTS(
      SELECT 1 FROM facta_value_index v WHERE v.record_key=n.record_key AND v.value_key LIKE 'alias:%' AND v.value_kind='string'
      AND instr(lower(json_extract(substr(v.exact_token,9,length(v.exact_token)-9),'$')),lower(?))>0))`);
    args.push(term, term, term, term);
  }
  // A reader remembers page edges, never a materialised Entity result.
  // Reverse the complete order for Previous, then restore display order.
  // Entity and Time share a namespace and GUIDs, so local_id breaks ties
  // in exactly the same order as the formerly repeated qualified key.
  const scope = JSON.stringify([term, status, eligibleKind, orderBy, direction, limit]);
  // Replace a superseded search term in the same list. Do not retain
  // every intermediate query from a typing session.
  const listKey = JSON.stringify([limit, eligibleKind, orderBy, direction, status]);
  const remembered = ticket.lists.get(listKey);
  const state = remembered?.scope === scope ? remembered : undefined;
  const backward = offset > 0 && offset === state?.offset - limit;
  const repeat = offset > 0 && offset === state?.offset;
  const edge =
    offset === 0
      ? null
      : backward || repeat
        ? state.first
        : offset === state?.offset + limit
          ? state.last
          : undefined;
  if (edge === undefined) throw Error('Choose an adjacent Entity page');
  const clause = conditions.join(' AND ');
  const order = { name: 'n.label COLLATE NOCASE', type: 'n.type_key', id: 'n.local_id' }[orderBy];
  const descending = (direction === 'desc') !== backward;
  const comparator = descending ? '<' : '>';
  const tie = (backward ? '<' : '>') + (repeat ? '=' : '');
  const orderSql =
    order +
    ' ' +
    (descending ? 'DESC' : 'ASC') +
    (orderBy === 'id' ? '' : ',n.local_id ' + (backward ? 'DESC' : 'ASC'));
  return store.db.transaction(() => {
    const version = store.entityVersion();
    const total =
      state?.version === version
        ? state.total
        : store
            .prepare('SELECT count(*) FROM facta_node_index n WHERE ' + clause)
            .pluck()
            .get(...args);
    const tree = { name: 'facta_entity_name', type: 'facta_entity_type', id: 'facta_entity_id' }[
      orderBy
    ];
    const rows = [];
    // Seek equal-value ties by identity before advancing the primary
    // value. Separate intervals avoid an OR scan and handle NULL types
    // explicitly. Stop as soon as the requested viewport is full.
    function collect(seek = '', ...bounds) {
      if (rows.length === limit) return;
      const sql =
        'SELECT t.token AS record_key,n.local_id,' +
        order +
        ' AS value FROM facta_current n INDEXED BY ' +
        tree +
        ' CROSS JOIN facta_address_token t ON t.id=n.physical_id WHERE ' +
        clause.replaceAll('n.record_key', 't.token') +
        seek +
        ' ORDER BY ' +
        orderSql +
        ' LIMIT ?';
      rows.push(...store.prepare(sql).all(...args, ...bounds, limit - rows.length));
    }
    if (!edge) collect();
    else if (orderBy === 'id')
      collect(' AND ' + order + comparator + (repeat ? '=' : '') + '?', edge.local_id);
    else {
      collect(' AND ' + order + ' IS ? AND n.local_id' + tie + '?', edge.value, edge.local_id);
      if (edge.value !== null) {
        collect(' AND ' + order + comparator + '?', edge.value);
        if (descending && orderBy === 'type') collect(' AND ' + order + ' IS NULL');
      } else if (!descending) collect(' AND ' + order + ' IS NOT NULL');
    }
    if (backward) rows.reverse();
    if (rows.length)
      ticket.lists.set(listKey, { scope, version, total, offset, first: rows[0], last: rows.at(-1) });
    const keys = rows.map((r) => r.record_key);
    const records = new Map(store.readRecords(keys).map((r) => [addressKey(r.address), r]));
    return { total, rows: keys.map((key) => entityProjection(store, records.get(key))) };
  })();
}
function readStatements(store, reader, query, kind) {
  const predicates = [list('kind', 'statement')];
  if (kind === 'relationships')
    predicates.push(
      list('statement-kind', 'relationship'),
      list('value', 'relationshipMode', { symbol: 'eq' }, valueAst(string('binary'))),
    );
  else if (kind === 'traits') predicates.push(list('statement-kind', 'trait'));
  else if (kind === 'claims-only') predicates.push(list('statement-kind', 'claim'));
  else predicates.push(list('statement-kinds', 'claim', 'trait'));
  if (query.entity) predicates.push(list('related', parse(addressKey(sdkEntity(store, query.entity)))));
  if (query.expression) predicates.push(list('literal', query.expression));
  for (const role of query.roles ?? [])
    predicates.push(rolePredicate(role.family, role.role, sdkEntity(store, role.entity)));
  if (query.source || query.years?.from !== undefined || query.years?.to !== undefined)
    throw Error('Recorded-year/source picker needs scoped Facta query mapping');
  if (query.sourceEntity)
    predicates.push(rolePredicate('participant', 'source', sdkEntity(store, query.sourceEntity)));
  if (query.targetEntity)
    predicates.push(rolePredicate('participant', 'target', sdkEntity(store, query.targetEntity)));
  const page = executeQuery(store, reader, queryText(predicates, query.limit ?? 12, query.after));
  const rows = page.rows.map((row) => {
    const a = parseAddressKey(row.record_key),
      type = row.statement_kind === 'trait' ? 'Trait' : (row.type_key ?? row.statement_kind);
    const family = row.statement_kind === 'relationship' ? 'relationships' : 'claims';
    const result = {
      id: a.id,
      name: row.label ?? type,
      type,
      revision: row.source_revision,
      target: cabinetKnowledgeTarget(store.cabinetId, family, a.id),
      roles: row.roles
        .filter((i) => i.target_key.startsWith('(address '))
        .map((i) => {
          const target = parseAddressKey(i.target_key);
          return {
            family: i.family,
            role: i.role_key,
            target: cabinetKnowledgeTarget(target.cabinet, 'entities', target.id),
            name: i.target_label ?? 'Unavailable Entity',
            status: i.target_state === 'retired' ? 'retired' : i.target_state ? 'resolved' : 'missing',
          };
        }),
      moreContext: row.moreContext,
    };
    if (family === 'relationships') {
      const source = result.roles.find((i) => i.role === 'source'),
        target = result.roles.find((i) => i.role === 'target');
      result.sourceName = source?.name;
      result.targetName = target?.name;
      result.sourceDeleted = source?.status === 'retired';
      result.targetDeleted = target?.status === 'retired';
      if (query.entity)
        result.direction =
          source?.target.id === query.entity.id
            ? target?.target.id === query.entity.id
              ? 'both'
              : 'out'
            : 'in';
    }
    return result;
  });
  return { ...page, rows };
}

/** Local transport matching the existing Knowledge SDK bridge's actual calls.
 * A trusted composition supplies one Actor and fixed permitted roles. The
 * expected revision and live participation guard one mutation. A lost
 * response must be inspected against current state before further action. */
export function createFactaTransport(
  store,
  actor,
  allowed = ['reader', 'writer', 'claim-writer', 'relationship-writer'],
) {
  const life = new AbortController(),
    tickets = new Map(),
    listeners = new Set();
  const participation = randomUUID();
  let sequence = 0;
  const activate = { root: store.activation, signal: life.signal };
  const publish = (kind, id) => {
    const event = {
      root: activate.root,
      kind,
      id,
      target: cabinetKnowledgeTarget(store.cabinetId, kind, id),
      sequence: ++sequence,
    };
    for (const listener of listeners) listener(event);
  };
  function apply(grant, change, origin, build) {
    if (origin !== participation) throw Error('Originating participation retired');
    return store.commit(grant, {
      operationId: change.operationId,
      origin: grant.origin,
      changes: [build()],
    });
  }
  async function call(op, request, signal) {
    life.signal.throwIfAborted();
    signal?.throwIfAborted();
    if (request.root !== activate.root) throw Error('Wrong Facta activation');
    if (op === 'knowledge-status')
      return {
        status: store.prepare("SELECT 1 FROM facta_node_index WHERE record_kind='entity' LIMIT 1").get()
          ? 'populated'
          : 'empty',
      };
    if (op === 'knowledge-acquire') {
      if (!allowed.includes(request.role)) throw Error('Experimental SDK role refused');
      const id = randomUUID(),
        read = store.roleGrant('reader', actor);
      const write = request.role === 'reader' ? undefined : store.roleGrant('knowledge', actor);
      tickets.set(id, { read, write, role: request.role, sources: new Map(), lists: new Map() });
      return { ticket: id, cabinet: store.cabinetId, noticeSequence: sequence };
    }
    if (op === 'knowledge-release') {
      const t = tickets.get(request.ticket);
      if (t) {
        store.revoke(t.read);
        if (t.write) store.revoke(t.write);
        tickets.delete(request.ticket);
      }
      return true;
    }
    const ticket = tickets.get(request.ticket);
    if (!ticket) throw Error('Retired Facta SDK ticket');
    store.admit(ticket.read, 'reader');
    if (request.cabinet && request.cabinet !== store.cabinetId) throw Error('Foreign Cabinet');
    if (op === 'knowledge-resolve' || op === 'knowledge-references') {
      if (!Array.isArray(request.ids) || request.ids.length > 100)
        throw Error('Bounded Entity keys required');
      return store
        .readRecords(request.ids.map((id) => addressKey(entityAddress(store, id))))
        .map((row) => entityProjection(store, row));
    }
    if (op === 'knowledge-status')
      return {
        status: store.prepare("SELECT 1 FROM facta_node_index WHERE record_kind='entity' LIMIT 1").get()
          ? 'populated'
          : 'empty',
      };
    if (op === 'knowledge-search')
      return request.kind === 'entities'
        ? searchEntities(store, ticket, request.query)
        : readStatements(
            store,
            ticket.read,
            { expression: request.query?.term, limit: request.query?.limit },
            request.kind,
          );
    if (op === 'knowledge-inspect') {
      if (request.source)
        throw Error('Historical namespace requires explicit historical Facta inspection');
      const entity = request.kind === 'entities',
        a = entity ? entityAddress(store, request.recordId) : statementAddress(store, request.recordId),
        record = store.get(a);
      if (!record || (!entity && familyOf(record) !== request.kind)) return { status: 'missing' };
      return {
        status: record.status === 'retired' ? 'retired' : 'resolved',
        complete: true,
        record: entity ? entityProjection(store, record) : details(store, record),
        ...(request.savedSources && entity
          ? { savedSources: inspectSavedPage(store, ticket, a, request.savedSourcePage ?? 0) }
          : {}),
      };
    }
    if (op === 'knowledge-cardex-read') {
      const q = request.query;
      if (q.kind === 'connected')
        return readStatements(
          store,
          ticket.read,
          { entity: q.entity, limit: 8, after: q.after },
          q.family === 'claims' ? 'claims-only' : q.family,
        );
      if (q.kind === 'claims')
        return readStatements(store, ticket.read, q, q.claimKind === 'Trait' ? 'traits' : 'claims');
      if (q.kind === 'relationships') {
        if (q.type || (q.direction && q.direction !== 'any'))
          throw Error('Facta stock Relationship picker subtype/direction not yet mapped');
        return readStatements(
          store,
          ticket.read,
          { sourceEntity: q.source, targetEntity: q.target, after: q.after },
          'relationships',
        );
      }
      throw Error('Recorded source picker mapping unavailable');
    }
    if (op === 'knowledge-inquire-claims')
      return readStatements(
        store,
        ticket.read,
        {
          roles: [
            ...(request.query.participants ?? []).map((i) => ({ ...i, family: 'participant' })),
            ...(request.query.qualifiers ?? []).map((i) => ({ ...i, family: 'qualifier' })),
          ],
          limit: request.query.limit,
          after: request.query.after,
        },
        request.query.typename === 'Trait' ? 'traits' : 'claims',
      );
    const change = request.change;
    if (op === 'knowledge-write' && ticket.role === 'writer') {
      if (change.zeroObservation) throw Error('Facta strict observed-zero admission unavailable');
      const a = entityAddress(store, change.id);
      apply(ticket.write, change, request.origin, () => {
        const old = store.get(a),
          fields = { ...(old?.fields ?? {}) };
        for (const [key, value] of Object.entries(change.fields)) {
          if (!['name', 'type', 'description'].includes(key)) throw Error('Unsupported Entity field');
          fields[key === 'type' ? 'typename' : key] = string(value);
        }
        return {
          address: a,
          expected: change.expected,
          kind: old?.kind ?? 'entity',
          fields,
          incidences: old?.incidences ?? [],
          status: old?.status ?? 'active',
        };
      });
      publish('entities', change.id);
      return entityProjection(store, store.get(a));
    }
    if (op === 'knowledge-commit-claim' && ticket.role === 'claim-writer') {
      if (change.evidenceEdits?.length)
        throw Error('Saved-passage evidence authoring needs a Facta capture adapter');
      const a = statementAddress(store, change.id);
      apply(ticket.write, change, request.origin, () => {
        const old = store.get(a),
          fields = {
            ...(old?.fields ?? {}),
            statementKind: string(change.kind === 'Trait' ? 'trait' : 'claim'),
          };
        if (change.kind === null) delete fields.semanticType;
        else fields.semanticType = string(change.kind);
        if (change.expression === null) delete fields.expression;
        else fields.expression = string(change.expression);
        const incidences = [
          ...change.participants.map((i, index) =>
            incidence(
              i.id,
              'participant',
              i.role ?? 'facta/unspecified@1',
              sdkEntity(store, i.target),
              index,
            ),
          ),
          ...change.qualifiers.map((i, index) =>
            incidence(i.id, 'qualifier', i.role, sdkEntity(store, i.target), index),
          ),
        ];
        return {
          address: a,
          expected: change.expected,
          kind: 'statement',
          fields,
          incidences,
          status: 'active',
        };
      });
      publish('claims', change.id);
      return statementProjection(store, store.get(a));
    }
    if (op === 'knowledge-write-relationship' && ticket.role === 'relationship-writer') {
      const a = statementAddress(store, change.id);
      apply(ticket.write, change, request.origin, () => {
        const old = store.get(a);
        return {
          address: a,
          expected: change.expected,
          kind: 'statement',
          fields: {
            ...(old?.fields ?? {}),
            statementKind: string('relationship'),
            relationshipMode: string('binary'),
            semanticType: string(change.type),
          },
          incidences: [
            incidence('source', 'participant', 'source', sdkEntity(store, change.source)),
            incidence('target', 'participant', 'target', sdkEntity(store, change.target)),
          ],
          status: 'active',
        };
      });
      publish('relationships', change.id);
      return statementProjection(store, store.get(a));
    }
    throw Error('Operation unavailable or outside experimental SDK grant');
  }
  const transport = {
    signal: life.signal,
    call,
    observeKnowledge(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  const acquire = createCabinetKnowledgeAccess(
    transport,
    () => activate,
    () => participation,
  );
  return {
    transport,
    activate,
    participation,
    acquire,
    close() {
      life.abort();
      for (const ticket of tickets.values()) {
        store.revoke(ticket.read);
        if (ticket.write) store.revoke(ticket.write);
      }
      tickets.clear();
      listeners.clear();
    },
  };
}

/** Inspect one saved native mark under a current reader. Join the head and
 * exact scalar extents in one SQLite snapshot. Read only distinct targets
 * of this header. Large text is decoded once per demanded target, never on
 * behalf of the CARDex summary page or Save. Unknown sources stay missing. */
export function readSavedExtents(store, ticket, mark) {
  store.admit(ticket, 'reader');
  if (mark.cabinet !== store.cabinetId || mark.namespace !== 'facta/standoff-property@1' || !mark.owner)
    throw Error('Expected a local owner-qualified native header');
  return store.db.transaction(() => {
    const header = store.get(mark);
    if (!header) return { status: 'missing' };
    const head = store.get(factaAddress(store.cabinetId, 'document-binding', 'binding', mark.owner));
    if (!head) throw Error('Unavailable saved owner');
    const ids = store
      .prepare('SELECT segment_key FROM facta_standoff_index WHERE header_key=? LIMIT 1025')
      .pluck()
      .all(addressKey(mark));
    if (!ids.length) throw Error('Unavailable saved extents');
    const records = store
      .readRecords(ids)
      .sort((a, b) => (a.address.id < b.address.id ? -1 : a.address.id > b.address.id ? 1 : 0));
    if (records.length !== ids.length) throw Error('Incomplete extent records');
    const targetOf = (row) => row.incidences.find((i) => i.role === 'target').target.v;
    const keys = [...new Set(records.map((row) => addressKey(targetOf(row))))];
    const texts = new Map(
      store.readRecords(keys).map((row) => {
        const text = field(row, 'text');
        return [
          addressKey(row.address),
          { generation: field(row, 'textGeneration'), scalars: Array.from(text) },
        ];
      }),
    );
    const segments = records.map((row) => {
      const block = targetOf(row),
        text = texts.get(addressKey(block)),
        anchor = toJSON(row.fields.anchor);
      if (
        block.owner !== mark.owner ||
        addressKey(row.incidences.find((i) => i.role === 'header').target.v) !== addressKey(mark) ||
        !text ||
        field(row, 'generation') !== text.generation
      )
        throw Error('Stale saved evidence');
      const start = anchor.start ?? anchor.at,
        end = anchor.end ?? anchor.at;
      if (start < 0 || end < start || end > text.scalars.length) throw Error('Invalid saved extent');
      return {
        id: toJSON(row.fields.wire).id,
        block,
        anchor,
        text: text.scalars.slice(start, end).join(''),
      };
    });
    return {
      status: 'resolved',
      path: field(head, 'name'),
      generation: field(head, 'token'),
      header: header.address,
      segments,
    };
  })();
}
