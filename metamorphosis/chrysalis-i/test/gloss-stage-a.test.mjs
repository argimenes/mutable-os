/** Stage A admission through real command leases. Replay, closure and byte
 * checks inspect native records independently of the mounted projection.
 * Glossary. [Property](../../ontology/glossary.md#term-property) identifies a use.
 * [Segment](../../ontology/glossary.md#term-segment) identifies one part. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { newDocument, commandKey, createResolver, memoryStorage, argumentsOf } from '../application/index.mjs';
import { mediaServices } from '../media/convert.mjs';
import { inkDelete } from '../extensions/ink-repertoire-commands.mts';

const path = 'Stage.ink';
const definitions = 'gloss/definitions@1', links = 'gloss/relations@1', mark = 'gloss/attachment@1';

/** Open an isolated native image. Grant denials can be injected after acquisition. */
async function specimen(file = newDocument(crypto.randomUUID(), 'five words again'), authorize, services = mediaServices()) {
  const storage = memoryStorage();
  await storage.replace(path, null, JSON.stringify(file));
  const open = () => createResolver({ ...services, storage, authorize }).open(path);
  const lease = await open();
  return { lease, open, storage, async save() {
    await lease.save();
    return JSON.parse((await storage.read(path)).bytes);
  }};
}
const run = (l, ref, key, args = {}) => l.dispatch(ref,key,args,{epoch:l.epoch,revision:l.revision});
const capture = l => ({ block:l.first.id, start:5,end:10, wording:'words', revision:l.revision,epoch:l.epoch });
const create = l => run(l,l.first,'gloss/create@1',{ ...capture(l),raw:'motif: water',interpretation:'prefix' });
const members = (l,role=definitions) => l.targets(l.root, role);
const uses = l => l.semantics.properties(mark);
const replay = (l,kind) => run(l,l.root,commandKey(kind));

test('atomic first use and scalar boundary/replacement policy survive replay',async()=>{
  const {lease:l,save,open}=await specimen();
  const seen=[];
  l.subscribeOwner('revision',()=>seen.push([members(l).length,uses(l).length]));
  create(l);
  assert.deepEqual(seen,[[1,1]]);
  const [u]=uses(l);
  const [part]=u.segments;
  assert.equal(u.value,members(l)[0].id);
  replay(l,'undo');
  assert.deepEqual(seen.at(-1),[0,0]);
  replay(l,'redo');
  for(const [start,end,text,expected] of [[5,5,'𐌰x',[7,12]],[10,10,'xx',[5,10]],
    [7,7,'xx',[5,12]],[5,10,'new',[5,8]],[5,10,'',null]]) {
    run(l,l.first,commandKey('replace'),{start,end,text});
    assert.equal(members(l).length,1);
    if(expected) {
      const [now]=uses(l);
      assert.equal(now.id,u.id);
      assert.equal(now.segments[0].id,part.id);
      const {start:a,end:b}=now.segments[0].anchor;
      assert.deepEqual([a,b],expected);
    } else assert.equal(uses(l).length,0);
    replay(l,'undo');
    assert.deepEqual(uses(l)[0],u);
  }
  const saved=await save();
  assert.equal(saved.standoff[0].value,u.value);
  const reopened=await open();
  assert.equal(members(reopened)[0].id,u.value);
  assert.equal(reopened.semantics.authoredId(uses(reopened)[0].id), saved.standoff[0].id);
});

test('retire sole annotated source, replay with exact empty successor',async()=>{
  const {lease:l}=await specimen();
  create(l);
  const original=l.first, before=uses(l);
  run(l,original,inkDelete);
  const [fresh]=members(l,'content');
  assert.notEqual(fresh.id,original.id);
  assert.equal(l.editor(fresh).read(),'');
  assert.equal(uses(l).length,0);
  assert.equal(members(l).length,1);
  replay(l,'undo');
  assert.deepEqual(uses(l),before);
  assert.equal(l.editor(original).read(),'five words again');
  replay(l,'redo');
  assert.deepEqual(members(l,'content'),[fresh]);
});
