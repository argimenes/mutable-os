/**
 * Map edition III continuation boundaries and mounted page selections to canonical ranges.
 * A logical block can span several frames.
 * All durable ranges use scalar gaps, while DOM selection APIs address UTF-16 units.
 *
 * Glossary
 * [Grapheme](../../../metamorphosis/ontology/glossary.md#term-grapheme) — A user-perceived character, possibly made of several Unicode scalars; continuation cuts must preserve it.
 * [Continuation](../../../metamorphosis/ontology/glossary.md#term-continuation) — A second or subsequent frame displaying another slice of the same canonical text block.
 * [Scalar gap](../../../metamorphosis/ontology/glossary.md#term-text-gap) — A text position between Unicode scalar values. A supplementary character advances it by one.
 * [UTF-16 offset](../../../metamorphosis/ontology/glossary.md#term-utf16-unit) — A JavaScript string or DOM text position measured in 16-bit code units. A supplementary character advances it by two.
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
 * A preferred gap of zero selects the start. Undefined selects the current scalar length of the text.
 */
function findGraphemeSafePageBreak(text, preferredScalarGap) {
  if (preferredScalarGap === 0) {
    return 0;
  }
  if (preferredScalarGap === undefined) {
    return Array.from(text).length;
  }
  let scalarGap = 0;
  let preferredBreakGap = 0;
  let breakDistance = Infinity;
  let nearestGraphemeGap = 0;
  let graphemeDistance = Infinity;
  for (const { segment } of graphemes.segment(text)) {
    scalarGap += Array.from(segment).length;
    const distanceInScalars = Math.abs(scalarGap - preferredScalarGap);
    if (distanceInScalars < graphemeDistance) {
      nearestGraphemeGap = scalarGap;
      graphemeDistance = distanceInScalars;
    }
    if (
      distanceInScalars <= BREAK_SEARCH_SCALARS &&
      distanceInScalars < breakDistance &&
      /[\s\-\u2010]/u.test(segment)
    ) {
      preferredBreakGap = scalarGap;
      breakDistance = distanceInScalars;
    }
    if (scalarGap > preferredScalarGap + BREAK_SEARCH_SCALARS) {
      break;
    }
  }
  return breakDistance < Infinity ? preferredBreakGap : nearestGraphemeGap;
}
/**
 * Index authored frame placements in publication order for page navigation and
 * mention summaries. The reader rebuilds this index when page membership,
 * frame IDs or page numbers change. It borrows the frame descriptors so callers
 * can compare their identities. Building it never reads canonical block text.
 */
export function createPublicationFrameLookup(pages) {
  const locationsByBlockId = new Map();
  for (const page of pages) {
    for (const frame of page.frames) {
      let locations = locationsByBlockId.get(frame.id);
      if (!locations) {
        locations = [];
        locationsByBlockId.set(frame.id, locations);
      }
      locations.push({
        /** One-based authored page number, used by the composition navigator. */
        page: page.number,
        /** Borrowed frame descriptor. The study's mention inspector exposes the existing key f. */
        f: frame,
      });
    }
  }

  return {
    /** Does this canonical block have any placement, including an unmounted page? */
    hasBlock(blockId) {
      return locationsByBlockId.has(blockId);
    },
    /** Borrow the ordered placements for this block, or return an empty list. */
    locationsForBlock(blockId) {
      return locationsByBlockId.get(blockId) ?? [];
    },
    /**
     * Find placements intersecting the current half-open block-local scalar range.
     * A continuation cut is a preferred gap which may shift to a grapheme boundary
     * after edits. Supply the reader for the range’s canonical content key.
     * It runs once only if a cut requires current text. Whole-block
     * frames need no text. Unpositioned blocks and disjoint ranges give no matches.
     */
    findRangeLocations(blockId, range, readCanonicalBlockText) {
      const matches = [];
      let text;
      for (const { page, f: frame } of locationsByBlockId.get(blockId) ?? []) {
        const start = frame.start
          ? findGraphemeSafePageBreak((text ??= readCanonicalBlockText(range.contentKey)), frame.start)
          : 0;
        const end = frame.end === undefined
          ? Infinity
          : findGraphemeSafePageBreak((text ??= readCanonicalBlockText(range.contentKey)), frame.end);
        if (range.start < end && range.end > start) matches.push({ page, f: frame });
      }
      return matches;
    },
  };
}

/**
 * Capture one noncollapsed selection on a single sheet.
 * Check complete graphemes per frame, translate DOM offsets to block-local scalar gaps and merge adjacent slices of the same content.
 * Return undefined for an absent or collapsed selection, endpoints outside the same sheet, or no selected text fragments. A stale frame or partial grapheme throws.
 */
function captureCanonicalPageSelection(selection, editor, byId) {
  if (!selection?.rangeCount || selection.isCollapsed) {
    return;
  }
  const range = selection.getRangeAt(0);
  const getBoundaryElement = (n) => (n.nodeType === 1 ? n : n.parentElement);
  const start = getBoundaryElement(range.startContainer)?.closest('.folio-ink');
  const end = getBoundaryElement(range.endContainer)?.closest('.folio-ink');
  if (!start || !end || start.closest('.folio-sheet') !== end.closest('.folio-sheet')) {
    return;
  }
  const fragments = [];
  for (const ink of start.closest('.folio-sheet').querySelectorAll('.folio-ink')) {
    if (!range.intersectsNode(ink)) {
      continue;
    }
    const frame = ink.closest('[data-frame]');
    const frameNodeKey = byId().get(frame.dataset.frame);
    if (!frameNodeKey) {
      throw Error('This passage is unavailable.');
    }
    const selectedFrameRange = range.cloneRange();
    if (ink !== start) {
      selectedFrameRange.setStart(ink, 0);
    }
    if (ink !== end) {
      selectedFrameRange.setEnd(ink, ink.childNodes.length);
    }
    const prefix = document.createRange();
    prefix.selectNodeContents(ink);
    prefix.setEnd(selectedFrameRange.startContainer, selectedFrameRange.startOffset);
    // DOM ranges count UTF-16 units. Reject a partial grapheme before
    // projecting this mounted continuation into the canonical Block.
    const startUtf16Offset = prefix.toString().length;
    const endUtf16Offset = startUtf16Offset + selectedFrameRange.toString().length;
    if (startUtf16Offset === endUtf16Offset) {
      continue;
    }
    const text = ink.textContent;
    const edges = new Set([0, text.length, ...Array.from(graphemes.segment(text), (s) => s.index)]);
    if (!edges.has(startUtf16Offset) || !edges.has(endUtf16Offset)) {
      throw Error('Select complete characters.');
    }
    const frameStartScalar = Number(frame.dataset.start);
    const startScalar = frameStartScalar + Array.from(text.slice(0, startUtf16Offset)).length;
    const endScalar = frameStartScalar + Array.from(text.slice(0, endUtf16Offset)).length;
    const snapshot = editor.textRanges.snapshot(frameNodeKey, startScalar, endScalar);
    const previous = fragments.at(-1);
    if (previous?.contentKey === snapshot.contentKey && previous.end === startScalar) {
      previous.end = endScalar;
    } else {
      fragments.push(snapshot);
    }
  }
  return fragments.length
    ? {
        /** Current canonical half-open scalar ranges in DOM order, with adjacent segments merged. */
        ranges: fragments,
        /** Visible browser selection string, including text across frame boundaries. */
        text: range.toString(),
        /** Borrowed mounted element at the selection start for positioning transient UI. */
        anchor: start,
      }
    : undefined;
}

// Retain the established module names used by external consumers.
export {
  findGraphemeSafePageBreak as legalBreak,
  captureCanonicalPageSelection as spatialSelection,
};
