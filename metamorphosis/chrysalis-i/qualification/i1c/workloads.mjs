/** Shared inputs and measurement conventions for the I1-C sequence and anchor comparisons.
 * Each candidate receives the same scalar corpus and seeded workload. The flat model uses
 * the leaf coordinate implementation, so tests use a separate scalar-array oracle for
 * correctness. */

/**
 * Glossary
 * Scalar gap — A position between Unicode scalars; a supplementary scalar counts once.
 * Unit gap — A JavaScript string offset; a supplementary scalar occupies two UTF-16 units.
 * Nearest rank — For fraction q and n samples, select the sorted measurement at one-based
 * rank ceil(q × n).
 * Flat sequence — One string and one coordinate index for the entire block.
 */

import { performance } from 'node:perf_hooks';
import { LeafTextCoordinates } from '../../core/coordinates.ts';
import { TextBuffer } from '../../core/text-buffer.ts';
import { PieceTree } from './piece-tree.mjs';
export const now = () => performance.now();
/** Sort a nonempty disposable sample array in place. Report nearest-rank percentiles and
 * maximum, rounded to five decimal places in the input unit. */
export function stats(samples) {
  samples.sort((a, b) => a - b);
  const percentile = (fraction) => +samples[Math.ceil(fraction * samples.length) - 1].toFixed(5);
  return { n: samples.length, median: percentile(0.5), p95: percentile(0.95), max: percentile(1) };
}
/** Execute a synchronous operation once. Return elapsed milliseconds followed by its actual
 * result so callers can check semantics outside the timing interval. */
export function timed(operation) {
  const startedAt = now();
  const value = operation();
  return [now() - startedAt, value];
}
/** Return a repeatable integer sampler for [0, exclusiveUpperBound). Fixed 32-bit LCG
 * parameters preserve the historical command sequence across compared representations. */
export function rng(seed) {
  return (exclusiveUpperBound) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * exclusiveUpperBound);
  };
}
/** Produce exactly scalarCount Unicode scalars. The eight-scalar pattern occupies nine
 * UTF-16 units and exercises supplementary, combining and right-to-left text. */
export function source(scalarCount) {
  const pattern = 'a🦋éب\nxy';
  const scalarsPerPattern = 8;
  const completePatterns = Math.floor(scalarCount / scalarsPerPattern);
  const completeUnits = completePatterns * pattern.length;
  const body = pattern.repeat(Math.ceil(scalarCount / scalarsPerPattern)).slice(0, completeUnits);
  const tailScalars = scalarCount % scalarsPerPattern;
  return body + Array.from(pattern).slice(0, tailScalars).join('');
}
/** Represent the entire document as one JS string with one supplementary index. Edits
 * establish the cost of rebasing an unpartitioned index against the bounded-leaf and
 * piece-tree alternatives. */
class Flat {
  constructor(text) {
    this.text = text;
    this.work = { coordinateSteps: 0, pairWrites: 0 };
    this.coordinates = new LeafTextCoordinates(text, this.work);
  }
  get scalarLength() {
    return this.coordinates.scalarLength;
  }
  blockScalarGapToUtf16Gap(scalarGap) {
    return this.coordinates.scalarGapToUtf16Gap(scalarGap);
  }
  blockUtf16GapToScalarGap(utf16Gap) {
    return this.coordinates.utf16GapToScalarGap(utf16Gap);
  }
  readScalarRange(startGap, endGap) {
    return this.text.slice(this.blockScalarGapToUtf16Gap(startGap), this.blockScalarGapToUtf16Gap(endGap));
  }
  readWholeText() {
    return this.text;
  }
  /** Resolve the half-open scalar interval against the old string, then prepare its
   * coordinate update. The installer replaces the string and commits that index before the
   * next benchmark operation. */
  prepareTextReplacement(startGap, endGap, text) {
    const startUnit = this.blockScalarGapToUtf16Gap(startGap);
    const endUnit = this.blockScalarGapToUtf16Gap(endGap);
    const coordinatePlan = this.coordinates.prepareCoordinateReplacement(startGap, endGap, text);
    return {
      insertedScalarCount: coordinatePlan.insertedScalarCount,
      installTextReplacement: () => {
        this.text = this.text.slice(0, startUnit) + text + this.text.slice(endUnit);
        coordinatePlan.installCoordinateReplacement();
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
