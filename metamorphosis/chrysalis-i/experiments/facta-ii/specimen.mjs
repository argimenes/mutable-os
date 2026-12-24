/** Construct one illustrative authorial Cabinet using actual Facta owners.
 * No research material or historical assertions are imported.
 * Glossary: ../../../ontology/glossary.md#concept-cabinet, #concept-claim.
 */
import {randomUUID} from 'node:crypto';
import {factaAddress} from './store.mjs';
import {makeRecord,string,integer,incidence,reference,fromJSON,val} from './codec.mjs';
import {createFactaNativeResolver} from './native.mjs';
import {cabinetKnowledgeTarget} from '@metamorphosis/chrysalis-i1/knowledge/identity';

export async function seedSpecimen(store){
  const addr=(kind,id=randomUUID())=>factaAddress(store.cabinetId,kind,id);
  const actor=addr('actor'),identity=store.roleGrant('identification',null);
  store.write(identity,[makeRecord(actor,'actor',{name:string('Illustrative researcher')})]);
  store.revoke(identity);
  const declared=store.roleGrant('identification',actor);
  store.write(declared,[makeRecord(addr('profile'),'profile',{name:string('Facta II experimental')},[incidence(randomUUID(),'declaration','actor',actor)])]);
  store.revoke(declared);
  const grant=store.roleGrant('knowledge',actor);
  const ent=(name,typename)=>makeRecord(addr('entity'),'entity',{name:string(name),typename:string(typename)});
  const andrea=ent('Andrea del Verrocchio','Person'),leo=ent('Leonardo da Vinci','Person'),luca=ent('Luca Landucci','Person'),
    florence=ent('Florence','Place'),painter=ent('Renaissance painter','Concept'),population=ent('Population','PropertyType');
  const year=makeRecord(addr('time'),'time',{name:string('1492'),typename:string('Time'),start:fromJSON({year:1492}),precision:string('year')});
  store.write(grant,[andrea,leo,luca,florence,painter,population,year]);
  const role=(family,role,target)=>incidence(randomUUID(),family,role,target.address);
  const statement=(kind,roles,fields={})=>makeRecord(addr('statement'),'statement',{statementKind:string(kind),...fields},roles);
  const trait=statement('trait',[role('participant','Subject',andrea),role('qualifier','type-of',painter)]);
  const claim=statement('claim',[role('participant','Subject',leo),role('participant','AccordingTo',luca),role('participant','Participant',andrea),role('qualifier','at-time',year)],{expression:string('Illustrative studio study'),semanticType:string('Event')});
  const relation=statement('relationship',[role('participant','source',leo),role('participant','target',andrea)],{semanticType:string('studied with'),relationshipMode:string('binary')});
  const nary=statement('relationship',[role('participant','visitor',leo),role('participant','witness',luca),role('participant','place',florence)],{semanticType:string('illustrative meeting'),relationshipMode:string('nary')});
  const property=statement('property',[role('participant','Subject',florence),role('classifier','property-type',population),role('participant','AccordingTo',luca)],{value:integer(50000)});
  const point=statement('datapoint',[role('dimension','dimension',florence)],{value:val('decimal',{coefficient:'12345678901234567890',scale:3})});
  store.write(grant,[trait,claim,relation,nary,property,point]);store.revoke(grant);
  const resolver=createFactaNativeResolver(store,actor);
  const document=await resolver.create('Illustrative notes.ink',{text:'Andrea del Verrocchio and Leonardo da Vinci. This is an illustrative Facta II specimen, not historical evidence. A😀é'});
  document.semantics.dispatch({kind:'createProperty',type:'mutable/entity-reference@1',owner:{kind:'document'},
    value:cabinetKnowledgeTarget(store.cabinetId,'entities',andrea.address.id),segments:[{block:document.first.id,anchor:{kind:'range',start:0,end:22}}]},document.revision);
  await document.save();document.close();
  return actor;
}
