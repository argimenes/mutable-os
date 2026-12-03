import { reviseCollection, type CollectionAction } from '../material/collection';
import { emptyComposition } from './composition';
import type { SpaceManifest } from './manifest';

// One validated Space change owns both membership and the physical move.
export function arrangeCollection(m:SpaceManifest, action:CollectionAction):SpaceManifest {
  const collections=m.collections ?? [];
  const next=reviseCollection(collections,action);
  if(next && collections.includes(next))return m;
  let surfaces=m.surfaces;
  if (action.kind==='create' || action.kind==='add') {
    const moved=new Set(action.members);
    const origin=surfaces.find(s=>s.id===next?.foreground);
    if(!origin)throw Error('Foreground paper no longer exists.');
    surfaces=surfaces.map(s=>{
      if(!moved.has(s.id))return s;
      if(s.type!=='document-scroll' || s.section)throw Error('Choose a whole document.');
      if(s.weighted)throw Error('Remove the paperweight before collecting the document.');
      return {...s,x:origin.x,y:origin.y};
    });
  }
  if (action.kind==='extract') {
    const member=surfaces.find(s=>s.id===action.member)!;
    if(member.weighted)throw Error('Remove the paperweight before extracting this member.');
    if(next){
      const front=surfaces.find(s=>s.id===next.foreground)!;
      const right=front.x+front.width+48;
      const x=right<=1_000_000 ? right : front.x-member.width-48;
      surfaces=surfaces.map(s=>s===member?{...s,x}:s);
    }
  }
  let updated;
  if(action.kind==='create' && next)updated=[...collections,next];
  else if('id' in action)updated=collections.flatMap(c=>c.id!==action.id ? [c] : next ? [next] : []);
  else throw Error('Collection creation failed.');
  return {...m,schemaVersion:10,tethers:m.tethers??[],composition:m.composition??emptyComposition(),surfaces,collections:updated};
}
