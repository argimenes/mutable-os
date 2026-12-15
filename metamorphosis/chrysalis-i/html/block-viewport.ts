/** Present one ordered role through a scroller's viewport. This host owns
 * estimated row extents, spacers and input pins. The existing role view owns
 * mounted children and the native writer continues to own the logical graph.
 *
 * Glossary
 * [Viewport](../../ontology/glossary.md#term-viewport) — This mount's visible CSS-pixel extent.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — A child view with local input and geometry.
 * [Ref](../../ontology/glossary.md#term-ref) — The owner-qualified identity behind one row.
 */
import type { Ref } from '../sdk.ts';
import type { FrameScope } from './frame-coordinator.ts';

interface MountedRow {
  /** Resolved child wrapper, in native flow. */ element: HTMLElement;
  /** Retire the child and descendant presentation resources. */ releaseOccurrence(): void;
}
export interface BlockViewport {
  /** Raise one exact logical child synchronously for an impending focus or inspection. */
  reveal(ref: Ref): boolean;
  /** Retain the one root child that owns this pane's dormant input bookmark. */
  keepReadingPosition(ref?: Ref): void;
  /** Reconcile the role's logical children after an authored topology change.
   * The release phase removes departed occurrences before another parent mounts them. */
  setChildren(children: readonly Ref[], releaseOnly?: boolean): void;
  /** Close only this demand and its materialised views. */
  close(): void;
}

const keyOf = (ref: Ref) => JSON.stringify([ref.owner, ref.id]);
// Nominal height of one short Flint paragraph including its margins. This is
// an estimate for undisplayed rows, not a layout metric or a product limit.
const estimatedHeight = 44;
// CSS pixels above and below the visible content. Wheel and scrollbar movement
// share this policy. Focus and interaction pins can add disjoint rows.
const overscan = 180;

/** Keep an extent directory indexed by the current authored sibling order.
 * Prefix sums and inverse lookup are logarithmic. Only topology changes rebuild
 * the array. Measured row heights replace estimates without scanning other rows. */
function createExtentDirectory(heights: readonly number[]) {
  const count = heights.length;
  const values = Float64Array.from(heights);
  const sums = new Float64Array(count + 1);
  for (let i = 1; i <= count; i++) {
    sums[i] += values[i - 1];
    const parent = i + (i & -i);
    if (parent <= count) sums[parent] += sums[i];
  }
  /** CSS pixels from the role start to the indicated sibling boundary. */
  function offset(index: number): number {
    let total = 0;
    for (let i = index; i > 0; i -= i & -i) total += sums[i];
    return total;
  }
  /** Ordinal of the provisional row containing this role-relative CSS pixel. */
  function rowAt(pixel: number): number {
    let index = 0;
    let stride = 1;
    while (stride * 2 <= count) stride *= 2;
    for (; stride > 0; stride >>= 1) {
      const next = index + stride;
      if (next <= count && sums[next] <= pixel) {
        index = next;
        pixel -= sums[next];
      }
    }
    return Math.max(0, Math.min(index, count - 1));
  }
  /** Commit one measured outer height in CSS pixels. Ignore subpixel noise
   * below the browser's usual layout quantum. */
  function measure(index: number, height: number) {
    const delta = height - values[index];
    if (Math.abs(delta) < 1 / 64) return;
    values[index] = height;
    for (let i = index + 1; i <= count; i += i & -i) sums[i] += delta;
  }
  return { offset, rowAt, measure };
}

/** Mount a single role window. The host schedules through the parent view's
 * existing frame scope. Dimensions from ResizeObserver are installed in a batch.
 * This controller has no authored, storage or writer access. */
/* <site id="viewport.mount-demanded-role" contributes="assertion:ViewportWholeBlockPresentation"/> */
export function mountBlockViewport(options: {
  /** Parent of only this role's child wrappers. */ host: HTMLElement;
  /** The owning presentation's native scrollport. */ scroll: HTMLElement;
  /** Same Window cadence used by the mounted Text geometry. */ frame: FrameScope;
  /** Existing registered child mount and its independent cleanup. */
  mountChild(ref: Ref, parent: HTMLElement): MountedRow;
}): BlockViewport {
  const { host, scroll, frame, mountChild } = options;
  const doc = host.ownerDocument;
  const events = new AbortController();
  const flow = doc.createElement('div');
  flow.dataset.blockViewport = '';
  flow.style.overflowAnchor = 'none';
  host.append(flow);
  // The current native child order changes only on root topology publication.
  let children: readonly Ref[] = [];
  let ordinals = new Map<string, number>();
  /** Provisional CSS-pixel prefixes in the current native sibling order. */
  let extents = createExtentDirectory([]);
  // Last observed outer height keyed by Block. A retained footprint is only a
  // provisional scroll estimate while the owning wrapper is absent.
  const heights = new Map<string, number>();
  /** Occurrences owned by the current role window and input pins. */
  const mounted = new Map<string, MountedRow>();
  /** Current ResizeObserver samples waiting for the shared measure phase. */
  const measurements = new Map<string, number>();
  /** Reusable gap elements for the current role window. The pool follows demand. */
  const spacers: HTMLElement[] = [];
  const demandKey = {}, reconcileKey = {}, revealKey = {};
  /** Half-open, zero-based sibling window last requested by viewport demand. */
  let windowStart = 0, windowEnd = 0;
  let requested: string | undefined;
  /** Exact identity of the pane's retained input row, if any. */
  let readingPosition: string | undefined;
  let composing: string | undefined;
  let dragOrigin: string | undefined;
  let inputPins = new Set<string>();
  let active = true;

  /** Return the identity of the direct row containing a native input endpoint. */
  function keyForNode(node: Node | null): string | undefined {
    const element = node?.nodeType === 1 ? node as Element : node?.parentElement;
    const row = element?.closest<HTMLElement>('[data-viewport-row]');
    return row?.parentElement === flow ? row.dataset.viewportRow : undefined;
  }

  /** Demand changes only when an endpoint or owned interaction changes rows.
   * Ordinary same-row typing and selection motion add no viewport layout work. */
  function refreshInputPins() {
    const selection = doc.getSelection();
    const next = new Set<string>();
    for (const key of [keyForNode(doc.activeElement), keyForNode(selection?.anchorNode ?? null),
      keyForNode(selection?.focusNode ?? null), composing, dragOrigin])
      if (key !== undefined) next.add(key);
    if (next.size === inputPins.size && [...next].every(key => inputPins.has(key))) return;
    inputPins = next;
    scheduleDemand();
  }

  /** Keep still-wanted DOM attached and move existing wrappers where supported.
   * All gaps are ordinary aria-hidden spacers with role-local CSS-pixel heights. */
  function reconcileWindow() {
    if (!active) return;
    const wanted = new Set<number>();
    for (let i = windowStart; i < Math.min(windowEnd, children.length); i++) wanted.add(i);
    for (const key of [...inputPins, requested, readingPosition]) {
      const index = key === undefined ? undefined : ordinals.get(key);
      if (index !== undefined) wanted.add(index);
    }
    for (const [key] of mounted) {
      const index = ordinals.get(key);
      if (index === undefined || !wanted.has(index)) retireRow(key);
    }

    const nodes: HTMLElement[] = [];
    let preceding = 0, gapCount = 0;
    function appendGap(end: number) {
      if (preceding === end) return;
      const spacer = spacers[gapCount] ?? doc.createElement('div');
      if (!spacers[gapCount]) {
        spacer.setAttribute('aria-hidden', 'true');
        spacers.push(spacer);
      }
      gapCount++;
      const height = (extents.offset(end) - extents.offset(preceding)) + 'px';
      if (spacer.style.height !== height) spacer.style.height = height;
      nodes.push(spacer);
    }
    for (const index of [...wanted].sort((a, b) => a - b)) {
      appendGap(index);
      const ref = children[index], key = keyOf(ref);
      let row = mounted.get(key);
      if (!row) {
        row = mountChild(ref, flow);
        row.element.dataset.viewportRow = key;
        row.element.style.display = 'flow-root';
        mounted.set(key, row);
        resize.observe(row.element);
      }
      nodes.push(row.element);
      preceding = index + 1;
    }
    appendGap(children.length);
    for (const spare of spacers.splice(gapCount)) spare.remove();
    let before: Node | null = null;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const node = nodes[i];
      if (node.parentNode !== flow || node.nextSibling !== before) {
        if (node.isConnected && flow.isConnected && 'moveBefore' in flow && typeof flow.moveBefore === 'function')
          flow.moveBefore(node, before);
        else flow.insertBefore(node, before);
      }
      before = node;
    }
  }

  /** Retire only this row's DOM, observer and original view cleanup. Its stable
   * footprint stays as an estimate until the logical role changes or it remeasures. */
  function retireRow(key: string) {
    const row = mounted.get(key);
    if (!row) return;
    mounted.delete(key);
    measurements.delete(key);
    resize.unobserve(row.element);
    try { row.releaseOccurrence(); }
    finally { row.element.remove(); }
  }

  /** Read one scrollport and the role origin for this frame. Only ResizeObserver
   * samples from currently owned wrappers update the prefix directory. */
  function measureDemand() {
    if (!active || !scroll.clientHeight) return;
    const scrollTop = scroll.scrollTop;
    const visibleStart = scroll.getBoundingClientRect().top + scroll.clientTop -
      flow.getBoundingClientRect().top;
    const anchor = extents.rowAt(Math.max(0, visibleStart));
    const before = extents.offset(anchor);
    for (const [key, height] of measurements) {
      const index = ordinals.get(key);
      if (index === undefined || !mounted.has(key)) continue;
      heights.set(key, height);
      extents.measure(index, height);
    }
    measurements.clear();
    const correction = visibleStart > 0 ? extents.offset(anchor) - before : 0;
    const start = visibleStart + correction;
    windowStart = extents.rowAt(Math.max(0, start - overscan));
    windowEnd = children.length === 0 ? 0 : extents.rowAt(Math.max(0, start + scroll.clientHeight + overscan)) + 1;
    frame.enqueue('layout', reconcileKey, () => {
      reconcileWindow();
      if (correction && Math.abs(scroll.scrollTop - scrollTop) < 1) scroll.scrollTop = scrollTop + correction;
    });
  }
  function scheduleDemand() {
    frame.enqueue('measure', demandKey, measureDemand);
  }

  const resize = new ResizeObserver(entries => {
    for (const entry of entries) {
      const key = (entry.target as HTMLElement).dataset.viewportRow;
      if (key === undefined || mounted.get(key)?.element !== entry.target) continue;
      const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height;
      if (height > 0) measurements.set(key, height);
    }
    scheduleDemand();
  });
  resize.observe(scroll);
  const signal = events.signal;
  scroll.addEventListener('scroll', scheduleDemand, { signal, passive: true });
  flow.addEventListener('focusin', refreshInputPins, { signal });
  flow.addEventListener('focusout', () => queueMicrotask(() => {
    if (active) refreshInputPins();
  }), { signal });
  doc.addEventListener('selectionchange', refreshInputPins, { signal });
  flow.addEventListener('compositionstart', event => {
    composing = keyForNode(event.target as Node); refreshInputPins();
  }, { signal });
  flow.addEventListener('compositionend', () => { composing = undefined; refreshInputPins(); }, { signal });
  flow.addEventListener('pointerdown', event => {
    dragOrigin = keyForNode(event.target as Node); refreshInputPins();
  }, { signal });
  const releaseDrag = () => { dragOrigin = undefined; refreshInputPins(); };
  for (const name of ['pointerup', 'pointercancel'])
    doc.addEventListener(name, releaseDrag, { signal, capture: true });
  doc.defaultView?.addEventListener('blur', releaseDrag, { signal });

  return {
    setChildren(next, releaseOnly = false) {
      children = next;
      ordinals = new Map(next.map((ref, index) => [keyOf(ref), index]));
      for (const key of heights.keys()) if (!ordinals.has(key)) heights.delete(key);
      extents = createExtentDirectory(next.map(ref => heights.get(keyOf(ref)) ?? estimatedHeight));
      for (const key of mounted.keys()) if (!ordinals.has(key)) retireRow(key);
      if (!releaseOnly) {
        if (!windowEnd && next.length) windowEnd = 1;
        reconcileWindow();
        scheduleDemand();
      }
    },
    reveal(ref) {
      const key = keyOf(ref);
      if (!active || !ordinals.has(key)) return false;
      if (mounted.has(key)) return true;
      requested = key;
      reconcileWindow();
      frame.enqueue('paint', revealKey, () => {
        requested = undefined;
        scheduleDemand();
      });
      return true;
    },
    keepReadingPosition(ref) {
      const key = ref && keyOf(ref);
      if (!active || key === readingPosition) return;
      readingPosition = key;
      scheduleDemand();
    },
    close() {
      if (!active) return;
      active = false;
      events.abort();
      resize.disconnect();
      for (const key of mounted.keys()) retireRow(key);
      flow.remove();
    },
  };
}
