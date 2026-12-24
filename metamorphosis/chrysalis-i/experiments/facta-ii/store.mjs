/** Facta's sole authoritative Cabinet store and scoped admission owner.
 * Runtime grants and participation are in memory; canonical expressions,
 * current revisions and authored attribution are durable. All mutations use one SQLite
 * reservation; required indexes share it, FTS is independently recoverable.
 * Glossary: ../../../ontology/glossary.md#concept-cabinet, #term-revision, #term-commit.
 */
import Database from 'better-sqlite3';
import { qualifyEntityReference } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { mkdirSync, readdirSync, lstatSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  address,
  addressKey,
  parseCheckpointRecord,
  parseRecord,
  serializeRecord,
  print,
  valueAst,
  toJSON,
  field,
  isUUID,
  string,
} from './codec.mjs';

import { currentSchema, packCurrent, unpackCurrent } from './current-format.mjs';
import { relativeMediaName } from '../../host/cabinet-files.mjs';
const requiredTables = [
  'facta_meta',
  'facta_address_token',
  'facta_current',
  'facta_extent',
  'facta_incidence_compact',
  'facta_value_index',
  'facta_text_index',
  'facta_coverage_index',
];
const extensionTables = [
  'facta_text_index_data',
  'facta_text_index_idx',
  'facta_text_index_content',
  'facta_text_index_docsize',
  'facta_text_index_config',
];
const authorities = {
  knowledge: new Set([
    'entity',
    'time',
    'statement',
    'evidence',
    'dataset',
    'dataset-membership',
    'graph-mark-binding',
  ]),
  native: new Set([
    'document-block',
    'text-block',
    'block',
    'block-relation',
    'block-property',
    'standoff-property',
    'standoff-segment',
    'document-binding',
    'source-binding',
  ]),
  inquiry: new Set(['query', 'query-execution', 'query-result-membership']),
  identification: new Set(['actor', 'profile']),
  vocabulary: new Set(['registered-definition']),
  arrangement: new Set(['workspace', 'application-instance', 'application-resource-route', 'placement']),
  media: new Set(['asset']),
};
const statementKinds = new Set(['claim', 'trait', 'relationship', 'property', 'datapoint']);
const maxChanges = 1024; // Experimental bounded batch count, not a production tuning claim.

function error(code, message) {
  return Object.assign(Error(message), { code });
}
export function factaAddress(cabinet, kind, id, owner = null) {
  const namespace =
    kind === 'entity' || kind === 'time'
      ? 'facta/entity@1'
      : ['document-block', 'text-block', 'block'].includes(kind)
        ? 'facta/block@1'
        : 'facta/' + kind + '@1';
  return address(cabinet, namespace, owner, id);
}
function checkedDirectory(directory, create) {
  const root = resolve(directory);
  if (create && !existsSync(root)) mkdirSync(root, { recursive: true });
  if (!lstatSync(root).isDirectory() || lstatSync(root).isSymbolicLink())
    throw Error('Choose a disposable Facta directory');
  if (create && readdirSync(root).length)
    throw Error('Facta establishment requires an empty disposable directory');
  if (!create && !existsSync(join(root, 'facta.db'))) throw Error('Missing Facta Cabinet');
  // Only the selected engine bindings belong to the store. Other ordinary
  // files may be media. Never inventory or traverse those files on reopen.
  for (const name of ['facta.db', 'facta.db-wal', 'facta.db-shm', 'facta.db-journal']) {
    const stat = lstatSync(join(root, name), { throwIfNoEntry: false });
    if (stat && !stat.isFile()) throw Error('Indirect Facta binding');
  }
  return root;
}

/** Open one fresh or already established experimental Cabinet. The returned
 * composition authority is trusted server-side; only its narrow grants cross
 * into consumers. A legacy SQLite or native file cannot enter this opener. */
export function openFactaCabinet(
  directory,
  { create = false, cabinetId, fault, profile = 'current' } = {},
) {
  if (profile !== 'current') throw Error('Reconsideration requires the current profile');
  if (cabinetId !== undefined && !isUUID(cabinetId)) throw Error('Invalid Cabinet identity');
  const root = checkedDirectory(directory, create);
  const db = new Database(join(root, 'facta.db'), { fileMustExist: !create });
  if (create) {
    cabinetId ??= randomUUID();
    db.exec(currentSchema);
    db.prepare('INSERT INTO facta_meta VALUES (1,?,5,0)').run(cabinetId);
  }
  try {
    const tables = db
      .prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'")
      .pluck()
      .all();
    const meta = db.prepare('SELECT * FROM facta_meta WHERE singleton=1').get();
    if (
      meta?.format_version !== 5 ||
      !isUUID(meta.cabinet_id) ||
      (cabinetId && cabinetId !== meta.cabinet_id)
    )
      throw Error('Expected bound format 5 Cabinet');
    if (
      requiredTables.some((t) => !tables.includes(t)) ||
      tables.some((t) => !requiredTables.includes(t) && !extensionTables.includes(t))
    )
      throw Error('Unexpected current-state schema');
    cabinetId = meta.cabinet_id;
  } catch (cause) {
    db.close();
    throw cause;
  }
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = FULL');

  // Activation-local invalidation for list totals. Local Document writes
  // never invalidate an Entity list. A different SQLite writer may have.
  let entityChanges = 0;
  function entityVersion() {
    return entityChanges + '/' + db.pragma('data_version', { simple: true });
  }
  let active = true;
  const activation = randomUUID();
  const grants = new WeakMap();
  const participation = new Map();
  // Cumulative counts for this store activation. Owner enumerations include
  // explicit restore/export. Point lookups count only verified existing rows.
  const metrics = {
    ownerScans: 0,
    decodedBytes: 0,
    validationMs: 0,
    canonicalReads: 0,
    canonicalWrites: 0,
    canonicalBytesWritten: 0,
    requiredRows: 0,
    ftsRows: 0,
    commits: 0,
    codecMs: 0,
    projectionMs: 0,
    packMs: 0,
    unpackMs: 0,
    reservationMs: 0,
    secondaryMs: 0,
    dictionaryAdds: 0,
    dictionaryLookups: 0,
    encodedRecordBytes: 0,
  };
  const statements = new Map();
  const prepare = (sql) => {
    let statement = statements.get(sql);
    if (!statement) {
      statement = db.prepare(sql);
      if (statements.size >= 256) statements.clear();
      statements.set(sql, statement);
    }
    return statement;
  };
  function live() {
    if (!active) throw error('unavailable', 'Facta activation retired');
  }
  function checkedLocal(a) {
    const key = addressKey(a);
    if (a.cabinet !== cabinetId) throw Error('Foreign Cabinet write/read address');
    return key;
  }
  function readRow(row) {
    if (!row) return;
    metrics.canonicalReads++;
    const started = performance.now(),
      sexp = unpackCurrent(row.sexp);
    metrics.unpackMs += performance.now() - started;
    metrics.decodedBytes += Buffer.byteLength(sexp);
    const before = performance.now();
    const record = parseRecord(sexp);
    metrics.codecMs += performance.now() - before;
    if (addressKey(record.address) !== row.record_key || record.revision !== row.revision)
      throw Error('Canonical envelope mismatch');
    return record;
  }
  const getRow = (key) =>
    prepare('SELECT physical_id AS physical_row,* FROM facta_record WHERE record_key=?').get(key);
  const get = (a) => {
    live();
    return readRow(getRow(checkedLocal(a)));
  };
  const getKey = (key) => {
    live();
    return readRow(getRow(key));
  };
  function roleGrant(role, actor, scope = null) {
    live();
    if (!authorities[role] && role !== 'reader') throw Error('Unknown scoped authority');
    if (actor === null && !['identification', 'reader'].includes(role))
      throw Error('Declared Actor required for mutation');
    if (actor !== null) {
      const known = get(actor);
      if (known?.kind !== 'actor' || known.status !== 'active') throw Error('Declare an active Actor');
    }
    const origin = randomUUID();
    const ticket = Object.freeze({ role, origin, activation });
    const data = { role, actor, scope, origin, activation, retired: false };
    grants.set(ticket, data);
    participation.set(origin, data);
    return ticket;
  }
  function admit(ticket, role) {
    live();
    const grant = grants.get(ticket);
    if (!grant || grant.retired || grant.activation !== activation || (role && grant.role !== role))
      throw error('unavailable', 'Current scoped Facta grant required');
    return grant;
  }
  function revoke(ticket) {
    const g = grants.get(ticket);
    if (g) {
      g.retired = true;
      participation.delete(g.origin);
    }
  }

  function validateFieldNames(record, allowed) {
    for (const name of Object.keys(record.fields))
      if (!allowed.includes(name)) throw Error('Unsupported field ' + name);
  }
  function findInc(record, family, role) {
    return record.incidences.filter((row) => row.family === family && row.role === role);
  }
  function exactly(record, family, role, min, max = min) {
    const rows = findInc(record, family, role);
    if (rows.length < min || rows.length > max)
      throw Error('Invalid role cardinality: ' + family + '/' + role);
    return rows;
  }
  function validateRecord(record, prior, grant, candidates) {
    if (!authorities[grant.role]?.has(record.kind)) throw Error('Authority cannot write ' + record.kind);
    checkedLocal(record.address);
    const expectedNamespace = factaAddress(
      cabinetId,
      record.kind,
      record.address.id,
      record.address.owner,
    ).namespace;
    if (
      record.address.namespace !== expectedNamespace &&
      !(
        record.kind === 'statement' &&
        ['facta/legacy-binary@1', 'facta/historical-assertion@1'].includes(record.address.namespace)
      )
    )
      throw Error('Record address namespace and kind differ');
    if (grant.role === 'native' && record.address.owner !== grant.scope)
      throw Error('Native grant pinned to another owner');
    if (grant.role !== 'native' && record.address.owner !== null && !['placement'].includes(record.kind))
      throw Error('Independent record cannot acquire a native owner');
    if (prior && prior.kind !== record.kind) throw Error('Record kind cannot be silently replaced');
    if (record.kind === 'actor' || record.kind === 'entity' || record.kind === 'time') {
      if (!isUUID(record.address.id)) throw Error('Independent Entity/Actor requires GUID');
      if (typeof field(record, 'name') !== 'string' || !field(record, 'name').trim())
        throw Error('Name required');
    }
    const current = (a) => {
      const key = addressKey(a);
      return candidates.has(key) ? candidates.get(key) : a.cabinet === cabinetId ? get(a) : undefined;
    };
    function eligible(i, kinds) {
      if (i.target.t !== 'reference') throw Error('Exact reference endpoint required');
      const old = prior?.incidences.find((row) => row.id === i.id);
      if (
        old &&
        old.family === i.family &&
        old.role === i.role &&
        print(valueAst(old.target)) === print(valueAst(i.target))
      )
        return;
      const target = current(i.target.v);
      if (!target || target.status !== 'active' || (kinds && !kinds.includes(target.kind)))
        throw Error('Missing, retired or ineligible new endpoint');
    }
    if (record.kind === 'statement') {
      if (!isUUID(record.address.id)) throw Error('Statement identity must be a GUID');
      const kind = field(record, 'statementKind');
      if (prior && field(prior, 'statementKind') !== kind)
        throw Error('Statement kind identity decision required');
      let extension;
      if (!statementKinds.has(kind)) {
        const row = prepare(
          "SELECT r.* FROM facta_node_index n JOIN facta_record r USING(record_key) WHERE n.record_kind='registered-definition' AND n.label=? AND n.state='active'",
        ).get(kind);
        if (!row) throw Error('Unregistered Statement kind');
        extension = toJSON(readRow(row).fields.definition);
      }
      for (const i of record.incidences) {
        if (!['participant', 'qualifier', 'classifier', 'dimension', 'context'].includes(i.family))
          throw Error('Unsupported Statement role family');
        if (i.target.t === 'reference') eligible(i, ['entity', 'time']);
        else if (i.family !== 'dimension') throw Error('Only a dimension may carry a typed literal');
      }
      if (kind === 'trait') {
        exactly(record, 'participant', 'Subject', 1, 10000);
        for (const i of exactly(record, 'qualifier', 'type-of', 1, 10000)) {
          const concept = current(i.target.v);
          const old = prior?.incidences.find(
            (row) => row.id === i.id && print(valueAst(row.target)) === print(valueAst(i.target)),
          );
          if (!old && (concept?.kind !== 'entity' || field(concept, 'typename') !== 'Concept'))
            throw Error('Trait characteristic requires Concept');
        }
      }
      if (kind === 'relationship') {
        const participants = record.incidences.filter((i) => i.family === 'participant');
        if (participants.length < 2) throw Error('Relationship requires at least two incidences');
        if (field(record, 'relationshipMode') === 'binary') {
          exactly(record, 'participant', 'source', 1);
          exactly(record, 'participant', 'target', 1);
          if (participants.length !== 2) throw Error('Binary relationship cannot silently become n-ary');
        }
        if (prior && field(prior, 'relationshipMode') !== field(record, 'relationshipMode'))
          throw Error('Relationship representation identity decision required');
        if (!record.fields.semanticType) throw Error('Relationship type required');
      }
      if (kind === 'property') {
        exactly(record, 'participant', 'Subject', 1);
        exactly(record, 'classifier', 'property-type', 1);
        if (!record.fields.value) throw Error('Property value required');
      }
      if (kind === 'datapoint' && !record.fields.value) throw Error('DataPoint value required');
      for (const i of findInc(record, 'qualifier', 'at-time')) {
        const old = prior?.incidences.find(
          (row) => row.id === i.id && print(valueAst(row.target)) === print(valueAst(i.target)),
        );
        if (!old && current(i.target.v)?.kind !== 'time') throw Error('At time requires actual Time');
      }
      if (extension) {
        const declared = extension.roles;
        for (const i of record.incidences)
          if (!declared.some((role) => role.family === i.family && role.role === i.role))
            throw Error('Undeclared extension role');
        for (const role of declared) exactly(record, role.family, role.role, role.min, role.max);
        if (extension.valueKind && record.fields.value?.t !== extension.valueKind)
          throw Error('Extension value kind required');
      }
    }
    if (record.kind === 'registered-definition') {
      validateFieldNames(record, ['name', 'definition']);
      const definition = toJSON(record.fields.definition);
      if (
        !/^[-a-zA-Z0-9./]+@[1-9][0-9]*$/.test(field(record, 'name')) ||
        definition.kind !== 'statement' ||
        !Array.isArray(definition.roles) ||
        definition.roles.length > 16 ||
        !definition.roles.every(
          (r) =>
            ['participant', 'qualifier', 'classifier', 'dimension', 'context'].includes(r.family) &&
            typeof r.role === 'string' &&
            Number.isSafeInteger(r.min) &&
            Number.isSafeInteger(r.max) &&
            r.min >= 0 &&
            r.max >= r.min &&
            r.max <= 64,
        )
      )
        throw Error('Unsupported extension declaration');
      if (prior) throw Error('Versioned registration immutable');
      if (
        prepare(
          "SELECT 1 FROM facta_node_index WHERE record_kind='registered-definition' AND label=?",
        ).get(field(record, 'name'))
      )
        throw Error('Registration key already exists');
    }
    if (record.kind === 'dataset-membership' && record.status === 'active') {
      const [dataSet] = exactly(record, 'membership', 'dataset', 1),
        [point] = exactly(record, 'membership', 'datapoint', 1);
      eligible(dataSet, ['dataset']);
      eligible(point, ['statement']);
      if (field(current(point.target.v), 'statementKind') !== 'datapoint')
        throw Error('Membership needs DataPoint');
      const duplicate = prepare(`SELECT n.record_key FROM facta_node_index n
        JOIN facta_incidence_index d ON d.record_key=n.record_key AND d.role_key='dataset' AND d.target_key=?
        JOIN facta_incidence_index p ON p.record_key=n.record_key AND p.role_key='datapoint' AND p.target_key=?
        WHERE n.record_kind='dataset-membership' AND n.state='active' AND n.record_key<>? LIMIT 1`).get(
        addressKey(dataSet.target.v),
        addressKey(point.target.v),
        addressKey(record.address),
      );
      if (duplicate && candidates.get(duplicate.record_key)?.status !== 'retired')
        throw Error('Duplicate DataSet membership');
      for (const other of candidates.values())
        if (
          other &&
          other !== record &&
          other.kind === 'dataset-membership' &&
          other.status === 'active' &&
          findInc(other, 'membership', 'dataset').some(
            (i) => addressKey(i.target.v) === addressKey(dataSet.target.v),
          ) &&
          findInc(other, 'membership', 'datapoint').some(
            (i) => addressKey(i.target.v) === addressKey(point.target.v),
          )
        )
          throw Error('Duplicate DataSet membership');
    }
    if (record.kind === 'evidence') {
      const [statement] = exactly(record, 'evidence', 'statement', 1);
      eligible(statement, ['statement']);
      if (record.fields.recordedSource?.t !== 'reference' || !record.fields.generation)
        throw Error('Recorded documentary source and generation required');
    }
    if (record.kind === 'dataset') {
      const mode = field(record, 'mode');
      if (!['curated', 'query-defined'].includes(mode)) throw Error('Choose DataSet mode');
      if (mode === 'query-defined')
        for (const i of exactly(record, 'definition', 'query', 1)) eligible(i, ['query']);
    }
    if (
      record.kind === 'query' &&
      (typeof field(record, 'definition') !== 'string' || field(record, 'language') !== 'facta-query@1')
    )
      throw Error('Registered inert Query definition required');
    if (record.kind === 'query-execution')
      for (const i of exactly(record, 'execution', 'query', 1)) eligible(i, ['query']);
    if (record.kind === 'query-result-membership') {
      for (const i of exactly(record, 'membership', 'execution', 1)) eligible(i, ['query-execution']);
      exactly(record, 'membership', 'result', 1);
    }
    if (record.kind === 'profile')
      for (const i of exactly(record, 'declaration', 'actor', 1)) eligible(i, ['actor']);
    if (record.kind === 'workspace')
      for (const i of exactly(record, 'arrangement', 'root', 1))
        eligible(i, ['block', 'document-block']);
    if (record.kind === 'application-instance') {
      if (typeof field(record, 'definition') !== 'string')
        throw Error('Application definition required');
      for (const i of exactly(record, 'arrangement', 'workspace', 1)) eligible(i, ['workspace']);
    }
    if (record.kind === 'application-resource-route') {
      for (const i of exactly(record, 'arrangement', 'application', 1))
        eligible(i, ['application-instance']);
      for (const i of exactly(record, 'arrangement', 'resource', 1))
        eligible(i, ['document-block', 'block', 'text-block']);
    }
    if (record.kind === 'placement') {
      for (const i of exactly(record, 'arrangement', 'workspace', 1)) eligible(i, ['workspace']);
      for (const i of exactly(record, 'arrangement', 'application', 1))
        eligible(i, ['application-instance']);
      if (!record.fields.bounds) throw Error('Placement bounds required');
    }
    if (record.kind === 'asset') {
      // The host supplies an existing ordinary Cabinet file. No copy,
      // hashing, placement decision or ownership transfer occurs here.
      validateFieldNames(record, ['path', 'name', 'mime', 'description']);
      if (record.fields.path?.t !== 'string') throw Error('Asset path required');
      const parts = relativeMediaName(field(record, 'path')).split('/');
      if (/^facta\.db(?:-|$)/i.test(parts[0])) throw Error('Reserved engine path');
      let current = root;
      for (const [i, part] of parts.entries()) {
        current = join(current, part);
        const stat = lstatSync(current);
        if (
          i === parts.length - 1
            ? !stat.isFile()
            : !stat.isDirectory() || existsSync(join(current, '.mutable'))
        )
          throw Error('Expected an ordinary bound Cabinet file');
      }
    }
    // Checked native graph structure and provider rules belong to the existing
    // native image owner adapter, not the independent Knowledge writer.
  }

  /** Find or allocate the one physical row number for this qualified
   * address or typed target. Only writers may allocate. A missing target
   * can have a token without an authored record or any access authority. */
  function internIncidenceToken(token) {
    metrics.dictionaryLookups++;
    const existing = prepare('SELECT id FROM facta_address_token WHERE token=?').pluck().get(token);
    if (existing !== undefined) return existing;
    metrics.dictionaryAdds++;
    return Number(
      prepare('INSERT INTO facta_address_token(token) VALUES (?)').run(token).lastInsertRowid,
    );
  }
  /** Install the searchable role of one incidence. Native source keys
   * omit the constant Cabinet and namespace prefix only. Escaping and
   * comparison are the same JSON string spelling as the address codec. */
  function putIncidence(subject, row, target, revision, sortKey = null) {
    prepare('INSERT INTO facta_incidence_compact VALUES (?,?,?,?,?,?,?,?)').run(
      subject,
      row.id,
      row.family,
      row.role,
      internIncidenceToken(target),
      row.order ?? null,
      revision,
      sortKey,
    );
    metrics.requiredRows++;
  }
  /** Erase only one subject's old projection. Remember the former endpoints
   * until the whole transaction is installed so unchanged tokens survive. */
  function eraseProjection(key, id, obsolete) {
    for (const row of prepare(
      'DELETE FROM facta_incidence_compact WHERE record_id=? RETURNING target_id',
    ).all(id))
      obsolete.add(row.target_id);
    prepare('DELETE FROM facta_extent WHERE segment_id=?').run(id);
    prepare('DELETE FROM facta_value_index WHERE record_key=?').run(key);
  }
  function forgetUnusedToken(id) {
    prepare(
      'DELETE FROM facta_address_token WHERE id=? AND NOT EXISTS(SELECT 1 FROM facta_current WHERE physical_id=?) AND NOT EXISTS(SELECT 1 FROM facta_incidence_compact WHERE target_id=?)',
    ).run(id, id, id);
  }
  function putValue(key, path, value, revision) {
    let profile = null,
      numeric = null,
      float = null;
    if (value.t === 'integer') {
      const n = BigInt(value.v);
      if (n >= -(2n ** 63n) && n < 2n ** 63n) {
        profile = 'int64@1';
        numeric = n;
      }
    } else if (value.t === 'binary64') {
      profile = 'binary64@1';
      float = Number(value.v);
    }
    prepare('INSERT INTO facta_value_index VALUES (?,?,?,?,?,?,?,?,?,?)').run(
      key,
      path,
      value.t,
      print(valueAst(value)),
      profile,
      numeric,
      float,
      null,
      null,
      revision,
    );
    metrics.requiredRows++;
    if (value.t === 'range') {
      if (value.v.lower) putValue(key, path + '.lower', value.v.lower, revision);
      if (value.v.upper) putValue(key, path + '.upper', value.v.upper, revision);
      putValue(key, path + '.lower-inclusive', { t: 'boolean', v: value.v.lowerInclusive }, revision);
      putValue(key, path + '.upper-inclusive', { t: 'boolean', v: value.v.upperInclusive }, revision);
    }
  }
  /** Store one current expression and its lookup fields together. During
   * reconstruction renew only the derived columns from that expression. */
  function installBody(subject, record, packed, commitRevision) {
    const type = record.fields.semanticType;
    const typeKind = type
      ? type.t === 'reference'
        ? 'reference'
        : type.t === 'symbol'
          ? 'symbol'
          : 'legacy-string'
      : record.fields.typename
        ? 'legacy-string'
        : null;
    const typeKey = type
      ? type.t === 'reference'
        ? addressKey(type.v)
        : type.v
      : (field(record, 'typename') ?? null);
    const label = field(record, 'name') ?? field(record, 'expression') ?? null;
    const fields = [
      record.address.owner,
      record.address.id,
      record.kind,
      field(record, 'statementKind') ?? null,
      typeKind,
      typeKey,
      typeof label === 'string' ? label : null,
      record.status,
    ];
    if (packed === undefined) {
      prepare(
        'UPDATE facta_current SET logical_owner_key=?,local_id=?,record_kind=?,statement_kind=?,type_kind=?,type_key=?,label=?,state=? WHERE physical_id=?',
      ).run(...fields, subject);
      return;
    }
    prepare(`INSERT INTO facta_current VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(physical_id) DO UPDATE SET revision=excluded.revision,sexp=excluded.sexp,
      commit_revision=excluded.commit_revision,statement_kind=excluded.statement_kind,type_kind=excluded.type_kind,
      type_key=excluded.type_key,label=excluded.label,state=excluded.state`).run(
      subject,
      record.revision,
      packed,
      commitRevision,
      ...fields,
    );
  }
  function putProjection(record, subject) {
    const key = addressKey(record.address);
    for (const row of record.incidences) {
      const target =
        row.target.t === 'reference' ? addressKey(row.target.v) : print(valueAst(row.target));
      putIncidence(subject, row, target, record.revision);
      if (row.target.t !== 'reference')
        putValue(key, 'incidence:' + row.id, row.target, record.revision);
    }
    if (record.kind === 'standoff-property' && record.status === 'active') {
      const header = toJSON(record.fields.wire);
      const target =
        ['mutable/entity-reference@1', 'codex/entity-reference'].includes(header.type) &&
        qualifyEntityReference(header.value, cabinetId);
      if (target)
        putIncidence(
          subject,
          { id: 'derived:value', family: 'native-mark', role: 'referent' },
          addressKey(factaAddress(target.cabinet, 'entity', target.id)),
          record.revision,
          JSON.stringify(record.address.owner) + ' ' + JSON.stringify(record.address.id),
        );
    }
    if (record.kind === 'entity' || record.kind === 'time')
      for (const alias of record.fields.aliases?.v ?? []) {
        const item = toJSON(alias);
        if (typeof item.name === 'string')
          putValue(key, 'alias:' + item.id, string(item.name), record.revision);
      }
    // Native shapes are closed. Preserve explicit count inquiry without
    // treating positions, ordering or other administrative numbers as
    // semantic values. Open extension fields retain the existing typed path
    // contract, including non-orderable exact magnitudes and unit payloads.
    for (const [name, value] of Object.entries(record.fields)) {
      const named = ['value', 'semanticType', 'typename', 'definitionKey', 'relationshipMode'].includes(
        name,
      );
      const comparable = ['integer', 'decimal', 'binary64', 'range', 'quantity'].includes(value.t);
      const native = authorities.native.has(record.kind);
      const count = record.kind === 'document-binding' && name === 'recordCount';
      if (native ? count : named || comparable) putValue(key, name, value, record.revision);
    }
    if (record.kind === 'standoff-segment' && record.status === 'active') {
      const anchor = toJSON(record.fields.anchor);
      if (['range', 'point'].includes(anchor.kind)) {
        const start = anchor.kind === 'range' ? anchor.start : anchor.at,
          end = anchor.kind === 'range' ? anchor.end : anchor.at;
        const header = addressKey(findInc(record, 'segment', 'header')[0].target.v);
        const target = addressKey(findInc(record, 'segment', 'target')[0].target.v);
        // The corresponding incidence targets already exist in this
        // reservation. Reuse their dictionary entries, even during rebuild.
        prepare('INSERT INTO facta_extent VALUES (?,?,?,?,?,?,?,?,?)').run(
          subject,
          internIncidenceToken(header),
          internIncidenceToken(target),
          field(record, 'generation'),
          anchor.kind,
          start,
          end,
          anchor.kind === 'point' ? anchor.affinity : null,
          record.revision,
        );
        metrics.requiredRows++;
      }
    }
  }
  function setCoverage(key, generation, state, diagnostic = null) {
    prepare(
      "INSERT INTO facta_coverage_index VALUES ('text',?,?,?,?) ON CONFLICT(projection_key,scope_key) DO UPDATE SET generation=excluded.generation,state=excluded.state,diagnostic=excluded.diagnostic",
    ).run(key, generation, state, diagnostic);
  }
  function textFor(record) {
    if (!record || record.status !== 'active') return '';
    return record.kind === 'text-block'
      ? (field(record, 'text') ?? '')
      : ['entity', 'time', 'statement'].includes(record.kind)
        ? [field(record, 'name'), field(record, 'expression'), field(record, 'description')]
            .filter((v) => typeof v === 'string')
            .join(' ')
        : '';
  }
  function publishSecondary(changed) {
    try {
      db.transaction(() => {
        fault?.('secondary');
        for (const { key, record, rowid } of changed) {
          prepare('DELETE FROM facta_text_index WHERE rowid=?').run(rowid);
          const text = textFor(record);
          if (text) {
            prepare(
              'INSERT INTO facta_text_index(rowid,record_key,source_revision,acknowledged_generation,text) VALUES (?,?,?,?,?)',
            ).run(rowid, key, record.revision, String(record.revision), text);
            metrics.ftsRows++;
          }
          if (record) setCoverage(key, String(record.revision), 'current');
          else
            prepare("DELETE FROM facta_coverage_index WHERE projection_key='text' AND scope_key=?").run(
              key,
            );
        }
      }).immediate();
    } catch (failure) {
      // Required transaction already records stale coverage. Do not veto it
      // even if the independent diagnostic write is unavailable.
      try {
        db.transaction(() => {
          for (const { key, record } of changed)
            setCoverage(key, String(record?.revision ?? 0), 'stale', failure.message);
        }).immediate();
      } catch {}
    }
  }
  /** Reserve the writer, check current authority and revisions, and replace
   * only the affected bodies. Required projections commit with them. Return
   * a transient acknowledgement. Never persist or replay the request. */
  function commit(ticket, request, nativeAdmission) {
    const grant = admit(ticket);
    if (
      !isUUID(request.operationId) ||
      typeof request.origin !== 'string' ||
      !Array.isArray(request.changes) ||
      !request.changes.length ||
      request.changes.length > maxChanges
    )
      throw Error('Invalid bounded operation');
    const actorKey = grant.actor ? addressKey(grant.actor) : null;
    const reservationStart = performance.now();
    const outcome = db
      .transaction(() => {
        admit(ticket);
        if (request.origin !== grant.origin || participation.get(grant.origin) !== grant)
          throw Error('Original participation retired');
        if (grant.actor && get(grant.actor)?.status !== 'active') throw Error('Actor no longer active');
        fault?.('before-install');
        const validationStart = performance.now();
        const candidates = new Map(),
          before = new Map(),
          rowids = new Map(),
          changed = [];
        const now = new Date().toISOString();
        for (const change of request.changes) {
          const key = checkedLocal(change.address);
          if (candidates.has(key)) throw Error('Duplicate affected record');
          const row = getRow(key),
            current = readRow(row);
          if (row) rowids.set(key, row.physical_row);
          if ((current?.revision ?? null) !== change.expected)
            throw error('changed', 'Expected record revision differs');
          before.set(key, current);
          if (change.delete) {
            if (
              grant.role !== 'native' ||
              !current ||
              !authorities.native.has(current.kind) ||
              current.address.owner !== grant.scope
            )
              throw Error('Native withdrawal requires owning grant');
            candidates.set(key, undefined);
            continue;
          }
          const next = {
            address: change.address,
            kind: change.kind,
            fields: change.fields ?? {},
            incidences: change.incidences ?? [],
            status: change.status ?? 'active',
            revision: current ? current.revision + 1 : 0,
            attribution: {
              createdUtc: current?.attribution.createdUtc ?? now,
              creationActor: current?.attribution.creationActor ?? actorKey,
              modifiedUtc: now,
              amendmentActor: actorKey,
            },
          };
          candidates.set(key, next);
        }
        if (grant.role === 'native') {
          if (typeof nativeAdmission !== 'function')
            throw Error('Native writer needs actual image admission');
          nativeAdmission(candidates, before);
        }
        for (const [key, record] of candidates)
          if (record) validateRecord(record, before.get(key), grant, candidates);
        metrics.validationMs += performance.now() - validationStart;
        const revision = prepare(
          'UPDATE facta_meta SET commit_revision=commit_revision+1 WHERE singleton=1 RETURNING commit_revision',
        )
          .pluck()
          .get();
        const obsolete = new Set();
        for (const [key, record] of candidates) {
          const subject = rowids.get(key) ?? internIncidenceToken(key);
          if (rowids.has(key)) eraseProjection(key, subject, obsolete);
          if (!record) {
            prepare('DELETE FROM facta_current WHERE physical_id=?').run(subject);
            obsolete.add(subject);
          } else {
            const started = performance.now(),
              sexp = serializeRecord(record);
            metrics.codecMs += performance.now() - started;
            const encoding = performance.now(),
              packed = packCurrent(sexp);
            metrics.packMs += performance.now() - encoding;
            metrics.encodedRecordBytes += Buffer.byteLength(packed);
            installBody(subject, record, packed, revision);
            metrics.canonicalBytesWritten += Buffer.byteLength(sexp);
            const start = performance.now();
            putProjection(record, subject);
            metrics.projectionMs += performance.now() - start;
          }
          metrics.canonicalWrites++;
          if (textFor(record) || textFor(before.get(key))) {
            setCoverage(key, String(record?.revision ?? 0), 'stale');
            changed.push({ key, record, rowid: subject });
          }
        }
        for (const id of obsolete) forgetUnusedToken(id);
        fault?.('required');
        return { revision, changed };
      })
      .immediate();
    metrics.reservationMs += performance.now() - reservationStart;
    if (request.changes.some((c) => c.kind === 'entity' || c.kind === 'time')) entityChanges++;
    metrics.commits++;
    const secondaryStarted = performance.now();
    publishSecondary(outcome.changed);
    metrics.secondaryMs += performance.now() - secondaryStarted;
    try {
      fault?.('after-commit');
    } catch (cause) {
      throw Object.assign(Error('Committed result acknowledgement unavailable'), {
        code: 'uncertain',
        cause,
      });
    }
    return { revision: outcome.revision, generation: request.checkpoint?.generation };
  }
  function changesFor(records) {
    return records.map((record) => ({
      address: record.address,
      expected: get(record.address)?.revision ?? null,
      kind: record.kind,
      fields: record.fields,
      incidences: record.incidences,
      status: record.status,
    }));
  }
  function write(ticket, records, options = {}) {
    admit(ticket);
    return commit(
      ticket,
      {
        operationId: options.operationId ?? randomUUID(),
        origin: options.origin ?? ticket.origin,
        changes: changesFor(records),
      },
      options.nativeAdmission,
    );
  }
  /** Read exactly the active owner projection inside the caller's snapshot.
   * Charge one decode per physical row. Return detached proofs and metadata,
   * never keep row buffers or payloads on a store or resident cache. */
  function readCheckpointOwner(owner, trace) {
    live();
    if (!db.inTransaction) throw Error('Checkpoint requires a read snapshot');
    metrics.ownerScans++;
    const started = performance.now();
    // Select the owner by indexed membership. Composition is derived after decoding.
    const rows = prepare(
      "SELECT r.*,r.revision AS source_revision FROM facta_record r WHERE r.logical_owner_key=? AND r.state='active'",
    ).all(owner);
    trace.ownerSqlMs = performance.now() - started;
    trace.bufferMemory = process.memoryUsage();
    return rows.map((row) => {
      const before = performance.now();
      const source = unpackCurrent(row.sexp);
      metrics.unpackMs += performance.now() - before;
      metrics.decodedBytes += Buffer.byteLength(source);
      trace.physicalBytes += Buffer.byteLength(row.sexp);
      if (Buffer.isBuffer(row.sexp)) trace.inflates++;
      const decoding = performance.now();
      const proof = parseCheckpointRecord(source);
      metrics.codecMs += performance.now() - decoding;
      metrics.canonicalReads++;
      if (
        proof.key !== row.record_key ||
        proof.record.address.owner !== owner ||
        proof.record.address.cabinet !== cabinetId ||
        proof.record.status !== 'active' ||
        proof.record.revision !== row.revision ||
        row.source_revision !== row.revision ||
        proof.record.kind !== row.record_kind
      )
        throw Error('Checkpoint envelope mismatch');
      return { ...proof, commit: row.commit_revision };
    });
  }
  function readOwner(owner) {
    metrics.ownerScans++;
    live();
    return prepare(
      "SELECT r.* FROM facta_record r WHERE r.logical_owner_key=? AND r.state='active' ORDER BY r.record_key",
    )
      .all(owner)
      .map(readRow);
  }
  function readRecords(keys) {
    live();
    if (keys.length > 1024) throw Error('Bounded record partition required');
    return prepare('SELECT r.* FROM json_each(?) p JOIN facta_record r ON r.record_key=p.value')
      .all(JSON.stringify(keys))
      .map(readRow);
  }
  /** Rebuild derived indexes in bounded physical row pages. Canonical bodies
   * stay untouched. Required projection reservation spans rebuild;
   * optional FTS publication uses separate bounded transactions. */
  function rebuild() {
    live();
    const page = (after) =>
      prepare(
        'SELECT physical_id AS physical_row,* FROM facta_record WHERE record_key>? ORDER BY record_key LIMIT 256',
      ).all(after);
    db.transaction(() => {
      for (const table of [
        'facta_extent',
        'facta_incidence_compact',
        'facta_value_index',
        'facta_coverage_index',
      ])
        prepare('DELETE FROM ' + table).run();
      prepare(
        'DELETE FROM facta_address_token WHERE NOT EXISTS(SELECT 1 FROM facta_current WHERE physical_id=facta_address_token.id)',
      ).run();
      let after = '';
      while (true) {
        const rows = page(after);
        if (!rows.length) break;
        for (const row of rows) {
          const record = readRow(row);
          installBody(row.physical_id, record);
          putProjection(record, row.physical_id);
          if (textFor(record)) setCoverage(row.record_key, String(record.revision), 'stale');
        }
        after = rows.at(-1).record_key;
      }
      prepare('DELETE FROM facta_text_index').run();
    }).immediate();
    let after = '';
    while (true) {
      const rows = page(after);
      if (!rows.length) break;
      const changed = [];
      for (const row of rows) {
        const record = readRow(row);
        if (textFor(record)) changed.push({ key: row.record_key, record, rowid: row.physical_row });
      }
      if (changed.length) publishSecondary(changed);
      after = rows.at(-1).record_key;
    }
  }
  return {
    cabinetId,
    root,
    activation,
    profile,
    db,
    metrics,
    entityVersion,
    prepare,
    live,
    roleGrant,
    revoke,
    admit,
    /** Explicit canonical export reads authoritative cells independently of all projections. */
    exportCanonical(key) {
      const row = getRow(key);
      if (!row) return;
      readRow(row);
      return unpackCurrent(row.sexp);
    },
    get,
    getKey,
    readCheckpointOwner,
    readRecords,
    readOwner,
    commit,
    write,
    changesFor,
    rebuild,
    revision: () => prepare('SELECT commit_revision FROM facta_meta').pluck().get(),
    close() {
      if (active) {
        active = false;
        participation.clear();
        db.close();
      }
    },
  };
}
