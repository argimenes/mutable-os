/** Bridge one stored Folio selection to Scry. A published reader can redeem
 * only an opaque ticket sent on the private launch. The editor stays here.
 * Glossary. [Capture](../../../ontology/glossary.md#term-captured-invocation)
 * pins a native command. [Viewport](../../../ontology/glossary.md#term-viewport)
 * coordinates are CSS pixels until converted to Desktop bounds. */
import { defineScopedCapability } from '@metamorphosis/chrysalis-i1/desktop';
import { commandKey } from '@metamorphosis/chrysalis-i1/application';
import { readCharacterStandoff } from '@metamorphosis/chrysalis-i1';
import { editionProperties } from '../../media/vocabulary.mjs';
import { report } from '../ui.mjs';
import { writeInkRange } from './flint-context-menu.mts';
import { requireCurrentPassage, requireDirectLink } from './folio-link.mjs';
import { readScryPassage } from './scry-source.mts';
import { createLiveLinkedTextDemand } from './scry-link-text.mts';
import { createScryRecovery } from './scry-operations.mts';
import { mountScryPassagePanel } from './scry-workstation.mts';
import { fitScryWindow, admitsScryBounds } from './scry-window.mts';

const receiver = 'mutable/folio-spatial-scry@1';
const publication = defineScopedCapability('mutable/folio-selection@1',port=>typeof port?.take==='function');
// Only this module can associate a launch argument with a pending source.
// Delete on take or failed launch so a Desktop input retains no editor.
const pending = new WeakMap();

/** Bind the publication to exactly one verified client. Capture and validate
 * before launch, then lend only the narrow source while its page survives. */
export function spatialPublisher(ctx,client,active,notify) {
  const {lease,blockBindingScope} = client;
  let outstanding;
  const port = publication.provide(()=>({
    take(ticket) {
      if (!outstanding || outstanding.ticket!==ticket) throw Error('Expired Folio selection.');
      const source = outstanding.source;
      outstanding = undefined;
      source.requireSource();
      return true;
    },
  }));
  return {
    publish() { ctx.publish(new Map([port])); },
    /** Offer a frame-relative DOM selection already converted to native
     * directed scalar gaps. Refuse a gap inside a Block grapheme even if
     * the painted slice appeared to start there. */
    async invoke(selection) {
      const {view,anchor,head,signal} = selection;
      const passage = readScryPassage(view.editor,anchor,head);
      const {epoch,revision} = lease;
      const characters = readCharacterStandoff(view.editor,revision);
      if (passage.start===passage.end || passage.wording!==selection.range.toString() ||
          [anchor,head].some(gap=>characters.toCharacterGap(gap)===undefined))
        throw Error('Select a complete passage in one frame.');
      const ref = {owner:lease.owner,id:view.block};
      const annotate = commandKey('annotate');
      const capture = {
        lease,epoch,revision,block:view.block,passage,
        current:()=>!signal.aborted && active() && !!blockBindingScope &&
          client.blockBindingScope===blockBindingScope && selection.current() &&
          view.editor.readRange(passage.start,passage.end)===passage.wording,
        canEdit:()=>lease.discover(ref,{query:annotate}).some(item=>item.key===annotate && item.status==='available'),
      };
      const requireSource = ()=>requireCurrentPassage(capture);
      requireSource();
      const editable = capture.canEdit();
      // Suppress withdrawal only during this synchronous install. No other
      // revision, including Undo back to identical text, renews the source.
      let installing = false;
      const source = {
        passage,requireSource,selection,notify,
        canEdit:()=>editable,
        observe(withdraw) {
          return lease.subscribeOwner('revision',()=>{ if (!installing) withdraw(); },withdraw,withdraw);
        },
        liveDemand(cabinet,lifetime) {
          requireSource();
          return createLiveLinkedTextDemand(lease,cabinet,true,requireSource,lifetime);
        },
        checkDirect:(target,suppress)=>requireDirectLink(capture,target,suppress),
        writeDirect(target,suppress,lifetime) {
          lifetime.throwIfAborted();
          // A scroll can land between the last animation frame and the
          // Graph reply. Recheck clipping once at this effect boundary.
          measureSelection(selection);
          requireDirectLink(capture,target,suppress);
          requireSource();
          installing = true;
          try {
            const receipt = writeInkRange(lease,ref,{start:passage.start,end:passage.end},
              {type:editionProperties.entityReference,value:{...target}},revision,lifetime);
            if (!receipt.changed) throw Error('Link was not installed.');
            notify('1 passage linked · Save to publish.');
          } finally { installing = false; }
        },
      };
      const argument = {};
      const ticket = crypto.randomUUID();
      pending.set(argument,{ticket,source,issuer:ctx.id});
      outstanding = {ticket,source};
      try { await ctx.launch(receiver,{sourceId:ctx.id,argument}); }
      finally {
        pending.delete(argument);
        if (outstanding?.ticket===ticket) outstanding = undefined;
      }
    },
  };
}

/** Measure only this retained native Range. Intersect each wrapped fragment
 * with the scrollport and visible Desktop. Reuse Scry's lanes and minimum
 * usable dimensions, preferring the lower dock in a narrow viewport. */
function measureSelection(selection) {
  const {pane,range} = selection;
  const origin = pane.closest('#desk').getBoundingClientRect();
  const desk = {left:Math.max(5,origin.left+5),top:Math.max(5,origin.top+5),
    right:Math.min(innerWidth,origin.right)-5,bottom:Math.min(innerHeight,origin.bottom)-5};
  const clip = pane.getBoundingClientRect();
  const fragments = Array.from(range.getClientRects(),box=>({
    left:Math.max(clip.left,box.left,desk.left),right:Math.min(clip.right,box.right,desk.right),
    top:Math.max(clip.top,box.top,desk.top),bottom:Math.min(clip.bottom,box.bottom,desk.bottom),
  })).filter(box=>box.left<box.right && box.top<box.bottom);
  if (!fragments.length) throw Error('The passage is no longer visible.');
  // Match the compact breakpoint and gutter of fitScryWindow. Restrict
  // the dock to the lower lane without shrinking its usable bottom edge.
  if (desk.right-desk.left<570)
    desk.top = fragments.reduce((top,box)=>Math.max(top,box.bottom+9),desk.top);
  return {origin,desk,fragments};
}

/** Keep a hosted panel clear of the quote. Layout invalidation coalesces
 * to one frame. Query editing and list scrolling request no geometry. */
function placeSpatialPanel(context,source,ui,access) {
  const {signal,dismiss} = access;
  const {selection} = source;
  let placement = measureSelection(selection);
  const fit = fitScryWindow(placement);
  if (!fit) throw Error('Scry needs more room. Enlarge Folio or reselect in Flint.');
  const admit = bounds=>admitsScryBounds(placement,bounds);
  const window = context.window(fit.bounds,admit);
  ui.node.dataset.hosted = 'true';
  ui.node.dataset.compact = String(fit.compact);
  window.body.append(ui.node);
  window.preferFocus?.(ui.query);
  ui.node.addEventListener('keydown',event=>{
    // Native button activation must not bypass Scry's IME/repeat guard.
    if (event.target instanceof HTMLButtonElement && ['Enter',' '].includes(event.key) &&
        (event.repeat || event.isComposing || event.keyCode===229)) {
      event.preventDefault();
      return;
    }
    if (ui.route(event)) { event.preventDefault(); event.stopPropagation(); }
  },{signal});
  let frame;
  function schedule() {
    if (frame || signal.aborted) return;
    frame = requestAnimationFrame(()=>{
      frame = undefined;
      try {
        source.requireSource();
        placement = measureSelection(selection);
        if (admit(window.bounds())) return;
        const next = fitScryWindow(placement);
        if (!next || !window.refit) throw Error('Scry needs more room beside the passage.');
        ui.node.dataset.compact = String(next.compact);
        window.refit(next.bounds);
      } catch (error) { source.notify(error.message); dismiss(false); }
    });
  }
  const resize = new ResizeObserver(schedule);
  globalThis.addEventListener('resize',schedule,{signal});
  resize.observe(selection.pane);
  resize.observe(selection.node);
  const movement = new MutationObserver(schedule);
  for (const element of [selection.pane.closest('.pane'),selection.node.closest('.folio-paper')])
    movement.observe(element,{attributes:true,attributeFilter:['style','hidden','inert']});
  document.addEventListener('scroll',event=>{
    if (event.target.contains(selection.node)) schedule();
  },{signal,capture:true,passive:true});
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(frame);
    resize.disconnect();
    movement.disconnect();
  },{once:true});
  ui.startLookup();
}

/** Consume one genuine launch before borrowing Knowledge. Desktop pins
 * publisher and receiver. Retiring either one ends pending reads and intent.
 * Only this definition's scoped Graph reader is acquired, never a creator. */
export function spatialScryDefinition(reader,installation,input) {
  return {
    key:receiver,title:'Entity Linking Window',launcher:false,persistent:false,
    requires:[publication.key],
    start(context,intent) {
      const offer = pending.get(intent.argument);
      if (!offer || offer.issuer!==intent.sourceId || !publication.read(context)?.take(offer.ticket))
        throw Error('Select a live Folio passage.');
      pending.delete(intent.argument);
      const {source} = offer;
      const local = new AbortController();
      const signal = AbortSignal.any([source.selection.signal,context.signal,context.sourceSignal,
        installation,local.signal]);
      signal.throwIfAborted();
      const knowledge = reader(context,signal);
      function dismiss(restore) {
        if (local.signal.aborted) return;
        local.abort();
        if (restore) source.selection.restore();
      }
      const stop = source.observe(()=>{
        source.notify('The passage changed. Select it again.');
        dismiss(false);
      });
      signal.addEventListener('abort',()=>{
        stop();
        if (!context.signal.aborted) void context.close().catch(report);
      },{once:true});
      const access = {signal,knowledge,input,dismiss,recovery:createScryRecovery()};
      const {passage,requireSource,canEdit,liveDemand,checkDirect,writeDirect} = source;
      mountScryPassagePanel({passage,requireSource,canEdit,liveDemand,checkDirect,writeDirect,
        place:ui=>placeSpatialPanel(context,source,ui,access)},access);
      return {};
    },
  };
}
