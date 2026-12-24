/** Facta private graph checkpoint route and explicit restoration codec.
 * The actual Chrysalis Document owner edits and validates in memory. Manual
 * Save installs changed native groups as independent canonical graph records.
 * No native JSON file or second authoritative image is written.
 * Glossary: ../../../ontology/glossary.md#concept-document, #concept-block,
 * #term-text-gap, #term-checkpoint.
 */
import { bindCheckpoint } from './checkpoint.mjs';
import { checkpointProviders } from '../../application/checkpoint-route.mts';
import { parseFile } from '../../application/profile.mts';
import { createResolver } from '@metamorphosis/chrysalis-i1/application';
import { mediaServices } from '@metamorphosis/chrysalis-i1/media';
import { qualifyEntityReference } from '@metamorphosis/chrysalis-i1/knowledge/identity';
import { factaAddress } from './store.mjs';
import { digest, field, fromJSON, toJSON, makeRecord, incidence, string, integer } from './codec.mjs';

const wireValue = value=>fromJSON(value,true);
const installedRegistry=mediaServices().registry;
const recordWire = record=>toJSON(record.fields.wire);
const ordering = records=>records.sort((a,b)=>Number(field(a,'wireIndex'))-Number(field(b,'wireIndex')));
function orderedObject(keys,values){return Object.fromEntries(keys.map(key=>[key,values[key]]));}
function fileKey(key){if(typeof key!=='string'||!key.length||key.length>512||key.includes('\0')||key.startsWith('/')||key.split('/').some(part=>part==='..'||!part))throw Error('Invalid virtual Document binding');return key;}
const nativeAddress=(cabinet,kind,owner,id)=>factaAddress(cabinet,kind,id,owner);

/** Split a checked native image by actual authored constituents. Wire ranks
 * preserve reconstruction order; text exists once in its TextBlock record. */
export function captureNativeRecords(cabinet,key,file,token,encoding='compact',priorText=new Map()){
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
      const generation=blockGenerations.get(block)??priorText.get(block);
      if(!generation)throw Error('Missing exact native target generation');
      records.push(makeRecord(nativeAddress(cabinet,'standoff-segment',owner,JSON.stringify([property.id,segment.id])),
        'standoff-segment',{wire:wireValue(segmentWire),wireKeys:wireValue(Object.keys(segment)),anchor:wireValue(anchor),
          wireIndex:integer(rank),generation:string(generation)},[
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
// A read can transfer its already verified basis to exactly that cold
// admission. Export-only results do not keep an owner cache in the provider.
const coldRecords=new WeakMap();

/** Private graph binding. Complete wire is demanded only by restoration
 * or explicit inspection. A generic file caller cannot replace this owner. */
export function factaNativeStorage(store,actor){
  function binding(key){
    store.live();
    const row=store.prepare("SELECT record_key FROM facta_node_index WHERE record_kind='document-binding' AND label=?").get(fileKey(key));
    const head=row&&store.getKey(row.record_key);
    if(row&&(!head||field(head,'name')!==key||head.kind!=='document-binding'))throw Error('Corrupt checkpoint head');
    return head;
  }
  const storage={
    async read(key){
      return store.db.transaction(()=>{
        const head=binding(key);
        if(!head)return;
        const records=store.readOwner(head.address.owner);
        if(records.length!==Number(field(head,'recordCount')))throw Error('Checkpoint membership differs');
        const file=reconstructNative(records);
        const bytes=JSON.stringify(file,null,2)+'\n';
        parseFile(bytes,'document');
        if(file.owner!==head.address.owner||field(head,'encoding')!=='pretty2-newline')throw Error('Checkpoint owner or format differs');
        const result={bytes,token:field(head,'token')};
        coldRecords.set(result,records);
        return result;
      })();
    },
    async replace(){throw Error('Native binding changed to graph-only admission');},
  };
  checkpointProviders.set(storage,Object.assign((resident,key,record)=>{
    const records=record?coldRecords.get(record):[];
    if(!records)throw Error('Missing verified capture basis');
    if(record)coldRecords.delete(record);
    return bindCheckpoint({store,actor,resident,key,records,binding});
  },{requireLive:store.live}));
  return storage;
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
