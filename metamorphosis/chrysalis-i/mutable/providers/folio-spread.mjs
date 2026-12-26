/** One mounted Folio Spread owns two independent scrollports and the visible
 * reconstruction subscriptions. Closing a page releases only its own observers.
 * Glossary. [Frame](../../../ontology/glossary.md#term-layout-frame) is a
 * whole or sliced placement. [Scalar gaps](../../../ontology/glossary.md#term-text-gap)
 * are zero based, half-open and local to the current native TextBlock. */
import { installReferences } from './folio-references.mjs';
import { installHighlight } from './folio-highlight.mjs';
import { inkMarks } from '@metamorphosis/chrysalis-i1/ink-repertoire';
import { isNominated } from '../../media/entity-qualification.mjs';
import { commandKey } from '@metamorphosis/chrysalis-i1/application';
import { entityTypes } from '../../extensions/edition-mentions.mjs';
import { displayCuts } from '../../extensions/folio-cuts.mjs';
import { arrangeReading, paintReadingMarks, isReadingMark } from './folio-layout.mjs';
import { action, el } from '../ui.mjs';
import { figureType, inspectFrameCoverage, pixelLimit, readFolioComposition } from '../../extensions/folio-profile.mjs';

const graphemes = new Intl.Segmenter(undefined,{granularity:'grapheme'});

/** Resolve a single mounted page selection against the text actually painted.
 * DOM endpoints count UTF-16 units. Reject partial characters and retain
 * independent Block addresses even when neighbouring words are identical. */
function selectedRanges(sheet,selection,painted) {
  if (!selection.rangeCount || selection.isCollapsed) return [];
  const range = selection.getRangeAt(0);
  if (!sheet.contains(range.commonAncestorContainer)) return [];
  const ranges = [];
  for (const node of sheet.querySelectorAll('[data-passage]')) {
    if (!range.intersectsNode(node)) continue;
    const view = painted.get(node);
    if (!view || !view.current()) return [];
    const {block,origin,text,editor} = view;
    const boundary = (container,offset,edge) => {
      if (!node.contains(container)) return edge;
      const prefix = document.createRange();
      prefix.selectNodeContents(node);
      prefix.setEnd(container,offset);
      return prefix.toString().length;
    };
    const start = boundary(range.startContainer,range.startOffset,0);
    const end = boundary(range.endContainer,range.endOffset,text.length);
    if (start === end) continue;
    const segments = graphemes.segment(text);
    for (const gap of [start,end])
      if (gap !== text.length && segments.containing(gap)?.index !== gap) return [];
    const scalar = gap => editor ? editor.scalarAt(editor.unitAt(origin)+gap)
      : origin+Array.from(text.slice(0,gap)).length;
    const first = scalar(start), last = scalar(end);
    if (editor && (editor.unitAt(first)!==editor.unitAt(origin)+start ||
        editor.unitAt(last)!==editor.unitAt(origin)+end)) return [];
    const previous = ranges.at(-1);
    if (previous?.block===block && previous.end>first) return [];
    if (previous?.block===block && previous.end===first) {
      previous.end = last;
      previous.frames ??= [previous.frame];
      previous.frames.push(view.frame);
    } else ranges.push({block,frame:view.frame,start:first,end:last});
  }
  return ranges;
}

/** Project one native intersection into its current read-only DOM runs.
 * Convert Block scalar gaps to frame UTF-16 offsets, then walk only the
 * affected occurrence. A hit outside this slice produces no geometry. */
function mountedRange(node,view,extent) {
  const {editor,origin,end} = view;
  const start = Math.max(origin,extent.start), limit = Math.min(end,extent.end);
  if (start>=limit || !view.current()) return;
  const base = editor.unitAt(origin);
  const left = editor.unitAt(start)-base, right = editor.unitAt(limit)-base;
  const range = document.createRange();
  const runs = document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
  let offset = 0;
  for (let run=runs.nextNode();run;run=runs.nextNode()) {
    const next = offset+run.length;
    if (offset<=left && left<next) range.setStart(run,left-offset);
    if (right<=next) {
      range.setEnd(run,right-offset);
      return range;
    }
    offset = next;
  }
}

/** Folio's read-only paper has no editor annotation container. Lend actual
 * Ranges to the browser's native highlight mechanism without replacing runs,
 * disturbing the query's focus or installing an overlay renderer. */
export function highlightFolioRanges(name,ranges) {
  if (!ranges.length || !CSS.highlights || !globalThis.Highlight) return;
  const group = CSS.highlights.get(name) ?? new Highlight();
  for (const range of ranges) group.add(range);
  CSS.highlights.set(name,group);
  return ()=>{
    for (const range of ranges) group.delete(range);
    if (!group.size && CSS.highlights.get(name)===group) CSS.highlights.delete(name);
  };
}

/** Build a controller whose stored page number is one-based. Zoom is
 * local to the Leaf. Relayed moves never call the publisher recursively. */
function makeLeaf(label, move, scale) {
  const root = el('section','folio-leaf');
  root.setAttribute('aria-label',label);
  const bar = el('div','folio-bar');
  const desk = el('div','folio-desk');
  desk.tabIndex = 0;
  desk.setAttribute('aria-label',label+' page');
  const count = el('span');
  const previous = action('‹',()=>move(-1));
  const next = action('›',()=>move(1));
  previous.setAttribute('aria-label','Previous '+label+' page');
  next.setAttribute('aria-label','Next '+label+' page');
  const zoom = el('select');
  zoom.setAttribute('aria-label',label+' zoom');
  for (const n of [60,85,100,125,150,200]) zoom.add(new Option(n+'%',String(n),n===100,n===100));
  zoom.onchange = ()=>scale();
  bar.append(el('h3','',label),previous,count,next,zoom);
  root.append(bar,desk);
  return {root,bar,desk,zoom,previous,next,number:1,update(total) {
    previous.disabled = this.number <= 1;
    next.disabled = this.number >= total;
    count.textContent = this.number+' / '+total;
  }};
}

/** Display a checked lease or a read-only import preview. Media reads belong
 * to the caller's publication only. Late results cannot populate a new page. */
export function mountFolioSpread(container,reading,link) {
  const {tree,lease,media} = reading;
  let book = readFolioComposition(tree);
  // Live page occurrences only. Aborted generations cannot supply addresses.
  const painted = new WeakMap();
  const life = new AbortController();
  const count = book.pages.length;
  const spread = el('div','folio-spread');
  spread.dataset.owner = book.owner;
  spread.dataset.spread = book.spread;
  const original = makeLeaf('Original',step=>turn(original,step),paintSource);
  const copy = makeLeaf('Reconstruction',step=>turn(copy,step),scaleReading);
  original.root.dataset.leaf = book.original;
  copy.root.dataset.leaf = book.reconstruction;
  const warning = el('div','folio-warning');
  const cue = el('div','folio-cue','Select a passage here. Reselect in Flint to edit or use Scry.');
  cue.setAttribute('role','status');
  const sheet = el('article','folio-paper');
  copy.desk.append(sheet);
  copy.root.insertBefore(warning,copy.desk);
  copy.root.append(cue);
  spread.append(original.root,copy.root);
  let coverage = inspectFrameCoverage(tree,book);
  let pageLife;
  // Monotonic count of Reconstruction mounts in this Spread lifetime,
  // including remounts of the same ordinal. Scroll and zoom do not mount.
  let generation=0;
  let paper;
  let linked = false;
  let folded = false;
  // A single PDF loading task and render belong to this Leaf generation.
  let loading, render, pdf, sourceLife;
  let lastScroll = {top:0,left:0};

  function setLink(value) {
    linked = value && !!pdf && !folded && !coverage.attention;
    if (link.onclick !== toggleLink) return;
    link.disabled = !pdf || folded || coverage.attention;
    link.setAttribute('aria-pressed',String(linked));
    link.title = link.disabled ? 'Both Leaves need the same verified page domain.' : 'Follow page steps only';
  }
  const toggleLink = link.onclick = () => {
    setLink(!linked);
    if (linked) {
      original.number = copy.number;
      paintSource();
    }
  };

  function turn(leaf,step) {
    const number = leaf.number + step;
    if (number < 1 || number > count || (leaf === copy && pageLife?.signal.aborted)) return;
    if (linked || leaf === original) {
      original.number = number;
      original.desk.scrollTo(0,0);
      paintSource();
    }
    if (linked || leaf === copy) {
      copy.number = number;
      copy.desk.scrollTo(0,0);
      paintReading();
    }
  }

  function releaseSource() {
    sourceLife?.abort();
    render?.cancel();
    loading?.destroy().catch(()=>{});
    loading = render = pdf = undefined;
    original.desk.replaceChildren();
    setLink(false);
  }
  function unavailable() {
    releaseSource();
    original.desk.append(el('p','','Original unavailable. Check the referenced PDF and reopen if it changed.'),
      action('Retry',loadSource));
  }

  /** Recreate the PDF.js worker only on first reveal or explicit retry.
   * Domain verification combines host-checked bytes and actual page count. */
  async function loadSource() {
    releaseSource();
    sourceLife = new AbortController();
    const {signal} = sourceLife;
    original.desk.append(el('p','','Reading original…'));
    try {
      const pdfModuleUrl = '/folio-pdf.js';
      const [engine,file] = await Promise.all([import(pdfModuleUrl),media(book.source.id,signal)]);
      if (signal.aborted) return;
      engine.GlobalWorkerOptions.workerSrc = '/folio-worker.js';
      const data = Uint8Array.from(atob(file.base64),c=>c.charCodeAt(0));
      loading = engine.getDocument({data,isEvalSupported:false,enableXfa:false,maxImageSize:pixelLimit});
      const ready = await loading.promise;
      if (signal.aborted) return;
      if (ready.numPages !== count) throw Error('Page domain mismatch');
      pdf = ready;
      setLink(false);
      await paintSource();
    } catch {
      if (!signal.aborted) unavailable();
    }
  }

  /** Project only the requested PDF page. The approved pixel ceiling
   * limits backing-store cost independently of editorial overflow. */
  async function paintSource() {
    original.update(count);
    if (!pdf || folded) return;
    const current = pdf;
    const number = original.number;
    const zoom = Number(original.zoom.value)/100;
    render?.cancel();
    // Never leave a previous page exposed under the new page number.
    if (original.desk.querySelector('canvas')?.getAttribute('aria-label') !== 'Original page '+number)
      original.desk.replaceChildren(el('p','','Reading original…'));
    try {
      const page = await current.getPage(number);
      if (current !== pdf || original.number !== number || Number(original.zoom.value)/100 !== zoom) return;
      const base = page.getViewport({scale:1});
      const width = Math.min(550,Math.max(240,original.desk.clientWidth-38))*zoom;
      const scale = Math.min(width/base.width*devicePixelRatio,Math.sqrt(pixelLimit/(base.width*base.height)));
      const viewport = page.getViewport({scale});
      const canvas = el('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = width+'px';
      canvas.setAttribute('aria-label','Original page '+number);
      const active = render = page.render({canvas,viewport});
      await active.promise;
      if (active !== render || current !== pdf || original.number !== number) return;
      original.desk.replaceChildren(canvas);
      if (lastScroll) {
        original.desk.scrollTo(lastScroll.left,lastScroll.top);
        lastScroll = undefined;
      }
      page.cleanup();
    } catch (error) {
      if (current === pdf && original.number === number && error.name !== 'RenderingCancelledException') unavailable();
    }
  }
  const fold = action('Fold original',()=>{
    folded = !folded;
    spread.classList.toggle('folded',folded);
    fold.textContent = folded ? 'Reveal original' : 'Fold original';
    if (folded) {
      lastScroll = {top:original.desk.scrollTop,left:original.desk.scrollLeft};
      releaseSource();
    } else loadSource();
  });
  original.bar.append(fold);

  // F2 permits contiguous copied text across frames. Authoring additionally
  // requires both original endpoints in the very same current occurrence.
  const scry = action('Scry',invokeScry);
  scry.disabled = true;
  let highlight,closeReferences,clearPreview;
  const annotate=commandKey('annotate');
  const canEdit=ref=>reading.current() && lease.discover(ref,{query:annotate})
    .some(entry=>entry.key===annotate && entry.status==='available');
  if (reading.spatial) {
    highlight=installHighlight(reading,copy.bar,readSelection,canEdit);
    paper={spread,bar:copy.bar,sheet,desk:copy.desk,canEdit,
      pages:()=>book.pages,number:()=>copy.number,
      go:number=>{if (number!==copy.number) turn(copy,number-copy.number);},
      generation:()=>({signal:pageLife.signal,number:generation}),bind:bindIntersection,
      pieces:referencePieces,preview:previewReferences,reveal:revealReference};
    closeReferences=installReferences(reading,paper,life.signal);
    copy.bar.append(scry);
    // Keep the native DOM selection through pointer focus transfer.
    scry.addEventListener('mousedown',event=>event.preventDefault());
    installHistory();
  }

  // Page numbers are presentation only. Build the frame directory lazily
  // for this composition and discard it if topology is replaced.
  let pages;
  /** Return one entry per positive physical intersection, in cut order. */
  function referencePieces({block,anchor},cache) {
    const placement=book.placements.get(block);
    if (!placement || coverage.attention || anchor.kind!=='range') return [];
    if (!pages) {
      pages=new Map();
      book.pages.forEach((page,i)=>page.frames.forEach(frame=>pages.set(frame.id,i+1)));
    }
    const {frames,preferences}=placement;
    const cuts=cache?.get(block)??(preferences.length?displayCuts(reading.text(block),preferences):
      [0,lease.editor({owner:book.owner,id:block}).length]);
    cache?.set(block,cuts);
    const pieces=[];
    frames.forEach((frame,i)=>{
      const start=Math.max(anchor.start,cuts[i]),end=Math.min(anchor.end,cuts[i+1]);
      if (start<end && pages.has(frame.id)) pieces.push({block,frame:frame.id,page:pages.get(frame.id),start,end});
    });
    return pieces;
  }
  /** Bind a demanded native part to this exact current slice. The cheap
   * mounted check never reads native text on scroll. Reuse the same scalar
   * mapping and generation checks as selection and exact Reveal. */
  function bindIntersection(piece,node) {
    if (piece.page!==copy.number || coverage.attention) return;
    const view=node && painted.get(node);
    if (!view || view.block!==piece.block || piece.start<view.origin || piece.end>view.end ||
        piece.start!==Math.max(view.origin,piece.anchor.start) || piece.end!==Math.min(view.end,piece.anchor.end)) return;
    const signal=pageLife.signal;
    const mounted=()=>!signal.aborted && node.isConnected && painted.get(node)===view &&
      node.dataset.frame===piece.frame && node.dataset.passage===piece.block;
    return {node,mounted,range() {
      if (!mounted()) return;
      const range=mountedRange(node,view,piece);
      if (range && range.toString()===view.editor.readRange(piece.start,piece.end)) return range;
    }};
  }
  /** Lend only current visible ranges for passive focus. No geometry reads. */
  function previewReferences(parts) {
    clearPreview?.();
    const ranges=[];
    for (const node of sheet.querySelectorAll('[data-passage]')) {
      const view=painted.get(node);
      for (const part of parts) if (part.block===view.block && part.anchor.kind==='range') {
        const range=mountedRange(node,view,part.anchor);
        if (range) ranges.push(range);
      }
    }
    const release=highlightFolioRanges('folio-focus',ranges);
    return clearPreview=()=>{clearPreview=undefined;release?.();};
  }
  /** Mount first. Measure the actual clipped native Range in viewport CSS
   * pixels on the next frame. A replaced slice cannot inherit the request. */
  function revealReference(piece,current,notice) {
    clearPreview?.();
    if (copy.number!==piece.page) turn(copy,piece.page-copy.number);
    const generation=pageLife.signal;
    const node=[...sheet.querySelectorAll('[data-passage]')].find(n=>n.dataset.frame===piece.frame);
    const view=node && painted.get(node);
    let release;
    notice.textContent='Locating…';
    const pending=requestAnimationFrame(()=>{
      if (!current() || generation.aborted) return;
      notice.textContent='Location unavailable';
      if (!node?.isConnected || !sheet.contains(node) || painted.get(node)!==view ||
          copy.number!==piece.page || view.block!==piece.block || !view.current() ||
          piece.start<view.origin || piece.end>view.end) return;
      const range=mountedRange(node,view,piece);
      if (!range || range.toString()!==view.editor.readRange(piece.start,piece.end)) return;
      const box=range.getBoundingClientRect(),desk=copy.desk.getBoundingClientRect();
      if (!box.width || !box.height || !desk.height) return;
      copy.desk.scrollBy((box.left+box.right-desk.left-desk.right)/2,(box.top+box.bottom-desk.top-desk.bottom)/2);
      release=highlightFolioRanges('folio-focus',[range]);
      notice.textContent=release?'Showing page '+piece.page:'Page located · emphasis unavailable';
    });
    return clearPreview=()=>{
      clearPreview=undefined;
      cancelAnimationFrame(pending);
      release?.();
      notice.textContent='';
    };
  }

  /** Deliver one directed range before query focus replaces DOM selection.
   * The page signal and painted object jointly name the slice generation. */
  function readSelection(resolved) {
    const selection = document.getSelection();
    if (selection?.rangeCount!==1 || selection.isCollapsed) return;
    const range = selection.getRangeAt(0);
    const node = range.startContainer.parentElement?.closest('[data-passage]') ??
      range.startContainer.closest?.('[data-passage]');
    if (!node || !sheet.contains(node) || !node.contains(range.endContainer)) return;
    const view = painted.get(node);
    const ranges = resolved ?? selectedRanges(sheet,selection,painted);
    if (!view || ranges.length!==1 || ranges[0].frames) return;
    const {start,end} = ranges[0];
    if (ranges[0].frame!==view.frame || start>=end) return;
    const forward = selection.anchorNode===range.startContainer && selection.anchorOffset===range.startOffset;
    const page = sheet.dataset.page, signal = pageLife.signal;
    // Only multi-Block reference disclosure asks for this order. The
    // verified composition already follows logical native child order.
    let directory;
    const readingOrder=()=>directory??=new Map([...book.placements.keys()].map((id,i)=>[id,i]));
    return {view,node,signal,readingOrder,pane:copy.desk,range:range.cloneRange(),
      anchor:forward?start:end,head:forward?end:start,
      // Adjusted source must fit wholly. Other reviewed hits may have
      // several clipped intersections or only an off-page excerpt.
      adjustedRange:extent=>extent.start>=view.origin && extent.end<=view.end
        ? mountedRange(node,view,extent) : undefined,
      preview(hit) {
        const ranges = [];
        for (const frame of sheet.querySelectorAll('[data-passage]')) {
          const candidate = painted.get(frame);
          if (candidate?.block!==hit.block) continue;
          const range = mountedRange(frame,candidate,hit);
          if (range) ranges.push(range);
        }
        return highlightFolioRanges('folio-review',ranges);
      },
      current:()=>!signal.aborted && sheet.dataset.page===page && painted.get(node)===view &&
        sheet.contains(node) && node.isConnected && !node.closest('[hidden],[inert]') && view.current(),
      restore:()=>{if (copy.desk.isConnected) copy.desk.focus({preventScroll:true});}};
  }
  async function invokeScry() {
    const selection = readSelection();
    if (!selection) {
      clearSelection();
      return;
    }
    try { await reading.spatial.invoke(selection); }
    catch (error) {
      if (selection.signal.aborted) return;
      cue.textContent = error.message+' Reselect in Flint if needed.';
      selection.restore();
    }
  }

  /** Route history through this owner's registered commands, independent
   * of Workspace history. Refresh availability on revision, never typing
   * in the investigator. No global keyboard interception. */
  function installHistory() {
    const buttons = ['undo','redo'].map(direction=>{
      const key = commandKey(direction);
      const button = action(direction==='undo'?'Undo':'Redo',()=>{
        if (!reading.current() || !lease.first) return;
        lease.dispatch(lease.first,key,{},{epoch:lease.epoch,revision:lease.revision});
        refreshHistory();
      });
      copy.bar.append(button);
      return {key,button};
    });
    function refreshHistory() {
      // Only these registrations matter. Discovery filters before
      // evaluating provider availability or allocating result descriptors.
      const commands = lease.first ? buttons.flatMap(({key})=>lease.discover(lease.first,{query:key})) : [];
      for (const {key,button} of buttons)
        button.disabled = !commands.some(entry=>entry.key===key && entry.status==='available');
    }
    refreshHistory();
    const stop = lease.subscribeOwner('revision',()=>{clearSelection();refreshHistory();});
    life.signal.addEventListener('abort',stop,{once:true});
  }

  function clearSelection() {
    highlight?.clear();
    scry.disabled = true;
    delete cue.dataset.capture;
    cue.textContent = reading.spatial ? 'Select one passage for Scry or reselect in Flint.' :
      'Select a passage here. Reselect in Flint to edit or use Scry.';
  }
  function captureSelection() {
    const selection = document.getSelection();
    if (!selection?.anchorNode || !sheet.contains(selection.anchorNode)) {
      if (cue.dataset.capture && !highlight?.pending()) clearSelection();
      return;
    }
    const ranges = selectedRanges(sheet,selection,painted);
    if (!ranges.length) return clearSelection();
    cue.dataset.capture = JSON.stringify({owner:book.owner,epoch:lease?.epoch,revision:lease?.revision,
      page:book.pages[copy.number-1].id,ranges});
    const captured=readSelection(ranges);
    highlight?.select(captured);
    scry.disabled = !reading.spatial || !captured;
    cue.textContent = 'Selected passage · '+selection.toString().slice(0,100) +
      (scry.disabled ? ' · Reselect in Flint to use Scry.' : ' · Scry');
  }
  document.addEventListener('selectionchange',captureSelection,{signal:life.signal});
  sheet.addEventListener('copy',event=>{
    if (!selectedRanges(sheet,document.getSelection(),painted).length) event.preventDefault();
  });

  function scaleReading() {
    const width = Math.min(550,Math.max(240,copy.desk.clientWidth-38));
    const fit = sheet.classList.contains('folio-plane') ? width/book.pages[copy.number-1].width : 1;
    sheet.style.zoom = fit*Number(copy.zoom.value)/100;
  }

  /** Subscribe once per visible Block. Resolve shared cuts once per text
   * publication. Only replace runs whose actual wording or styling changed.
   * Other occurrences, pages and the native writer are untouched. */
  function bindPassages(block,nodes,signal) {
    const {frames,preferences} = book.placements.get(block);
    const editor = lease?.editor({owner:book.owner,id:block});
    const epoch = lease?.epoch;
    let cuts;
    function refresh(textChanged,changes) {
      if (textChanged) {
        if (preferences.length) cuts = displayCuts(reading.text(block),preferences);
        else cuts = [0,editor?.length ?? Array.from(reading.text(block)).length];
      }
      for (const [i,frame] of frames.entries()) {
        const node = nodes.get(frame.id);
        if (!node) continue;
        const origin = cuts[i], end = cuts[i+1];
        // Skip even the native text and intersection reads for visible
        // slices outside every changed mark's previous and current range.
        if (changes && !changes.some(change=>[change.before,change.after].some(mark=>
          mark && isReadingMark(mark.type) && mark.start<end && mark.end>origin))) continue;
        const text = editor ? editor.readRange(origin,end) : reading.text(block);
        const styles = editor ? (origin<end ? editor.intersect(origin,end) : [])
          : reading.styles?.get(block) ?? [];
        const marks = styles.filter(mark=>{
          if (!isReadingMark(mark.type)) return false;
          if (!editor || !entityTypes.includes(mark.type)) return true;
          const header = lease.semantics.segment(mark.segment)?.header;
          return !!header && isNominated(header);
        });
        for (const [index,mark] of marks.entries()) if (editor && mark.type===inkMarks.background)
          marks[index]={...mark,value:lease.semantics.segment(mark.segment)?.header.value};
        const signature = marks.map(m=>[m.type,m.segment,m.value,Math.max(0,m.start-origin),Math.min(end,m.end)-origin].join('/')).join(',');
        const old = painted.get(node);
        if (!old || text!==old.text || signature!==old.signature) paintReadingMarks(node,text,origin,marks);
        node.dataset.start = String(origin);
        node.dataset.end = String(end);
        node.classList.toggle('folio-empty-slice',!!preferences.length && origin===end);
        painted.set(node,{block,frame:frame.id,origin,end,text,editor,signature,current:()=>
          !signal.aborted && epoch===lease?.epoch && !coverage.attention &&
          node.dataset.frame===frame.id && node.dataset.passage===block &&
          node.textContent===text && (!editor || editor.readRange(origin,end)===text)});
      }
    }
    refresh(true);
    if (!editor) return;
    const stop = editor.subscribe(delta=>{
      if (signal.aborted) return;
      const textChanged = !!(delta.splice || delta.splices?.length);
      // Header-only qualification changes can leave every placement intact.
      // Visit only mounted slices of this Block and reuse unchanged runs.
      const headersChanged = !!delta.headers?.length;
      if (!textChanged && !headersChanged && !delta.properties.some(c=>isReadingMark((c.after ?? c.before).type))) return;
      clearPreview?.();
      clearSelection();
      refresh(textChanged,textChanged || headersChanged ? undefined : delta.properties);
    });
    signal.addEventListener('abort',stop,{once:true});
  }

  /** Rebuild a page only on navigation or actual topology change. Ordered
   * frames use page-relative insets and vertical gaps, never absolute overlap.
   * The page bottom is a minimum. A missing frame cannot hide other text. */
  function paintReading() {
    clearPreview?.();
    pageLife?.abort();
    generation++;
    pageLife = new AbortController();
    const {signal} = pageLife;
    copy.update(count);
    clearSelection();
    sheet.replaceChildren();
    const page = book.pages[copy.number-1];
    sheet.dataset.page = page.id;
    sheet.style.aspectRatio = page.width+' / '+page.height;
    warning.hidden = !coverage.attention;
    warning.textContent = coverage.attention ? 'Layout needs attention. Read the full current text in Flint.' : '';
    // Untyped A/B pages retain their original relative-inset reading.
    const measured = page.frames.some(f=>f.size);
    sheet.classList.toggle('folio-plane',measured);
    sheet.style.width = measured ? page.width+'px' : '';
    sheet.style.minHeight = measured ? page.height+'px' : '';
    const frames = page.frames.filter(f=>!coverage.unsafe.has(f.block));
    const visible = new Map();
    function mount(frame,box) {
      if (tree.type(frame.block) === figureType) {
        const picture = el('img');
        picture.alt = 'Imported figure';
        picture.style.width = measured ? '100%' : Math.min(100,frame.width/page.width*100)+'%';
        box.append(picture);
        media(frame.block,signal).then(file=>{
          if (!signal.aborted) picture.src = 'data:'+file.mime+';base64,'+file.base64;
        }).catch(()=>{ if (!signal.aborted) box.textContent = 'Figure unavailable. See Original.'; });
      } else {
        if (!measured && frame.heading) box.classList.add('folio-heading');
        box.dataset.passage = frame.block;
        box.dataset.frame = frame.id;
        if (!visible.has(frame.block)) visible.set(frame.block,new Map());
        visible.get(frame.block).set(frame.id,box);
      }
    }
    if (measured) {
      if (arrangeReading(sheet,page,frames,mount)) {
        warning.hidden = false;
        warning.textContent += ' Check approximate placement against Original.';
      }
    } else {
      let bottom = 0;
      for (const frame of frames) {
        const box = el('div','folio-frame');
        const inset = Math.max(0,Math.min(frame.x,page.width-frame.width));
        box.style.marginInlineStart = 100*inset/page.width+'%';
        box.style.marginTop = Math.max(0,frame.y-bottom)*100/page.width+'%';
        box.style.width = 100-100*inset/page.width+'%';
        bottom = frame.y+frame.height;
        sheet.append(box);
        mount(frame,box);
      }
    }
    for (const [block,nodes] of visible) bindPassages(block,nodes,signal);
    if (!page.frames.length) sheet.append(el('p','','No reconstructed content on this page.'));
    scaleReading();
    paper?.onPage?.();
  }
  function reconcileStructure() {
    closeReferences?.();
    if (life.signal.aborted) return;
    try {
      const current = readFolioComposition(tree);
      if (current.spread !== book.spread || current.reconstruction !== book.reconstruction ||
          current.original !== book.original || current.source.id !== book.source.id)
        throw Error('The mounted composition was replaced');
      pages=undefined;
      book = current;
      coverage = inspectFrameCoverage(tree,book);
      setLink(linked);
      paintReading();
    } catch {
      pageLife?.abort();
      coverage = {attention:true,unsafe:new Set()};
      copy.previous.disabled = copy.next.disabled = true;
      sheet.replaceChildren();
      clearSelection();
      warning.hidden = false;
      warning.textContent = 'Layout needs attention. Open the current native text in Flint.';
      setLink(false);
    }
  }
  if (lease) for (const id of [book.owner,book.spread,book.original,book.reconstruction]) {
    const stop = lease.subscribeStructure({owner:book.owner,id},reconcileStructure);
    life.signal.addEventListener('abort',stop,{once:true});
  }
  paintReading();
  container.replaceChildren(spread);
  // Detached preview surfaces acquire a real width on adoption. Only a
  // change of fitted width, never text reflow or scrolling, needs rescaling.
  const widths = new Map();
  const resize = new ResizeObserver(entries=>{
    for (const {target,contentRect} of entries) {
      if (widths.get(target) === contentRect.width) continue;
      widths.set(target,contentRect.width);
      if (target === copy.desk) scaleReading();
      else if (pdf && !folded) paintSource();
    }
  });
  resize.observe(copy.desk);
  resize.observe(original.desk);
  life.signal.addEventListener('abort',()=>resize.disconnect(),{once:true});
  original.update(count);
  loadSource();
  return () => {
    life.abort();
    pageLife?.abort();
    releaseSource();
    if (link.onclick === toggleLink) link.onclick = null;
    spread.remove();
  };
}
