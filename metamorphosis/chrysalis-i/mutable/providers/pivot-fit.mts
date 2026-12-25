/** Compute disjoint rectangles for the four persistent Flint leaves.
 * Glossary. [Viewport](../../../ontology/glossary.md#term-viewport) CSS pixels
 * describe the current frame only. The [fragment](../../../ontology/glossary.md#term-fragment)
 * opening is already clipped to the owner. No DOM or data access here. */
export interface Bounds {
  /** First horizontal edge. */ left: number;
  /** Last horizontal edge. */ right: number;
  /** First vertical edge. */ top: number;
  /** Last vertical edge. */ bottom: number;
}

// CSS chrome includes the attached borders. The minimum scrollport budgets
// are local design choices for a few lines and controls, not device classes.
const title = 36, tools = 34, gap = 8;
const leaf = (x: number, y: number, width: number, room: number, rise = false) =>
  ({ x, y, width, room: Math.min(270, room), rise });

/** Try independent side growth before grouping. A side that grows into a
 * corner takes that corner. When the middle is too narrow, shift the side
 * outward by reducing its width. Prefer less horizontal displacement. */
/* <site id="pivot.fit-leaves" contributes="assertion:DemandAndEffectiveOutcomeEconomy"/> */
export function fitPivotLeaves(pane: Bounds, opening: Bounds, open: boolean[], cue?: { x: number; y: number }) {
  const { left, right, top, bottom } = pane;
  const x = (opening.left + opening.right) / 2;
  const y = (opening.top + opening.bottom) / 2;
  const above = opening.top - top - gap, below = bottom - opening.bottom - gap;
  const northRoom = above - title - tools, southRoom = below - title;
  const minimum = open.map(expanded => expanded ? 184 : 132);
  const down = bottom - y - title / 2, up = y - title / 2 - top;
  const centerWidth = Math.min(346, right - left - minimum[1] - minimum[2] - 2 * gap);
  const availableWest = opening.left - gap - left;
  const availableEast = right - opening.right - gap;

  if (northRoom >= (open[0] ? 84 : 0) && southRoom >= (open[3] ? 84 : 0) &&
      availableWest >= minimum[1] && availableEast >= minimum[2] && centerWidth >= 200 &&
      up >= 0 && down >= 0) {
    const centerLeft = Math.max(left + minimum[1] + gap,
      Math.min(x - centerWidth / 2, right - minimum[2] - gap - centerWidth));
    const centerRight = centerLeft + centerWidth;
    // The protected line can be wider than the north and south workspaces.
    const westEnd = Math.min(opening.left - gap, centerLeft - gap);
    const eastStart = Math.max(opening.right + gap, centerRight + gap);
    const westWidth = Math.min(310, westEnd - left);
    const eastWidth = Math.min(310, right - eastStart);
    const directions = down >= up ? [false, true] : [true, false];
    for (const westUp of directions) for (const eastUp of directions) {
      const westRoom = westUp ? up : down, eastRoom = eastUp ? up : down;
      if ((open[1] && westRoom < 96) || (open[2] && eastRoom < 96)) continue;
      // Allow overhang only beyond the ends of the side title bars.
      function horizontal(north: boolean) {
        const lineClear = north ? opening.top - gap <= y - title / 2 - gap :
          opening.bottom + gap >= y + title / 2 + gap;
        const start = lineClear && (!open[1] || westUp !== north) ? left : westEnd + gap;
        const end = lineClear && (!open[2] || eastUp !== north) ? right : eastStart - gap;
        const width = Math.min(346, end - start);
        let origin = Math.max(start, Math.min(x - width / 2, end - width));
        // Yield some overhang so the start tick of an earlier line can
        // remain in the prose instead of crossing this workspace.
        if (north && cue && cue.y < opening.top && cue.x >= origin && cue.x <= origin + width) {
          if (cue.x + gap + width <= end) origin = cue.x + gap;
          else if (cue.x - gap - width >= start) origin = cue.x - gap - width;
        }
        return leaf(origin, north ? opening.top - gap : opening.bottom + gap,
          width, north ? northRoom : southRoom, north);
      }
      return { formation: 'cardinal', leaves: [
        horizontal(true), leaf(westEnd - westWidth, y + (westUp ? 1 : -1) * title / 2, westWidth, westRoom, westUp),
        leaf(eastStart, y + (eastUp ? 1 : -1) * title / 2, eastWidth, eastRoom, eastUp), horizontal(false),
      ] };
    }
  }

  // Group only within one free band. Narrow panes stack rows. Keep every
  // open scrollport reachable and never extend the shelf across native text.
  const space = Math.max(above, below);
  const width = Math.min(1180, right - left);
  const origin = Math.max(left, Math.min(x - width / 2, right - width));
  for (const columns of [4, 2, 1]) {
    const columnWidth = (width - gap * (columns - 1)) / columns;
    if (columnWidth < 164) continue;
    const rows = 4 / columns;
    const height = (space - tools - (rows - 1) * gap) / rows;
    if (height < title + (open.some(Boolean) ? 48 : 0)) continue;
    const rowHeight = Math.min(270 + title, height);
    const first = above > below ? opening.top - gap - tools - rows * rowHeight - (rows - 1) * gap : opening.bottom + gap;
    return { formation: 'shelf', leaves: open.map((_, i) =>
      leaf(origin + (i % columns) * (columnWidth + gap),
        first + (i === 0 ? 0 : tools) + Math.floor(i / columns) * (rowHeight + gap),
        columnWidth, rowHeight - title)) };
  }
}
