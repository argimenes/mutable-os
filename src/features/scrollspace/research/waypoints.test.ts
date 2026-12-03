// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { ReactiveEditor } from '../../../reactive-editor/editor';
import { resolveWaypoint } from './waypoints';
import type { Waypoint } from './model';

it('declines a duplicated passage, a deleted marker, a retired Waypoint and an absent source', () => {
  const point: Waypoint = {kind:'waypoint',version:1,id:'reader',title:'Read',description:'',retired:false,
    target:{kind:'passage',documentId:'letter',blockId:'first',anchorId:'shared'}};
  const segment={type:'portal/passage',annotationId:'shared',start:1,end:3,metadata:{researchWaypoints:[point.id]}};
  const editor=new ReactiveEditor({id:'letter',type:'document-block',linkedAnnotations:{shared:{type:'portal/passage'}},
    children:['first','second'].map(id=>({id,type:'standoff-editor-block',text:'Passage',standoffProperties:[{...segment,id}]}))});
  try {
    const view=editor.createView('waypoint'), root=view.rootPlacementKey;
    expect(resolveWaypoint(editor,root,point)).toEqual({status:'Ambiguous passage target'});
    const [first,second]=view.node(view.state.rootKey)!.children;
    editor.commands.setPayloadField(view.node(second)!.placementKey,'standoffProperties',[]);
    expect(resolveWaypoint(editor,root,point)).toEqual({status:'Available target',pk:view.node(first)!.placementKey,range:{start:1,end:4}});
    editor.commands.setPayloadField(view.node(first)!.placementKey,'standoffProperties',[]);
    expect(resolveWaypoint(editor,root,point).status).toBe('Missing local marker');
    expect(resolveWaypoint(editor,root,{...point,retired:true})).toEqual({status:'Retired Waypoint'});
    expect(resolveWaypoint(editor,'absent',point)).toEqual({status:'Unavailable source'});
  } finally { editor.dispose(); }
});
