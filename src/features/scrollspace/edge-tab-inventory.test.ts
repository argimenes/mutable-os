// @vitest-environment jsdom
import {createRoot} from 'solid-js';
import {expect,it} from 'vitest';
import {CanonicalRepository} from '../../block-tree/repository';
import {TreeCommands} from '../../block-tree/commands';
import {decodeBlockTree} from '../../block-tree/codecs';
import {edgeTabInventory} from './edge-tab-inventory';

it('tracks document-owned tab membership and leaves unrelated rows alone during typing',()=>{
 const state=decodeBlockTree({type:'document-block',children:[
   {id:'text',type:'standoff-editor-block',text:'A'},
   {id:'row',type:'sticky-tab-row-block',children:[{id:'tag',type:'sticky-tab-block'}]},
   {id:'far',type:'container-block'}
 ]}).state;
 const repo=new CanonicalRepository(state),commands=new TreeCommands(repo,k=>k);
 const place=(id:string)=>Object.values(state.placements).find(p=>state.contents[p.contentKey].payload.id===id)!;
 const row=place('row'),tag=place('tag');
 const release=createRoot(end=>{
   const tabs=edgeTabInventory(repo,()=>state.rootPlacementKey),prior=tabs();
   expect(prior).toEqual([tag.key]);
   commands.replaceInlineRange(place('text').key,0,0,'B');
   expect(tabs()).toBe(prior);
   repo.commit('Hide row as a container',[{kind:'put-content',record:{...repo.readState().contents[row.contentKey],viewType:'container-block'}}]);
   expect(tabs()).toEqual([]);repo.undo();expect(tabs()).toEqual([tag.key]);
   return end;
 });
 release();
});
