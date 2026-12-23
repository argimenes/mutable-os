/** Bounded CARDex projections from one Cabinet-owned SQLite snapshot.
 * The opener qualifies all identities and continuation tokens. No write or
 * generic SQL interface is available to the caller.
 *
 * Glossary
 * [Entity](../../ontology/glossary.md#concept-entity) — qualified record identity.
 * [Claim](../../ontology/glossary.md#concept-claim) — statement with identified roles.
 * [Trait](../../ontology/glossary.md#concept-trait) — specialised Claim.
 */
import { createHash } from 'node:crypto';
import { cabinetKnowledgeTarget, isCabinetKnowledgeTarget } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { historicalGuid } from '../../../src/knowledge-sqlite/canonical-ledger.mjs';

function wording(value = '', limit = 512) {
  if (typeof value !== 'string' || value.length > limit || value.includes('\0')) throw Error('Invalid CARDex search text');
  return value;
}

/** Read one current bounded page. Keyset keys are the actual SQL order
 * expressions; the opener and supplied predicate bind the continuation.
 * The owner may sort matching rows, but only one page crosses the boundary. */
function readPage(db, { select, from, where, args, keys, limit, after, signature }) {
  const order = keys.map((key,index) => key + (index===keys.length-1?' COLLATE BINARY':' COLLATE NOCASE'));
  const queryArgs = [...args];
  let continuation = '';
  if (after !== undefined) {
    try {
      const cursor = JSON.parse(Buffer.from(after, 'base64url').toString());
      if (cursor.signature !== signature || cursor.values.length !== keys.length) throw Error('Different page');
      continuation = ' AND (' + order.join(',') + ') > (' + keys.map(() => '?').join(',') + ')';
      queryArgs.push(...cursor.values);
    } catch { throw Error('CARDex page expired. Search again.'); }
  }
  const records = db.prepare('SELECT ' + select + ',' + keys.map((key, i) => key + ' AS k' + i).join(',') +
    ' FROM ' + from + ' WHERE ' + where + continuation + ' ORDER BY ' + order.join(',') + ' LIMIT ?')
    .all(...queryArgs, limit + 1);
  const rows = records.slice(0, limit);
  const next = records.length > limit ? Buffer.from(JSON.stringify({ signature,
    values: keys.map((_, i) => rows.at(-1)['k' + i]) })).toString('base64url') : undefined;
  return { rows, next, complete: !next };
}

/** Fetch representative actual role labels with one page-local SQL statement.
 * Selected Entity roles and matching criteria are prioritised, with a bounded
 * lookahead communicating omitted context. */
function readClaimRoles(db, cabinet, rows, selected) {
  if (!rows.length) return;
  const records = db.prepare(`
    WITH incidences AS (
      SELECT claimGuid,entityGuid,role,ordinal,'participant' AS family FROM ClaimParticipant WHERE claimGuid IN (SELECT value FROM json_each(?))
      UNION ALL
      SELECT claimGuid,entityGuid,role,ordinal,'qualifier' AS family FROM ClaimQualifier WHERE claimGuid IN (SELECT value FROM json_each(?))
    ), ranked AS (
      SELECT i.*,substr(e.name,1,140) AS name,e.deletedUtc,
      row_number() OVER (PARTITION BY claimGuid ORDER BY entityGuid IS ? DESC,
        role IN ('Subject','AccordingTo','type-of','at-time') DESC, family,ordinal) AS rank
      FROM incidences i LEFT JOIN Entity e ON e.guid=i.entityGuid
    ) SELECT * FROM ranked WHERE rank<=6 ORDER BY claimGuid,rank
  `).all(JSON.stringify(rows.map(r => r.id)), JSON.stringify(rows.map(r => r.id)), selected ?? null);
  const byClaim = new Map(rows.map(row => [row.id, row]));
  for (const row of rows) row.roles = [];
  for (const record of records) {
    const row = byClaim.get(record.claimGuid);
    if (record.rank === 6) { row.moreContext = true; continue; }
    row.roles.push({ family: record.family, role: record.role, name: record.name ?? 'Unavailable Entity',
      target: cabinetKnowledgeTarget(cabinet, 'entities', record.entityGuid),
      status: record.name == null ? 'missing' : record.deletedUtc ? 'retired' : 'resolved' });
  }
}

/** Read an exact family inquiry or one Entity-centred inverse page. */
export function readCardexNexus(db, cabinet, opener, query) {
  const { kind, after, ...predicate } = query ?? {};
  const signature = createHash('sha256').update(JSON.stringify([opener, kind, predicate])).digest('hex');
  const limit = kind === 'connected' ? 8 : 12;
  const localId = target => {
    if (!isCabinetKnowledgeTarget(target, 'entities') || target.cabinet !== cabinet) throw Error('Choose an Entity in this Cabinet');
    return historicalGuid(target.id);
  };
  const where = [], args = [];
  const add = (sql, ...values) => { where.push(sql); args.push(...values); };
  const connected = kind === 'connected';
  const selected = connected ? localId(query.entity) : undefined;
  if (connected && !['traits','claims','relationships'].includes(query.family)) throw Error('Choose a CARDex family');
  const page = (select, from, keys) => readPage(db, { select, from, where: where.join(' AND ') || '1', args, keys, limit, after, signature });
  return db.transaction(() => {
    if (kind === 'claims' || connected && query.family !== 'relationships') {
      if (connected) {
        add('c.guid IN (SELECT claimGuid FROM ClaimParticipant WHERE entityGuid=? UNION SELECT claimGuid FROM ClaimQualifier WHERE entityGuid=?)', selected, selected);
        add(query.family === 'traits' ? "c.typename='Trait'" : "(c.typename IS NULL OR c.typename<>'Trait')");
      } else {
        if (query.claimKind) add('c.typename=?', wording(query.claimKind,256));
        const roles = query.roles ?? [];
        if (!Array.isArray(roles) || roles.length > 32) throw Error('Choose at most 32 role criteria');
        for (const { family, role, entity } of roles) {
          const table = { participant: 'ClaimParticipant', qualifier: 'ClaimQualifier' }[family];
          if (!['participant','qualifier'].includes(family) || !wording(role,256).trim()) throw Error('Choose an exact role and family');
          add('c.guid IN (SELECT claimGuid FROM ' + table + ' WHERE entityGuid=? AND role=?)', localId(entity), role);
        }
        if (query.expression) add("instr(lower(coalesce(c.expression,'')),lower(?))>0", wording(query.expression));
        if (query.source) {
          if (query.source.cabinet !== cabinet) throw Error('Choose a recorded source in this Cabinet');
          add('EXISTS(SELECT 1 FROM ClaimEvidence ev WHERE ev.claimGuid=c.guid AND ev.resourceGuid=?)', historicalGuid(query.source.document));
        }
        const { from, to } = query.years ?? {};
        if (from !== undefined || to !== undefined) {
          if ([from,to].some(y=>y!==undefined&&!Number.isSafeInteger(y)) || from!==undefined && to!==undefined && from>to)
            throw Error('Choose ordered integer years');
          let temporal = `EXISTS(SELECT 1 FROM ClaimQualifier q JOIN Time t ON t.entityGuid=q.entityGuid
            JOIN Entity e ON e.guid=t.entityGuid AND e.typename='Time'
            WHERE q.claimGuid=c.guid AND q.role='at-time' AND t.startYear IS NOT NULL
            AND t.precision IN ('year','month','day')
            AND coalesce(t.approximation,'')='' AND coalesce(t.certainty,'')='' AND coalesce(t.qualifier,'')=''
            AND ((coalesce(t.extentKind,'')='' AND t.endYear IS NULL) OR
              (t.extentKind='range' AND t.endYear>=t.startYear))`;
          const bounds = [];
          if (from !== undefined) { temporal += ' AND coalesce(t.endYear,t.startYear)>=?'; bounds.push(from); }
          if (to !== undefined) { temporal += ' AND t.startYear<=?'; bounds.push(to); }
          add(temporal + ')', ...bounds);
        }
      }
      const result = page("c.guid AS id,c.typename AS type,c.revision,substr(c.expression,1,220) AS name",
        'Claim c', ["(trim(coalesce(c.expression,''))='')", "coalesce(c.expression,'')", 'c.guid']);
      readClaimRoles(db, cabinet, result.rows, selected);
      result.rows = result.rows.map(({ k0,k1,k2,...row }) => ({...row, name: row.name || row.type || 'Claim',
        target:cabinetKnowledgeTarget(cabinet,'claims',row.id)}));
      return result;
    }
    if (kind === 'relationships' || connected) {
      if (connected) add('r.guid IN (SELECT guid FROM Relationship WHERE sourceEntityGuid=? UNION SELECT guid FROM Relationship WHERE targetEntityGuid=?)', selected, selected);
      else {
        if (query.source) add('r.sourceEntityGuid=?',localId(query.source));
        if (query.target) add('r.targetEntityGuid=?',localId(query.target));
        if (query.type) add('instr(lower(r.typename),lower(?))>0',wording(query.type,256));
        const direction = query.direction ?? 'any';
        if (!['any','out','in','both'].includes(direction)) throw Error('Invalid Relationship direction');
        if (direction !== 'any') {
          const anchor = localId(query.relativeTo);
          if (direction === 'both') add('(r.sourceEntityGuid=? OR r.targetEntityGuid=?)',anchor,anchor);
          else {
            const endpoint = direction==='out' ? query.source : query.target;
            if (endpoint && localId(endpoint)!==anchor) throw Error('Direction conflicts with endpoint');
            add(direction==='out'?'r.sourceEntityGuid=?':'r.targetEntityGuid=?',anchor);
          }
        }
      }
      const result = page('r.guid AS id,r.typename AS type,r.revision,r.sourceEntityGuid AS source,r.targetEntityGuid AS destination,substr(s.name,1,140) AS sourceName,substr(t.name,1,140) AS targetName,s.deletedUtc AS sourceDeleted,t.deletedUtc AS targetDeleted',
        'Relationship r LEFT JOIN Entity s ON s.guid=r.sourceEntityGuid LEFT JOIN Entity t ON t.guid=r.targetEntityGuid',
        ['r.typename', "coalesce(s.name,'')", "coalesce(t.name,'')", 'r.guid']);
      result.rows = result.rows.map(({k0,k1,k2,k3,...row})=>({...row,name:row.type,
        target:cabinetKnowledgeTarget(cabinet,'relationships',row.id),
        direction:selected===row.source && selected===row.destination?'both':selected===row.source?'out':selected===row.destination?'in':undefined}));
      return result;
    }
    if (kind === 'sources') {
      const term = wording(query.term);
      if (term) add("instr(lower(coalesce(n.title,'')||' '||coalesce(n.path,'')||' '||coalesce(r.title,'')||' '||coalesce(r.path,'')),lower(?))>0",term);
      const result = page("ev.resourceGuid AS id,n.title AS nativeTitle,n.path AS nativePath,r.title AS resourceTitle,r.path AS resourcePath",
        '(SELECT DISTINCT resourceGuid FROM ClaimEvidence) ev LEFT JOIN NativeStandoffSource n ON n.document=ev.resourceGuid LEFT JOIN Resource r ON r.guid=ev.resourceGuid',
        ["coalesce(n.title,r.title,n.path,r.path,'')", 'ev.resourceGuid']);
      result.rows = result.rows.map(({k0,k1,...row}) => {
        const ambiguous = row.nativePath && row.resourcePath && (row.nativePath!==row.resourcePath || row.nativeTitle && row.resourceTitle && row.nativeTitle!==row.resourceTitle);
        return { id:row.id, name:ambiguous?'Ambiguous recorded source':row.nativeTitle||row.resourceTitle||row.nativePath||row.resourcePath||'Recorded source unavailable',
          source:{cabinet,document:row.id}, status:ambiguous?'ambiguous':row.nativePath||row.resourcePath?'resolved':'unavailable' };
      });
      return result;
    }
    throw Error('Unsupported CARDex read');
  })();
}
