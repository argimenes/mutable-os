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
type RepartitionListener = (startUnit: number, endUnit: number) => void;
interface StyleRequest {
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
  for (const style of styles) {
    if (style.fontWeight) weight = style.fontWeight;
    if (style.fontStyle) face = style.fontStyle;
    if (style.verticalAlign) align = style.verticalAlign;
    if (
      style.fontScale !== undefined &&
      (!winner ||
        (style.order ?? 0) > (winner.order ?? 0) ||
        (style.order === winner.order && style.fontScale > winner.fontScale!))
    )
      winner = style;
  }
  const scale = (winner?.fontScale ?? 1) * (align ? 0.78 : 1);
  return { weight, face, align, size: winner || align ? scale + 'em' : '' };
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
  const observers = new Channel<readonly [number, number]>();
  /** A native draft can split arbitrary spans. Last request per key waits for canonical DOM recovery. */
  let deferred: Map<string, StyleRequest | null> | undefined;
  /** Intervals changed by the current local DOM operation. Separate old/new coverage can
   * be far apart, so its intervening unchanged runs must not trigger native Range repair. */
  let damageIntervals: [startUnit: number, endUnit: number][] = [];

  const length = () => runs.root.units;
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
      surface.childNodes.length !== runs.count
    ) {
      throw Error('native text shape changed');
    }
    if (container === surface) {
      if (offset > runs.count) throw Error('selection outside the editor');
      if (offset === runs.count) return length();
      const following = byNode.get(surface.childNodes[offset]);
      if (!following || following.shell !== surface.childNodes[offset])
        throw Error('native text shape changed');
      return runs.start(following);
    }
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
    const sibling = run.shell.nextSibling;
    return sibling ? byNode.get(sibling) : undefined;
  }
  function previousRun(run: TextRun) {
    const sibling = run.shell.previousSibling;
    return sibling ? byNode.get(sibling) : undefined;
  }
  /** Queue only ranges whose backing Text moved or vanished. Pure interior replaceData
   * leaves native Ranges on the live node and therefore produces no repartition signal. */
  function damage(start: number, end: number) {
    if (observers.size) damageIntervals.push([start, end]);
  }
  function publishDamage() {
    if (!damageIntervals.length) return;
    const intervals = damageIntervals.sort((a, b) => a[0] - b[0]);
    damageIntervals = [];
    let [start, end] = intervals[0];
    for (let i = 1; i < intervals.length; i++) {
      const [nextStart, nextEnd] = intervals[i];
      if (nextStart <= end) end = Math.max(end, nextEnd);
      else {
        observers.notifyEligibleListeners([start, end], ignoreCounter, ignoreCounter);
        start = nextStart;
        end = nextEnd;
      }
    }
    observers.notifyEligibleListeners([start, end], ignoreCounter, ignoreCounter);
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
    if (!right || !sameMembers(left, right)) return;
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
    let saved: [number, number] | undefined;
    if (sel && surface.contains(sel.anchorNode) && surface.contains(sel.focusNode)) {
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
    publishDamage();
  }
  /** Change coverage by this key only. Split boundaries in the requested extent and
   * reconcile its previous members. An unrelated style or Block is never enumerated. */
  function setRunStyle(key: string, start: number, end: number, style: RunStyle) {
    if (deferred) {
      deferred.set(key, { start, end, style });
      return;
    }
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < 0 ||
      end < start ||
      end > length()
    )
      throw Error('Invalid projected style interval');
    if (start === end) {
      removeRunStyle(key);
      return;
    }
    keepDirectedSelection(() => {
      const first = splitAt(start)!;
      const after = splitAt(end);
      const prior = new Set(members.get(key));
      const touched = new Set<TextRun>();
      for (let run: TextRun | undefined = first; run && run !== after; run = nextRun(run)) {
        const previous = run.styles.get(key);
        prior.delete(run);
        if (
          previous?.fontWeight === style.fontWeight &&
          previous?.fontStyle === style.fontStyle &&
          previous?.verticalAlign === style.verticalAlign &&
          previous?.fontScale === style.fontScale &&
          previous?.order === style.order &&
          previous
        )
          continue;
        run.styles.set(key, style);
        addMember(key, run);
        paintRun(run);
        touched.add(run);
      }
      for (const run of prior) {
        dropMember(key, run);
        run.styles.delete(key);
        paintRun(run);
        touched.add(run);
      }
      mergeTouched(touched);
    });
  }
  /** Compare the effective native presentation before replacing one installed
   * declaration at fixed coverage. Traverse only its reverse-indexed member runs.
   * A previously invisible contribution needs fresh coverage on first activation. */
  function changesMemberMetrics(key: string, next: RunStyle | undefined) {
    const covered = members.get(key);
    if (!covered) return !!next;
    for (const run of covered) {
      const before = composeRunStyle(run.styles.values());
      const declarations = new Map(run.styles);
      if (next) declarations.set(key, next);
      else declarations.delete(key);
      const after = composeRunStyle(declarations.values());
      if (
        before.weight !== after.weight ||
        before.face !== after.face ||
        before.align !== after.align ||
        before.size !== after.size
      )
        return true;
    }
    return false;
  }
  function mergeTouched(touched: Set<TextRun>) {
    for (const run of touched) {
      if (!byNode.has(run.text)) continue;
      const previous = previousRun(run);
      joinNext(run);
      if (previous && byNode.has(previous.text)) joinNext(previous);
    }
  }
  function removeRunStyle(key: string) {
    if (deferred) {
      deferred.set(key, null);
      return;
    }
    const covered = members.get(key);
    if (!covered) return;
    keepDirectedSelection(() => {
      members.delete(key);
      for (const run of covered) {
        run.styles.delete(key);
        paintRun(run);
      }
      mergeTouched(covered);
    });
  }
  /** Patch the admitted UTF-16 replacement. Interior edits change one Text and one directory
   * path. At style boundaries preserve shared interior coverage, exclude inserted edge text,
   * and cover fully replaced extents. Admitted exceptional policies can then update their keys. */
  function replaceData(at: number, removed: number, inserted: string) {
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
    recover,
    changesMemberMetrics,
    setRunStyle,
    removeRunStyle,
    suspendStyles() {
      deferred ??= new Map();
    },
    subscribeRepartition(listener: RepartitionListener) {
      return observers.registerListener(([start, end]) => listener(start, end));
    },
    dispose() {
      observers.withdrawAndCloseListeners(ignoreCounter);
      members.clear();
      deferred?.clear();
    },
  };
}
export type TextProjection = ReturnType<typeof createTextProjection>;
