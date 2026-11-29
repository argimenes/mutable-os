// @vitest-environment node
import { expect, it } from 'vitest';
import Database from 'better-sqlite3';
import { decodeBlockTree } from '../block-tree/codecs';
import type { ExistingBlockDto } from '../block-tree/types';
import { collectFacts } from '../knowledge/collect-facts';
import { DEFAULT_POLICY } from '../knowledge/policy';
import { nativeBytes, captureNative } from '../persistence/native-resource';
import { projectSaved } from './saved-projection';
import { sqlSavedFacts } from './saved-facts';
import { migrate } from './schema.mjs';
import { reconcile, baseline, readProjection } from './reconcile.mjs';
import { planPassages, verifyPassage } from '../retrieval/passages.mjs';
import { expandPassage } from '../../experiments/liminal-spaces/expand-passages.mjs';
import { extractPackageData } from './package-data.mjs';
import { anchorType } from '../features/liminal/model';

const vault='18e2b9ce-d3e7-4a14-b67d-b265437bcad8';
const text=(id:string, value:string, types:string[]=[])=>({id,type:'standoff-editor-block',text:value,
  standoffProperties:types.map((type,i)=>({id:id+i,type,value:'semantic-'+i,start:0,end:1}))});
const types=['codex/entity-reference','codex/claim-reference','codex/time-reference','style/bold'];
const note={id:'note',type:'container-block',metadata:{liminalNote:true},children:[{id:'table',type:'table-block',children:[
  {id:'row',type:'table-row-block',children:[{id:'cell',type:'table-cell-block',children:[text('comment','Florence entered the record.',types)]}]}]}]};
const space={id:'space',type:'container-block',metadata:{title:'Letters'},children:[note]};
const source={...text('p','Michelangelo wrote to Florence.'),standoffProperties:[
  {id:'first',type:anchorType,value:'note',start:0,end:1},{id:'second',type:anchorType,value:'note',start:30,end:30,isZeroWidth:true}]};
function dto(edge:string):ExistingBlockDto {return {id:'resource',type:'document-block',children:[{id:'page',type:'page-block',
  children:[source],relation:{['liminal:'+edge]:space}}],relation:{'liminal:north':{id:'abstract',type:'container-block',
    metadata:{title:'Abstract'},children:[{id:'document-note',type:'container-block',metadata:{liminalNote:true},
      children:[text('summary','Document level evidence.',['codex/entity-reference'])]}]}}};}

it('extracts and retrieves owned notes through saved SQLite, preserves semantic identity after moving and enforces exclusion',async()=>{
  const db=new Database(':memory:');
  try {
    migrate(db,'mutable',{fresh:true,vaultGuid:vault});
    db.exec(`INSERT INTO Entity(guid,name,nameKey) VALUES ('semantic-0','Florence','florence'),('artist','Artist','artist');
      INSERT INTO Relationship(guid,sourceEntityGuid,typename,targetEntityGuid) VALUES ('relation','semantic-0','patron','artist');
      INSERT INTO Claim(guid,typename,expression) VALUES ('semantic-1','Trait','Painted');
      INSERT INTO ClaimParticipant(guid,claimGuid,entityGuid,role,ordinal) VALUES ('role','semantic-1','semantic-0','subject',0);`);
    let prior:unknown;
    for(const edge of ['west','east']){
      const state=decodeBlockTree(dto(edge)).state;
      const live=await collectFacts(state,'resource');
      const saved=await projectSaved(nativeBytes(captureNative(state,'resource')),vault);
      const path='letters.ink';
      reconcile(db,saved,{path,contentHash:saved.contentHash},baseline(db,'resource'));
      const sql=await sqlSavedFacts(db,{resourceId:'resource',path,byteHash:saved.contentHash,policy:DEFAULT_POLICY});
      expect(sql.facts.mentions).toEqual(live.mentions);
      expect(live.mentions.map(m=>m.ranges[0].blockId).sort()).toEqual(['comment','summary']);
      const annotations=sql.facts.annotations.filter(a=>a.blockId==='comment');
      expect(annotations.map(a=>a.type)).toEqual(types);
      expect(sql.facts.annotations.find(a=>a.blockId==='p'&&a.start===30)?.end).toBe(30);
      const graph=extractPackageData(db,{entities:[sql.facts.mentions[0].targetId],claimsById:[annotations[1].value],claims:true,relationships:true});
      for(const name of ['Relationship','Claim','ClaimParticipant'])expect(graph.data.tables.find((t:any)=>t.name===name).rows).toHaveLength(1);
      if(prior) expect(annotations).toEqual(prior); prior=annotations;
      const projection=readProjection(db,'resource');
      const chunks=planPassages(projection);
      const supplementary=chunks.filter((c:any)=>c.spans.some((s:any)=>s.provenance.supplement?.noteId==='note'));
      expect(supplementary).toHaveLength(1);
      expect(supplementary[0].spans[0].provenance).toEqual({pageId:'page',supplement:{ownerId:'page',spaceId:'space',spaceTitle:'Letters',edge,noteId:'note'}});
      expect(chunks.find((c:any)=>c.text.includes('Document level')).spans[0].provenance.supplement)
        .toEqual({ownerId:'resource',spaceId:'abstract',spaceTitle:'Abstract',edge:'north',noteId:'document-note'});
      const principal=chunks.find((c:any)=>c.spans.some((s:any)=>s.blockGuid==='p'));
      const expanded=expandPassage(projection,principal.id);
      expect(expanded).toHaveLength(1); expect(expanded[0].segmentIds).toHaveLength(2);
      expect(expanded[0].spans[0].provenance.supplement.noteId).toBe('note');
      expect(expandPassage(projection,supplementary[0].id).map(c=>c.text)).toEqual([principal.text]);
      expect(expandPassage(projection,principal.id,0)).toEqual([]);
      const restored:any[]=[];
      verifyPassage(projection,supplementary[0],(_span:any,p:any)=>restored.push(p));
      expect(restored[0]).toEqual(supplementary[0].spans[0].provenance);
      expect(()=>planPassages({...projection,resource:{...projection.resource,indexStatus:'stale'}})).toThrow();
      const policy={version:1 as const, opaqueTypes:['table-block']};
      const excluded=await projectSaved(nativeBytes(captureNative(state,'resource')),vault,policy);
      expect(excluded.blocks.find(b=>b.block.guid==='comment').runs).toEqual([]);
      expect((await collectFacts(state,'resource',undefined,undefined,{extraction:policy})).mentions.some(m=>m.ranges[0].blockId==='comment')).toBe(false);
    }
  } finally {db.close();}
});
