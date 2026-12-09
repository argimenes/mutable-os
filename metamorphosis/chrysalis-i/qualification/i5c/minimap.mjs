/** Independent occurrence minimap. The host supplies the measured presentation port and
 * an SVG for this diagram. One keyed paint consumes the union of affected Segment IDs.
 * Every shape is derived from published local CSS pixels. The diagram never reads layout.
 *
 * Glossary
 * [Occurrence](../../../ontology/glossary.md#term-occurrence) — the one source presentation being summarised.
 * [Segment](../../../ontology/glossary.md#term-segment) — one identified anchored extent of a semantic Property.
 */
export function mountAnnotationMinimap(presentation, svg) {
  const frame = presentation.frame.reactions();
  const paintKey = {};
  const damaged = new Set();
  const paths = new Map();
  let paints = 0;
  let notifications = 0;
  let segmentsRead = 0;
  frame.own(() => {
    damaged.clear();
    for (const { node } of paths.values()) node.remove();
    paths.clear();
  });
  presentation.observeCurrent(frame, (notice) => {
    notifications++;
    // A reset can also remove paths, including after a subscriber cursor gap.
    for (const id of notice.kind === 'reset' ? paths.keys() : notice.removed) damaged.add(id);
    for (const row of notice.rows) damaged.add(row.id);
    if (!damaged.size) return;
    frame.enqueue('paint', paintKey, paintDamagedSilhouettes);
  });
  /** Reconcile only changed silhouettes. Coordinates and identity come from the owning
   * occurrence. Recompute the diagram's fitted domain only when an extent can change it. */
  function paintDamagedSilhouettes() {
    paints++;
    let extentChanged = false;
    const current = [...damaged];
    damaged.clear();
    for (const id of current) {
      segmentsRead++;
      const slice = presentation.slice(id);
      const previous = paths.get(id);
      if (!slice?.fragments.length) {
        if (previous) {
          previous.node.remove();
          paths.delete(id);
          extentChanged = true;
        }
        continue;
      }
      const node =
        previous?.node ?? svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'path');
      const path = slice.fragments
        .map((box) => `M${box.x} ${box.laneY}h${Math.max(3, box.width)}`)
        .join(' ');
      if (node.getAttribute('d') !== path) node.setAttribute('d', path);
      if (!previous) {
        node.dataset.segment = String(id);
        node.setAttribute('stroke', '#36594c');
        node.setAttribute('stroke-width', '3');
        node.setAttribute('fill', 'none');
        svg.append(node);
      }
      let right = 0,
        bottom = 0;
      for (const box of slice.fragments) {
        right = Math.max(right, box.x + box.width);
        bottom = Math.max(bottom, box.laneY + 3);
      }
      extentChanged ||= previous?.right !== right || previous?.bottom !== bottom;
      paths.set(id, { node, right, bottom });
    }
    if (extentChanged) {
      let right = 1,
        bottom = 1;
      for (const row of paths.values()) {
        right = Math.max(right, row.right);
        bottom = Math.max(bottom, row.bottom);
      }
      svg.setAttribute('viewBox', `-3 -3 ${right + 6} ${bottom + 6}`);
    }
  }
  return {
    /** Lifetime-local totals for notifications, executed paints and individual consumed slices. */
    work: () => ({ notifications, paints, segmentsRead, visibleSegments: paths.size }),
    dispose: frame.dispose,
  };
}
