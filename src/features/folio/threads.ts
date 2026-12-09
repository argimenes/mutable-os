/**
 * Project logical Folio relationships onto visible pairs of mounted occurrences.
 * The caller supplies fragment and clipping rectangles in viewport CSS pixels from
 * one measurement pass. This module reads no DOM and retains no layout state.
 *
 * Glossary
 * [Thread](../../../metamorphosis/ontology/glossary.md#term-thread) — A transient SVG connector between mounted endpoints of a logical relationship.
 * [Occurrence](../../../metamorphosis/ontology/glossary.md#term-occurrence) — One mounted presentation of content that can also appear in another place.
 * [Stage](../../../metamorphosis/ontology/glossary.md#term-stage) — The overlay container whose origin defines thread path coordinates in CSS pixels.
 */
export interface ThreadLink {
  /** Stable caller-assigned identity shared by all visible projections of this relationship. */
  id: string;
  /** Logical source key used to look up zero or more mounted endpoints. */
  from: string;
  /** Logical destination key used to look up zero or more mounted endpoints. */
  to: string;
  /** Semantic category retained by each projected path for styling and inspection. */
  kind:
    | 'entity-mention'
    | 'correspondence'
    | 'retrieval'
    | 'evidence'
    | 'counter-evidence'
    | 'inference';
  /** Who or what established the relationship, independent of its visual presentation. */
  origin:
    | 'native-semantic-binding'
    | 'lexical-match'
    | 'retrieval-engine'
    | 'ai-attributed'
    | 'human-authored';
  /** Recorded review state. “not-applicable” denotes a relationship outside this review workflow. */
  review: 'unverified' | 'reviewed' | 'not-applicable';
}

export interface Rect {
  /** Left edge in viewport CSS pixels, measured from the horizontal viewport origin. */
  left: number;
  /** Right edge in viewport CSS pixels, measured from the horizontal viewport origin. */
  right: number;
  /** Top edge in viewport CSS pixels, measured from the vertical viewport origin. */
  top: number;
  /** Bottom edge in viewport CSS pixels, measured from the vertical viewport origin. */
  bottom: number;
}

/** Fragment order is reading order within this mounted source or destination. */
export interface ThreadEndpoint {
  /** Caller-assigned identity for this mounted presentation; several may share a logical key. */
  occurrence: string;
  /** Borrowed fragment bounds in reading order and viewport CSS pixels. An empty list emits no path. */
  rects: readonly Rect[];
  /** Visible viewport rectangle of the enclosing pane, using the same CSS-pixel origin as rects. */
  clip: Rect;
}

/** Intersect viewport rectangles. A shared edge has no visible area. */
function intersectVisibleRectangles(rect: Rect, ...bounds: Rect[]): Rect | undefined {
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
function createStageCurvePath(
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
function findFirstVisibleFragment(endpoint: ThreadEndpoint, stage: Rect) {
  for (const fragment of endpoint.rects) {
    const visible = intersectVisibleRectangles(fragment, endpoint.clip, stage);
    if (visible) return visible;
  }
}

/**
 * Emit one stage-local curve for each visible source/destination occurrence pair, in
 * link order and then occurrence order. Missing or clipped mounts contribute no path.
 * Semantic origin and review status pass through unchanged to the renderer.
 */
function projectVisibleThreadPaths(
  links: readonly ThreadLink[],
  endpoints: ReadonlyMap<string, ThreadEndpoint[]>,
  stage: Rect,
) {
  const paths = [];
  for (const link of links) {
    for (const source of endpoints.get(link.from) ?? []) {
      const start = findFirstVisibleFragment(source, stage);
      if (!start) continue;
      for (const destination of endpoints.get(link.to) ?? []) {
        const end = findFirstVisibleFragment(destination, stage);
        if (!end) continue;
        // Connect facing edges, then translate both attachment points into SVG space.
        const pointsLeft = start.left > end.left;
        const startX = (pointsLeft ? start.left : start.right) - stage.left;
        const endX = (pointsLeft ? end.right : end.left) - stage.left;
        const startY = (start.top + start.bottom) / 2 - stage.top;
        const endY = (end.top + end.bottom) / 2 - stage.top;
        paths.push({
          ...link,
          /** Ordered mounted source/destination identities, which distinguish paths sharing the same logical id. */
          occurrences: [source.occurrence, destination.occurrence],
          /** SVG cubic path data in CSS pixels relative to the overlay stage. */
          path: createStageCurvePath(startX, startY, endX, endY),
        });
      }
    }
  }
  return paths;
}

// Retain the established module names used by external consumers.
export {
  intersectVisibleRectangles as clippedRect,
  createStageCurvePath as threadCurve,
  projectVisibleThreadPaths as resolveThreads,
};
