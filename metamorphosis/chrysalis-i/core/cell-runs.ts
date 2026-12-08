// Optional identity projection over one TextBuffer. The editor owns scalar
// values. This directory owns frozen Cells only after a consumer requests them.
import type { Cell } from './cells.ts';
import { replaceDirectorySpan } from './directory.ts';

// I1-C's measured page size bounds a cold read to 256 scalar identities.
// Changing it trades allocation on first access against directory maintenance.
const CELLS_PER_PAGE = 256;
interface Run {
  end: number; // Exclusive cumulative scalar offset in the block.
  length: number;
  cells?: (Cell | undefined)[]; // Run-local slots. A hole has no identity yet.
}
export interface CellWork {
  allocated: number;
  copied: number;
  released: number;
  indexWrites: number;
  lookups: number;
}
export class CellRuns {
  #runs: Run[] = [];
  #slice: (startScalar: number, endScalar: number) => string;
  #work?: CellWork;
  constructor(
    length: number,
    slice: (startScalar: number, endScalar: number) => string,
    work?: CellWork,
  ) {
    this.#slice = slice;
    this.#work = work;
    for (let start = 0; start < length; start += CELLS_PER_PAGE) {
      const end = Math.min(length, start + CELLS_PER_PAGE);
      this.#runs.push({ length: end - start, end });
    }
  }
  get length() {
    return this.#runs.at(-1)?.end ?? 0;
  }

  // Internal boundaries belong to the run on the right. An append uses the
  // final run. For an empty directory, zero is the insertion index.
  #runAtScalar(scalar: number) {
    let low = 0;
    let high = this.#runs.length - 1;
    while (low < high) {
      if (this.#work) this.#work.lookups++;
      const middle = (low + high) >>> 1;
      if (this.#runs[middle].end <= scalar) low = middle + 1;
      else high = middle;
    }
    return low;
  }

  /** A cold lookup fills the missing identities in one page. A hit reuses the
   * exact object, including identities transferred here by a previous splice. */
  at(scalar: number) {
    if (!Number.isInteger(scalar) || scalar < 0 || scalar >= this.length) return;
    const run = this.#runs[this.#runAtScalar(scalar)];
    const startScalar = run.end - run.length;
    const slot = scalar - startScalar;
    const cells = (run.cells ??= new Array(run.length));
    if (!cells[slot]) {
      let local = 0;
      for (const value of this.#slice(startScalar, run.end)) {
        if (!cells[local]) {
          cells[local] = Object.freeze({ scalar: value });
          if (this.#work) this.#work.allocated++;
        }
        local++;
      }
    }
    return cells[slot];
  }

  /** Apply one accepted edit. All three inputs count Unicode scalars in the
   * old block or the inserted text. The source callback already sees new text.
   * Carry references from the old directory without reading that callback. */
  splice(startScalar: number, removedScalars: number, insertedScalars: number) {
    const endScalar = startScalar + removedScalars;
    const firstRun = this.#runAtScalar(startScalar);
    const lastRun = this.#runAtScalar(endScalar);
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
    const transfer = (
      source: Run | undefined,
      sourceSlot: number,
      count: number,
      destination: number,
    ) => {
      if (!source?.cells) return;
      for (let step = 0; step < count; step++) {
        const survivor = source.cells[sourceSlot + step];
        if (!survivor) continue;
        const offset = destination + step;
        const page = pages[Math.floor(offset / width)];
        (page.cells ??= new Array(page.length))[offset % width] = survivor;
        if (this.#work) this.#work.copied++;
      }
    };
    transfer(left, 0, prefixLength, 0);
    transfer(right, (right?.length ?? 0) - suffixLength, suffixLength, totalLength - suffixLength);

    // Dropping pages releases our ownership. Only diagnostics need to visit
    // removed slots to distinguish actual objects from unmaterialised holes.
    if (this.#work) {
      for (let i = firstRun; i <= lastRun; i++) {
        const old = this.#runs[i];
        if (!old?.cells) continue;
        const base = old.end - old.length;
        const pastRemoved = Math.min(old.length, endScalar - base);
        for (let slot = Math.max(0, startScalar - base); slot < pastRemoved; slot++) {
          if (old.cells[slot]) this.#work.released++;
        }
      }
    }
    this.#runs = replaceDirectorySpan(this.#runs, firstRun, lastRun, pages);
    // Restore cumulative ends through the suffix before the next lookup.
    let end = this.#runs[firstRun - 1]?.end ?? 0;
    for (let i = firstRun; i < this.#runs.length; i++) {
      const run = this.#runs[i];
      end += run.length;
      run.end = end;
      if (this.#work) this.#work.indexWrites++;
    }
  }
  close() {
    this.#runs = [];
    this.#slice = () => '';
  }
}
