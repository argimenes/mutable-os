/** Focused demand and generation guards for one Folio client.
 * Glossary. [Segment](../../ontology/glossary.md#term-segment) is a native part.
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) counts native reads. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { entityTypes } from '../extensions/edition-mentions.mjs';
import { demandReferences, revealGuard } from '../mutable/providers/folio-inventory.mjs';

test('Folio demand pays once, patches qualification only and releases all readers',()=>{
  for (const count of [2,200]) {
    // Cumulative calls per disclosure, excluding the fixture setup.
    let walks=0,reads=0,lists=0,delivery,changes=[];
    const properties=Array.from({length:count},(_,id)=>({id,type:entityTypes[0],
      value:'71a88b63-50c1-4e06-8150-742baa290511',segments:[{id,block:'t'}]}));
    const view={readLogicalTextTree(){walks++;return {text:[{id:'t'}],parents:[]};},
      lease:{editor:()=>({subscribe(fn){delivery=fn;return ()=>{delivery=undefined;};}}),
        semantics:{headers(type){lists++;return type===entityTypes[0]?properties:[];},
          property(id){reads++;return properties[id];}}}};
    const life=new AbortController();
    assert.deepEqual([walks,reads,lists],[0,0,0]);
    const groups=demandReferences(view,changeset=>changes.push(changeset),'cabinet',life.signal);
    assert.equal(groups.size,1);
    properties[0].meta={'mutable/epistemic@1':{nomination:'UNDECIDED'}};
    delivery({headers:[0],properties:[]});
    delivery({splice:{},properties:[]});
    assert.deepEqual([walks,reads,lists,changes.length],[1,count+1,entityTypes.length,1]);
    life.abort();
    assert.equal(delivery,undefined);
    assert.equal(groups.size,0);
  }
});
test('Folio reveal rejects old revisions, remount, withdrawal and dismissed intent',()=>{
  const life=new AbortController(),lease={epoch:1,revision:2};
  let active=true;
  const current=revealGuard(lease,life.signal,()=>active);
  assert.ok(current());
  lease.revision++;assert.ok(!current());
  lease.revision--;lease.epoch++;assert.ok(!current());
  lease.epoch--;active=false;assert.ok(!current());
  active=true;life.abort();assert.ok(!current());
});
