import { expect, it } from 'vitest';
import { spaceSession } from './resource';
import { decodeSpace, newSpace } from './manifest';
import { modalities } from '../material/collection';

function study() {
  const session=spaceSession(newSpace('Research','letters','letters.ink'));
  const a=session.state().surfaces[0].id;
  const b=session.addOccurrence('letters','letters.ink',680,240,'document-scroll');
  const c=session.addOccurrence('minutes','minutes.ink',1600,240,'document-scroll');
  return {session,a,b,c};
}
it('moves existing occurrences between the desk and collection and round-trips each modality',()=>{
  const {session:s,a,b,c}=study();
  s.update(a,'Window',{exposure:{furled:true,open:{extent:324,offset:79}}});
  const before=s.state();
  s.collection({kind:'create',title:'Correspondence',members:[a,b]});
  const id=s.state().collections![0].id;
  s.collection({kind:'add',id,members:[c]});s.collection({kind:'reorder',id,member:c,direction:-1});
  s.collection({kind:'foreground',id,member:b});s.collection({kind:'rename',id,title:'Rome'});
  for (const modality of modalities) {
    s.collection({kind:'modality',id,modality});
    expect(decodeSpace(structuredClone(s.state())).collections).toEqual([{id,title:'Rome',foreground:b,members:[a,c,b],modality}]);
    expect(s.state().surfaces.map(r=>[r.id,r.ref,r.exposure])).toEqual(before.surfaces.map(r=>[r.id,r.ref,r.exposure]));
    expect(s.state().resources).toBe(before.resources);
  }
  s.move(160,96,b); expect(s.state().surfaces.every(s=>s.x===160 && s.y===96)).toBe(true);
  const grouped=s.state();s.collection({kind:'extract',id,member:b});
  const extracted=s.state();expect(extracted.collections![0].foreground).toBe(c);
  expect(extracted.surfaces.find(s=>s.id===b)!.x).toBeGreaterThan(160);
  s.undo();expect(s.state()).toBe(grouped);s.redo();expect(s.state()).toBe(extracted);
  s.collection({kind:'extract',id,member:c});s.collection({kind:'extract',id,member:a});
  expect(s.state().collections).toEqual([]);expect(s.state().surfaces.length).toBe(3);
});
it('rejects invalid membership and locked moves atomically',()=>{
  const {session:s,a,b,c}=study();
  const before=s.state();s.update(b,'Weight',{weighted:true});const locked=s.state();
  expect(()=>s.collection({kind:'create',title:'Stack',members:[a,b]})).toThrow(/paperweight/);
  expect(s.state()).toBe(locked);s.undo();expect(s.state()).toBe(before);
  s.collection({kind:'create',title:'Stack',members:[a,b]});const g=s.state().collections![0];
  s.update(b,'Weight',{weighted:true});const held=s.state();
  expect(()=>s.move(400,320,a)).toThrow(/paperweight/);
  expect(()=>s.collection({kind:'extract',id:g.id,member:b})).toThrow(/paperweight/);
  expect(()=>s.collection({kind:'add',id:g.id,members:[c,a]})).toThrow();
  expect(()=>s.collection({kind:'rename',id:g.id,title:' '})).toThrow();
  for(const members of [[a,a],['missing'],[g.id],[c]])expect(()=>decodeSpace({...held,collections:[{...g,members}]})).toThrow();
  expect(s.state()).toBe(held);expect(s.undoLabel()).toBe('Weight');
});
