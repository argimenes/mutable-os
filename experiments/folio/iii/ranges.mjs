const splitter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
// Imported page cuts are preferred scalar gaps. Search nearby whitespace or
// hyphens without splitting a grapheme. The inherited 32-scalar window is a
// layout heuristic; ties keep the first candidate in reading order.
const BREAK_SEARCH_SCALARS = 32;
export function legalBreak(text, preferred) {
  if (preferred === 0) return 0;
  if (preferred === undefined) return Array.from(text).length;
  let offset = 0,
    best = 0,
    distance = Infinity,
    nearest = 0,
    nearDistance = Infinity;
  for (const { segment } of splitter.segment(text)) {
    offset += Array.from(segment).length;
    const delta = Math.abs(offset - preferred);
    if (delta < nearDistance) {
      nearest = offset;
      nearDistance = delta;
    }
    if (delta <= BREAK_SEARCH_SCALARS && delta < distance && /[\s\-\u2010]/u.test(segment)) {
      best = offset;
      distance = delta;
    }
    if (offset > preferred + BREAK_SEARCH_SCALARS) break;
  }
  return distance < Infinity ? best : nearest;
}
export function spatialSelection(selection, editor, byId) {
  if (!selection?.rangeCount || selection.isCollapsed) return;
  const range = selection.getRangeAt(0),
    element = (n) => (n.nodeType === 1 ? n : n.parentElement);
  const start = element(range.startContainer)?.closest('.folio-ink'),
    end = element(range.endContainer)?.closest('.folio-ink');
  if (!start || !end || start.closest('.folio-sheet') !== end.closest('.folio-sheet')) return;
  const fragments = [];
  for (const ink of start.closest('.folio-sheet').querySelectorAll('.folio-ink')) {
    if (!range.intersectsNode(ink)) continue;
    const frame = ink.closest('[data-frame]'),
      key = byId().get(frame.dataset.frame);
    if (!key) throw Error('This passage is unavailable.');
    const piece = range.cloneRange();
    if (ink !== start) piece.setStart(ink, 0);
    if (ink !== end) piece.setEnd(ink, ink.childNodes.length);
    const prefix = document.createRange();
    prefix.selectNodeContents(ink);
    prefix.setEnd(piece.startContainer, piece.startOffset);
    // DOM ranges count UTF-16 units. Reject a partial grapheme before
    // projecting this mounted continuation into the canonical Block.
    const startUnit = prefix.toString().length;
    const endUnit = startUnit + piece.toString().length;
    if (startUnit === endUnit) continue;
    const text = ink.textContent;
    const edges = new Set([0, text.length, ...Array.from(splitter.segment(text), (s) => s.index)]);
    if (!edges.has(startUnit) || !edges.has(endUnit)) throw Error('Select complete characters.');
    const frameStartScalar = Number(frame.dataset.start);
    const startScalar = frameStartScalar + Array.from(text.slice(0, startUnit)).length;
    const endScalar = frameStartScalar + Array.from(text.slice(0, endUnit)).length;
    const snapshot = editor.textRanges.snapshot(key, startScalar, endScalar);
    const previous = fragments.at(-1);
    if (previous?.contentKey === snapshot.contentKey && previous.end === startScalar)
      previous.end = endScalar;
    else fragments.push(snapshot);
  }
  return fragments.length
    ? { ranges: fragments, text: range.toString(), anchor: start }
    : undefined;
}
