/** Native Stage A discriminators through real managed leases.
 * Glossary. [Property](../../ontology/glossary.md#term-property) identifies a use.
 * [Gap](../../ontology/glossary.md#term-text-gap) counts Unicode scalars from Block start. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {newDocument,createResolver,memoryStorage,argumentsOf,commandKey} from '../application/index.mjs';
import {mediaServices} from '../media/convert.mjs';
import {inkDelete,inkInsert,inkAddNote} from '../extensions/ink-repertoire-commands.mts';

const fresh=()=>newDocument(crypto.randomUUID(),'five words again');
const role='gloss/items@1', kind='gloss/container@1', mark='gloss/use@1', label='gloss/type@1';
const linkRole='gloss/links@1';
/** Each Open has a separate history and epoch but shares the conditional file binding. */
async function example(file=fresh(),authorize,services=mediaServices()){
 const storage=memoryStorage(), key='Native.ink';
 await storage.replace(key,null,JSON.stringify(file));
 const resolver=createResolver({...services,storage,authorize});
 const open=()=>resolver.openIndependentResource(key);
 const lease=await open();
 async function save(l=lease){ await l.save(); return JSON.parse((await storage.read(key)).bytes); }
 return {lease,open,save,storage,key};
}
const send=(l,r,key,args={})=>l.dispatch(r,key,args,{epoch:l.epoch,revision:l.revision});
const create=(l,raw='atelier: workshop',choice='prefix')=>send(l,l.first,'gloss/create@1',{
 block:l.first.id,start:5,end:10,wording:'words',epoch:l.epoch,revision:l.revision,raw,choice});
const replay=(l,key)=>send(l,l.root,commandKey(key));
const roots=l=>l.targets(l.root,role);
const uses=l=>l.semantics.properties(mark);
const body=(l,g)=>l.targets(g,'content')[0];
const ids=rows=>rows.map(r=>r.id);

test('native first use targets the container, with exact type and independent text',async()=>{
 const {lease:l,open,save}=await example();
 const seen=[];
 l.subscribeOwner('revision',()=>seen.push([roots(l).length,uses(l).length]));
 create(l);
 assert.deepEqual(seen,[[1,1]]);
 const [g]=roots(l), t=body(l,g);
 assert.equal(l.type(g),kind);assert.equal(l.type(t),'core/text@1');
 assert.equal(l.editor(t).read(),' workshop');
 assert.equal(l.blockProperties(g)[0].value,'atelier');
 assert.equal(uses(l)[0].value,g.id);
 replay(l,'undo');assert.deepEqual(seen.at(-1),[0,0]);
 replay(l,'redo');assert.deepEqual(roots(l),[g]);assert.deepEqual(body(l,g),t);
 await save();const other=await open();
 assert.deepEqual(roots(other),[g]);assert.equal(other.editor(t).read(),' workshop');
});

test('ordinary Ink retirement with structure alone adds no edit or read grant',async()=>{
 let restrict=false;
 const calls=[];
 const {lease:l}=await example(fresh(),({action,target})=>{
   if(restrict) calls.push([action,target.id]);
   return !restrict||action==='structure';
 });
 send(l,l.root,inkInsert,{type:'core/text@1'});
 const before=l.targets(l.root,'content'), work=l.work();
 restrict=true;send(l,before[0],inkDelete);restrict=false;
 assert.ok(calls.length>0);assert.ok(calls.every(([action,id])=>action==='structure'&&id===l.root.id));
 assert.equal(l.work().changedSegments,work.changedSegments);
 assert.equal(l.work().segmentVisits,work.segmentVisits);
 assert.deepEqual(l.targets(l.root,'content'),before.slice(1));
 replay(l,'undo');assert.deepEqual(l.targets(l.root,'content'),before);
 replay(l,'redo');assert.deepEqual(l.targets(l.root,'content'),before.slice(1));
});
