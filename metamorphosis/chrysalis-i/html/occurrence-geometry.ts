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
import { FragmentLanes, type LaneClaim } from './fragment-lanes.ts';
import { browserFrameClock, createFrameCoordinator, type FrameScope } from './frame-coordinator.ts';
import {
  createDemandDirectory,
  type IndexedDemand,
  type DemandKey,
  type Span,
} from './range-demand-directory.ts';
import type { RenderFragment } from './standoff-rendering.ts';

export interface GeometrySnapshot {
  /** A dirty demand has no usable rectangles until coherent measurement succeeds. */
  readonly status: 'exact' | 'pending' | 'unavailable';
  /** Occurrence generation of this particular image. */
  readonly generation: number;
  /** Immutable coordinates, in this occurrence's unscaled SVG user space. */
  readonly fragments: readonly RenderFragment[];
}
interface Demand extends IndexedDemand {
  /** Only stroke demands participate in collision resolution and gutter high-water spacing. */
  stroke: boolean;
  /** Offer a private lease’s changed image to its owning component after installation. */
  installed?: () => void;
  /** Resolve current clipped coordinates after semantic/projection reconciliation. */
  readSpan: () => Span | undefined;
  /** Unmodified fragment measurements from the last installation. */
  raw: readonly LocalRangeBox[];
  /** Owned placements in physical-line lanes, in the same order as raw rectangles. */
  claims: LaneClaim[];
  /** Last published coverage and geometry generation. */
  snapshot: GeometrySnapshot;
}
interface GeometryHost extends BrowserGeometryHost {
  /** Host-owned scheduling capability shared with other presentations in this environment. */
  frame?: FrameScope;
  /** Invalidate this occurrence's dependent consumers after a preparation or measurement failure. */
  failed?(reason: unknown): void;
  /** Whether the owner has retired rows to publish even if no surviving geometry changed. */
  hasRetirements?(): boolean;
  /** Local declarations can fence exact reads before their collective metric cost is known. */
  presentationPending?(): boolean;
  /** Finish layout-affecting changes, including current style run boundaries. */
  prepare?(): void;
  /** Notify subscribers of the installed immutable geometry in the measure phase. Such
   * subscribers can schedule independent paint work on the same Window cadence. */
  measured?(keys: readonly string[], generation: number): void;
  /** Receive affected keys only, after all geometry is installed. Observer code may withdraw demand. */
  present(keys: readonly string[], generation: number): void;
}
const emptyBoxes: readonly never[] = Object.freeze([]);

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
  // Pending observer requests for an existing renderer demand. Equal geometry
  // satisfies these requests without resubmitting the provider’s drawing callback.
  const recoveryNotices = new Set<string>();
  let needsLayout = false;
  let failed = false;
  const demands = new Map<DemandKey, Demand>();
  const directory = createDemandDirectory();
  const lanes = new FragmentLanes();
  // Current stroke demands, including pending/unavailable ones. Raw readers never retain a gutter.
  let strokeUsers = 0;
  /** Count registered authored stroke demands separately from private preview strokes. */
  let authoredStrokeUsers = 0;
  const families = new Set<string>();
  const carets = new Map<number, LocalRangeBox>();
  let pending = new Set<DemandKey>(),
    repaint = new Set<DemandKey>();
  let inFlight: Set<DemandKey> | undefined;
  let damagedFrom = Infinity,
    generation = 0,
    damageSerial = 0;
  let closed = false,
    phase: 'idle' | 'prepare' | 'read' | 'present' = 'idle';
  let resize: ResizeObserver | undefined,
    observing = false,
    width: number | undefined;
  // Authored high-water survives temporary metric and stroke effects. Only an
  // authored measurement can raise it, and final authored stroke withdrawal resets it.
  let authoredGutter = 0;
  /** Previous authored lane preferences, captured only for demands displaced by this preview.
   * Store no geometry images. Release the preferences after one coherent authored measure. */
  let previewLanes: Map<DemandKey, number[]> | undefined;
  let restoringLanes: Map<DemandKey, number[]> | undefined;
  /** True for the first Measure of a replacement effect. Prefer the authored lanes. */
  let startingReplacement = false;
  /** Present only while the visible consumer needs independent metric withdrawal. */
  let independentLayout: (() => void) | undefined;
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
    /** Cumulative browser read phases for geometry demands, navigation, projection or explicit Cell Runs. */
    measurementPasses: 0,
    /** Cumulative native geometry/style reads charged by the adapter. */
    layoutReads: 0,
    /** Cumulative geometric demands reusing a valid range image. */
    cacheHits: 0,
    /** Cumulative distinct range-image misses offered to the browser adapter. */
    cacheMisses: 0,
    /** Cumulative native text rectangles returned on shared demand-cache misses. Excludes one-shot reads. */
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
      // Reconcile the latest effect before writing the effective gutter. A
      // superseded measurement must not install its transient spacing first.
      host.prepare?.();
      applyGutter();
      failed = false;
      if (!closed) frame.enqueue('measure', reactionKey, measureOccurrenceDemands);
    } catch (reason) {
      phase = 'idle';
      if (!closed) failOccurrence(reason);
    } finally {
      phase = 'idle';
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
  function invalidateLayout(independent = true) {
    if (independent) independentLayout?.();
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
    // A host may have set inline typography since mount or since our last write.
    // Capture its current value when first taking ownership and restore it on release.
    if (ownedLineHeight === undefined || host.surface.style.lineHeight !== ownedLineHeight)
      originalLineHeight = host.surface.style.lineHeight;
    gutter = nextGutter;
    host.surface.style.lineHeight = gutter
      ? 'calc(' + lineHeightRatio + 'em + ' + gutter + 'px)'
      : originalLineHeight;
    // CSSOM rounds coefficients when serialising declarations. Remember the
    // installed spelling so that rounding is not mistaken for a host override.
    ownedLineHeight = gutter ? host.surface.style.lineHeight : undefined;
    counts.gutterWrites++;
    invalidateLayout(false);
  }
  function pendingSnapshot(status: GeometrySnapshot['status']): GeometrySnapshot {
    return { status, generation, fragments: emptyBoxes };
  }
  /** Resolve only demanded ranges outside the last stable prefix. A width or source
   * mutation during reads defers installation until a fresh layout pass. The cache is
   * installed before the shared paint phase can call any presentation consumer. */
  function measureOccurrenceDemands() {
    if (closed || needsLayout || failed || host.presentationPending?.()) return;
    try {
      const work = pending,
        changed = repaint;
      pending = new Set();
      repaint = new Set();
      if (damagedFrom !== Infinity) {
        for (const key of directory.affectedFrom(damagedFrom)) {
          work.add(key);
          const tag = demands.get(key)?.cacheKey;
          if (tag) directory.image(tag)!.boxes = undefined;
        }
        damagedFrom = Infinity;
      }
      phase = 'read';
      inFlight = work;
      const serial = damageSerial;
      let browser: ReturnType<typeof openRead>,
        opened = false;
      const authoredPreferences = restoringLanes ?? (startingReplacement ? previewLanes : undefined);
      const replacements = new Map<DemandKey, readonly LocalRangeBox[]>();
      const previousLanes = new Map<DemandKey, number[]>();
      const rebased = new Set<DemandKey>();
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
        directory.reindexDemandSpan(key, demand, valid ? span : undefined);
        let boxes: readonly LocalRangeBox[] = emptyBoxes;
        if (valid && demand.cacheKey) {
          const image = directory.image(demand.cacheKey)!;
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
          authoredPreferences?.has(key) ||
          !sameBoxes(demand.raw, boxes) ||
          demand.snapshot.status !== (boxes.length ? 'exact' : 'unavailable')
        ) {
          replacements.set(key, boxes);
          const installedLanes = demand.claims.map((claim) => claim.lane);
          // Private stroke and raw requests have no authored lanes to restore.
          if (previewLanes && demand.stroke && typeof key === 'string' && !previewLanes.has(key))
            previewLanes.set(key, installedLanes);
          previousLanes.set(key, authoredPreferences?.get(key) ?? installedLanes);
        }
      }
      if (closed) return;
      if (serial !== damageSerial || host.presentationPending?.()) {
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
          if (!demand.stroke)
            return Object.freeze({
              ...box,
              key: String(index),
              lane: -1,
              laneY: box.y + box.height,
            });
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
      restoringLanes = undefined;
      startingReplacement = false;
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
          if (!previewLanes) authoredGutter = requiredGutter;
          requestFrame();
        }
      }
      inFlight = undefined;
      // Private leases expose their installed image by passive read. They never enter
      // the registered Segment publisher or the stroke renderer's Paint queue.
      const installed: string[] = [];
      for (const key of changed) {
        const demand = demands.get(key);
        if (!demand) continue;
        if (typeof key === 'string') installed.push(key);
        else demand.installed?.();
      }
      for (const key of installed) readyToPaint.add(key);
      for (const key of recoveryNotices) {
        if (!changed.has(key)) installed.push(key);
      }
      recoveryNotices.clear();
      if (installed.length || host.hasRetirements?.()) host.measured?.(installed, generation);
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
      if (host.presentationPending?.() || pending.has(key) || (demand.span && demand.span.end >= damagedFrom)) {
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
    /** Borrow independent metric withdrawal for one contextual presenter. Preview
     * reconciliation changes true geometry without triggering this callback. */
    observeIndependentLayout(withdraw: () => void) {
      independentLayout = withdraw;
      return () => { if (independentLayout === withdraw) independentLayout = undefined; };
    },
    /** Prepare the effective gutter in Layout for a replaced or withdrawn Dial effect.
     * The caller has already withdrawn its prior private stroke. An omitted final
     * authored stroke uses the normal line height for the duration of the effect. */
    setPreviewLayout(active: boolean, omitStroke = false) {
      if (active) {
        previewLanes ??= restoringLanes ?? new Map();
        restoringLanes = undefined;
        startingReplacement = previewLanes.size > 0;
        for (const key of previewLanes.keys()) if (demands.has(key)) pending.add(key);
        nextGutter = omitStroke && strokeUsers === 1 ? 0 : authoredGutter;
      } else if (previewLanes) {
        restoringLanes = previewLanes;
        previewLanes = undefined;
        for (const key of restoringLanes.keys()) if (demands.has(key)) pending.add(key);
        nextGutter = authoredGutter;
      }
    },
    hasDemand: () => demands.size > 0,
    /** True only after checking this occurrence's current CSS white-space setting during
     * measurement. A pending global layout change conservatively disables the LF shortcut. */
    preservesHardBreaks: () => preservesBreaks,
    /** Request current projected coverage for a new or semantically rebound slice. */
    stage(key: DemandKey, readSpan: () => Span | undefined, stroke = true, installed?: () => void) {
      if (closed) return;
      if (phase === 'read') damageSerial++;
      observeBrowserLayout();
      const existing = demands.get(key);
      if (existing) existing.readSpan = readSpan;
      else {
        if (stroke) {
          strokeUsers++;
          if (typeof key === 'string') authoredStrokeUsers++;
        }
        demands.set(key, {
          stroke,
          installed,
          readSpan,
          raw: emptyBoxes,
          claims: [],
          snapshot: pendingSnapshot('pending'),
        });
      }
      pending.add(key);
      repaint.add(key);
      requestFrame();
    },
    remove(key: DemandKey) {
      const demand = demands.get(key);
      if (!demand) return;
      if (phase === 'read') damageSerial++;
      for (const claim of demand.claims) lanes.release(claim);
      directory.reindexDemandSpan(key, demand, undefined);
      demands.delete(key);
      pending.delete(key);
      repaint.delete(key);
      if (typeof key === 'string') {
        readyToPaint.delete(key);
        recoveryNotices.delete(key);
      }
      previewLanes?.delete(key);
      restoringLanes?.delete(key);
      if (demand.stroke) strokeUsers--;
      if (demand.stroke && typeof key === 'string' && --authoredStrokeUsers === 0)
        authoredGutter = 0;
      if (!strokeUsers && nextGutter) {
        nextGutter = 0;
        requestFrame();
      }
    },
    /** Ask for publication when this existing demand recovers, including when its
     * remeasured rectangles compare equal. The dirty demand already owns the frame. */
    requestRecoveryNotice(key: string) {
      if (!closed && demands.has(key)) recoveryNotices.add(key);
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
    read(key: DemandKey): GeometrySnapshot {
      const demand = demands.get(key);
      if (!demand || closed || failed) return pendingSnapshot('unavailable');
      if (host.presentationPending?.() || inFlight?.has(key) || pending.has(key) || (demand.span && demand.span.end >= damagedFrom))
        return pendingSnapshot('pending');
      return demand.snapshot;
    },
    /** Lend one current native read phase for an explicit Cell Run. Unit gaps are
     * UTF-16 from the occurrence start. The callback runs synchronously in Measure
     * and receives only enclosing local rectangles. Pending source/layout or
     * structural damage during the operation makes the entire image unavailable. */
    measureCellRun<T>(read: (rectangle: (start: number, end: number) => LocalRangeBox | undefined) => T): T | undefined {
      if (closed || failed || needsLayout || phase !== 'idle' || frame.phase() !== 'measure' ||
          host.presentationPending?.()) return;
      const serial = damageSerial;
      const browser = openRead();
      if (!browser?.hasCellRunLayout()) return;
      const result = read(browser.readCellRectangle);
      if (!closed && serial === damageSerial && !needsLayout && !host.presentationPending?.())
        return result;
    },
    /** Project measured local boxes using the current occurrence transform.
     * Use the returned mapper only within this measure reaction. */
    projectViewportBoxes() {
      const browser = closed ? undefined : openRead();
      return browser && ((box: LocalRangeBox) => browser.viewportRect(box));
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
      if (closed || failed || host.presentationPending?.()) return;
      const browser = openRead();
      if (!browser) return;
      // ResizeObserver is asynchronous; an exact caret request can precede its delivery.
      const currentWidth = browser.readContentWidth();
      if (Number.isFinite(currentWidth)) {
        if (width !== undefined && Math.abs(currentWidth - width) > 1 / 64) invalidateLayout();
        width = currentWidth;
      }
      let box =
        carets.get(at) ??
        (at < damagedFrom ? directory.image(at + ':' + at)?.boxes?.[0] : undefined);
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
      recoveryNotices.clear();
      resize?.disconnect();
      const fonts = host.surface.ownerDocument.fonts;
      fonts?.removeEventListener('loadingdone', fontChanged);
      fonts?.removeEventListener('loadingerror', fontChanged);
      if (ownedLineHeight !== undefined && host.surface.style.lineHeight === ownedLineHeight)
        host.surface.style.lineHeight = originalLineHeight;
      for (const demand of demands.values())
        for (const claim of demand.claims) lanes.release(claim);
      demands.clear();
      directory.clear();
      carets.clear();
      pending.clear();
      repaint.clear();
      families.clear();
    },
  };
}
