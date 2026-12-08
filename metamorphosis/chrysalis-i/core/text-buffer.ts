import { LeafTextCoordinates, type CoordinateWork } from './coordinates.ts';

import { replaceDirectorySpan } from './directory.ts';

// I1-C chose bounded leaves to limit local UTF-16 and supplementary-index work.
// Leaf occupancy is a packing policy, independent of the directory spread limit.
const LEAF_UNIT_CAPACITY = 1024;
const MIN_EDITED_LEAF_UNITS = LEAF_UNIT_CAPACITY / 3;
const BALANCED_SPLIT_BELOW_UNITS = 1.5 * LEAF_UNIT_CAPACITY;
interface Chunk {
  text: string;
  coordinates: LeafTextCoordinates;
  scalarEnd: number; // Exclusive cumulative block-local scalar gap.
  unitEnd: number; // Same boundary measured in UTF-16 code units.
}
export interface BufferWork extends CoordinateWork {
  chunksMade: number;
  unitsIndexed: number;
  directoryWrites: number;
  lookups: number;
  unitsJoined: number;
}
function partitionLeaves(text: string, work?: BufferWork, editing = false): Chunk[] {
  if (typeof text !== 'string' || !text.isWellFormed()) throw Error('invalid Unicode text');
  const result: Chunk[] = [];
  for (let start = 0; start < text.length; ) {
    const remaining = text.length - start;
    // Keep slack on both sides of a local split so typing inside a full leaf
    // cannot produce a new one-unit suffix leaf for each keystroke.
    const width =
      editing && remaining > LEAF_UNIT_CAPACITY && remaining < BALANCED_SPLIT_BELOW_UNITS
        ? Math.ceil(remaining / 2)
        : LEAF_UNIT_CAPACITY;
    let end = Math.min(text.length, start + width);
    // A well-formed input lets us detect a split surrogate using its low half.
    if (end < text.length && text.charCodeAt(end) >= 0xdc00 && text.charCodeAt(end) <= 0xdfff)
      end--;
    const str = text.slice(start, end);
    // An owned leaf must not pin a discarded large source string through a substring.
    const owned = text.length > LEAF_UNIT_CAPACITY ? Array.from(str).join('') : str;
    result.push({ text: owned, coordinates: new LeafTextCoordinates(owned, work), scalarEnd: 0, unitEnd: 0 });
    start = end;
    if (work) {
      work.chunksMade++;
      work.unitsIndexed += owned.length;
    }
  }
  return result;
}
// Prefix ends index bounded leaves. Numeric conversions search the directory
// then the leaf's supplementary positions. Whole text is assembled on demand.
export class TextBuffer {
  #leaves: Chunk[];
  #cache: string | undefined;
  #work?: BufferWork;
  constructor(text: string, work?: BufferWork) {
    this.#work = work;
    this.#leaves = partitionLeaves(text, work);
    this.#cache = text;
    this.#reindexSuffix(0);
  }
  #reindexSuffix(from: number) {
    let cumulativeScalars = this.#leaves[from - 1]?.scalarEnd ?? 0;
    let cumulativeUnits = this.#leaves[from - 1]?.unitEnd ?? 0;
    for (let index = from; index < this.#leaves.length; index++) {
      const leaf = this.#leaves[index];
      cumulativeScalars += leaf.coordinates.scalarLength;
      cumulativeUnits += leaf.text.length;
      leaf.scalarEnd = cumulativeScalars;
      leaf.unitEnd = cumulativeUnits;
      if (this.#work) this.#work.directoryWrites++;
    }
  }
  get length() {
    return this.#leaves.at(-1)?.scalarEnd ?? 0;
  }
  get work() {
    return this.#work;
  }
  get count() {
    return this.#leaves.length;
  }
  // This is a gap search: an exact internal boundary can be answered by the
  // leaf on the left. Scalar Cell lookups instead belong to the right page.
  #locate(gap: number, key: 'scalarEnd' | 'unitEnd') {
    const max = this.#leaves.at(-1)?.[key] ?? 0;
    if (!Number.isSafeInteger(gap) || gap < 0 || gap > max)
      throw Error('invalid ' + (key === 'scalarEnd' ? 'scalar' : 'UTF-16') + ' gap');
    let lo = 0,
      hi = this.#leaves.length - 1;
    while (lo < hi) {
      if (this.#work) this.#work.lookups++;
      const mid = (lo + hi) >>> 1;
      if (this.#leaves[mid][key] < gap) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  unit(gap: number) {
    const i = this.#locate(gap, 'scalarEnd'),
      p = this.#leaves[i],
      prev = this.#leaves[i - 1];
    return p ? (prev?.unitEnd ?? 0) + p.coordinates.scalarGapToUtf16Gap(gap - (prev?.scalarEnd ?? 0)) : 0;
  }
  scalar(unit: number) {
    const i = this.#locate(unit, 'unitEnd'),
      p = this.#leaves[i],
      prev = this.#leaves[i - 1];
    return p ? (prev?.scalarEnd ?? 0) + p.coordinates.utf16GapToScalarGap(unit - (prev?.unitEnd ?? 0)) : 0;
  }
  slice(start: number, end: number) {
    const first = this.#locate(start, 'scalarEnd'),
      last = this.#locate(end, 'scalarEnd');
    if (end < start) throw Error('reversed range');
    if (start === end) return '';
    const out: string[] = [];
    for (let i = first; i <= last; i++) {
      const p = this.#leaves[i],
        base = p.scalarEnd - p.coordinates.scalarLength;
      out.push(
        p.text.slice(
          p.coordinates.scalarGapToUtf16Gap(Math.max(0, start - base)),
          p.coordinates.scalarGapToUtf16Gap(Math.min(p.coordinates.scalarLength, end - base)),
        ),
      );
    }
    return out.join('');
  }
  /** Full export joins all leaves on the first read after an edit. Range
   * reads and numeric conversions do not populate this cache. */
  read() {
    if (this.#cache === undefined) {
      this.#cache = this.#leaves.map((c) => c.text).join('');
      if (this.#work) this.#work.unitsJoined += this.#cache.length;
    }
    return this.#cache;
  }
  /** Stage one replacement against the current directory. The writer installs
   * the result once, before publishing. Preparation may charge diagnostic
   * work but queries still see the old text until installation. */
  prepare(start: number, end: number, inserted: string) {
    const firstLeaf = this.#locate(start, 'scalarEnd');
    let lastLeaf = this.#locate(end, 'scalarEnd');
    if (end < start || typeof inserted !== 'string' || !inserted.isWellFormed())
      throw Error('invalid replacement');

    const leftLeaf = this.#leaves[firstLeaf];
    const rightLeaf = this.#leaves[lastLeaf];
    // Conservative pre-deletion bound keeps ordinary typing on one leaf.
    // After a large deletion, send an underfull leaf through neighbour packing.
    if (
      leftLeaf &&
      leftLeaf === rightLeaf &&
      leftLeaf.text.length + inserted.length <= LEAF_UNIT_CAPACITY
    ) {
      const baseScalar = leftLeaf.scalarEnd - leftLeaf.coordinates.scalarLength;
      const startUnit = leftLeaf.coordinates.scalarGapToUtf16Gap(start - baseScalar);
      const endUnit = leftLeaf.coordinates.scalarGapToUtf16Gap(end - baseScalar);
      const editedUnits = leftLeaf.text.length - endUnit + startUnit + inserted.length;
      if (this.#leaves.length === 1 || editedUnits >= MIN_EDITED_LEAF_UNITS) {
        const coordinates = leftLeaf.coordinates.prepareReplacement(start - baseScalar, end - baseScalar, inserted);
        const nextText =
          leftLeaf.text.slice(0, startUnit) + inserted + leftLeaf.text.slice(endUnit);
        if (this.#work) this.#work.unitsIndexed += inserted.length;
        return {
          scalars: coordinates.insertedScalarCount,
          install: () => {
            const suffixMoved =
              leftLeaf.text.length !== nextText.length || end - start !== coordinates.insertedScalarCount;
            coordinates.install();
            leftLeaf.text = nextText;
            this.#cache = undefined;
            if (suffixMoved) this.#reindexSuffix(firstLeaf);
          },
        };
      }
    }

    // Repack the touched span plus at most one small neighbour. Everything
    // outside it retains its string and leaf-local coordinate index.
    const prefix =
      leftLeaf?.text.slice(
        0,
        leftLeaf.coordinates.scalarGapToUtf16Gap(start - leftLeaf.scalarEnd + leftLeaf.coordinates.scalarLength),
      ) ?? '';
    let suffix =
      rightLeaf?.text.slice(
        rightLeaf.coordinates.scalarGapToUtf16Gap(end - rightLeaf.scalarEnd + rightLeaf.coordinates.scalarLength),
      ) ?? '';
    const neighbour = this.#leaves[lastLeaf + 1];
    if (
      neighbour &&
      prefix.length + inserted.length + suffix.length + neighbour.text.length <= LEAF_UNIT_CAPACITY
    ) {
      suffix += neighbour.text;
      lastLeaf++;
    }
    const replacement = partitionLeaves(prefix + inserted + suffix, this.#work, true);
    const newSpanScalars = replacement.reduce((sum, leaf) => sum + leaf.coordinates.scalarLength, 0);
    const oldSpanScalars =
      (this.#leaves[lastLeaf]?.scalarEnd ?? 0) - (this.#leaves[firstLeaf - 1]?.scalarEnd ?? 0);
    // Both spans include the same survivors. Their difference gives the net
    // edit, so the inserted scalar count needs no second Unicode scan.
    const insertedScalars = newSpanScalars - oldSpanScalars + end - start;
    return {
      scalars: insertedScalars,
      install: () => {
        this.#leaves = replaceDirectorySpan(this.#leaves, firstLeaf, lastLeaf, replacement);
        this.#cache = undefined;
        this.#reindexSuffix(firstLeaf);
      },
    };
  }
}
