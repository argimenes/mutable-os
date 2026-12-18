/** Ephemeral Cells III: one disposable actual Chrysalis Text owner and one HTML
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
let localAdmission,drag;
// Content identity is borrowed from the real native journal. Retain only
// bounded live-effect anchor/visual-side correspondence, never text or edits.
const MAX_LIVE_CORRESPONDENCE=128;
let provenance='No live effect';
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
/** Keep effect-relative neighbors, not a cached global slot ordinal.
 * The native unit remains separate; IDs are valid only while their region is live. */
function rememberSide(position) {
  const regions=projection.experimentalRegionsAt(position.unit);
  return {unit:position.unit,left:regions.slice(0,position.side).map(r=>r.id),
    right:regions.slice(position.side).map(r=>r.id)};
}
function resolveSide(unit,hint,fallback) {
  const regions=projection.experimentalRegionsAt(unit);
  if(!hint)return fallback;
  const after=regions.findIndex(region=>hint.right.includes(region.id));
  if(after>=0)return after;
  for(let i=regions.length-1;i>=0;i--)if(hint.left.includes(regions[i].id))return i+1;
  return fallback;
}
function installDirected(anchor,head,focus=true) {
  const a=projection.visualBoundaryAt(anchor.unit,anchor.side);
  const h=projection.visualBoundaryAt(head.unit,head.side);
  if(focus)surface.focus({preventScroll:true});
  document.getSelection().setBaseAndExtent(a.node,a.offset,h.node,h.offset);
  observeSoon();
}
function setPosition(unit,side,focus=true) {
  installDirected({unit,side},{unit,side},focus);
}
function setSelection(anchor,head=anchor) {
  installDirected({unit:anchor},{unit:head});
}
/** Restore the same native directed range and any still-live relative visual sides. */
function restoreRelativeSelection(prior,focus=false) {
  if(!prior)return;
  const a={unit:prior.anchor.unit,side:resolveSide(prior.anchor.unit,prior.anchor)};
  const h={unit:prior.head.unit,side:resolveSide(prior.head.unit,prior.head)};
  installDirected(a,h,focus);
}
function selectionHints(position=currentPosition()) {
  return position&&{anchor:rememberSide(position.anchor),head:rememberSide(position.head)};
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
  const position=selectionHints();
  const session=active;active=undefined;
  session.correspondence.clear();provenance='Effect retired';
  session.closeFrame(reason);
  releaseRegion(session.open);releaseRegion(session.close);
  syncRegions();
  if(keepFocus&&position&&document.activeElement===surface)restoreRelativeSelection(position);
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
  const session={open,close,kind:key==='['?'square':'round',revision:editor.revision,
    phrase:editor.readRange(editor.scalarAt(start),editor.scalarAt(end)),phraseReads:1,phraseChanges:0,
    proven:true,correspondence:new Map()};
  session.correspondence.set(owner.history.experimentalContentIdentity,{open:start,close:end});
  provenance='Initial owner content identity '+owner.history.experimentalContentIdentity;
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
  gateway.experimentalReplaceUnits(Math.min(unit,neighbour),Math.max(unit,neighbour),'',editor.revision);
}
/** Same legal head step for ordinary and Shift navigation. At seams a
 * single step traverses one indivisible region; away from seams browser
 * grapheme movement supplies the native step. No source lifetime changes. */
function nextLegalPosition(direction,head) {
  const {unit,side}=head;
  const regions=projection.experimentalRegionsAt(unit);
  const target=direction<0?regions[side-1]:regions[side];
  if(target){
    note('Crossed complete '+target.id+' at the same native gap.');
    return {unit,side:side+direction};
  }
  if(regions.length){
    const next=adjacentUnit(unit,direction);
    return next===unit?head:{unit:next,side:direction>0?0:projection.experimentalRegionsAt(next).length};
  }
  setPosition(unit,side,false);
  document.getSelection().modify('move',direction<0?'left':'right','character');
  const next=currentPosition()?.head;
  if(!next)return head;
  const crossed=mountedRegions().filter(region=>direction>0?
    region.unit>unit&&region.unit<=next.unit:region.unit<unit&&region.unit>=next.unit)
    .sort((a,b)=>direction*(a.unit-b.unit))[0];
  return crossed?{unit:crossed.unit,side:direction>0?0:projection.experimentalRegionsAt(crossed.unit).length}:next;
}
function horizontalMove(direction,position,extend) {
  const {anchor,head}=position;
  if(!extend&&!position.collapsed){
    const ordered=[anchor,head].sort((a,b)=>a.unit-b.unit||a.side-b.side);
    const next=direction<0?ordered[0]:ordered[1];
    installDirected(next,next);
    return;
  }
  const fixed=rememberSide(anchor);
  const next=nextLegalPosition(direction,head);
  installDirected(extend?{unit:fixed.unit,side:resolveSide(fixed.unit,fixed)}:next,next);
}
function onKey(event) {
  if(event.defaultPrevented||event.isComposing||gateway.composing)return;
  if(pending&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','Backspace','Delete','Escape','Tab'].includes(event.key))flushPending();
  if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='z'){
    if(pending)flushPending();
    return; // actual native replay; never pre-dismiss.
  }
  if(event.key==='Escape'&&active){gateway.keydown(event);event.preventDefault();retirePair('Escape');return;}
  if(event.altKey||event.ctrlKey||event.metaKey)return;
  const position=currentPosition();
  if(!position)return;
  if(['ArrowLeft','ArrowRight'].includes(event.key)&&mountedRegions().length){
    gateway.keydown(event);event.preventDefault();horizontalMove(event.key==='ArrowLeft'?-1:1,position,event.shiftKey);return;
  }
  if(!position.collapsed||event.shiftKey||!['Backspace','Delete'].includes(event.key))return;
  const direction=event.key==='Backspace'?-1:1;
  const {unit,side}=position.head,regions=projection.experimentalRegionsAt(unit);
  if(!regions.length)return;
  const target=direction<0?regions[side-1]:regions[side];
  const disposition=router.route({gesture:'boundary-delete',direction,target,unit,side},scope);
  if(disposition==='consume'||disposition==='suppress'){event.preventDefault();return;}
  // Unclaimed boundary gesture stays a native deletion at its legal gap.
  event.preventDefault();deleteAt(unit,direction);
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
  if(p&&(p.head.interior||p.anchor.interior))installDirected(p.anchor,p.head);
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
  // Ordinary text input and native non-seam deletion use real gateway.
}
/** Observe exact synchronous gateway dispatch, not a generic owner event.
 * Anchor correspondence maps actual content tokens to two effect coordinates
 * and optional side hints. The native owner remains the sole History store. */
function beginLocalAdmission(intent) {
  const session=active;
  const admission={intent,session,oldToken:owner.history.experimentalContentIdentity,
    before:selectionHints(),oldStart:session?.open.unit,oldEnd:session?.close.unit};
  localAdmission=admission;
  return receipt=>{
    if(localAdmission===admission)localAdmission=undefined;
    if(!session||session!==active)return;
    if(!receipt)return;
    if(!receipt.changed)return;
    if(!admission.delta||receipt.revision!==admission.delta.revision||
        receipt.revision!==editor.revision||admission.newToken!==owner.history.experimentalContentIdentity){
      session.proven=false;retirePair('Unconfirmed local publication: capture authority withdrawn');return;
    }
    if(admission.invalid){
      session.proven=false;retirePair(admission.invalid);provenance=admission.invalid;return;
    }
    session.revision=receipt.revision;
    const map=session.correspondence;
    if(intent.kind==='replace'){
      const old=map.get(admission.oldToken);
      if(old)old.undoSide=admission.before;
      const p=currentPosition();
      // The actual gateway restored the native post-edit location. Retain the
      // origin's current relation to specific surviving region IDs at that gap.
      if(p&&admission.before){
        const hint=admission.before.head;
        const side=resolveSide(p.head.unit,hint,p.head.side);
        installDirected({unit:p.anchor.unit,side},{unit:p.head.unit,side},false);
      }
      if(session.proven){
        map.set(admission.newToken,{open:session.open.unit,close:session.close.unit,redoSide:selectionHints()});
        if(map.size>MAX_LIVE_CORRESPONDENCE)map.delete(map.keys().next().value);
        provenance='Verified local receipt '+receipt.revision+' / content '+admission.newToken;
      }else provenance='Local edit after unresolved capture correspondence';
    }else{
      let state=map.get(admission.newToken);
      if(!state&&admission.derivedReplay&&session.proven){
        state={open:session.open.unit,close:session.close.unit};
        map.set(admission.newToken,state);
        if(map.size>MAX_LIVE_CORRESPONDENCE)map.delete(map.keys().next().value);
      }
      const hint=intent.kind==='undo'?state?.undoSide:state?.redoSide;
      const p=currentPosition();
      if(p&&hint&&receipt.selection){
        installDirected({unit:p.anchor.unit,side:resolveSide(p.anchor.unit,hint.anchor,p.anchor.side)},
          {unit:p.head.unit,side:resolveSide(p.head.unit,hint.head,p.head.side)},false);
      }
      provenance=state?(admission.derivedReplay?'Verified unambiguous replay rebase / content ':'Verified '+intent.kind+' / restored content ')+admission.newToken:
        'Local '+intent.kind+' without a retained exact anchor image · seam affiliation unresolved';
      session.proven=Boolean(state);
      if(!state){
        const reason='Native '+intent.kind+' accepted; pre-capture seam affiliation unresolved';
        retirePair(reason);provenance=reason;return;
      }
    }
    const splice=admission.delta.splice;
    // Only refresh captured wording if the native splice actually overlaps its
    // previous or installed phrase. A positional rebase alone needs no read.
    if(splice&&((splice.removed.length>0&&splice.unit<admission.oldEnd&&splice.unit+splice.removed.length>admission.oldStart)||
      (splice.inserted.length>0&&splice.unit<session.close.unit&&splice.unit+splice.inserted.length>session.open.unit))){
      const phrase=editor.readRange(editor.scalarAt(session.open.unit),editor.scalarAt(session.close.unit));
      session.phraseReads++;
      if(phrase!==session.phrase){session.phrase=phrase;session.phraseChanges++;}
    }
    observeSoon();
  };
}
function translateBoundary(unit,splice,sticksRight) {
  const at=splice.unit,end=at+splice.removed.length;
  if(unit<at)return unit;
  if(unit>end)return unit+splice.inserted.length-splice.removed.length;
  // For a nonempty replacement, exact cut edges still have a determined
  // outside relation: the left edge is before and the right edge after.
  if(splice.removed.length&&unit===at)return at;
  if(splice.removed.length&&unit===end)return at+splice.inserted.length;
  return at+(sticksRight?splice.inserted.length:0);
}
/** Plan only the two live pair destinations. The independent label keeps its
 * ordinary affinity; the native Standoff writer is unaffected. */
function prepareRegionRenewal(delta) {
  const session=active,admission=localAdmission,splice=delta.splice;
  if(!session)return;
  if(!admission||admission.session!==session||admission.intent.base!==delta.baseRevision||!splice){
    retirePair('Unproven local publication withdrew captured authority',false);return;
  }
  admission.delta=delta;admission.newToken=owner.history.experimentalContentIdentity;
  const {intent,oldStart,oldEnd}=admission;
  if(intent.kind==='replace'&&(splice.unit!==intent.startUnit||
    splice.removed.length!==intent.endUnit-intent.startUnit||splice.inserted!==intent.text)){
    admission.invalid='Unmatched native splice; capture correspondence unresolved';return;
  }
  let open,close;
  if(intent.kind!=='replace'){
    const state=session.correspondence.get(admission.newToken);
    if(state){open=state.open;close=state.close;}
    else {
      const cutEnd=splice.unit+splice.removed.length;
      // A replay predating this live capture has no stored visual side.
      // Strict before/after or strict interior splices have a unique relation;
      // insertion at either seam or consuming a seam remains unresolved.
      admission.derivedReplay=splice.removed.length?
        cutEnd<=oldStart||splice.unit>=oldEnd||(splice.unit>oldStart&&cutEnd<oldEnd):
        splice.unit!==oldStart&&splice.unit!==oldEnd;
    }
  }
  if(open===undefined){
    const insertion=!splice.removed.length&&splice.inserted.length>0;
    const side=admission.before?.head;
    function sticksRight(region,defaultAffinity){
      if(intent.kind==='replace'&&insertion&&region.unit===splice.unit&&side?.unit===splice.unit){
        if(side.right.includes(region.id))return true;
        if(side.left.includes(region.id))return false;
      }
      return defaultAffinity;
    }
    open=translateBoundary(oldStart,splice,sticksRight(session.open,false));
    close=translateBoundary(oldEnd,splice,sticksRight(session.close,true));
    if(intent.kind==='replace'&&oldStart<oldEnd&&splice.removed.length&&
       splice.unit<=oldStart&&splice.unit+splice.removed.length>=oldEnd)
      admission.invalid='Complete-overlap edit: exact capture continuity requires authorial disposition';
  }
  projection.experimentalPlaceOnNextSplice(new Map([[session.open,open],[session.close,close]]));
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
  // Whole-region selection is a presentation observation. CSS native range
  // selection stays canonical; mark each fully traversed region as a unit.
  const compare=(a,b)=>a.unit-b.unit||a.side-b.side;
  const ordered=p?[p.anchor,p.head].sort(compare):undefined;
  for(const region of mountedRegions()){
    const side=projection.experimentalRegionsAt(region.unit).indexOf(region);
    const selected=Boolean(p&&!p.collapsed&&ordered&&
      compare(ordered[0],{unit:region.unit,side})<=0&&
      compare(ordered[1],{unit:region.unit,side:side+1})>=0);
    region.node.classList.toggle('whole-selected',selected);
  }
  byId('canonical').textContent=canonical;
  byId('selection').textContent=p?editor.scalarAt(p.anchor.unit)+' → '+editor.scalarAt(p.head.unit)+' · UTF-16 '+p.head.unit+' / visual side '+p.head.side+(p.head.interior?' (transient interior)':''):'outside editor';
  byId('active').textContent=(active?active.kind+' ['+active.open.unit+', '+active.close.unit+') · '+(active.proven?JSON.stringify(active.phrase):'unresolved capture; last observed phrase '+JSON.stringify(active.phrase)):'none')+(label?' · '+label.id:'')+(pending?' · pending '+pending.key:'')+(recovery?' · recovery '+recovery.key:'');
  byId('phrase').textContent=active?'Reads '+active.phraseReads+' · changed '+active.phraseChanges+' · '+provenance:'—';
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

  }
  observeSoon();
}
function fixture(){
  if(runtime){
    if(active)retirePair('Reset',false);
    unregister?.();unsubscribe?.();gateway.dispose();cells.dispose();projection.dispose();runtime.dispose();
  }
  markerCells.clear();markerRegions.clear();surface.replaceChildren();pending=recovery=label=active=selectedMarker=undefined;
  retiredIds=[];reportedErrors=[];lastDelta=undefined;lastEvent='—';localAdmission=drag=undefined;provenance='No live effect';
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
  gateway=bindNativeEditingGateway(surface,projection,editor,report,observeSoon,{experimentalAdmission:beginLocalAdmission});
  router=inputGateway();scope={};
  unregister=router.register('completion',(packet,session)=>{
    if(session!==active||!session.proven||session.revision!==editor.revision)return 'delegate';
    if(packet.gesture==='boundary-delete'&&((packet.target===session.open&&packet.direction<0)||
       (packet.target===session.close&&packet.direction>0))){
      retirePair('Admitted outward deletion dismissed '+session.kind);
      return 'consume';
    }
    return 'delegate';
  });
  unsubscribe=editor.subscribe(delta=>{
    prepareRegionRenewal(delta);
    gateway.apply(delta);
    lastDelta={revision:delta.revision,splice:delta.splice,properties:delta.properties};
    note(delta.splice?'Native writer revision '+delta.revision+' published.':'Native Property revision '+delta.revision+' published.');
  },undefined,report);
  if(byId('label').checked)label=createRegion('label','¹',11,2,'after',undefined);
  syncRegions();setPosition(editor.unitAt(editor.length));note('Actual native fixture · styled authored Property #1 · History empty.');
}
surface.addEventListener('keydown',onKey,true);
surface.addEventListener('beforeinput',onBeforeInput,true);
surface.addEventListener('compositionstart',()=>{if(pending)flushPending();},true);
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
/** Resolve actual mouse coordinates with browser caret hit testing. A marker
 * hit chooses the near outside side of the entire region, never a glyph gap.
 * This LTR fixture uses one fixed pointer anchor and the same directed installer
 * as Shift navigation; no canonical offset is assigned to a marker Cell. */
function pointerPosition(event) {
  const hit=document.elementFromPoint(event.clientX,event.clientY);
  const region=markerRegions.get(hit?.closest?.('[data-region]'));
  if(region){
    const box=region.node.getBoundingClientRect();
    const index=projection.experimentalRegionsAt(region.unit).indexOf(region);
    return {unit:region.unit,side:index+Number(event.clientX>=box.left+box.width/2)};
  }
  const point=document.caretPositionFromPoint?.(event.clientX,event.clientY);
  const range=!point&&document.caretRangeFromPoint?.(event.clientX,event.clientY);
  const node=point?.offsetNode??range?.startContainer,offset=point?.offset??range?.startOffset;
  if(!node||!surface.contains(node))return;
  try{return projection.visualPositionAt(node,offset);}catch{return;}
}
surface.addEventListener('pointerdown',event=>{
  if(pending)flushPending();
  if(event.button!==0||event.pointerType!=='mouse'||event.detail>1||!mountedRegions().length)return;
  const marker=markerRegions.get(event.target.closest?.('[data-region]'));
  const point=pointerPosition(event);
  if(!point)return;
  const prior=currentPosition();
  const anchor=rememberSide(event.shiftKey&&prior?prior.anchor:point);
  drag={id:event.pointerId,anchor,x:event.clientX,y:event.clientY,started:Boolean(event.shiftKey),marker:Boolean(marker)};
  event.preventDefault();
  if(!marker||event.shiftKey)installDirected({unit:anchor.unit,side:resolveSide(anchor.unit,anchor)},point);
});
document.addEventListener('pointermove',event=>{
  if(!drag||event.pointerId!==drag.id||!(event.buttons&1))return;
  if(!drag.started&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<3)return;
  const point=pointerPosition(event);
  if(!point)return;
  drag.started=true;event.preventDefault();
  installDirected({unit:drag.anchor.unit,side:resolveSide(drag.anchor.unit,drag.anchor)},point);
},true);
document.addEventListener('pointerup',event=>{if(drag?.id===event.pointerId)drag=undefined;},true);
document.addEventListener('pointercancel',()=>{drag=undefined;},true);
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
for(const kind of ['undo','redo'])byId(kind).onclick=()=>{if(pending)flushPending();surface.focus();gateway.history(kind);observeSoon();};
byId('recover').onclick=()=>{if(!recovery)return;const bounds=readNativeBounds()??[editor.unitAt(editor.length),editor.unitAt(editor.length)];surface.focus();gateway.experimentalReplaceUnits(bounds[0],bounds[1],recovery.key,editor.revision);recovery=undefined;byId('recover').hidden=true;observeSoon();};
byId('label').onchange=()=>{const p=selectionHints();releaseRegion(label);label=undefined;
  if(byId('label').checked)label=createRegion('label','¹',Math.min(11,projection.length()),2,'after',undefined);
  syncRegions();if(p&&document.activeElement===surface)restoreRelativeSelection(p);};
byId('width').oninput=event=>{stage.style.width=event.target.value+'%';observeSoon();};
byId('drawing').onchange=observeSoon;
window.ephemeralCellsIII={
  fixture,setPosition,setSelection,
  snapshot(){
    const p=currentPosition(),mark=editor.marks()[0];
    return {text:editor.read(),projected:projection.substringData(0,projection.length()),
      revision:editor.revision,dirty:owner.dirty,undo:owner.history.canUndo,redo:owner.history.canRedo,
      property:mark&&owner.semantics.property(mark.id),selection:p,
      rawSelection:{node:document.getSelection()?.focusNode?.nodeName,offset:document.getSelection()?.focusOffset},
      active:active?{kind:active.kind,start:active.open.unit,end:active.close.unit,phrase:active.phrase,phraseReads:active.phraseReads,phraseChanges:active.phraseChanges,proven:active.proven,correspondence:active.correspondence.size}:null,
      contentIdentity:owner.history.experimentalContentIdentity,provenance,
      regions:mountedRegions().map(region=>({id:region.id,unit:region.unit,kind:region.kind,selected:region.node.classList.contains('whole-selected'),cells:region.cells.map(c=>({id:c.id,ephemeral:c.isEphemeral,canonicalIndex:Object.hasOwn(c,'canonicalIndex'),connected:c.node.isConnected}))})),
      label:label?.id,retiredIds:[...retiredIds],pending:pending?.key,recovery:recovery?.key,
      lastDelta,status,lastEvent,lastGeometry,errors:[...reportedErrors],
      highlightRanges:CSS.highlights?.get(highlightName)?.size,
      cursor:markerCells.size?getComputedStyle(markerCells.values().next().value.node).cursor:null};
  }
};
fixture();
