/** Facta implementation of the existing native StorageProvider boundary.
 * The actual Chrysalis Document owner edits and validates in memory. Manual
 * Save installs the captured wire as independent canonical graph records.
 * No native JSON file or second authoritative image is written.
 * Glossary: ../../../ontology/glossary.md#concept-document, #concept-block,
 * #term-text-gap, #term-checkpoint.
 */
import { randomUUID } from 'node:crypto';
import { parseFile } from '../../application/profile.mts';
import { createResolver } from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { qualifyEntityReference } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { factaAddress } from './store.mjs';
import { addressKey, digest, field, fromJSON, toJSON, makeRecord, incidence, string, integer, serializeRecord } from './codec.mjs';

const wireValue = value=>fromJSON(value,true);
const installedRegistry=mediaServices().registry;
const fieldsOf = object=>Object.fromEntries(Object.entries(object).map(([key,value])=>[key,wireValue(value)]));
const recordWire = record=>toJSON(record.fields.wire);
const ordering = records=>records.sort((a,b)=>Number(field(a,'wireIndex'))-Number(field(b,'wireIndex')));
function orderedObject(keys,values){return Object.fromEntries(keys.map(key=>[key,values[key]]));}
function fileKey(key){if(typeof key!=='string'||!key.length||key.length>512||key.includes('\0')||key.startsWith('/')||key.split('/').some(part=>part==='..'||!part))throw Error('Invalid virtual Document binding');return key;}
const nativeAddress=(cabinet,kind,owner,id)=>factaAddress(cabinet,kind,id,owner);

/** Split a checked native image by actual authored constituents. Wire ranks
 * preserve reconstruction order; text exists once in its TextBlock record. */
export function captureNativeRecords(cabinet,key,file,token,encoding='compact'){
  const owner=file.owner;
  const blockAddress=id=>nativeAddress(cabinet,'block',owner,id);
  const headerAddress=id=>nativeAddress(cabinet,'standoff-property',owner,id);
  const records=[];
  const blockGenerations=new Map();
  for(const [index,block] of file.blocks.entries()){
    const {properties,...wire}=block;
    const data={...wire.data};
    const isText=installedRegistry.block(block.type).capabilities.includes('standoff.text');
    const text=data.text;
    if(isText)delete data.text;
    if(block.type==='mutable/block-binding@1'){
      records.push(makeRecord(nativeAddress(cabinet,'source-binding',owner,block.id),'source-binding',
        {wire:wireValue(block.data)},[incidence('receiving','binding','receiving',blockAddress(block.id)),
          incidence('source','binding','source',nativeAddress(block.data.scope,'block',block.data.owner,block.data.block))]));
      for(const key of Object.keys(data))delete data[key];
    }
    const kind=block.id===file.root?'document-block':isText?'text-block':'block';
    const fields={wire:wireValue({...wire,data}),wireKeys:wireValue(Object.keys(block)),dataKeys:wireValue(Object.keys(block.data)),wireIndex:integer(index)};
    if(isText){fields.text=string(text);blockGenerations.set(block.id,digest(text));}
    records.push(makeRecord(blockAddress(block.id),kind,fields));
    for(const [rank,property] of properties.entries()){
      records.push(makeRecord(nativeAddress(cabinet,'block-property',owner,JSON.stringify([block.id,property.id])),
        'block-property',{wire:wireValue(property),wireIndex:integer(rank)},[incidence('owner','property','block',blockAddress(block.id))]));
    }
  }
  for(const [index,edge] of file.relations.entries()){
    const {subject,object,...wire}=edge;
    records.push(makeRecord(nativeAddress(cabinet,'block-relation',owner,edge.id),'block-relation',
      {wire:wireValue(wire),wireKeys:wireValue(Object.keys(edge)),wireIndex:integer(index)},[
        incidence('subject','composition','subject',blockAddress(subject)),
        incidence('object','composition','object',nativeAddress(cabinet,'block',object.owner,object.id),edge.order),
      ]));
  }
  for(const [index,property] of file.standoff.entries()){
    const {segments,...wire}=property;
    records.push(makeRecord(headerAddress(property.id),'standoff-property',
      {wire:wireValue(wire),wireKeys:wireValue(Object.keys(property)),wireIndex:integer(index)}));
    for(const [rank,segment] of segments.entries()){
      const {anchor,block,...segmentWire}=segment;
      records.push(makeRecord(nativeAddress(cabinet,'standoff-segment',owner,JSON.stringify([property.id,segment.id])),
        'standoff-segment',{wire:wireValue(segmentWire),wireKeys:wireValue(Object.keys(segment)),anchor:wireValue(anchor),
          wireIndex:integer(rank),generation:string(blockGenerations.get(block)??'nontext')},[
          incidence('header','segment','header',headerAddress(property.id)),
          incidence('target','segment','target',blockAddress(block)),
        ]));
    }
  }
  const {blocks,relations,standoff,...wire}=file;
  records.push(makeRecord(nativeAddress(cabinet,'document-binding',owner,'binding'),'document-binding',
    {name:string(key),token:string(token),encoding:string(encoding),wire:wireValue(wire),wireKeys:wireValue(Object.keys(file))},
    [incidence('document','binding','document',blockAddress(file.root))]));
  return records;
}

/** Reconstruct the native owner image from its canonical graph only. Original
 * wire object key and array order are retained for conditional read-back. */
export function reconstructNative(records){
  const binding=records.find(r=>r.kind==='document-binding');
  if(!binding)throw Error('Missing Document binding');
  const kinds=kind=>ordering(records.filter(r=>r.kind===kind));
  const linked=(record,role)=>record.incidences.find(i=>i.role===role)?.target.v;
  const properties=new Map();
  for(const row of kinds('block-property')){
    const id=linked(row,'block').id;
    if(!properties.has(id))properties.set(id,[]);
    properties.get(id).push(recordWire(row));
  }
  const bindings=new Map(kinds('source-binding').map(row=>[linked(row,'receiving').id,recordWire(row)]));
  const blocks=ordering(records.filter(r=>['document-block','text-block','block'].includes(r.kind))).map(row=>{
    const base=recordWire(row),data={...(bindings.get(row.address.id)??base.data)};
    if(row.fields.text)data.text=field(row,'text');
    return orderedObject(toJSON(row.fields.wireKeys),{...base,data:orderedObject(toJSON(row.fields.dataKeys),data),properties:properties.get(row.address.id)??[]});
  });
  const relations=kinds('block-relation').map(row=>{
    const object=linked(row,'object'),subject=linked(row,'subject');
    return orderedObject(toJSON(row.fields.wireKeys),{...recordWire(row),subject:subject.id,object:{owner:object.owner,id:object.id}});
  });
  const segments=new Map();
  for(const row of kinds('standoff-segment')){
    const header=linked(row,'header').id,target=linked(row,'target').id;
    if(!segments.has(header))segments.set(header,[]);
    segments.get(header).push(orderedObject(toJSON(row.fields.wireKeys),{...recordWire(row),block:target,anchor:toJSON(row.fields.anchor)}));
  }
  const standoff=kinds('standoff-property').map(row=>orderedObject(toJSON(row.fields.wireKeys),{
    ...recordWire(row),segments:segments.get(row.address.id)??[],
  }));
  return orderedObject(toJSON(binding.fields.wireKeys),{...recordWire(binding),blocks,relations,standoff});
}
const bodyKey=record=>serializeRecord({...record,revision:0,attribution:{}});

/** Existing asynchronous native binding contract, with exact conditional
 * token and successful acknowledgement. The caller is a trusted native
 * owner; each write gets one actual owner-local grant. No direct mutation
 * port for native records is given to Knowledge consumers. */
export function factaNativeStorage(store,actor){
  function binding(key){
    return store.prepare("SELECT record_key FROM facta_node_index WHERE record_kind='document-binding' AND label=? AND state='active'").get(fileKey(key));
  }
  return {
    async read(key){
      store.live();
      const row=binding(key);
      if(!row)return;
      const record=store.getKey(row.record_key);
      const file=reconstructNative(store.readOwner(record.address.owner));
      const bytes=field(record,'encoding')==='pretty2-newline'?JSON.stringify(file,null,2)+'\n':JSON.stringify(file);
      if(digest(bytes)!==field(record,'token'))throw Error('Captured native checkpoint digest differs');
      return {bytes,token:field(record,'token')};
    },
    async replace(key,expected,bytes){
      store.live();fileKey(key);
      const trace={inputBytes:Buffer.byteLength(bytes),visitedRecords:0,capturedRecords:0,changedRecords:0,parseMs:0,ownerReadMs:0,splitMs:0,reconstructMs:0,compareMs:0,admissionMs:0,commitMs:0};
      const start=performance.now();
      let phase=performance.now();
      const file=parseFile(bytes,'document');trace.parseMs=performance.now()-phase;
      phase=performance.now();
      const installed=binding(key);
      const previous=installed&&store.getKey(installed.record_key);
      if((previous?field(previous,'token'):null)!==expected)throw Object.assign(Error('Native binding changed'),{code:'conflict'});
      if(previous&&previous.address.owner!==file.owner)throw Error('Native owner substituted');
      const existing=store.readOwner(file.owner);trace.visitedRecords=existing.length;trace.ownerReadMs=performance.now()-phase;phase=performance.now();
      if(!previous&&existing.length)throw Error('Owner already bound; explicit derivation required');
      const encoding=bytes===JSON.stringify(file,null,2)+'\n'?'pretty2-newline':'compact';
      const records=captureNativeRecords(store.cabinetId,key,file,digest(bytes),encoding);trace.capturedRecords=records.length;trace.splitMs=performance.now()-phase;phase=performance.now();
      const restored=reconstructNative(records);
      const reconstructed=encoding==='pretty2-newline'?JSON.stringify(restored,null,2)+'\n':JSON.stringify(restored);
      if(reconstructed!==bytes)throw Error('Wire profile cannot be restored byte-exactly; explicit import conversion needed');
      trace.reconstructMs=performance.now()-phase;phase=performance.now();
      const old=new Map(existing.map(r=>[addressKey(r.address),r]));
      const changes=[];
      for(const record of records){
        const key=addressKey(record.address),current=old.get(key);old.delete(key);
        if(current&&bodyKey(current)===bodyKey(record))continue;
        changes.push({address:record.address,expected:current?.revision??null,kind:record.kind,fields:record.fields,
          incidences:record.incidences,status:record.status});
      }
      for(const record of old.values())changes.push({address:record.address,expected:record.revision,delete:true});
      trace.changedRecords=changes.length;trace.compareMs=performance.now()-phase;
      if(!changes.length){store.metrics.nativeLast={...trace,totalMs:performance.now()-start};return {token:expected,durability:'facta-sqlite-full'};}
      phase=performance.now();
      const grant=store.roleGrant('native',actor,file.owner);
      try{
        store.commit(grant,{operationId:randomUUID(),origin:grant.origin,changes},()=>{
          // The actual native runtime captured this complete admitted image.
          // Wire parser checks the graph/anchors; exact reconstruction proves
          // the split has preserved all authored data and identities.
          const admissionStart=performance.now();parseFile(reconstructed,'document');trace.admissionMs=performance.now()-admissionStart;
        });
      }finally{store.revoke(grant);trace.commitMs=performance.now()-phase;store.metrics.nativeLast={...trace,totalMs:performance.now()-start};}
      return {token:digest(bytes),durability:'facta-sqlite-full'};
    },
  };
}
export function createFactaNativeResolver(store,actor){
  return createResolver({...mediaServices(),storage:factaNativeStorage(store,actor)});
}
/** Projection of a native mark's actual value using the existing qualified
 * Entity-reference interpreter; unfamiliar mark kinds retain wire data. */
export function projectedNativeReferent(cabinet,record){
  if(record.kind!=='standoff-property')return;
  const header=recordWire(record);
  if(!['mutable/entity-reference@1','codex/entity-reference'].includes(header.type))return;
  const target=qualifyEntityReference(header.value,cabinet);
  return target&&factaAddress(target.cabinet,'entity',target.id);
}
