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
import { createGeometryObservation, type GeometryRow } from './geometry-observation.ts';
import type { FrameScope } from './frame-coordinator.ts';
import { Channel } from '../shared/publication.ts';
import type { Editor, PropertySegmentSnapshot, SegmentHit, SourceInterval } from '../sdk.ts';
import type { ViewPort } from './views.ts';
import type { RenderRegistration, RenderSlice } from './standoff-rendering.ts';
import { createOwnedDrawing, svgNamespace, type DrawingWork } from './owned-drawing.ts';
import { createOccurrenceGeometry } from './occurrence-geometry.ts';
import type { RunStyle } from './run-directory.ts';
import type { FormattingPreview } from './text-view.ts';
import type { StyleRequest, TextProjection } from './text-projection.ts';
import { readMeasuredCellRuns, type CellRunRead, type CellRunRequest } from './cell-runs.ts';

const previewRunKey = 'formatting-preview';
const previewStrokeKey = Symbol('formatting preview stroke');
const previewPaintKey = {};
type Hit = SegmentHit<string | number, string | null>;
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
  /** Most recently interpreted native declaration, including its authored rank. */
  style?: RunStyle;
  /** Last immutable header interpreted by the provider. Anchor motion reuses this identity. */
  styledHeader?: Hit['header'];
  /** Whether a changed header still needs its new declaration projected in Layout. */
  stylePending?: boolean;
  /** Latest immutable publication for this occurrence’s diagnostic reader. */
  slice?: RenderSlice;
  /** Revision of that source image. A saved snapshot retains its own revision throughout the mount. */
  revision: number;
}
interface TextOccurrence {
  /** Source identity, registration lookup and mount lifetime. */
  port: ViewPort | import('./views.ts').IndependentTextPort;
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
  editor?: Editor<import('../sdk.ts').BlockAddress>;
  /** Reconcile pending semantic and native projections before geometry reads. */
  prepare(): void;
  /** Live headers awaiting join in Layout, local to this mount's received delta. */
  pendingHeader?(id: number): boolean;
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
  // Retirements from one source installation travel with its other measured rows.
  const retiredRows: (string | number)[] = [];
  const origin = Object.freeze({
    kind: saved ? ('saved' as const) : ('live' as const),
    block: Object.freeze({ ...port.ref }),
    occurrence: Symbol('Text occurrence'),
  });
  // An observer can join from an earlier writer listener, before this mount receives
  // the delta. Reissue its inventory once the local damage fences have been installed.
  let joinedBeforeInstall = false;
  let appliedRevision = sourceRevision();
  const feed = createGeometryObservation(
    origin.occurrence,
    () => {
      const rows: GeometryRow[] = [];
      for (const binding of bindings.values()) {
        const row = readGeometryRow(binding.id);
        if (row) rows.push(row);
      }
      return rows;
    },
    readGeometryRow,
  );
  // Geometry observers see installed slices together. Each observer chooses
  // whether to act immediately or enqueue its own keyed presentation reaction.
  function publishChanges(ids: readonly (string | number)[]) {
    if (closed) return;
    feed.publish(ids);
    if (ids.length && publications.size)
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
  // Keys survive repeated header changes and withdrawal until Layout compares
  // their final declarations with the installed runs. Resolve extents at that
  // boundary so an intervening text splice cannot obsolete a numeric interval.
  const pendingNative = new Set<string>();
  /** The live caller can replace one request until either lifetime or its revision ends. */
  let previewOwner: {
    revision: number;
    requested?: FormattingPreview;
    signal: AbortSignal;
  } | undefined;
  /** Effective declaration already installed by this bridge. Omit leaves the source binding intact. */
  let installedPreview: FormattingPreview | undefined;
  /** Latest native addition resolved against the borrowed renderer registration. */
  let previewRun: StyleRequest | undefined;
  /** Private drawing in the existing SVG. It is never published as authored Segment geometry. */
  let previewDrawing: ReturnType<typeof createOwnedDrawing> | undefined;
  function borrowFormattingPreview(revision: number, signal: AbortSignal) {
    signal.throwIfAborted();
    if (closed || !editor || saved || previewOwner || revision !== sourceRevision())
      throw Error('Formatting preview source is unavailable.');
    const owner = { revision, signal, requested: undefined as FormattingPreview | undefined };
    previewOwner = owner;
    signal.addEventListener('abort', () => {
      if (previewOwner === owner) {
        previewOwner = undefined;
        geometry.requestFrame();
      }
    }, { once: true });
    return {
      replace(effect?: FormattingPreview) {
        if (closed || signal.aborted || previewOwner !== owner || sourceRevision() !== revision) return;
        owner.requested = effect;
        geometry.requestFrame();
      },
    };
  }

  /** Withdraw or install only this interaction's effective run/stroke contribution in Layout.
   * The provider continues to own authored declarations and the native renderer still owns wrapping. */
  function reconcileFormattingPreview() {
    const next = previewOwner && !previewOwner.signal.aborted &&
      previewOwner.revision === sourceRevision() && !source.provisional?.()
      ? previewOwner.requested : undefined;
    if (next === installedPreview) return;
    const previous = installedPreview;
    installedPreview = next;
    if (previous?.kind === 'omit') updatePreviewOmission(previous.segment);
    if (previewDrawing) {
      frame.cancel('paint', previewPaintKey);
      geometry.remove(previewStrokeKey);
      previewDrawing.dispose();
      previewDrawing = undefined;
    }
    if (previewRun) {
      previewRun = undefined;
      pendingNative.add(previewRunKey);
    }
    const omitted = next?.kind === 'omit' && bindings.get(String(next.segment));
    geometry.setPreviewLayout(!!next, !!omitted && 'render' in omitted.registration.provider);
    if (next?.kind === 'omit') updatePreviewOmission(next.segment);
    if (next?.kind !== 'add') return;
    const provider = rendererPort.lookup(next.type)?.provider;
    if (!provider) return;
    const span = { start: source.unitAt(next.range.start), end: source.unitAt(next.range.end),
      sourceStart: next.range.start, sourceEnd: next.range.end };
    if ('run' in provider) {
      previewRun = { ...span, style: provider.run };
      pendingNative.add(previewRunKey);
    } else if ('render' in provider) {
      stagePreviewStroke(next, span, provider.render);
    }
  }

  /** Reconsider the effective contribution of one still-authored Segment. */
  function updatePreviewOmission(segment: number) {
    const key = String(segment);
    const binding = bindings.get(key);
    if (!binding) return;
    if ('render' in binding.registration.provider) {
      geometry.stage(key, () => currentSpan(binding), binding.registration.provider.placement !== 'none');
    } else {
      pendingNative.add(key);
    }
  }

  /** Use the registered stroke provider on a private render image. Unlike a
   * source hit, this image never enters the binding catalogue or geometry feed. */
  function stagePreviewStroke(
    effect: Extract<FormattingPreview, { kind: 'add' }>,
    span: NonNullable<ReturnType<typeof currentSpan>>,
    render: (slice: RenderSlice, drawing: import('./standoff-rendering.ts').OwnedDrawing) => void,
  ) {
    const revision = sourceRevision();
    const drawingImage = {
      header: {
        id: previewRunKey, type: effect.type, document: port.ref.owner,
        owner: { kind: 'block' as const, block: port.ref.id }, value: true, meta: {}, order: 0,
      },
      segment: { id: previewRunKey, block: port.ref.id, order: 0, anchor: { kind: 'range' as const, ...effect.range } },
    };
    const drawing = createOwnedDrawing(overlay, drawingImage, work);
    previewDrawing = drawing;
    geometry.stage(previewStrokeKey, () => span, true, () => {
      frame.enqueue('paint', previewPaintKey, () => {
        if (closed || installedPreview !== effect || previewDrawing !== drawing || sourceRevision() !== revision)
          return;
        const image = geometry.read(previewStrokeKey);
        if (image.status !== 'pending')
          drawing.render({ ...drawingImage, ...image, source: origin, revision, coverage: effect.range }, render);
      });
    });
  }

  let awaitingNativeMembership = false;
  let installingNative = false;
  function reconcileNativeDeclarations() {
    awaitingNativeMembership = false;
    if (!pendingNative.size || source.provisional?.()) return;
    installingNative = true;
    try {
      const changes = new Map<string, StyleRequest | null>();
      for (const key of pendingNative) {
        if (key === previewRunKey) {
          changes.set(key, previewRun ?? null);
          continue;
        }
        const binding = bindings.get(key);
        const span = binding?.style && currentSpan(binding);
        changes.set(key, span && binding?.style ? { ...span, style: binding.style } : null);
      }
      pendingNative.clear();
      if (projection.reconcileRunStyles(changes)) geometry.invalidateLayout(false);
    } finally {
      installingNative = false;
    }
  }
  /** Fence a passive or exact read even inside an earlier writer subscriber.
   * An equivalent batch can lift this fence without discarding measured boxes. */
  function nativePresentationPending() {
    if (installingNative || awaitingNativeMembership || pendingNative.size || source.provisional?.()) return true;
    const delta = editor?.publishing;
    return !!delta && delta.revision !== appliedRevision && (!!delta.splice || !!delta.splices ||
      delta.properties.length > 0 || !!delta.headers?.some(id => {
        const first = headerMembers.get(id)?.values().next().value;
        return first !== undefined && 'resolveRunStyle' in bindings.get(first)!.registration.provider;
      }));
  }
  const geometry = createOccurrenceGeometry({
    surface,
    projection: {
      length: projection.length,
      boundaryAt: (unit) => (source.provisional?.() ? undefined : projection.boundaryAt(unit)),
    },
    overlay,
    frame,
    presentationPending: nativePresentationPending,
    measured: publishMeasuredSegments,
    hasRetirements: () => retiredRows.length > 0,
    prepare() {
      const apply = pendingEffects;
      pendingEffects = undefined;
      apply?.();
      source.prepare();
      reconcileFormattingPreview();
      reconcileNativeDeclarations();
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
    if (installedPreview?.kind === 'omit' && installedPreview.segment === binding.id) return;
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
  /** Read only an eligible join. A writer observer may run before this projection's
   * own subscriber during CC01. Refuse that interval and the deferred header repair
   * without traversing sibling bindings or scheduling any recovery from the reader. */
  function readCurrentSlice(id: string | number) {
    if (closed || frame.closed || source.provisional?.()) return;
    const key = String(id);
    const binding = bindings.get(key);
    if (!binding?.slice) return;
    const publishing = editor?.publishing;
    if (publishing && publishing.revision !== appliedRevision) {
      // Header-only transactions identify all touched headers. A splice or a run
      // change may still reshape this row before the mount installs its local damage.
      if (
        publishing.splice ||
        publishing.properties.length ||
        publishing.headers?.some((id) => {
          const member = headerMembers.get(id)?.values().next().value;
          return (
            member !== undefined && 'resolveRunStyle' in bindings.get(member)!.registration.provider
          );
        }) ||
        (typeof binding.property === 'number' && publishing.headers?.includes(binding.property))
      )
        return;
    }
    if (typeof binding.property === 'number' && source.pendingHeader?.(binding.property)) return;
    if (binding.slice.header !== binding.hit.header) return;
    const physical = geometry.read(key);
    if (
      physical.status !== binding.slice.status ||
      physical.generation !== binding.slice.generation
    )
      return;
    return binding.slice;
  }
  function readGeometryRow(id: string | number): GeometryRow | undefined {
    const binding = bindings.get(String(id));
    if (!binding || !('render' in binding.registration.provider)) return;
    return Object.freeze({ id: binding.id, slice: readCurrentSlice(id) });
  }
  /** Release all collaborators for one binding. Late notifications cannot revive it. */
  function removeSegment(id: string | number, batch?: (string | number)[]) {
    const key = String(id),
      binding = bindings.get(key);
    if (!binding) return;
    bindings.delete(key);
    overflow.delete(binding.id);
    const members = headerMembers.get(binding.property)!;
    members.delete(key);
    if (!members.size) headerMembers.delete(binding.property);
    binding.release();
    if (!('render' in binding.registration.provider)) {
      if (!closed) {
        pendingNative.add(key);
        geometry.requestFrame();
      }
    } else {
      geometry.remove(key);
      binding.drawing?.dispose();
      if (batch) batch.push(binding.id);
      else publishChanges([binding.id]);
    }
  }
  /** Interpret an admitted header once for this binding. Detect effective metric
   * damage before a reader can borrow stale boxes. The subsequent Layout writes
   * the new declaration even if a competing size currently masks its effect. */
  /* <site id="typography.bind-header" contributes="assertion:OccurrenceTypography"/> */
  function resolveBindingStyle(binding: Binding, hit: Hit) {
    const provider = binding.registration.provider;
    if ('render' in provider) return;
    const revision = sourceRevision();
    if (binding.styledHeader === hit.header) return;
    let style;
    try {
      style = 'run' in provider ? provider.run : provider.resolveRunStyle(hit.header);
    } catch (reason) {
      work.rendererFailures++;
      try {
        source.failed?.(hit.header.type, reason);
      } catch {
        /* Isolate diagnostics. */
      }
    }
    const key = String(binding.id);
    if (closed || bindings.get(key) !== binding) return;
    // Independent code may have committed through a separately held writer. Join
    // the current anchor and accept this interpretation only for the same header.
    if (sourceRevision() !== revision && currentHit(binding)?.header !== hit.header) return;
    binding.styledHeader = hit.header;
    const next = style && { ...style, order: hit.header.order };
    const old = binding.style;
    if (
      old?.fontWeight === next?.fontWeight &&
      old?.fontStyle === next?.fontStyle &&
      old?.verticalAlign === next?.verticalAlign &&
      old?.fontScale === next?.fontScale &&
      old?.color === next?.color &&
      old?.order === next?.order
    )
      return;
    binding.style = next;
    binding.stylePending = true;
    pendingNative.add(key);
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
    if (!('render' in registration.provider)) {
      if (
        binding.styledHeader === undefined ||
        (headerOnly && 'resolveRunStyle' in registration.provider)
      )
        resolveBindingStyle(binding, hit);
      if (bindings.get(key) !== binding || (headerOnly && !binding.stylePending)) return;
      binding.stylePending = false;
      pendingNative.add(key);
      geometry.requestFrame();
    } else if (headerOnly) geometry.invalidateOverlay(key);
    else {
      const active = binding;
      geometry.stage(key, () => currentSpan(active), registration.provider.placement !== 'none');
    }
  }
  /** Publish a geometry delta only after all shared reads are complete. Renderer failure
   * releases that binding's drawing and subscription. Other providers keep their resources. */
  function publishMeasuredSegments(changed: readonly string[]) {
    const published = retiredRows.splice(0);
    for (const key of changed) {
      if (closed) break;
      const binding = bindings.get(key);
      if (!binding || !('render' in binding.registration.provider)) continue;
      const hit = currentHit(binding);
      const coverage = hit && visibleCoverage(hit);
      if (!hit || !coverage) {
        removeSegment(key, published);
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
        source: origin,
        revision: binding.revision,
        generation: result.generation,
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
      if (!readCurrentSlice(binding.id)) continue;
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
    previewOwner = undefined;
    previewDrawing?.dispose();
    pendingNative.clear();
    feed.dispose();
    publications.withdrawAndCloseListeners(() => {});
    for (const key of bindings.keys()) removeSegment(key);
    geometry.dispose();
    overlay.remove();
    if (needsPosition) container.style.position = previousPosition;
  });
  /** Lease raw boxes for an interval of the current source revision. Update explicitly
   * to adopt a new interval/revision. A pinned interval can never silently follow an edit.
   * Either lifetime can retire the demand. Only the source adapter converts scalar gaps. */
  function requestFragments(owner: FrameScope, interval: SourceInterval, changed?: () => void) {
    const key = Symbol('raw geometry');
    const paintKey = {};
    let live = true;
    let revision: number;
    let releaseMount: () => void = () => {};
    let releaseOwner: () => void = () => {};
    function release() {
      if (!live) return;
      live = false;
      owner.cancel('paint', paintKey);
      geometry.remove(key);
      releaseMount();
      releaseOwner();
    }
    function update(next: SourceInterval) {
      const { start, end } = next;
      if (!live || closed || frame.closed || owner.closed) throw Error('Expired geometry demand');
      const lower = saved?.interval.start ?? 0;
      const upper = saved?.interval.end ?? editor!.length;
      if (
        !Number.isSafeInteger(start) ||
        !Number.isSafeInteger(end) ||
        start < lower ||
        end < start ||
        end > upper
      )
        throw RangeError('Outside mounted scalar interval');
      revision = sourceRevision();
      geometry.stage(
        key,
        () => {
          if (!live || revision !== sourceRevision() || source.provisional?.()) return;
          return {
            start: source.unitAt(start),
            end: source.unitAt(end),
            sourceStart: start,
            sourceEnd: end,
          };
        },
        false,
        changed && notifyWhenMeasured,
      );
    }
    /** Late offers wait for this lease’s actual physical installation. A peer may still
     * rebind, release or edit it before the queued component Paint gets its turn. */
    function notifyWhenMeasured() {
      owner.enqueue('paint', paintKey, () => {
        if (
          live &&
          !closed &&
          revision === sourceRevision() &&
          geometry.read(key).status !== 'pending'
        )
          return changed?.();
      });
    }
    try {
      update(interval);
      releaseMount = frame.own(release);
      releaseOwner = owner.own(release);
    } catch (reason) {
      release();
      throw reason;
    }
    return {
      update,
      release,
      read() {
        if (
          !live ||
          owner.closed ||
          frame.closed ||
          closed ||
          revision !== sourceRevision() ||
          source.provisional?.()
        )
          return;
        return geometry.read(key);
      },
    };
  }
  /** Deliver one detached linguistic image of this exact live mount in Measure.
   * Source reads and native rectangles are admitted together at the supplied
   * revision. An expired mount, provisional DOM or unsettled Layout declines. */
  function readCellRuns(request: CellRunRequest, revision: number): CellRunRead {
    const unavailable = { kind: 'unavailable', reason: 'occurrence' } as const;
    if (closed || !editor || saved || revision !== editor.revision) return unavailable;
    const read = geometry.measureCellRun(rectangle => readMeasuredCellRuns(editor, request, revision, rectangle));
    return revision === editor.revision && read ? read : unavailable;
  }
  return {
    geometry,
    inspection: {
      surface,
      ...(!saved && editor && { borrowFormattingPreview }),
      observeIndependentLayout: geometry.observeIndependentLayout,
      frame: frame.reactions(),
      slice: readCurrentSlice,
      observeCurrent(owner: FrameScope, receive: Parameters<typeof feed.observe>[1]) {
        if (closed || frame.closed || owner.closed) return () => {};
        const publishing = editor?.publishing;
        if (
          publishing &&
          publishing.revision !== appliedRevision &&
          (publishing.splice || publishing.properties.length)
        )
          joinedBeforeInstall = true;
        return feed.observe(owner, (notice) => {
          // An active join/reset that encounters an owed physical repair needs an
          // eventual row even when the replacement boxes compare equal. Charge only
          // those pending rows. Ordinary passive peeks never create this obligation.
          for (const row of notice.rows) {
            const key = String(row.id);
            if (!row.slice && bindings.get(key)?.slice && geometry.read(key).status === 'pending')
              geometry.requestRecoveryNotice(key);
          }
          return receive(notice);
        });
      },
      requestCurrent(id: string | number) {
        if (closed || frame.closed) return;
        const key = String(id);
        if (geometry.read(key).status === 'pending') geometry.requestRecoveryNotice(key);
      },
      snapshot: feed.snapshot,
      requestFragments,
      readCellRuns,
      projectViewportBoxes: geometry.projectViewportBoxes,
      observeGeometry,
      overflowSegments: () => Object.freeze([...overflow]),
      metrics: () => Object.freeze({ ...geometry.work(), ...work }),
      invalidateLayout: geometry.invalidateLayout,
    },
    acknowledgeRevision(revision: number) {
      appliedRevision = revision;
      if (joinedBeforeInstall) {
        joinedBeforeInstall = false;
        feed.resetAfterSourceInstall();
      }
    },
    /** Native run installation can reshape neighbouring drawing demands. Declare that
     * physical damage on source delivery, even if the eventual Layout runs next frame. */
    invalidateRunChange(type: string) {
      const provider = rendererPort.lookup(type)?.provider;
      if (provider && !('render' in provider)) awaitingNativeMembership = true;
    },
    /** A Block effect may be triggered by an observer mid-measurement. Reconcile
     * its latest winners in the same layout key that exact caret requests can pull forward. */
    deferLateLayout(apply: () => void) {
      if (frame.phase() !== 'measure' && frame.phase() !== 'paint') return false;
      pendingEffects = apply;
      geometry.requestFrame();
      return true;
    },
    reconcileNativeDeclarations,
    stageHit,
    retireSourceSegment(id: number) {
      removeSegment(id, retiredRows);
    },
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
    /** Fence dependent geometry at source delivery. Only bindings of the touched
     * header participate. Static styles and paint-only changes need no resolution. */
    prepareHeaderStyle(id: number) {
      for (const key of headerMembers.get(id) ?? []) {
        const binding = bindings.get(key)!;
        if (!('resolveRunStyle' in binding.registration.provider)) continue;
        const hit = rendererPort.segment(binding.id as number);
        if (hit) resolveBindingStyle(binding, hit);
      }
    },
    refreshHeader(id: number) {
      for (const key of headerMembers.get(id) ?? [])
        stageHit(rendererPort.segment(bindings.get(key)!.id as number), true);
    },
  };
  function observeGeometry(
    receive: (changed: readonly (string | number)[]) => void,
    failed?: (reason: unknown) => void,
  ) {
    if (closed) return () => {};
    return publications.registerListener(
      receive,
      undefined,
      failed ?? ((reason) => console.error('Geometry observer failed', reason)),
    );
  }
}
