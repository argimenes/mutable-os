/**
 * Project logical Folio relationships onto visible pairs of mounted occurrences.
 * The caller supplies fragment and clipping rectangles in viewport CSS pixels from
 * one measurement pass. This module reads no DOM and retains no layout state.
 *
 * Glossary
 * Thread — A transient SVG connector between mounted endpoints of a logical relationship.
 * Occurrence — One mounted presentation of content that can also appear in another place.
 * Stage — The overlay container whose origin defines thread path coordinates in CSS pixels.
 */
export interface ThreadLink {
  id: string;
  /** Logical endpoint keys. Each key may have several mounted occurrences. */
  from: string;
  to: string;
  kind:
    | 'entity-mention'
    | 'correspondence'
    | 'retrieval'
    | 'evidence'
    | 'counter-evidence'
    | 'inference';
  origin:
    | 'native-semantic-binding'
    | 'lexical-match'
    | 'retrieval-engine'
    | 'ai-attributed'
    | 'human-authored';
  review: 'unverified' | 'reviewed' | 'not-applicable';
}

export interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Fragment order is reading order within this mounted source or destination. */
export interface ThreadEndpoint {
  occurrence: string;
  rects: readonly Rect[];
  clip: Rect;
}

/** Intersect viewport rectangles. A shared edge has no visible area. */
export function clippedRect(rect: Rect, ...bounds: Rect[]): Rect | undefined {
  let { left, top, right, bottom } = rect;
  for (const bound of bounds) {
    left = Math.max(left, bound.left);
    top = Math.max(top, bound.top);
    right = Math.min(right, bound.right);
    bottom = Math.min(bottom, bound.bottom);
  }
  if (right > left && bottom > top) return { left, top, right, bottom };
}

/** Cubic SVG connector in stage-local pixels. The shared midpoint aligns both tangent handles. */
export function threadCurve(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  vertical = false,
) {
  if (vertical) {
    const midY = (startY + endY) / 2;
    return `M${startX} ${startY} C${startX} ${midY} ${endX} ${midY} ${endX} ${endY}`;
  }
  const midX = (startX + endX) / 2;
  return `M${startX} ${startY} C${midX} ${startY} ${midX} ${endY} ${endX} ${endY}`;
}

/** Use the first fragment surviving both its pane's clip and the thread overlay's stage. */
function firstVisibleFragment(endpoint: ThreadEndpoint, stage: Rect) {
  for (const fragment of endpoint.rects) {
    const visible = clippedRect(fragment, endpoint.clip, stage);
    if (visible) return visible;
  }
}

/**
 * Emit one stage-local curve for each visible source/destination occurrence pair, in
 * link order and then occurrence order. Missing or clipped mounts contribute no path.
 * Semantic origin and review status pass through unchanged to the renderer.
 */
export function resolveThreads(
  links: readonly ThreadLink[],
  endpoints: ReadonlyMap<string, ThreadEndpoint[]>,
  stage: Rect,
) {
  const paths = [];
  for (const link of links) {
    for (const source of endpoints.get(link.from) ?? []) {
      const start = firstVisibleFragment(source, stage);
      if (!start) continue;
      for (const destination of endpoints.get(link.to) ?? []) {
        const end = firstVisibleFragment(destination, stage);
        if (!end) continue;
        // Connect facing edges, then translate both attachment points into SVG space.
        const pointsLeft = start.left > end.left;
        const startX = (pointsLeft ? start.left : start.right) - stage.left;
        const endX = (pointsLeft ? end.right : end.left) - stage.left;
        const startY = (start.top + start.bottom) / 2 - stage.top;
        const endY = (end.top + end.bottom) / 2 - stage.top;
        paths.push({
          ...link,
          occurrences: [source.occurrence, destination.occurrence],
          path: threadCurve(startX, startY, endX, endY),
        });
      }
    }
  }
  return paths;
}
