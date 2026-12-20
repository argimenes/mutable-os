/** Pure Drawer decisions. The controller supplies source identity and the
 * accepted character view. This module neither reads nor writes a Document.
 * Glossary. [Text gap](../../../ontology/glossary.md#term-text-gap) — Block-local boundary.
 */
import { wordSpans } from '../../../../src/input/word-selection.ts';
import type { BlockScalarGap, CharacterStandoff, Splice, StandoffAnchor } from '../../sdk.ts';

interface InvocationRegion {
  /** Exact mounted occurrence described by these limits. */
  readonly occurrence: object;
  /** Inclusive outer source gaps, measured in scalars from the original Block start. */
  readonly start: BlockScalarGap;
  readonly end: BlockScalarGap;
}

/** Capture the contiguous union of ranges that cover the original gap. Point
 * marks and merely adjacent ranges cannot increase either outer boundary. */
export function captureInvocationRegion(occurrence: object, gap: BlockScalarGap, anchors: readonly StandoffAnchor[]): InvocationRegion {
  let start = gap;
  let end = gap;
  for (const anchor of anchors) {
    if (anchor.kind !== 'range' || anchor.start > gap || anchor.end <= gap) continue;
    start = Math.min(start, anchor.start);
    end = Math.max(end, anchor.end);
  }
  return { occurrence, start, end };
}

/** The outer gaps count for lifetime even where the ordinary half-open query
 * no longer shows a mark. Another occurrence always falls outside. */
export function insideInvocationRegion(region: InvocationRegion, occurrence: object, gap: BlockScalarGap) {
  return region.occurrence === occurrence && gap >= region.start && gap <= region.end;
}

/** Revalidate one native splice that is strictly disjoint from both the
 * captured region and the retained selection. An edit touching either
 * boundary lacks that proof and retires the invocation. */
/* <site id="drawer.revalidate-invocation-region" checks="assertion:AnnotationDrawerOccurrence"/> */
export function revalidateInvocationRegion(
  region: InvocationRegion, selection: Readonly<{ anchor: BlockScalarGap; head: BlockScalarGap }>, splice: Splice,
) {
  const first = Math.min(region.start, selection.anchor, selection.head);
  const last = Math.max(region.end, selection.anchor, selection.head);
  if (splice.at > last) return { region, selection };
  if (splice.at + splice.removedScalars >= first) return;
  const shift = splice.insertedScalars - splice.removedScalars;
  return {
    region: { ...region, start: region.start + shift, end: region.end + shift },
    selection: { anchor: selection.anchor + shift, head: selection.head + shift },
  };
}

export type CharacterEdit = 'earlier' | 'later' | 'previous-word' | 'next-word' |
  'extend-end' | 'shorten-end' | 'extend-start' | 'shorten-start';

/** Translate an explicit gesture to the source writer's exact coordinates.
 * Failure leaves the original untouched. Only word gestures read the full text
 * for word boundaries. All new destinations use the accepted character view. */
export function proposeCharacterEdit(
  characters: CharacterStandoff, original: StandoffAnchor, edit: CharacterEdit, source?: { read(): string },
): StandoffAnchor {
  const anchor = characters.requireCharacterAnchor(original);
  if (edit === 'previous-word' || edit === 'next-word') {
    if (!source) throw Error('Word navigation needs the current Text.');
    const { words } = wordSpans(source.read());
    const start = original.kind === 'range' ? original.start : original.at;
    const word = edit === 'previous-word'
      ? words.findLast(candidate => candidate.start < start && candidate.end <= start)
      : words.find(candidate => candidate.start > start);
    if (!word) throw Error('No adjacent word in this Text.');
    const target: StandoffAnchor = anchor.kind === 'range'
      ? { kind: 'range', ...word }
      : { kind: 'point', at: word.start, affinity: anchor.affinity };
    return characters.toScalarAnchor(characters.requireCharacterAnchor(target));
  }
  const step = (gap: number, direction: 'previous' | 'next') => {
    const destination = characters.adjacentGap(gap, direction);
    if (destination === undefined) throw Error('No adjacent character in this direction.');
    return destination;
  };
  if (edit === 'earlier' || edit === 'later') {
    const direction = edit === 'earlier' ? 'previous' : 'next';
    return characters.toScalarAnchor(anchor.kind === 'point'
      ? { ...anchor, at: step(anchor.at, direction) }
      : { ...anchor, start: step(anchor.start, direction), end: step(anchor.end, direction) });
  }
  if (anchor.kind === 'point') throw Error('A point has no extent.');
  const start = edit === 'extend-start' ? step(anchor.start, 'previous')
    : edit === 'shorten-start' ? step(anchor.start, 'next') : anchor.start;
  const end = edit === 'extend-end' ? step(anchor.end, 'next')
    : edit === 'shorten-end' ? step(anchor.end, 'previous') : anchor.end;
  if (start >= end) throw Error('Keep a nonempty range.');
  return characters.toScalarAnchor({ kind: 'range', start, end });
}
