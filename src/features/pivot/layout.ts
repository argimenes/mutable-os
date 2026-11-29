import type { Edge } from './model';
export type PanelBox = { left: number; top: number; width: number; height: number };
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(value, high));

export function pivotLayout(passage: PanelBox, width: number, height: number, expanded: ReadonlySet<Edge>) {
  const margin = Math.min(8, width * 0.02, height * 0.02);
  const x = passage.left + passage.width / 2,
    y = passage.top + passage.height / 2;
  // The opening contains the original range, even when the text wraps or the caret widens it.
  const w = Math.min(width, Math.max(Math.min(154, width * 0.28), passage.width + 16));
  const h = Math.min(height, Math.max(Math.min(56, height / 3), passage.height + 12));
  const opening = {
    left: clamp(x - w / 2, 0, width - w),
    top: clamp(y - h / 2, 0, height - h),
    width: w,
    height: h,
  };
  const right = opening.left + w,
    bottom = opening.top + h;
  const boxes = new Map<Edge, PanelBox>();
  const above = opening.top - margin,
    below = height - bottom - margin;
  const left = opening.left - margin,
    east = width - right - margin;
  const headingHeight = 56;
  const depth = (edge: Edge) => (expanded.has(edge) ? 112 : headingHeight);

  if (Math.min(left, east) < 80 || above < depth('north') || below < depth('south')) {
    // At an edge, use the available space beside the text instead of shifting a panel over it.
    const strips: PanelBox[] = [
      { left: margin, top: margin, width: width - 2 * margin, height: above },
      { left: margin, top: bottom, width: width - 2 * margin, height: below },
      { left: margin, top: margin, width: left, height: height - 2 * margin },
      { left: right, top: margin, width: east, height: height - 2 * margin },
    ];
    const area = (b: PanelBox) => Math.max(0, Math.min(b.width, 432)) * Math.max(0, Math.min(b.height, 260));
    const strip = strips.reduce((best, b) => (area(b) > area(best) ? b : best));
    const widthAvailable = Math.min(432, Math.max(0, strip.width));
    const dock = {
      left: clamp(x - widthAvailable / 2, strip.left, strip.left + strip.width - widthAvailable),
      top: strip.top,
      width: widthAvailable,
      height: Math.max(0, strip.height),
    };
    if (strip === strips[0]) dock.top = opening.top - Math.min(260, dock.height);
    dock.height = Math.min(260, dock.height);
    return { opening, boxes, dock };
  }
  for (const edge of ['west', 'east'] as const) {
    const open = expanded.has(edge);
    const panelWidth = Math.min(208, edge === 'west' ? left : east);
    const panelHeight = open ? Math.min(250, height - 2 * margin) : headingHeight;
    const top = clamp(
      open ? opening.top - headingHeight : y - panelHeight / 2,
      margin,
      height - margin - panelHeight,
    );
    boxes.set(edge, {
      left: edge === 'west' ? opening.left - panelWidth : right,
      top,
      width: panelWidth,
      height: panelHeight,
    });
  }
  const leftLimit = expanded.has('west') ? opening.left : margin;
  const rightLimit = expanded.has('east') ? right : width - margin;
  for (const edge of ['north', 'south'] as const) {
    const open = expanded.has(edge);
    const panelWidth = Math.min(open ? 254 : 208, rightLimit - leftLimit);
    const panelHeight = Math.min(open ? 224 : headingHeight, edge === 'north' ? above : below);
    boxes.set(edge, {
      left: clamp(x - panelWidth / 2, leftLimit, rightLimit - panelWidth),
      top: edge === 'north' ? opening.top - panelHeight : bottom,
      width: panelWidth,
      height: panelHeight,
    });
  }
  return { opening, boxes, dock: undefined };
}
