/** Segment one requested Text Block using native word segmentation. Spans are
 * half-open code-point gaps from the Block start, including punctuation.
 * Glossary. [Text gap](../../metamorphosis/ontology/glossary.md#term-text-gap). */
export function wordSpans(text: string) {
  const words: { start: number; end: number }[] = [];
  let offset = 0;
  for (const part of new Intl.Segmenter(undefined, { granularity: 'word' }).segment(text)) {
    const start = offset; offset += [...part.segment].length;
    if (!/^\s+$/u.test(part.segment)) words.push({ start, end: offset });
  }
  return { words, offset };
}

/** Return the containing or following word for an existing native selection reader. */
export function wordSelection(text: string) {
  const { words, offset } = wordSpans(text);
  return (index: number) => {
    let lo = 0, hi = words.length;
    while (lo < hi) { const mid = (lo + hi) >>> 1; if (words[mid].end <= index) lo = mid + 1; else hi = mid; }
    return words[Math.min(lo, words.length - 1)] ?? { start: 0, end: offset };
  };
}
