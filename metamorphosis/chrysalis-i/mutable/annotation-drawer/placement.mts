/** Project the Drawer from the already measured exact caret and known strokes.
 * The owner lends a frame for this read. The result is only viewport CSS pixels.
 * Glossary. [Frame](../../../ontology/glossary.md#term-animation-frame).
 */
import type { DrawerEditionSource } from '../../extensions/edition.mts';
import type { PresentationInspection } from '../../html.ts';
import type { SegmentHit } from '../../sdk.ts';
import type { DrawerPlacement } from './annotation-drawer-contracts.mts';

type FragmentReader = ReturnType<PresentationInspection['requestFragments']>;

/** Clamp to the reading viewport and dock when source paint or room is uncertain.
 * Only the known underline paints participate. Unknown authored renderers may
 * exceed the fragment lane, so their presence never certifies below-caret space. */
export function measureDrawerPlacement(
  source: DrawerEditionSource, inspection: PresentationInspection,
  demand: FragmentReader, hits: readonly SegmentHit[], height: number,
): DrawerPlacement {
  const viewport = source.scroll.getBoundingClientRect();
  const width = Math.max(0, Math.min(hits.length ? 480 : 240, viewport.width - 16));
  const maxHeight = Math.max(0, viewport.height - 16);
  const dock = { docked: true, left: viewport.left + 8,
    top: Math.max(viewport.top + 8, viewport.bottom - Math.min(height, maxHeight) - 8), width, maxHeight };
  const image = demand.read();
  const project = inspection.projectViewportBoxes();
  if (!project || image?.status !== 'exact' || !image.fragments[0] || (hits.length > 0 && width < 336)) return dock;
  const caret = project(image.fragments[0]);
  let bottom = caret.bottom;
  if (caret.top < viewport.top || caret.bottom > viewport.bottom) return dock;
  for (const { segment, header } of hits) {
    if (segment.anchor.kind !== 'range') continue;
    const provider = source.visual(header.type)?.provider;
    if (!provider || !('render' in provider)) continue;
    if (!provider.labelStroke) return dock;
    const slice = inspection.slice(segment.id);
    if (!slice || slice.status !== 'exact') return dock;
    for (const box of slice.fragments) {
      const line = project(box);
      if (line.bottom <= caret.top || line.top >= caret.bottom) continue;
      // The registered open stroke rests at laneY. Include its standard paint allowance.
      bottom = Math.max(bottom, project({ x: box.x, y: box.laneY + 2, width: box.width, height: 0 }).bottom);
    }
  }
  const top = bottom + 6;
  if (top + height > viewport.bottom - 8) return dock;
  const left = Math.max(viewport.left + 8, Math.min(caret.left - 12, viewport.right - width - 8));
  return { docked: false, top, width, maxHeight, left,
    seam: Math.max(9, Math.min(width - 9, caret.left - left)) };
}
