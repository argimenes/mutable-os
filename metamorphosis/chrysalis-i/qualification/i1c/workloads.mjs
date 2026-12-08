import { performance } from 'node:perf_hooks';
import { Coordinates } from '../../core/coordinates.ts';
import { TextBuffer } from '../../core/text-buffer.ts';
import { PieceTree } from './piece-tree.mjs';
export const now = () => performance.now();
export function stats(xs) {
  xs.sort((a, b) => a - b);
  const percentile = (q) => +xs[Math.ceil(q * xs.length) - 1].toFixed(5);
  return { n: xs.length, median: percentile(0.5), p95: percentile(0.95), max: percentile(1) };
}
export function timed(fn) {
  const t = now();
  const value = fn();
  return [now() - t, value];
}
export function rng(seed) {
  return (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * n);
  };
}
export const source = (n) =>
  'a🦋éب\nxy'.repeat(Math.ceil(n / 8)).slice(0, Math.floor(n / 8) * 9) +
  Array.from('a🦋éب\nxy')
    .slice(0, n % 8)
    .join('');
class Flat {
  constructor(text) {
    this.text = text;
    this.work = { coordinateSteps: 0, pairWrites: 0 };
    this.c = new Coordinates(text, this.work);
  }
  get length() {
    return this.c.length;
  }
  unit(a) {
    return this.c.unit(a);
  }
  scalar(a) {
    return this.c.scalar(a);
  }
  slice(a, b) {
    return this.text.slice(this.unit(a), this.unit(b));
  }
  read() {
    return this.text;
  }
  prepare(a, b, text) {
    const l = this.unit(a),
      r = this.unit(b),
      p = this.c.prepare(a, b, text);
    return {
      scalars: p.scalars,
      install: () => {
        this.text = this.text.slice(0, l) + text + this.text.slice(r);
        p.install();
      },
    };
  }
}
export const sequences = {
  flat: (s) => new Flat(s),
  chunk: (s) =>
    new TextBuffer(s, {
      coordinateSteps: 0,
      pairWrites: 0,
      chunksMade: 0,
      unitsIndexed: 0,
      directoryWrites: 0,
      lookups: 0,
      unitsJoined: 0,
    }),
  piece: (s) => new PieceTree(s),
};
