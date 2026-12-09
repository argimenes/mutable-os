/**
 * Map edition III continuation boundaries and mounted page selections to canonical ranges.
 * A logical block can span several frames.
 * All durable ranges use scalar gaps, while DOM selection APIs address UTF-16 units.
 *
 * Glossary
 * Grapheme — A user-perceived character, possibly made of several Unicode scalars; continuation cuts must preserve it.
 * Continuation — A second or subsequent frame displaying another slice of the same canonical text block.
 * Scalar gap — A text position between Unicode scalar values. A supplementary character advances it by one.
 * UTF-16 offset — A JavaScript string or DOM text position measured in 16-bit code units. A supplementary character advances it by two.
 */
const graphemes = new Intl.Segmenter(undefined, {
  granularity: 'grapheme',
});
// Imported page cuts are preferred scalar gaps. Search nearby whitespace or
// hyphens without splitting a grapheme. The inherited 32-scalar window is a
// layout heuristic; ties keep the first candidate in reading order.
const BREAK_SEARCH_SCALARS = 32;
/**
 * Choose a grapheme boundary near the preferred scalar cut.
 * Prefer nearby whitespace or a hyphen, then the nearest grapheme boundary.
 * Zero and an omitted end preserve their special endpoint meanings.
 */
export function legalBreak(text, preferred) {
  if (preferred === 0) {
    return 0;
  }
  if (preferred === undefined) {
    return Array.from(text).length;
  }
  let scalarGap = 0;
  let preferredBreakGap = 0;
  let breakDistance = Infinity;
  let nearestGraphemeGap = 0;
  let graphemeDistance = Infinity;
  for (const { segment } of graphemes.segment(text)) {
    scalarGap += Array.from(segment).length;
    const delta = Math.abs(scalarGap - preferred);
    if (delta < graphemeDistance) {
      nearestGraphemeGap = scalarGap;
      graphemeDistance = delta;
    }
    if (delta <= BREAK_SEARCH_SCALARS && delta < breakDistance && /[\s\-\u2010]/u.test(segment)) {
      preferredBreakGap = scalarGap;
      breakDistance = delta;
    }
    if (scalarGap > preferred + BREAK_SEARCH_SCALARS) {
      break;
    }
  }
  return breakDistance < Infinity ? preferredBreakGap : nearestGraphemeGap;
}
/**
 * Capture one noncollapsed selection on a single sheet.
 * Check complete graphemes per frame, translate DOM offsets to block-local scalar gaps and merge adjacent slices of the same content.
 * Throw for stale frames or partial graphemes.
 */
export function spatialSelection(selection, editor, byId) {
  if (!selection?.rangeCount || selection.isCollapsed) {
    return;
  }
  const range = selection.getRangeAt(0);
  const element = (n) => (n.nodeType === 1 ? n : n.parentElement);
  const start = element(range.startContainer)?.closest('.folio-ink');
  const end = element(range.endContainer)?.closest('.folio-ink');
  if (!start || !end || start.closest('.folio-sheet') !== end.closest('.folio-sheet')) {
    return;
  }
  const fragments = [];
  for (const ink of start.closest('.folio-sheet').querySelectorAll('.folio-ink')) {
    if (!range.intersectsNode(ink)) {
      continue;
    }
    const frame = ink.closest('[data-frame]');
    const key = byId().get(frame.dataset.frame);
    if (!key) {
      throw Error('This passage is unavailable.');
    }
    const piece = range.cloneRange();
    if (ink !== start) {
      piece.setStart(ink, 0);
    }
    if (ink !== end) {
      piece.setEnd(ink, ink.childNodes.length);
    }
    const prefix = document.createRange();
    prefix.selectNodeContents(ink);
    prefix.setEnd(piece.startContainer, piece.startOffset);
    // DOM ranges count UTF-16 units. Reject a partial grapheme before
    // projecting this mounted continuation into the canonical Block.
    const startUnit = prefix.toString().length;
    const endUnit = startUnit + piece.toString().length;
    if (startUnit === endUnit) {
      continue;
    }
    const text = ink.textContent;
    const edges = new Set([0, text.length, ...Array.from(graphemes.segment(text), (s) => s.index)]);
    if (!edges.has(startUnit) || !edges.has(endUnit)) {
      throw Error('Select complete characters.');
    }
    const frameStartScalar = Number(frame.dataset.start);
    const startScalar = frameStartScalar + Array.from(text.slice(0, startUnit)).length;
    const endScalar = frameStartScalar + Array.from(text.slice(0, endUnit)).length;
    const snapshot = editor.textRanges.snapshot(key, startScalar, endScalar);
    const previous = fragments.at(-1);
    if (previous?.contentKey === snapshot.contentKey && previous.end === startScalar) {
      previous.end = endScalar;
    } else {
      fragments.push(snapshot);
    }
  }
  return fragments.length
    ? {
        ranges: fragments,
        text: range.toString(),
        anchor: start,
      }
    : undefined;
}
