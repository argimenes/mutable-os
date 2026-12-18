/** Project committed text and overlapping registered inline styles into one editable or
 * detached occurrence. Browser selection uses node-relative UTF-16 gaps. This owner
 * translates those gaps without consulting a Document, Cell projection or DOM geometry.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted projection of a source interval.
 * [UTF-16 gap](../../ontology/glossary.md#term-utf16-unit) — boundary from the beginning of this projection.
 * [IME](../../ontology/glossary.md#term-ime) — provisional native composition outside committed text.
 */
import { Channel } from '../shared/publication.ts';
import { RunDirectory, TextRun, type RunStyle } from './run-directory.ts';

/** Range repair need not contribute to writer transaction counters. */
const ignoreCounter = () => {};
type RepartitionListener = (startUnit: number, endUnit: number, styleOnly: boolean) => void;
/** Experimental Ephemeral Cells II only: independently mounted zero-native-width
 * region. Positions are occurrence UTF-16 gaps; affinity rebases on native edit.
 * The caller owns node identity and ordering. The region has no writer authority. */
export interface ExperimentalRegion {
  /** Mounted region shell; each local glyph belongs to the caller's presentation. */
  node: HTMLElement;
  /** Zero-based UTF-16 gap in the current committed native Text. */
  unit: number;
  /** Stable visual order when two regions share a gap. */
  order: number;
  /** Which side of text inserted at the anchor the region follows. */
  affinity: 'before' | 'after';
  /** Preferred native caret side at this marker seam for ordinary restore. */
  preferredSide?: 'before' | 'after';
}
interface ExperimentalCluster {
  /** Current native UTF-16 gap of every region and caret slot in this cluster. */
  unit: number;
  /** Stable ordered indivisible visual regions. */
  regions: ExperimentalRegion[];
  /** Empty DOM Text slots between regions, outside weighted native directory. */
  slots: Text[];
}
export interface StyleRequest {
  /** First included UTF-16 gap relative to this occurrence. */
  start: number;
  /** Exclusive UTF-16 end. */
  end: number;
  /** Registered inline contribution to apply. */
  style: RunStyle;
}

/** Resolve one run from the independent declarations covering it. The largest scale
 * breaks ties at the same authored rank, including across cold loads with new handles.
 * Superscript is an intentional adjustment of the winning inherited-relative size. */
/* <site id="typography.compose-run" contributes="assertion:OccurrenceTypography"/> */
function composeRunStyle(styles: Iterable<RunStyle>) {
  let weight = '',
    face = '',
    align = '';
  let winner: RunStyle | undefined;
  let pigment: RunStyle | undefined;
  for (const style of styles) {
    if (style.fontWeight) weight = style.fontWeight;
    if (style.fontStyle) face = style.fontStyle;
    if (style.verticalAlign) align = style.verticalAlign;
    if (style.color && (!pigment || (style.order ?? 0) > (pigment.order ?? 0) ||
      ((style.order ?? 0) === (pigment.order ?? 0) && style.color > pigment.color!))) pigment = style;
    if (
      style.fontScale !== undefined &&
      (!winner ||
        (style.order ?? 0) > (winner.order ?? 0) ||
        (style.order === winner.order && style.fontScale > winner.fontScale!))
    )
      winner = style;
  }
  const scale = (winner?.fontScale ?? 1) * (align ? 0.78 : 1);
  return { weight, face, align, size: winner || align ? scale + 'em' : '', color: pigment?.color ?? '' };
}

/** Bind a fresh passage or adopt its existing single native Text. Plain editing retains
 * that node. The occurrence owns the returned directory and releases its observers on dispose. */
export function createTextProjection(surface: HTMLElement, source: string | Text) {
  const doc = surface.ownerDocument;
  const first = new TextRun(typeof source === 'string' ? doc.createTextNode(source) : source);
  if (first.text.parentNode !== surface) surface.appendChild(first.text);
  const runs = new RunDirectory(first);
  const byNode = new WeakMap<Node, TextRun>();
  byNode.set(first.text, first);
  /** Reverse membership lets withdrawal visit only runs actually covered by this key. */
  const members = new Map<string, Set<TextRun>>();
  const observers = new Channel<readonly [number, number, boolean]>();
  /** A native draft can split arbitrary spans. Last request per key waits for canonical DOM recovery. */
  let deferred: Map<string, StyleRequest | null> | undefined;
  /** Intervals changed by the current local DOM operation. Separate old/new coverage can
   * be far apart, so its intervening unchanged runs must not trigger native Range repair. */
  let damageIntervals: [startUnit: number, endUnit: number][] = [];

  // Provisional experiment: guide visual positions without adding native units.
  const clusters = new Map<number, ExperimentalCluster>();
  /** Registered direct-child node to current cluster and visual slot index.
   * Marker descendants borrow the adjacent side without a native width. */
  const extraNodes = new Map<Node, { cluster: ExperimentalCluster; side: number; marker: boolean }>();
  /** Hold local range repair until the native text patch and region mount agree. */
  let deferDamage = false;
  /** One actual admitted native splice may carry pair-specific destinations
   * from the scoped specimen's proven side/replay correspondence. Consume once. */
  let nextRegionPositions: ReadonlyMap<ExperimentalRegion, number> | undefined;
  const length = () => runs.root.units;
  function nativeBoundaryAt(unit: number) {
    const { run, offset } = runs.locate(unit);
    return { node: run.text, offset };
  }
  /** Choose an actual empty slot at a known visual side. A default native
   * restore chooses the inner side when a completion region requests it. */
  function visualBoundaryAt(unit: number, side?: number) {
    const cluster = clusters.get(unit);
    if (!cluster) return nativeBoundaryAt(unit);
    let preferred = cluster.regions.findIndex(region => region.preferredSide === 'before');
    if (preferred < 0) {
      const after = cluster.regions.findIndex(region => region.preferredSide === 'after');
      preferred = after < 0 ? 0 : after + 1;
    }
    return {node: cluster.slots[Math.max(0, Math.min(side ?? preferred, cluster.regions.length))], offset: 0};
  }
  function boundaryAt(unit: number) { return visualBoundaryAt(unit); }
  /** Resolve browser positions to a native gap and, where present, actual legal
   * visual side. Marker descendants map to a side but never to native interior. */
  function visualPositionAt(container: Node | null, offset: number) {
    const unit = offsetAt(container, offset);
    const cluster = clusters.get(unit);
    if (!cluster) return {unit, side: 0, interior: false};
    let node = container!;
    while (node !== surface && node.parentNode !== surface) node = node.parentNode!;
    const known = extraNodes.get(node);
    if (known && known.cluster === cluster) {
      const side = known.marker ? known.side + Number(offset > 0) : known.side;
      return {unit, side, interior: known.marker};
    }
    const following = node === surface ? surface.childNodes[offset] : node;
    let side = 0;
    for (const region of cluster.regions)
      if (!following || (region.node.compareDocumentPosition(following) & Node.DOCUMENT_POSITION_FOLLOWING)) side++;
    return {unit, side, interior: false};
  }
  /** Reject provisional or foreign boundaries. Validate this run and the direct-child count
   * locally; recovery reconstructs the complete projection only on actual native damage. */
  function offsetAt(container: Node | null, offset: number): number {
    if (
      !Number.isInteger(offset) ||
      offset < 0 ||
      !container ||
      surface.childNodes.length !== runs.count + extraNodes.size
    ) {
      throw Error('native text shape changed');
    }
    if (container === surface) {
      if (offset > surface.childNodes.length) throw Error('selection outside the editor');
      if (offset === surface.childNodes.length) return length();
      const extra = extraNodes.get(surface.childNodes[offset]);
      if (extra) return extra.cluster.unit;
      const following = byNode.get(surface.childNodes[offset]);
      if (!following || following.shell !== surface.childNodes[offset])
        throw Error('native text shape changed');
      return runs.start(following);
    }
    let direct = container;
    while (direct.parentNode && direct.parentNode !== surface) direct = direct.parentNode;
    const extra = extraNodes.get(direct);
    if (extra) return extra.cluster.unit;
    const run = byNode.get(container);
    if (
      !run ||
      run.shell.parentNode !== surface ||
      run.text.length !== run.width ||
      (run.shell !== run.text &&
        (run.shell.firstChild !== run.text || run.shell.lastChild !== run.text))
    ) {
      throw Error('selection outside the editor');
    }
    if (container === run.text && offset <= run.width) return runs.start(run) + offset;
    if (container === run.shell && container !== run.text && offset <= 1)
      return runs.start(run) + (offset ? run.width : 0);
    throw Error('selection outside the editor');
  }
  function nextRun(run: TextRun) {
    let sibling = run.shell.nextSibling;
    while (sibling && extraNodes.has(sibling)) sibling = sibling.nextSibling;
    return sibling ? byNode.get(sibling) : undefined;
  }
  function previousRun(run: TextRun) {
    let sibling = run.shell.previousSibling;
    while (sibling && extraNodes.has(sibling)) sibling = sibling.previousSibling;
    return sibling ? byNode.get(sibling) : undefined;
  }
  /** Queue only ranges whose backing Text moved or vanished. Pure interior replaceData
   * leaves native Ranges on the live node and therefore produces no repartition signal. */
  function damage(start: number, end: number) {
    if (observers.size) damageIntervals.push([start, end]);
  }
  function publishDamage(styleOnly = false) {
    if (deferDamage || !damageIntervals.length) return;
    const intervals = damageIntervals.sort((a, b) => a[0] - b[0]);
    damageIntervals = [];
    let [start, end] = intervals[0];
    for (let i = 1; i < intervals.length; i++) {
      const [nextStart, nextEnd] = intervals[i];
      if (nextStart <= end) end = Math.max(end, nextEnd);
      else {
        observers.notifyEligibleListeners([start, end, styleOnly], ignoreCounter, ignoreCounter);
        start = nextStart;
        end = nextEnd;
      }
    }
    observers.notifyEligibleListeners([start, end, styleOnly], ignoreCounter, ignoreCounter);
  }
  function addMember(key: string, run: TextRun) {
    const active = members.get(key) ?? new Set<TextRun>();
    active.add(run);
    members.set(key, active);
  }
  function dropMember(key: string, run: TextRun) {
    const active = members.get(key);
    active?.delete(run);
    if (!active?.size) members.delete(key);
  }
  /** Preserve one flat editable surface. A wrapper expresses the union of active styles.
   * Multiple independent bold descriptors keep the same painted weight until the last retires. */
  function paintRun(run: TextRun) {
    if (!run.styles.size) {
      if (run.shell !== run.text) {
        const start = runs.start(run);
        damage(start, start + run.width);
        run.shell.parentNode!.replaceChild(run.text, run.shell);
        byNode.delete(run.shell);
        run.shell = run.text;
      }
      return;
    }
    if (run.shell === run.text) {
      const start = runs.start(run);
      damage(start, start + run.width);
      const span = doc.createElement('span');
      run.text.replaceWith(span);
      span.appendChild(run.text);
      run.shell = span;
      byNode.set(span, run);
    }
    const span = run.shell as HTMLElement;
    const style = composeRunStyle(run.styles.values());
    if (span.style.verticalAlign !== style.align) span.style.verticalAlign = style.align;
    if (span.style.fontSize !== style.size) span.style.fontSize = style.size;
    if (span.style.fontWeight !== style.weight) span.style.fontWeight = style.weight;
    if (span.style.fontStyle !== style.face) span.style.fontStyle = style.face;
    if (span.style.color !== style.color) span.style.color = style.color;
  }
  /** Split at an interior gap. Native splitText preserves native Ranges in plain text.
   * A moved styled suffix explicitly reports its new node to the occurrence's range owners. */
  function splitAt(unit: number): TextRun | undefined {
    const { run, offset } = runs.locate(unit);
    if (!offset) return run;
    if (offset === run.width) return nextRun(run);
    const suffix = run.text.splitText(offset);
    const tail = new TextRun(suffix, new Map(run.styles));
    if (run.shell !== run.text) {
      surface.insertBefore(suffix, run.shell.nextSibling);
      damage(unit, unit + tail.width);
    }
    runs.resize(run);
    runs.insert(run, tail, 'after');
    byNode.set(suffix, tail);
    for (const key of tail.styles.keys()) addMember(key, tail);
    paintRun(tail);
    return tail;
  }
  /** Detach a cluster's mounted nodes only. Its region objects retain identity
   * for a subsequent reattachment after the native splice. */
  function detachCluster(cluster: ExperimentalCluster) {
    clusters.delete(cluster.unit);
    for (const node of [...cluster.slots, ...cluster.regions.map(region => region.node)]) {
      extraNodes.delete(node);
      node.remove();
    }
  }
  /** Split only the native run at this seam and mount alternating empty slots
   * and indivisible region nodes. No marker enters RunDirectory. */
  function mountCluster(unit: number, regions: ExperimentalRegion[]) {
    const right = splitAt(unit);
    const slot = () => doc.createTextNode('');
    const cluster = {unit, regions: [...regions].sort((a,b)=>a.order-b.order), slots:regions.map(slot).concat(slot())};
    clusters.set(unit,cluster);
    const append = (node: Node, side: number, marker: boolean) => {
      extraNodes.set(node,{cluster,side,marker});
      surface.insertBefore(node,right?.shell ?? null);
    };
    cluster.regions.forEach((region,index)=>{
      append(cluster.slots[index],index,false);
      append(region.node,index,true);
    });
    append(cluster.slots[cluster.regions.length],cluster.regions.length,false);
  }
  /** Group only the small active experimental region set by canonical gap.
   * Retain coincident unchanged clusters and merge native runs at retired seams. */
  function setExperimentalRegions(regions: readonly ExperimentalRegion[]) {
    const requested = new Map<number,ExperimentalRegion[]>();
    for (const region of regions) {
      if (region.unit<0 || region.unit>length() || !Number.isInteger(region.unit)) throw Error('Invalid effect gap');
      const group = requested.get(region.unit) ?? [];
      group.push(region); requested.set(region.unit,group);
    }
    const changed: number[] = [];
    deferDamage = true;
    try {
      for (const cluster of [...clusters.values()]) {
        const next = requested.get(cluster.unit);
        if (next && next.length===cluster.regions.length &&
            cluster.regions.every(region=>next.includes(region))) {requested.delete(cluster.unit);continue;}
        detachCluster(cluster);changed.push(cluster.unit);
      }
      for (const unit of changed) {
        const right = splitAt(unit);
        const left = right && previousRun(right);
        if (left) joinNext(left);
      }
      for (const [unit,group] of requested) mountCluster(unit,group);
    } finally { deferDamage=false; }
    publishDamage(true);
  }
  /** Return only native range intervals. Markers at the exclusive end or
   * interior boundaries stay outside CSS Highlight geometry. */
  function nativeRangeParts(start: number,end: number) {
    const cuts = [...clusters.keys()].filter(unit=>unit>start&&unit<end).sort((a,b)=>a-b);
    const parts: Range[] = [];
    for (const stop of [...cuts,end]) {
      if (stop<=start) continue;
      const a=nativeBoundaryAt(start);
      const located=runs.locate(stop);
      const left=located.offset===0 ? previousRun(located.run) : undefined;
      const b=left ? {node:left.text,offset:left.width} : {node:located.run.text,offset:located.offset};
      const range=doc.createRange();
      range.setStart(a.node,a.offset);range.setEnd(b.node,b.offset);
      parts.push(range);start=stop;
    }
    return parts;
  }
  function sameMembers(a: TextRun, b: TextRun) {
    return (
      a.styles.size === b.styles.size && [...a.styles.keys()].every((key) => b.styles.has(key))
    );
  }
  function retireRun(run: TextRun) {
    for (const key of run.styles.keys()) dropMember(key, run);
    byNode.delete(run.text);
    byNode.delete(run.shell);
    run.shell.parentNode!.removeChild(run.shell);
    runs.remove(run);
  }
  /** Merge adjacent runs only when all keyed contributions agree. Fewer native runs
   * preserve browser shaping. Repair native range endpoints previously held inside the right run. */
  function joinNext(left: TextRun) {
    const right = nextRun(left);
    if (!right || left.shell.nextSibling !== right.shell || !sameMembers(left, right)) return;
    // Move the smaller piece. Prepending to a surviving suffix keeps that suffix's
    // native range endpoints attached; only the removed node and join gap need repair.
    const start = runs.start(left);
    if (left.width < right.width) {
      damage(start, start + left.width);
      right.text.insertData(0, left.text.data);
      retireRun(left);
      runs.resize(right);
    } else {
      damage(start + left.width, start + left.width + right.width);
      left.text.appendData(right.text.data);
      retireRun(right);
      runs.resize(left);
    }
  }
  /** Capture native direction before wrappers move their text. Restore only if the DOM
   * operation displaced either endpoint, avoiding focus/caret changes in another occurrence. */
  function keepDirectedSelection(mutate: () => void) {
    const sel = doc.getSelection();
    const active = doc.activeElement;
    let saved: [ReturnType<typeof visualPositionAt>,ReturnType<typeof visualPositionAt>] | undefined;
    // Chromium can leave the last Text selection installed after focus moves to
    // a control. setBaseAndExtent on that old selection would refocus contenteditable
    // when a mark changes its run boundaries. Only repair a live Text selection.
    if ((active === surface || active === doc.body) && sel &&
        surface.contains(sel.anchorNode) && surface.contains(sel.focusNode)) {
      try {
        saved = [
          visualPositionAt(sel.anchorNode, sel.anchorOffset),
          visualPositionAt(sel.focusNode, sel.focusOffset),
        ];
      } catch {
        /* provisional DOM */
      }
    }
    mutate();
    if (saved && sel) {
      const a = visualBoundaryAt(saved[0].unit,saved[0].side),
        b = visualBoundaryAt(saved[1].unit,saved[1].side);
      if (
        sel.anchorNode !== a.node ||
        sel.anchorOffset !== a.offset ||
        sel.focusNode !== b.node ||
        sel.focusOffset !== b.offset
      ) {
        sel.setBaseAndExtent(a.node, a.offset, b.node, b.offset);
      }
    }
    publishDamage(true);
  }
  /** Install the last declaration per changed Segment for this Layout. Partition
   * the old projection first so every affected run has one comparable before/after
   * style. Declarations masked by a winner still enter the reverse index. Return
   * whether shaping changed. No geometry read or unrelated run scan is needed. */
  /* <site id="presentation.reconcile-native" contributes="assertion:CollectivePresentationCoherence assertion:EffectivePresentationEconomy"/> */
  function reconcileRunStyles(changes: ReadonlyMap<string, StyleRequest | null>) {
    if (deferred) {
      for (const [key, request] of changes) deferred.set(key, request);
      return false;
    }
    for (const request of changes.values()) {
      if (!request) continue;
      const { start, end } = request;
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end < start || end > length())
        throw Error('Invalid projected style interval');
    }
    let metricsChanged = false;
    keepDirectedSelection(() => {
      for (const request of changes.values()) {
        if (!request || request.start === request.end) continue;
        splitAt(request.start);
        splitAt(request.end);
      }
      const initial = new Map<TextRun, ReturnType<typeof composeRunStyle>>();
      function rememberInstalledStyle(run: TextRun) {
        if (!initial.has(run)) initial.set(run, composeRunStyle(run.styles.values()));
      }
      for (const [key, request] of changes) {
        const previous = new Set(members.get(key));
        if (request && request.start < request.end) {
          const first = runs.locate(request.start).run;
          const after = request.end === length() ? undefined : runs.locate(request.end).run;
          for (let run: TextRun | undefined = first; run && run !== after; run = nextRun(run)) {
            previous.delete(run);
            if (run.styles.get(key) === request.style) continue;
            rememberInstalledStyle(run);
            run.styles.set(key, request.style);
            addMember(key, run);
          }
        }
        for (const run of previous) {
          rememberInstalledStyle(run);
          run.styles.delete(key);
          dropMember(key, run);
        }
      }
      for (const [run, old] of initial) {
        const next = composeRunStyle(run.styles.values());
        if (old.weight !== next.weight || old.face !== next.face || old.align !== next.align ||
            (old.size || '1em') !== (next.size || '1em')) metricsChanged = true;
        paintRun(run);
      }
      for (const run of initial.keys()) {
        if (!byNode.has(run.text)) continue;
        const previous = previousRun(run);
        joinNext(run);
        if (previous && byNode.has(previous.text)) joinNext(previous);
      }
    });
    return metricsChanged;
  }
  function setRunStyle(key: string, start: number, end: number, style: RunStyle) {
    reconcileRunStyles(new Map([[key, { start, end, style }]]));
  }
  function removeRunStyle(key: string) {
    reconcileRunStyles(new Map([[key, null]]));
  }
  /** Patch the admitted UTF-16 replacement. Interior edits change one Text and one directory
   * path. At style boundaries preserve shared interior coverage, exclude inserted edge text,
   * and cover fully replaced extents. Admitted exceptional policies can then update their keys. */
  function replaceNativeData(at: number, removed: number, inserted: string) {
    const { run, offset } = runs.locate(at);
    if (!Number.isInteger(removed) || removed < 0 || at + removed > length())
      throw Error('Invalid text projection cut');
    if ((runs.count === 1 && !run.styles.size) || (offset > 0 && offset + removed < run.width)) {
      run.text.replaceData(offset, removed, inserted);
      runs.resize(run);
      return;
    }
    const first = splitAt(at);
    const after = splitAt(at + removed);
    // Splitting the old DOM can move a styled suffix. Express that damage in the
    // post-splice frame before merging or publishing the new DOM's own damage.
    for (const interval of damageIntervals) {
      const [start, end] = interval;
      const delta = inserted.length - removed;
      interval[0] = start <= at ? start : start >= at + removed ? start + delta : at;
      interval[1] = end < at ? end : end >= at + removed ? end + delta : at + inserted.length;
    }
    const left = first ? previousRun(first) : runs.locate(length()).run;
    const deleted: TextRun[] = [];
    const counts = new Map<string, number>();
    for (let item = first; item && item !== after; item = nextRun(item)) {
      deleted.push(item);
      for (const key of item.styles.keys()) counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const styles = new Map<string, RunStyle>();
    if (inserted) {
      for (const [key, style] of left?.styles ?? [])
        if (after?.styles.has(key)) styles.set(key, style);
      for (const item of deleted)
        for (const [key, style] of item.styles) {
          if (counts.get(key) === members.get(key)?.size) styles.set(key, style);
        }
    }
    const needsNode = !!inserted || (!left && !after);
    let replacement: TextRun | undefined;
    if (needsNode) {
      replacement = new TextRun(doc.createTextNode(inserted), styles);
      const neighbour = first ?? left!;
      surface.insertBefore(replacement.text, first?.shell ?? null);
      runs.insert(neighbour, replacement, first ? 'before' : 'after');
      byNode.set(replacement.text, replacement);
      for (const key of styles.keys()) addMember(key, replacement);
      paintRun(replacement);
    }
    for (const item of deleted) retireRun(item);
    if (replacement) joinNext(replacement);
    if (left) joinNext(left);
    if (deleted.length) damage(at, at + inserted.length);
    publishDamage();
  }
  /** Adapt the ordinary local native splice for active regions. Clusters
   * strictly outside the cut keep their mounted nodes; touched clusters are
   * reattached at their rebased gaps after the actual weighted-run edit. */
  function replaceData(at: number, removed: number, inserted: string) {
    const destinations = nextRegionPositions;
    nextRegionPositions = undefined;
    if (!clusters.size) {replaceNativeData(at,removed,inserted);return;}
    const end=at+removed, touched:ExperimentalRegion[]=[], shifted:ExperimentalCluster[]=[];
    deferDamage=true;
    try {
      for (const cluster of [...clusters.values()]) {
        const ordinaryGap = cluster.unit > end ? cluster.unit + inserted.length - removed : cluster.unit;
        const entries = cluster.regions.map(region=>({
          region,
          unit: destinations?.get(region) ?? (
            cluster.unit>=at && cluster.unit<=end ? at+(region.affinity==='after'?inserted.length:0) : ordinaryGap
          ),
        }));
        if ((cluster.unit>=at && cluster.unit<=end) || entries.some(entry=>entry.unit!==ordinaryGap)) {
          detachCluster(cluster);
          for (const {region,unit} of entries) {region.unit=unit;touched.push(region);}
        } else if (cluster.unit>end) {
          clusters.delete(cluster.unit);
          cluster.unit=ordinaryGap;
          for (const region of cluster.regions) region.unit=cluster.unit;
          shifted.push(cluster);
        }
      }
      for (const cluster of shifted) clusters.set(cluster.unit,cluster);
      replaceNativeData(at,removed,inserted);
      const byGap=new Map<number,ExperimentalRegion[]>();
      for (const region of touched) {
        const group=byGap.get(region.unit)??[];group.push(region);byGap.set(region.unit,group);
      }
      for (const [unit,group] of byGap) {
        const resident=clusters.get(unit);
        if (resident) {detachCluster(resident);group.push(...resident.regions);}
        mountCluster(unit,group);
      }
    } finally {deferDamage=false;}
    publishDamage();
  }
  /** Return the selected UTF-16 slice for clipboard or input. Read only covering Text nodes. */
  function substringData(start: number, count: number) {
    if (!Number.isInteger(count) || count < 0) throw Error('Invalid substring width');
    const { run, offset } = runs.locate(start);
    if (count <= run.width - offset) return run.text.substringData(offset, count);
    const pieces = [run.text.substringData(offset, run.width - offset)];
    let remaining = count - (run.width - offset);
    for (let item = nextRun(run); item && remaining > 0; item = nextRun(item)) {
      pieces.push(item.text.substringData(0, Math.min(remaining, item.width)));
      remaining -= item.width;
    }
    return pieces.join('');
  }
  /** Recover retained run identities after the browser provisionally changed the DOM.
   * The supplied source is the committed, pre-splice UTF-16 text for these run widths. */
  function recover(text: string) {
    if (text.length !== length())
      throw Error('Native recovery source does not match the committed projection');
    const retained=[...clusters.values()].map(cluster=>({unit:cluster.unit,regions:cluster.regions}));
    for (const cluster of [...clusters.values()]) detachCluster(cluster);
    const fragment = doc.createDocumentFragment();
    let at = 0;
    for (const run of runs.orderedRuns()) {
      run.text.data = text.slice(at, at + run.width);
      at += run.width;
      if (run.shell !== run.text) (run.shell as HTMLElement).replaceChildren(run.text);
      fragment.append(run.shell);
    }
    surface.replaceChildren(fragment);
    for (const group of retained) mountCluster(group.unit,group.regions);
    const queued = deferred;
    deferred = undefined;
    for (const [key, command] of queued ?? []) {
      if (command) setRunStyle(key, command.start, command.end, command.style);
      else removeRunStyle(key);
    }
    damage(0, length());
    publishDamage();
  }
  return {
    length,
    boundaryAt,
    visualBoundaryAt,
    visualPositionAt,
    setExperimentalRegions,
    experimentalRegionsAt(unit:number) {return clusters.get(unit)?.regions ?? [];},
    /** Accept one scoped splice's proven destination map, in post-edit UTF-16
     * coordinates. Native patch consumes it once; no canonical mutation here. */
    experimentalPlaceOnNextSplice(positions: ReadonlyMap<ExperimentalRegion,number>) {
      nextRegionPositions = positions;
    },
    nativeRangeParts,
    offsetAt,
    substringData,
    replaceData,
    recover,
    reconcileRunStyles,
    setRunStyle,
    removeRunStyle,
    suspendStyles() {
      deferred ??= new Map();
    },
    subscribeRepartition(listener: RepartitionListener) {
      return observers.registerListener(([start, end, styleOnly]) => listener(start, end, styleOnly));
    },
    dispose() {
      for (const cluster of [...clusters.values()]) detachCluster(cluster);
      observers.withdrawAndCloseListeners(ignoreCounter);
      members.clear();
      deferred?.clear();
    },
  };
}
export type TextProjection = ReturnType<typeof createTextProjection>;
