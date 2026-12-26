/** Borrow the open drawer's current qualified target. Only explicit demand
 * projects its nominated handles. Alternative inspection stays in References.
 * Glossary. [Frame](../../../ontology/glossary.md#term-layout-frame) presents
 * native material. [Property](../../../ontology/glossary.md#term-property)
 * counts once per page irrespective of physical intersections. */
import { action,el } from '../ui.mjs';
import { projectMentions } from './folio-projection.mjs';
import { observeThreads } from './folio-threads.mjs';
import { readQualification } from '../../media/entity-qualification.mjs';

/** Draw placement proportions in the page's own units. These deliberately
 * approximate marks are part of a page button, never a native hit test. */
function diagram(page,hits) {
  const miniature=el('span','folio-diagram');
  miniature.setAttribute('aria-hidden','true');
  miniature.style.aspectRatio=page.width+' / '+page.height;
  const highlighted=new Set(hits?.pieces.map(piece=>piece.frame));
  for (const frame of page.frames) {
    const box=el('i',highlighted.has(frame.id)?'mentioned':'');
    Object.assign(box.style,{left:100*frame.x/page.width+'%',top:100*frame.y/page.height+'%',
      width:100*frame.width/page.width+'%',height:100*frame.height/page.height+'%'});
    miniature.append(box);
  }
  return miniature;
}

/** Maintain one optional page presentation plus independent Spotlight and
 * Thread switches for this drawer. Closing loses all presentation choices. */
export function installDistribution(session,groups) {
  const {reading,paper,signal}=session;
  const controls=el('div','folio-distribution'),summary=el('small'),choices=el('div'),feedback=el('small');
  const buttons=new Map();
  // Current focused row, membership version and shared set projection.
  let row,version,projection,stopThreads,view;
  // The optional observer is reusable only for these exact pieces and page.
  let connectedPieces,connectedPage;
  // Filter affects page choices alone. Dimming and curves have separate demand.
  let filtered=false,spotlight=false,threads=false;
  // Keep only affected mounted frames so turning off never scans the sheet.
  const dimmed=new Set();
  function clearDimming() {
    for (const node of dimmed) node.classList.remove('folio-dim');
    dimmed.clear();
  }
  const active=()=>!!view || spotlight || threads;
  const live=()=>!signal.aborted && reading.current() && row && !row.button.hidden;
  for (const label of ['Spine','Minimap','Gallery','With mentions','Spotlight','Threads']) {
    const button=action(label,()=>toggle(label));
    buttons.set(label,button);
    controls.append(button);
  }
  feedback.setAttribute('role','status');
  controls.append(summary,feedback,choices);
  function toggle(label) {
    if (!live()) return;
    if (label==='Threads') threads=!threads;
    else if (label==='Spotlight') spotlight=!spotlight;
    else if (label==='With mentions') {
      filtered=!filtered;
      if (!view) view='Gallery';
    } else {
      view=view===label?undefined:label;
      if (!view) filtered=false;
    }
    render();
  }
  /** Menu changes share the same projection. Only an affected header,
   * placement, or different focused target requires new native reads. */
  function readProjection() {
    const items=[];
    for (const id of groups.get(row.key).keys()) {
      const property=reading.lease.semantics.property(id);
      const {nomination}=readQualification(property);
      if (nomination==='NOMINATED') items.push({id,nomination,parts:property.segments,
        authored:reading.lease.semantics.authoredId(id)});
    }
    return projectMentions(items,paper.pieces);
  }
  function releaseThreads() {
    stopThreads?.();
    stopThreads=connectedPieces=connectedPage=undefined;
    feedback.textContent='';
  }
  /** Retire old page bindings synchronously. Page-only navigation uses
   * the same turn operation as the Leaf. Exact reveals remain in B2. */
  function presentPage() {
    const hits=projection?.pages.get(paper.number());
    clearDimming();
    if (spotlight && projection && !projection.unplaced) {
      const lit=new Set(hits?.pieces.map(piece=>piece.frame));
      for (const node of paper.sheet.querySelectorAll('[data-passage]')) if (!lit.has(node.dataset.frame)) {
        node.classList.add('folio-dim');
        dimmed.add(node);
      }
    }
    for (const button of choices.querySelectorAll('button'))
      button.setAttribute('aria-current',Number(button.dataset.page)===paper.number()?'page':'false');
    // Switching diagrams can move a row without invalidating its paper.
    if (threads && stopThreads && hits?.pieces===connectedPieces &&
        paper.generation().signal===connectedPage) return;
    releaseThreads();
    if (!threads || !live()) return;
    if (!hits) {feedback.textContent='No current mounted destination. Use Reveal.';return;}
    connectedPage=paper.generation().signal;
    connectedPieces=hits.pieces;
    stopThreads=observeThreads({reading,paper,row,feedback},hits.pieces);
  }
  /** Supply textual counts even where the diagram or a connector cannot
   * be shown. With incomplete placement retain all uncertain page choices. */
  function render() {
    const usable=!!live();
    if (!usable) {view=undefined;filtered=spotlight=threads=false;}
    for (const [label,button] of buttons) {
      button.disabled=!usable;
      button.setAttribute('aria-pressed',String(label===view || label==='With mentions'&&filtered ||
        label==='Spotlight'&&spotlight || label==='Threads'&&threads));
    }
    choices.replaceChildren();
    if (!active()) {
      projection=undefined;
      summary.textContent=usable?'Ordinary Mentions only':'Focus a nominated Entity for page views and Threads.';
      presentPage();
      return;
    }
    projection??=readProjection();
    const {pages,unplaced,documentCount}=projection;
    summary.textContent=documentCount+' nominated in Document'+(unplaced?' · Incomplete placement · '+unplaced+
      (unplaced===1?' part unavailable.':' parts unavailable.')+' Counts show known hits. Uncertain pages retained. Spotlight withheld.':'')+
      (view==='Minimap'||view==='Gallery'?' · Approximate frames. Page navigation only.':'');
    choices.className='folio-pages '+(view??'');
    if (view) {
      const snapshot=projection;
      for (const [i,page] of paper.pages().entries()) {
        const number=i+1,hits=pages.get(number);
        if (filtered && !hits && !unplaced) continue;
        const count=hits?.properties.size??0;
        const label='Page '+number+' · '+(unplaced?(count?count+' known':'unknown'):count+(count===1?' Mention':' Mentions'));
        const button=action(label,()=>{
          if (live() && projection===snapshot && choices.contains(button)) paper.go(number);
        });
        button.dataset.page=String(number);
        if (view==='Spine') {
          const bar=el('span','folio-density');
          bar.style.width=(100*count/Math.max(1,documentCount))+'%';
          button.append(bar);
        } else button.prepend(diagram(page,hits));
        choices.append(button);
      }
    }
    presentPage();
  }
  // The spread announces a remount after rebuilding its own mapped runs.
  // While off, page turns and style changes perform no projection work.
  paper.onPage=()=>{if (active()) presentPage();};
  signal.addEventListener('abort',()=>{
    delete paper.onPage;
    releaseThreads();
    clearDimming();
    projection=row=undefined;
  },{once:true});
  render();
  return {controls,
    focus(next) {
      if (row===next && version===next?.membership) return;
      row=next;
      version=next?.membership;
      projection=undefined;
      render();
    },
    /** Text rebasing can move a cut without changing any header. */
    changed(delta) {
      if (!projection?.blocks.has(delta.target.id)) return;
      if (delta.splice || delta.splices?.length || delta.properties.some(c=>c.kind==='reanchored' && projection.segments.has(c.after.segment))) {
        projection=undefined;
        render();
      }
    },
    revision() {
      if (!threads) return;
      releaseThreads();
      queueMicrotask(()=>{if (!signal.aborted && threads) presentPage();});
    },
  };
}
