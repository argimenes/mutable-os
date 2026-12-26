/** Focused distribution and scheduling discriminators.
 * Glossary. [Property](../../ontology/glossary.md#term-property) counts once.
 * [Frame](../../ontology/glossary.md#term-layout-frame) presents one slice. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { projectMentions,fragmentSchedule,clipRect } from '../mutable/providers/folio-projection.mjs';

test('Folio distinguishes Properties, parts, alternatives, split frames and missing coverage',()=>{
  const part=(id,start,end)=>({id,block:'t',anchor:{kind:'range',start,end}});
  const items=[
    {id:1,nomination:'NOMINATED',certainty:'POSSIBLE',parts:[part(1,3,7)]},
    {id:2,nomination:'NOMINATED',parts:[part(2,0,1),part(3,2,3)]},
    {id:3,nomination:'UNDECIDED',certainty:'PROBABLE',parts:[part(4,1,2)]},
    {id:4,nomination:'INVALID',parts:[part(5,0,3)]},
    {id:5,nomination:'NOMINATED',parts:[{id:6,block:'t',anchor:{kind:'point',at:1}}]},
  ];
  const result=projectMentions(items,({anchor:{start,end}})=>end<=5?[{page:1,start,end}]:
    [{page:1,start,end:5},{page:2,start:5,end}]);
  assert.equal(result.documentCount,3);
  assert.deepEqual([...result.pages.get(1).properties],[1,2]);
  assert.equal(result.pages.get(1).pieces.length,3);
  assert.deepEqual([...result.pages.get(2).properties],[1]);
  assert.equal(result.unplaced,1);
  assert.equal(clipRect({left:0,right:5,top:2,bottom:5},{left:5,right:9,top:0,bottom:4}),undefined);
});

test('Folio coalesces invalid fragments, reprojects valid scroll and cancels queued work on release',()=>{
  let task,cancelled=0;
  const measurements=[];
  const schedule=fragmentSchedule(dirty=>measurements.push(dirty),fn=>{task=fn;return 1;},()=>cancelled++);
  assert.equal(task,undefined);
  schedule.request(true);
  schedule.request(false);
  task();
  schedule.request(false);
  task();
  schedule.request(true);
  task();
  schedule.request(true);
  schedule.close();
  task();
  schedule.request(true);
  assert.equal(cancelled,1);
  assert.deepEqual(measurements,[true,false,true]);
});
