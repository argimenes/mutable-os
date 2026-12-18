/** Ephemeral Cells IV: one disposable actual Chrysalis Text owner and one HTML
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
import {segmentLogicalWords} from '../../../../../chrysalis-i/html/cell-runs.ts';
import {inputGateway} from '../../../../../chrysalis-i/application/input.ts';

const byId=id=>document.getElementById(id);
const surface=byId('editor'),stage=byId('stage');
const initial='The works of Leonardo da Vinci are remarkable. The painter visited Florence. Café and Zoë. End  ';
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
// Disposable detached records, qualified by this fixture alone. No Graph reader.
const fixtureEntities = [
  ['Leonardo da Vinci','Leonardo; da Vinci; painter'],
  ['Leonardo Bruni','Leonardo; humanist'],
  ['Leonardo Pisano','Leonardo; Fibonacci'],
  ['Leonardo Boff','Leonardo'],
  ['Leonardo da Pistoia','Leonardo'],
  ['Leonardo da Besozzo','Leonardo'],
  ['Leonardo Dati','Leonardo'],
  ['Leonardo Loredan','Leonardo'],
  ['Leonardo Sciascia','Leonardo'],
  ['Leonardo Torriani','Leonardo'],
  ['Leonardo Vinci','Leonardo; composer'],
  ['Leonardo Fioravanti','Leonardo'],
  ['Café','Café; coffee'],
  ['Florence','Firenze'],
].map(([name,aliases],index)=>({identity:'fixture:entity/'+(index+1),name,aliases}));
const pageSize=10;
// Cumulative observations since fixture reset; no actual Entity writes.
let confirmationIntents=[],lastClaim='—',lastPhysicalKey='—';

function normaliseQuery(text,sensitive) {
  const normalised=text.normalize('NFKC');
  return sensitive?normalised:normalised.toLowerCase();
}
/** Refresh detached results only on a changed effective query or case policy.
 * The tiny fixture has fixed resident cardinality. Blank queries never search.
 * Pages borrow slices of these detached matches; no physical request occurs. */
function refreshFixtureQuery(session) {
  const query=normaliseQuery(session.phrase,session.sensitive);
  const key=JSON.stringify([query,session.sensitive]);
  if(key===session.queryKey)return false;
  session.queryKey=key;
  session.query=query;
  session.page=0;
  session.nomination=undefined;
  session.queryRefreshes++;
  session.matches=[];
  if(query.trim()){
    session.searchReads++;
    session.matches=fixtureEntities.filter(entity=>
      [entity.name,...entity.aliases.split('; ')].some(value=>normaliseQuery(value,session.sensitive).includes(query)));
  }
  return true;
}
function currentPage(session) {
  return session.matches.slice(session.page*pageSize,(session.page+1)*pageSize);
}
function readCurrentPhrase(session) {
  const phrase=editor.readRange(editor.scalarAt(session.open.unit),editor.scalarAt(session.close.unit));
  session.phraseReads++;
  if(phrase!==session.phrase){session.phrase=phrase;session.phraseChanges++;}
  return refreshFixtureQuery(session);
}
/** Resolve a strict logical end in the single fixture's current native text.
 * Word skips non-word-like segments; Character uses existing grapheme oracle.
 * Explicit gestures alone segment this bounded fixture, without Cell geometry. */
function nextCaptureBoundary(session,direction) {
  const end=session.close.unit,start=session.open.unit;
  if(direction<0&&end===start)return end;
  if(session.unit==='Character')return Math.max(start,adjacentUnit(end,direction));
  const ends=Array.from(segmentLogicalWords(editor.read()))
    .filter(word=>word.isWordLike).map(word=>word.index+word.segment.length);
  return direction>0?(ends.find(gap=>gap>end)??end):
    Math.max(start,ends.filter(gap=>gap<end).at(-1)??start);
}
/** Move just the live closing region, with current owner and legal UTF-16 gap
 * checks. DOM remount may reflow, so retain canonical directed selection and
 * restore relative visual sides at the original gaps. Retire all older range
 * images on real adjustment: a subsequent ambiguous later seam will be
 * disclosed, never guessed. No native dispatch or History mutation. */
function adjustCapture(session,direction) {
  if(session!==active||!session.proven||session.revision!==editor.revision)return false;
  const destination=nextCaptureBoundary(session,direction);
  if(destination===session.close.unit)return false;
  if(destination<session.open.unit||destination>projection.length())return false;
  try{editor.scalarAt(destination);}catch{return false;}
  const prior=selectionHints();
  session.close.unit=destination;
  session.rangeIntent++;
  session.correspondence.clear();
  session.correspondence.set(owner.history.experimentalContentIdentity,
    {open:session.open.unit,close:destination});
  // The active nomination cannot own the old exact source intent.
  session.nomination=undefined;
  syncRegions();
  restoreRelativeSelection(prior,false);
  readCurrentPhrase(session);
  provenance='Deliberate range intent '+session.rangeIntent+'; earlier anchor images withdrawn';
  return true;
}
/** Offer exactly the advertised physical chords to the registered mode.
 * A conflicting modifier or composition leaves ordinary native input alone. */
function completionGesture(event) {
  if(event.altKey||event.getModifierState('AltGraph')||event.key==='Dead'||event.keyCode===229||
     (event.ctrlKey&&event.metaKey))return;
  const key=event.key;
  if(event.metaKey){
    if((key==='='&&!event.shiftKey)||key==='+')return 'extend';
    if(key==='-'&&!event.shiftKey)return 'retract';
    return;
  }
  if(event.ctrlKey){
    if(event.shiftKey&&event.code==='Digit8')return 'case';
    if((key==='='&&!event.shiftKey)||key==='+'||event.code==='NumpadAdd')return 'next-page';
    if(!event.shiftKey&&(key==='-'||event.code==='NumpadSubtract'))return 'previous-page';
    if(!event.shiftKey&&/^[0-9]$/.test(key))return 'row-'+key;
    return;
  }
  if(event.shiftKey){
    if(key==='ArrowRight')return 'extend';
    if(key==='ArrowLeft')return 'retract';
    return;
  }
  return {Tab:'unit',Enter:'confirm',ArrowUp:'previous-row',ArrowDown:'next-row',Escape:'dismiss'}[key];
}
/** An eligible deliberate current nomination emits a detached observation.
 * It contains exact current source coordinates and fixture identity only. */
function confirmFixtureNomination(session) {
  const entity=currentPage(session).find(item=>item.identity===session.nomination);
  if(!entity||!session.phrase.trim())return false;
  confirmationIntents.push({entity:entity.identity,name:entity.name,
    variant:session.kind==='square'?'ReplaceAndLink':'PreserveAndLink',
    source:{owner:'document',block:'text',unit:'UTF-16 gaps',start:session.open.unit,end:session.close.unit,revision:editor.revision,rangeIntent:session.rangeIntent},
    phrase:session.phrase});
  return true;
}
/** Dispatch a single scoped action. DN is still consumed and produces no
 * source/search/selection change. The diagnostic is the only DN observation. */
function handleCompletionGesture(packet,session) {
  const action=packet.gesture;
  let changed=false;
  if(action==='dismiss'){retirePair('Escape');changed=true;}
  else if(action==='extend'||action==='retract')changed=adjustCapture(session,action==='extend'?1:-1);
  else if(action==='unit'&&!packet.repeat){session.unit=session.unit==='Word'?'Character':'Word';changed=true;}
  else if(action==='confirm'&&!packet.repeat)changed=confirmFixtureNomination(session);
  else if(action==='case'&&!packet.repeat){session.sensitive=!session.sensitive;refreshFixtureQuery(session);changed=true;}
  else if(action==='next-page'||action==='previous-page'){
    const next=session.page+(action==='next-page'?1:-1);
    if(next>=0&&next*pageSize<session.matches.length){session.page=next;session.nomination=undefined;changed=true;}
  }else if(action.startsWith('row-')||action==='next-row'||action==='previous-row'){
    const page=currentPage(session);
    const prior=page.findIndex(item=>item.identity===session.nomination);
    const index=action.startsWith('row-')?(Number(action.slice(4))||10)-1:
      prior<0?0:Math.max(0,Math.min(page.length-1,prior+(action==='next-row'?1:-1)));
    if(page[index]&&page[index].identity!==session.nomination){session.nomination=page[index].identity;changed=true;}
  }else if(!['unit','confirm','case'].includes(action))return 'delegate';
  lastClaim=action+(changed?' · handled':' · DN')+' · '+packet.origin;
  if(changed&&action==='unit')byId('unit').textContent=session.unit;
  else if(changed&&action!=='confirm'&&action!=='dismiss')renderCandidates();
  observeSoon();
  return 'consume';
}
/** Render only the current small detached result page and unit indicator.
 * Pointer controls offer the same registered claims while keeping editor focus. */
function renderCandidates() {
  const panel=byId('candidates');
  panel.hidden=!active;
  if(!active)return;
  byId('query').textContent=active.phrase||'(empty)';
  byId('unit').textContent=active.unit;
  byId('page').textContent='Page '+(active.page+1)+' / '+Math.max(1,Math.ceil(active.matches.length/pageSize))+
    ' · '+(active.sensitive?'case sensitive':'case folded');
  const rows=byId('candidate-rows');
  rows.replaceChildren();
  currentPage(active).forEach((entity,index)=>{
    const row=document.createElement('button');
    row.type='button';row.className='candidate';
    row.classList.toggle('nominated',active.nomination===entity.identity);
    row.classList.toggle('default-highlight',index===0&&!active.nomination);
    row.setAttribute('aria-pressed',String(active.nomination===entity.identity));
    row.textContent=((index+1)%10)+'. '+entity.name;
    row.addEventListener('pointerdown',event=>event.preventDefault());
    row.addEventListener('click',()=>offerPointerClaim('row-'+((index+1)%10)));
    rows.append(row);
  });
  if(!rows.childElementCount)rows.textContent='No matches';
}
function offerPointerClaim(gesture) {
  if(!active||gateway.composing||!currentPosition())return;
  router.route({gesture,origin:'pointer control',repeat:false},scope);
}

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
  renderCandidates();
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
    const word=segmentLogicalWords(editor.read()).containing(start);
    if(word?.isWordLike)end=word.index+word.segment.length;
  }
  const open=createRegion('open',key.repeat(2),start,0,'before','after');
  const close=createRegion('close',(key==='['?']':')').repeat(2),end,1,'after','before');
  const session={open,close,kind:key==='['?'square':'round',revision:editor.revision,
    phrase:editor.readRange(editor.scalarAt(start),editor.scalarAt(end)),phraseReads:1,phraseChanges:0,
    proven:true,correspondence:new Map(),
    // Revision at activation bounds the actual journal entry's final commit revision.
    activationRevision:editor.revision,
    // Session-local count of real RECB adjustments, never native revisions.
    rangeIntent:0,
    unit:'Word', // logical end policy for this activation
    sensitive:false,
    queryKey:undefined, // comparison key pairs normalised source and case policy
    query:'',
    queryRefreshes:0, // cumulative effective query intents, including blank
    searchReads:0, // cumulative nonblank local fixture scans, excluding pages
    page:0, // zero-based index into detached matches
    matches:[],
    nomination:undefined // deliberately nominated current-page fixture identity
  };
  session.correspondence.set(owner.history.experimentalContentIdentity,{open:start,close:end});
  provenance='Initial owner content identity '+owner.history.experimentalContentIdentity;
  session.closeFrame=router.enter(scope,'completion',session);
  active=session;syncRegions();refreshFixtureQuery(session);renderCandidates();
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
/** Translate and offer one delivered key from the owning editor or candidate
 * Drawer. Composition and unrelated/nested input retain their own authority.
 * Consumed DN cancels the browser default just like an actual effect change. */
function offerKeyboardClaim(event,eligible) {
  if(event.defaultPrevented||event.isComposing||gateway.composing)return false;
  lastPhysicalKey=JSON.stringify({key:event.key,code:event.code,meta:event.metaKey,ctrl:event.ctrlKey,shift:event.shiftKey,trusted:event.isTrusted});
  const gesture=active&&eligible&&completionGesture(event);
  if(!gesture||router.route({gesture,repeat:event.repeat,origin:'keyboard'},scope)!=='consume')return false;
  event.preventDefault();
  event.stopImmediatePropagation();
  return true;
}
function onKey(event) {
  if(event.defaultPrevented||event.isComposing||gateway.composing)return;
  if(offerKeyboardClaim(event,Boolean(active&&currentPosition())))return;
  if(pending&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','Backspace','Delete','Escape','Tab'].includes(event.key))flushPending();
  if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='z'){
    if(pending)flushPending();
    return; // actual native replay; never pre-dismiss.
  }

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
      provenance=state?(admission.preCaptureExterior?'Verified pre-capture exterior replay / content ':admission.derivedReplay?'Verified unambiguous replay rebase / content ':'Verified '+intent.kind+' / restored content ')+admission.newToken:
        'Local '+intent.kind+' without a retained exact anchor image · seam affiliation unresolved';
      session.proven=Boolean(state);
      if(!state){
        const reason='Native '+intent.kind+' accepted; current range seam affiliation unresolved';
        retirePair(reason);provenance=reason;return;
      }
    }
    const splice=admission.delta.splice;
    // Only refresh captured wording if the native splice actually overlaps its
    // previous or installed phrase. A positional rebase alone needs no read.
    if(splice&&((splice.removed.length>0&&splice.unit<admission.oldEnd&&splice.unit+splice.removed.length>admission.oldStart)||
      (splice.inserted.length>0&&splice.unit<session.close.unit&&splice.unit+splice.inserted.length>session.open.unit))){
      if(readCurrentPhrase(session))renderCandidates();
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
      // HistoryJournal.recordCommit assigns entry.after the publication revision
      // and returns that actual content token on redo, or leaves it on undo.
      // Even a coalesced group updates entry.after. Thus the later endpoint
      // of this exact synchronous replay proves the entire entry predates
      // activation only when it is no newer than the activation revision.
      const entryAfter= intent.kind==='undo'?admission.oldToken:admission.newToken;
      const predates=Number.isSafeInteger(entryAfter)&&entryAfter<=session.activationRevision;
      // A cut wholly on one side or strictly within the phrase has a unique
      // relation. A pure partial deletion at the exact inside seam also has
      // a unique surviving edge: e.g. removing X from [[XLeonardo da]].
      // A replacement consuming the capture or inserting at a later seam
      // without an applicable image still needs an authorial disposition.
      const insidePartialDeletion=!splice.inserted.length&&
        splice.unit>=oldStart&&cutEnd<=oldEnd&&
        (splice.unit>oldStart||cutEnd<oldEnd);
      admission.derivedReplay=splice.removed.length?
        cutEnd<=oldStart||splice.unit>=oldEnd||(splice.unit>oldStart&&cutEnd<oldEnd)||insidePartialDeletion:
        splice.unit!==oldStart&&splice.unit!==oldEnd;
      if(predates&&!splice.removed.length&&oldStart<oldEnd){
        if(splice.unit===oldStart){
          open=oldStart+splice.inserted.length;close=oldEnd+splice.inserted.length;
          admission.preCaptureExterior=true;
        }else if(splice.unit===oldEnd){
          open=oldStart;close=oldEnd;
          admission.preCaptureExterior=true;
        }
        if(admission.preCaptureExterior)admission.derivedReplay=true;
      }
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
  byId('query-stats').textContent=active?'Search reads '+active.searchReads+' · query refreshes '+active.queryRefreshes+' · Graph requests 0':'—';
  byId('claim').textContent=lastClaim;
  byId('confirmation').textContent=confirmationIntents.length+' · '+(confirmationIntents.at(-1)?JSON.stringify(confirmationIntents.at(-1)):'none');
  byId('event').textContent=lastEvent+' · '+lastPhysicalKey;byId('geometry').textContent=lastGeometry;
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
  retiredIds=[];reportedErrors=[];confirmationIntents=[];lastClaim=lastPhysicalKey='—';lastDelta=undefined;lastEvent='—';localAdmission=drag=undefined;provenance='No live effect';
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
    if(packet.gesture==='boundary-delete')return 'delegate';
    return handleCompletionGesture(packet,session);
  });
  unsubscribe=editor.subscribe(delta=>{
    prepareRegionRenewal(delta);
    gateway.apply(delta);
    lastDelta={revision:delta.revision,splice:delta.splice,properties:delta.properties};
    note(delta.splice?'Native writer revision '+delta.revision+' published.':'Native Property revision '+delta.revision+' published.');
  },undefined,report);
  if(byId('label').checked)label=createRegion('label','¹',11,2,'after',undefined);
  syncRegions();renderCandidates();setPosition(editor.unitAt(editor.length));note('Actual native fixture · styled authored Property #1 · History empty.');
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
byId('candidates').addEventListener('keydown',event=>{
  if(event.target instanceof HTMLButtonElement)offerKeyboardClaim(event,true);
},true);
for(const button of document.querySelectorAll('[data-claim]')){
  button.addEventListener('pointerdown',event=>event.preventDefault());
  button.addEventListener('click',()=>offerPointerClaim(button.dataset.claim));
}
window.ephemeralCellsIV={
  fixture,setPosition,setSelection,
  snapshot(){
    const p=currentPosition(),mark=editor.marks()[0];
    return {text:editor.read(),projected:projection.substringData(0,projection.length()),
      revision:editor.revision,dirty:owner.dirty,undo:owner.history.canUndo,redo:owner.history.canRedo,
      property:mark&&owner.semantics.property(mark.id),selection:p,
      rawSelection:{node:document.getSelection()?.focusNode?.nodeName,offset:document.getSelection()?.focusOffset},
      active:active?{kind:active.kind,start:active.open.unit,end:active.close.unit,phrase:active.phrase,phraseReads:active.phraseReads,phraseChanges:active.phraseChanges,proven:active.proven,correspondence:active.correspondence.size,unit:active.unit,rangeIntent:active.rangeIntent,
        activationRevision:active.activationRevision,query:active.query,searchReads:active.searchReads,
        queryRefreshes:active.queryRefreshes,page:active.page,nomination:active.nomination,sensitive:active.sensitive,
        matches:active.matches.length}:null,
      lastClaim,lastPhysicalKey,confirmationIntents:[...confirmationIntents],
      contentIdentity:owner.history.experimentalContentIdentity,provenance,
      regions:mountedRegions().map(region=>({id:region.id,unit:region.unit,kind:region.kind,selected:region.node.classList.contains('whole-selected'),cells:region.cells.map(c=>({id:c.id,ephemeral:c.isEphemeral,canonicalIndex:Object.hasOwn(c,'canonicalIndex'),connected:c.node.isConnected}))})),
      label:label?.id,retiredIds:[...retiredIds],pending:pending?.key,recovery:recovery?.key,
      lastDelta,status,lastEvent,lastGeometry,errors:[...reportedErrors],
      highlightRanges:CSS.highlights?.get(highlightName)?.size,
      cursor:markerCells.size?getComputedStyle(markerCells.values().next().value.node).cursor:null};
  }
};
fixture();
