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

  // Sparse generated shells occupy no canonical UTF-16 units in RunDirectory.
  // Only mounted occurrence effects are held here. Their participant owns nodes.
  const generated = new Map<HTMLElement, number>();
  const length = () => runs.root.units;
  function generatedBoundary(node: Node | null): number | undefined {
    if (!node) return;
    const element = node.nodeType === 1 ? node : node.parentElement;
    if (element && generated.has(element as HTMLElement)) return generated.get(element as HTMLElement);
  }
  function clearGeneratedRuns(deferDamage = false) {
    if (!generated.size) return;
    const neighbours = new Set<TextRun>();
    for (const marker of generated.keys()) {
      const previous = marker.previousSibling && byNode.get(marker.previousSibling);
      if (previous) neighbours.add(previous);
      marker.remove();
    }
    generated.clear();
    for (const run of neighbours) if (byNode.has(run.text)) joinNext(run);
    if (!deferDamage) publishDamage();
  }
  function setGeneratedRuns(items: readonly {element: HTMLElement; unit: number}[]) {
    keepDirectedSelection(() => {
      clearGeneratedRuns();
      for (const item of items) {
        const following = splitAt(item.unit);
        item.element.contentEditable = 'false';
        surface.insertBefore(item.element, following?.shell ?? null);
        generated.set(item.element, item.unit);
      }
    });
    publishDamage();
  }
  function generatedSide(element: HTMLElement): 'before' | 'after' | undefined {
    const selection = doc.getSelection();
    if (!selection?.isCollapsed || !generated.has(element) || !selection.focusNode) return;
    try {
      if (offsetAt(selection.focusNode,selection.focusOffset) !== generated.get(element)) return;
      const boundary = doc.createRange();
      boundary.setStartBefore(element); boundary.collapse(true);
      return boundary.comparePoint(selection.focusNode, selection.focusOffset) <= 0 ? 'before' : 'after';
    } catch { return undefined; }
  }
  function placeGeneratedSide(element: HTMLElement, side: 'before' | 'after') {
    if (!generated.has(element)) return;
    const range = doc.createRange();
    if (side === 'before') range.setStartBefore(element); else range.setStartAfter(element);
    range.collapse(true);
    const selection = doc.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  }
  function boundaryAt(unit: number) {
    const { run, offset } = runs.locate(unit);
    return { node: run.text, offset };
  }
  /** Reject provisional or foreign boundaries. Validate this run and the direct-child count
   * locally; recovery reconstructs the complete projection only on actual native damage. */
  function offsetAt(container: Node | null, offset: number): number {
    if (
      !Number.isInteger(offset) ||
      offset < 0 ||
      !container ||
      surface.childNodes.length !== runs.count + generated.size
    ) {
      throw Error('native text shape changed');
    }
    if (container === surface) {
      if (offset > surface.childNodes.length) throw Error('selection outside the editor');
      if (offset === surface.childNodes.length) return length();
      const generatedUnit = generatedBoundary(surface.childNodes[offset]);
      if (generatedUnit !== undefined) return generatedUnit;
      const following = byNode.get(surface.childNodes[offset]);
      if (!following || following.shell !== surface.childNodes[offset])
        throw Error('native text shape changed');
      return runs.start(following);
    }
    const generatedUnit = generatedBoundary(container);
    if (generatedUnit !== undefined) return generatedUnit;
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
    while (sibling && generated.has(sibling as HTMLElement)) sibling = sibling.nextSibling;
    return sibling ? byNode.get(sibling) : undefined;
  }
  function previousRun(run: TextRun) {
    let sibling = run.shell.previousSibling;
    while (sibling && generated.has(sibling as HTMLElement)) sibling = sibling.previousSibling;
    return sibling ? byNode.get(sibling) : undefined;
  }
  /** Queue only ranges whose backing Text moved or vanished. Pure interior replaceData
   * leaves native Ranges on the live node and therefore produces no repartition signal. */
  function damage(start: number, end: number) {
    if (observers.size) damageIntervals.push([start, end]);
  }
  function publishDamage(styleOnly = false) {
    if (!damageIntervals.length) return;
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
    let saved: [number, number] | undefined;
    // Chromium can leave the last Text selection installed after focus moves to
    // a control. setBaseAndExtent on that old selection would refocus contenteditable
    // when a mark changes its run boundaries. Only repair a live Text selection.
    if ((active === surface || active === doc.body) && sel &&
        surface.contains(sel.anchorNode) && surface.contains(sel.focusNode)) {
      try {
        saved = [
          offsetAt(sel.anchorNode, sel.anchorOffset),
          offsetAt(sel.focusNode, sel.focusOffset),
        ];
      } catch {
        /* provisional DOM */
      }
    }
    mutate();
    if (saved && sel) {
      const a = boundaryAt(saved[0]),
        b = boundaryAt(saved[1]);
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
  /** Move unpublished run damage through the same admitted UTF-16 splice. */
  function rebaseDamage(at:number,removed:number,insertedLength:number) {
    for (const interval of damageIntervals) {
      const [start,end]=interval;
      const delta=insertedLength-removed;
      interval[0]=start<=at?start:start>=at+removed?start+delta:at;
      interval[1]=end<at?end:end>=at+removed?end+delta:at+insertedLength;
    }
  }
  /** Patch the admitted UTF-16 replacement. Interior edits change one Text and one directory
   * path. At style boundaries preserve shared interior coverage, exclude inserted edge text,
   * and cover fully replaced extents. Admitted exceptional policies can then update their keys. */
  function replaceData(at: number, removed: number, inserted: string, deferDamage = false) {
    const { run, offset } = runs.locate(at);
    if (!Number.isInteger(removed) || removed < 0 || at + removed > length())
      throw Error('Invalid text projection cut');
    if ((runs.count === 1 && !run.styles.size) || (offset > 0 && offset + removed < run.width)) {
      run.text.replaceData(offset, removed, inserted);
      runs.resize(run);
      rebaseDamage(at,removed,inserted.length);
      if (!deferDamage) publishDamage();
      return;
    }
    const first = splitAt(at);
    const after = splitAt(at + removed);
    rebaseDamage(at, removed, inserted.length);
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
    if (!deferDamage) publishDamage();
  }
  /** Apply both native seam patches before any repartition observer receives damage. */
  function replaceSurroundData(splices: readonly [import('../sdk.ts').Splice, import('../sdk.ts').Splice]) {
    for (const splice of splices) replaceData(splice.unit, splice.removed.length, splice.inserted, true);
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
    clearGeneratedRuns();
    if (text.length !== length())
      throw Error('Native recovery source does not match the committed projection');
    const fragment = doc.createDocumentFragment();
    let at = 0;
    for (const run of runs.orderedRuns()) {
      run.text.data = text.slice(at, at + run.width);
      at += run.width;
      if (run.shell !== run.text) (run.shell as HTMLElement).replaceChildren(run.text);
      fragment.append(run.shell);
    }
    surface.replaceChildren(fragment);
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
    offsetAt,
    substringData,
    replaceData,
    replaceSurroundData,
    setGeneratedRuns,
    clearGeneratedRuns,
    hasGeneratedRuns: () => generated.size > 0,
    generatedSide,
    placeGeneratedSide,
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
      clearGeneratedRuns();
      observers.withdrawAndCloseListeners(ignoreCounter);
      members.clear();
      deferred?.clear();
    },
  };
}
export type TextProjection = ReturnType<typeof createTextProjection>;
