/** Focused IMP-I-019 controls on a real leased owner.
 * Glossary. [Revision](../../ontology/glossary.md#term-revision) counts owner changes.
 * [Text gap](../../ontology/glossary.md#term-text-gap) is a Block-local scalar boundary. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createResolver, memoryStorage, makeBlock, newDocument, relation } from '../application/index.mjs';
import { mediaServices } from '../media/convert.mjs';

/** Two independently editable Blocks let the last participant refuse a prepared edit. */
async function openFixture(authorize, wording = 'Leonardo') {
  const seed = newDocument(crypto.randomUUID(), wording);
  seed.blocks.push(makeBlock('other', 'core/text@1', { text: 'Leonardo' }));
  seed.relations.push(relation('second', 'owned', 'content', seed.owner, seed.owner, 'other', 1));
  return createResolver({ ...mediaServices(), storage: memoryStorage(), authorize }).create('Review.ink', { seed });
}

test('last placement, participant grant, expiry and stale revision refuse everything before one reversible installation', async () => {
  let denied = false, expire;
  const grants = [];
  const doc = await openFixture(({ action, target }) => {
    if (action === 'edit') {
      grants.push(target.id);
      if (target.id === 'other') { expire?.abort(); return !denied; }
    }
    return true;
  });
  const a = { block: 'text', start: 0, end: 3 }, b = { block: 'other', start: 0, end: 8 };
  const create = (last = b, revision = 0) => doc.semantics.createRangeProperties({
    type: 'core/bold@1', value: true, ranges: [a, { ...a, start: 3, end: 8 }, last],
  }, revision, expire?.signal);
  assert.equal(typeof doc.semantics.createRangeProperties, 'function');
  assert.throws(() => create({ ...b, end: 9 }));
  assert.throws(() => create(b, 1));
  denied = true;
  assert.throws(() => create(), /authority/);
  denied = false;
  expire = new AbortController();
  assert.throws(() => create(), /abort/i);
  expire = undefined;
  assert.equal(doc.revision, 0);
  assert.deepEqual(doc.semantics.properties(), []);
  const editor = doc.editor(doc.first);
  assert.throws(() => editor.dispatch({kind:'undo'}, 0), { code: 'inapplicable' });
  grants.length = 0;
  const receipt = create();
  assert.deepEqual(grants, ['text', 'other']);
  assert.equal(receipt.revision, 1);
  const identities = () => receipt.properties.map(id => doc.semantics.authoredId(id));
  const ids = identities();
  assert.equal(new Set(ids).size, 3);
  assert.deepEqual(receipt.properties.map(id => doc.semantics.property(id).owner.block), ['text','text','other']);
  editor.dispatch({kind:'undo'}, 1);
  assert.deepEqual(doc.semantics.properties(), []);
  editor.dispatch({kind:'redo'}, 2);
  assert.deepEqual(identities(), ids);
  await doc.save();
  doc.close();
});

import { openMentionReview, hasOverlap, exclusion } from '../mutable/providers/flint-reviewed-mentions.mts';
import { bulkChoices } from '../mutable/providers/scry-reviewed-mentions.mts';
import { cabinetKnowledgeTarget } from '../media/knowledge-reference.mjs';

/** Borrow a real native editor. A controlled unreadable peer distinguishes
 * coverage failure from the mere absence of viewport geometry. */
function reviewFixture(doc, denyOther = false, spatialSuppression,
  target = cabinetKnowledgeTarget(crypto.randomUUID(), 'entities', crypto.randomUUID())) {
  const revision = doc.revision;
  const work = { walks:0, installs:0 };
  const source = doc.first;
  const review = openMentionReview({
    source, lease:doc, cabinet:target.cabinet, legacyBound:false, spatialSuppression,
    passage:{ start:0, end:8, wording:'Leonardo', anchor:8, head:0 },
    requireSource() { if (doc.revision !== revision) throw Error('Changed source'); },
    *walk() {
      work.walks++;
      yield {ref:source,text:true};
      yield {ref:{owner:doc.owner,id:denyOther ? 'inaccessible' : 'other'},text:true};
    },
    install(entity, ranges, lifetime) {
      doc.semantics.createRangeProperties({type:'mutable/entity-reference@1',value:entity,ranges},revision,lifetime);
      work.installs++;
    },
  });
  return { review, target, work };
}
const filter = { literal:'Leonardo', sensitive:false, whole:true, scope:0 };

test('501 additional matches across 26 pages remain one complete selection, with stale consent refused', async () => {
  const doc = await openFixture(() => true, 'Leonardo '.repeat(501));
  const { review, target, work } = reviewFixture(doc);
  const signal = new AbortController().signal;
  const found = await review.find(filter, signal);
  assert.equal(found.unreadable, 0);
  assert.equal(found.rows.length, 501);
  const all = bulkChoices(found,review.original,true,target);
  assert.equal(all.length,502);
  assert.equal(all.at(-1).block,'other');
  assert.equal(work.walks,1);
  const editor = doc.editor(doc.first);
  editor.dispatch({kind:'replace',start:0,end:1,text:'X'}, doc.revision);
  assert.throws(() => review.link(all,target,signal),/Changed source/);
  assert.equal(work.installs,0);
  assert.equal(work.walks,1);
  await doc.save();
  doc.close();
});

test('verified partial permits only manual choice, split Characters and overlapping alternatives cannot sneak through', async () => {
  const doc = await openFixture(() => true,'Leonardo aaa e\u0301 leonardo Leonardos');
  const { review, target, work } = reviewFixture(doc,true);
  const signal = new AbortController().signal;
  const find = literal => review.find({...filter, literal, whole:false},signal);
  const split = (await find('e')).rows.find(hit => hit.split);
  assert.match(exclusion(split,target),/Character/);
  assert.throws(() => review.link([split],target,signal),/Character/);
  const overlapping = await find('aa');
  assert.equal(overlapping.rows.length,2);
  assert.ok(hasOverlap(overlapping.rows));
  assert.throws(() => review.link(overlapping.rows,target,signal));
  const cancelled = new AbortController();
  cancelled.abort();
  await assert.rejects(review.find(filter,cancelled.signal), {name:'AbortError'});
  assert.throws(() => review.link([review.original],target,signal));
  const found = await review.find(filter,signal);
  assert.equal(found.unreadable,1);
  assert.equal(found.rows.length,1);
  assert.equal(bulkChoices(found,review.original,true,target),undefined);
  assert.throws(() => review.link([overlapping.rows[0]],target,signal));
  assert.throws(() => review.link([],target,signal));
  assert.throws(() => review.link([review.original,review.original],target,signal));
  review.link(found.rows,target,signal);
  assert.equal(work.installs,1);
  assert.equal(doc.semantics.properties().length,1);
  const closed = reviewFixture(doc);
  doc.editor(doc.first).dispatch({kind:'replace',start:0,end:0,text:'x'},doc.revision);
  assert.equal(closed.work.walks,0);
  await doc.save();
  doc.close();
});

/** The same finder has a narrower duplicate policy for Folio. A same-size
 * replacement from a former generation cannot cross the native boundary. */
test('Spatial review admits overlapping ranges only from the latest Find and one exact owner', async () => {
  const doc = await openFixture(()=>true,'Leonardo aaa');
  const {review,target,work} = reviewFixture(doc,false,()=>true);
  const signal = new AbortController().signal;
  const find = ()=>review.find({...filter,literal:'aa',whole:false},signal);
  assert.equal(work.walks,0);
  const old = await find();
  const current = await find();
  assert.equal(work.walks,2);
  assert.equal(current.rows.length,2);
  assert.throws(()=>review.link([current.rows[0],old.rows[1]],target,signal));
  assert.throws(()=>review.link([current.rows[0],current.rows[0]],target,signal));
  assert.equal(work.installs,0);
  const selected = bulkChoices(current,review.original,false,target);
  assert.deepEqual(selected,current.rows);
  review.link(selected,target,signal);
  assert.equal(work.walks,2);
  assert.equal(work.installs,1);
  assert.equal(doc.semantics.properties().length,2);
  assert.throws(()=>review.link(selected,target,signal),/Changed source/);
  let suppress = true;
  const next = reviewFixture(doc,false,()=>suppress,target).review;
  const exact = await next.find({...filter,literal:'aa',whole:false},signal);
  assert.equal(bulkChoices(exact,next.original,false,target).length,0);
  assert.throws(()=>next.link(exact.rows,target,signal),/Already linked/);
  suppress = false;
  assert.equal(bulkChoices(exact,next.original,false,target).length,2);
  suppress = true;
  const partial = await next.find({...filter,literal:'aaa',whole:false},signal);
  assert.equal(bulkChoices(partial,next.original,false,target).length,1);
  doc.editor(doc.first).dispatch({kind:'undo'},doc.revision);
  assert.equal(doc.semantics.properties().length,0);
  await doc.save();
  doc.close();
});

test('exact Property sets deny the last participant before any mixed effect and replay identities',async()=>{
  let denied=false,expiry;
  const doc=await openFixture(({action,target})=>{
    if (action==='edit' && target.id==='other') {
      expiry?.abort();
      return !denied;
    }
    return true;
  });
  const {semantics}=doc;
  const editor=doc.editor(doc.first);
  const events=[];
  editor.subscribe(delta=>events.push(delta));
  const apply=set=>semantics.applyPropertySet({...set,owner:doc.owner,epoch:doc.epoch},doc.revision,expiry?.signal);
  const range={block:'text',start:0,end:8};
  const mark={type:'core/bold@1',value:true};
  const create={kind:'createAtRange',range,marks:[mark,mark,mark]};
  assert.equal(typeof semantics.applyPropertySet,'function');
  assert.throws(()=>apply({...create,marks:[mark,{type:'missing',value:true}]}));
  assert.equal(doc.revision,0);
  const {properties:ids}=apply(create);
  const initial=semantics.properties();
  assert.equal(new Set(ids).size,3);
  editor.dispatch({kind:'undo'},doc.revision);
  assert.deepEqual(semantics.properties(),[]);
  editor.dispatch({kind:'redo'},doc.revision);
  assert.deepEqual(semantics.properties(),initial);
  const other=doc.semantics.createRangeProperties({...mark,ranges:[{...range,block:'other'}]},doc.revision).properties[0];
  await doc.save();
  const revision=doc.revision, before=semantics.properties();
  const changes=[{kind:'metadata',property:ids[0],meta:{note:'a'}},
    {kind:'metadata',property:ids[1],meta:{note:'b'}},{kind:'remove',property:other}];
  const set={kind:'reviseProperties',changes};
  events.length=0;
  assert.throws(()=>apply({...set,changes:[...changes,changes[0]]}));
  assert.throws(()=>semantics.applyPropertySet({...set,owner:doc.owner,epoch:'stale'},revision));
  assert.throws(()=>semantics.applyPropertySet({...set,owner:doc.owner,epoch:doc.epoch},revision-1));
  denied=true;
  assert.throws(()=>apply(set),/authority/);
  denied=false;
  expiry=new AbortController();
  assert.throws(()=>apply(set),/abort/i);
  expiry=undefined;
  assert.deepEqual([doc.revision,doc.dirty,events.length],[revision,false,0]);
  assert.deepEqual(semantics.properties(),before);
  apply(set);
  const after=semantics.properties();
  assert.deepEqual(events.map(delta=>delta.headers),[ids.slice(0,2)]);
  assert.equal(doc.revision,revision+1);
  assert.equal(semantics.property(other),undefined);
  assert.deepEqual(after.map(p=>p.meta.note),['a','b',undefined]);
  editor.dispatch({kind:'undo'},doc.revision);
  assert.deepEqual(semantics.properties(),before);
  assert.equal(doc.dirty,false);
  editor.dispatch({kind:'redo'},doc.revision);
  assert.deepEqual(semantics.properties(),after);
  await doc.save();
  doc.close();
});
