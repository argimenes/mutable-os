/** Bridge identified live and saved semantic extents into one occurrence frame.
 * The host supplies current projection offsets, and the geometry coordinator
 * supplies measured fragments. History, editor mutation and storage remain with
 * their owners. Only registered bindings participate in this local index.
 *
 * Glossary
 * [Segment](../../ontology/glossary.md#term-segment) — Identified source extent, in Block-local scalar gaps.
 * [Fragment](../../ontology/glossary.md#term-fragment) — Measured, clipped piece in occurrence CSS pixels.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — Scope of the cache, drawing keys and run styles.
 */
import { Channel } from '../shared/publication.ts';
import type { Editor, PropertySegmentSnapshot, SegmentHit } from '../sdk.ts';
import type { ViewPort } from './views.ts';
import type { RenderRegistration, RenderSlice } from './standoff-rendering.ts';
import { createOwnedDrawing, svgNamespace, type DrawingWork } from './owned-drawing.ts';
import { createOccurrenceGeometry } from './occurrence-geometry.ts';
import type { TextProjection } from './text-projection.ts';

type Hit = SegmentHit<string | number>;
interface Binding {
  /** Semantic ID used to read the current anchor after a splice or header change. */
  readonly id: number | string;
  /** Immutable header identity linking value/metadata changes to local bindings. */
  readonly property: number | string;
  /** Registration supplying the eligible style or drawing callback. */
  readonly registration: RenderRegistration;
  /** Remove the registration's withdrawal listener when this binding ends. */
  release: () => void;
  /** SVG key namespace, allocated only for a geometry renderer. */
  drawing?: ReturnType<typeof createOwnedDrawing>;
  /** Current joined source hit, refreshed lazily for the demanded owner revision. */
  hit: Hit;
  /** Latest immutable publication for this occurrence’s diagnostic reader. */
  slice?: RenderSlice;
  /** Revision of that source image. A saved snapshot retains its own revision throughout the mount. */
  revision: number;
}
interface TextOccurrence {
  /** Source identity, registration lookup and mount lifetime. */
  port: ViewPort;
  /** The ordinary text content and its sibling SVG share this positioned host. */
  container: HTMLElement;
  /** Direct content whose native text runs determine line breaks. */
  surface: HTMLElement;
  /** Maps occurrence UTF-16 gaps to mounted text boundaries. */
  projection: TextProjection;
  /** Source Block scalar gap to mounted UTF-16 gap, accounting for clipping. */
  unitAt(gap: number): number;
  /** Native composition owns provisional DOM until the gateway recovers it. */
  provisional?(): boolean;
  /** Live owner-checked editor, absent on saved results. */
  editor?: Editor;
  /** Reconcile pending semantic and native projections before geometry reads. */
  prepare(): void;
  /** Host diagnostic for a rendering provider. Its exceptions are isolated. */
  failed?(key: string, reason: unknown): void;
}

/** Mount one text occurrence's registered semantics. A live mount indexes its
 * current marks once and then reconciles only changed IDs or header participants.
 * A saved mount keeps its source interval and never asks for a writer. */
export function mountSegmentPresentation(source: TextOccurrence) {
  const { port, container, surface, projection, editor } = source;
  const rendererPort = port.standoffPresentation!;
  const saved = port.retrieved;

  const work: DrawingWork = {
    rendererUpdates: 0,
    rendererFailures: 0,
    svgCreated: 0,
    svgUpdated: 0,
    svgRemoved: 0,
  };
  const publications = new Channel<readonly (string | number)[]>();
  // Geometry observers see installed slices together. Each observer chooses
  // whether to act immediately or enqueue its own keyed presentation reaction.
  function publishChanges(ids: readonly (string | number)[]) {
    if (!closed && ids.length && publications.size)
      publications.notifyEligibleListeners(
        Object.freeze(ids),
        () => {},
        () => {},
      );
  }
  const bindings = new Map<string, Binding>();
  /** IDs with at least one fragment beyond the visible gutter, updated only on publication. */
  const overflow = new Set<string | number>();
  const headerMembers = new Map<string | number, Set<string>>();
  let closed = false;
  const previousPosition = container.style.position;
  // Keep positioned Window/layout hosts in their existing coordinate system.
  const needsPosition =
    (!container.style.position &&
      (!container.isConnected ||
        !['absolute', 'relative', 'fixed', 'sticky'].includes(
          container.ownerDocument.defaultView?.getComputedStyle(container).position ?? '',
        ))) ||
    previousPosition === 'static';
  if (needsPosition) container.style.position = 'relative';
  const overlay = container.ownerDocument.createElementNS(svgNamespace, 'svg');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.classList.add('standoff-drawing');
  overlay.style.cssText =
    'position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;user-select:none';
  container.append(overlay);
  let pendingEffects: (() => void) | undefined;
  const frame = port.frame;
  const geometry = createOccurrenceGeometry({
    surface,
    projection: {
      length: projection.length,
      boundaryAt: (unit) => (source.provisional?.() ? undefined : projection.boundaryAt(unit)),
    },
    overlay,
    frame,
    measured: publishMeasuredSegments,
    prepare() {
      const apply = pendingEffects;
      pendingEffects = undefined;
      apply?.();
      source.prepare();
    },
    failed: port.invalidate,
    present: presentChangedSegments,
  });

  function sourceRevision() {
    return saved?.revision ?? editor!.revision;
  }
  function currentHit(binding: Binding) {
    const revision = sourceRevision();
    if (binding.revision === revision) return binding.hit;
    const next = rendererPort.segment(binding.id as number);
    if (next) {
      binding.hit = next;
      binding.revision = revision;
    }
    return next;
  }
  /** Clip in source scalar space; native offsets are computed from the clipped endpoints. */
  function visibleCoverage(hit: Hit) {
    const anchor = hit.segment.anchor;
    const start = anchor.kind === 'point' ? anchor.at : anchor.start;
    const end = anchor.kind === 'point' ? anchor.at : anchor.end;
    const left = Math.max(saved?.interval.start ?? 0, start);
    const right = Math.min(saved?.interval.end ?? editor!.length, end);
    if (right < left || (anchor.kind === 'range' && right === left)) return;
    return { start: left, end: right };
  }

  function currentSpan(binding: Binding) {
    const hit = currentHit(binding);
    const coverage = hit && visibleCoverage(hit);
    return (
      coverage && {
        start: source.unitAt(coverage.start),
        end: source.unitAt(coverage.end),
        sourceStart: coverage.start,
        sourceEnd: coverage.end,
      }
    );
  }
  /** Release all collaborators for one binding. Late notifications cannot revive it. */
  function removeSegment(id: string | number) {
    const key = String(id),
      binding = bindings.get(key);
    if (!binding) return;
    bindings.delete(key);
    overflow.delete(binding.id);
    const members = headerMembers.get(binding.property)!;
    members.delete(key);
    if (!members.size) headerMembers.delete(binding.property);
    binding.release();
    if ('run' in binding.registration.provider) {
      projection.removeRunStyle(key);
      geometry.invalidateLayout();
    } else {
      geometry.remove(key);
      binding.drawing?.dispose();
      publishChanges([binding.id]);
    }
  }
  /** Install or refresh a single joined hit. Header-only changes reuse the
   * existing geometry; only an extent change requires reconsidering its demand. */
  function stageHit(hit: Hit | undefined, headerOnly = false) {
    if (closed || !hit) return;
    const { header, segment } = hit,
      key = String(segment.id);
    const registration = rendererPort.lookup(header.type);
    if (!registration) return;
    let binding = bindings.get(key);
    if (!binding) {
      binding = {
        id: segment.id,
        property: header.id,
        hit,
        revision: sourceRevision(),
        registration,
        release: () => {},
      };
      bindings.set(key, binding);
      const members = headerMembers.get(header.id) ?? new Set<string>();
      members.add(key);
      headerMembers.set(header.id, members);
      binding.release = registration.onWithdraw(() => removeSegment(segment.id));
    }
    binding.hit = hit;
    binding.revision = sourceRevision();
    if ('run' in registration.provider) {
      if (headerOnly) return;
      const span = currentSpan(binding);
      if (span) {
        // Combining a style on an existing native span can change shaping while
        // retaining every Text node. Repartition alone cannot signal that change.
        geometry.invalidateLayout();
        projection.setRunStyle(key, span.start, span.end, registration.provider.run);
      }
    } else if (headerOnly) geometry.invalidateOverlay(key);
    else {
      const active = binding;
      geometry.stage(key, () => currentSpan(active));
    }
  }
  /** Publish a geometry delta only after all shared reads are complete. Renderer failure
   * releases that binding's drawing and subscription. Other providers keep their resources. */
  function publishMeasuredSegments(changed: readonly string[], generation: number) {
    const published: (string | number)[] = [];
    for (const key of changed) {
      if (closed) break;
      const binding = bindings.get(key);
      if (!binding || !('render' in binding.registration.provider)) continue;
      const hit = currentHit(binding);
      const coverage = hit && visibleCoverage(hit);
      if (!hit || !coverage) {
        removeSegment(key);
        continue;
      }
      const result = geometry.read(key);
      // A preceding provider can synchronously close this mount or invalidate another
      // demand. Its next coherent frame will publish the replacement generation.
      if (result.status === 'pending') {
        // Even if the next measurement produces identical boxes, this owed
        // semantic delivery must survive an earlier provider's invalidation.
        geometry.invalidateOverlay(key);
        continue;
      }
      const anchor = hit.segment.anchor;
      const trueStart = anchor.kind === 'point' || anchor.start === coverage.start;
      const trueEnd = anchor.kind === 'point' || anchor.end === coverage.end;
      const slice: RenderSlice = Object.freeze({
        header: hit.header,
        segment: Object.freeze({ ...hit.segment, anchor: Object.freeze({ ...anchor }) }),
        coverage: Object.freeze(coverage),
        generation,
        status: result.status,
        fragments: Object.freeze(
          result.fragments.map((box) =>
            Object.freeze({
              ...box,
              startX: trueStart ? box.startX : undefined,
              endX: trueEnd ? box.endX : undefined,
            }),
          ),
        ),
      });
      binding.slice = slice;
      if (slice.fragments.some((fragment) => fragment.overflow)) overflow.add(binding.id);
      else overflow.delete(binding.id);
      published.push(binding.id);
    }
    publishChanges(published);
  }
  /** Paint only snapshots that remain eligible after all shared measurements.
   * A failing provider releases its keyed SVG and leaves siblings mounted. */
  function presentChangedSegments(changed: readonly string[]) {
    for (const key of changed) {
      if (closed) break;
      const binding = bindings.get(key);
      if (!binding?.slice || !('render' in binding.registration.provider)) continue;
      if (geometry.read(key).status === 'pending') {
        geometry.invalidateOverlay(key);
        continue;
      }
      try {
        binding.drawing ??= createOwnedDrawing(overlay, binding.hit, work);
        binding.drawing.render(binding.slice, binding.registration.provider.render);
      } catch (reason) {
        work.rendererFailures++;
        if (bindings.get(key) === binding) removeSegment(key);
        try {
          source.failed?.(binding.hit.header.type, reason);
        } catch {
          /* Diagnostics cannot withdraw another binding. */
        }
      }
    }
  }
  port.onClose(() => {
    closed = true;
    publications.withdrawAndCloseListeners(() => {});
    for (const key of bindings.keys()) removeSegment(key);
    geometry.dispose();
    overlay.remove();
    if (needsPosition) container.style.position = previousPosition;
  });
  return {
    geometry,
    /** A Block effect may be triggered by an observer mid-measurement. Reconcile
     * its latest winners in the same layout key that exact caret requests can pull forward. */
    deferLateLayout(apply: () => void) {
      if (frame.phase() !== 'measure' && frame.phase() !== 'paint') return false;
      pendingEffects = apply;
      geometry.requestFrame();
      return true;
    },
    stageHit,
    removeSegment,
    /** Mark an already visible extent pending immediately when its authoritative
     * endpoints change. A read between commit and the queued frame cannot see stale ink as exact. */
    invalidateAnchor(id: number) {
      const key = String(id),
        binding = bindings.get(key);
      if (binding && 'render' in binding.registration.provider)
        geometry.stage(key, () => currentSpan(binding));
    },
    /** Join an identified Segment only if its registered type has a presentation. */
    refreshMark(mark: Pick<PropertySegmentSnapshot, 'segment' | 'type'>) {
      if (rendererPort.lookup(mark.type)) stageHit(rendererPort.segment(mark.segment));
    },
    refreshHeader(id: number) {
      for (const key of headerMembers.get(id) ?? [])
        stageHit(rendererPort.segment(bindings.get(key)!.id as number), true);
    },
    slice: (id: string | number) => {
      const binding = bindings.get(String(id));
      if (!binding?.slice) return;
      if (geometry.read(String(id)).status === 'pending') {
        // An observer may hide pending ink. Owe it a coherent refresh even if
        // remeasurement later returns exactly the old physical rectangles.
        if (publications.size) geometry.invalidateOverlay(String(id));
        return;
      }
      return binding.slice;
    },
    observeGeometry(
      receive: (changed: readonly (string | number)[]) => void,
      failed?: (reason: unknown) => void,
    ) {
      if (closed) return () => {};
      return publications.registerListener(
        receive,
        undefined,
        failed ?? ((reason) => console.error('Geometry observer failed', reason)),
      );
    },
    overflowSegments: () => Object.freeze([...overflow]),
    metrics: () => Object.freeze({ ...geometry.work(), ...work }),
  };
}
