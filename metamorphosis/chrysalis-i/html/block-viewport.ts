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
type RowMode = 'ordinary' | 'temporary' | 'cue';
/** The view supplies semantics only. All pixel accounting stays with the viewport. */
interface RowOwner {
  /** Current pure projection lookup in this occurrence. */
  mode(ref: Ref): RowMode;
  /** Install an accessible substitute only for a demanded omitted row. */
  mountCue(ref: Ref, host: HTMLElement, lifetime: AbortSignal): void | (() => void);
  /** Actual visible edges in pane CSS pixels, sampled before Layout. */
  onReading(sample: { readonly rows: readonly RowGeometry[]; readonly movement: number; readonly height: number }): void;
  /** The viewport itself has closed. A single retirement does not end demand. */
  onLoss(): void;
}
interface TransientRows {
  /** Reconcile exact root changes. A landmark reads the same native edge before and after. */
  change(refs: readonly Ref[], landmark?: () => number | undefined): void;
  /** Discard a damaged natural estimate even when the row is absent. */
  invalidateOrdinary(ref: Ref): void;
  /** Withdraw all contributions and resume ordinary observation. */
  release(): void;
}
export interface BlockViewport {
  /** Exclusive per occurrence, including the compatible singular entry. */
  beginTransientRows(owner: RowOwner): TransientRows | undefined;
  /** Borrow the mounted root child's temporary in-flow height. One claimant per
   * viewport. Loss revokes the claim before making an absent spacer. */
  beginTransientExtent(rootChild: Ref, onLoss: () => void): {
    /** Natural geometry may have changed, even inside a currently hidden branch. */
    invalidateOrdinary(): void;
    /** Drop the temporary contribution and await an actual ordinary sample. */
    release(): void;
  } | undefined;
  /** Raise one exact logical child synchronously for an impending focus or inspection. */
  reveal(ref: Ref): boolean;
  /** Retain the one root child that owns this pane's dormant input bookmark. */
  keepReadingPosition(ref?: Ref): void;
  /** Reconcile the role's logical children after an authored topology change.
   * The release phase removes departed occurrences before another parent mounts them. */
  setChildren(children: readonly Ref[], releaseOnly?: boolean): void;
  /** Swap one displayed member at unchanged topology. The owning role checks
   * membership before calling. A busy interaction retains the existing row. */
  replacePresentedChild(oldRef: Ref, newRef: Ref): 'applied' | 'stale' | 'busy';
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
// Ignore subpixel changes when comparing the same measured visual edge.
const edgeTolerance = 0.5;

interface RowGeometry {
  /** Owner-qualified logical key and exact mounted wrapper at this sibling index. */
  readonly key: string;
  readonly element: HTMLElement;
  readonly index: number;
  /** Row top relative to the scrollport's inner top, in CSS pixels. */
  readonly edge: number;
  /** Live border-box height, in CSS pixels. */
  readonly height: number;
}

interface GapSpacer {
  /** Element at the boundary of an absent run of rows. */
  readonly element: HTMLElement;
  /** Last requested height in CSS pixels. CSSOM may round its serialization. */
  height: number;
}

interface ViewportReading {
  /** Native scroll position and scrollport size sampled together, in CSS pixels. */
  readonly top: number;
  readonly width: number;
  readonly height: number;
  /** Role top relative to the scrollport's inner top, in CSS pixels. */
  readonly origin: number;
  /** Geometry of the mounted occurrences captured by one bounded read. */
  readonly rows: ReadonlyMap<string, RowGeometry>;
  /** First visible mounted row in authored order, when the viewport reaches one. */
  readonly anchor?: RowGeometry;
}

function sameViewportPosition(previous: ViewportReading, current: ViewportReading) {
  return previous.top === current.top && previous.width === current.width && previous.height === current.height &&
    Math.abs(previous.origin - current.origin) <= edgeTolerance;
}

function intersectsViewport(row: RowGeometry, viewportHeight: number) {
  return row.edge < viewportHeight && row.edge + row.height > 0;
}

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
  /** Insert a wrapper at its final boundary before mounting its registered view. */
  mountChild(ref: Ref, parent: HTMLElement, before: HTMLElement | null): MountedRow;
}): BlockViewport {
  const { host, scroll, frame, mountChild } = options;
  const doc = host.ownerDocument;
  const events = new AbortController();
  const flow = doc.createElement('div');
  flow.dataset.blockViewport = '';
  flow.style.overflowAnchor = 'none';
  host.append(flow);
  // Displayed slots only. The navigation session keeps the full immutable
  // role order. One Page switch must never mutate that shared sequence.
  let children: Ref[] = [];
  let ordinals = new Map<string, number>();
  /** Provisional CSS-pixel prefixes in the current native sibling order. */
  let extents = createExtentDirectory([]);
  // Last observed outer height keyed by Block. A retained footprint is only a
  // provisional scroll estimate while the owning wrapper is absent.
  const heights = new Map<string, number>();
  /** Occurrences owned by the current role window and input pins. */
  const mounted = new Map<string, MountedRow>();
  /** Current ResizeObserver samples waiting for the shared measure phase. */
  const measurements = new Map<string, {
    /** Positive native border box in unscaled CSS pixels. */ height: number;
    /** Mounted identity and actual observing registration at delivery. */ wrapper: HTMLElement;
    /** Also identifies the measurement generation at installation. */ registration: ResizeObserver;
  }>();
  // A previously isolated wrapper never rejoins its original observer. An entry
  // delivered late by that observer cannot be distinguished by element alone.
  const isolated = new Map<string, {
    /** Replaced on every transition, including handback to ordinary observation. */
    registration: ResizeObserver;
    /** Only temporary observations bypass the ordinary height directory. */
    phase: 'temporary' | 'restoring' | 'ordinary';
  }>();
  // Only deviations from natural flow have a projected prefix. Retain the
  // current estimate across eviction, never write it to ordinary heights.
  const modes = new Map<string, RowMode>();
  const temporaryHeights = new Map<string, number>();
  let claim: { owner: RowOwner; singular?: string; release(): void } | undefined;
  /** Count differing native scroll observations, excluding our own clamped writes. */
  let movement = 0;
  /** Actual scrollTop after the last viewport correction, until delivery or new input. */
  let ownTop: number | undefined;
  // One witnessed edge per handoff, invalidated by actual input or movement.
  let correction: {read: () => number | undefined; edge: number; top: number;
    movement: number; width: number; height: number;
    /** Client-rectangle pixels per local scroll pixel when this edge was captured. */
    zoom: number;
    /** Changed roots whose current resize can settle this landmark before display. */
    handoff?: readonly Ref[]} | undefined;
  // Reject a queued Layout based on prefixes from an earlier observation phase.
  let extentGeneration = 0;
  /** Gap elements keyed by the following row's identity, or null at the role end. */
  const spacers = new Map<string | null, GapSpacer>();
  const demandKey = {}, reconcileKey = {}, revealKey = {};
  /** Half-open, zero-based sibling window last requested by viewport demand. */
  let windowStart = 0, windowEnd = 0;
  /** Measured visible rows kept alongside provisional window demand. */
  let visibleKeys: readonly string[] = [];
  /** Invalidates a Measure offer if native order or ResizeObserver changes before Layout. */
  let geometryRevision = 0;
  /** Last observed viewport edge and whether Layout changed its physical footprint since that observation. */
  let reading: { view: ViewportReading; footprintChanged: boolean } | undefined;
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

  /** Place entering rows and gaps around still-wanted wrappers.
   * Reserve growing footprints before releasing old ones, then shrink or remove
   * spare footprints. A new leading gap never borrows the terminal spacer or
   * moves the focused row. Only an authored reorder may move a retained wrapper. */
  function reconcileWindow(authoredOrderChanged = false) {
    if (!active) return false;
    const wanted = new Set<number>();
    for (let i = windowStart; i < Math.min(windowEnd, children.length); i++) wanted.add(i);
    for (const key of [...visibleKeys, ...inputPins, requested, readingPosition]) {
      const index = key === undefined ? undefined : ordinals.get(key);
      if (index !== undefined) wanted.add(index);
    }
    // A spacer must start with the ordinary prefix even if eviction precedes
    // the first natural resize notification (for example, after a Tab switch).
    if (claim?.singular && !wanted.has(ordinals.get(claim.singular) ?? -1)) loseClaim();
    const ordered = [...wanted].sort((a, b) => a - b);
    let changed = false;
    if (authoredOrderChanged) {
      let following: HTMLElement | undefined;
      for (let i = ordered.length - 1; i >= 0; i--) {
        const row = mounted.get(keyOf(children[ordered[i]]))?.element;
        if (!row) continue;
        if (following && !(row.compareDocumentPosition(following) & Node.DOCUMENT_POSITION_FOLLOWING)) {
          if (row.isConnected && flow.isConnected && 'moveBefore' in flow && typeof flow.moveBefore === 'function')
            flow.moveBefore(row, following);
          else flow.insertBefore(row, following);
          changed = true;
        }
        following = row;
      }
    }
    const used = new Set<string | null>();
    const shrink = new Map<HTMLElement, string>();
    function placeGap(start: number, end: number, boundary: string | null, before: HTMLElement | null) {
      if (start === end) return undefined;
      used.add(boundary);
      let spacer = spacers.get(boundary);
      if (!spacer) {
        const element = doc.createElement('div');
        element.setAttribute('aria-hidden', 'true');
        spacer = { element, height: 0 };
        spacers.set(boundary, spacer);
      }
      const height = extents.offset(end) - extents.offset(start);
      const { element } = spacer;
      if (height !== spacer.height) {
        if (height < spacer.height) shrink.set(element, height + 'px');
        else element.style.height = height + 'px';
        spacer.height = height;
        changed = true;
      }
      // Outgoing rows or unused gaps can still sit between this spacer and its
      // boundary until release. The spacer itself is safe to move.
      if (element.parentNode !== flow || element.nextSibling !== before) {
        flow.insertBefore(element, before);
        changed = true;
      }
      return element;
    }
    const last = ordered.at(-1);
    let before = placeGap(last === undefined ? 0 : last + 1, children.length, null, null) ?? null;
    for (let i = ordered.length - 1; i >= 0; i--) {
      const index = ordered[i];
      const ref = children[index], key = keyOf(ref);
      let row = mounted.get(key);
      // Real edit demand outranks a cue. A dormant bookmark can keep the
      // native occurrence mounted. Edition then folds it locally in situ.
      const cue = modes.get(key) === 'cue' && !inputPins.has(key) &&
        key !== requested && key !== readingPosition;
      if (row && row.element.hasAttribute('data-viewport-cue') !== cue) {
        retireRow(key);
        row = undefined;
        changed = true;
      }
      if (!row) {
        if (cue && claim) {
          const element = doc.createElement('div');
          element.dataset.viewportCue = '';
          flow.insertBefore(element, before);
          const scope = new AbortController();
          const release = claim.owner.mountCue(ref, element, scope.signal);
          row = { element, releaseOccurrence() { scope.abort(); release?.(); } };
        } else row = mountChild(ref, flow, before);
        row.element.dataset.viewportRow = key;
        row.element.style.display = 'flow-root';
        mounted.set(key, row);
        if (modes.has(key)) observeRowPhase(key, row.element, 'temporary');
        else resize.observe(row.element);
        changed = true;
      }
      before = placeGap(i ? ordered[i - 1] + 1 : 0, index, key, row.element) ?? row.element;
    }
    for (const [key] of mounted) {
      const index = ordinals.get(key);
      if (index === undefined || !wanted.has(index)) {
        retireRow(key);
        changed = true;
      }
    }
    for (const [boundary, spacer] of spacers) {
      if (used.has(boundary)) continue;
      spacer.element.remove();
      spacers.delete(boundary);
      changed = true;
    }
    for (const [spacer, height] of shrink) spacer.style.height = height;
    return changed;
  }

  /** Retire only this row's DOM, observer and original view cleanup. Its stable
   * footprint stays as an estimate until the logical role changes or it remeasures. */
  function retireRow(key: string) {
    const row = mounted.get(key);
    if (!row) return;
    if (claim?.singular === key) loseClaim();
    isolated.get(key)?.registration.disconnect();
    isolated.delete(key);
    mounted.delete(key);
    measurements.delete(key);
    resize.unobserve(row.element);
    try { row.releaseOccurrence(); }
    finally { row.element.remove(); }
  }

  /** Read visible owned occurrences and the role origin in the native scrollport.
   * Work follows the mounted window and input pins, including disjoint demand. */
  function readViewport(): ViewportReading {
    const top = scroll.scrollTop, width = scroll.clientWidth, height = scroll.clientHeight;
    const viewportTop = scroll.getBoundingClientRect().top + scroll.clientTop;
    const origin = flow.getBoundingClientRect().top - viewportTop;
    const rows = new Map<string, RowGeometry>();
    let anchor: RowGeometry | undefined;
    for (const [key, { element }] of mounted) {
      const index = ordinals.get(key);
      if (index === undefined) continue;
      const rect = element.getBoundingClientRect();
      const row = { key, element, index, edge: rect.top - viewportTop, height: rect.height };
      rows.set(key, row);
      if (intersectsViewport(row, height) && (!anchor || index < anchor.index)) anchor = row;
    }
    return { top, width, height, origin, rows, anchor };
  }

  /** Return the live displacement of the prior reading edge if the same view
   * is still current. A preceding box can change before ResizeObserver delivers
   * its sample. Correct the observed edge once, never a prefix estimate. */
  function readingDisplacement(current: ViewportReading) {
    if (!reading || !sameViewportPosition(reading.view, current)) return 0;
    const anchor = reading.view.anchor;
    if (!anchor) return 0;
    const row = current.rows.get(anchor.key);
    if (!row || row.element !== anchor.element || !intersectsViewport(row, current.height)) return 0;
    const displacement = row.edge - anchor.edge;
    if (Math.abs(displacement) <= edgeTolerance) return 0;
    if (reading.footprintChanged) return displacement;
    for (const candidate of current.rows.values()) {
      if (candidate.index >= row.index) continue;
      const previous = reading.view.rows.get(candidate.key);
      if (previous?.element === candidate.element && Math.abs(candidate.height - previous.height) > edgeTolerance)
        return displacement;
    }
    return 0;
  }

  /** Measure actual demand and offer one observed reading-edge correction to Layout.
   * Resize samples update estimates. The live edge accounts for changes the DOM
   * and browser scrolling have already absorbed. */
  /* <site id="viewport.measure-reading-edge" contributes="assertion:ViewportWholeBlockPresentation"/> */
  function measureDemand() {
    if (!active) return;
    if (!scroll.clientHeight) {
      reading = undefined;
      return;
    }
    const measured = readViewport();
    const sampledOrder = children;
    const sampledRevision = geometryRevision;
    for (const [key, { height, wrapper, registration }] of measurements) {
      const index = ordinals.get(key);
      const stream = isolated.get(key);
      if (index === undefined || mounted.get(key)?.element !== wrapper ||
          (stream?.registration ?? resize) !== registration) continue;
      if (stream?.phase === 'temporary') temporaryHeights.set(key, height);
      else heights.set(key, height);
      extents.measure(index, height);
      if (stream?.phase === 'restoring') observeRowPhase(key, wrapper, 'ordinary');
    }
    measurements.clear();
    const installedGeneration = extentGeneration;
    // Never add ordinary reading displacement to a landmark correction.
    const witness = correction;
    const after = witness?.read();
    const measuredDisplacement = witness ? 0 : readingDisplacement(measured);
    frame.enqueue('layout', reconcileKey, () => {
      if (!active) return;
      if (children !== sampledOrder || installedGeneration !== extentGeneration) {
        scheduleDemand();
        return;
      }
      const invalidated = geometryRevision !== sampledRevision || scroll.scrollTop !== measured.top ||
        scroll.clientWidth !== measured.width || scroll.clientHeight !== measured.height;
      const current = invalidated || measuredDisplacement ? readViewport() : measured;
      if (!current.height) {
        reading = undefined;
        return;
      }
      let displacement = witness ? 0 : current === measured ? 0 : readingDisplacement(current);
      if (witness && correction === witness && witness.zoom !== (scroll.currentCSSZoom || 1))
        correction = undefined;
      if (witness && correction === witness) {
        // A ResizeObserver can publish between Measure and Layout during
        // the handoff itself. Keep the original edge, resample the new
        // one next frame. Input, changed order and real movement revoke it.
        if (invalidated && current.top === witness.top && current.width === witness.width &&
            current.height === witness.height && witness.movement === movement) {
          scheduleDemand();
          return;
        }
        correction = undefined;
        if (!invalidated && after !== undefined && witness.movement === movement && current.top === witness.top &&
            current.width === witness.width && current.height === witness.height)
          displacement = (after - witness.edge) / witness.zoom;
      }
      if (displacement) {
        scroll.scrollTop = current.top + displacement;
        if (scroll.scrollTop !== current.top) {
          ownTop = scroll.scrollTop;
          reading = undefined;
          scheduleDemand();
          return;
        }
      }
      const start = current.anchor ? extents.offset(current.anchor.index) - current.anchor.edge : -current.origin;
      windowStart = extents.rowAt(Math.max(0, start - overscan));
      windowEnd = children.length === 0 ? 0 : extents.rowAt(Math.max(0, start + current.height + overscan)) + 1;
      visibleKeys = [...current.rows.values()].filter(row => intersectsViewport(row, current.height)).map(row => row.key);
      const footprintChanged = reconcileWindow();
      reading = { view: current, footprintChanged };
      if (footprintChanged) scheduleDemand();
      else if (claim && !claim.singular) {
        claim.owner.onReading({rows: [...current.rows.values()].filter(row =>
          intersectsViewport(row, current.height)), movement, height: current.height});
      }
    });
  }
  function scheduleDemand() {
    frame.enqueue('measure', demandKey, measureDemand);
  }

  /** Keep the surviving edge in place before the browser displays a changed
   * Page. A wheel event can arrive before the next Layout. Waiting until then
   * would expose the jump and revoke its correction. Use only a fresh resize
   * from a participating row. All other measurements stay in the frame queue.
   * Native shrinking can already have clamped scrollTop at the new end. In
   * that case apply only the remaining measured delta to this position. */
  function settleResizedLandmark() {
    const witness = correction;
    if (!witness || movement !== witness.movement || scroll.clientWidth !== witness.width ||
        scroll.clientHeight !== witness.height || witness.zoom !== (scroll.currentCSSZoom || 1)) return;
    const top = scroll.scrollTop;
    if (top !== witness.top) {
      // A shrinking Page can clamp the old position before ResizeObserver
      // runs. Both heights round to integer CSS pixels, scrollTop can be
      // fractional. Their difference can therefore miss the real limit by
      // one pixel. Only accept a clamp from beyond that limit. Wheel or
      // other input still revokes the witness even at the exact bottom.
      const end = Math.max(0, scroll.scrollHeight - witness.height);
      if (top >= witness.top || witness.top <= end || Math.abs(top - end) > 1) return;
    }
    const after = witness.read();
    if (after === undefined) return;
    // DOMRect edges include CSS zoom. scrollTop is local to this pane.
    const displacement = (after - witness.edge) / witness.zoom;
    if (Math.abs(displacement) <= edgeTolerance) return;
    correction = undefined;
    reading = undefined;
    scroll.scrollTop = top + displacement;
    if (scroll.scrollTop !== top) ownTop = scroll.scrollTop;
  }

  /** Queue only positive sizes from the currently registered row. Check again at
   * Measure because a release may intervene before the next frame. */
  function receiveSizes(entries: ResizeObserverEntry[], origin: ResizeObserver) {
    if (!active) return;
    let changed = false;
    let handoffResized = false;
    for (const entry of entries) {
      if (entry.target === scroll) { changed = true; continue; }
      const wrapper = entry.target as HTMLElement;
      const key = wrapper.dataset.viewportRow;
      if (key === undefined || mounted.get(key)?.element !== wrapper ||
          (isolated.get(key)?.registration ?? resize) !== origin) continue;
      const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height;
      if (height > 0) {
        measurements.set(key, { height, wrapper, registration: origin });
        if (correction?.handoff?.some(ref => keyOf(ref) === key)) handoffResized = true;
        changed = true;
      }
    }
    if (changed) {
      geometryRevision++;
      if (handoffResized) settleResizedLandmark();
      scheduleDemand();
    }
  }
  const resize: ResizeObserver = new ResizeObserver(entries => receiveSizes(entries, resize));

  /** Invalidate both queues before installing an observer with a fresh closure.
   * Only this one wrapper changes stream. Its neighbours retain their samples. */
  function observeRowPhase(key: string, wrapper: HTMLElement, phase: 'temporary' | 'restoring' | 'ordinary') {
    resize.unobserve(wrapper);
    isolated.get(key)?.registration.disconnect();
    measurements.delete(key);
    extentGeneration++;
    geometryRevision++;
    reading = undefined;
    const registration: ResizeObserver = new ResizeObserver(entries => receiveSizes(entries, registration));
    isolated.set(key, { registration, phase });
    registration.observe(wrapper);
    scheduleDemand();
  }

  /** Use one stream owner for both entry points. An isolated wrapper never
   * rejoins its previous registration, even when its mode returns to ordinary.
   * A 300px row edited at 67px can provisionally return at 44px, then 420px. */
  function beginTransientRows(owner: RowOwner): TransientRows | undefined {
    if (!active || claim) return;
    const session = { owner, release };
    correction = undefined; // no displacement from a previous owner
    claim = session;
    function transition(key: string, mode: RowMode, damaged = false) {
      const index = ordinals.get(key);
      if (index === undefined) return;
      if (damaged) heights.delete(key);
      if (!damaged && (modes.get(key) ?? 'ordinary') === mode) return;
      // Editing hidden content invalidates the natural estimate. It cannot
      // change the measured control footprint while that same cue survives.
      const retainCue = damaged && mode === 'cue' && modes.get(key) === mode;
      if (!retainCue) temporaryHeights.delete(key);
      if (mode === 'ordinary') modes.delete(key);
      else modes.set(key, mode);
      const wrapper = mounted.get(key)?.element;
      if (wrapper) observeRowPhase(key, wrapper, mode === 'ordinary' ? 'restoring' : 'temporary');
      else { extentGeneration++; geometryRevision++; }
      if (!retainCue) extents.measure(index, mode === 'ordinary' ? heights.get(key) ?? estimatedHeight : estimatedHeight);
    }
    function release() {
      if (claim !== session) return;
      claim = undefined;
      // An outgoing handoff cannot move the pane after its claim ends.
      // Full view's separate, empty-root reading landmark still applies.
      if (correction?.handoff?.length) correction = undefined;
      for (const key of modes.keys()) transition(key, 'ordinary');
      if (active) scheduleDemand();
    }
    return {
      change(refs, landmark) {
        if (claim !== session) return;
        const edge = landmark?.();
        if (landmark && edge !== undefined && !correction) {
          correction = {read: landmark, edge, top: scroll.scrollTop, movement, handoff: refs,
            zoom: scroll.currentCSSZoom || 1,
            width: scroll.clientWidth, height: scroll.clientHeight};
          reading = undefined;
        }
        for (const ref of refs) transition(keyOf(ref), owner.mode(ref));
        if (refs.length || landmark) scheduleDemand();
      },
      invalidateOrdinary(ref) {
        if (claim !== session) return;
        const key = keyOf(ref);
        transition(key, modes.get(key) ?? 'ordinary', true);
        scheduleDemand();
      },
      release,
    };
  }
  function loseClaim() {
    const previous = claim;
    previous?.release();
    previous?.owner.onLoss();
  }
  function beginTransientExtent(rootChild: Ref, onLoss: () => void) {
    const key = keyOf(rootChild);
    if (!mounted.has(key) || !ordinals.has(key)) return;
    const session = beginTransientRows({mode: () => 'temporary', mountCue() {}, onReading() {}, onLoss});
    if (!session || !claim) return;
    claim.singular = key;
    session.change([rootChild]);
    return {invalidateOrdinary: () => session.invalidateOrdinary(rootChild), release: session.release};
  }
  resize.observe(scroll);
  const signal = events.signal;
  scroll.addEventListener('scroll', () => {
    if (ownTop !== scroll.scrollTop) { movement++; correction = undefined; }
    ownTop = undefined;
    scheduleDemand();
  }, {signal, passive:true});
  for (const event of ['wheel','pointerdown','keydown','beforeinput','touchstart'])
    scroll.addEventListener(event, () => { correction = undefined; ownTop = undefined; },
      {capture:true, passive:true, signal});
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
    beginTransientExtent, beginTransientRows,
    /** Replace one authorised slot without rebuilding neighbouring prefixes.
     * The old registration and cached footprint expire even on A → B → A.
     * A bookmark still refers to its real Page and never pins the substitute. */
    replacePresentedChild(oldRef, newRef) {
      const old = keyOf(oldRef), key = keyOf(newRef);
      const index = ordinals.get(old);
      if (!active || index === undefined || keyOf(children[index]) !== old ||
          newRef.owner !== oldRef.owner || ordinals.has(key)) return 'stale';
      if (claim?.singular === old || composing === old || dragOrigin === old) return 'busy';

      const previous = mounted.get(old)?.element;
      const edge = previous?.getBoundingClientRect().top;
      const top = scroll.scrollTop;
      correction = undefined;
      reading = undefined;
      geometryRevision++;
      extentGeneration++;
      if (requested === old) requested = undefined;
      inputPins.delete(old);
      if (previous) retireRow(old);
      for (const id of [old, key]) {
        measurements.delete(id);
        heights.delete(id);
        temporaryHeights.delete(id);
        modes.delete(id);
      }
      ordinals.delete(old);
      ordinals.set(key, index);
      children[index] = newRef;
      visibleKeys = visibleKeys.map(id => id === old ? key : id);
      const mode = claim?.owner.mode(newRef) ?? 'ordinary';
      if (mode !== 'ordinary') modes.set(key, mode);
      extents.measure(index, estimatedHeight);
      reconcileWindow();
      const current = mounted.get(key)?.element;
      if (current && edge !== undefined && top === scroll.scrollTop) {
        correction = {
          read: () => mounted.get(key)?.element === current ? current.getBoundingClientRect().top : undefined,
          edge, top, movement, zoom: scroll.currentCSSZoom || 1,
          width: scroll.clientWidth, height: scroll.clientHeight,
        };
      }
      scheduleDemand();
      return 'applied';
    },
    setChildren(next, releaseOnly = false) {
      correction = undefined; // the captured order is no longer authoritative
      if (claim?.singular && !next.some(ref => keyOf(ref) === claim?.singular)) loseClaim();
      reading = undefined;
      geometryRevision++;
      children = [...next];
      ordinals = new Map(next.map((ref, index) => [keyOf(ref), index]));
      for (const key of heights.keys()) if (!ordinals.has(key)) heights.delete(key);
      for (const key of modes.keys()) if (!ordinals.has(key)) {
        modes.delete(key); temporaryHeights.delete(key);
      }
      extents = createExtentDirectory(next.map(ref => {
        const key = keyOf(ref);
        return (modes.has(key) ? temporaryHeights : heights).get(key) ?? estimatedHeight;
      }));
      for (const key of mounted.keys()) if (!ordinals.has(key)) retireRow(key);
      if (!releaseOnly) {
        if (!windowEnd && next.length) windowEnd = 1;
        reconcileWindow(true);
        scheduleDemand();
      }
    },
    reveal(ref) {
      const key = keyOf(ref);
      if (!active || !ordinals.has(key)) return false;
      reading = undefined;
      if (mounted.has(key) && !mounted.get(key)?.element.hasAttribute('data-viewport-cue')) return true;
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
      loseClaim();
      events.abort();
      resize.disconnect();
      for (const key of mounted.keys()) retireRow(key);
      reading = undefined;
      visibleKeys = [];
      spacers.clear();
      flow.remove();
    },
  };
}
