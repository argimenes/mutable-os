/** Coordinate CC02 for one occurrence. Preparation reconciles text/styles first. Native
 * range reads share a coordinate transform and a span cache. Install every affected
 * fragment and lane before handing the resulting generation to registered consumers.
 * The Document writer and other mounted occurrences never enter this service.
 *
 * Glossary
 * [Fragment](../../ontology/glossary.md#term-fragment) — a measured physical text rectangle in local SVG CSS pixels.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted text projection and its cache lifetime.
 * [UTF-16 gap](../../ontology/glossary.md#term-utf16-unit) — offset from the start of the projected text.
 * [Publication](../../ontology/glossary.md#term-publication) — notify after the complete geometry generation is installed.
 */
import {
  openBrowserGeometryRead,
  type BrowserGeometryHost,
  type LocalRangeBox,
} from './browser-range-geometry.ts';
import { FragmentLanes, lowerBound, type LaneClaim } from './fragment-lanes.ts';
import { browserFrameClock, createFrameCoordinator, type FrameScope } from './frame-coordinator.ts';
import type { RenderFragment } from './standoff-rendering.ts';

interface Span {
  /** Inclusive projected UTF-16 gap. */ start: number;
  /** Exclusive projected UTF-16 gap, equal to start for a point. */ end: number;
  /** Source scalar gap, when the projection covers a saved fragment or mixed-width edits. */
  sourceStart?: number;
  /** Exclusive source scalar gap; it may change independently of the projected UTF-16 end. */
  sourceEnd?: number;
}
interface GeometrySnapshot {
  /** A dirty demand has no usable rectangles until coherent measurement succeeds. */
  readonly status: 'exact' | 'pending' | 'unavailable';
  /** Occurrence generation of this particular image. */
  readonly generation: number;
  /** Immutable coordinates, in this occurrence's unscaled SVG user space. */
  readonly fragments: readonly RenderFragment[];
}
interface Demand {
  /** Resolve current clipped coordinates after semantic/projection reconciliation. */
  readSpan: () => Span | undefined;
  /** Last installed demand, used to locate affected suffixes without polling prior ranges. */
  span?: Span;
  /** Cache key shared by active coincident intervals. */
  cacheKey?: string;
  /** Unmodified fragment measurements from the last installation. */
  raw: readonly LocalRangeBox[];
  /** Owned placements in physical-line lanes, in the same order as raw rectangles. */
  claims: LaneClaim[];
  /** Last published coverage and geometry generation. */
  snapshot: GeometrySnapshot;
}
interface SharedMeasurement {
  /** Current demand count for this pair of projected boundaries; remove at zero. */
  users: number;
  /** Browser measurements if still valid. Geometry invalidation clears this field before reuse. */
  boxes?: readonly LocalRangeBox[];
}
interface GeometryHost extends BrowserGeometryHost {
  /** Host-owned scheduling capability shared with other presentations in this environment. */
  frame?: FrameScope;
  /** Invalidate this occurrence's dependent consumers after a preparation or measurement failure. */
  failed?(reason: unknown): void;
  /** Finish layout-affecting changes, including current style run boundaries. */
  prepare?(): void;
  /** Notify subscribers of the installed immutable geometry in the measure phase. Such
   * subscribers can schedule independent paint work on the same Window cadence. */
  measured?(keys: readonly string[], generation: number): void;
  /** Receive affected keys only, after all geometry is installed. Observer code may withdraw demand. */
  present(keys: readonly string[], generation: number): void;
}
const emptyBoxes: readonly never[] = Object.freeze([]);
const numbers = (value: number) => value;
// Two CSS pixels between strokes and up to four visible strokes are presentation policy
// for this laboratory, not browser metric constants. Deeper lanes retain their true
// assignments and expose overflow at the fourth position.
const pitch = 2,
  visibleLaneCount = 4;
function sameBoxes(before: readonly LocalRangeBox[], after: readonly LocalRangeBox[]) {
  return (
    before === after ||
    (before.length === after.length &&
      before.every((a, i) => {
        const b = after[i];
        return (
          a.x === b.x &&
          a.y === b.y &&
          a.width === b.width &&
          a.height === b.height &&
          a.startX === b.startX &&
          a.endX === b.endX
        );
      }))
  );
}

/** Own the invalidation queue, measurement cache, lane directory and browser observers until
 * disposal. A known stable prefix is expressed in current projection UTF-16 gaps. The caller
 * supplies the earliest shaping/reflow dependency; zero selects the whole demanded Block.
 * Consecutive edits can only shorten the proven prefix before the frame. */
export function createOccurrenceGeometry(host: GeometryHost) {
  const view = host.surface.ownerDocument.defaultView!;
  const clockScope =
    host.frame ?? createFrameCoordinator(browserFrameClock(view)).scope(host.failed);
  // This private child owns only geometry's three reactions. Disposing a geometry service
  // leaves peer reactions in the Window's coordinator or its parent mount intact.
  const frame = host.frame ? clockScope.reactions(host.failed) : clockScope;
  const reactionKey = {};
  const readyToPaint = new Set<string>();
  let needsLayout = false;
  let failed = false;
  const demands = new Map<string, Demand>();
  const shared = new Map<string, SharedMeasurement>();
  const lanes = new FragmentLanes();
  const ends: number[] = [];
  const byEnd = new Map<number, Set<string>>();
  const families = new Set<string>();
  const carets = new Map<number, LocalRangeBox>();
  let pending = new Set<string>(),
    repaint = new Set<string>();
  let inFlight: Set<string> | undefined;
  let damagedFrom = Infinity,
    generation = 0,
    damageSerial = 0;
  let closed = false,
    phase: 'idle' | 'prepare' | 'read' | 'present' = 'idle';
  let resize: ResizeObserver | undefined,
    observing = false,
    width: number | undefined;
  let gutter = 0,
    nextGutter = 0,
    lineHeightRatio = 0,
    ordinaryLineHeight = 0,
    preservesBreaks = false;
  let originalLineHeight = host.surface.style.lineHeight,
    ownedLineHeight: string | undefined;
  const counts = {
    /** Cumulative requests to reconsider geometry or paint; scheduled frames are counted separately. */
    invalidations: 0,
    /** Cumulative distinct local layout requests, including subsequently cancelled work; the Window can share one native frame among them. */
    framesScheduled: 0,
    /** Cumulative local layout reactions entered while live, including targeted synchronous reconciliation. */
    framesFlushed: 0,
    /** Cumulative read phases opened for uncached demanded ranges or exact navigation. */
    measurementPasses: 0,
    /** Cumulative native geometry/style reads charged by the adapter. */
    layoutReads: 0,
    /** Cumulative geometric demands reusing a valid range image. */
    cacheHits: 0,
    /** Cumulative distinct range-image misses offered to the browser adapter. */
    cacheMisses: 0,
    /** Cumulative native text rectangles returned for previously uncached ranges. */
    fragmentsMeasured: 0,
    /** Cumulative changed demand images published, including unavailable transitions. */
    geometryDeltas: 0,
    /** Cumulative fragment claims allocated in their affected physical-line bands. */
    laneClaims: 0,
    /** Cumulative address resolutions of staged or layout-invalidated renderer demands. */
    demandVisits: 0,
    /** Cumulative calls to apply extra line spacing, including clearing it after the final demand. */
    gutterWrites: 0,
  };
  function openRead() {
    counts.measurementPasses++;
    return openBrowserGeometryRead(host, () => counts.layoutReads++, families);
  }
  /** Accumulate one occurrence layout reaction. Work arriving during its own preparation
   * participates in this pass; work at a later phase waits for the next layout phase. */
  function requestFrame() {
    if (closed || needsLayout || phase === 'prepare') return;
    counts.framesScheduled++;
    needsLayout = true;
    frame.enqueue('layout', reactionKey, prepareOccurrenceLayout);
  }

  /** Failed layout or measurement leaves this occurrence unreadable. A subsequent explicit
   * invalidation can retry from its preserved demand directory; no callback retries itself. */
  function failOccurrence(reason: unknown) {
    failed = true;
    damagedFrom = 0;
    carets.clear();
    frame.cancel('measure', reactionKey);
    frame.cancel('paint', reactionKey);
    if (host.failed) host.failed(reason);
    else throw reason;
  }

  /** Apply only this occurrence's layout writes, then offer the dirty addresses to the
   * shared measure phase. Other mounted occurrences finish their layout first. */
  function prepareOccurrenceLayout() {
    needsLayout = false;
    if (closed) return;
    counts.framesFlushed++;
    phase = 'prepare';
    try {
      applyGutter();
      host.prepare?.();
      failed = false;
      if (!closed) frame.enqueue('measure', reactionKey, measureOccurrenceDemands);
    } catch (reason) {
      phase = 'idle';
      if (!closed) failOccurrence(reason);
    } finally {
      phase = 'idle';
    }
  }
  /** Keep a sorted directory of distinct ends. An unchanged prefix incurs one binary
   * lookup at flush, and no mark joins or layout reads for its earlier demands. */
  function setSpan(key: string, demand: Demand, span: Span | undefined) {
    const end = demand.span?.end;
    if (end !== span?.end) {
      if (end !== undefined) {
        const group = byEnd.get(end)!;
        group.delete(key);
        if (!group.size) {
          byEnd.delete(end);
          ends.splice(lowerBound(ends, end, numbers), 1);
        }
      }
      if (span) {
        let group = byEnd.get(span.end);
        if (!group) {
          group = new Set();
          byEnd.set(span.end, group);
          ends.splice(lowerBound(ends, span.end, numbers), 0, span.end);
        }
        group.add(key);
      }
    }
    demand.span = span;
    const cacheKey = span ? span.start + ':' + span.end : undefined;
    if (demand.cacheKey !== cacheKey) {
      if (demand.cacheKey) {
        const prior = shared.get(demand.cacheKey)!;
        if (!--prior.users) shared.delete(demand.cacheKey);
      }
      demand.cacheKey = cacheKey;
      if (cacheKey) {
        let image = shared.get(cacheKey);
        if (!image) {
          image = { users: 0 };
          shared.set(cacheKey, image);
        }
        image.users++;
      }
    }
  }
  function invalidateText(from: number) {
    if (closed) return;
    counts.invalidations++;
    damageSerial++;
    carets.clear();
    if (!demands.size) return;
    damagedFrom = Math.min(damagedFrom, Number.isFinite(from) ? Math.max(0, from) : 0);
    requestFrame();
  }
  function invalidateLayout() {
    preservesBreaks = false;
    families.clear();
    invalidateText(0);
  }
  function fontChanged(event: Event) {
    const loaded = (event as FontFaceSetLoadEvent).fontfaces;
    if (
      !loaded?.length ||
      !families.size ||
      loaded.some((face) => families.has(face.family.replace(/^['"]|['"]$/g, '').toLowerCase()))
    )
      invalidateLayout();
  }
  function observeBrowserLayout() {
    if (observing || closed) return;
    observing = true;
    if (view.ResizeObserver) {
      resize = new view.ResizeObserver((entries) => {
        const entry = entries.find((r) => r.target === host.surface);
        if (!entry) return;
        const next = entry.contentRect.width;
        if (width !== undefined && Math.abs(width - next) > 1 / 64) invalidateLayout();
        width = next;
      });
      resize.observe(host.surface);
    }
    const fonts = host.surface.ownerDocument.fonts;
    fonts?.addEventListener('loadingdone', fontChanged);
    fonts?.addEventListener('loadingerror', fontChanged);
  }
  function applyGutter() {
    if (gutter === nextGutter) return;
    if (ownedLineHeight !== undefined && host.surface.style.lineHeight !== ownedLineHeight)
      originalLineHeight = host.surface.style.lineHeight;
    gutter = nextGutter;
    ownedLineHeight = gutter ? 'calc(' + lineHeightRatio + 'em + ' + gutter + 'px)' : undefined;
    host.surface.style.lineHeight = ownedLineHeight ?? originalLineHeight;
    counts.gutterWrites++;
    invalidateLayout();
  }
  function pendingSnapshot(status: GeometrySnapshot['status']): GeometrySnapshot {
    return { status, generation, fragments: emptyBoxes };
  }
  /** Resolve only demanded ranges outside the last stable prefix. A width or source
   * mutation during reads defers installation until a fresh layout pass. The cache is
   * installed before the shared paint phase can call any presentation consumer. */
  function measureOccurrenceDemands() {
    if (closed || needsLayout || failed) return;
    try {
      const work = pending,
        changed = repaint;
      pending = new Set();
      repaint = new Set();
      if (damagedFrom !== Infinity) {
        for (let i = lowerBound(ends, damagedFrom, numbers); i < ends.length; i++)
          for (const key of byEnd.get(ends[i])!) {
            work.add(key);
            const tag = demands.get(key)?.cacheKey;
            if (tag) shared.get(tag)!.boxes = undefined;
          }
        damagedFrom = Infinity;
      }
      phase = 'read';
      inFlight = work;
      const serial = damageSerial;
      let browser: ReturnType<typeof openRead>,
        opened = false;
      const replacements = new Map<string, readonly LocalRangeBox[]>();
      const previousLanes = new Map<string, number[]>();
      const rebased = new Set<string>();
      for (const key of work) {
        const demand = demands.get(key);
        if (!demand) continue;
        counts.demandVisits++;
        const span = demand.readSpan();
        if (closed) return;
        if (demands.get(key) !== demand) continue;
        const valid =
          span &&
          Number.isSafeInteger(span.start) &&
          Number.isSafeInteger(span.end) &&
          span.start >= 0 &&
          span.start <= span.end &&
          span.end <= host.projection.length();
        if (
          demand.span?.start !== (valid ? span.start : undefined) ||
          demand.span?.end !== (valid ? span.end : undefined) ||
          demand.span?.sourceStart !== (valid ? span.sourceStart : undefined) ||
          demand.span?.sourceEnd !== (valid ? span.sourceEnd : undefined)
        )
          rebased.add(key);
        setSpan(key, demand, valid ? span : undefined);
        let boxes: readonly LocalRangeBox[] = emptyBoxes;
        if (valid && demand.cacheKey) {
          const image = shared.get(demand.cacheKey)!;
          if (image.boxes) {
            counts.cacheHits++;
            boxes = image.boxes;
          } else {
            if (!opened) {
              browser = openRead();
              opened = true;
              if (browser) {
                preservesBreaks = browser.preservesHardBreaks();
                if (width === undefined) width = browser.readContentWidth();
                const fontSize = browser.fontSizePx();
                if (!gutter || !lineHeightRatio) lineHeightRatio = browser.readLineHeightRatio();
                ordinaryLineHeight = lineHeightRatio * fontSize;
              }
            }
            counts.cacheMisses++;
            boxes = browser?.readSpan(span.start, span.end) ?? emptyBoxes;
            counts.fragmentsMeasured += boxes.length;
            // Empty geometry can recover after display/coverage returns.
            if (boxes.length && !closed && serial === damageSerial) image.boxes = boxes;
          }
        }
        if (
          !sameBoxes(demand.raw, boxes) ||
          demand.snapshot.status !== (boxes.length ? 'exact' : 'unavailable')
        ) {
          replacements.set(key, boxes);
          previousLanes.set(
            key,
            demand.claims.map((claim) => claim.lane),
          );
        }
      }
      if (closed) return;
      if (serial !== damageSerial) {
        for (const key of work) if (demands.has(key)) pending.add(key);
        for (const key of changed) if (demands.has(key)) repaint.add(key);
        requestFrame();
        return;
      }
      // First vacate changed coordinates, then seek compatible old lanes. Unaffected
      // neighbours remain installed and never receive a publication for this work.
      for (const key of replacements.keys()) {
        const demand = demands.get(key)!;
        for (const claim of demand.claims) lanes.release(claim);
        demand.claims = [];
      }
      if (replacements.size || rebased.size) generation++;
      for (const key of rebased) {
        if (replacements.has(key)) continue;
        const demand = demands.get(key)!;
        demand.snapshot = Object.freeze({ ...demand.snapshot, generation });
        counts.geometryDeltas++;
        changed.add(key);
      }
      let requiredGutter = gutter,
        targetLaneDepth = 0,
        tallestBox = 0;
      for (const [key, boxes] of replacements) {
        const demand = demands.get(key)!;
        demand.raw = boxes;
        const fragments = boxes.map((box, index) => {
          const claim = lanes.claim(box, previousLanes.get(key)?.[index]);
          demand.claims.push(claim);
          counts.laneClaims++;
          const visible = Math.min(visibleLaneCount - 1, claim.lane);
          targetLaneDepth = Math.max(targetLaneDepth, 2, visible + 1);
          tallestBox = Math.max(tallestBox, box.height);
          return Object.freeze({
            ...box,
            key: String(index),
            lane: claim.lane,
            laneY: box.y + box.height + 1 + visible * pitch,
            overflow: claim.lane >= visibleLaneCount,
          });
        });
        demand.snapshot = Object.freeze({
          status: boxes.length ? 'exact' : 'unavailable',
          generation,
          fragments: Object.freeze(fragments),
        });
        counts.geometryDeltas++;
        changed.add(key);
      }
      // A measured high-water gutter grows at most four pitches in one mount. Apply it in
      // next frame's write phase. Later removals retain spacing until the last demand leaves.
      if (targetLaneDepth && ordinaryLineHeight > 0) {
        // A new overlapping renderer can reuse every native rectangle yet increase the
        // physical lane depth. The last measured base typography remains authoritative.
        // Give a line two lanes whenever first demanded. Credit the existing half-leading
        // below the shaped text. Additional line height is distributed on both sides.
        // The cap prevents oversized glyphs from growing the surface without bound.
        const extra = Math.min(
          visibleLaneCount * pitch * 2,
          Math.ceil(2 * targetLaneDepth * pitch - Math.max(0, ordinaryLineHeight - tallestBox)),
        );
        requiredGutter = Math.max(requiredGutter, extra);
        if (requiredGutter > gutter && Number.isFinite(lineHeightRatio) && lineHeightRatio > 0) {
          nextGutter = requiredGutter;
          requestFrame();
        }
      }
      inFlight = undefined;
      const installed = [...changed].filter((key) => demands.has(key));
      for (const key of installed) readyToPaint.add(key);
      if (installed.length) host.measured?.(installed, generation);
      if (!closed && readyToPaint.size)
        frame.enqueue('paint', reactionKey, publishOccurrenceGeometry);
    } catch (reason) {
      if (inFlight) for (const key of inFlight) if (demands.has(key)) pending.add(key);
      phase = 'idle';
      inFlight = undefined;
      if (!closed) failOccurrence(reason);
    } finally {
      inFlight = undefined;
      phase = 'idle';
    }
  }
  /** Deliver only still-coherent keys. A peer reaction may invalidate a subset between
   * measurement and paint; those keys remain accumulated for their next coherent pass. */
  function publishOccurrenceGeometry() {
    if (closed || failed) return;
    const keys: string[] = [];
    for (const key of readyToPaint) {
      const demand = demands.get(key);
      if (!demand) {
        readyToPaint.delete(key);
        continue;
      }
      if (pending.has(key) || (demand.span && demand.span.end >= damagedFrom)) {
        // A subscriber may already have seen the pending transition. Publish its
        // recovery after measurement even if the fresh rectangles compare equal.
        repaint.add(key);
        continue;
      }
      keys.push(key);
      readyToPaint.delete(key);
    }
    phase = 'present';
    try {
      if (keys.length) host.present(keys, generation);
    } catch (reason) {
      phase = 'idle';
      if (!closed) failOccurrence(reason);
    } finally {
      phase = 'idle';
    }
  }
  return {
    requestFrame,
    invalidateText,
    invalidateLayout,
    hasDemand: () => demands.size > 0,
    /** True only after checking this occurrence's current CSS white-space setting during
     * measurement. A pending global layout change conservatively disables the LF shortcut. */
    preservesHardBreaks: () => preservesBreaks,
    /** Request current projected coverage for a new or semantically rebound slice. */
    stage(key: string, readSpan: () => Span | undefined) {
      if (closed) return;
      if (phase === 'read') damageSerial++;
      observeBrowserLayout();
      const existing = demands.get(key);
      if (existing) existing.readSpan = readSpan;
      else
        demands.set(key, {
          readSpan,
          raw: emptyBoxes,
          claims: [],
          snapshot: pendingSnapshot('pending'),
        });
      pending.add(key);
      repaint.add(key);
      requestFrame();
    },
    remove(key: string) {
      const demand = demands.get(key);
      if (!demand) return;
      if (phase === 'read') damageSerial++;
      for (const claim of demand.claims) lanes.release(claim);
      setSpan(key, demand, undefined);
      demands.delete(key);
      pending.delete(key);
      repaint.delete(key);
      readyToPaint.delete(key);
      if (!demands.size && nextGutter) {
        nextGutter = 0;
        requestFrame();
      }
    },
    /** Repaint this changed semantic header without invalidating its physical rectangles. */
    invalidateOverlay(key: string) {
      if (!closed && demands.has(key)) {
        counts.invalidations++;
        repaint.add(key);
        requestFrame();
      }
    },
    /** Exact applies to this demand only. Pending/unavailable reads expose no old boxes. */
    read(key: string): GeometrySnapshot {
      const demand = demands.get(key);
      if (!demand || closed || failed) return pendingSnapshot('unavailable');
      if (inFlight?.has(key) || pending.has(key) || (demand.span && demand.span.end >= damagedFrom))
        return pendingSnapshot('pending');
      return demand.snapshot;
    },
    /** Resolve an immediate shaped caret for native navigation. Reuse cached local caret
     * rectangles, converting through the current viewport transform even after translation.
     * This exception reads at most the requested gap; it does not sweep annotation demands. */
    caretViewportRect(at: number): DOMRect | undefined {
      if (
        closed ||
        phase !== 'idle' ||
        frame.phase() !== 'idle' ||
        !Number.isInteger(at) ||
        at < 0 ||
        at > host.projection.length()
      )
        return;
      observeBrowserLayout();
      if (needsLayout && !frame.reconcileLayout(reactionKey)) return;
      if (closed || failed) return;
      const browser = openRead();
      if (!browser) return;
      // ResizeObserver is asynchronous; an exact caret request can precede its delivery.
      const currentWidth = browser.readContentWidth();
      if (Number.isFinite(currentWidth)) {
        if (width !== undefined && Math.abs(currentWidth - width) > 1 / 64) invalidateLayout();
        width = currentWidth;
      }
      let box =
        carets.get(at) ?? (at < damagedFrom ? shared.get(at + ':' + at)?.boxes?.[0] : undefined);
      if (box) counts.cacheHits++;
      else {
        counts.cacheMisses++;
        box = browser.readSpan(at, at)[0];
        if (!box) return;
        // Native navigation compares current and line edge. Retain only its last two gaps.
        if (carets.size === 2) carets.delete(carets.keys().next().value!);
        carets.set(at, box);
      }
      return browser.viewportRect(box);
    },
    /** Snapshot cumulative occurrence work; observing counters performs no native reads. */
    work: () => ({ ...counts }),
    dispose() {
      if (closed) return;
      closed = true;
      frame.dispose();
      readyToPaint.clear();
      resize?.disconnect();
      const fonts = host.surface.ownerDocument.fonts;
      fonts?.removeEventListener('loadingdone', fontChanged);
      fonts?.removeEventListener('loadingerror', fontChanged);
      if (ownedLineHeight !== undefined && host.surface.style.lineHeight === ownedLineHeight)
        host.surface.style.lineHeight = originalLineHeight;
      for (const demand of demands.values())
        for (const claim of demand.claims) lanes.release(claim);
      demands.clear();
      shared.clear();
      byEnd.clear();
      ends.length = 0;
      carets.clear();
      pending.clear();
      repaint.clear();
      families.clear();
    },
  };
}
