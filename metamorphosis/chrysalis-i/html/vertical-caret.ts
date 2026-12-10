/** Keep one occurrence's preferred visual column while an unmodified vertical arrow moves
 * across shaped text lines. Browser/native selection owns local line movement and IME.
 * An admitted crossing supplies an entry line after its destination gate materialises.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted Text surface.
 * [UTF-16 gap](../../ontology/glossary.md#term-utf16-unit) — position from this surface's text origin.
 * [Viewport](../../ontology/glossary.md#term-viewport) — browser coordinate system for native point hit-testing.
 */
import type { TextProjection } from './text-projection.ts';
import type { bindOccurrenceSelection } from './occurrence-selection.ts';
import type { VerticalCaretEntry } from './navigation.ts';

/** Track the preferred x coordinate in CSS pixels from this Text surface's left edge.
 * A separate source or destination can have different widths. Only current bounds and
 * the requested caret geometry are read. Input listeners retire with this occurrence. */
export function trackVerticalCaret(
  surface: HTMLElement,
  projection: TextProjection,
  selection: ReturnType<typeof bindOccurrenceSelection>,
  scrollport: HTMLElement,
  caretRect: (gap: number) => Pick<DOMRect, 'left' | 'top' | 'bottom'> | undefined,
  signal: AbortSignal,
) {
  let column: number | undefined;
  // Last native UTF-16 gap reached in this surface, used to detect a script or another
  // component changing selection without blur. A shortened line keeps its original X.
  let lastGap: number | undefined;
  // A short entry line may not reach the requested x. Resume it on longer native lines.
  let clampedEntry = false;
  function clear() {
    column = undefined;
    lastGap = undefined;
    clampedEntry = false;
  }
  surface.addEventListener(
    'keyup',
    (event) => {
      if (column !== undefined && (event.key === 'ArrowUp' || event.key === 'ArrowDown'))
        lastGap = selection.readDirectedUtf16Selection()?.head;
    },
    { signal },
  );
  for (const event of ['pointerdown', 'beforeinput', 'compositionstart', 'blur'])
    surface.addEventListener(event, clear, { signal });
  /** Align one shaped visual line to the original column. Reuse the current boundary
   * geometry and do one point lookup after scrolling. Retain clipping information so
   * the next local line can recover X when a short entry could not reach it. */
  function alignVisualLine(unit: number) {
    if (column === undefined) return;
    let line = caretRect(unit);
    if (!line) return;
    const bounds = scrollport.getBoundingClientRect();
    const scrollBy =
      line.top < bounds.top
        ? line.top - bounds.top
        : line.bottom > bounds.bottom
          ? line.bottom - bounds.bottom
          : 0;
    if (scrollBy) {
      scrollport.scrollTop += scrollBy;
      line = caretRect(unit);
      if (!line) return;
    }
    const box = surface.getBoundingClientRect(),
      doc = surface.ownerDocument;
    // An interior point at an outer edge belongs to this flow rather than its
    // neighbour. Half a CSS pixel disambiguates the boundary without measuring glyphs.
    const x = Math.min(Math.max(box.left + column, box.left + 0.5), box.right - 0.5),
      y = (line.top + line.bottom) / 2;
    const point = doc.caretPositionFromPoint?.(x, y);
    let node = point?.offsetNode,
      offset = point?.offset;
    if (!node) {
      const range = doc.caretRangeFromPoint?.(x, y);
      node = range?.startContainer;
      offset = range?.startOffset;
    }
    if (node && offset !== undefined && surface.contains(node)) {
      const hit = projection.offsetAt(node, offset);
      selection.setDirectedUtf16Selection(hit, hit);
      lastGap = hit;
      const placed = caretRect(hit);
      clampedEntry = !!placed && Math.abs(placed.left - box.left - column) > 1;
    }
  }
  return {
    clear,
    /** Capture the origin before native movement. A short or empty intervening text
     * may clamp its own caret, but the following target still receives this original X. */
    preferredAt(unit: number, repeating: boolean) {
      if (!repeating && lastGap !== undefined && lastGap !== unit) clear();
      if (column === undefined) {
        const caret = projection.length() ? caretRect(unit) : undefined;
        if (!caret && projection.length()) return;
        column = caret ? caret.left - surface.getBoundingClientRect().left : 0;
        lastGap = unit;
      }
      return column;
    },
    /** When the previous transfer landed on a clipped column, use the browser's exact
     * next/previous line first. Restore the retained X on that line before publishing
     * the caret. Ordinary unclipped local movement remains browser-native. */
    resumeClippedColumn(advance: boolean, sourceUnit: number) {
      if (!clampedEntry) return false;
      const native = surface.ownerDocument.getSelection();
      if (!native?.modify) return false;
      native.modify('move', advance ? 'forward' : 'backward', 'line');
      const next = selection.readDirectedUtf16Selection()?.head;
      if (next === undefined || next === sourceUnit) {
        selection.setDirectedUtf16Selection(sourceUnit, sourceUnit);
        return false;
      }
      alignVisualLine(next);
      return true;
    },
    /** Focus the newly revealed first or last visual line. Scroll its logical endpoint
     * into the hosting scrollport before using one native shaped-text hit test.
     * The start/end caret remains a valid fallback when the point is obscured. */
    enter(entry: VerticalCaretEntry) {
      surface.focus({ preventScroll: true });
      const unit = entry.edge === 'start' ? 0 : projection.length();
      selection.setDirectedUtf16Selection(unit, unit);
      column = entry.column;
      lastGap = unit;
      if (!projection.length()) {
        surface.scrollIntoView({ block: 'nearest' });
        return;
      }
      alignVisualLine(unit);
    },
  };
}
