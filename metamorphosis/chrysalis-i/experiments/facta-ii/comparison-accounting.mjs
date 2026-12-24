/** Disposable benchmark accounting. Decode authoritative record bytes outside
 * timed mutation/query samples, verify exact digests, and account for actual
 * tables and indices. No benchmark helper is reachable from the mounted API.
 * Glossary: ../../../ontology/glossary.md#term-bounded-work.
 */
import {createHash} from 'node:crypto';
import {unpackText,maxRecordBytes,maxReceiptBytes} from './economy-format.mjs';
import {digest,parseRecord,addressKey} from './codec.mjs';
import assert from 'node:assert/strict';
export function allocation(db){
  const tables=db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'").pluck().all();
  const counts=Object.fromEntries(tables.map(name=>[name,db.prepare('SELECT count(*) FROM "'+name.replaceAll('"','""')+'"').pluck().get()]));
  return {pageSize:db.pragma('page_size',{simple:true}),pages:db.pragma('page_count',{simple:true}),freePages:db.pragma('freelist_count',{simple:true}),
    allocations:db.prepare('SELECT name,sum(pgsize) AS bytes,sum(payload) AS payload FROM dbstat GROUP BY name ORDER BY bytes DESC').all(),counts};
}
/** Stream authored records in canonical key order. Actual bytes are decoded
 * and independently hashed; no projection or stored digest alone is trusted. */
export function canonicalExportFingerprint(db){
  const started=performance.now(),hash=createHash('sha256');let records=0,bytes=0;
  for(const row of db.prepare('SELECT record_key,revision,sexp,digest FROM facta_record ORDER BY record_key').iterate()){
    const text=unpackText(row.sexp,maxRecordBytes),record=parseRecord(text);
    assert.equal(digest(text),row.digest);assert.equal(addressKey(record.address),row.record_key);assert.equal(record.revision,row.revision);
    hash.update(row.record_key).update('\0').update(text).update('\0');records++;bytes+=Buffer.byteLength(text);
  }
  return {digest:hash.digest('hex'),records,bytes,ms:performance.now()-started};
}
/** Exact full-component deduplication upper bound for current receipt
 * workload. It deliberately models an immutable blob keyed by digest;
 * no component is discarded or changed in an actual Cabinet. */
export function receiptAccounting(db){
  const seen=new Map();let requestLogical=0,resultLogical=0,requestPhysical=0,resultPhysical=0,duplicateLogical=0,duplicatePhysical=0,operations=0;
  for(const row of db.prepare('SELECT request_sexp,result_sexp,request_digest FROM facta_receipt').iterate()){
    const request=unpackText(row.request_sexp,maxReceiptBytes),result=unpackText(row.result_sexp,maxReceiptBytes);
    assert.equal(digest(request),row.request_digest);
    for(const [key,text,physical] of [['request',request,Buffer.byteLength(row.request_sexp)],['result',result,Buffer.byteLength(row.result_sexp)]]){
      const size=Buffer.byteLength(text),hash=digest(text);
      if(seen.has(hash)){duplicateLogical+=size;duplicatePhysical+=physical;}else seen.set(hash,size);
      if(key==='request'){requestLogical+=size;requestPhysical+=physical;}else{resultLogical+=size;resultPhysical+=physical;}
    }
    operations++;
  }
  return {operations,requestLogical,resultLogical,requestPhysical,resultPhysical,uniqueComponents:seen.size,
    duplicateLogical,duplicatePhysical};
}

/** Compare a real alternative physical layout on this disposable fixture.
 * Insert original immutable request/result components into content-addressed
 * payload rows with exact collision comparison, verify reconstruction, inspect
 * dbstat, then roll back all trial tables. No trial becomes store authority.
 */
export function receiptDedupTrial(db){
  const started=performance.now();
  db.exec('BEGIN IMMEDIATE');
  try{
    db.exec(`CREATE TABLE fei_receipt_trial_payload(digest TEXT PRIMARY KEY,bytes TEXT NOT NULL) STRICT;
      CREATE TABLE fei_receipt_trial(operation_id TEXT PRIMARY KEY,authority_key TEXT NOT NULL,origin_key TEXT NOT NULL,actor_key TEXT,
        request_digest TEXT NOT NULL REFERENCES fei_receipt_trial_payload(digest),
        result_digest TEXT NOT NULL REFERENCES fei_receipt_trial_payload(digest),
        commit_revision INTEGER NOT NULL) STRICT;`);
    const add=db.prepare('INSERT OR IGNORE INTO fei_receipt_trial_payload VALUES (?,?)');
    const read=db.prepare('SELECT bytes FROM fei_receipt_trial_payload WHERE digest=?').pluck();
    const install=db.prepare('INSERT INTO fei_receipt_trial VALUES (?,?,?,?,?,?,?)');
    const source=db.prepare('SELECT * FROM facta_receipt WHERE operation_id>? ORDER BY operation_id LIMIT 4');
    // Materialise one small page before writing on the same connection.
    // better-sqlite3 forbids overlapping writes with a streaming iterator.
    function* sourceRows(){
      let after='';
      for(;;){const page=source.all(after);if(!page.length)return;
        yield* page;after=page.at(-1).operation_id;}
    }
    let components=0,unique=0;
    for(const row of sourceRows()){
      const request=unpackText(row.request_sexp,maxReceiptBytes),result=unpackText(row.result_sexp,maxReceiptBytes);
      const keys=[digest(request),digest(result)];assert.equal(keys[0],row.request_digest);
      for(const [index,text] of [request,result].entries()){
        const inserted=add.run(keys[index],text).changes;unique+=inserted;
        if(!inserted)assert.equal(read.get(keys[index]),text,'Digest never establishes identity alone');
        components++;
      }
      install.run(row.operation_id,row.authority_key,row.origin_key,row.actor_key,...keys,row.commit_revision);
    }
    const installMs=performance.now()-started,verifyStarted=performance.now();
    const joined=db.prepare(`SELECT r.operation_id,r.authority_key,r.origin_key,r.actor_key,r.commit_revision,
      p.bytes AS request,q.bytes AS result FROM fei_receipt_trial r
      JOIN fei_receipt_trial_payload p ON p.digest=r.request_digest
      JOIN fei_receipt_trial_payload q ON q.digest=r.result_digest WHERE r.operation_id=?`);
    for(const row of sourceRows()){
      const actual=joined.get(row.operation_id);
      assert.equal(actual.request,unpackText(row.request_sexp,maxReceiptBytes));
      assert.equal(actual.result,unpackText(row.result_sexp,maxReceiptBytes));
      for(const name of ['authority_key','origin_key','actor_key','commit_revision'])assert.equal(actual[name],row[name]);
    }
    const allocations=db.prepare("SELECT name,sum(pgsize) AS bytes FROM dbstat WHERE name LIKE '%fei_receipt_trial%' GROUP BY name ORDER BY name").all();
    const original=db.prepare("SELECT name,sum(pgsize) AS bytes FROM dbstat WHERE name LIKE '%facta_receipt%' GROUP BY name ORDER BY name").all();
    return {components,unique,installMs,verifyMs:performance.now()-verifyStarted,allocations,original,
      candidateBytes:allocations.reduce((sum,row)=>sum+row.bytes,0),originalBytes:original.reduce((sum,row)=>sum+row.bytes,0)};
  }finally{db.exec('ROLLBACK');}
}
