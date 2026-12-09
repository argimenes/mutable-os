/** Project scalar identities over one Block, using a directory of lazily raised
 * pages. The editor advances the authoritative text first. This projection only
 * transfers identities that callers could already hold.
 *
 * Glossary
 * [Chrysalis Cell](../../ontology/glossary.md#term-cell), [Directory page](../../ontology/glossary.md#term-page)
 * [Directory](../../ontology/glossary.md#term-directory), [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar)
 * [Projection](../../ontology/glossary.md#term-projection), [Text splice](../../ontology/glossary.md#term-splice)
 */
import type { Cell } from './cells.ts';
import { replaceDirectoryPageSpan } from './directory.ts';

// I1-C's measured page size bounds a cold read to 256 scalar identities.
// Changing it trades allocation on first access against directory maintenance.
const CELLS_PER_PAGE = 256;
/** A page covers [end - length, end) in block-local scalar units. Sparse slots distinguish a surviving Cell from a scalar never requested. */
interface Run {
  end: number; // Exclusive cumulative scalar offset in the block.
  length: number;
  cells?: (Cell | undefined)[]; // Run-local slots. A hole has no identity yet.
}
/** Counts actual frozen identities allocated, transferred or retired, plus directory entries rewritten and binary-search comparisons. */
export interface CellWork {
  allocated: number;
  copied: number;
  released: number;
  indexWrites: number;
  lookups: number;
}
/** Owns the current projection directory and borrows a callback to the current block. No page stores its own text snapshot. */
export class CellRuns {
  #runs: Run[] = [];
  #readScalarRange: (startScalar: number, endScalar: number) => string;
  #work?: CellWork;
  /** Reserve unmaterialised scalar spans for the initial length. Allocation of Cell objects waits for a read. */
  constructor(
    length: number,
    readScalarRange: (startScalar: number, endScalar: number) => string,
    work?: CellWork,
  ) {
    this.#readScalarRange = readScalarRange;
    this.#work = work;
    for (let start = 0; start < length; start += CELLS_PER_PAGE) {
      const end = Math.min(length, start + CELLS_PER_PAGE);
      this.#runs.push({ length: end - start, end });
    }
  }
  get scalarLength() {
    return this.#runs.at(-1)?.end ?? 0;
  }

  // Internal boundaries belong to the run on the right. An append uses the
  // final run. For an empty directory, zero is the insertion index.
  #findPageIndexForScalarIndex(scalarIndex: number) {
    let low = 0;
    let high = this.#runs.length - 1;
    while (low < high) {
      if (this.#work) {
        this.#work.lookups++;
      }
      const middle = (low + high) >>> 1;
      if (this.#runs[middle].end <= scalarIndex) {
        low = middle + 1;
      } else {
        high = middle;
      }
    }
    return low;
  }

  /** A cold lookup fills the missing identities in one page. A hit reuses the
   * exact object, including identities transferred here by a previous splice. */
  getOrMaterialiseCell(scalarIndex: number) {
    if (!Number.isInteger(scalarIndex) || scalarIndex < 0 || scalarIndex >= this.scalarLength) {
      return;
    }
    const run = this.#runs[this.#findPageIndexForScalarIndex(scalarIndex)];
    const startScalar = run.end - run.length;
    const slot = scalarIndex - startScalar;
    const cells = (run.cells ??= new Array(run.length));
    if (!cells[slot]) {
      let localSlot = 0;
      for (const scalarText of this.#readScalarRange(startScalar, run.end)) {
        if (!cells[localSlot]) {
          cells[localSlot] = Object.freeze({ scalar: scalarText });
          if (this.#work) {
            this.#work.allocated++;
          }
        }
        localSlot++;
      }
    }
    return cells[slot];
  }

  /** Apply one accepted edit. All three inputs count Unicode scalars in the
   * old block or the inserted text. The source callback already sees new text.
   * Carry references from the old directory without reading that callback. */
  remapCellsAfterTextReplacement(
    startScalar: number,
    removedScalars: number,
    insertedScalars: number,
  ) {
    const endScalar = startScalar + removedScalars;
    const firstRun = this.#findPageIndexForScalarIndex(startScalar);
    const lastRun = this.#findPageIndexForScalarIndex(endScalar);
    const left = this.#runs[firstRun];
    const right = this.#runs[lastRun];
    const prefixLength = left ? startScalar - (left.end - left.length) : 0;
    const suffixLength = right ? right.end - endScalar : 0;
    const totalLength = prefixLength + insertedScalars + suffixLength;

    // Balance the replacement pages so repeated small edits do not accumulate
    // tiny tail pages. Unaffected pages keep their existing identity arrays.
    const pages: Run[] = [];
    const pageCount = Math.ceil(totalLength / CELLS_PER_PAGE);
    const width = pageCount ? Math.ceil(totalLength / pageCount) : CELLS_PER_PAGE;
    for (let start = 0; start < totalLength; start += width) {
      pages.push({ length: Math.min(width, totalLength - start), end: 0 });
    }

    // Indices in the old boundary runs are local. Destination offsets are in
    // the concatenated prefix + insertion + suffix. Leaving the middle sparse
    // keeps an unseen paste cheap even when both boundaries have been raised.
    const transferSurvivingCells = (
      source: Run | undefined,
      sourceSlot: number,
      count: number,
      destinationOffset: number,
    ) => {
      if (!source?.cells) {
        return;
      }
      for (let step = 0; step < count; step++) {
        const survivor = source.cells[sourceSlot + step];
        if (!survivor) {
          continue;
        }
        const offset = destinationOffset + step;
        const page = pages[Math.floor(offset / width)];
        const slots = (page.cells ??= new Array(page.length));
        slots[offset % width] = survivor;
        if (this.#work) {
          this.#work.copied++;
        }
      }
    };
    transferSurvivingCells(left, 0, prefixLength, 0);
    transferSurvivingCells(
      right,
      (right?.length ?? 0) - suffixLength,
      suffixLength,
      totalLength - suffixLength,
    );

    // Dropping pages releases our ownership. Only diagnostics need to visit
    // removed slots to distinguish actual objects from unmaterialised holes.
    if (this.#work) {
      for (let pageIndex = firstRun; pageIndex <= lastRun; pageIndex++) {
        const oldPage = this.#runs[pageIndex];
        if (!oldPage?.cells) {
          continue;
        }
        const pageStartScalar = oldPage.end - oldPage.length;
        const pastRemoved = Math.min(oldPage.length, endScalar - pageStartScalar);
        for (let slot = Math.max(0, startScalar - pageStartScalar); slot < pastRemoved; slot++) {
          if (oldPage.cells[slot]) {
            this.#work.released++;
          }
        }
      }
    }
    this.#runs = replaceDirectoryPageSpan(this.#runs, firstRun, lastRun, pages);
    // Restore cumulative ends through the suffix before the next lookup.
    let end = this.#runs[firstRun - 1]?.end ?? 0;
    for (let pageIndex = firstRun; pageIndex < this.#runs.length; pageIndex++) {
      const run = this.#runs[pageIndex];
      end += run.length;
      run.end = end;
      if (this.#work) {
        this.#work.indexWrites++;
      }
    }
  }
  /** Drop every page and the borrowed text reader. Existing external Cell references keep their own frozen scalar. */
  releasePagesAndReader() {
    this.#runs = [];
    this.#readScalarRange = () => '';
  }
}
