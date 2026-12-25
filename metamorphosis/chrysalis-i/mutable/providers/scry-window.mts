/** Fit an eligible Scry surface around the source fragments measured by its
 * occurrence. The host retains actual dragging, resizing and stacking.
 * Glossary. [Viewport](../../../ontology/glossary.md#term-viewport) is the origin
 * of all incoming CSS-pixel boxes. Returned Window bounds are desk-local. */
import type { Bounds, HostedWindow } from '@metamorphosis/chrysalis-i1/desktop';
import type { ScryPassage, ScrySource } from './scry-source.mts';

export interface ScryWindowAccess {
  /** Current independently admitted presentation and source interval lifetime. */
  readonly signal: AbortSignal;
  /** Retire this presentation and optionally restore eligible native focus. */
  dismiss(restore: boolean): void;
  /** Handoff a mounted Window to the existing host after source-aware fit. */
  showWindow(node: HTMLElement, bounds: Bounds, admit: (bounds: Readonly<Bounds>) => boolean,
    route: (event: KeyboardEvent) => boolean, focusTarget: HTMLElement): HostedWindow;
}

type Box = Pick<DOMRectReadOnly, 'left' | 'top' | 'right' | 'bottom'>;
export interface ScryPlacement {
  /** Rectangle available inside the visible Desktop in viewport CSS pixels. */
  readonly desk: Box;
  /** Window origin, which can differ from visible clip after scrolling. */
  readonly origin: Pick<Box, 'left' | 'top'>;
  /** Visible intersections of the actual wrapped range with the invoking pane. */
  readonly fragments: readonly Box[];
}

/** Keep a usable visible rectangle beside the source. Manual gestures are
 * checked against already measured fragments without any layout read. */
export function admitsScryBounds(placement: ScryPlacement, bounds: Readonly<Bounds>) {
  const { desk, origin, fragments } = placement;
  const left = origin.left + bounds.x, top = origin.top + bounds.y;
  const right = left + bounds.width, bottom = top + bounds.height;
  return fragments.length > 0 && bounds.width >= 252 && bounds.height >= 180 &&
    left >= desk.left && right <= desk.right && top >= desk.top && bottom <= desk.bottom &&
    !fragments.some(box => left < box.right && right > box.left && top < box.bottom && bottom > box.top);
}

/** Prefer a landscape fit in the four lanes around the wrapped source union.
 * When only a narrow lane fits, the same controls use a compact presentation.
 * Dimensions are available CSS space, chosen for usable controls. */
export function fitScryWindow(placement: ScryPlacement) {
  const { desk, origin, fragments } = placement;
  if (!fragments.length) return;
  const source = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const box of fragments) {
    source.left = Math.min(source.left, box.left);
    source.top = Math.min(source.top, box.top);
    source.right = Math.max(source.right, box.right);
    source.bottom = Math.max(source.bottom, box.bottom);
  }
  const gap = 9;
  const lanes = [
    { ...desk, top: source.bottom + gap }, { ...desk, bottom: source.top - gap },
    { ...desk, left: source.right + gap }, { ...desk, right: source.left - gap },
  ];
  let chosen: { bounds: Bounds; compact: boolean; area: number } | undefined;
  for (const lane of lanes) {
    const width = Math.floor(Math.min(850, lane.right - lane.left));
    const height = Math.floor(Math.min(540, lane.bottom - lane.top));
    if (width < 252 || height < 180) continue;
    const compact = width < 570 || height < 285;
    const fitWidth = compact ? Math.min(width, 422) : width;
    const left = Math.max(lane.left, Math.min(source.left, lane.right - fitWidth));
    const top = Math.max(lane.top, Math.min(source.top, lane.bottom - height));
    const candidate = { x: left - origin.left, y: top - origin.top, width: fitWidth, height, z: 0 };
    if (!admitsScryBounds(placement, candidate)) continue;
    const area = fitWidth * height;
    if (!chosen || (chosen.compact && !compact) || (chosen.compact === compact && area > chosen.area))
      chosen = { bounds: candidate, compact, area };
  }
  return chosen;
}

/** Bind the measured full source range to one Scry presentation. The active
 * occurrence supplies its raw fragments. Measure reads the desk and source
 * clip, Paint admits one real host Window or the ordinary compact presenter.
 * Refit preserves safe manual placement and one preview demand. */
export function placeScryPanel(source: ScrySource, access: ScryWindowAccess, ui: {
  node: HTMLElement; route: (event: KeyboardEvent) => boolean;
  startLookup(): void; query: HTMLElement;
}) {
  const { host, pane, inspection } = source;
  const { signal } = access;
  const frame = inspection.frame.reactions();
  const sourceWindow = pane.closest('.pane');
  const desk = pane.closest('#desk') ?? host.document.documentElement;
  let passage = source.passage;
  const demand = inspection.requestFragments(frame, passage, schedulePlacement);
  let placement: ScryPlacement | undefined;
  let presented = false;
  let mounted: HostedWindow | undefined;
  let clearPreview: (() => void) | undefined;
  const placementReaction = {};
  const resize = new ResizeObserver(schedulePlacement);
  const moved = new MutationObserver(schedulePlacement);
  resize.observe(pane);
  if (desk !== pane) resize.observe(desk);
  if (sourceWindow) moved.observe(sourceWindow, {
    attributes: true, attributeFilter: ['style', 'hidden', 'inert'],
  });
  host.document.addEventListener('scroll', event => {
    if (event.target === host.document || event.target instanceof Element && event.target.contains(pane))
      schedulePlacement();
  }, { signal, capture: true, passive: true });
  host.document.defaultView?.addEventListener('resize', schedulePlacement, { signal });
  signal.addEventListener('abort', () => {
    clearPreview?.(); demand.release(); frame.dispose(); resize.disconnect(); moved.disconnect();
  }, { once: true });

  function refuse(error: unknown) {
    if (presented) access.dismiss(false);
    else host.refuse(error instanceof Error ? error.message : String(error));
  }

  function schedulePlacement() {
    if (signal.aborted) return;
    frame.enqueue('measure', placementReaction, () => {
      if (signal.aborted) return;
      try {
        source.requireSource();
        const image = demand.read();
        if (!image || image.status === 'pending') return;
        const project = inspection.projectViewportBoxes();
        if (!project || image.status !== 'exact') throw Error('The selected passage is no longer visible.');
        const origin = desk.getBoundingClientRect();
        const paneBox = pane.getBoundingClientRect();
        const frameBox = sourceWindow?.getBoundingClientRect() ?? paneBox;
        const viewport = host.document.documentElement;
        const area = {
          left: Math.max(origin.left + 5, 5), top: Math.max(origin.top + 5, 5),
          right: Math.min(origin.right - 5, viewport.clientWidth - 5),
          bottom: Math.min(origin.bottom - 5, viewport.clientHeight - 5),
        };
        const fragments = image.fragments.flatMap(fragment => {
          const box = project(fragment);
          const left = Math.max(box.left, paneBox.left, frameBox.left, area.left);
          const top = Math.max(box.top, paneBox.top, frameBox.top, area.top);
          const right = Math.min(box.right, paneBox.right, frameBox.right, area.right);
          const bottom = Math.min(box.bottom, paneBox.bottom, frameBox.bottom, area.bottom);
          return left < right && top < bottom ? [{ left, top, right, bottom }] : [];
        });
        const measured = { desk: area, origin, fragments };
        const fit = fitScryWindow(measured);
        if (!fit) throw Error('Scry needs usable room beside the selected passage.');
        frame.enqueue('paint', placementReaction, () => {
          if (signal.aborted) return;
          try {
            source.requireSource();
            placement = measured;
            const { bounds, compact } = fit;
            const admit = (next: Readonly<Bounds>) => !!placement && admitsScryBounds(placement, next);
            if (mounted) {
              if (!admit(mounted.bounds())) {
                ui.node.dataset.compact = String(compact);
                mounted.refit?.(bounds);
              }
              return;
            }
            ui.node.dataset.compact = String(compact);
            if (compact || presented) {
              Object.assign(ui.node.style, { left: origin.left + bounds.x + 'px', top: origin.top + bounds.y + 'px',
                width: bounds.width + 'px', maxHeight: bounds.height + 'px' });
            }
            if (presented) return;
            clearPreview = source.preview(passage);
            if (compact) host.present(ui.node, ui.route, ui.startLookup);
            else {
              mounted = access.showWindow(ui.node, bounds, admit, ui.route, ui.query);
              ui.startLookup();
            }
            presented = true;
          } catch (error) { refuse(error); }
        });
      } catch (error) {
        frame.enqueue('paint', placementReaction, () => { if (!signal.aborted) refuse(error); });
      }
    });
  }
  schedulePlacement();
  return (next?: ScryPassage) => {
    if (signal.aborted) return;
    if (next) {
      passage = next;
      clearPreview?.();
      // Review lends highlight ownership to its active row until Back.
      clearPreview = presented && !ui.node.hasAttribute('data-review') ? source.preview(passage) : undefined;
      demand.update(passage);
    }
    schedulePlacement();
  };
}
