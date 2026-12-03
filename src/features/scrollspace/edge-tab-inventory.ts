import { createMemo, createSignal, onCleanup } from 'solid-js';
import type { CanonicalRepository } from '../../block-tree/repository';

// Tab rows belong to the document. Subscribe to structural changes without
// creating a reactive dependency on every paragraph of a long letter.
export function edgeTabInventory(repo:CanonicalRepository, root:()=>string|undefined) {
  const [revision,invalidate]=createSignal(0);
  let rootPlacement:string|undefined, rootContent:string|undefined, children=new Set<string>(), childContents=new Set<string>(), rows=new Set<string>();
  function readTabInventory(){
    revision();
    const key=root(),state=repo.readState();
    rootPlacement=key;
    rootContent=key ? state.placements[key]?.contentKey : undefined;
    const doc=rootContent ? state.contents[rootContent] : undefined;
    children=new Set(doc?.children);childContents=new Set();rows=new Set();
    const tabs:string[]=[];
    for(const pk of children){
      const edge=state.placements[pk];
      if(!edge)continue;
      childContents.add(edge.contentKey);
      const row=state.contents[edge.contentKey];
      if(row?.viewType==='sticky-tab-row-block'){rows.add(row.key);tabs.push(...row.children);}
    }
    return tabs;
  }
  const tabs=createMemo(readTabInventory);
  onCleanup(repo.subscribeChanges(change=>{
    if(!rootPlacement || change.inlineOwner || change.residentPayload)return;
    const state=repo.readState();
    const changed=change.previousContents;
    if((rootContent && changed.has(rootContent)) || change.changedPlacements?.some(pk=>pk===rootPlacement || children.has(pk)) ||
      [...changed.keys()].some(key=>rows.has(key) || childContents.has(key) &&
        changed.get(key)?.viewType!==state.contents[key]?.viewType))invalidate(v=>v+1);
  }));
  return tabs;
}
