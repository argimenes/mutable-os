/** Explicit persisted inquiry, distinct from ordinary evaluation. Definitions,
 * executions and exact membership have independent identities and share
 * one admitted Inquiry transaction. Glossary: ../../../ontology/glossary.md#term-revision.
 */
import {randomUUID} from 'node:crypto';
import {factaAddress} from './store.mjs';
import {makeRecord,string,integer,incidence,parseAddressKey,parse,print,field,fromJSON,toJSON,decodeValue,valueAst} from './codec.mjs';
import {executeQuery,compileQuery} from './query.mjs';

/** Record one bounded actual answer and its definition. A capped answer is
 * explicitly marked incomplete. Inspection/run of a DataSet is never implicit. */
export function recordInquiry(store,grant,reader,{definition,queryId=randomUUID(),name='Recorded Facta inquiry',operationId=randomUUID()}){
  store.admit(grant,'inquiry');
  const prior=store.prepare('SELECT request_sexp FROM facta_receipt WHERE operation_id=?').get(operationId);
  const canonical=print(parse(definition));
  compileQuery(canonical,store.activation);
  const query=factaAddress(store.cabinetId,'query',queryId);
  const intent={definition:canonical,queryId,name};
  if(prior){
    const saved=toJSON(decodeValue(parse(prior.request_sexp)));
    if(print(valueAst(fromJSON(saved.inquiryIntent)))!==print(valueAst(fromJSON(intent))))throw Error('Original Inquiry request differs');
    const receipt=store.commit(grant,saved);
    return {...saved.inquiryResult,receipt};
  }
  return store.db.transaction(()=>{
    const old=store.get(query);
    if(old&&field(old,'definition')!==canonical)throw Error('Explicit definition revision required');
    const page=executeQuery(store,reader,canonical);
    const execution=factaAddress(store.cabinetId,'query-execution',randomUUID());
    const records=[
      ...(!old?[makeRecord(query,'query',{name:string(name),definition:string(canonical),language:string('facta-query@1')})]:[]),
      makeRecord(execution,'query-execution',{definition:string(canonical),coverage:string(page.coverage),
        outcome:string(page.complete?'complete':'bounded-partial'),memberCount:integer(page.rows.length),basis:integer(store.revision())},
      [incidence('query','execution','query',query)]),
      ...page.rows.map(row=>makeRecord(factaAddress(store.cabinetId,'query-result-membership',randomUUID()),'query-result-membership',{},[
        incidence('execution','membership','execution',execution),incidence('result','membership','result',parseAddressKey(row.record_key)),
      ])),
    ];
    const inquiryResult={query,execution,coverage:page.coverage,complete:page.complete,count:page.rows.length};
    const receipt=store.commit(grant,{operationId,origin:grant.origin,changes:store.changesFor(records),inquiryIntent:intent,inquiryResult});
    return {...inquiryResult,receipt};
  }).immediate();
}
