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
