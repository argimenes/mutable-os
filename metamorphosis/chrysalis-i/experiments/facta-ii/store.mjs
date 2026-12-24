/** Facta's sole authoritative Cabinet store and scoped admission owner.
 * Runtime grants and participation are in memory; canonical expressions,
 * immutable blobs and receipts are durable. All mutations use one SQLite
 * reservation; required indexes share it, FTS is independently recoverable.
 * Glossary: ../../../ontology/glossary.md#concept-cabinet, #term-revision, #term-commit.
 */
import Database from 'better-sqlite3';
import { qualifyEntityReference } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { mkdirSync, readdirSync, lstatSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  address, addressKey, parseAddressKey, parseCheckpointRecord, parseRecord, serializeRecord, print, valueAst,
  fromJSON, toJSON, field, digest, isUUID, decodeValue, parse, string,
} from './codec.mjs';

import {economySchema,profiles,packText,unpackText,maxRecordBytes,maxReceiptBytes} from './economy-format.mjs';
const requiredTables = ['facta_meta','facta_record','facta_blob','facta_receipt','facta_node_index','facta_incidence_index',
  'facta_value_index','facta_text_index','facta_standoff_index','facta_coverage_index','facta_blob_ref_index'];
const extensionTables = ['facta_text_index_data','facta_text_index_idx','facta_text_index_content','facta_text_index_docsize','facta_text_index_config'];
const authorities = {
  knowledge: new Set(['entity','time','statement','evidence','dataset','dataset-membership','graph-mark-binding']),
  native: new Set(['document-block','text-block','block','block-relation','block-property','standoff-property','standoff-segment','document-binding','source-binding']),
  inquiry: new Set(['query','query-execution','query-result-membership']),
  identification: new Set(['actor','profile']),
  vocabulary: new Set(['registered-definition']),
  arrangement: new Set(['workspace','application-instance','application-resource-route','placement']),
  media: new Set(['asset']),
};
const statementKinds = new Set(['claim','trait','relationship','property','datapoint']);
const maxChanges = 1024; // Experimental bounded batch count, not a production tuning claim.
const maxRequestBytes = maxReceiptBytes;

function error(code, message) { return Object.assign(Error(message), { code }); }
export function factaAddress(cabinet, kind, id, owner = null) {
  const namespace = kind === 'entity' || kind === 'time' ? 'facta/entity@1' :
    ['document-block','text-block','block'].includes(kind) ? 'facta/block@1' : 'facta/' + kind + '@1';
  return address(cabinet, namespace, owner, id);
}
function checkedDirectory(directory, create) {
  const root = resolve(directory);
  if (create && !existsSync(root)) mkdirSync(root, { recursive: true });
  if (!lstatSync(root).isDirectory() || lstatSync(root).isSymbolicLink()) throw Error('Choose a disposable Facta directory');
  const files = readdirSync(root);
  if (create && files.length) throw Error('Facta establishment requires an empty disposable directory');
  if (!create && (!files.includes('facta.db') || files.some(name => !['facta.db','facta.db-wal','facta.db-shm','facta.db-journal'].includes(name))))
    throw Error('Refused non-Facta or parallel persistence directory');
  for (const name of files) if (!lstatSync(join(root,name)).isFile()) throw Error('Refused nonregular Facta substrate');
  return root;
}

/** Open one fresh or already established experimental Cabinet. The returned
 * composition authority is trusted server-side; only its narrow grants cross
 * into consumers. A legacy SQLite or native file cannot enter this opener. */
export function openFactaCabinet(directory, { create = false, cabinetId = randomUUID(), fault, profile = create?'combined':undefined } = {}) {
  const root = checkedDirectory(directory, create);
  const db = new Database(join(root, 'facta.db'), { fileMustExist: !create });
  if (create) {
    db.exec(economySchema(profile));
    db.prepare('INSERT INTO facta_meta VALUES (1,?,4,0)').run(cabinetId);
  }
  try {
    const tables = db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'").pluck().all();
    if(!tables.includes('facta_format'))throw Error('Refused non-Economy Cabinet; establish a fresh disposable store');
    const format=db.prepare('SELECT * FROM facta_format WHERE singleton=1').get();
    if(!format||!profiles[format.profile]||format.codec!=='utf8-deflate-raw-sha256@1'||(profile&&profile!==format.profile))
      throw Error('Unknown or substituted Economy I format');
    profile=format.profile;
    const expectedTables=[...requiredTables.filter(name=>!profiles[profile].addresses||name!=='facta_incidence_index').map(name=>profiles[profile].compact && name==='facta_standoff_index'?'facta_extent':name),'facta_format',
      ...(profiles[profile].addresses?['facta_incidence_compact','facta_address_token']:[])];
    if(expectedTables.some(name=>!tables.includes(name))||tables.some(name=>!expectedTables.includes(name)&&!extensionTables.includes(name)))
      throw Error('Refused non-Facta canonical tables');
    const meta = db.prepare('SELECT * FROM facta_meta WHERE singleton=1').get();
    if (!meta || meta.format_version !== 4 || !isUUID(meta.cabinet_id)) throw Error('Economy II requires fresh format 4 metadata');
    cabinetId = meta.cabinet_id;
  } catch (cause) { db.close(); throw cause; }
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = FULL');

  const flags=profiles[profile];
  let active = true;
  const activation = randomUUID();
  const grants = new WeakMap();
  const participation = new Map();
  // Cumulative counts for this store activation. Owner enumerations include
  // explicit restore/export. Point lookups count only verified existing rows.
  const metrics = { ownerScans:0, decodedBytes:0, validationMs:0, requestMs:0, canonicalReads: 0, canonicalWrites: 0, canonicalBytesWritten: 0, requiredRows: 0,
    ftsRows: 0, commits: 0, codecMs: 0, projectionMs: 0, packMs:0, unpackMs:0, receiptMs:0, reservationMs:0, secondaryMs:0, dictionaryAdds:0, dictionaryLookups:0, encodedRecordBytes:0, encodedReceiptBytes:0 };
  const statements = new Map();
  const prepare = sql => {
    let statement = statements.get(sql);
    if (!statement) { statement = db.prepare(sql); if(statements.size>=256)statements.clear(); statements.set(sql, statement); }
    return statement;
  };
  function live() { if (!active) throw error('unavailable','Facta activation retired'); }
  function checkedLocal(a) {
    const key = addressKey(a);
    if (a.cabinet !== cabinetId) throw Error('Foreign Cabinet write/read address');
    return key;
  }
  function readRow(row) {
    if (!row) return;
    metrics.canonicalReads++;
    const started=performance.now(),sexp=unpackText(row.sexp,maxRecordBytes);
    metrics.unpackMs+=performance.now()-started;
    metrics.decodedBytes+=Buffer.byteLength(sexp);
    if (digest(sexp) !== row.digest) throw Error('Canonical digest mismatch');
    const before = performance.now();
    const record = parseRecord(sexp);
    metrics.codecMs += performance.now() - before;
    if (addressKey(record.address) !== row.record_key || record.revision !== row.revision) throw Error('Canonical envelope mismatch');
    return record;
  }
  const getRow = key => prepare('SELECT rowid AS physical_row,* FROM facta_record WHERE record_key=?').get(key);
  const get = a => { live(); return readRow(getRow(checkedLocal(a))); };
  const getKey = key => { live(); return readRow(getRow(key)); };
  function roleGrant(role, actor, scope = null) {
    live();
    if (!authorities[role] && role !== 'reader') throw Error('Unknown scoped authority');
    if(actor===null&&!['identification','reader'].includes(role))throw Error('Declared Actor required for mutation');
    if (actor !== null) {
      const known = get(actor);
      if (known?.kind !== 'actor' || known.status !== 'active') throw Error('Declare an active Actor');
    }
    const origin = randomUUID();
    const ticket = Object.freeze({ role, origin, activation });
    const data = { role, actor, scope, origin, activation, retired: false };
    grants.set(ticket, data); participation.set(origin, data);
    return ticket;
  }
  function admit(ticket, role) {
    live();
    const grant = grants.get(ticket);
    if (!grant || grant.retired || grant.activation !== activation || (role && grant.role !== role))
      throw error('unavailable','Current scoped Facta grant required');
    return grant;
  }
  function revoke(ticket) {
    const g = grants.get(ticket);
    if (g) { g.retired = true; participation.delete(g.origin); }
  }

  function validateFieldNames(record, allowed) {
    for (const name of Object.keys(record.fields)) if (!allowed.includes(name)) throw Error('Unsupported field ' + name);
  }
  function findInc(record, family, role) {
    return record.incidences.filter(row => row.family === family && row.role === role);
  }
  function exactly(record, family, role, min, max = min) {
    const rows = findInc(record,family,role);
    if (rows.length < min || rows.length > max) throw Error('Invalid role cardinality: ' + family + '/' + role);
    return rows;
  }
  function validateRecord(record, prior, grant, candidates) {
    if (!authorities[grant.role]?.has(record.kind)) throw Error('Authority cannot write ' + record.kind);
    checkedLocal(record.address);
    const expectedNamespace=factaAddress(cabinetId,record.kind,record.address.id,record.address.owner).namespace;
    if(record.address.namespace!==expectedNamespace && !(record.kind==='statement'&&['facta/legacy-binary@1','facta/historical-assertion@1'].includes(record.address.namespace)))
      throw Error('Record address namespace and kind differ');
    if (grant.role === 'native' && record.address.owner !== grant.scope) throw Error('Native grant pinned to another owner');
    if (grant.role !== 'native' && record.address.owner !== null && !['placement'].includes(record.kind))
      throw Error('Independent record cannot acquire a native owner');
    if (prior && prior.kind !== record.kind) throw Error('Record kind cannot be silently replaced');
    if (record.kind === 'actor' || record.kind === 'entity' || record.kind === 'time') {
      if (!isUUID(record.address.id)) throw Error('Independent Entity/Actor requires GUID');
      if (typeof field(record,'name') !== 'string' || !field(record,'name').trim()) throw Error('Name required');
    }
    const current = a => {
      const key = addressKey(a);
      return candidates.has(key) ? candidates.get(key) : a.cabinet === cabinetId ? get(a) : undefined;
    };
    function eligible(i, kinds) {
      if (i.target.t !== 'reference') throw Error('Exact reference endpoint required');
      const old = prior?.incidences.find(row => row.id === i.id);
      if (old && old.family === i.family && old.role === i.role && print(valueAst(old.target)) === print(valueAst(i.target))) return;
      const target = current(i.target.v);
      if (!target || target.status !== 'active' || (kinds && !kinds.includes(target.kind))) throw Error('Missing, retired or ineligible new endpoint');
    }
    if (record.kind === 'statement') {
      if (!isUUID(record.address.id)) throw Error('Statement identity must be a GUID');
      const kind = field(record,'statementKind');
      if (prior && field(prior,'statementKind') !== kind) throw Error('Statement kind identity decision required');
      let extension;
      if (!statementKinds.has(kind)) {
        const row = prepare("SELECT r.* FROM facta_node_index n JOIN facta_record r USING(record_key) WHERE n.record_kind='registered-definition' AND n.label=? AND n.state='active'").get(kind);
        if (!row) throw Error('Unregistered Statement kind');
        extension = toJSON(readRow(row).fields.definition);
      }
      for (const i of record.incidences) {
        if (!['participant','qualifier','classifier','dimension','context'].includes(i.family)) throw Error('Unsupported Statement role family');
        if (i.target.t === 'reference') eligible(i, ['entity','time']);
        else if (i.family !== 'dimension') throw Error('Only a dimension may carry a typed literal');
      }
      if (kind === 'trait') {
        exactly(record,'participant','Subject',1,10000);
        for (const i of exactly(record,'qualifier','type-of',1,10000)) {
          const concept = current(i.target.v);
          const old = prior?.incidences.find(row => row.id === i.id && print(valueAst(row.target))===print(valueAst(i.target)));
          if (!old && (concept?.kind !== 'entity' || field(concept,'typename') !== 'Concept')) throw Error('Trait characteristic requires Concept');
        }
      }
      if (kind === 'relationship') {
        const participants = record.incidences.filter(i => i.family === 'participant');
        if (participants.length < 2) throw Error('Relationship requires at least two incidences');
        if (field(record,'relationshipMode') === 'binary') {
          exactly(record,'participant','source',1); exactly(record,'participant','target',1);
          if (participants.length !== 2) throw Error('Binary relationship cannot silently become n-ary');
        }
        if (prior && field(prior,'relationshipMode') !== field(record,'relationshipMode')) throw Error('Relationship representation identity decision required');
        if (!record.fields.semanticType) throw Error('Relationship type required');
      }
      if (kind === 'property') {
        exactly(record,'participant','Subject',1);
        exactly(record,'classifier','property-type',1);
        if (!record.fields.value) throw Error('Property value required');
      }
      if (kind === 'datapoint' && !record.fields.value) throw Error('DataPoint value required');
      for (const i of findInc(record,'qualifier','at-time')) {
        const old = prior?.incidences.find(row => row.id === i.id && print(valueAst(row.target))===print(valueAst(i.target)));
        if (!old && current(i.target.v)?.kind !== 'time') throw Error('At time requires actual Time');
      }
      if (extension) {
        const declared = extension.roles;
        for (const i of record.incidences) if (!declared.some(role => role.family===i.family && role.role===i.role)) throw Error('Undeclared extension role');
        for (const role of declared) exactly(record,role.family,role.role,role.min,role.max);
        if (extension.valueKind && record.fields.value?.t !== extension.valueKind) throw Error('Extension value kind required');
      }
    }
    if (record.kind === 'registered-definition') {
      validateFieldNames(record,['name','definition']);
      const definition = toJSON(record.fields.definition);
      if (!/^[-a-zA-Z0-9./]+@[1-9][0-9]*$/.test(field(record,'name')) ||
          definition.kind !== 'statement' || !Array.isArray(definition.roles) || definition.roles.length > 16 ||
          !definition.roles.every(r=>['participant','qualifier','classifier','dimension','context'].includes(r.family) &&
            typeof r.role==='string' && Number.isSafeInteger(r.min) && Number.isSafeInteger(r.max) && r.min>=0 && r.max>=r.min && r.max<=64))
        throw Error('Unsupported extension declaration');
      if (prior) throw Error('Versioned registration immutable');
      if (prepare("SELECT 1 FROM facta_node_index WHERE record_kind='registered-definition' AND label=?").get(field(record,'name')))
        throw Error('Registration key already exists');
    }
    if (record.kind === 'dataset-membership' && record.status === 'active') {
      const [dataSet] = exactly(record,'membership','dataset',1), [point] = exactly(record,'membership','datapoint',1);
      eligible(dataSet,['dataset']); eligible(point,['statement']);
      if (field(current(point.target.v),'statementKind') !== 'datapoint') throw Error('Membership needs DataPoint');
      const duplicate = prepare(`SELECT n.record_key FROM facta_node_index n
        JOIN facta_incidence_index d ON d.record_key=n.record_key AND d.role_key='dataset' AND d.target_key=?
        JOIN facta_incidence_index p ON p.record_key=n.record_key AND p.role_key='datapoint' AND p.target_key=?
        WHERE n.record_kind='dataset-membership' AND n.state='active' AND n.record_key<>? LIMIT 1`)
        .get(addressKey(dataSet.target.v), addressKey(point.target.v), addressKey(record.address));
      if (duplicate && candidates.get(duplicate.record_key)?.status !== 'retired') throw Error('Duplicate DataSet membership');
      for (const other of candidates.values()) if (other && other !== record && other.kind==='dataset-membership' && other.status==='active' &&
          findInc(other,'membership','dataset').some(i=>addressKey(i.target.v)===addressKey(dataSet.target.v)) &&
          findInc(other,'membership','datapoint').some(i=>addressKey(i.target.v)===addressKey(point.target.v))) throw Error('Duplicate DataSet membership');
    }
    if (record.kind === 'evidence') {
      const [statement] = exactly(record,'evidence','statement',1);
      eligible(statement,['statement']);
      if (record.fields.recordedSource?.t !== 'reference' || !record.fields.generation) throw Error('Recorded documentary source and generation required');
    }
    if(record.kind==='dataset'){
      const mode=field(record,'mode');
      if(!['curated','query-defined'].includes(mode))throw Error('Choose DataSet mode');
      if(mode==='query-defined')for(const i of exactly(record,'definition','query',1))eligible(i,['query']);
    }
    if(record.kind==='query' && (typeof field(record,'definition')!=='string'||field(record,'language')!=='facta-query@1'))throw Error('Registered inert Query definition required');
    if(record.kind==='query-execution')for(const i of exactly(record,'execution','query',1))eligible(i,['query']);
    if(record.kind==='query-result-membership'){
      for(const i of exactly(record,'membership','execution',1))eligible(i,['query-execution']);
      exactly(record,'membership','result',1);
    }
    if(record.kind==='profile')for(const i of exactly(record,'declaration','actor',1))eligible(i,['actor']);
    if(record.kind==='workspace')for(const i of exactly(record,'arrangement','root',1))eligible(i,['block','document-block']);
    if(record.kind==='application-instance'){
      if(typeof field(record,'definition')!=='string')throw Error('Application definition required');
      for(const i of exactly(record,'arrangement','workspace',1))eligible(i,['workspace']);
    }
    if(record.kind==='application-resource-route'){
      for(const i of exactly(record,'arrangement','application',1))eligible(i,['application-instance']);
      for(const i of exactly(record,'arrangement','resource',1))eligible(i,['document-block','block','text-block']);
    }
    if(record.kind==='placement'){
      for(const i of exactly(record,'arrangement','workspace',1))eligible(i,['workspace']);
      for(const i of exactly(record,'arrangement','application',1))eligible(i,['application-instance']);
      if(!record.fields.bounds)throw Error('Placement bounds required');
    }
    if (record.kind === 'asset' && record.fields.blob) {
      if (record.fields.blob.t !== 'blob-ref' || !prepare('SELECT 1 FROM facta_blob WHERE digest=?').get(record.fields.blob.v)) throw Error('Missing managed asset bytes');
    }
    // Checked native graph structure and provider rules belong to the existing
    // native image owner adapter, not the independent Knowledge writer.
  }

  /** Allocate a dictionary token only within projection installation. The
   * dictionary is derived and has no public identity or read-side allocation. */
  function internIncidenceToken(token) {
    metrics.dictionaryLookups++;
    const existing=prepare('SELECT id FROM facta_address_token WHERE token=?').pluck().get(token);
    if(existing!==undefined)return existing;
    metrics.dictionaryAdds++;
    return Number(prepare('INSERT INTO facta_address_token(token) VALUES (?)').run(token).lastInsertRowid);
  }
  /** Resolve the already installed canonical subject. The signed SQL
   * identity is private and never accepted from a caller or a receipt. */
  function physicalSubject(key) {
    const id=prepare('SELECT physical_id FROM facta_record WHERE record_key=?').pluck().get(key);
    if(!Number.isSafeInteger(id))throw Error('Missing or unsafe physical record key');
    return id;
  }
  function putIncidence(key,id,family,role,target,order,revision) {
    if(flags.addresses){
      const recordId=flags.compact?physicalSubject(key):internIncidenceToken(key),targetId=internIncidenceToken(target);
      prepare('INSERT INTO facta_incidence_compact VALUES (?,?,?,?,?,?,?,?)').run(recordId,id,family,role,targetId,order,revision,
        family==='native-mark'&&role==='referent'?key:null);
    }else prepare('INSERT INTO facta_incidence_index VALUES (?,?,?,?,?,?,?)').run(key,id,family,role,target,order,revision);
  }
  function eraseProjection(key) {
    if(flags.compact){
      prepare('DELETE FROM facta_incidence_compact WHERE record_id=(SELECT physical_id FROM facta_record WHERE record_key=?)').run(key);
      prepare('DELETE FROM facta_extent WHERE segment_id=(SELECT physical_id FROM facta_record WHERE record_key=?)').run(key);
    }else if(flags.addresses)prepare('DELETE FROM facta_incidence_compact WHERE record_id=(SELECT id FROM facta_address_token WHERE token=?)').run(key);
    for (const table of ['facta_node_index',...(!flags.addresses?['facta_incidence_index']:[]),'facta_value_index',...(flags.compact?[]:['facta_standoff_index']),'facta_blob_ref_index'])
      prepare('DELETE FROM '+table+' WHERE '+(table==='facta_standoff_index'?'segment_key':'record_key')+'=?').run(key);
  }
  function putValue(key, path, value, revision) {
    let profile = null, numeric = null, float = null;
    if (value.t === 'integer') {
      const n = BigInt(value.v);
      if (n >= -(2n**63n) && n < 2n**63n) { profile='int64@1'; numeric=n; }
    } else if (value.t === 'binary64') { profile='binary64@1'; float=Number(value.v); }
    prepare('INSERT INTO facta_value_index VALUES (?,?,?,?,?,?,?,?,?,?)')
      .run(key,path,value.t,print(valueAst(value)),profile,numeric,float,null,null,revision);
    metrics.requiredRows++;
    if (value.t === 'range') {
      if (value.v.lower) putValue(key,path+'.lower',value.v.lower,revision);
      if (value.v.upper) putValue(key,path+'.upper',value.v.upper,revision);
      putValue(key,path+'.lower-inclusive',{t:'boolean',v:value.v.lowerInclusive},revision);
      putValue(key,path+'.upper-inclusive',{t:'boolean',v:value.v.upperInclusive},revision);
    }
    if (value.t === 'blob-ref') {
      prepare('INSERT INTO facta_blob_ref_index VALUES (?,?,?)').run(key,path,value.v);
      metrics.requiredRows++;
    }
  }
  function putProjection(record) {
    const key = addressKey(record.address);
    const type = record.fields.semanticType;
    const typeKind = type ? type.t==='reference'?'reference':type.t==='symbol'?'symbol':'legacy-string' :
      record.fields.typename?'legacy-string':null;
    const typeKey = type ? type.t==='reference'?addressKey(type.v):type.v : field(record,'typename')??null;
    const label = field(record,'name') ?? field(record,'expression') ?? null;
    prepare('INSERT INTO facta_node_index VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(key,record.address.namespace,record.address.owner,record.address.id,
      record.kind,field(record,'statementKind')??null,typeKind,typeKey,typeof label==='string'?label:null,record.status,record.revision);
    metrics.requiredRows++;
    for (const row of record.incidences) {
      const target = row.target.t==='reference'?addressKey(row.target.v):print(valueAst(row.target));
      putIncidence(key,row.id,row.family,row.role,target,row.order??null,record.revision);
      metrics.requiredRows++;
      if (row.target.t!=='reference') putValue(key,'incidence:'+row.id,row.target,record.revision);
    }
    if(record.kind==='standoff-property'&&record.status==='active'){
      const header=toJSON(record.fields.wire);
      const target=['mutable/entity-reference@1','codex/entity-reference'].includes(header.type)&&qualifyEntityReference(header.value,cabinetId);
      if(target){putIncidence(key,'derived:value','native-mark','referent',
        addressKey(factaAddress(target.cabinet,'entity',target.id)),null,record.revision);metrics.requiredRows++;}
    }
    if (record.kind==='entity'||record.kind==='time') for(const alias of record.fields.aliases?.v??[]){
      const item=toJSON(alias);if(typeof item.name==='string')putValue(key,'alias:'+item.id,string(item.name),record.revision);
    }
    // Native shapes are closed. Preserve explicit count inquiry without
    // treating positions, ordering or other administrative numbers as
    // semantic values. Open extension fields retain the existing typed path
    // contract, including non-orderable exact magnitudes and unit payloads.
    for (const [name,value] of Object.entries(record.fields)) {
      const named=['value','semanticType','typename','blob','definitionKey','relationshipMode'].includes(name);
      const comparable=['integer','decimal','binary64','range','quantity','blob-ref'].includes(value.t);
      const native=authorities.native.has(record.kind);
      const count=record.kind==='document-binding' && name==='recordCount';
      if (flags.values && native ? count : named || comparable) putValue(key,name,value,record.revision);
    }
    if (record.kind==='standoff-segment' && record.status==='active') {
      const anchor = toJSON(record.fields.anchor);
      if (['range','point'].includes(anchor.kind)) {
        const start = anchor.kind==='range'?anchor.start:anchor.at, end = anchor.kind==='range'?anchor.end:anchor.at;
        const header=addressKey(findInc(record,'segment','header')[0].target.v);
        const target=addressKey(findInc(record,'segment','target')[0].target.v);
        // The corresponding incidence targets already exist in this
        // reservation. Reuse their dictionary entries, even during rebuild.
        const joins=flags.compact?[physicalSubject(key),internIncidenceToken(header),internIncidenceToken(target)]:[key,header,target];
        prepare('INSERT INTO '+(flags.compact?'facta_extent':'facta_standoff_index')+' VALUES (?,?,?,?,?,?,?,?,?)').run(...joins,
          field(record,'generation'),anchor.kind,start,end,anchor.kind==='point'?anchor.affinity:null,record.revision);
        metrics.requiredRows++;
      }
    }
  }
  function setCoverage(key, generation, state, diagnostic = null) {
    prepare("INSERT INTO facta_coverage_index VALUES ('text',?,?,?,?) ON CONFLICT(projection_key,scope_key) DO UPDATE SET generation=excluded.generation,state=excluded.state,diagnostic=excluded.diagnostic")
      .run(key,generation,state,diagnostic);
  }
  function textFor(record) {
    if (!record || record.status!=='active') return '';
    return record.kind==='text-block' ? field(record,'text')??'' :
      ['entity','time','statement'].includes(record.kind) ? [field(record,'name'),field(record,'expression'),field(record,'description')].filter(v=>typeof v==='string').join(' ') : '';
  }
  function publishSecondary(changed) {
    try {
      db.transaction(()=>{
        fault?.('secondary');
        for (const {key,record,rowid} of changed) {
          prepare('DELETE FROM facta_text_index WHERE rowid=?').run(rowid);
          const text = textFor(record);
          if (text) { prepare('INSERT INTO facta_text_index(rowid,record_key,source_revision,acknowledged_generation,text) VALUES (?,?,?,?,?)').run(rowid,key,record.revision,String(record.revision),text); metrics.ftsRows++; }
          setCoverage(key,String(record?.revision??0),'current');
        }
      }).immediate();
    } catch (failure) {
      // Required transaction already records stale coverage. Do not veto it
      // even if the independent diagnostic write is unavailable.
      try { db.transaction(()=>{for(const {key,record} of changed)setCoverage(key,String(record?.revision??0),'stale',failure.message);}).immediate(); } catch {}
    }
  }
  /** Expected revision/absence, scoped authority and durable retry are checked
   * inside the writer reservation. The entire bounded affected record set is
   * validated before installation. Native delete means the authored record
   * is absent; independent Knowledge may still refer to its exact address. */
  function receiptRequest(operationId) {
    const row=prepare('SELECT request_sexp,request_digest FROM facta_receipt WHERE operation_id=?').get(operationId);
    if(!row)return;
    const text=unpackText(row.request_sexp,maxReceiptBytes);
    if(digest(text)!==row.request_digest)throw Error('Receipt request integrity mismatch');
    return text;
  }
  function encodeCell(text,enabled,metric){
    const started=performance.now(),encoded=packText(text,enabled);
    metrics.packMs+=performance.now()-started;
    metrics[metric]+=Buffer.byteLength(encoded);
    return encoded;
  }
  function commit(ticket, request, nativeAdmission) {
    const grant = admit(ticket);
    if (!isUUID(request.operationId) || typeof request.origin!=='string' || !Array.isArray(request.changes) ||
        !request.changes.length || request.changes.length>maxChanges) throw Error('Invalid bounded operation');
    // Immutable record request excludes installed timestamps/revisions.
    const requestStart=performance.now();
    const payload = print(valueAst(fromJSON(request)));
    if (Buffer.byteLength(payload)>maxRequestBytes) throw Error('Operation payload limit');
    const hash = digest(payload), actorKey = grant.actor?addressKey(grant.actor):null;
    metrics.requestMs+=performance.now()-requestStart;
    const reservationStart=performance.now();
    const outcome = db.transaction(()=>{
      admit(ticket);
      const prior = prepare('SELECT * FROM facta_receipt WHERE operation_id=?').get(request.operationId);
      if (prior) {
        if (prior.authority_key!==grant.role+':'+(grant.scope??'') || prior.actor_key!==actorKey ||
            prior.origin_key!==request.origin || prior.request_digest!==hash || unpackText(prior.request_sexp,maxReceiptBytes)!==payload)
          throw Error('Original immutable receipt differs');
        const resultText=unpackText(prior.result_sexp,maxReceiptBytes);
        if(flags.receipts&&digest(resultText)!==prior.result_digest)throw Error('Receipt result integrity mismatch');
        return { replay:true, result:toJSON(decodeValue(parse(resultText))) };
      }
      if (request.origin!==grant.origin || participation.get(grant.origin)!==grant) throw Error('Original participation retired');
      if(grant.actor && get(grant.actor)?.status!=='active')throw Error('Actor no longer active');
      fault?.('before-install');
      const validationStart=performance.now();
      const candidates = new Map(), before = new Map(), rowids=new Map(), changed = [];
      const now = new Date().toISOString();
      for (const change of request.changes) {
        const key = checkedLocal(change.address);
        if (candidates.has(key)) throw Error('Duplicate affected record');
        const row=getRow(key),current=readRow(row);
        if(row)rowids.set(key,row.physical_row);
        if ((current?.revision??null)!==change.expected) throw error('changed','Expected record revision differs');
        before.set(key,current);
        if (change.delete) {
          if (grant.role!=='native' || !current || !authorities.native.has(current.kind) || current.address.owner!==grant.scope) throw Error('Native withdrawal requires owning grant');
          candidates.set(key,undefined);
          continue;
        }
        const next = { address:change.address, kind:change.kind, fields:change.fields??{}, incidences:change.incidences??[],
          status:change.status??'active', revision:current?current.revision+1:0,
          attribution:{ createdUtc:current?.attribution.createdUtc??now, creationActor:current?.attribution.creationActor??actorKey,
            modifiedUtc:now, amendmentActor:actorKey } };
        candidates.set(key,next);
      }
      if (grant.role==='native') {
        if (typeof nativeAdmission!=='function') throw Error('Native writer needs actual image admission');
        nativeAdmission(candidates,before);
      }
      for (const [key,record] of candidates) if (record) validateRecord(record,before.get(key),grant,candidates);
      metrics.validationMs+=performance.now()-validationStart;
      const revision = prepare('UPDATE facta_meta SET commit_revision=commit_revision+1 WHERE singleton=1 RETURNING commit_revision').pluck().get();
      for (const [key,record] of candidates) {
        eraseProjection(key);
        if (!record) prepare('DELETE FROM facta_record WHERE record_key=?').run(key);
        else {
          const started=performance.now(), sexp=serializeRecord(record);
          metrics.codecMs+=performance.now()-started;
          prepare('INSERT INTO facta_record(record_key,revision,sexp,digest,commit_revision) VALUES (?,?,?,?,?) ON CONFLICT(record_key) DO UPDATE SET revision=excluded.revision,sexp=excluded.sexp,digest=excluded.digest,commit_revision=excluded.commit_revision')
            .run(key,record.revision,encodeCell(sexp,flags.records,'encodedRecordBytes'),digest(sexp),revision);
          metrics.canonicalBytesWritten+=Buffer.byteLength(sexp);
          const start=performance.now(); putProjection(record); metrics.projectionMs+=performance.now()-start;
        }
        metrics.canonicalWrites++;
        if (textFor(record) || textFor(before.get(key))) {
          setCoverage(key,String(record?.revision??0),'stale'); changed.push({key,record,rowid:record?getRow(key).physical_row:rowids.get(key)});
        }
      }
      fault?.('required');
      fault?.('before-receipt');
      const receiptStarted=performance.now();
      const result = { revision, ...(request.checkpoint ? { generation:request.checkpoint.generation } : {}), records:[...candidates].map(([key,record])=>({key,revision:record?.revision??null})) };
      const resultText=print(valueAst(fromJSON(result)));
      if(Buffer.byteLength(resultText)>maxReceiptBytes)throw Error('Receipt result size limit');
      const components=[request.operationId,grant.role+':'+(grant.scope??''),request.origin,actorKey,
        encodeCell(payload,flags.receipts,'encodedReceiptBytes'),hash,encodeCell(resultText,flags.receipts,'encodedReceiptBytes')];
      if(flags.receipts)prepare('INSERT INTO facta_receipt VALUES (?,?,?,?,?,?,?,?,?)').run(...components,digest(resultText),revision);
      else prepare('INSERT INTO facta_receipt VALUES (?,?,?,?,?,?,?,?)').run(...components,revision);
      metrics.receiptMs+=performance.now()-receiptStarted;
      fault?.('after-receipt');
      return {result,changed};
    }).immediate();
    metrics.reservationMs+=performance.now()-reservationStart;
    if (!outcome.replay) { metrics.commits++; const secondaryStarted=performance.now();publishSecondary(outcome.changed);metrics.secondaryMs+=performance.now()-secondaryStarted;
      try{fault?.('after-commit');}catch(cause){throw Object.assign(Error('Committed result acknowledgement unavailable'),{code:'uncertain',cause});} }
    return { ...outcome.result, replay:!!outcome.replay };
  }
  function changesFor(records) { return records.map(record=>({address:record.address,expected:get(record.address)?.revision??null,
    kind:record.kind,fields:record.fields,incidences:record.incidences,status:record.status})); }
  function write(ticket, records, options={}) {
    admit(ticket);
    return commit(ticket,{operationId:options.operationId??randomUUID(),origin:options.origin??ticket.origin,changes:changesFor(records)},options.nativeAdmission);
  }
  /** Read exactly the active owner projection inside the caller's snapshot.
   * Charge one decode per physical row. Return detached proofs and metadata,
   * never keep row buffers or payloads on a store or resident cache. */
  function readCheckpointOwner(owner, trace) {
    live();
    if (!db.inTransaction) throw Error('Checkpoint requires a read snapshot');
    metrics.ownerScans++;
    const started = performance.now();
    // Descriptor ranks alone determine authored order. Sorting packed rows
    // by unrelated canonical keys would materialise a temporary B-tree.
    const rows = prepare("SELECT r.*,n.record_kind,n.source_revision FROM facta_node_index n JOIN facta_record r USING(record_key) WHERE n.logical_owner_key=? AND n.state='active'").all(owner);
    trace.ownerSqlMs = performance.now() - started;
    trace.bufferMemory = process.memoryUsage();
    return rows.map(row => {
      const before = performance.now();
      const source = unpackText(row.sexp,maxRecordBytes,row.digest);
      metrics.unpackMs += performance.now()-before;
      metrics.decodedBytes += Buffer.byteLength(source);
      trace.physicalBytes += Buffer.byteLength(row.sexp);
      if (Buffer.isBuffer(row.sexp)) trace.inflates++;
      const decoding = performance.now();
      const proof = parseCheckpointRecord(source);
      metrics.codecMs += performance.now()-decoding;
      metrics.canonicalReads++;
      if (proof.key !== row.record_key || proof.record.address.owner !== owner ||
          proof.record.address.cabinet !== cabinetId || proof.record.status !== 'active' ||
          proof.record.revision !== row.revision || row.source_revision !== row.revision ||
          proof.record.kind !== row.record_kind) throw Error('Checkpoint envelope mismatch');
      return {...proof, commit:row.commit_revision};
    });
  }
  function readOwner(owner) {
    metrics.ownerScans++;
    live();
    return prepare("SELECT r.* FROM facta_node_index n JOIN facta_record r USING(record_key) WHERE n.logical_owner_key=? AND n.state='active' ORDER BY n.record_key").all(owner).map(readRow);
  }
  function readRecords(keys) {
    live();
    if (keys.length>1024) throw Error('Bounded record partition required');
    return prepare('SELECT r.* FROM json_each(?) p JOIN facta_record r ON r.record_key=p.value').all(JSON.stringify(keys)).map(readRow);
  }
  /** Rebuild derived indexes in bounded physical row pages. Canonical rows and
   * receipts stay untouched. Required projection reservation spans rebuild;
   * optional FTS publication uses separate bounded transactions. */
  function rebuild() {
    live();
    const page=after=>prepare('SELECT rowid AS physical_row,* FROM facta_record WHERE record_key>? ORDER BY record_key LIMIT 256').all(after);
    db.transaction(()=>{
      for (const table of [flags.compact?'facta_extent':'facta_standoff_index','facta_node_index',...(flags.addresses?['facta_incidence_compact','facta_address_token']:['facta_incidence_index']),'facta_value_index','facta_blob_ref_index','facta_coverage_index'])
        prepare('DELETE FROM '+table).run();
      let after='';
      while(true){
        const rows=page(after);if(!rows.length)break;
        for(const row of rows){
          const record=readRow(row);putProjection(record);
          if(textFor(record))setCoverage(row.record_key,String(record.revision),'stale');
        }
        after=rows.at(-1).record_key;
      }
      prepare('DELETE FROM facta_text_index').run();
    }).immediate();
    let after='';
    while(true){
      const rows=page(after);if(!rows.length)break;
      const changed=[];
      for(const row of rows){const record=readRow(row);if(textFor(record))changed.push({key:row.record_key,record,rowid:row.physical_row});}
      if(changed.length)publishSecondary(changed);
      after=rows.at(-1).record_key;
    }
  }
  /** Install content-addressed bytes and their authored Asset in one outer
   * reservation. A failed record admission rolls back newly inserted bytes. */
  function importAsset(ticket, bytes, asset) {
    admit(ticket,'media');
    if (!Buffer.isBuffer(bytes)||bytes.length>32*1024*1024)throw Error('Managed blob size limit');
    if(asset.kind!=='asset'||asset.fields.blob?.t!=='blob-ref'||asset.fields.blob.v!==digest(bytes))
      throw Error('Asset must name the exact managed bytes');
    return db.transaction(()=>{
      prepare('INSERT OR IGNORE INTO facta_blob VALUES (?,?,?)').run(asset.fields.blob.v,bytes,bytes.length);
      return write(ticket,[asset]);
    }).immediate();
  }
  function readBlob(ticket,key) {
    admit(ticket);const row=prepare('SELECT bytes FROM facta_blob WHERE digest=?').get(key);
    if(row&&digest(row.bytes)!==key)throw Error('Blob digest mismatch');return row?.bytes;
  }
  return { cabinetId, root, activation, profile, flags, db, metrics, prepare, live, roleGrant, revoke, admit,receiptRequest,
    /** Explicit canonical export reads authoritative cells independently of all projections. */
    exportCanonical(key){const row=getRow(key);if(!row)return;readRow(row);return unpackText(row.sexp,maxRecordBytes);},
    get,getKey,readCheckpointOwner,readRecords,readOwner,commit,write,changesFor,rebuild,importAsset,readBlob,
    revision:()=>prepare('SELECT commit_revision FROM facta_meta').pluck().get(),
    canonicalDigests:()=>prepare('SELECT record_key,digest FROM facta_record ORDER BY record_key').all(),
    close(){if(active){active=false;participation.clear();db.close();}},
  };
}
