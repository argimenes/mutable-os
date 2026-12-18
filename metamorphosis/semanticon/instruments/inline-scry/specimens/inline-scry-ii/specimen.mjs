/** Inline Scry II: one disposable actual Chrysalis Text owner and one HTML
 * occurrence. Scoped adapter holds only effect/capture state; all committed
 * text, Standoff and History flow through the real native writer.
 * Glossary: ../../../../../ontology/glossary.md#term-text-gap (native scalar
 * boundary; projection offsets are UTF-16); #term-occurrence (mounted view);
 * #term-publication (coherent owner revision); #term-input-frame (mode lifetime).
 */
import {materialiseCells} from '../../../../../chrysalis-i/index.ts';
import {createApplicationHost} from '../../../../../chrysalis-i/desktop/host.mts';
import {mediaServices} from '../../../../../chrysalis-i/media/convert.mjs';
import {editionProperties} from '../../../../../chrysalis-i/media/vocabulary.mjs';
import {connectDesktop} from '../../../../../chrysalis-i/mutable/transport.mjs';
import {createResourceService} from '../../../../../chrysalis-i/mutable/resources.mts';
import {createDocumentGateway,requireDocumentGateway} from '../../../../../chrysalis-i/mutable/document-gateway.mts';
import {createGraphGateway,graphRead,graphCreateEntity} from '../../../../../chrysalis-i/mutable/graph-gateway.mjs';
import {createScryRecovery} from '../../../../../chrysalis-i/mutable/providers/scry-operations.mts';
import {writeInkRange} from '../../../../../chrysalis-i/mutable/providers/flint-context-menu.mts';
import {isCabinetKnowledgeTarget,entityReferenceKey} from '../../../../../chrysalis-i/media/knowledge-reference.mjs';
import {createTextProjection} from '../../../../../chrysalis-i/html/text-projection.ts';
import {bindNativeEditingGateway} from '../../../../../chrysalis-i/html/gateway.ts';
import {segmentLogicalWords} from '../../../../../chrysalis-i/html/cell-runs.ts';
import {inputGateway} from '../../../../../chrysalis-i/application/input.ts';

const byId=id=>document.getElementById(id);
const surface=byId('editor'),stage=byId('stage');
const filename='Inline-Scry.ink';
const graphemes=new Intl.Segmenter('und',{granularity:'grapheme'});
// One registered experimental participant and its actual delivered native lease.
let host,resources,documents,context,client,owner,editor,cells,projection,gateway,unsubscribe,unregister,router,scope;
let occurrenceController,occurrenceSignal,completionInstall,opening=false,saving=false;
let saveCount=0,completionReceipts=[],graphRequests={};
// Physical reader requests recorded by the actual Desktop transport, independent
// of the browser's local page interests and explicit native writer receipts.
let transport;
// Existing definition-level recovery owner, independent of all editor
// occurrences. The one disposable Cabinet's identity is learned from an
// admitted reader or creator; a single cached creator owns receipt delivery.
const creationRecovery=createScryRecovery();
let receiptCabinet,creator;
function receiptState(){return receiptCabinet?creationRecovery.read(receiptCabinet):undefined;}
/** Link receipt observation only to the actual single admitted Cabinet.
 * The existing owner retains immutable operation and receipt state; this
 * composition owns only its presentation and the creator borrow. */
function bindReceiptCabinet(cabinet) {
  if(receiptCabinet===cabinet)return;
  if(receiptCabinet)throw Error('Unexpected Cabinet identity change');
  receiptCabinet=cabinet;
  creationRecovery.observe(cabinet,observeCreationReceipt,context.signal);
}
/** A confirmed creation is positive owner evidence that a prior matching
 * page may be obsolete. Withdraw that page without searching merely to
 * Link the confirmed receipt. Explicit dismissal can request a fresh page. */
function observeCreationReceipt() {
  const state=receiptState();
  if(state?.phase==='confirmed'&&active?.query?.trim()&&
      normaliseQuery(state.request.name).includes(active.query)&&
      !active.matches.some(row=>row.id===state.target.id)){
    withdrawPage(active,'known Entity creation changed candidate page');
    active.pageStatus='obsolete';
    active.coverage='Page superseded by acknowledged creation';
  }
  renderCandidates();observeSoon();
}
function borrowCreator() {
  if(!creator)creator=context.service(graphCreateEntity,context.signal);
  if(!creator)throw Error('Cabinet creation-only role unavailable');
  return creator;
}
/** Detached diagnostic view of the existing recovery slot; the original
 * participation credential remains private to the immutable owner request. */
function receiptObservation(state) {
  if(!state)return null;
  const {cabinet,id,operationId,expected,name}=state.request;
  return {phase:state.phase,request:{cabinet,id,operationId,expected,name},target:state.target};
}
// One eligible two-region interaction and its optional independent label.
// Pending physical input pins the exact owner revision and native UTF-16 range;
// withdrawn input survives as a detached physical-symbol recovery choice.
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
const pageSize=10;
// Explicit Selection observations, including stale/refused actions, are
// diagnostic. Success exists only in completionReceipts from the native lease.
let selectionIntents=[],lastClaim='—',lastPhysicalKey='—',lastKeyDisposition='—';
let nativeWriterCount=0;

function normaliseQuery(text) {return text.normalize('NFKC').toLowerCase();}
/** Pin the live effect's actual independently admitted reader. Qualification
 * and page authority are supplied by the real Cabinet owner, with scope tied
 * to the effect and the originating occurrence. */
function eligibleRecord(session,record) {
  return !!record&&!record.deleted&&isCabinetKnowledgeTarget(record.target,'entities')&&
    record.target.cabinet===session.cabinet&&record.target.id===record.id;
}
function currentPage(session) {return session.pageStatus==='settled'?session.matches:[];}
function nominatedRecord(session) {
  return currentPage(session).find(row=>row.id===session.nomination&&eligibleRecord(session,row));
}
/** Withdraw an outstanding explicit action before a changed source, page or
 * choice can acquire its authority. Clear only the exact pending action.
 * The live effect may still rebase and accept a new deliberate Selection. */
function invalidateSelection(session,reason) {
  const action=session.pendingSelection;
  if(!action)return;
  session.pendingSelection=undefined;
  action.controller.abort(reason);
  action.observation.outcome='withdrawn: '+reason;
  note('Selection withdrawn · '+reason);
}
function withdrawPage(session,reason) {
  if(session.pendingSelection?.kind==='existing')invalidateSelection(session,reason);
  session.pageController?.abort();
  session.pageController=undefined;
  session.pageGeneration++;
  session.nominationGeneration++;
  session.nomination=undefined;
  session.matches=[];
  session.pagePending=false;
  session.pageStatus='unavailable';
  session.nextCursor=session.previousCursor=undefined;
  session.total=0;
}
/** Request exactly one page from the admitted real canonical reader. The
 * owner chooses matches, total and continuations. No local corpus, mock
 * predicate, case filtering or duplicated search service. A changed query
 * or page expires the previous request and nominee immediately. */
function requestCabinetPage(session,index,cursor) {
  withdrawPage(session,'candidate page changed');
  session.page=index;
  if(!session.queryTerm.trim()||session.queryTerm.length>1000){
    session.pageStatus=session.queryTerm.trim()?'unavailable':'blank';
    session.coverage=session.queryTerm.trim()?'Query exceeds owner bound':'Empty query';
    return;
  }
  session.pagePending=true;
  session.pageStatus='pending';
  session.coverage='Searching Cabinet…';
  const controller=new AbortController();
  session.pageController=controller;
  const generation=session.pageGeneration;
  const signal=AbortSignal.any([session.lifetime,controller.signal]);
  const term=session.queryTerm;
  void (async()=>{
    session.cabinet??=await session.reader.referenceCabinet(signal);
    signal.throwIfAborted();
    if(!session.cabinet)throw Error('Cabinet unavailable');
    bindReceiptCabinet(session.cabinet);
    session.searchReads++;
    const page=await session.reader.search('entities',{term,limit:pageSize,candidateDetails:true,
      canonical:{field:'name-or-alias',match:'contains',...(cursor&&{after:cursor})}},signal);
    signal.throwIfAborted();
    if(session!==active||session.pageGeneration!==generation||!session.proven)return;
    session.matches=page.rows;
    session.total=page.total;
    session.nextCursor=page.next;
    session.previousCursor=page.previous;
    session.pagePending=false;
    session.pageStatus='settled';
    session.nomination=page.rows.find(row=>eligibleRecord(session,row))?.id;
    session.nominationGeneration++;
    session.coverage=page.total===undefined?'Coverage unavailable':page.total+' Cabinet matches';
    renderCandidates();observeSoon();
  })().catch(error=>{
    if(signal.aborted||session!==active||session.pageGeneration!==generation)return;
    session.pagePending=false;
    session.pageStatus='failed';
    session.coverage='Cabinet read unavailable: '+String(error.message??error);
    renderCandidates();observeSoon();
  });
}
/** Compare the actual follow-source intent, not every native revision.
 * Outside edits and unit toggles preserve the current eligible page. */
function refreshCabinetQuery(session) {
  // The owner performs folded matching. Preserve the native query wording,
  // including spaces; explicit creation trims its Name as the existing
  // Workstation creation policy does.
  session.queryTerm=session.phrase;
  const key=normaliseQuery(session.queryTerm);
  if(key===session.query)return false;
  session.query=key;
  session.queryRefreshes++;
  requestCabinetPage(session,0,undefined);
  return true;
}
function readCurrentPhrase(session) {
  const phrase=editor.readRange(editor.scalarAt(session.open.unit),editor.scalarAt(session.close.unit));
  session.phraseReads++;
  const changed=phrase!==session.phrase;
  if(changed){session.phrase=phrase;session.phraseChanges++;}
  const queryChanged=refreshCabinetQuery(session);
  return changed||queryChanged;
}
/** Resolve a strict native logical boundary. Opening uses word starts,
 * closing word ends; Character uses the existing grapheme oracle. */
function nextCaptureBoundary(session,run,direction) {
  const opening=run===session.open;
  const opposite=opening?session.close.unit:session.open.unit;
  const contracting=opening?direction>0:direction<0;
  const current=run.unit;
  if(contracting&&current===opposite)return current;
  let destination;
  if(session.unit==='Character')destination=adjacentUnit(current,direction);
  else {
    const boundaries=Array.from(segmentLogicalWords(editor.read()))
      .filter(word=>word.isWordLike)
      .map(word=>opening?word.index:word.index+word.segment.length);
    destination=direction>0?boundaries.find(gap=>gap>current):
      boundaries.filter(gap=>gap<current).at(-1);
  }
  if(contracting)return opening?Math.min(opposite,destination??opposite):Math.max(opposite,destination??opposite);
  return destination??current;
}
/** Keep one live run's placement evidence at the current native content
 * identity. Generation qualifies that run alone; the counterpart retains
 * its own intent. Each map entry holds at most two anchor images and optional
 * native relative side hints, never text or replay commands. */
function currentAnchorImage(session) {
  return {
    open:{id:session.open.id,unit:session.open.unit,intent:session.boundaryIntent.open},
    close:{id:session.close.id,unit:session.close.unit,intent:session.boundaryIntent.close}
  };
}
function rememberCurrentAnchorImage(session,token,sideHints={}) {
  session.correspondence.set(token,{...currentAnchorImage(session),...sideHints,sideIntent:session.rangeIntent});
  if(session.correspondence.size>MAX_LIVE_CORRESPONDENCE)
    session.correspondence.delete(session.correspondence.keys().next().value);
}
/** Relocate either admitted live region to its caller-selected legal UTF-16
 * gap. Validate ownership and order before touching the projection. Remount
 * affected seams with original run IDs; preserve both directed native
 * endpoints and surviving relative sides. Increment the moved run's placement
 * intent and overall source intent. Historical images of that run are
 * thereby ineligible; counterpart images survive. No native writer dispatch. */
function adjustCapture(session,boundary,direction) {
  if(session!==active||!session.proven||session.revision!==editor.revision)return false;
  const run=session[boundary];
  const destination=nextCaptureBoundary(session,run,direction);
  if(destination===run.unit)return false;
  const open=boundary==='open'?destination:session.open.unit;
  const close=boundary==='close'?destination:session.close.unit;
  if(open<0||open>close||close>projection.length())return false;
  try{editor.scalarAt(destination);}catch{return false;}
  const prior=selectionHints();
  invalidateSelection(session,'source extent changed');
  run.unit=destination;
  session.rangeIntent++;
  session.boundaryIntent[boundary]++;
  rememberCurrentAnchorImage(session,owner.experimentalHistory.experimentalContentIdentity);
  syncRegions();
  restoreRelativeSelection(prior,false);
  readCurrentPhrase(session);
  provenance='Deliberate '+boundary+' intent '+session.boundaryIntent[boundary]+' / range '+session.rangeIntent+
    '; other-run evidence retained';
  return true;
}
/** Offer exactly the advertised physical chords to the registered mode.
 * A conflicting modifier or composition leaves ordinary native input alone. */
function completionGesture(event) {
  if(event.altKey||event.getModifierState('AltGraph')||event.key==='Dead'||event.keyCode===229||
     (event.ctrlKey&&event.metaKey))return;
  const key=event.key;
  if(event.metaKey){
    if(!event.shiftKey&&key==='Enter')return 'create';
    if(event.shiftKey&&key==='ArrowRight')return 'open-forward';
    if(event.shiftKey&&key==='ArrowLeft')return 'open-backward';
    return;
  }
  if(event.ctrlKey){
    if(event.shiftKey&&event.code==='Digit8')return 'case';
    if(!event.shiftKey&&key==='ArrowRight')return 'next-page';
    if(!event.shiftKey&&key==='ArrowLeft')return 'previous-page';
    if(!event.shiftKey&&/^[0-9]$/.test(key))return 'row-'+key;
    return;
  }
  if(event.shiftKey){
    if(key==='ArrowRight')return 'close-forward';
    if(key==='ArrowLeft')return 'close-backward';
    return;
  }
  return {Tab:'unit',Enter:'select',ArrowUp:'previous-row',ArrowDown:'next-row',Escape:'dismiss'}[key];
}
/** Check the current native source and original explicit action. Native
 * caret is independent from ACMS. Creation is independent of query delivery
 * and nomination, but never acquires new source authority on later receipt. */
function currentSourceAction(action) {
  const session=action.session;
  return active===session&&session.pendingSelection===action&&session.proven&&
    !action.signal.aborted&&!session.reader.lifetime?.aborted&&
    (document.activeElement===surface||byId('candidates').contains(document.activeElement)||
      byId('creation-recovery').contains(document.activeElement))&&
    owner===action.lease&&!owner.closed&&owner.epoch===action.epoch&&
    editor.target.owner===action.target.owner&&editor.target.id===action.target.id&&
    owner.revision===action.revision&&session.revision===action.revision&&session.rangeIntent===action.rangeIntent;
}
function currentExistingNomination(action) {
  const session=action.session;
  const nominee=nominatedRecord(session);
  return session.pageGeneration===action.pageGeneration&&
    session.nominationGeneration===action.nominationGeneration&&nominee&&
    entityReferenceKey(nominee.target)===entityReferenceKey(action.entity);
}
/** Capture the source synchronously from the exact native owner. No DOM
 * text or later caret supplies the range. The existing path settles in this
 * turn; a creator may genuinely await, with one reserved source action.
 * Observation fields are diagnostics only, never a recovery ledger. */
function captureLinkAction(session,kind,details) {
  if(session.pendingSelection||session.open.unit===session.close.unit||!session.phrase.trim())return;
  const controller=new AbortController();
  const signal=AbortSignal.any([controller.signal,session.lifetime]);
  const observation={kind,name:details.name,entity:details.entity&&{...details.entity},variant:details.variant,
    delimiter:session.kind,pageGeneration:session.pageGeneration,nominationGeneration:session.nominationGeneration,
    source:{...editor.target,epoch:owner.epoch,revision:editor.revision,start:editor.scalarAt(session.open.unit),
      end:editor.scalarAt(session.close.unit),rangeIntent:session.rangeIntent},
    wording:session.phrase,outcome:'pending'};
  const action={session,kind,controller,signal,observation,lease:owner,target:{...editor.target},epoch:owner.epoch,
    revision:editor.revision,rangeIntent:session.rangeIntent,pageGeneration:session.pageGeneration,
    nominationGeneration:session.nominationGeneration,...details,
    start:observation.source.start,end:observation.source.end,startUnit:session.open.unit,endUnit:session.close.unit,wording:session.phrase};
  session.pendingSelection=action;
  selectionIntents.push(observation);
  return action;
}
/** Direct use of the currently admitted detached nominee and observed
 * displayed name under IS-25. It does not imply current durable referent
 * existence. All native source, checked lease and receipt checks remain. */
function selectCabinetNomination(session) {
  const entity=nominatedRecord(session);
  if(!entity)return false;
  const action=captureLinkAction(session,'existing',{entity:{...entity.target},name:entity.name,
    variant:session.kind==='square'?'ReplaceAndLink':'PreserveAndLink'});
  if(!action)return false;
  try{
    if(!currentExistingNomination(action))throw Error('Selection changed');
    const replacement=action.variant==='ReplaceAndLink'&&action.wording!==action.name?action.name:undefined;
    installNativeLink(action,action.entity,replacement);
  }catch(error){recordActionRefusal(action,error);}
  finally{releaseAction(action);}
  return true;
}
/** A genuine settled successful zero-total page is distinct from a missing,
 * failed, pending or obsolete result. Forced creation can proceed before
 * search delivery. Capture the current native wording and effective term,
 * then reserve the explicit action before borrowing the creator. */
function createAndLink(session,force) {
  if(!force&&!(session.pageStatus==='settled'&&session.page===0&&session.total===0&&session.matches.length===0))return false;
  if(receiptState()){note('A creation is awaiting recovery · use its receipt first');return false;}
  const name=session.queryTerm?.trim();
  if(!name?.trim())return false;
  const action=captureLinkAction(session,'creation',{name,variant:'CreateAndLink'});
  if(!action)return false;
  note('Creating Entity…');
  void submitCreation(action);
  return true;
}
/** Capture the original participation and immutable new operation identity
 * before possible asynchronous creator acquisition. Use the existing
 * creation-only role and once-per-Cabinet receipt owner. The action's abort
 * signal is only pre-install admission; actual outcome delivery belongs
 * to the Desktop-scoped creator, surviving source retirement. */
async function submitCreation(action) {
  try{
    if(!currentSourceAction(action))throw Error('Original source changed');
    const port=borrowCreator();
    const origin=port.captureOrigin();
    if(!origin)throw Error('Originating writer participation unavailable');
    const id=crypto.randomUUID(),operationId=crypto.randomUUID();
    const cabinet=await port.identify();
    if(!currentSourceAction(action))return;
    if(action.session.cabinet&&action.session.cabinet!==cabinet)throw Error('Creation belongs to a different Cabinet');
    bindReceiptCabinet(cabinet);
    if(receiptState())throw Error('A creation is awaiting recovery');
    const request=Object.freeze({cabinet,id,operationId,expected:null,origin,name:action.name});
    action.observation.creationRequest={cabinet,id,operationId,expected:null,name:action.name};
    const state=await creationRecovery.submit(request,request=>port.create(request,action.signal));
    action.observation.creationOutcome=receiptObservation(state);
    if(state.phase==='confirmed'){
      action.observation.entity={...state.target};
      if(currentSourceAction(action)){
        installNativeLink(action,state.target,undefined);
        creationRecovery.dismissReceipt(state);
      }else{
        action.observation.outcome='Entity created · original source withdrawn';
        note('Entity created · fresh explicit Link available');
      }
    }else{
      action.observation.outcome='Creation unconfirmed · retry same operation';
      note(action.observation.outcome);
    }
  }catch(error){recordActionRefusal(action,error);}
  finally{releaseAction(action);renderCandidates();}
}
/** Accept a matching independently confirmed target only when the author
 * deliberately requests Link on the currently eligible fresh source. Both
 * creation and recovery preserve native wording, irrespective of delimiter. */
function linkRecoveredEntity(session) {
  const state=receiptState();
  if(state?.phase!=='confirmed'||(session.cabinet&&session.cabinet!==state.target.cabinet))return false;
  const action=captureLinkAction(session,'recovered',{entity:{...state.target},name:state.request.name,variant:'RecoveredLink'});
  if(!action)return false;
  try{
    if(receiptState()!==state)throw Error('Recovered receipt changed');
    installNativeLink(action,state.target,undefined);
    creationRecovery.dismissReceipt(state);
  }catch(error){recordActionRefusal(action,error);}
  finally{releaseAction(action);}
  return true;
}
/** Explicitly retry only the original matching uncertain request. The
 * shared owner confirms or retains that operation; retry never Links a
 * different current capture implicitly. */
async function retryCreation() {
  const state=receiptState();
  if(state?.phase!=='unconfirmed')return;
  try{
    const port=borrowCreator();
    const outcome=await creationRecovery.submit(state.request,port.create,state);
    note(outcome.phase==='confirmed'?'Entity created · fresh explicit Link available':'Creation still unconfirmed');
  }catch(error){note('Creation recovery: '+String(error.message??error));}
  finally{renderCandidates();observeSoon();}
}
/** Respect a successful or uncertain native installation, even when the
 * presentation must retire. An ordinary pre-install refusal retains the
 * still eligible source for correction; no automatic resubmission. */
function recordActionRefusal(action,error) {
  if(action.signal.aborted||action.session.pendingSelection!==action)return;
  let stillAtSource=false;
  try{stillAtSource=!action.lease.closed&&action.lease.revision===action.revision;}catch{}
  action.observation.outcome=(stillAtSource?'refused: ':'native outcome requires inspection: ')+String(error.message??error);
  action.session.pendingSelection=undefined;
  if(active===action.session&&!stillAtSource)retirePair(action.observation.outcome,false);
  else if(active===action.session)note(action.observation.outcome);
}
function releaseAction(action) {
  if(action.session.pendingSelection===action)action.session.pendingSelection=undefined;
  if(active===action.session)renderCandidates();
  observeSoon();
}
/** Shared existing checked publisher: annotate the captured range, or
 * atomically replace and annotate using the displayed existing name. The
 * actual changed native receipt and typed Property establish one authorial
 * completion. This exact publication is separate from ordinary V rebase. */
function installNativeLink(action,target,replacement) {
  const session=action.session;
  if(!currentSourceAction(action))throw Error('Original native source changed');
  if(!isCabinetKnowledgeTarget(target,'entities')||target.cabinet!==(session.cabinet??receiptCabinet))
    throw Error('Qualified Cabinet target unavailable');
  if(replacement!==undefined&&(typeof replacement!=='string'||!replacement.trim()))throw Error('Invalid displayed name');
  const property={type:editionProperties.entityReference,value:{...target}};
  const installation={action,replacement,delta:undefined};
  completionInstall=installation;
  let receipt;
  try {
    receipt=replacement===undefined?
      writeInkRange(action.lease,action.target,{start:action.start,end:action.end},property,action.revision,action.signal):
      action.lease.semantics.replaceAndAnnotate({target:action.target,epoch:action.epoch,revision:action.revision,
        anchor:action.start,head:action.end,lifetime:action.signal},replacement,property);
  }finally{completionInstall=undefined;}
  if(receipt?.changed)nativeWriterCount++;
  const installed=receipt?.changed&&action.lease.semantics.property(receipt.property);
  const expectedEnd=action.start+[...(replacement??action.wording)].length;
  const exactProperty=installed&&installed.type===property.type&&
    entityReferenceKey(installed.value)===entityReferenceKey(property.value)&&installed.segments.length===1&&
    installed.segments[0].block===action.target.id&&installed.segments[0].anchor.start===action.start&&
    installed.segments[0].anchor.end===expectedEnd;
  const delta=installation.delta;
  if(!receipt?.changed||!delta||receipt.revision!==delta.revision||receipt.revision!==owner.revision||!exactProperty){
    action.observation.outcome='native receipt/Property correspondence unresolved';
    if(active===session&&receipt?.changed){session.pendingSelection=undefined;retirePair('Native installation observed; completion correspondence unresolved');}
    throw Error('Native completion receipt or Property correspondence unresolved. Inspect native state.');
  }
  completionReceipts.push({receipt:{...receipt},property:installed,source:action.observation.source,
    replacement:replacement??null,variant:action.variant,entity:{...target},publication:{revision:delta.revision,splice:delta.splice,properties:delta.properties},
    selection:currentPosition()});
  action.observation.outcome='confirmed native installation';
  session.pendingSelection=undefined;
  if(active===session)retirePair('Confirmed native '+action.variant);
  note('Confirmed native '+action.variant+' · revision '+receipt.revision+' · Property '+receipt.property);
}
/** Dispatch a single scoped action. DN is still consumed and produces no
 * source/search/selection change. The diagnostic is the only DN observation. */
function handleCompletionGesture(packet,session) {
  const action=packet.gesture;
  let changed=false;
  if(action==='dismiss'){retirePair('Escape');changed=true;}
  else if(['open-forward','open-backward','close-forward','close-backward'].includes(action)){
    const [boundary,motion]=action.split('-');
    changed=adjustCapture(session,boundary,motion==='forward'?1:-1);
  }
  else if(action==='unit'&&!packet.repeat){session.unit=session.unit==='Word'?'Character':'Word';changed=true;}
  else if(action==='select'&&!packet.repeat)changed=selectCabinetNomination(session)||createAndLink(session,false);
  else if(action==='create'&&!packet.repeat)changed=createAndLink(session,true);
  else if(action==='recover-link'&&!packet.repeat)changed=linkRecoveredEntity(session);
  else if(action==='case'&&!packet.repeat)note('Sensitive canonical search unavailable in Inline Scry II');
  else if(action==='next-page'||action==='previous-page'){
    const forward=action==='next-page';
    const cursor=forward?session.nextCursor:session.previousCursor;
    if(!session.pagePending&&cursor){requestCabinetPage(session,session.page+(forward?1:-1),cursor);changed=true;}
  }else if(action.startsWith('row-')||action==='next-row'||action==='previous-row'){
    const page=currentPage(session);
    const prior=page.findIndex(item=>item.id===session.nomination);
    const index=action.startsWith('row-')?(Number(action.slice(4))||10)-1:
      prior<0?0:Math.max(0,Math.min(page.length-1,prior+(action==='next-row'?1:-1)));
    if(eligibleRecord(session,page[index])&&page[index].id!==session.nomination){
      if(session.pendingSelection?.kind==='existing')invalidateSelection(session,'nomination changed');
      session.nomination=page[index].id;session.nominationGeneration++;changed=true;
    }
  }else if(!['unit','select','create','recover-link','case'].includes(action))return 'delegate';
  lastClaim=action+(changed?' · handled':' · DN')+' · '+packet.origin;
  if(changed&&action==='unit')byId('unit').textContent=session.unit;
  else if(changed&&action!=='dismiss')renderCandidates();
  observeSoon();
  return 'consume';
}
/** Render only the current small detached result page and unit indicator.
 * Pointer controls offer the same registered claims while keeping editor focus. */
function renderCandidates() {
  const panel=byId('candidates');
  panel.hidden=!active;
  renderRecovery();
  if(!active)return;
  byId('query').textContent=active.phrase||'(empty)';
  byId('unit').textContent=active.unit;
  byId('page').textContent='Page '+(active.page+1)+(active.total===undefined?'':' / '+Math.max(1,Math.ceil(active.total/pageSize)))+
    ' · '+active.coverage;
  byId('selection-status').textContent=active.pendingSelection?'Creation / Link pending…':'';
  byId('select-entity').disabled=!!active.pendingSelection||!nominatedRecord(active)||active.open.unit===active.close.unit;
  byId('create-entity').disabled=!!active.pendingSelection||!!receiptState()||!active.queryTerm?.trim()||active.open.unit===active.close.unit;
  byId('case-toggle').setAttribute('aria-pressed','false');
  byId('case-toggle').title='Sensitive search unavailable in accepted Cabinet reader';
  const rows=byId('candidate-rows');
  const deliveryKey=active.open.id+':'+active.pageGeneration+':'+active.pagePending+':'+active.presentationGeneration;
  // Nomination changes on the same delivered page update existing row
  // identity and pressed state. A new eligible delivery owns new rows.
  if(rows.dataset.deliveryKey!==deliveryKey){
    rows.dataset.deliveryKey=deliveryKey;
    rows.replaceChildren();
    currentPage(active).forEach((entity,index)=>{
      const row=document.createElement('button');
      row.type='button';row.className='candidate';
      row.dataset.identity=entity.id;
      row.disabled=!eligibleRecord(active,entity);
      row.textContent=((index+1)%10)+'. '+entity.name+(entity.type?' · '+entity.type:'')+
        (entity.description?' · '+entity.description:'');
      row.title=entity.id;
      row.addEventListener('pointerdown',event=>event.preventDefault());
      row.addEventListener('click',()=>offerPointerClaim('row-'+((index+1)%10)));
      rows.append(row);
    });
    if(!rows.childElementCount)rows.textContent=active.pagePending?'Searching Cabinet…':'No matches';
  }
  for(const row of rows.children){
    const nominated=active.nomination===row.dataset.identity;
    row.classList.toggle('nominated',nominated);
    row.setAttribute('aria-pressed',String(nominated));
  }
}
/** The existing shared receipt slot is rendered outside the ephemeral
 * Drawer. It survives Escape/ordinary edits/reopening; only fresh deliberate
 * Link, same-operation retry, or explicit abandon/dismiss acts on it. */
function renderRecovery() {
  const state=receiptState();
  const panel=byId('creation-recovery');
  panel.hidden=!state;
  if(!state)return;
  byId('recovery-status').textContent=(state.phase==='confirmed'?'Entity created · passage not linked: ':
    state.phase==='pending'?'Creation submitted · awaiting acknowledgement: ':'Creation unconfirmed: ')+state.request.name;
  byId('retry-creation').hidden=state.phase!=='unconfirmed';
  byId('abandon-creation').hidden=state.phase!=='unconfirmed';
  byId('recover-link').hidden=state.phase!=='confirmed';
  byId('recover-link').disabled=!active||!!active.pendingSelection||!active.phrase.trim()||active.open.unit===active.close.unit;
  byId('dismiss-creation').hidden=state.phase!=='confirmed';
  byId('recovery-hint').textContent=state.phase==='confirmed'?(active?'Link recovered Entity to the current captured wording.':'Capture wording to Link the recovered Entity.'):
    state.phase==='unconfirmed'?'Retry the same submitted operation.':'';
}
function offerPointerClaim(gesture) {
  if(!active||gateway.composing||!currentPosition())return;
  router.route({gesture,origin:'pointer control',repeat:false},scope);
}

function report(message) {status=String(message);reportedErrors.push(status);byId('status').textContent=status;observeSoon();}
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
  session.correspondence.clear();
  invalidateSelection(session,reason);
  session.pageController?.abort();
  session.controller.abort();
  provenance='Effect retired';
  renderCandidates();
  session.closeFrame(reason);
  releaseRegion(session.open);releaseRegion(session.close);
  syncRegions();
  if(keepFocus&&position&&document.activeElement===surface)restoreRelativeSelection(position);
  note(reason+' · owned effects retired.');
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
    // Overall source generation for explicit Selection, separate from
    // native revision and each surviving run's placement generation.
    rangeIntent:0,
    boundaryIntent:{open:0,close:0},
    unit:'Word', // logical end policy for this activation
    // Real reader borrow and its lifetime are independent of native write authority.
    controller:new AbortController(),
    query:undefined,
    queryTerm:undefined,
    pageStatus:'unavailable',
    cabinet:undefined,
    coverage:'Empty query',
    total:0,
    nextCursor:undefined,previousCursor:undefined,
    nominationGeneration:0,presentationGeneration:0,
    pendingSelection:undefined,
    queryRefreshes:0, // cumulative effective query intents, including blank
    searchReads:0, // cumulative actual reader search invocations, including pages
    page:0, // zero-based index into detached matches
    pageGeneration:0, // increments for each requested page, including empty
    pagePending:false, // true until current admitted Cabinet delivery
    matches:[],
    nomination:undefined // current-page highlighted qualified Entity ID
  };
  session.lifetime=AbortSignal.any([session.controller.signal,occurrenceSignal]);
  try{session.reader=context.service(graphRead,session.lifetime);}catch{}
  if(!session.reader){
    releaseRegion(open);releaseRegion(close);session.controller.abort();
    recovery={key:key.repeat(2)};
    byId('recover').hidden=false;
    note('Admitted Cabinet reader unavailable · physical opener retained for recovery');
    return;
  }
  rememberCurrentAnchorImage(session,owner.experimentalHistory.experimentalContentIdentity);
  provenance='Initial owner content identity '+owner.experimentalHistory.experimentalContentIdentity;
  session.closeFrame=router.enter(scope,'completion',session);
  active=session;syncRegions();refreshCabinetQuery(session);renderCandidates();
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
  lastKeyDisposition='unclaimed';
  lastPhysicalKey=JSON.stringify({key:event.key,code:event.code,meta:event.metaKey,ctrl:event.ctrlKey,shift:event.shiftKey,repeat:event.repeat,trusted:event.isTrusted});
  const gesture=active&&eligible&&completionGesture(event);
  if(!gesture||router.route({gesture,repeat:event.repeat,origin:'keyboard'},scope)!=='consume')return false;
  lastKeyDisposition='claimed '+gesture;
  event.preventDefault();
  event.stopImmediatePropagation();
  return true;
}
function onKey(event) {
  if(event.defaultPrevented||event.isComposing||gateway.composing)return;
  if((event.metaKey||event.ctrlKey)&&!event.altKey&&!event.shiftKey&&event.key.toLowerCase()==='s'){
    event.preventDefault();void saveStoredDocument();return;
  }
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
  const admission={intent,session,oldToken:owner.experimentalHistory.experimentalContentIdentity,
    before:selectionHints(),oldStart:session?.open.unit,oldEnd:session?.close.unit};
  localAdmission=admission;
  return receipt=>{
    if(localAdmission===admission)localAdmission=undefined;
    if(receipt?.changed)nativeWriterCount++;
    if(!session||session!==active||!receipt?.changed)return;
    if(!admission.delta||receipt.revision!==admission.delta.revision||
        receipt.revision!==editor.revision||admission.newToken!==owner.experimentalHistory.experimentalContentIdentity){
      session.proven=false;retirePair('Unconfirmed local publication: capture authority withdrawn');return;
    }
    if(admission.invalid){
      session.proven=false;retirePair(admission.invalid);provenance=admission.invalid;return;
    }
    invalidateSelection(session,'native source revision changed');
    session.revision=receipt.revision;
    const map=session.correspondence;
    if(intent.kind==='replace'){
      const old=map.get(admission.oldToken);
      if(old&&old.sideIntent===session.rangeIntent)old.undoSide=admission.before;
      const p=currentPosition();
      // Native gateway installs its canonical post-edit selection. Restore
      // eligible relative side of original surviving region at that gap.
      if(p&&admission.before){
        const hint=admission.before.head;
        const side=resolveSide(p.head.unit,hint,p.head.side);
        installDirected({unit:p.anchor.unit,side},{unit:p.head.unit,side},false);
      }
      rememberCurrentAnchorImage(session,admission.newToken,{redoSide:selectionHints()});
      provenance='Verified local receipt '+receipt.revision+' / content '+admission.newToken;
    }else{
      // The projection plan was admitted as a pair and the exact owner receipt
      // has now confirmed it. An older hint belongs to its old overall intent;
      // keep native receipt selection when that presentation hint is stale.
      const state=map.get(admission.newToken);
      const hints=state?.sideIntent===session.rangeIntent?
        {undoSide:state.undoSide,redoSide:state.redoSide}:{};
      const hint=intent.kind==='undo'?hints.undoSide:hints.redoSide;
      const p=currentPosition();
      if(p&&hint&&receipt.selection){
        installDirected({unit:p.anchor.unit,side:resolveSide(p.anchor.unit,hint.anchor,p.anchor.side)},
          {unit:p.head.unit,side:resolveSide(p.head.unit,hint.head,p.head.side)},false);
      }
      rememberCurrentAnchorImage(session,admission.newToken,hints);
      provenance='Verified '+intent.kind+' / content '+admission.newToken+' · '+admission.replayProof;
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
/** Resolve one surviving run against the exact local native replay. A retained
 * content image qualifies only if both run identity and its own placement
 * intent survive. Otherwise a splice outside the gap or reaching its exact
 * cut edge translates unambiguously. Insertion at the gap requires proof of
 * the prior side, except ET-16's genuinely pre-effect exterior rule. */
function resolveReplayBoundary(session,boundary,context) {
  const {image,splice,predates,oldStart,oldEnd}=context;
  const run=session[boundary];
  const prior=image?.[boundary];
  if(prior?.id===run.id&&prior.intent===session.boundaryIntent[boundary])
    return {unit:prior.unit,proof:'retained '+boundary};
  const unit=run.unit,at=splice.unit,end=at+splice.removed.length;
  if(splice.removed.length){
    if(unit<=at||unit>=end)return {unit:translateBoundary(unit,splice,false),proof:'translated '+boundary};
    return;
  }
  if(unit!==at)return {unit:translateBoundary(unit,splice,false),proof:'translated '+boundary};
  if(predates&&oldStart<oldEnd){
    return {unit:at+(boundary==='open'?splice.inserted.length:0),proof:'pre-capture exterior '+boundary};
  }
}
/** Verify the two destinations jointly in the installed native revision.
 * Scalar conversion checks encoded boundaries, and the existing grapheme
 * oracle checks native logical boundaries on this explicit replay. No Cell
 * or geometry allocation and no validation scan of unrelated Blocks. */
function legalReplayPair(open,close) {
  if(!Number.isInteger(open)||!Number.isInteger(close)||open<0||open>close)return false;
  const text=editor.read();
  if(close>text.length)return false;
  try{editor.scalarAt(open);editor.scalarAt(close);}catch{return false;}
  const segments=graphemes.segment(text);
  return [open,close].every(gap=>gap===text.length||segments.containing(gap)?.index===gap);
}
/** Plan only the two live pair destinations from the admitted local native
 * publication. The native owner already installed its splice; refusal here
 * withdraws the presentation after receipt and cannot suppress native replay.
 * The independent label keeps its ordinary affinity. */
function prepareRegionRenewal(delta) {
  const session=active,admission=localAdmission,splice=delta.splice;
  if(!session)return;
  if(!admission||admission.session!==session||admission.intent.base!==delta.baseRevision){
    retirePair('Unproven local publication withdrew captured authority',false);return;
  }
  admission.delta=delta;admission.newToken=owner.experimentalHistory.experimentalContentIdentity;
  const {intent,oldStart,oldEnd}=admission;
  if(!splice){
    if(intent.kind==='undo'||intent.kind==='redo'){
      admission.replayProof='exact property-only native replay; current anchors unchanged';return;
    }
    admission.invalid='Native replacement had no attributable text splice';return;
  }
  if(intent.kind==='replace'&&(splice.unit!==intent.startUnit||
    splice.removed.length!==intent.endUnit-intent.startUnit||splice.inserted!==intent.text)){
    admission.invalid='Unmatched native splice; capture correspondence unresolved';return;
  }
  let open,close;
  if(intent.kind!=='replace'){
    // Actual HistoryJournal entry.after is the commit's final revision,
    // including a coalesced group. Undo leaves that token; Redo restores it.
    const entryAfter=intent.kind==='undo'?admission.oldToken:admission.newToken;
    const predates=Number.isSafeInteger(entryAfter)&&entryAfter<=session.activationRevision;
    const image=session.correspondence.get(admission.newToken);
    const context={image,splice,predates,oldStart,oldEnd};
    const left=resolveReplayBoundary(session,'open',context);
    const right=resolveReplayBoundary(session,'close',context);
    // Do not infer continuity for complete capture overlap unless both
    // surviving run images qualify. This decision stays at its prior gate.
    const completeOverlap=oldStart<oldEnd&&splice.removed.length>0&&
      splice.unit<=oldStart&&splice.unit+splice.removed.length>=oldEnd;
    if(!left||!right||(completeOverlap&&
        !(left.proof==='retained open'&&right.proof==='retained close'))||
        !legalReplayPair(left.unit,right.unit)){
      admission.invalid='Native '+intent.kind+' accepted; current range seam affiliation unresolved ('+
        (!left?'opening':!right?'closing':'pair')+')';
      return;
    }
    open=left.unit;close=right.unit;
    admission.replayProof=left.proof+' / '+right.proof;
  }else{
    const insertion=!splice.removed.length&&splice.inserted.length>0;
    const side=admission.before?.head;
    function sticksRight(region,defaultAffinity){
      if(insertion&&region.unit===splice.unit&&side?.unit===splice.unit){
        if(side.right.includes(region.id))return true;
        if(side.left.includes(region.id))return false;
      }
      return defaultAffinity;
    }
    open=translateBoundary(oldStart,splice,sticksRight(session.open,false));
    close=translateBoundary(oldEnd,splice,sticksRight(session.close,true));
    if(oldStart<oldEnd&&splice.removed.length&&
       splice.unit<=oldStart&&splice.unit+splice.removed.length>=oldEnd){
      admission.invalid='Complete-overlap edit: exact capture continuity requires authorial disposition';return;
    }
    if(open>close){
      admission.invalid='Native splice left unordered capture; correspondence unresolved';return;
    }
  }
  projection.experimentalPlaceOnNextSplice(new Map([[session.open,open],[session.close,close]]));
}
function drawAuthoredProperty() {
  const marks=editor.marks();
  if(!globalThis.CSS?.highlights)return;
  const parts=mark=>projection.nativeRangeParts(editor.unitAt(mark.start),editor.unitAt(mark.end));
  const ranges=marks.filter(mark=>mark.type!==editionProperties.entityReference).flatMap(parts);
  const references=marks.filter(mark=>mark.type===editionProperties.entityReference).flatMap(parts);
  CSS.highlights.set(highlightName,new Highlight(...ranges));
  CSS.highlights.set('native-reference',new Highlight(...references));
}
function observeSoon(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;observe();});}
/** The inspector intentionally reads the complete single small fixture on a
 * frame, independent of the writer's local patch path. It is not a production
 * per-keystroke cost claim. Geometry reads precede SVG/inspector writes.
 */
function observe(){
  if(!editor||owner?.closed||opening)return;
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
  byId('query-stats').textContent=(active?'Current query reads '+active.searchReads+' · query refreshes '+active.queryRefreshes+' · ':'')+
    'Actual Graph reads '+(graphRequests['knowledge-search']??0)+' search / '+(graphRequests['knowledge-references']??0)+' reference · '+(graphRequests['knowledge-write']??0)+' create/retry';
  byId('claim').textContent=lastClaim+' · last key '+lastKeyDisposition;
  byId('nomination').textContent=active?
    (active.pagePending?'pending':active.nomination??'none')+' · page generation '+active.pageGeneration:'—';
  byId('confirmation').textContent=selectionIntents.length+' authorial intents · '+completionReceipts.length+' changed completion · '+(selectionIntents.at(-1)?selectionIntents.at(-1).outcome:'none');
  byId('references').textContent=JSON.stringify(editor.marks().filter(mark=>mark.type===editionProperties.entityReference)
    .map(mark=>({range:[mark.start,mark.end],value:owner.semantics.property(mark.id)?.value})));
  byId('saved').textContent=saveCount+' acknowledged Save · '+owner.key;
  byId('event').textContent=lastEvent+' · '+lastPhysicalKey;byId('geometry').textContent=lastGeometry;
  byId('filtered').textContent=projection.substringData(0,projection.length())===canonical?'Matches native Text':'MISMATCH';
  byId('edits').textContent='Writer receipts '+nativeWriterCount+' · revision '+editor.revision+' · undo '+owner.experimentalHistory.canUndo+' · redo '+owner.experimentalHistory.canRedo+' · '+(owner.dirty?'dirty':'clean');
  byId('property').textContent=property?'#'+property.id+' '+property.type+' = '+JSON.stringify(property.value)+' · ['+mark.start+', '+mark.end+')':'none';
  const scalar=p?editor.scalarAt(p.head.unit):undefined;
  const cell=scalar!==undefined&&scalar<cells.length?cells.at(scalar):undefined;
  byId('native-cell').textContent=cell?JSON.stringify(cell.scalar)+' · index '+scalar+' · default false':'none at caret';
  byId('status').textContent=status;
  byId('undo').disabled=!owner.experimentalHistory.canUndo;byId('redo').disabled=!owner.experimentalHistory.canRedo;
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
/** Attribute only the selected synchronous checked authorial dispatch to its
 * exact native publication. Ordinary local typing/replay takes V's receipt
 * observer. Any unrelated publication still withdraws the live effect. */
function receiveNativeDelta(delta) {
  const installation=completionInstall;
  if(installation&&active===installation.action.session&&delta.baseRevision===installation.action.revision&&
      delta.target.owner===installation.action.target.owner&&delta.target.id===installation.action.target.id){
    const expected=installation.replacement;
    const matchingSplice=expected===undefined?!delta.splice:
      delta.splice?.unit===installation.action.startUnit&&delta.splice.removed===installation.action.wording&&delta.splice.inserted===expected;
    const created=delta.properties.some(change=>change.kind==='created'&&change.after.type===editionProperties.entityReference);
    if(matchingSplice&&created)installation.delta=delta;
    // The actual projection always receives the installed native splice.
    // Do not treat the owned completion as an ordinary capture rebase.
    gateway.apply(delta);
    lastDelta={revision:delta.revision,splice:delta.splice,properties:delta.properties};
    observeSoon();
    return;
  }
  prepareRegionRenewal(delta);
  gateway.apply(delta);
  lastDelta={revision:delta.revision,splice:delta.splice,properties:delta.properties};
  note(delta.splice?'Native writer revision '+delta.revision+' published.':'Native Property revision '+delta.revision+' published.');
}
/** Release only the current mounted occurrence and its delivered client.
 * No automatic Save or destructive reset. A clean close/reopen is explicitly
 * requested by the author through the stored file's existing binding. */
async function openStoredDocument() {
  if(opening||saving)return;
  if(client?.lease.dirty){note('Save the current Document before reopening its stored binding.');return;}
  opening=true;
  try {
    if(client){
      if(active)retirePair('Occurrence reopened',false);
      occurrenceController.abort();
      unregister?.();unsubscribe?.();gateway.dispose();cells.dispose();projection.dispose();
      client.release(false);client=undefined;
    }
    markerCells.clear();markerRegions.clear();surface.replaceChildren();
    pending=recovery=label=active=selectedMarker=undefined;
    lastDelta=undefined;lastEvent='—';localAdmission=drag=undefined;provenance='No live effect';
    byId('recover').hidden=true;
    client=await documents.acquire({grant:context.grant,request:{key:filename,fresh:true},
      present(){throw Error('This experimental participant mounts its own single Text occurrence');}});
    owner=client.lease;
    const mountedController=new AbortController();
    occurrenceController=mountedController;
    owner.onClose(()=>mountedController.abort());
    occurrenceSignal=AbortSignal.any([occurrenceController.signal,context.signal,resources.knowledgeActivation.signal,transport.signal]);
    editor=owner.editor(owner.first);cells=materialiseCells(editor);
    projection=createTextProjection(surface,editor.read());
    const initialMark=editor.marks().find(mark=>mark.type===editionProperties.bold);
    if(initialMark)projection.setRunStyle('authored-bold',editor.unitAt(initialMark.start),editor.unitAt(initialMark.end),{fontWeight:'bold'});
    gateway=bindNativeEditingGateway(surface,projection,editor,report,observeSoon,{experimentalAdmission:beginLocalAdmission});
    router=inputGateway();scope={};
    unregister=router.register('completion',(packet,session)=>{
      if(session!==active||!session.proven||session.revision!==editor.revision||session.lifetime.aborted)return 'delegate';
      if(packet.gesture==='boundary-delete'&&((packet.target===session.open&&packet.direction<0)||
         (packet.target===session.close&&packet.direction>0))){
        retirePair('Admitted outward deletion dismissed '+session.kind);
        return 'consume';
      }
      if(packet.gesture==='boundary-delete')return 'delegate';
      return handleCompletionGesture(packet,session);
    });
    unsubscribe=editor.subscribe(receiveNativeDelta,()=>mountedController.abort(),report);
    occurrenceSignal.addEventListener('abort',()=>{if(active)retirePair('Source occurrence withdrawn',false);},{once:true});
    if(byId('label').checked)label=createRegion('label','¹',Math.min(11,projection.length()),2,'after',undefined);
    syncRegions();renderCandidates();setPosition(editor.unitAt(editor.length));
    note('Opened actual stored native Document · '+owner.key+' · lease '+owner.epoch);
  }catch(error){report(error.message??error);}
  finally{opening=false;observeSoon();}
}
/** Invoke the actual resource client's explicit native Save. Acknowledgement
 * records the captured binding; no authorial completion calls this function. */
async function saveStoredDocument() {
  if(!client||opening||saving)return;
  if(pending&&!flushPending())return;
  saving=true;
  try{await documents.save(client);saveCount++;note('Acknowledged Save · '+owner.key);}
  catch(error){note('Save refused · '+String(error.message??error));}
  finally{saving=false;observeSoon();}
}
/** Compose only the experimental participant in the existing local host.
 * Authentication, Cabinet activation, Graph Reader role, native lease
 * acquisition and file persistence retain the normal service boundaries. */
async function startInlineEnvironment() {
  const desktopTransport=await connectDesktop();
  transport={...desktopTransport,call(op,body,signal){
    if(op.startsWith('knowledge-'))graphRequests[op]=(graphRequests[op]??0)+1;
    return desktopTransport.call(op,body,signal);
  }};
  resources=createResourceService(transport,mediaServices());
  const gatewayDefinition=createDocumentGateway(resources.participants);
  host=createApplicationHost({authorityManagedServices:[gatewayDefinition.authorityAdapter]});
  resources.bindHost(host.authenticate);
  const choices=await transport.call('choices');
  if(choices.length!==1||choices[0].kind!=='cabinet')throw Error('Expected one disposable Cabinet');
  resources.use(await resources.prepare(choices[0].id,'open'));
  host.register(gatewayDefinition);
  // Read the actual host-issued participation from the seeded disposable
  // Profile. The Graph Gateway alone borrows this token. No Actor value
  // in a browser patch, no broad writer grant, no user Cabinet.
  const identity=await transport.call('identity-read');
  if(!identity.profileId||!identity.participation)throw Error('Disposable declared Profile unavailable');
  const activation=resources.knowledgeActivation;
  const definition='experiment/inline-scry-ii';
  const sameCabinet=()=>resources.knowledgeActivation?.signal===activation.signal&&!activation.signal.aborted;
  host.register(createGraphGateway(transport,()=>resources.knowledgeActivation,()=>{
    if(!sameCabinet())throw Error('Disposable Cabinet activation retired');
    return identity.participation;
  },(grant,role)=>sameCabinet()&&role==='entity-creator'&&host.authenticate(grant)?.definition===definition));
  host.register({key:definition,title:'Inline Scry II',start(ctx){context=ctx;return {};}});
  await host.startServices();await host.launch(definition);
  documents=requireDocumentGateway(context);
  await openStoredDocument();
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
document.addEventListener('focusin',event=>{
  if(active?.pendingSelection&&event.target!==surface&&!byId('candidates').contains(event.target)&&!byId('creation-recovery').contains(event.target))
    invalidateSelection(active,'input context changed');
});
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
for(const id of ['end','start','undo','redo','retire','reset','recover','save'])byId(id).addEventListener('pointerdown',event=>event.preventDefault());
byId('reset').onclick=()=>void openStoredDocument();
byId('save').onclick=()=>void saveStoredDocument();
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
for(const id of ['retry-creation','abandon-creation','dismiss-creation'])
  byId(id).addEventListener('pointerdown',event=>event.preventDefault());
byId('retry-creation').onclick=()=>void retryCreation();
byId('abandon-creation').onclick=()=>{
  const state=receiptState();
  if(state?.phase==='unconfirmed'&&confirm('Abandon retry? The original operation may already have committed.'))
    creationRecovery.abandon(state);
};
byId('dismiss-creation').onclick=()=>{
  const state=receiptState();
  if(state?.phase==='confirmed'){
    creationRecovery.dismissReceipt(state);
    if(active?.pageStatus==='obsolete'){requestCabinetPage(active,0,undefined);renderCandidates();}
  }
};
window.inlineScryII={
  get ready(){return !!editor&&!opening&&!owner.closed;},
  setPosition,setSelection,
  snapshot(){
    const p=currentPosition(),mark=editor.marks()[0];
    return {owner:owner.owner,epoch:owner.epoch,block:editor.target.id,stored:owner.stored,saveCount,graphRequests:{...graphRequests},creationRecovery:receiptObservation(receiptState()),completionReceipts:[...completionReceipts],properties:editor.marks().map(mark=>({mark,property:owner.semantics.property(mark.id)})),text:editor.read(),projected:projection.substringData(0,projection.length()),
      revision:editor.revision,dirty:owner.dirty,undo:owner.experimentalHistory.canUndo,redo:owner.experimentalHistory.canRedo,
      property:mark&&owner.semantics.property(mark.id),selection:p,
      rawSelection:{node:document.getSelection()?.focusNode?.nodeName,offset:document.getSelection()?.focusOffset},
      active:active?{kind:active.kind,start:active.open.unit,end:active.close.unit,phrase:active.phrase,phraseReads:active.phraseReads,phraseChanges:active.phraseChanges,proven:active.proven,correspondence:active.correspondence.size,unit:active.unit,rangeIntent:active.rangeIntent,boundaryIntent:{...active.boundaryIntent},
        activationRevision:active.activationRevision,query:active.query,queryTerm:active.queryTerm,pageStatus:active.pageStatus,searchReads:active.searchReads,
        queryRefreshes:active.queryRefreshes,page:active.page,pageGeneration:active.pageGeneration,pagePending:active.pagePending,nomination:active.nomination,nominationGeneration:active.nominationGeneration,pendingSelection:!!active.pendingSelection,
        matches:active.matches.map(row=>({id:row.id,name:row.name,description:row.description,target:row.target,type:row.type})),total:active.total,cabinet:active.cabinet}:null,
      lastClaim,lastPhysicalKey,lastKeyDisposition,selectionIntents:[...selectionIntents],nativeWriterCount,
      contentIdentity:owner.experimentalHistory.experimentalContentIdentity,provenance,
      regions:mountedRegions().map(region=>({id:region.id,unit:region.unit,kind:region.kind,selected:region.node.classList.contains('whole-selected'),cells:region.cells.map(c=>({id:c.id,ephemeral:c.isEphemeral,canonicalIndex:Object.hasOwn(c,'canonicalIndex'),connected:c.node.isConnected}))})),
      label:label?.id,retiredIds:[...retiredIds],pending:pending?.key,recovery:recovery?.key,
      lastDelta,status,lastEvent,lastGeometry,errors:[...reportedErrors],
      highlightRanges:CSS.highlights?.get(highlightName)?.size,
      cursor:markerCells.size?getComputedStyle(markerCells.values().next().value.node).cursor:null};
  }
};
void startInlineEnvironment().catch(error=>report(error.message??error));
