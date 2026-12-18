/** Ephemeral Cells II: one disposable actual Chrysalis Text owner and one HTML
 * occurrence. Scoped adapter holds only effect/capture state; all committed
 * text, Standoff and History flow through the real native writer.
 * Glossary: ../../../../../ontology/glossary.md#term-text-gap (native scalar
 * boundary; projection offsets are UTF-16); #term-occurrence (mounted view);
 * #term-publication (coherent owner revision); #term-input-frame (mode lifetime).
 */
import {createRegistry,createRuntime,materialiseCells} from '../../../../../chrysalis-i/index.ts';
import {installFoundation,trialGraph,refs,types} from '../../../../../chrysalis-i/extensions/foundation.ts';
import {createTextProjection} from '../../../../../chrysalis-i/html/text-projection.ts';
import {bindNativeEditingGateway} from '../../../../../chrysalis-i/html/gateway.ts';
import {inputGateway} from '../../../../../chrysalis-i/application/input.ts';

const byId=id=>document.getElementById(id);
const surface=byId('editor'),stage=byId('stage');
const initial='The painter visited Florence. Extraordinary experiences inspire another journey.';
const words=new Intl.Segmenter('und',{granularity:'word'});
const graphemes=new Intl.Segmenter('und',{granularity:'grapheme'});
let runtime,owner,editor,cells,projection,gateway,unsubscribe,unregister,router,scope;
// One eligible two-region interaction and its optional independent label.
// Pending physical input pins the exact owner revision and native UTF-16 range;
// withdrawn input survives as a detached one-symbol recovery choice.
let active,label,pending,recovery,retiredIds=[],nextId=0;
let lastEvent='—',lastGeometry='—',status='Ready',selectedMarker,frame=0,lastDelta;
let reportedErrors=[];
const markerCells=new Map();
const markerRegions=new Map();
const highlightName='native-authored';

function report(message) {status=String(message);reportedErrors.push(status);observeSoon();}
function note(message) {status=message;observeSoon();}
function currentPosition() {
  const selection=document.getSelection();
  if(!selection||!surface.contains(selection.anchorNode)||!surface.contains(selection.focusNode))return;
  try{return {anchor:projection.visualPositionAt(selection.anchorNode,selection.anchorOffset),
    head:projection.visualPositionAt(selection.focusNode,selection.focusOffset),collapsed:selection.isCollapsed};}
  catch{return;}
}
function setPosition(unit,side,focus=true) {
  const point=projection.visualBoundaryAt(unit,side);
  if(focus)surface.focus({preventScroll:true});
  document.getSelection().setBaseAndExtent(point.node,point.offset,point.node,point.offset);
  observeSoon();
}
function setSelection(anchor,head=anchor) {
  surface.focus({preventScroll:true});
  const a=projection.visualBoundaryAt(anchor),h=projection.visualBoundaryAt(head);
  document.getSelection().setBaseAndExtent(a.node,a.offset,h.node,h.offset);
  observeSoon();
}
/** Materialise only the marker glyphs of one region, not native scalar Cells.
 * The shell is an indivisible noneditable region with individually observable cells.
 */
function createRegion(kind,glyphs,unit,order,affinity,preferredSide) {
  const node=document.createElement('span');
  node.className='ephemeral-region';
  node.contentEditable='false';
  node.style.cursor='default';
  node.dataset.region=kind+'-'+(++nextId);
  const region={node,unit,order,affinity,preferredSide,kind,id:node.dataset.region,cells:[]};
  markerRegions.set(node,region);
  for(const [index,value] of [...glyphs].entries()){
    const glyph=document.createElement('span');
    glyph.className='marker'+(kind==='label'?' label':'');
    glyph.textContent=value;glyph.dataset.cell=region.id+'.'+(index+1);
    const cell={id:glyph.dataset.cell,value,isEphemeral:true,node:glyph,region};
    markerCells.set(glyph,cell);region.cells.push(cell);node.append(glyph);
  }
  return region;
}
function mountedRegions(){return [...(active?[active.open,active.close]:[]),...(label?[label]:[])];}
function syncRegions(){projection.setExperimentalRegions(mountedRegions());observeSoon();}
function releaseRegion(region) {
  if(!region)return;
  markerRegions.delete(region.node);
  for(const cell of region.cells){
    markerCells.delete(cell.node);retiredIds.push(cell.id);
    if(selectedMarker===cell)selectedMarker=undefined;
  }
}
function retirePair(reason,keepFocus=true) {
  if(!active)return;
  const position=currentPosition();
  const session=active;active=undefined;
  session.closeFrame(reason);
  releaseRegion(session.open);releaseRegion(session.close);
  syncRegions();
  if(keepFocus&&position&&document.activeElement===surface){
    if(position.collapsed)setPosition(position.head.unit,undefined,false);
    else setSelection(position.anchor.unit,position.head.unit);
  }
  note(reason+' · effects retired; no native edit.');
}
function startPair(key,start,end) {
  if(active)retirePair('Previous mode retired');
  if(start===end){
    // Explicit opener can read the one fixture for the shared word segmentation
    // policy. Normal editing does not segment the entire source.
    const word=words.segment(editor.read()).containing(start);
    if(word?.isWordLike)end=word.index+word.segment.length;
  }
  const open=createRegion('open',key.repeat(2),start,0,'before','after');
  const close=createRegion('close',(key==='['?']':')').repeat(2),end,1,'after','before');
  const session={open,close,kind:key==='['?'square':'round',revision:editor.revision};
  session.closeFrame=router.enter(scope,'completion',session);
  active=session;syncRegions();
  // Closing inner seam is always the slot immediately before the closing region.
  setPosition(end,projection.experimentalRegionsAt(end).indexOf(close));
  note(session.kind+' presentation opened; native Text and History unchanged.');
}
function flushPending(allowWrite=true) {
  if(!pending)return true;
  const packet=pending;pending=undefined;
  if(!allowWrite||packet.revision!==editor.revision){
    recovery={key:packet.key};byId('recover').hidden=false;
    note('Physical symbol retained for explicit recovery: '+packet.key);return false;
  }
  gateway.experimentalReplaceUnits(packet.start,packet.end,packet.key,packet.revision,true);
  note('Physical symbol admitted through native writer: '+packet.key);
  return true;
}
function readNativeBounds(){
  const position=currentPosition();
  if(!position)return;
  return [Math.min(position.anchor.unit,position.head.unit),Math.max(position.anchor.unit,position.head.unit)];
}
/** At an effect seam, derive a canonical neighbouring grapheme using the real
 * native Text. This explicit navigation/delete path is confined to the fixture;
 * ordinary typing and non-seam deletion delegate to the actual gateway.
 */
function adjacentUnit(unit,direction) {
  const text=editor.read();
  if(direction<0){
    if(unit<=0)return unit;
    const part=graphemes.segment(text).containing(unit-1);
    return part?.index??unit;
  }
  if(unit>=text.length)return unit;
  const part=graphemes.segment(text).containing(unit);
  return part?part.index+part.segment.length:unit;
}
function deleteAt(unit,direction) {
  const neighbour=adjacentUnit(unit,direction);
  if(neighbour===unit)return;
  const start=Math.min(unit,neighbour),end=Math.max(unit,neighbour);
  if(active&&(start<active.open.unit||end>active.close.unit))retirePair('Ordinary deletion outside source');
  gateway.experimentalReplaceUnits(start,end,'',editor.revision);
}
function outside(position) {
  return active&&(position.unit<active.open.unit||position.unit>active.close.unit);
}
function exitTraversal(region,direction) {
  return active&&((region===active.open&&direction<0)||(region===active.close&&direction>0));
}
/** An actual browser selection move is used away from a marker. If it arrives
 * at an adjacent marker seam, restore its near legal slot. At a region side
 * one gesture crosses precisely that indivisible region at unchanged native gap.
 */
function horizontalMove(direction,position) {
  const {unit,side}=position.head;
  const regions=projection.experimentalRegionsAt(unit);
  const target=direction<0?regions[side-1]:regions[side];
  if(target){
    setPosition(unit,side+direction);
    if(exitTraversal(target,direction)&&byId('exit-policy').checked)retirePair('Provisional A: exterior crossing');
    else note('Crossed complete '+target.id+' at the same native gap.');
    return;
  }
  if(regions.length){
    const next=adjacentUnit(unit,direction);
    if(next!==unit)setPosition(next,direction>0?0:projection.experimentalRegionsAt(next).length);
  }else{
    const selection=document.getSelection();
    selection.modify('move',direction<0?'left':'right','character');
    const next=currentPosition();
    if(!next){setPosition(unit);return;}
    // Browser normalization can jump a marker; restore the first legal near
    // side without counting a marker as a native character.
    const crossed=mountedRegions().filter(region=>direction>0?
      region.unit>unit&&region.unit<=next.head.unit:region.unit<unit&&region.unit>=next.head.unit)
      .sort((a,b)=>direction*(a.unit-b.unit))[0];
    if(crossed)setPosition(crossed.unit,direction>0?0:projection.experimentalRegionsAt(crossed.unit).length);
    else if(next.head.interior)setPosition(next.head.unit,next.head.side);
  }
  const now=currentPosition();
  if(now&&outside(now.head))retirePair('Moved strictly outside source');
}
function onKey(event) {
  if(event.defaultPrevented||event.isComposing||gateway.composing)return;
  if(pending&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','Backspace','Delete','Escape','Tab'].includes(event.key))flushPending();
  if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='z'){
    if(pending)flushPending();
    if(active)retirePair('History replay withdraws completion');
    return; // actual native gateway handles Undo/Redo.
  }
  if(event.key==='Escape'&&active){gateway.keydown(event);event.preventDefault();retirePair('Escape');return;}
  if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  const position=currentPosition();
  if(!position||!position.collapsed)return;
  if(['ArrowLeft','ArrowRight'].includes(event.key)&&mountedRegions().length){
    gateway.keydown(event);event.preventDefault();horizontalMove(event.key==='ArrowLeft'?-1:1,position);return;
  }
  if(!['Backspace','Delete'].includes(event.key))return;
  const direction=event.key==='Backspace'?-1:1;
  const {unit,side}=position.head,regions=projection.experimentalRegionsAt(unit);
  if(!regions.length)return;
  const target=direction<0?regions[side-1]:regions[side];
  const disposition=router.route({gesture:'boundary-delete',direction,target,unit,side},scope);
  if(disposition==='consume'||disposition==='suppress'){event.preventDefault();return;}
  // A non-authorial region cannot be deleted by the browser. Offer unclaimed
  // seam deletion to the normal writer via its admitted native gap.
  event.preventDefault();deleteAt(unit,direction);
}
/** Policy B preserves the actual exterior side for arrow comparison only.
 * Authorial input at that exterior side has ordinary native intent.
 */
function exteriorSide(position) {
  if(!active)return false;
  const regions=projection.experimentalRegionsAt(position.unit);
  return outside(position) ||
    (position.unit===active.open.unit&&position.side<=regions.indexOf(active.open)) ||
    (position.unit===active.close.unit&&position.side>regions.indexOf(active.close));
}
function onBeforeInput(event) {
  if(event.defaultPrevented||event.isComposing||gateway.composing)return;
  const bounds=readNativeBounds();if(!bounds)return;
  const [start,end]=bounds;
  const key=event.isTrusted&&event.inputType==='insertText'?event.data:undefined;
  if(pending){
    const packet=pending;
    if(key===packet.key&&packet.revision===editor.revision&&start===packet.start&&end===packet.end){
      event.preventDefault();pending=undefined;startPair(key,start,end);return;
    }
    event.preventDefault();flushPending();
    const now=readNativeBounds();if(!now)return;
    if(event.inputType==='insertText'||event.inputType==='insertReplacementText')
      gateway.experimentalReplaceUnits(now[0],now[1],event.data??'',editor.revision,true);
    else if(event.inputType==='insertParagraph'||event.inputType==='insertLineBreak')
      gateway.experimentalReplaceUnits(now[0],now[1],'\n',editor.revision);
    else if(event.inputType.startsWith('delete'))deleteAt(now[0],event.inputType.endsWith('Backward')?-1:1);
    return;
  }
  if(!active&&!recovery&&(key==='['||key==='(')){
    event.preventDefault();pending={key,start,end,revision:editor.revision};
    note('Physically pending '+key+'; type partner or continue editing.');return;
  }
  const p=currentPosition();
  if(p?.head.interior)setPosition(p.head.unit,p.head.side);
  // Also arbitrate a native beforeinput deletion without a keyboard packet
  // (e.g. an alternate platform input route) before deriving its native cut.
  if(p?.collapsed&&['deleteContentBackward','deleteContentForward'].includes(event.inputType)){
    const direction=event.inputType.endsWith('Backward')?-1:1;
    const {unit,side}=p.head,regions=projection.experimentalRegionsAt(unit);
    if(regions.length){
      const target=direction<0?regions[side-1]:regions[side];
      const disposition=router.route({gesture:'boundary-delete',direction,target,unit,side},scope);
      event.preventDefault();
      if(disposition!=='consume'&&disposition!=='suppress')deleteAt(unit,direction);
      return;
    }
  }
  if(active&&p&&((p.collapsed&&exteriorSide(p.head))||start<active.open.unit||end>active.close.unit)){
    const value=event.inputType==='insertText'||event.inputType==='insertReplacementText'?event.data??'':
      ['insertParagraph','insertLineBreak'].includes(event.inputType)?'\n':
      event.inputType.startsWith('delete')&&start!==end?'':undefined;
    if(value!==undefined){
      event.preventDefault();retirePair('Ordinary input outside source');
      gateway.experimentalReplaceUnits(start,end,value,editor.revision,event.inputType==='insertText');
      return;
    }
  }
  // Ordinary text input and native non-seam deletion use real gateway.
}
function drawAuthoredProperty() {
  const marks=editor.marks();
  if(!globalThis.CSS?.highlights)return;
  const ranges=marks.flatMap(mark=>projection.nativeRangeParts(editor.unitAt(mark.start),editor.unitAt(mark.end)));
  CSS.highlights.set(highlightName,new Highlight(...ranges));
}
function observeSoon(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;observe();});}
/** The inspector intentionally reads the complete single small fixture on a
 * frame, independent of the writer's local patch path. It is not a production
 * per-keystroke cost claim. Geometry reads precede SVG/inspector writes.
 */
function observe(){
  if(!editor)return;
  const p=currentPosition(),mark=editor.marks()[0],property=mark&&owner.semantics.property(mark.id);
  const marker=selectedMarker&&markerCells.has(selectedMarker.node)?selectedMarker:active?.open.cells[0]??label?.cells[0];
  const origin=stage.getBoundingClientRect(),box=marker?.node.getBoundingClientRect();
  const canonical=editor.read();
  const outline=byId('outline');
  byId('overlay').setAttribute('width',origin.width);byId('overlay').setAttribute('height',origin.height);
  if(box&&marker.node.isConnected){
    const x=box.x-origin.x,y=box.y-origin.y;
    lastGeometry=marker.id+' · '+[x,y,box.width,box.height].map(v=>v.toFixed(1)).join(', ')+' CSS px';
    for(const [name,value] of Object.entries({x,y,width:box.width,height:box.height}))outline.setAttribute(name,value);
  } else lastGeometry='—';
  outline.setAttribute('visibility',box&&byId('drawing').checked?'visible':'hidden');
  byId('canonical').textContent=canonical;
  byId('selection').textContent=p?editor.scalarAt(p.anchor.unit)+' → '+editor.scalarAt(p.head.unit)+' · UTF-16 '+p.head.unit+' / visual side '+p.head.side+(p.head.interior?' (transient interior)':''):'outside editor';
  byId('active').textContent=(active?active.kind+' ['+active.open.unit+', '+active.close.unit+')':'none')+(label?' · '+label.id:'')+(pending?' · pending '+pending.key:'')+(recovery?' · recovery '+recovery.key:'');
  byId('event').textContent=lastEvent;byId('geometry').textContent=lastGeometry;
  byId('filtered').textContent=projection.substringData(0,projection.length())===canonical?'Matches native Text':'MISMATCH';
  byId('edits').textContent='Revision '+editor.revision+' · undo '+owner.history.canUndo+' · redo '+owner.history.canRedo+' · '+(owner.dirty?'dirty':'clean');
  byId('property').textContent=property?'#'+property.id+' '+property.type+' = '+JSON.stringify(property.value)+' · ['+mark.start+', '+mark.end+')':'none';
  const scalar=p?editor.scalarAt(p.head.unit):undefined;
  const cell=scalar!==undefined&&scalar<cells.length?cells.at(scalar):undefined;
  byId('native-cell').textContent=cell?JSON.stringify(cell.scalar)+' · index '+scalar+' · default false':'none at caret';
  byId('status').textContent=status;
  byId('undo').disabled=!owner.history.canUndo;byId('redo').disabled=!owner.history.canRedo;
  const body=byId('runs').tBodies[0];body.replaceChildren();
  let unit=0;
  for(const child of surface.childNodes){
    const region=markerRegions.get(child);
    if(region){
      for(const cell of region.cells){
        const row=body.insertRow();row.className='ephemeral';
        for(const value of [cell.value+' · '+cell.id,'true','absent'])row.insertCell().textContent=value;
      }
    }else{
      const value=child.textContent;
      if(!value)continue;
      const row=body.insertRow();
      for(const v of [value,'false',editor.scalarAt(unit)+'–'+editor.scalarAt(unit+value.length)+' (run gaps)'])row.insertCell().textContent=v;
      unit+=value.length;
    }
  }
  drawAuthoredProperty();
}
function onSelectionChanged(){
  const p=currentPosition();
  if(p&&document.activeElement===surface){
    if(p.collapsed&&p.head.interior)setPosition(p.head.unit,p.head.side,false);
    else if(!p.collapsed&&(p.anchor.interior||p.head.interior)){
      const a=projection.visualBoundaryAt(p.anchor.unit,p.anchor.side),h=projection.visualBoundaryAt(p.head.unit,p.head.side);
      document.getSelection().setBaseAndExtent(a.node,a.offset,h.node,h.offset);
    }
    else if(p.collapsed&&outside(p.head))retirePair('Selection moved strictly outside');
  }
  observeSoon();
}
function fixture(){
  if(runtime){
    if(active)retirePair('Reset',false);
    unregister?.();unsubscribe?.();gateway.dispose();cells.dispose();projection.dispose();runtime.dispose();
  }
  markerCells.clear();markerRegions.clear();surface.replaceChildren();pending=recovery=label=active=selectedMarker=undefined;
  retiredIds=[];reportedErrors=[];lastDelta=undefined;lastEvent='—';
  byId('recover').hidden=true;
  const registry=createRegistry();installFoundation(registry);
  const graph=trialGraph(initial);
  graph.blocks.find(block=>block.id===refs.text.id&&block.owner===refs.text.owner).marks=[
    {id:1,segment:1,type:types.bold,start:4,end:29}
  ];
  runtime=createRuntime(registry,graph);owner=runtime.documentAuthority(refs.document);
  editor=runtime.editor(refs.text);cells=materialiseCells(editor);
  projection=createTextProjection(surface,editor.read());
  const initialMark=editor.marks()[0];
  projection.setRunStyle('authored-bold',editor.unitAt(initialMark.start),editor.unitAt(initialMark.end),{fontWeight:'bold'});
  gateway=bindNativeEditingGateway(surface,projection,editor,report,observeSoon,{});
  router=inputGateway();scope={};
  unregister=router.register('completion',(packet,session)=>{
    if(session!==active||session.revision!==editor.revision)return 'delegate';
    if(packet.gesture==='boundary-delete'&&((packet.target===session.open&&packet.direction<0)||
       (packet.target===session.close&&packet.direction>0))){
      retirePair('Admitted outward deletion dismissed '+session.kind);
      return 'consume';
    }
    return 'delegate';
  });
  unsubscribe=editor.subscribe(delta=>{
    gateway.apply(delta);
    if(active)active.revision=delta.revision;
    lastDelta={revision:delta.revision,splice:delta.splice,properties:delta.properties};
    note(delta.splice?'Native writer revision '+delta.revision+' published.':'Native Property revision '+delta.revision+' published.');
  },undefined,report);
  if(byId('label').checked)label=createRegion('label','¹',11,2,'after',undefined);
  syncRegions();setPosition(editor.unitAt(editor.length));note('Actual native fixture · styled authored Property #1 · History empty.');
}
surface.addEventListener('keydown',onKey,true);
surface.addEventListener('beforeinput',onBeforeInput,true);
surface.addEventListener('compositionstart',()=>{if(pending)flushPending();if(active)retirePair('Composition begins');},true);
/** The actual native gateway handles nonempty canonical clipboard ranges.
 * A visual selection of only markers has zero native extent. Claim it explicitly
 * so browser default clipboard/cut cannot acquire ephemeral glyphs.
 */
for(const type of ['copy','cut','paste'])surface.addEventListener(type,event=>{
  if(pending)flushPending();
  if(type==='paste')return;
  const p=currentPosition();
  if(p&&!p.collapsed&&p.anchor.unit===p.head.unit){
    event.preventDefault();event.clipboardData?.setData('text/plain','');
    note('Marker-only visual selection has no canonical clipboard extent.');
  }
},true);
surface.addEventListener('blur',()=>{if(pending)flushPending(false);});
surface.addEventListener('pointerdown',event=>{
  if(markerCells.has(event.target.closest?.('[data-cell]'))||markerRegions.has(event.target.closest?.('[data-region]')))event.preventDefault();
  else if(pending)flushPending();
});
for(const type of ['pointerover','click'])surface.addEventListener(type,event=>{
  const cell=markerCells.get(event.target.closest?.('[data-cell]'));
  if(cell){selectedMarker=cell;lastEvent=type+' · '+cell.id;observeSoon();}
});
document.addEventListener('selectionchange',onSelectionChanged);
window.addEventListener('resize',observeSoon);
new ResizeObserver(observeSoon).observe(stage);
for(const id of ['end','start','undo','redo','retire','reset','recover'])byId(id).addEventListener('pointerdown',event=>event.preventDefault());
byId('reset').onclick=fixture;
byId('start').onclick=()=>{if(pending)flushPending();setPosition(0);};
byId('end').onclick=()=>{if(pending)flushPending();setPosition(editor.unitAt(editor.length));};
byId('retire').onclick=()=>{if(pending)flushPending();retirePair('Explicit dismissal');};
for(const kind of ['undo','redo'])byId(kind).onclick=()=>{if(active)retirePair('History replay withdraws completion');surface.focus();gateway.history(kind);observeSoon();};
byId('recover').onclick=()=>{if(!recovery)return;const bounds=readNativeBounds()??[editor.unitAt(editor.length),editor.unitAt(editor.length)];surface.focus();gateway.experimentalReplaceUnits(bounds[0],bounds[1],recovery.key,editor.revision);recovery=undefined;byId('recover').hidden=true;observeSoon();};
byId('label').onchange=()=>{const p=currentPosition();releaseRegion(label);label=undefined;
  if(byId('label').checked)label=createRegion('label','¹',Math.min(11,projection.length()),2,'after',undefined);
  syncRegions();if(p&&document.activeElement===surface)setPosition(p.head.unit,p.head.side,false);};
byId('width').oninput=event=>{stage.style.width=event.target.value+'%';observeSoon();};
byId('drawing').onchange=observeSoon;
window.ephemeralCellsII={
  fixture,setPosition,setSelection,
  snapshot(){
    const p=currentPosition(),mark=editor.marks()[0];
    return {text:editor.read(),projected:projection.substringData(0,projection.length()),
      revision:editor.revision,dirty:owner.dirty,undo:owner.history.canUndo,redo:owner.history.canRedo,
      property:mark&&owner.semantics.property(mark.id),selection:p,
      rawSelection:{node:document.getSelection()?.focusNode?.nodeName,offset:document.getSelection()?.focusOffset},
      active:active?{kind:active.kind,start:active.open.unit,end:active.close.unit}:null,
      regions:mountedRegions().map(region=>({id:region.id,unit:region.unit,kind:region.kind,cells:region.cells.map(c=>({id:c.id,ephemeral:c.isEphemeral,canonicalIndex:Object.hasOwn(c,'canonicalIndex'),connected:c.node.isConnected}))})),
      label:label?.id,retiredIds:[...retiredIds],pending:pending?.key,recovery:recovery?.key,
      lastDelta,status,lastEvent,lastGeometry,errors:[...reportedErrors],
      highlightRanges:CSS.highlights?.get(highlightName)?.size,
      cursor:markerCells.size?getComputedStyle(markerCells.values().next().value.node).cursor:null};
  }
};
fixture();
