// Only supplementary scalars need an entry. For the i-th supplementary
// scalar at gap p, its UTF-16 start is p+i.
export interface CoordinateWork {
  coordinateSteps: number;
  pairWrites: number;
}
function lowerBound(list: readonly number[], key: number, utf16 = false, work?: CoordinateWork) {
  let lo = 0,
    hi = list.length;
  while (lo < hi) {
    if (work) work.coordinateSteps++;
    const mid = Math.floor((lo + hi) / 2);
    if (list[mid] + (utf16 ? mid : 0) < key) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
function scan(text: string) {
  if (typeof text !== 'string' || !text.isWellFormed()) throw Error('invalid Unicode text');
  const pairs: number[] = [];
  let scalars = 0;
  for (const ch of text) {
    if (ch.length === 2) pairs.push(scalars);
    scalars++;
  }
  return { scalars, pairs };
}
export class Coordinates {
  #pairs: number[];
  length: number;
  #work?: CoordinateWork;
  constructor(text: string, work?: CoordinateWork) {
    this.#work = work;
    const { pairs, scalars } = scan(text);
    this.#pairs = pairs;
    if (work) work.pairWrites += pairs.length;
    this.length = scalars;
  }
  unit(at: number) {
    if (!Number.isSafeInteger(at) || at < 0 || at > this.length) throw Error('invalid scalar gap');
    return at + lowerBound(this.#pairs, at, false, this.#work);
  }
  scalar(unit: number) {
    if (!Number.isSafeInteger(unit) || unit < 0 || unit > this.length + this.#pairs.length)
      throw Error('invalid UTF-16 gap');
    const count = lowerBound(this.#pairs, unit, true, this.#work);
    // The previous supplementary scalar starts at pairs[count-1] + count-1
    // units. Its very next unit gap lies inside the pair and has no scalar gap.
    if (count && this.#pairs[count - 1] + count === unit) throw Error('inside surrogate pair');
    return unit - count;
  }
  prepare(start: number, end: number, inserted: string) {
    const { scalars, pairs } = scan(inserted);
    const shift = scalars - (end - start);
    const first = lowerBound(this.#pairs, start, false, this.#work),
      last = lowerBound(this.#pairs, end, false, this.#work);
    // Most edits in BMP-only text allocate no replacement index.
    let next = this.#pairs;
    if (last !== first || pairs.length || (shift && last < this.#pairs.length)) {
      next = this.#pairs.slice(0, first);
      for (const p of pairs) next.push(start + p);
      for (let i = last; i < this.#pairs.length; i++) next.push(this.#pairs[i] + shift);
    }
    if (this.#work)
      this.#work.pairWrites += pairs.length + (next === this.#pairs ? 0 : next.length);
    return {
      scalars,
      install: () => {
        this.#pairs = next;
        this.length += shift;
      },
    };
  }
}
