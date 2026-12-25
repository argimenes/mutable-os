/** Focused actual Cabinet discriminators for the approved Entity nexus.
 * Glossary: ../../ontology/glossary.md#concept-entity, #concept-trait, #concept-claim.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import Database from 'better-sqlite3';
import { openCabinetKnowledge } from '../host/cabinet-knowledge.mjs';
import { canonicalInquiryDefinition } from '../../../src/knowledge-sqlite/persistent-inquiry.mjs';

function cabinet(t) {
  const root = mkdtempSync(join(tmpdir(), 'cardex-nexus-'));
  const store = openCabinetKnowledge(root);
  t.after(() => { store.close(); rmSync(root, { recursive: true, force: true }); });
  const entity = (name, type = 'Concept') => store.write({ id: randomUUID(), operationId: randomUUID(),
    expected: null, fields: { name, type } }).record;
  return { root, store, entity };
}
const actor = { id: randomUUID(), name: 'Researcher', createdUtc: '2026-12-13T00:00:00.000Z' };
const participation = { actor, check() {}, checkOrigin() {} };
const incidence = (role, record) => ({ id: randomUUID(), role, target: record.target });

// Exercise the shared Cabinet entry point. Calling canonicalEntityPage directly
// would bypass the boundary between CARDex list options and ELW rank requests.
test('ELW Name and Linked Text ranks keep canonical ordering separate from CARDex options', t => {
  const { store, entity } = cabinet(t);
  const andrea = entity('Andrea del Verrocchio', 'Person');
  const leonardo = entity('Leonardo da Vinci', 'Person');
  const canonical = { field: 'name', match: 'contains', orderBy: 'name', direction: 'desc' };
  const page = store.search({ term: 'Andrea', canonical });
  assert.deepEqual(page.rows.map(row => row.id), [andrea.id]);

  // Linked Text has already matched the wording. Resolve only those targets,
  // keeping the rank order independent of the order of the supplied members.
  const ranked = store.search({
    term: '', limit: 100,
    canonical: { ...canonical, members: [andrea.target, leonardo.target], rankOnly: true },
  });
  assert.deepEqual(ranked.ranks.map(rank => rank.target), [leonardo.target, andrea.target]);
  assert.deepEqual(ranked.rows, []);
  assert.equal(ranked.unresolved, 0);
  for (const extra of [{ orderBy: 'name' }, { direction: 'desc' }]) {
    assert.throws(() => store.search({ term: 'Andrea', canonical, ...extra }), /Invalid canonical Entity page/);
  }
});

test('native All status, exact eligible kind and unknown date ordering share the recorded predicate', t => {
  const { root, store, entity } = cabinet(t);
  const first = entity('Painter'), second = entity('Painter retired'), other = entity('Painter person', 'Person');
  const db = new Database(join(root, '.mutable', 'mutable.db'));
  try {
    db.prepare('UPDATE Entity SET deletedUtc=?,createdUtc=NULL WHERE guid=?').run('2026-12-20T00:00:00.000Z', second.id);
  } finally { db.close(); }
  for (const direction of ['asc', 'desc']) {
    const page = store.search({ term: 'Painter', status: 'all', orderBy: 'created', direction, eligibleKind: 'Concept' });
    assert.deepEqual(page.rows.map(r => r.id), [first.id, second.id]);
    assert.equal(page.rows[1].addedUtc, null);
  }
  assert.deepEqual(store.search({ status: 'deleted' }).rows.map(r => r.id), [second.id]);
  assert.equal(store.search({ status: 'active' }).total, 2);
  assert.equal(store.search({ eligibleKind: 'Time' }).total, 0);
  assert.equal(JSON.parse(canonicalInquiryDefinition({ profile: 'native-entity-search@2', term: 'Painter', status: 'all' })).status, 'all');
  assert.equal(JSON.parse(canonicalInquiryDefinition({ profile: 'native-entity-search@1', term: 'Painter', deleted: false })).deleted, false);
});

test('Trait shared Subject and distinct attributed statement preserve independently meaningful identities', t => {
  const { store, entity } = cabinet(t);
  const leo = entity('Leonardo', 'Person'), peer = entity('Peer', 'Person');
  const painter = entity('Painter'), luca = entity('Luca'), another = entity('Another witness');
  const original = { cabinet: store.cabinet, id: randomUUID(), operationId: randomUUID(), expected: null,
    kind: 'Trait', expression: 'Painter', participants: [incidence('Subject', leo), incidence('AccordingTo', luca)],
    qualifiers: [incidence('type-of', painter)] };
  const other = { ...original, id: randomUUID(), operationId: randomUUID(),
    participants: [incidence('Subject', peer), incidence('AccordingTo', another)], qualifiers: [incidence('type-of', painter)] };
  store.commitClaim(original, () => {}, participation);
  store.commitClaim(other, () => {}, participation);
  const roles = [{ family: 'participant', role: 'Subject', entity: leo.target },
    { family: 'participant', role: 'AccordingTo', entity: luca.target }];
  assert.deepEqual(store.cardexRead({ kind: 'claims', claimKind: 'Trait', roles, expression: 'Painter' }).rows.map(r => r.id), [original.id]);
  const current = store.inspect('claims', original.id).record;
  const shared = { ...original, expected: current.revision, operationId: randomUUID(),
    participants: [...original.participants, incidence('Subject', peer)] };
  store.commitClaim(shared, () => {}, participation);
  assert.equal(store.cardexRead({ kind: 'connected', family: 'traits', entity: peer.target }).rows.length, 2);
  assert.equal(store.cardexRead({ kind: 'connected', family: 'claims', entity: peer.target }).rows.length, 0);
  assert.deepEqual(store.inspect('claims', original.id).record.participants.map(r => r.incidence.guid).sort(), shared.participants.map(r => r.id).sort());
  assert.equal(store.inspect('claims', other.id).record.revision, 0);
});

test('binary Relationship receipt, multiplicity and endpoint admission preserve exact edge', t => {
  const { store, entity, root } = cabinet(t);
  const a=entity('A'), b=entity('B'), c=entity('C');
  const change={cabinet:store.cabinet,id:randomUUID(),operationId:randomUUID(),expected:null,
    source:a.target,target:b.target,type:'knows'};
  const first=store.writeRelationship(change,()=>{},participation);
  assert.equal(first.committed,true);
  assert.equal(store.writeRelationship(change,()=>{},participation).committed,false);
  assert.throws(()=>store.writeRelationship({...change,type:'changed'},()=>{},participation),/differs/);
  const duplicate={...change,id:randomUUID(),operationId:randomUUID()};
  store.writeRelationship(duplicate,()=>{},participation);
  assert.equal(store.cardexRead({kind:'connected',family:'relationships',entity:a.target}).rows.length,2);
  const row=store.inspect('relationships',change.id).record;
  const db=new Database(join(root,'.mutable','mutable.db'));
  try {
    db.prepare('UPDATE Relationship SET attributes=? WHERE guid=?').run(JSON.stringify({ provenance:'original' }),change.id);
    db.prepare('UPDATE Entity SET deletedUtc=? WHERE guid=?').run('2026-12-20T00:00:00.000Z',c.id);
  } finally {db.close();}
  const edit={...change,expected:row.revision,operationId:randomUUID(),target:a.target};
  assert.throws(()=>store.writeRelationship({...edit,target:c.target},()=>{},participation),/retired/);
  store.writeRelationship(edit,()=>{},participation);
  const current=store.inspect('relationships',change.id).record;
  assert.deepEqual(current.attributes,{provenance:'original'});
  assert.equal(current.endpoints[1].target.id,a.id);
  assert.equal(store.cardexRead({kind:'relationships',relativeTo:a.target,direction:'in'}).rows.length,1);
  assert.equal(store.inspect('relationships',duplicate.id).record.endpoints[1].target.id,b.id);
  assert.throws(()=>store.writeRelationship({...edit,operationId:randomUUID()},()=>{},participation),/revision/);
  for(let i=0;i<9;i++)store.writeRelationship({...change,id:randomUUID(),operationId:randomUUID()},()=>{},participation);
  const query={kind:'connected',family:'relationships',entity:a.target};
  const firstPage=store.cardexRead(query);
  assert.equal(firstPage.rows.length,8);
  assert.ok(firstPage.next);
  const secondPage=store.cardexRead({...query,after:firstPage.next});
  assert.equal(secondPage.rows.length,3);
  assert.equal(new Set([...firstPage.rows,...secondPage.rows].map(row=>row.id)).size,11);
  assert.throws(()=>store.cardexRead({...query,entity:b.target,after:firstPage.next}),/expired/);
});

test('recorded-year overlap uses actual Time and documentary evidence survives unavailable source', t=>{
  const {store,entity,root}=cabinet(t);
  const person=entity('Person','Person'), time=entity('1490–1494','Time'), uncertain=entity('Possibly 1492','Time');
  const db=new Database(join(root,'.mutable','mutable.db'));
  const source=randomUUID();
  try{
    const insertTime=db.prepare('INSERT INTO Time(entityGuid,startYear,endYear,precision,extentKind,certainty) VALUES (?,?,?,?,?,?)');
    insertTime.run(time.id,1490,1494,'year','range',null);
    insertTime.run(uncertain.id,1492,null,'year',null,'uncertain');
  }finally{db.close();}
  function create(when){
    const change={cabinet:store.cabinet,id:randomUUID(),operationId:randomUUID(),expected:null,kind:'Event',expression:'Event',
      participants:[incidence('Subject',person)],qualifiers:when?[incidence('at-time',when)]:[]};
    store.commitClaim(change,()=>{},participation);
    return change.id;
  }
  const exact=create(time), notExact=create(uncertain), absent=create();
  const evidence=new Database(join(root,'.mutable','mutable.db'));
  try{evidence.prepare('INSERT INTO ClaimEvidence(guid,claimGuid,resourceGuid,blockGuid,sourceContentHash,startIndex,endIndex,coordinate,evidenceKind) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(randomUUID(),exact,source,randomUUID(),'historical',0,1,'cell','quotation');}finally{evidence.close();}
  const read=query=>store.cardexRead({kind:'claims',...query}).rows.map(row=>row.id);
  assert.deepEqual(read({years:{from:1492,to:1495}}),[exact]);
  assert.deepEqual(read({years:{from:1500,to:1502}}),[]);
  assert.equal(read({}).length,3);
  const sources=store.cardexRead({kind:'sources'}).rows;
  assert.deepEqual(sources.map(row=>row.status),['unavailable']);
  assert.deepEqual(read({source:sources[0].source}),[exact]);
  assert.deepEqual(read({source:sources[0].source,roles:[{family:'participant',role:'AccordingTo',entity:person.target}]}),[]);
  assert.deepEqual(store.search({eligibleKind:'Time'}).rows.map(row=>row.id).sort(),[time.id,uncertain.id].sort());
});

test('Relationship ticket admits only binary authoring through the Cabinet service', async t => {
  const { mkdir, mkdtemp, rm } = await import('node:fs/promises');
  const { createDesktopFileService } = await import('../mutable/cabinet-service.mjs');
  const { localFolder } = await import('../host/folder.mjs');
  const { createLocalIdentity } = await import('../host/local-identity.mjs');
  const workspace=await mkdtemp(join(tmpdir(),'cardex-relationship-grant-'));
  const root=join(workspace,'Research');
  await mkdir(root,{recursive:true});
  const identity=await createLocalIdentity(await localFolder(join(workspace,'settings')));
  const files=createDesktopFileService([{kind:'cabinet',location:root}]);
  t.after(async()=>{files.releaseSession();identity.close();await rm(workspace,{recursive:true,force:true});});
  const profile=(await identity.request({op:'identity-create',name:'Research',actorName:'Author'})).profiles.at(-1);
  const {participation}=await identity.request({op:'identity-select',profileId:profile.id});
  const call=(op,fields={})=>files({op,...fields},undefined,identity);
  const [choice]=await call('choices');
  const activation=(await call('activate',{choice:choice.id,mode:'initialise',consent:true})).id;
  const acquire=role=>call('knowledge-acquire',{root:activation,role});
  const reader=await acquire('reader'),writer=await acquire('writer'),relation=await acquire('relationship-writer');
  const args=grant=>({root:activation,cabinet:grant.cabinet,ticket:grant.ticket,participation,origin:participation});
  const create=name=>call('knowledge-write',{...args(writer),change:{id:randomUUID(),operationId:randomUUID(),expected:null,fields:{name}}});
  const a=await create('A'),b=await create('B');
  const change={cabinet:relation.cabinet,id:randomUUID(),operationId:randomUUID(),expected:null,source:a.target,target:b.target,type:'knows'};
  await assert.rejects(call('knowledge-write-relationship',{...args(reader),change}),/writer capability/);
  await assert.rejects(call('knowledge-write',{...args(relation),change:{id:randomUUID(),operationId:randomUUID(),expected:null,fields:{name:'Refused'}}}),/scoped/);
  assert.equal((await call('knowledge-write-relationship',{...args(relation),change})).id,change.id);
  assert.deepEqual(await call('knowledge-write-relationship',{...args(relation),change}),{id:change.id,cabinet:relation.cabinet,
    target:{cabinet:relation.cabinet,namespace:'mutable/cabinet-knowledge@1',family:'relationships',id:change.id}});
  await call('release-root',{root:activation});
  await assert.rejects(call('knowledge-write-relationship',{...args(relation),change}),/retired|unavailable|grant|active Cabinet/i);
  const reopened=(await call('activate',{choice:choice.id,mode:'open'})).id;
  const fresh=await call('knowledge-acquire',{root:reopened,role:'relationship-writer'});
  const receipt=await call('knowledge-write-relationship',{...args(fresh),root:reopened,change});
  assert.equal(receipt.id,change.id);
  const currentReader=await call('knowledge-acquire',{root:reopened,role:'reader'});
  const inspected=await call('knowledge-inspect',{root:reopened,ticket:currentReader.ticket,cabinet:fresh.cabinet,
    kind:'relationships',recordId:change.id});
  assert.deepEqual(inspected.record.endpoints.map(endpoint=>endpoint.target.id),[a.id,b.id]);
});
