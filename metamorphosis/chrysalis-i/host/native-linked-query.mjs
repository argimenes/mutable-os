/** Demand-bounded Cabinet saved linked-wording discovery. The native corpus
 * supplies live admission and its exact observation guard. No file access or
 * canonical Graph mutations belong to this reader.
 * Glossary: [Token](../../ontology/glossary.md#term-token) — saved image generation;
 * [Text gap](../../ontology/glossary.md#term-text-gap) — Block-local scalar boundary;
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — physical rows before filtering.
 */
import { createHash } from 'node:crypto';
import { setImmediate as yieldTask } from 'node:timers/promises';
import { sqlRevision } from '../../../src/knowledge-sqlite/reconcile.mjs';
import { linkedTextProfile, normalizeLinkedWording, readLinkedExtentCandidates, linkedExtentJoins } from '../../../src/knowledge-sqlite/native-linked-extent.mjs';
import { nativeProjectionProfile } from '../../../src/knowledge-sqlite/native-block-index.mjs';
import { cabinetKnowledgeTarget, isCabinetKnowledgeTarget } from '../media/knowledge-reference.mjs';
import { readLinkedScalarRange } from './native-linked-projection.mjs';

const pageSize=128, windowSize=2048, groupLimit=128, previewScalars=160, disclosureScalars=4096;
/** Maximum encoded candidate/evidence response budget, including variable identities. */
const evidenceByteBudget=256*1024;
const changed=()=>Object.assign(Error('Saved Linked Text changed. Retry search.'),{code:'changed'});
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

/** Own one cached coverage summary at the current native admission/SQL stamp.
 * All requests retain only bounded physical pages, group counts and addresses. */
/* <site id="native-index.read-saved-linked-wording" contributes="assertion:CabinetSavedLinkedWordingDiscovery"/> */
export function createNativeLinkedQuery({scope,activation,epoch,gap,globalUncertainty,coverageState}) {
  let cached;
  function stamp(store) {
    return store.readNativeCorpus(db=>hash([activation,epoch(),sqlRevision(db)]));
  }
  function check(store,observation,admit) {
    admit();
    if(stamp(store)!==observation)throw changed();
  }
  async function coverage(store,observation,admit) {
    check(store,observation,admit);
    if(cached?.observation===observation)return cached.coverage;
    const base=coverageState(store);
    const summary={state:'complete',nativeEstablished:base.state==='complete',observedHeads:0,withheldHeads:0,omittedReferences:0,
      unknownLocations:base.unverifiedLocations,moreUnknown:base.state!=='complete'||globalUncertainty()};
    let after='',rows;
    do {
      check(store,observation,admit);
      rows=store.readNativeCorpus(db=>db.prepare(`SELECT document,path,profile,linkedTextProfile,linkedTextOmissions FROM NativeStandoffSource
        WHERE document>? ORDER BY document LIMIT ?`).all(after,pageSize));
      for(const row of rows){
        after=row.document;summary.observedHeads++;
        if(globalUncertainty()||gap(row.document,row.path)||row.profile!==nativeProjectionProfile||row.linkedTextProfile!==linkedTextProfile||row.linkedTextOmissions===null)
          summary.withheldHeads++;
        else summary.omittedReferences+=row.linkedTextOmissions;
      }
      if(rows.length===pageSize)await yieldTask();
    }while(rows.length===pageSize);
    check(store,observation,admit);
    if(summary.moreUnknown||summary.withheldHeads||summary.omittedReferences)summary.state='partial';
    cached={observation,coverage:summary};
    return summary;
  }
  function validateTerm(query) {
    if(typeof query.term!=='string'||!query.term.trim()||query.term.length>1000||!query.term.isWellFormed()||query.term.includes('\0')||typeof query.exact!=='boolean')
      throw Error('Expected a valid saved linked-wording query');
    return normalizeLinkedWording(query.term);
  }
  async function search(store,query,admit) {
    const key=validateTerm(query);
    const observation=query.observation??stamp(store);
    const summary=await coverage(store,observation,admit);
    if(globalUncertainty())return {observation,coverage:summary,groups:[],visited:0,examined:0,physicalPages:0,maxBatchMs:0};
    const signature=hash([observation,key,query.exact]);
    let after;
    if(query.after!==undefined){
      try {
        const cursor=JSON.parse(Buffer.from(query.after,'base64url').toString());
        if(cursor.signature!==signature||!Array.isArray(cursor.after)||cursor.after.length!==2||!cursor.after.every(v=>typeof v==='string'))throw Error();
        after=cursor.after;
      }catch{throw changed();}
    }
    const groups=new Map();
    let visited=0, examined=0, physicalPages=0, exhausted=false, stop=false;
    let maxBatchMs=0;
    // Charge only new detached groups and retained addresses. Reserve envelope/count overhead.
    let groupBytes=1024;
    while(visited<windowSize&&!stop){
      check(store,observation,admit);
      const limit=Math.min(pageSize,windowSize-visited);
      const started=performance.now();
      const rows=store.readNativeCorpus(db=>readLinkedExtentCandidates(db,key,query.exact,after,limit));
      maxBatchMs=Math.max(maxBatchMs,performance.now()-started);
      examined+=rows.length;physicalPages++;
      for(const row of rows){
        const allowed=row.matched&&row.targetEntityGuid&&row.profile===nativeProjectionProfile&&row.linkedTextProfile===linkedTextProfile&&
          !globalUncertainty()&&!gap(row.document,row.path);
        if(!allowed){after=[row.document,row.property];visited++;continue;}
        let group=groups.get(row.targetEntityGuid);
        if(!group&&groups.size===groupLimit){stop=true;break;}
        const target=group?.target??cabinetKnowledgeTarget(store.cabinet,'entities',row.targetEntityGuid);
        const address={owner:row.document,property:row.property,generation:row.generation};
        const retainAddress=!group||group.examples.length<2;
        const charge=(group?0:Buffer.byteLength(JSON.stringify(target))+64)+(retainAddress?Buffer.byteLength(JSON.stringify(address))+8:0);
        if(groupBytes+charge>evidenceByteBudget){
          if(!visited)throw Error('Saved linked evidence exceeds delivery budget');
          stop=true;break;
        }
        groupBytes+=charge;
        after=[row.document,row.property];visited++;
        if(!group){group={target,count:0,examples:[]};groups.set(row.targetEntityGuid,group);}
        group.count++;
        if(retainAddress)group.examples.push(address);
      }
      if(!stop&&rows.length<limit){exhausted=true;break;}
      if(!stop&&visited<windowSize)await yieldTask();
    }
    check(store,observation,admit);
    const result={observation,coverage:summary,groups:[...groups.values()],visited,examined,physicalPages,maxBatchMs,
      ...(exhausted?{}:{next:Buffer.from(JSON.stringify({signature,after})).toString('base64url')})};
    if(Buffer.byteLength(JSON.stringify(result))>evidenceByteBudget)throw Error('Saved linked evidence exceeds delivery budget');
    return result;
  }
  async function example(store,query,admit){
    const key=validateTerm(query),{observation,address,target}=query;
    check(store,observation,admit);
    if(!address||!['owner','property','generation'].every(k=>typeof address[k]==='string')||
      !isCabinetKnowledgeTarget(target,'entities')||target.cabinet!==store.cabinet)throw Error('Expected an exact saved linked extent');
    const value=store.readNativeCorpus(db=>{
      const predicate=query.exact?'x.wordingKey=?':'instr(x.wordingKey,?)>0';
      const row=db.prepare(`SELECT p.document,p.property,p.isEntityReference,p.targetEntityGuid,p.block,p.startGap,p.endGap,
        h.path,h.title,h.generation,h.root,h.profile,h.linkedTextProfile,${predicate} AS matched,
        json_array_length(p.original,'$.segments') AS segmentCount,
        json_extract(p.original,'$.segments[0].id') AS segmentId,
        json_extract(p.original,'$.segments[0].block') AS segmentBlock,
        json_extract(p.original,'$.segments[0].anchor.kind') AS segmentKind,
        json_extract(p.original,'$.segments[0].anchor.start') AS segmentStart,
        json_extract(p.original,'$.segments[0].anchor.end') AS segmentEnd ${linkedExtentJoins}
        WHERE x.document=? AND x.property=?`).get(key,address.owner,address.property);
      if(!row||row.isEntityReference!==1||row.targetEntityGuid!==target.id||row.generation!==address.generation||row.profile!==nativeProjectionProfile||
        row.linkedTextProfile!==linkedTextProfile||globalUncertainty()||gap(row.document,row.path)||
        !row.matched)throw changed();
      if(row.segmentCount!==1||row.segmentBlock!==row.block||row.segmentKind!=='range'||
        row.segmentStart!==row.startGap||row.segmentEnd!==row.endGap||typeof row.segmentId!=='string')throw changed();
      const start=query.start??row.startGap;
      if(!Number.isSafeInteger(start)||start<row.startGap||start>=row.endGap)throw Error('Invalid saved linked extent interval');
      const end=Math.min(row.endGap,start+(query.start===undefined?previewScalars:disclosureScalars));
      return {target,extent:{scope,owner:row.document,root:row.root,binding:row.path,title:row.title,generation:row.generation,
        block:row.block,property:row.property,segment:row.segmentId,start:row.startGap,end:row.endGap},
        wording:readLinkedScalarRange(db,row.document,row.block,start,end),clipped:end<row.endGap,
        ...(end<row.endGap?{nextStart:end}:{})};
    });
    check(store,observation,admit);
    if(Buffer.byteLength(JSON.stringify(value))>evidenceByteBudget)throw Error('Saved linked evidence exceeds delivery budget');
    return value;
  }
  return async (store,query,admit)=>{
    if(query?.kind==='search')return search(store,query,admit);
    if(query?.kind==='example')return example(store,query,admit);
    if(query?.kind==='check')return {observation:query.observation,coverage:await coverage(store,query.observation,admit)};
    throw Error('Unknown saved linked-wording operation');
  };
}
