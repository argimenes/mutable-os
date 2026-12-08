import type { Cell } from './cells.ts';

const PAGE = 256;
interface Run {
  end: number;
  length: number;
  cells?: (Cell | undefined)[];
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
  #slice: (a: number, b: number) => string;
  #work?: CellWork;
  constructor(length: number, slice: (a: number, b: number) => string, work?: CellWork) {
    this.#slice = slice;
    this.#work = work;
    for (let at = 0; at < length; at += PAGE) {
      const end = Math.min(length, at + PAGE);
      this.#runs.push({ length: end - at, end });
    }
  }
  get length() {
    return this.#runs.at(-1)?.end ?? 0;
  }
  #find(i: number) {
    let lo = 0,
      hi = this.#runs.length - 1;
    while (lo < hi) {
      if (this.#work) this.#work.lookups++;
      const mid = (lo + hi) >>> 1;
      if (this.#runs[mid].end <= i) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  at(i: number) {
    if (!Number.isInteger(i) || i < 0 || i >= this.length) return;
    const run = this.#runs[this.#find(i)],
      base = run.end - run.length;
    const cells = (run.cells ??= new Array(run.length));
    if (!cells[i - base]) {
      let j = 0;
      for (const scalar of this.#slice(base, run.end)) {
        if (!cells[j]) {
          cells[j] = Object.freeze({ scalar });
          if (this.#work) this.#work.allocated++;
        }
        j++;
      }
    }
    return cells[i - base];
  }
  splice(at: number, removed: number, inserted: number) {
    const first = this.#find(at),
      last = this.#find(at + removed);
    const left = this.#runs[first],
      right = this.#runs[last];
    const keepLeft = left ? at - (left.end - left.length) : 0,
      keepRight = right ? right.end - at - removed : 0;
    const length = keepLeft + inserted + keepRight;
    const parts: Run[] = [];
    // Divide the splice neighbourhood evenly to leave room for the next edit.
    const width = length ? Math.ceil(length / Math.ceil(length / PAGE)) : PAGE;
    for (let j = 0; j < length; j += width) {
      const n = Math.min(width, length - j);
      parts.push({ length: n, end: 0 });
    }
    const copy = (from: Run | undefined, offset: number, n: number, dest: number) => {
      if (!from?.cells) return;
      for (let i = 0; i < n; i++) {
        const cell = from.cells[offset + i];
        if (!cell) continue;
        const pos = dest + i,
          run = parts[Math.floor(pos / width)];
        (run.cells ??= new Array(run.length))[pos % width] = cell;
        if (this.#work) this.#work.copied++;
      }
    };
    copy(left, 0, keepLeft, 0);
    copy(right, (right?.length ?? 0) - keepRight, keepRight, length - keepRight);
    if (this.#work) {
      for (let i = first; i <= last; i++) {
        const run = this.#runs[i];
        if (!run?.cells) continue;
        const base = run.end - run.length;
        for (let j = Math.max(0, at - base); j < Math.min(run.length, at + removed - base); j++)
          if (run.cells[j]) this.#work.released++;
      }
    }
    if (parts.length < 1024) this.#runs.splice(first, last - first + 1, ...parts);
    else this.#runs = this.#runs.slice(0, first).concat(parts, this.#runs.slice(last + 1));
    let end = this.#runs[first - 1]?.end ?? 0;
    for (let j = first; j < this.#runs.length; j++) {
      const run = this.#runs[j];
      run.end = end += run.length;
      if (this.#work) this.#work.indexWrites++;
    }
  }
  close() {
    this.#runs = [];
    this.#slice = () => '';
  }
}
