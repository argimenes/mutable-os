/** The stored Spread owns one optional References drawer. Native handles
 * expire with its lease. Knowledge supplies display names only.
 * Glossary. [Property](../../../ontology/glossary.md#term-property) counts
 * once per target. [Segment](../../../ontology/glossary.md#term-segment)
 * uses half-open [scalar gaps](../../../ontology/glossary.md#term-text-gap)
 * from its own Block start, independently of page and zoom. */
import { installDistribution } from './folio-distribution.mjs';
import { walkOwnedEditionBlocks } from '@metamorphosis/chrysalis-i1/edition';
import { entityReferenceKey,entityReferenceFromKey } from '../../media/knowledge-reference.mjs';
import { readQualification } from '../../media/entity-qualification.mjs';
import { action,el,input,observeKnowledgeCommits,report } from '../ui.mjs';
import { classifyReference,demandReferences,revealGuard } from './folio-inventory.mjs';
import { observeReference,decideReference } from './reference-decisions.mjs';

/** Mount only a disclosure button until a reader asks. An ink click supplies
 * actual covering Segment handles. Never choose between overlapping targets. */
export function installReferences(reading,paper,life) {
  const drawer=el('aside','folio-references');
  drawer.setAttribute('aria-label','Live References');
  drawer.hidden=true;
  paper.spread.append(drawer);
  let demand;
  const toggle=action('References',()=>demand ? close() : open([]));
  toggle.setAttribute('aria-expanded','false');
  paper.bar.append(toggle);
  function close() {
    demand?.abort();
    demand=undefined;
    drawer.hidden=true;
    drawer.replaceChildren();
    paper.spread.classList.remove('has-references');
    toggle.setAttribute('aria-expanded','false');
    if (!life.aborted) toggle.focus();
  }
  async function open(segments) {
    if (!reading.current() || life.aborted) return;
    if (demand) return;
    demand=new AbortController();
    const {signal}=demand;
    paper.spread.classList.add('has-references');
    drawer.hidden=false;
    toggle.setAttribute('aria-expanded','true');
    drawer.replaceChildren(el('p','','Reading live references…'),action('Close',close));
    let reader,cabinet;
    try {
      reader=reading.reader(signal);
      reader.lifetime?.addEventListener('abort',close,{signal,once:true});
      cabinet=await reader.referenceCabinet(signal);
    } catch { /* Keep native, individually identified assertions inspectable. */ }
    if (signal.aborted || !reading.current()) return;
    try {
      mountInventory({reading,paper,drawer,close,signal,reader,cabinet},segments);
    } catch (error) {
      close();
      throw error;
    }
  }
  paper.sheet.addEventListener('click',event=>{
    const ink=event.target.closest('.folio-entity[data-segments]');
    if (!ink || !document.getSelection()?.isCollapsed) return;
    const parts=ink.dataset.segments.split(',').map(Number);
    if (demand && !drawer.hidden && drawer.activate) drawer.activate(parts);
    else void open(parts).catch(report);
  },{signal:life});
  life.addEventListener('abort',close,{once:true});
  return close;
}

/** Borrow the logical directory once per demand and again on structural
 * changes. No wording or physical coordinate is retained in the directory. */
function mountInventory(session,initial) {
  const {reading,paper,drawer,close,signal,reader,cabinet}=session;
  const {lease}=reading;
  const order=new Map();
  function readLogicalTextTree() {
    const text=[],parents=[];
    order.clear();
    for (const item of walkOwnedEditionBlocks(lease,reading.registry,lease.root)) {
      if (item.text) {order.set(item.ref.id,text.length);text.push(item.ref);}
      if (item.parent) parents.push(item.ref);
    }
    return {text,parents};
  }
  let distribution;
  const groups=demandReferences({lease,readLogicalTextTree,
    onPlacementDelta:delta=>distribution?.changed(delta)},patch,cabinet,signal);
  distribution=installDistribution(session,groups);
  // Each row holds one qualified key, display label and distinct counts.
  // The pending Map replaces earlier name requests for the same target.
  const rows=new Map(),pending=new Map(),byButton=new WeakMap();
  const list=el('div','folio-targets'),detail=el('div','folio-focus'),status=el('small');
  const search=input('Filter entities'),mode=el('select');
  mode.setAttribute('aria-label','Reference qualification');
  for (const kind of ['Nominated','Undecided','All']) mode.add(new Option(kind,kind.toUpperCase()));
  const name=action('Name ↑',()=>sortBy('name')),mentions=action('Mentions',()=>sortBy('count'));
  const clear=action('Clear focus',()=>focus());
  drawer.replaceChildren(el('h3','','References'),action('Close',close),search,mode,name,mentions,
    clear,el('small','','Live Document · Mentions count nominated Properties'),status,distribution.controls,list,detail);
  detail.setAttribute('aria-live','polite');
  let sort='name',direction=1,visible=0,resolving=false;
  // Chosen key and Property handle survive page turns. A separate intent
  // invalidates a delayed measurement even if focus returns to the same row.
  let selected,active,intent,releasePreview;
  // At most one pending detail refresh after a revision. Header delivery
  // already replaces affected rows. Other edits retire old range witnesses
  // without rereading unrelated targets or restarting the inventory.
  let displayedRevision;
  const stopRevision=lease.subscribeOwner('revision',()=>{
    distribution.revision();
    if (!selected) return;
    queueMicrotask(()=>{
      if (signal.aborted || !selected || !reading.current() || displayedRevision===lease.revision) return;
      withdraw();
      detail.replaceChildren(action('Refresh focused reference',()=>showFocus()));
    });
  },close,close);
  function withdraw() {
    intent=undefined;
    releasePreview?.();
    releasePreview=undefined;
  }
  signal.addEventListener('abort',()=>{
    withdraw();
    stopRevision();
    delete drawer.activate;
    drawer.onkeydown=null;
    pending.clear();
  },{once:true});
  function compare(a,b) {
    const byName=a.label.localeCompare(b.label);
    return direction*(sort==='name'?byName:a.count-b.count) || byName || (a.key<b.key?-1:a.key>b.key?1:0);
  }
  function sortBy(field) {
    direction=field===sort?-direction:field==='name'?1:-1;
    sort=field;
    const arrow=direction===1?' ↑':' ↓';
    name.textContent='Name'+(field==='name'?arrow:'');
    mentions.textContent='Mentions'+(field==='count'?arrow:'');
    for (const row of [...rows.values()].sort(compare)) list.append(row.button);
  }
  function describeCoverage() {
    status.textContent=(!cabinet?'Names unavailable · ':'')+
      (!rows.size?'No linked references':!visible?'No matches':visible+' of '+rows.size+' targets or unresolved assertions');
  }
  function filter(row) {
    const eligible=mode.value==='ALL'||(mode.value==='NOMINATED'?row.count:row.undecided)>0;
    const show=eligible && (row.label+' '+row.identity).toLowerCase().includes(search.value.trim().toLowerCase());
    visible+=Number(show)-Number(!row.button.hidden);
    row.button.hidden=!show;
  }
  search.oninput=mode.onchange=()=>{
    for (const row of rows.values()) filter(row);
    describeCoverage();
    showFocus();
  };
  /** Move only the affected row. Binary insertion reads sibling keys, never
   * their Properties or DOM layout. Preserve keyboard focus during reordering. */
  function renderRow(row) {
    const {button,label,count,undecided,invalid,identity}=row;
    button.replaceChildren(el('strong','',label),el('small','',count+(count===1?' Mention · ':' Mentions · ')+undecided+' undecided'+
      (invalid?' · '+invalid+' invalid':'')),el('small','',identity));
    const restore=document.activeElement===button;
    button.remove();
    let lo=0,hi=list.childElementCount;
    while (lo<hi) {
      const mid=Math.floor((lo+hi)/2);
      if (compare(byButton.get(list.children[mid]),row)<0) lo=mid+1;
      else hi=mid;
    }
    list.insertBefore(button,list.children[lo]??null);
    filter(row);
    if (restore && !button.hidden) button.focus({preventScroll:true});
  }
  /** As in the Scry inspector, limit a request to 32 observed targets.
   * This is a scheduling choice. A superseded row cannot receive a name. */
  async function resolveNames() {
    if (resolving || !pending.size) return;
    resolving=true;
    try {
      while (pending.size && !signal.aborted && reading.current()) {
        const batch=[];
        for (const row of pending.values()) {
          pending.delete(row.key);
          batch.push(row);
          if (batch.length===32) break;
        }
        let results=[];
        try {results=await reader.resolveReferences(batch.map(row=>row.target),signal,{evidence:'observed'});}
        catch { /* Unknown names retain their exact qualified identities. */ }
        if (signal.aborted || !reading.current()) return;
        const labels=new Map();
        for (const {record} of results??[]) if (record && !record.deleted)
          labels.set(entityReferenceKey(record.target),record.name);
        for (const row of batch) {
          if (rows.get(row.key)!==row || pending.has(row.key)) continue;
          row.label=labels.get(row.key)||'Entity unavailable';
          renderRow(row);
          if (row.key===selected) showFocus();
        }
        describeCoverage();
      }
    } finally {resolving=false;}
  }
  /** Recount only affected groups, once per Property irrespective of parts.
   * Unqualified lexical values have no ordinary Entity to count against. */
  function patch(keys) {
    for (const key of keys) {
      const members=groups.get(key);
      let row=rows.get(key);
      if (!members) {
        if (row && !row.button.hidden) visible--;
        row?.button.remove();
        rows.delete(key);
        pending.delete(key);
        continue;
      }
      if (!row) {
        const target=key.startsWith('\0')?entityReferenceFromKey(key):undefined;
        const local=target && target.cabinet===cabinet;
        const button=action('',()=>focus(key));
        button.hidden=true;
        row={key,target,cabinet,button,label:local?'Reading name…':target?'Entity unavailable':'Unresolved reference',
          identity:target?target.cabinet+' / '+target.id:JSON.stringify(lease.semantics.property(members.keys().next().value).value)};
        if (local) pending.set(key,row);
        rows.set(key,row);
        byButton.set(button,row);
      }
      // Version only membership changes. Name resolution and local sort
      // can move the row without changing a single page set.
      row.membership={};
      row.count=row.undecided=row.invalid=0;
      for (const id of members.keys()) {
        const {nomination}=readQualification(lease.semantics.property(id));
        if (nomination==='NOMINATED' && row.target) row.count++;
        if (nomination==='UNDECIDED') row.undecided++;
        if (nomination==='INVALID') row.invalid++;
      }
      renderRow(row);
    }
    describeCoverage();
    if (keys.includes(selected)) showFocus();
    void resolveNames();
  }
  function focus(key,id) {
    rows.get(selected)?.button.removeAttribute('aria-pressed');
    selected=key;
    active=id;
    rows.get(key)?.button.setAttribute('aria-pressed','true');
    showFocus();
  }
  const firstGap=part=>part.anchor.start??part.anchor.at;
  const compareParts=(a,b)=>(order.get(a.block)??Infinity)-(order.get(b.block)??Infinity) ||
    firstGap(a)-firstGap(b);
  /** Resolve current native parts only for the focused target, including
   * unplaced assertions. Never use frame order to break native ties. */
  function showFocus(navigate=false) {
    withdraw();
    displayedRevision=lease.revision;
    detail.replaceChildren();
    const row=rows.get(selected);
    clear.disabled=!row;
    distribution.focus(row?.target && row.count && !row.button.hidden &&
      mode.value!=='UNDECIDED'?row:undefined);
    if (!row) {selected=active=undefined;return;}
    if (row.button.hidden) {detail.textContent='Focus hidden by filter';return;}
    const items=[];
    for (const id of groups.get(selected).keys()) {
      const property=lease.semantics.property(id);
      const qualification=readQualification(property);
      if (mode.value!=='ALL' && qualification.nomination!==mode.value) continue;
      const parts=[...property.segments].sort(compareParts);
      if (parts.length) items.push({id,parts,authored:lease.semantics.authoredId(id),...qualification});
    }
    items.sort((a,b)=>compareParts(a.parts[0],b.parts[0])||a.authored.localeCompare(b.authored));
    const index=Math.max(0,items.findIndex(item=>item.id===active));
    const item=items[index];
    if (!item) return;
    active=item.id;
    function cycle(step) {
      active=items[(index+step+items.length)%items.length].id;
      showFocus(true);
    }
    detail.append(el('strong','',row.label+' · '+(index+1)+' of '+items.length),
      action('Previous',()=>cycle(-1)),action('Next',()=>cycle(1)),
      el('small','',item.authored+' · '+item.nomination+' · '+(item.certainty??(item.nomination==='INVALID'?'invalid':'unassessed'))));
    const context=el('div');
    const choose=el('select');
    choose.setAttribute('aria-label','Reference part');
    if (item.parts.length>1) {
      choose.add(new Option('Choose part',''));
      for (const [i,part] of item.parts.entries())
        choose.add(new Option('Part '+(i+1)+' · Segment '+part.id,String(i)));
      detail.append(choose);
      choose.onchange=()=>showPart(choose.value===''?undefined:item.parts[Number(choose.value)],false);
    }
    detail.append(context);
    showPart(item.parts.length===1?item.parts[0]:undefined,navigate);
    /** Issue one cancellable part preview. For a single positive range
     * the lease also supplies a whole-Property witness for confirmation. */
    function showPart(part,travel) {
      withdraw();
      context.replaceChildren();
      const ticket=intent={};
      const current=revealGuard(lease,signal,()=>{
        if (intent!==ticket || !reading.current() || !groups.get(row.key)?.has(item.id)) return false;
        const property=lease.semantics.property(item.id);
        if (!property || lease.semantics.authoredId(item.id)!==item.authored ||
            row.key!==classifyReference(property,cabinet).key) return false;
        return property.segments.some(segment=>segment.id===part.id && segment.block===part.block &&
          segment.anchor.kind==='range' && segment.anchor.start===part.anchor.start && segment.anchor.end===part.anchor.end);
      });
      if (!part) {
        releasePreview=paper.preview(items.flatMap(candidate=>candidate.parts));
        context.textContent='Multiple Segments · choose a part to reveal. Whole removal unavailable.';
        return;
      }
      const {block,anchor}=part;
      const {start,end}=anchor;
      const ref={owner:lease.owner,id:block};
      context.append(el('small','',ref.owner+' / '+block+' · Segment '+part.id+' · '+(anchor.kind==='range'?start+'–'+end:'point '+anchor.at)));
      if (anchor.kind!=='range'||!order.has(block)||!(start<end)) {
        context.append('Location unavailable');
        return;
      }
      const wording=lease.editor(ref).readRange(start,end);
      context.append(el('q','',wording));
      const pieces=paper.pieces(part);
      const notice=el('small');
      function reveal(piece) {
        if (!current()) {notice.textContent='Changed · focus again';return;}
        releasePreview?.();
        releasePreview=paper.reveal(piece,current,notice);
      }
      for (const piece of pieces) context.append(action('Reveal · p. '+piece.page,()=>reveal(piece)));
      if (!pieces.length) notice.textContent='No current placement';
      context.append(notice);
      if (item.parts.length===1 && paper.canEdit(ref)) {
        const capture={lease,block,epoch:lease.epoch,revision:lease.revision,current,
          passage:{start,end,wording},canEdit:()=>paper.canEdit(ref)};
        const proof=observeReference(capture,item.id,cabinet);
        if (proof.whole) context.append(action('Remove reference',()=>{
          if (!current()) throw Error('Focus changed. Inspect again.');
          context.replaceChildren(el('q','',wording),el('small','',row.identity+' · '+ref.owner+' / '+block+
            ' · '+start+'–'+end+' · this Property only'),
            action('Confirm removal',()=>decideReference(capture,proof,'reject',{signal,current})),
            action('Cancel',()=>showFocus()));
        }));
      }
      if (travel && pieces.length) reveal(pieces[0]);
      else releasePreview=paper.preview(items.flatMap(candidate=>candidate.parts));
    }
  }
  drawer.activate=parts=>{
    const hits=new Map();
    for (const segment of parts) {
      const header=lease.semantics.segment(segment)?.header;
      if (!header) continue;
      const key=classifyReference(header,cabinet).key;
      if (groups.get(key)?.has(header.id)) hits.set(header.id,key);
    }
    if (!hits.size) return;
    mode.value='NOMINATED';
    search.value='';
    search.oninput();
    focus();
    if (hits.size===1) {
      const [[id,key]]=hits;
      focus(key,id);
    } else for (const [id,key] of hits)
      detail.append(action(rows.get(key).label+' · '+lease.semantics.authoredId(id),()=>focus(key,id)));
  };
  drawer.onkeydown=event=>{
    if (event.key!=='Escape') return;
    event.stopPropagation();
    if (selected || detail.childElementCount) focus();
    else close();
  };
  if (cabinet) observeKnowledgeCommits(reader,event=>{
    const row=rows.get(entityReferenceKey(event.target??event.id,cabinet));
    if (event.kind==='entities' && row) {pending.set(row.key,row);void resolveNames();}
  },signal);
  patch([...groups.keys()]);
  drawer.activate(initial);
  search.focus();
}
