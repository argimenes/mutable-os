import { Coordinates, type CoordinateWork } from './coordinates.ts';

const CAPACITY = 1024;
interface Chunk {
  text: string;
  coords: Coordinates;
  end: number;
  units: number;
}
export interface BufferWork extends CoordinateWork {
  chunksMade: number;
  unitsIndexed: number;
  directoryWrites: number;
  lookups: number;
  unitsJoined: number;
}
function chunks(text: string, work?: BufferWork, editing = false): Chunk[] {
  if (typeof text !== 'string' || !text.isWellFormed()) throw Error('invalid Unicode text');
  const result: Chunk[] = [];
  for (let start = 0; start < text.length; ) {
    const remaining = text.length - start;
    // Keep slack on both sides of a local split so typing inside a full leaf
    // cannot produce a new one-unit suffix leaf for each keystroke.
    const width =
      editing && remaining > CAPACITY && remaining < 1.5 * CAPACITY
        ? Math.ceil(remaining / 2)
        : CAPACITY;
    let end = Math.min(text.length, start + width);
    if (end < text.length && text.charCodeAt(end) >= 0xdc00 && text.charCodeAt(end) <= 0xdfff)
      end--;
    const str = text.slice(start, end);
    // An owned leaf must not pin a discarded large source string through a substring.
    const owned = text.length > CAPACITY ? Array.from(str).join('') : str;
    result.push({ text: owned, coords: new Coordinates(owned, work), end: 0, units: 0 });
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
  #parts: Chunk[];
  #cache: string | undefined;
  #work?: BufferWork;
  constructor(text: string, work?: BufferWork) {
    this.#work = work;
    this.#parts = chunks(text, work);
    this.#cache = text;
    this.#index(0);
  }
  #index(from: number) {
    let end = this.#parts[from - 1]?.end ?? 0,
      units = this.#parts[from - 1]?.units ?? 0;
    for (let i = from; i < this.#parts.length; i++) {
      const c = this.#parts[i];
      c.end = end += c.coords.length;
      c.units = units += c.text.length;
      if (this.#work) this.#work.directoryWrites++;
    }
  }
  get length() {
    return this.#parts.at(-1)?.end ?? 0;
  }
  get work() {
    return this.#work;
  }
  get count() {
    return this.#parts.length;
  }
  #locate(gap: number, key: 'end' | 'units') {
    const max = this.#parts.at(-1)?.[key] ?? 0;
    if (!Number.isSafeInteger(gap) || gap < 0 || gap > max)
      throw Error('invalid ' + (key === 'end' ? 'scalar' : 'UTF-16') + ' gap');
    let lo = 0,
      hi = this.#parts.length - 1;
    while (lo < hi) {
      if (this.#work) this.#work.lookups++;
      const mid = (lo + hi) >>> 1;
      if (this.#parts[mid][key] < gap) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  unit(gap: number) {
    const i = this.#locate(gap, 'end'),
      p = this.#parts[i],
      prev = this.#parts[i - 1];
    return p ? (prev?.units ?? 0) + p.coords.unit(gap - (prev?.end ?? 0)) : 0;
  }
  scalar(unit: number) {
    const i = this.#locate(unit, 'units'),
      p = this.#parts[i],
      prev = this.#parts[i - 1];
    return p ? (prev?.end ?? 0) + p.coords.scalar(unit - (prev?.units ?? 0)) : 0;
  }
  slice(start: number, end: number) {
    const first = this.#locate(start, 'end'),
      last = this.#locate(end, 'end');
    if (end < start) throw Error('reversed range');
    if (start === end) return '';
    const out: string[] = [];
    for (let i = first; i <= last; i++) {
      const p = this.#parts[i],
        base = p.end - p.coords.length;
      out.push(
        p.text.slice(
          p.coords.unit(Math.max(0, start - base)),
          p.coords.unit(Math.min(p.coords.length, end - base)),
        ),
      );
    }
    return out.join('');
  }
  read() {
    if (this.#cache === undefined) {
      this.#cache = this.#parts.map((c) => c.text).join('');
      if (this.#work) this.#work.unitsJoined += this.#cache.length;
    }
    return this.#cache;
  }
  prepare(start: number, end: number, inserted: string) {
    const first = this.#locate(start, 'end');
    let last = this.#locate(end, 'end');
    if (end < start || typeof inserted !== 'string' || !inserted.isWellFormed())
      throw Error('invalid replacement');
    const a = this.#parts[first],
      b = this.#parts[last];
    if (a && a === b && a.text.length + inserted.length <= CAPACITY) {
      const base = a.end - a.coords.length;
      const l = a.coords.unit(start - base),
        r = a.coords.unit(end - base);
      if (this.#parts.length === 1 || a.text.length - r + l + inserted.length >= CAPACITY / 3) {
        const change = a.coords.prepare(start - base, end - base, inserted);
        const value = a.text.slice(0, l) + inserted + a.text.slice(r);
        if (this.#work) this.#work.unitsIndexed += inserted.length;
        return {
          scalars: change.scalars,
          install: () => {
            const shifted = a.text.length !== value.length || end - start !== change.scalars;
            change.install();
            a.text = value;
            this.#cache = undefined;
            if (shifted) this.#index(first);
          },
        };
      }
    }
    const left = a?.text.slice(0, a.coords.unit(start - a.end + a.coords.length)) ?? '';
    let right = b?.text.slice(b.coords.unit(end - b.end + b.coords.length)) ?? '';
    const neighbour = this.#parts[last + 1];
    if (
      neighbour &&
      left.length + inserted.length + right.length + neighbour.text.length <= CAPACITY
    ) {
      right += neighbour.text;
      last++;
    }
    const next = chunks(left + inserted + right, this.#work, true);
    const total = next.reduce((n, p) => n + p.coords.length, 0);
    const replaced = (this.#parts[last]?.end ?? 0) - (this.#parts[first - 1]?.end ?? 0);
    const scalars = total - replaced + end - start;
    return {
      scalars,
      install: () => {
        // Avoid a variadic splice for arbitrarily large pastes.
        if (next.length < 1024) this.#parts.splice(first, last - first + 1, ...next);
        else this.#parts = this.#parts.slice(0, first).concat(next, this.#parts.slice(last + 1));
        this.#cache = undefined;
        this.#index(first);
      },
    };
  }
}
