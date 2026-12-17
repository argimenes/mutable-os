/** Derive ordinary character addressing from a live Text editor for Standoff callers.
 * The editor owns source and revision. This module owns only a disposable translation
 * keyed by the editor and its exact text. The native Standoff writer owns admission,
 * updates, history and persistence. Callers keep the returned revision for dispatch.
 *
 * Glossary
 * [Logical character](../../ontology/domain-foundations.md#cell-and-character-positions) — One default extended grapheme cluster.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — A zero-based position between units in one Text Block.
 * [Affinity](../../ontology/glossary.md#term-affinity) — Which side a point follows on coincident insertion.
 */
import type { Editor } from './editing.ts';
import type { StandoffAnchor } from './standoff.ts';
import type { BlockCharacterGap, BlockCharacterIndex, BlockScalarGap } from './text-coordinates.ts';

export type CharacterStandoffAnchor =
  | {
      kind: 'range';
      /** Inclusive start and exclusive end, in gaps between characters from this Block's start. */
      start: BlockCharacterGap;
      end: BlockCharacterGap;
    }
  | {
      kind: 'point';
      /** Character gap, including the start or end of the Block. */
      at: BlockCharacterGap;
      /** Native insertion affinity, preserved through translation. */
      affinity: 'before' | 'after';
    };

/** A valid source anchor may have no ordinary character equivalent. In that case
 * the caller retains the original source anchor for exact presentation or navigation. */
export type CharacterAnchorRead =
  | { kind: 'exact'; anchor: CharacterStandoffAnchor }
  | { kind: 'interior' };

export interface CharacterStandoff {
  /** Owner revision for both these Block coordinates and any synchronous writer call. */
  readonly revision: number;
  /** Number of characters in this Block at the admitted revision. */
  readonly count: number;
  /** Exact source text of the indexed character. End of Block is not a character index. */
  characterAt(index: BlockCharacterIndex): string;
  /** Adjacent gap or undefined at the corresponding end of the Block. */
  adjacentGap(gap: BlockCharacterGap, direction: 'previous' | 'next'): BlockCharacterGap | undefined;
  /** Translate a legal character gap to the corresponding Block scalar gap. */
  toScalarGap(gap: BlockCharacterGap): BlockScalarGap;
  /** Translate a legal scalar gap if it is a character boundary. An interior gap returns undefined. */
  toCharacterGap(gap: BlockScalarGap): BlockCharacterGap | undefined;
  /** Read an exact character anchor or report an interior endpoint without changing it. */
  readAnchor(anchor: StandoffAnchor): CharacterAnchorRead;
  /** Validate an ordinary gesture captured in source offsets, refusing a partial character. */
  requireCharacterAnchor(anchor: StandoffAnchor): CharacterStandoffAnchor;
  /** Prepare the same kind of anchor for the scalar writer. Dispatch at this revision. */
  toScalarAnchor(anchor: CharacterStandoffAnchor): StandoffAnchor;
}

interface GraphemeTable {
  /** Immutable original text, used to reuse the table across non-text edits. */
  readonly text: string;
  /** Index is character gap; value is scalar gap. Both include the final gap. */
  readonly scalarGaps: readonly BlockScalarGap[];
}

/** Only current text and its owner revision are needed for the translation. */
type CharacterSource = Pick<Editor, 'revision' | 'read' | 'readRange'>;

/** One last translation per live editor object. The weak key adds no editor lifetime
 * and the value keeps no editor or owner reference. */
const graphemeTables = new WeakMap<CharacterSource, GraphemeTable>();
/** Created on explicit character demand, independently of ordinary typing. */
let graphemeSegmenter: Intl.Segmenter | undefined;

/** Segment a supplied exact text context using the established default
 * logical character policy. The caller chooses the scope and retains no Cell. */
export function segmentLogicalCharacters(text: string): Intl.Segments {
  if (!graphemeSegmenter) {
    if (typeof Intl.Segmenter !== 'function') throw Error('Character addressing requires Intl.Segmenter.');
    graphemeSegmenter = new Intl.Segmenter('und', { granularity: 'grapheme' });
  }
  return graphemeSegmenter.segment(text);
}

/** Build a monotonic character-to-scalar table across the complete text. Segmenting
 * each TextBuffer leaf independently would split characters with cross-leaf context.
 * No Cells are materialised. The source string is preserved verbatim. */
function segmentBlockCharacters(text: string): GraphemeTable {
  const scalarGaps: BlockScalarGap[] = [0];
  let scalarGap = 0;
  for (const { segment } of segmentLogicalCharacters(text)) {
    for (const _ of segment) scalarGap++;
    scalarGaps.push(scalarGap);
  }
  return { text, scalarGaps };
}

/** Open an ordinary character view of one live Text Block against the caller's owner
 * revision. On explicit demand, a changed source may require a whole-Block read and
 * segmentation. Repeated queries reuse one table. All reads and conversions reject
 * a stale revision, including after Undo/Redo. No writer or subscription is installed. */
/* <site id="standoff.read-character-boundaries" contributes="assertion:CellCharacterAbstraction assertion:CharacterBoundaryCoherence assertion:CellCoordinateContinuity"/> */
export function readCharacterStandoff(editor: CharacterSource, revision = editor.revision): CharacterStandoff {
  function requireCurrentRevision() {
    if (editor.revision !== revision) throw Error('Text changed. Read its character positions again.');
  }
  requireCurrentRevision();
  const text = editor.read();
  let table = graphemeTables.get(editor);
  if (!table || table.text !== text) {
    table = segmentBlockCharacters(text);
    graphemeTables.set(editor, table);
  }
  const scalarGaps = table.scalarGaps;
  const count = scalarGaps.length - 1;

  /** Resolve a character gap in constant time after checking this view's revision. */
  function toScalarGap(gap: BlockCharacterGap): BlockScalarGap {
    requireCurrentRevision();
    if (!Number.isInteger(gap) || gap < 0 || gap > count) throw RangeError('Invalid Block character gap.');
    return scalarGaps[gap];
  }

  /** Find an exact character gap by binary search. An in-bounds scalar gap between
   * two entries is inside a character and has no exact character equivalent. */
  function toCharacterGap(gap: BlockScalarGap): BlockCharacterGap | undefined {
    requireCurrentRevision();
    if (!Number.isInteger(gap) || gap < 0 || gap > scalarGaps[count]) throw RangeError('Invalid Block scalar gap.');
    let lower = 0;
    let upper = count;
    while (lower <= upper) {
      const middle = lower + Math.floor((upper - lower) / 2);
      const boundary = scalarGaps[middle];
      if (boundary === gap) return middle;
      if (boundary < gap) lower = middle + 1;
      else upper = middle - 1;
    }
    return undefined;
  }

  /** Look up a saved anchor without rounding any endpoint or changing point affinity. */
  function readAnchor(anchor: StandoffAnchor): CharacterAnchorRead {
    if (anchor.kind === 'point') {
      const at = toCharacterGap(anchor.at);
      return at === undefined ? { kind: 'interior' } : { kind: 'exact', anchor: { ...anchor, at } };
    }
    const start = toCharacterGap(anchor.start);
    const end = toCharacterGap(anchor.end);
    return start === undefined || end === undefined
      ? { kind: 'interior' }
      : { kind: 'exact', anchor: { kind: 'range', start, end } };
  }

  return Object.freeze<CharacterStandoff>({
    revision,
    get count() {
      requireCurrentRevision();
      return count;
    },
    characterAt(index) {
      requireCurrentRevision();
      if (!Number.isInteger(index) || index < 0 || index >= count) throw RangeError('Invalid Block character index.');
      return editor.readRange(scalarGaps[index], scalarGaps[index + 1]);
    },
    adjacentGap(gap, direction) {
      toScalarGap(gap);
      const next = gap + (direction === 'next' ? 1 : -1);
      return next >= 0 && next <= count ? next : undefined;
    },
    toScalarGap,
    toCharacterGap,
    readAnchor,
    requireCharacterAnchor(anchor) {
      const result = readAnchor(anchor);
      if (result.kind === 'interior') throw Error('An endpoint is inside a character. Choose a whole-character boundary.');
      return result.anchor;
    },
    toScalarAnchor(anchor) {
      if (anchor.kind === 'point') return { ...anchor, at: toScalarGap(anchor.at) };
      const start = toScalarGap(anchor.start);
      const end = toScalarGap(anchor.end);
      if (start >= end) throw RangeError('A character range must contain at least one character.');
      return { kind: 'range', start, end };
    },
  });
}
