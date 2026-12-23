/** Own one current Cabinet Linked Text demand in the ELW. Native discovery
 * supplies bounded groups, Graph rank assembly remains independent.
 * Glossary: [Identity qualification](../../../ontology/glossary.md#term-identity-qualification),
 * [Text gap](../../../ontology/glossary.md#term-text-gap) — saved Block scalar gap.
 */
import { entityReferenceKey } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import type { KnowledgeReader, KnowledgeTarget, SavedLinkedAddress, SavedLinkedCoverage, SavedLinkedExample, SavedLinkedTextReader } from '../knowledge-contracts.mts';
import { assembleScryRanks, canonicalScryQuery, sameRankDemand, type CanonicalFilter, type ScryRankAssembly } from './scry-link-text.mts';

export interface SavedEvidenceGroup {
  /** Count of actual matching extents for the current active Entity. */ readonly count: number;
  /** Bounded verified examples for the visible page. */ readonly examples: readonly SavedLinkedExample[];
}

/** Hold current query groups and ranks, with exact saved observation and an
 * interest that is released on query replacement, scope change or dismissal. */
/* <site id="scry.saved-linked-demand" contributes="assertion:CabinetSavedLinkedWordingDiscovery"/> */
export class SavedLinkedDemand {
  /** One service-owned demand interest, including backfill and notice lifetime. */
  readonly interest = crypto.randomUUID();
  /** Native stamp independent of the canonical rank observation. */
  observation?: string;
  /** Current matched target groups, bounded evidence addresses per target. */
  readonly groups = new Map<string,{target:KnowledgeTarget;count:number;examples:SavedLinkedAddress[]}>();
  /** Complete finite matching traversal's independent source coverage. */
  coverage?: SavedLinkedCoverage;
  /** Compatible rank assembly for the current membership and sort. */
  rank?: ScryRankAssembly;
  /** True once finite membership has been collected at the native stamp. */
  private exhausted=false;
  private readonly lifetime=new AbortController();
  constructor(readonly reader:SavedLinkedTextReader, readonly term:string, readonly exact:boolean, changed:()=>void) {
    reader.observe(changed,this.lifetime.signal);
  }
  /** Drop the old observation immediately while retaining active scope interest. */
  invalidate() {this.observation=undefined;this.coverage=undefined;this.groups.clear();this.rank=undefined;this.exhausted=false;}
  retire() {
    this.lifetime.abort();
    try {void this.reader.release(this.interest).catch(()=>{});} catch {/* Retired capability already releases its reader ticket. */}
  }
  /** Verify current native admission separately from canonical consistency. */
  async check(signal:AbortSignal) {
    if(!this.observation)throw Error('Saved observation unavailable');
    const interest=AbortSignal.any([signal,this.lifetime.signal]);
    try{await this.reader.check(this.observation,interest);}catch(error){
      interest.throwIfAborted();throw Object.assign(Error('Saved Linked Text verification unavailable or changed. Retry search.'),{code:'changed',cause:error});
    }
  }
  /** Group all finite observed matches, retaining at most two exact addresses
   * per qualified Entity. Then reuse the existing rank-only partition path. */
  async match(knowledge:KnowledgeReader,filter:CanonicalFilter,signal:AbortSignal) {
    const interest=AbortSignal.any([signal,this.lifetime.signal]);
    if(!this.exhausted){
      this.groups.clear();this.observation=undefined;
      let after:string|undefined;
      do{
        const window=await this.reader.search({interest:this.interest,term:this.term,exact:this.exact,observation:this.observation,after},interest);
        interest.throwIfAborted();
        if(this.observation&&this.observation!==window.observation)throw Object.assign(Error('Saved Linked Text changed. Retry search.'),{code:'changed'});
        this.observation=window.observation;this.coverage=window.coverage;
        for(const group of window.groups){
          const key=entityReferenceKey(group.target);
          if(!key)throw Error('Invalid saved linked target');
          let current=this.groups.get(key);
          if(!current){current={target:group.target,count:0,examples:[]};this.groups.set(key,current);}
          current.count+=group.count;
          current.examples.push(...group.examples.slice(0,2-current.examples.length));
        }
        after=window.next;
      }while(after);
      this.exhausted=true;
    }else await this.check(interest);
    const members=new Map([...this.groups].map(([key,group])=>[key,group.target]));
    let rank=this.rank;
    if(!rank||!await sameRankDemand(rank,members,filter,interest))rank=await assembleScryRanks(knowledge,members,filter,interest);
    if(!rank.consistency){
      const query=canonicalScryQuery(filter);
      const empty=await knowledge.search('entities',{...query,limit:100,canonical:{...query.canonical!,members:[],rankOnly:true}},interest);
      if(!empty.consistency||empty.total!==0||empty.unresolved!==0||empty.rows.length||empty.ranks?.length!==0)throw Error('Empty canonical observation unavailable');
      rank={...rank,consistency:empty.consistency};
    }
    this.rank=rank;
    return {rank,members,extentCount:rank.ranks.reduce((sum,row)=>sum+(this.groups.get(entityReferenceKey(row.target)!)?.count??0),0)};
  }
  /** Admit only exact visible source examples, keeping current native and Graph
   * settlement independent. No full matching extent inventory survives. */
  async examples(targets:readonly KnowledgeTarget[],signal:AbortSignal) {
    const visible=new Map<string,SavedEvidenceGroup>();
    for(const target of targets){
      const key=entityReferenceKey(target)!;
      const group=this.groups.get(key);
      if(!group)throw Error('Saved linked evidence unavailable');
      const examples=[];
      for(const address of group.examples)examples.push(await this.example(target,address,signal));
      visible.set(key,{count:group.count,examples});
    }
    await this.check(signal);
    return visible;
  }
  /** Read one exact original interval (preview by default) at the same stamp. */
  async example(target:KnowledgeTarget,address:SavedLinkedAddress,signal:AbortSignal,start?:number) {
    if(!this.observation)throw Error('Saved observation unavailable');
    const interest=AbortSignal.any([signal,this.lifetime.signal]);
    try{return await this.reader.example({observation:this.observation,term:this.term,exact:this.exact,target,address,start},interest);}catch(error){
      interest.throwIfAborted();throw Object.assign(Error('Saved Linked Text evidence unavailable or changed. Retry search.'),{code:'changed',cause:error});
    }
  }
}
