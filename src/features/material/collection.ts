// A host resolves these occurrence identities to resource bindings. Membership
// and leaf order are independent of source ownership and semantic relationships.
export const modalities = ['Stack', 'Carousel', 'Flipbook', 'Rolodex'] as const;
export type Modality = typeof modalities[number];
export interface MaterialCollection {
  id: string;
  title: string;
  members: string[];
  foreground: string;
  modality: Modality;
}

export function memberIndex(collections: readonly MaterialCollection[]) {
  const byMember = new Map<string, MaterialCollection>();
  for (const c of collections) for (const id of c.members) byMember.set(id, c);
  return byMember;
}

export function extractMember(c: MaterialCollection, id: string): MaterialCollection | undefined {
  const index = c.members.indexOf(id);
  if (index < 0) throw Error('This occurrence is outside the collection.');
  const members = c.members.filter(member => member !== id);
  if (!members.length) return;
  return {...c, members, foreground:c.foreground === id ? members[Math.min(index,members.length-1)] : c.foreground};
}

export type CollectionAction =
  | {kind:'create'; title:string; members:string[]}
  | {kind:'add'; id:string; members:string[]}
  | {kind:'foreground'|'extract'; id:string; member:string}
  | {kind:'reorder'; id:string; member:string; direction:1|-1}
  | {kind:'modality'; id:string; modality:Modality}
  | {kind:'rename'; id:string; title:string};

function collectionTitle(title:string) {
  const trimmed=title.trim();
  if(!trimmed || trimmed.length>1024)throw Error('Choose a collection name of 1 to 1024 characters.');
  return trimmed;
}

// Return the existing collection on a no-op and release its identity when its
// last member is extracted. The host validates member compatibility and locks.
export function reviseCollection(collections:readonly MaterialCollection[], action:CollectionAction) {
  if(action.kind==='create' || action.kind==='add'){
    if(!action.members.length || new Set(action.members).size!==action.members.length)
      throw Error('Choose distinct occurrences.');
    const occupancy=memberIndex(collections);
    if(action.members.some(id=>occupancy.has(id)))throw Error('Occurrence already belongs to a collection.');
  }
  if(action.kind==='create')return {id:crypto.randomUUID(),title:collectionTitle(action.title),modality:'Stack' as const,
    members:[...action.members],foreground:action.members[0]};
  const c=collections.find(c=>c.id===action.id);
  if(!c)throw Error('Collection no longer exists.');
  if('member' in action && !c.members.includes(action.member))throw Error('Occurrence is outside the collection.');
  switch(action.kind){
    case 'add': return {...c,members:[...c.members,...action.members]};
    case 'foreground': return action.member===c.foreground ? c : {...c,foreground:action.member};
    case 'modality': return action.modality===c.modality ? c : {...c,modality:action.modality};
    case 'rename': {
      const title=collectionTitle(action.title);
      return title===c.title ? c : {...c,title};
    }
    case 'extract': return extractMember(c,action.member);
    case 'reorder': {
      const index=c.members.indexOf(action.member),to=index+action.direction;
      if(to<0 || to>=c.members.length)return c;
      const members=[...c.members];
      [members[index],members[to]]=[members[to],members[index]];
      return {...c,members};
    }
  }
}
