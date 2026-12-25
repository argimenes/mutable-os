/** Resolve one Block's ordered display preferences. No writer, pagination or
 * persistent tracking. Glossary. [Scalar gaps](../../ontology/glossary.md#term-text-gap)
 * count from the Block start. A [grapheme](../../ontology/glossary.md#term-grapheme)
 * is indivisible even when it spans several scalars. */
const characters = new Intl.Segmenter(undefined,{granularity:'grapheme'});

/** Reject gaps inside characters or empty initial intervals at creation.
 * Never apply this creation condition to edited text during cold Open. */
export function requireInitialCuts(text,preferences) {
  const gaps = new Set([0]);
  let length = 0;
  for (const {segment} of characters.segment(text)) {
    length += Array.from(segment).length;
    gaps.add(length);
  }
  if (preferences.some((gap,i)=>gap<=(preferences[i-1] ?? 0) || gap>=length || !gaps.has(gap)))
    throw Error('Incomplete initial Folio text placement');
}

/** Share boundaries between occurrences. Trial a local eight-scalar radius
 * around the preference, retaining a break after whitespace or a printed
 * hyphen, then nearest such break (earlier ties). Otherwise take the prior
 * grapheme gap. Reserve one grapheme per remaining frame while possible. */
export function displayCuts(text,preferences) {
  const gaps = [0], breaks = new Set();
  let length = 0;
  for (const {segment} of characters.segment(text)) {
    length += Array.from(segment).length;
    gaps.push(length);
    if (/[\s‐-]$/u.test(segment)) breaks.add(length);
  }
  const resolved = [0];
  let index = 0;
  for (const [i,preferred] of preferences.entries()) {
    const lower = Math.min(index+1,gaps.length-1);
    const upper = Math.max(lower,gaps.length-1-(preferences.length-i));
    index = lower;
    while (index<upper && gaps[index+1]<=preferred) index++;
    // Keep both search limits fixed while the winning candidate moves.
    const centre = index;
    let distance = 9;
    for (let j=Math.max(lower,centre-8); j<=Math.min(upper,centre+8); j++) {
      const delta = Math.abs(gaps[j]-preferred);
      if (delta<distance && breaks.has(gaps[j])) {
        distance = delta;
        index = j;
      }
    }
    resolved.push(gaps[index]);
  }
  return [...resolved,length];
}
