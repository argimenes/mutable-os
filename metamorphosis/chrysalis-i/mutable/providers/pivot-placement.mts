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
/* <site id="pivot.position-perspectives" contributes="assertion:FramePhaseOrder assertion:DemandAndEffectiveOutcomeEconomy"/> */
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

  /** Protect the envelope of every visible fragment. Even on a wrapped
   * passage the logical start decides where the north pointer belongs.
   * West has to clear the leftmost line, not just the first glyph. */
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
    let high = bottom, low = top, openingLeft = right;
    let startLine = 0;
    let anchor: number | undefined, fallback: number | undefined;
    for (const fragment of image.fragments) {
      const box = project(fragment);
      if (box.bottom <= top || box.top >= bottom || box.right <= left || box.left >= right) continue;
      high = Math.min(high, box.top);
      low = Math.max(low, box.bottom);
      openingLeft = Math.min(openingLeft, Math.max(left, box.left));
      if (fallback === undefined) startLine = (Math.max(top, box.top) + Math.min(bottom, box.bottom)) / 2;
      fallback ??= Math.max(left, box.left);
      if (fragment.startX !== undefined && box.top >= top) {
        const edge = project({ ...fragment, x: fragment.startX, width: 0 }).left;
        if (edge >= left && edge <= right) {
          anchor = edge;
          startLine = (box.top + Math.min(box.bottom, bottom)) / 2;
        }
      }
    }
    if (fallback === undefined || right <= left) return;
    const above = high - top, below = bottom - low;
    const x = anchor ?? fallback;
    const originX = origin.left + shell.clientLeft, originY = origin.top + shell.clientTop;
    // Local CSS budgets match the 32px headings, 10px pointer and 6px
    // pane inset. Reserve a few readable lines and room for a wrapping
    // role form. Preferred widths cap line length, never size the Window.
    const heading = 32, inset = 6, pointer = 10;
    // A north row needs a disclosure plus a scrollable actions strip.
    // West needs a role selector and enough width to wrap its controls.
    // These fit estimates are local layout choices, not screen limits.
    const northRoom = above - pointer - heading - inset;
    const westEnd = openingLeft - pointer;
    const westWidth = Math.min(340, westEnd - left - inset);
    const westDown = bottom - inset - startLine - heading / 2;
    const westUp = startLine - heading / 2 - top - inset;
    // At the bottom of a pane the west body grows upward. In that case
    // yield north's overhang to keep the two scrollports disjoint.
    const rise = westDown < 100;
    const westRoom = rise ? westUp : westDown;
    const northLimit = rise ? openingLeft : left + inset;
    const northWidth = Math.min(420, right - inset - northLimit);
    if (northRoom >= 80 && westRoom >= 100 && westWidth >= 180 && northWidth >= 240) {
      const northLeft = Math.max(northLimit, Math.min(x - 24, right - inset - northWidth));
      return { formation: 'cardinal' as const, left: northLeft - originX, y: high - pointer - originY,
        width: northWidth, tip: x - northLeft, clipped: anchor === undefined, northRoom,
        westWidth, westRoom, westEnd: westEnd - northLeft, westCenter: startLine - high + pointer, rise };
    }
    // A separate control rail fits above the first line when there are
    // 32 CSS px for its buttons and 6 px for the pointer. The two bodies
    // may then unfold below even a long wrapped Mention.
    const upward = above > below && below < 260;
    const split = !upward && above >= 38;
    const space = Math.max(0, (upward ? above : below) - 10);
    const width = Math.min(630, right - left - 8);
    const start = Math.max(left + 4, Math.min(x - 20, right - width - 4));
    return { formation: 'shelf' as const, split, distance: low - high + 12, left: start - originX,
      tip: x - start, width, space, upward, y: (upward ? high - 6 : low + 6) - originY, clipped: anchor === undefined };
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
        const { left, width, y, clipped, tip } = layout;
        root.dataset.formation = layout.formation;
        root.dataset.clipped = String(clipped);
        root.style.setProperty('--tip', tip + 'px');
        Object.assign(root.style, { left: left + 'px', top: y + 'px', width: width + 'px' });
        if (layout.formation === 'cardinal') {
          root.dataset.rise = String(layout.rise);
          // Keep the button on the end nearest the actual edge when the
          // right pane boundary pushes the workspace back over the start.
          root.dataset.reverse = String(tip > width / 2);
          root.style.setProperty('--north-room', layout.northRoom + 'px');
          root.style.setProperty('--west-room', layout.westRoom + 'px');
          root.style.setProperty('--west-end', layout.westEnd + 'px');
          root.style.setProperty('--west-center', layout.westCenter + 'px');
          root.style.setProperty('--west-width', layout.westWidth + 'px');
          return source.show(true);
        }
        const { space, upward } = layout;
        root.dataset.split = String(layout.split);
        // Two minimally readable bodies need 180px apiece plus their gap.
        // Below that, share the free band vertically as in the narrow shelf.
        const stacked = width < 366;
        const room = space - (layout.split ? 36 : 70);
        root.dataset.stacked = String(stacked);
        root.dataset.tight = String(room < (stacked ? 100 : 48));
        root.style.setProperty('--distance', layout.distance + 'px');
        root.dataset.upward = String(upward);
        root.style.setProperty('--room', Math.max(0, room) + 'px');
        source.show(width >= 2 * 88 + 6 && room >= 0);
      });
    });
  }
  schedule();
  return { update(range: Interval) { demand.update(range); schedule(); }, schedule };
}
