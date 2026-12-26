/** Project one drawer row to the visible parts of this mounted paper.
 * Glossary. [Viewport](../../../ontology/glossary.md#term-viewport) coordinates
 * are CSS pixels. [Frame](../../../ontology/glossary.md#term-layout-frame)
 * rectangles retain scaled pixel offsets from that mounted frame only.
 * [Segment](../../../ontology/glossary.md#term-segment) is an identified
 * constituent, independent of line wrapping and temporary path geometry. */
import { entityReferenceKey } from '../../media/knowledge-reference.mjs';
import { isNominated } from '../../media/entity-qualification.mjs';
import { clipRect,fragmentSchedule } from './folio-projection.mjs';

const svgNS='http://www.w3.org/2000/svg';

/** Collect clipping and visibility dependencies up to the viewport. A
 * translated Desktop window is safe. Withdraw for other transforms where
 * a client rectangle cannot establish the local coordinate conversion. */
function visibleBounds(node,bounds,boxes) {
  if (!node.isConnected || !node.checkVisibility?.({opacityProperty:true,visibilityProperty:true})) return;
  for (let parent=node;parent && bounds;parent=parent.parentElement) {
    let clip=boxes.get(parent);
    if (!clip) {
      const style=getComputedStyle(parent);
      if (style.transform!=='none') {
        const m=new DOMMatrixReadOnly(style.transform);
        if (!m.is2D || m.a!==1 || m.d!==1 || m.b || m.c) return;
      }
      if (style.rotate!=='none' || style.scale!=='none' || style.clipPath!=='none') return;
      const x=style.overflowX!=='visible',y=style.overflowY!=='visible';
      if (!x && !y) {boxes.set(parent,true);continue;}
      const box=parent.getBoundingClientRect();
      if (!parent.offsetWidth || !parent.offsetHeight) return;
      const sx=box.width/parent.offsetWidth,sy=box.height/parent.offsetHeight;
      const left=box.left+parent.clientLeft*sx,top=box.top+parent.clientTop*sy;
      clip={left:x?left:-Infinity,right:x?left+parent.clientWidth*sx:Infinity,
        top:y?top:-Infinity,bottom:y?top+parent.clientHeight*sy:Infinity};
      boxes.set(parent,clip);
    }
    if (clip!==true) bounds=clipRect(bounds,clip);
  }
  return bounds;
}

/** Return facing edge centres only when both hit tests land on the intended
 * endpoints. A front window or another clipped row can obscure either end. */
function connection(row,source,node,target,stage) {
  const horizontal=source.left>=target.right || source.right<=target.left;
  function edge(box,other,element) {
    const cx=(box.left+box.right)/2,cy=(box.top+box.bottom)/2;
    const x=horizontal?(cx>other.right?box.left:box.right):cx;
    const y=horizontal?cy:(cy>other.bottom?box.top:box.bottom);
    const inside=(v,mid)=>v+Math.sign(mid-v)*Math.min(.75,Math.abs(mid-v));
    if (!element.contains(document.elementFromPoint(inside(x,cx),inside(y,cy)))) return;
    return {x:x-stage.left,y:y-stage.top};
  }
  const a=edge(source,target,row),b=edge(target,source,node);
  if (!a || !b) return;
  const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
  const controls=horizontal?[x,a.y,x,b.y]:[a.x,y,b.x,y];
  return 'M '+[a.x,a.y].join(' ')+' C '+[...controls,b.x,b.y].join(' ');
}

/** Bind the actual slice generation once. Retain only local line rectangles,
 * sharing coincident interval measurements. Scrolling reads current origins
 * and clips without asking the writer or browser Range for text geometry. */
export function observeThreads({reading,paper,row,feedback},pieces) {
  const {lease}=reading;
  const {epoch,revision,owner}=lease;
  const {signal:generation,number}=paper.generation();
  const button=row.button;
  const life=new AbortController(),{signal}=life;
  const overlay=document.createElementNS(svgNS,'svg');
  overlay.classList.add('folio-threads');
  overlay.setAttribute('aria-hidden','true');
  // Mounted node → intervals sharing measurements. A member identifies one
  // physical intersection and owns at most one live path in this generation.
  const frames=new Map(),paths=new Map();
  const valid=()=>!signal.aborted && !generation.aborted && reading.current() &&
    lease.epoch===epoch && lease.revision===revision && !button.hidden &&
    button.isConnected && button.getAttribute('aria-pressed')==='true';
  // Demand-local frame directory, shared by all intersections on this page.
  const mounted=new Map();
  for (const node of paper.sheet.querySelectorAll('[data-passage]')) mounted.set(node.dataset.frame,node);
  for (const piece of pieces) {
    // A later owner revision may reuse the distribution after an unrelated
    // style edit. Renew each destination independently before lending geometry.
    const hit=lease.semantics.segment(piece.segment);
    if (!hit || hit.header.id!==piece.property || !isNominated(hit.header) ||
        entityReferenceKey(hit.header.value,row.cabinet)!==row.key ||
        hit.segment.block!==piece.block || hit.segment.anchor.kind!=='range' ||
        hit.segment.anchor.start!==piece.anchor.start || hit.segment.anchor.end!==piece.anchor.end ||
        lease.semantics.authoredId(piece.property)!==piece.authored) continue;
    const binding=paper.bind(piece,mounted.get(piece.frame));
    if (!binding) continue;
    const {node}=binding;
    const frame=frames.get(node)??new Map();
    frames.set(node,frame);
    const key=piece.start+'/'+piece.end;
    // All entries for a given frame and interval share one mounted Range.
    const interval=frame.get(key)??{binding,members:[],rects:undefined};
    interval.members.push(piece);
    frame.set(key,interval);
  }
  const schedule=fragmentSchedule(paint);
  /** Never keep obsolete geometry on screen while waiting for a new turn. */
  function invalidate() {
    if (signal.aborted) return;
    overlay.style.visibility='hidden';
    schedule.request(true);
  }
  function projectScroll() {
    if (signal.aborted) return;
    overlay.style.visibility='hidden';
    schedule.request(false);
  }
  function close() {
    if (signal.aborted) return;
    life.abort();
    schedule.close();
    resize.disconnect();
    changes.disconnect();
    overlay.remove();
    mounted.clear();
    frames.clear();
    paths.clear();
  }
  /** Read all geometry before changing SVG. Use one positive fragment in
   * DOM reading order per native intersection. Empty or stale bindings
   * cannot fall through to a neighbouring phrase. */
  function paint(dirty) {
    if (!valid()) {close();return;}
    const stage=paper.spread.getBoundingClientRect(),boxes=new Map();
    const viewport={left:0,top:0,right:innerWidth,bottom:innerHeight};
    // The stage itself must be unscaled. CSS zoom inside the sheet is
    // already included in both the Range and its frame origin.
    const visible=Math.abs(stage.width-paper.spread.offsetWidth)<1 &&
      Math.abs(stage.height-paper.spread.offsetHeight)<1 && !document.hidden &&
      document.fonts.status!=='loading' && clipRect(stage,viewport);
    const source=visible && visibleBounds(button,clipRect(button.getBoundingClientRect(),visible),boxes);
    const next=new Map();
    for (const [node,intervals] of frames) {
      const origin=node.getBoundingClientRect();
      // ResizeObserver also delivers initial sizes. Compare actual scaled
      // dimensions to avoid measuring again after the same zoom or mount.
      const size=origin.width+'/'+origin.height;
      const clip=source && visibleBounds(node,visible,boxes);
      for (const interval of intervals.values()) {
        if (dirty || interval.size!==size) interval.rects=undefined;
        interval.size=size;
        if (!clip || !interval.binding.mounted()) continue;
        if (!interval.rects) {
          if (!clipRect(origin,clip)) continue;
          const range=interval.binding.range();
          if (!range) continue;
          interval.rects=Array.from(range.getClientRects(),box=>({
            left:box.left-origin.left,right:box.right-origin.left,
            top:box.top-origin.top,bottom:box.bottom-origin.top,
          }));
        }
        for (const rect of interval.rects) {
          const target=clipRect(clip,{left:rect.left+origin.left,right:rect.right+origin.left,
            top:rect.top+origin.top,bottom:rect.bottom+origin.top});
          if (!target) continue;
          const path=connection(button,source,node,target,stage);
          if (!path) continue;
          for (const member of interval.members) next.set(member,path);
          break;
        }
      }
    }
    if (!valid()) {close();return;}
    for (const [member,path] of paths) if (!next.has(member)) {
      path.remove();
      paths.delete(member);
    }
    for (const [member,d] of next) {
      let path=paths.get(member);
      if (!path) {
        path=document.createElementNS(svgNS,'path');
        Object.assign(path.dataset,{owner,property:member.authored,segment:member.segment,
          frame:member.frame,start:member.start,end:member.end,generation:number});
        paths.set(member,path);
        overlay.append(path);
      }
      if (path.getAttribute('d')!==d) path.setAttribute('d',d);
    }
    overlay.style.visibility='visible';
    const message=next.size?next.size+' visible connection'+(next.size===1?'':'s'):'No visible connection · use Reveal';
    if (feedback.textContent!==message) feedback.textContent=message;
  }
  // Geometry observation belongs solely to this enabled page generation.
  // Changes to surrounding Desktop panels can cover a visible endpoint.
  const resize=new ResizeObserver(projectScroll);
  const changes=new MutationObserver(records=>{
    // A moving drawer row changes only origins. Text or page styling can
    // change wrapping even at constant outer dimensions.
    if (records.some(record=>paper.sheet.contains(record.target))) invalidate();
    else projectScroll();
  });
  for (const element of new Set([paper.spread,paper.sheet,paper.desk,button,...frames.keys()]))
    resize.observe(element);
  const ancestors=new Set();
  for (const element of [button,...frames.keys()])
    for (let node=element;node;node=node.parentElement) ancestors.add(node);
  for (const node of ancestors) changes.observe(node,{attributes:true,
    attributeFilter:['class','style','hidden','inert'],childList:true});
  // A tool window can move over an endpoint without moving the Spread.
  // Track only sibling window geometry while this thread demand exists.
  const pane=paper.spread.closest('.pane');
  if (pane) for (const peer of pane.parentElement.children)
    if (peer!==pane && peer.classList.contains('pane'))
      changes.observe(peer,{attributes:true,attributeFilter:['style','class','hidden']});
  generation.addEventListener('abort',close,{once:true,signal});
  document.addEventListener('scroll',projectScroll,{capture:true,passive:true,signal});
  window.addEventListener('resize',invalidate,{signal});
  document.addEventListener('visibilitychange',invalidate,{signal});
  for (const event of ['loading','loadingdone','loadingerror']) document.fonts.addEventListener(event,invalidate,{signal});
  document.addEventListener('pointerup',projectScroll,{signal});
  paper.spread.append(overlay);
  invalidate();
  return close;
}
