/** Lend one native occurrence's geometry to the adjacent Pivot shelf.
 * Glossary. [Fragment](../../../ontology/glossary.md#term-fragment) means
 * one measured run in the Text surface. [Viewport](../../../ontology/glossary.md#term-viewport)
 * coordinates are CSS pixels, converted to the owning Window at Paint. */
import type { PresentationInspection } from '@metamorphosis/chrysalis-i1/html';

interface Placement {
  /** Exact native mount, released on viewport recycling. */ inspection: PresentationInspection;
  /** Scrollport of the invoking Edition. */ pane: HTMLElement;
  /** Child of the containing Window outside the scrolling Text. */ root: HTMLElement;
  /** End of this geometry attachment. */ signal: AbortSignal;
  /** Hide when the entire reference leaves the pane. */ show(visible: boolean): void;
  /** End the binding when its Window becomes ineligible. */ retire(): void;
}
type Interval = { start: number; end: number };

/** Borrow one interval for the active lifetime. The shared range directory
 * reuses coincident measurements. Logical startX comes from the editor's
 * bidi-aware edge resolution. Never guess a logical edge from visual order. */
export function followPivotRange(source: Placement, initial: Interval) {
  const { pane, inspection, signal, root } = source;
  const shell = root.parentElement!;
  const frame = inspection.frame.reactions();
  const key = {};
  const demand = inspection.requestFragments(frame, initial, schedule);
  const resize = new ResizeObserver(schedule);
  const moved = new MutationObserver(schedule);
  resize.observe(pane);
  moved.observe(shell, { attributes: true, attributeFilter: ['style', 'hidden', 'inert', 'class'] });
  pane.ownerDocument.addEventListener('scroll', event => {
    if (event.target === pane.ownerDocument || (event.target instanceof Element && event.target.contains(inspection.surface)))
      schedule();
  }, { signal, capture: true, passive: true });
  window.addEventListener('resize', schedule, { signal });
  signal.addEventListener('abort', () => {
    demand.release();
    frame.dispose();
    resize.disconnect();
    moved.disconnect();
  }, { once: true });

  /** Reserve the entire visible vertical band of the Mention. Prefer space
   * below, then above. In cramped layouts shrink to a scrolling strip. */
  function measure() {
    const image = demand.read();
    if (image?.status !== 'exact') return;
    const project = inspection.projectViewportBoxes();
    if (!project) return;
    const boundary = pane.getBoundingClientRect();
    const origin = shell.getBoundingClientRect();
    const left = Math.max(boundary.left, origin.left, 0);
    const right = Math.min(boundary.right, origin.right, innerWidth) - 16;
    const top = Math.max(boundary.top, origin.top, 0);
    const bottom = Math.min(boundary.bottom, origin.bottom, innerHeight);
    let high = bottom, low = top;
    let anchor: number | undefined, fallback: number | undefined;
    for (const fragment of image.fragments) {
      const box = project(fragment);
      if (box.bottom <= top || box.top >= bottom || box.right <= left || box.left >= right) continue;
      high = Math.min(high, box.top);
      low = Math.max(low, box.bottom);
      fallback ??= Math.max(left, box.left);
      if (fragment.startX !== undefined && box.top >= top) {
        const edge = project({ ...fragment, x: fragment.startX, width: 0 }).left;
        if (edge >= left && edge <= right) anchor = edge;
      }
    }
    if (fallback === undefined || right <= left) return;
    const above = high - top, below = bottom - low;
    // A separate control rail fits above the first line when there are
    // 30 CSS px for its buttons and 6 px for the pointer. The two bodies
    // may then unfold below even a long wrapped Mention.
    const upward = above > below && below < 260;
    const split = !upward && above >= 36;
    const space = Math.max(0, (upward ? above : below) - 10);
    const width = Math.min(630, right - left - 8);
    const x = anchor ?? fallback;
    const start = Math.max(left + 4, Math.min(x - 20, right - width - 4));
    return { split, distance: low - high + 12, left: start - origin.left - shell.clientLeft, tip: x - start, width, space, upward,
      y: (upward ? high - 6 : low + 6) - origin.top - shell.clientTop, clipped: anchor === undefined };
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
        const { left, width, space, y, upward, clipped, tip } = layout;
        root.dataset.split = String(layout.split);
        root.dataset.tight = String(space < (layout.split ? 78 : 110));
        root.style.setProperty('--distance', layout.distance + 'px');
        root.dataset.clipped = String(clipped);
        root.dataset.upward = String(upward);
        root.style.setProperty('--tip', tip + 'px');
        root.style.setProperty('--room', Math.max(0, space - (layout.split ? 0 : 38)) + 'px');
        Object.assign(root.style, { left: left + 'px', top: y + 'px', width: width + 'px',
          maxHeight: space + 'px', transform: upward ? 'translateY(-100%)' : '' });
        source.show(layout.split || space >= 30);
      });
    });
  }
  schedule();
  return { update(range: Interval) { demand.update(range); schedule(); }, schedule };
}
