/** Lend one native occurrence's geometry to the adjacent Pivot shelf.
 * Glossary. [Fragment](../../../ontology/glossary.md#term-fragment) means
 * one measured run in the Text surface. [Viewport](../../../ontology/glossary.md#term-viewport)
 * coordinates are CSS pixels, converted to the owning Window at Paint. */
import { fitPivotLeaves, type Bounds } from './pivot-fit.mts';
import type { PresentationInspection } from '@metamorphosis/chrysalis-i1/html';

interface Placement {
  /** Exact native mount, released on viewport recycling. */ inspection: PresentationInspection;
  /** Scrollport of the invoking Edition. */ pane: HTMLElement;
  /** Child of the containing Window outside the scrolling Text. */ root: HTMLElement;
  /** North, west, east and south in stable keyboard order. */
  edges: { edge: HTMLElement; body: HTMLElement }[];
  /** Separate pointer at the true start or its labelled clipped fallback. */ startCue: HTMLElement;
  /** Non-intercepting status for loss of physical correspondence. */ warning: HTMLElement;
  /** One leading scalar gap and an initial viewport point for wrap affinity. */
  tracking: { scalar?: number; pointer?: { x: number; y: number } };
  /** End of this geometry attachment. */ signal: AbortSignal;
  /** Suspend when the tracked line or usable space disappears. */ show(visible: boolean): void;
  /** End the binding when its Window becomes ineligible. */ retire(): void;
}
type Interval = { start: number; end: number };

/** Borrow the mark and one scalar in the same occurrence for the active lifetime. The shared range directory
 * reuses coincident measurements. Logical startX comes from the editor's
 * bidi-aware edge resolution. Never guess a logical edge from visual order. */
/* <site id="pivot.position-perspectives" contributes="assertion:FramePhaseOrder assertion:DemandAndEffectiveOutcomeEconomy"/> */
export function followPivotRange(source: Placement, initial: Interval) {
  const { pane, inspection, signal, root } = source;
  const shell = root.parentElement!;
  const frame = inspection.frame.reactions();
  const key = {};
  const demand = inspection.requestFragments(frame, initial, schedule);
  const { tracking, edges } = source;
  let range = initial;
  let triedPrevious = false;
  let probe: ReturnType<PresentationInspection['requestFragments']> | undefined;
  // One additional scalar demand, shared with the occurrence directory.
  // It follows only the original scalar. Never substitute a nearby line.
  function pinScalar() {
    const start = tracking.scalar;
    if (start === undefined || start < range.start || start >= range.end) {
      tracking.scalar = undefined;
      probe?.release();
      probe = undefined;
      return;
    }
    const interval = { start, end: start + 1 };
    if (probe) probe.update(interval);
    else probe = inspection.requestFragments(frame, interval, schedule);
  }
  pinScalar();
  // A resize can move the entire paragraph without changing either local
  // rectangle. Repin the two demands once per pane size notification so a
  // pending layout gets its own completion even when the boxes compare equal.
  const resize = new ResizeObserver(() => {
    if (signal.aborted) return;
    demand.update(range);
    pinScalar();
    schedule();
  });
  const moved = new MutationObserver(schedule);
  resize.observe(pane);
  moved.observe(shell, { attributes: true, attributeFilter: ['style', 'hidden', 'inert', 'class'] });
  pane.ownerDocument.addEventListener('scroll', event => {
    if (event.target === pane.ownerDocument || (event.target instanceof Element && event.target.contains(inspection.surface)))
      schedule();
  }, { signal, capture: true, passive: true });
  window.addEventListener('resize', schedule, { signal });
  signal.addEventListener('abort', () => {
    probe?.release();
    demand.release();
    frame.dispose();
    resize.disconnect();
    moved.disconnect();
  }, { once: true });

  /** Find the line containing the witnessed scalar before viewport clipping.
   * Several bidi runs can occupy one line. Overlapping ambiguous bands must
   * never shrink the opening to a possibly unrelated run. */
  function measure() {
    const image = demand.read();
    const sample = probe?.read();
    if (image?.status !== 'exact' || (probe && (!sample || sample.status === 'pending'))) {
      return;
    }
    const project = inspection.projectViewportBoxes();
    if (!project) return;
    const boundary = pane.getBoundingClientRect();
    const origin = shell.getBoundingClientRect();
    const left = Math.max(boundary.left, origin.left, 0);
    const right = Math.min(boundary.right, origin.right, innerWidth) - 16;
    const top = Math.max(boundary.top, origin.top, 0);
    const bottom = Math.min(boundary.bottom, origin.bottom, innerHeight);
    const boxes = image.fragments.map(fragment => project(fragment));
    const visible = (box: Bounds) => box.bottom > top && box.top < bottom && box.right > left && box.left < right;
    const first = boxes.find(visible);
    if (!first || left >= right || top >= bottom) return;

    const samples = sample?.status === 'exact' ? sample.fragments.map(fragment => project(fragment)) : [];
    const point = tracking.pointer;
    const scalar = samples[0];
    const crosses = (box: Bounds, y: number) => box.top <= y && y < box.bottom;
    const middle = (box: Bounds) => (box.top + box.bottom) / 2;
    // Native hit gives the gap after a glyph on some trailing halves.
    // Try its left neighbour just once, only against the original pointer.
    if (point && scalar && !crosses(scalar, point.y) && !triedPrevious &&
        tracking.scalar !== undefined && tracking.scalar > range.start) {
      triedPrevious = true;
      tracking.scalar--;
      pinScalar();
      schedule();
      return;
    }
    const certain = scalar && samples.every(box => crosses(box, middle(scalar))) &&
      (!point || (crosses(scalar, point.y) && boxes.some(box => crosses(box, point.y) &&
        box.left <= point.x && point.x <= box.right)));
    tracking.pointer = undefined;
    const line = certain ? boxes.filter(box => crosses(box, middle(scalar))) : [];
    const ambiguous = !line.length || line.some(box => !crosses(scalar, middle(box))) ||
      boxes.some(box => !crosses(box, middle(scalar)) && crosses(scalar, middle(box)));
    if (ambiguous) {
      tracking.scalar = undefined;
      probe?.release();
      probe = undefined;
    }
    // Loss of the chosen line suspends even if another line is visible.
    // Uncertain identity requires every possible line to be available.
    const protectedBoxes = ambiguous ? boxes : line;
    const opening = { left: right, top: bottom, right: left, bottom: top };
    for (const box of protectedBoxes) {
      opening.left = Math.min(opening.left, box.left);
      opening.top = Math.min(opening.top, box.top);
      opening.right = Math.max(opening.right, box.right);
      opening.bottom = Math.max(opening.bottom, box.bottom);
    }
    const whole = opening.left >= left && opening.right <= right && opening.top >= top && opening.bottom <= bottom;
    if (!ambiguous && !line.some(visible)) return;
    // The true logical edge is independent of the physical opening, even
    // when a north workspace temporarily covers part of the first line.
    let start: { x: number; y: number } | undefined;
    for (const fragment of image.fragments) {
      if (fragment.startX === undefined) continue;
      const edge = project({ ...fragment, x: fragment.startX, width: 0 });
      if (edge.top >= top && edge.top < bottom && edge.left >= left && edge.left <= right)
        start = { x: edge.left, y: edge.top };
    }
    const fit = ambiguous && !whole ? undefined : fitPivotLeaves(
      { left: left + 6, right: right - 6, top: top + 6, bottom: bottom - 6 },
      { left: Math.max(left, opening.left), right: Math.min(right, opening.right),
        top: Math.max(top, opening.top), bottom: Math.min(bottom, opening.bottom) },
      edges.map(view => !view.body.hidden), start);
    if (!fit && !ambiguous) return;

    return { fit, ambiguous, start, fallback: { x: Math.max(first.left, left), y: Math.max(first.top, top) },
      originX: origin.left + shell.clientLeft, originY: origin.top + shell.clientTop };
  }
  function schedule() {
    if (signal.aborted) return;
    frame.enqueue('measure', key, () => {
      if (signal.aborted) return;
      if (!pane.isConnected || pane.closest('[hidden],[inert]')) return source.retire();
      const layout = measure();
      frame.enqueue('paint', key, () => {
        if (signal.aborted) return;
        if (!layout) return source.show(false);
        const { fit, start, fallback, originX, originY, ambiguous } = layout;
        root.dataset.formation = fit?.formation ?? 'uncertain';
        root.dataset.clipped = String(!start);
        root.dataset.tracking = ambiguous ? 'uncertain' : 'scalar';
        const cue = start ?? fallback;
        Object.assign(source.startCue.style, { left: cue.x - originX + 'px', top: cue.y - originY + 'px' });
        source.startCue.title = start ? 'Mention start' : 'Start offscreen';
        source.warning.hidden = !ambiguous;
        if (ambiguous) {
          source.warning.textContent = 'Line uncertain · invoke Pivot again';
          Object.assign(source.warning.style, { left: fallback.x - originX + 'px', top: fallback.y - originY + 'px' });
        }
        edges.forEach(({ edge }, index) => {
          const box = fit?.leaves[index];
          edge.hidden = !box;
          if (!box) return;
          edge.dataset.rise = String(box.rise);
          edge.style.setProperty('--room', box.room + 'px');
          Object.assign(edge.style, { left: box.x - originX + 'px', top: box.y - originY + 'px', width: box.width + 'px' });
        });
        source.show(true);
      });
    });
  }
  schedule();
  return { update(next: Interval) {
    // An edit before the first measurement invalidates the pointer frame.
    if (tracking.pointer) {
      tracking.pointer = undefined;
      tracking.scalar = undefined;
    }
    range = next;
    demand.update(next);
    pinScalar();
    schedule();
  }, schedule };
}
