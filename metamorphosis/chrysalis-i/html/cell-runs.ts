/** Describe detached linguistic runs for consumers of a mounted Text inspection.
 * The live editor supplies source text. The occurrence supplies geometry during
 * its Measure phase. No native Cell, writer or layout subscription leaves either.
 *
 * Glossary
 * [Logical character](../../ontology/domain-foundations.md#cell-and-character-positions) — an extended grapheme cluster.
 * [Text gap](../../ontology/glossary.md#term-text-gap) — zero-based boundary in this Block.
 * [UTF-16 unit](../../ontology/glossary.md#term-utf16-unit) — JavaScript string code unit.
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one native mount and geometry scope.
 */
import { segmentLogicalCharacters } from '../sdk/character-standoff.ts';
import type { Editor } from '../sdk/editing.ts';

export interface CellRunGeometry {
  /** Left edge in unscaled CSS pixels from this occurrence's SVG origin. */
  readonly x: number;
  /** Top edge in the same coordinate space, independent of scroll translation. */
  readonly y: number;
  /** Horizontal extent in local CSS pixels. A native zero width is valid. */
  readonly width: number;
  /** Vertical extent in local CSS pixels, enclosing any native fragments. */
  readonly height: number;
}

export interface CellRunCell {
  /** One extended grapheme cluster, with the exact source spelling. */
  readonly value: string;
  /** Number of UTF-16 code units in value. This can differ from its scalar count. */
  readonly utf16Length: number;
  /** Detached rectangle in the invoking occurrence's SVG coordinate space. */
  readonly geometry: CellRunGeometry;
}

export interface CellRun {
  /** Exact convenient concatenation of the logical Cells in this run. */
  readonly text: string;
  /** Measured logical Cells, in source order even on a right-to-left line. */
  readonly cells: readonly CellRunCell[];
}

export type CellRunRequest =
  | {
      /** Explicit whole-Block linguistic inventory. */
      readonly kind: 'words' | 'sentences';
    }
  | {
      /** Target a single word-like run. */
      readonly kind: 'word-at';
      /** Captured Block-local scalar gap, including the edges. */
      readonly gap: number;
      /** At a boundary, the caller supplies the side it actually intends. */
      readonly side: 'before' | 'after';
    };

export type CellRunRead =
  | {
      readonly kind: 'exact';
      /** Owner revision checked before and after the same occurrence Measure reaction. */
      readonly revision: number;
      /** Source-ordered runs measured together in that reaction. */
      readonly runs: readonly CellRun[];
    }
  | {
      readonly kind: 'unavailable';
      /** No proven word/boundary, or no coherent source, occurrence or physical image. */
      readonly reason: 'linguistic-boundary' | 'occurrence';
    };

type TextSource = Pick<Editor, 'length' | 'read' | 'readRange' | 'unitAt'>;
type ReadCellRectangle = (startUnit: number, endUnit: number) => CellRunGeometry | undefined;

/** Largest source context considered on each side of a targeted gap, in scalars.
 * This is a local workload limit. Longer unbroken context uses the caller's ordinary fallback. */
const wordContextScalars = 128;
let words: Intl.Segmenter | undefined;
let sentences: Intl.Segmenter | undefined;

/** Share the word-like segmentation policy with logical native motion. No
 * Cells or geometry are read until a Measure consumer asks for them. */
export function segmentLogicalWords(text: string): Intl.Segments {
  return (words ??= new Intl.Segmenter('und', { granularity: 'word' })).segment(text);
}

/** Read only the requested source and produce a list of runs, or refuse the entire
 * image if a Cell is unmeasurable. The supplied reader owns this Measure turn.
 *
 * For a targeted word, read a bounded scalar slice, convert its origin and the
 * captured gap to UTF-16, and prove the local segment does not depend on a
 * truncated edge. For a whole inventory, iterate linguistic and grapheme
 * segments in source order. Measure each admitted grapheme as one native range.
 * Only detached values remain after this call.
 */
export function readMeasuredCellRuns(
  editor: TextSource,
  request: CellRunRequest,
  revision: number,
  readRectangle: ReadCellRectangle,
): CellRunRead {
  const unavailable = { kind: 'unavailable', reason: 'linguistic-boundary' } as const;
  const targeted = request.kind === 'word-at';
  if (targeted && (!Number.isInteger(request.gap) || request.gap < 0 || request.gap > editor.length))
    return unavailable;
  if (typeof Intl.Segmenter !== 'function') return unavailable;
  const from = targeted ? Math.max(0, request.gap - wordContextScalars) : 0;
  const to = targeted ? Math.min(editor.length, request.gap + wordContextScalars) : editor.length;
  const text = targeted ? editor.readRange(from, to) : editor.read();
  const originUnit = from ? editor.unitAt(from) : 0;
  const segments = request.kind === 'sentences'
    ? (sentences ??= new Intl.Segmenter('und', { granularity: 'sentence' })).segment(text)
    : segmentLogicalWords(text);
  let selected: Iterable<Intl.SegmentData> = segments;
  if (targeted) {
    const unit = editor.unitAt(request.gap) - originUnit;
    const word = segments.containing(unit - (request.side === 'before' ? 1 : 0));
    if (!word?.isWordLike) return unavailable;
    // An ordinary ASCII whitespace separator or the actual Block edge fences
    // the word context. NBSP and other script-dependent separators do not prove
    // that truncating this source view preserves a linguistic boundary.
    const end = word.index + word.segment.length;
    if ((from > 0 && !/[ \t\r\n]/.test(text.slice(0, word.index))) ||
        (to < editor.length && !/[ \t\r\n]/.test(text.slice(end))))
      return unavailable;
    selected = [word];
  }

  const runs: CellRun[] = [];
  // One logical-character stream over the same context as linguistic segmentation.
  // Advancing through skipped punctuation is cheap and performs no geometry reads.
  const characters = segmentLogicalCharacters(text)[Symbol.iterator]();
  let character = characters.next();
  for (const { segment, index, isWordLike } of selected) {
    if (request.kind !== 'sentences' && !isWordLike) continue;
    const cells: CellRunCell[] = [];
    const end = index + segment.length;
    while (!character.done && character.value.index + character.value.segment.length <= index)
      character = characters.next();
    let nextUnit = index;
    while (nextUnit < end) {
      if (character.done || character.value.index !== nextUnit) return unavailable;
      const value = character.value.segment;
      const utf16Length = value.length;
      const after = nextUnit + utf16Length;
      if (after > end) return unavailable;
      const geometry = readRectangle(originUnit + nextUnit, originUnit + after);
      if (!geometry) return { kind: 'unavailable', reason: 'occurrence' };
      cells.push({ value, utf16Length, geometry });
      nextUnit = after;
      character = characters.next();
    }
    runs.push({ text: segment, cells });
  }
  return { kind: 'exact', revision, runs };
}
