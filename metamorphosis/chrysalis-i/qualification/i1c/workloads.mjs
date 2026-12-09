/** Shared inputs and measurement conventions for the I1-C sequence and anchor comparisons.
 * Each candidate receives the same scalar corpus and seeded workload. The flat model uses
 * the leaf coordinate implementation, so tests use a separate scalar-array oracle for
 * correctness. */

/**
 * Glossary
 * [Scalar gap](../../../ontology/glossary.md#term-text-gap) — A position between Unicode scalars; a supplementary scalar counts once.
 * [Unit gap](../../../ontology/glossary.md#term-utf16-unit) — A JavaScript string offset; a supplementary scalar occupies two UTF-16 units.
 * [Nearest rank](../../../ontology/glossary.md#term-nearest-rank) — For fraction q and n samples, select the sorted measurement at one-based
 * rank ceil(q × n).
 * [Flat sequence](../../../ontology/glossary.md#term-flat-sequence) — One string and one coordinate index for the entire block.
 */

import { performance } from 'node:perf_hooks';
import { LeafTextCoordinates } from '../../core/coordinates.ts';
import { TextBuffer } from '../../core/text-buffer.ts';
import { PieceTree } from './piece-tree.mjs';
export const now = () => performance.now();
/** Sort a nonempty disposable sample array in place. Report nearest-rank percentiles and
 * maximum, rounded to five decimal places in the input unit. */
export function summarizeSampleDistribution(samples) {
  samples.sort((a, b) => a - b);
  const getNearestRankPercentile = (fraction) =>
    +samples[Math.ceil(fraction * samples.length) - 1].toFixed(5);
  return {
    /** Number of observations ranked in this distribution. */
    n: samples.length,
    /** Nearest-rank 50th percentile in the input unit, rounded to five decimal places. */
    median: getNearestRankPercentile(0.5),
    /** Nearest-rank 95th percentile in the input unit, rounded to five decimal places. */
    p95: getNearestRankPercentile(0.95),
    /** Largest observation in the input unit, rounded to five decimal places. */
    max: getNearestRankPercentile(1),
  };
}
/** Execute a synchronous operation once. Return elapsed milliseconds followed by its actual
 * result so callers can check semantics outside the timing interval. */
export function measureOperationAndResult(operation) {
  const startedAt = now();
  const value = operation();
  return [now() - startedAt, value];
}
/** Return a repeatable integer sampler for [0, exclusiveUpperBound). Fixed 32-bit LCG
 * parameters preserve the historical command sequence across compared representations. */
export function createSeededIndexSampler(seed) {
  return (exclusiveUpperBound) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * exclusiveUpperBound);
  };
}
/** Produce exactly scalarCount Unicode scalars. The eight-scalar pattern occupies nine
 * UTF-16 units and exercises supplementary, combining and right-to-left text. */
export function createMixedScalarText(scalarCount) {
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
    /** Whole installed sequence as one string, replaced only by the staged text installer. */
    this.text = text;
    /** Owned cumulative search-iteration and supplementary-index-entry write counts for the flat coordinate implementation. */
    this.work = {
      /** Binary-search iterations in the complete string's supplementary-scalar index. */
      coordinateSteps: 0,
      /** Supplementary positions charged for building an index or preparing its replacement. */
      pairWrites: 0,
    };
    /** Single coordinate index for the entire installed string; updated in the same installer as text. */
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
    return this.text.slice(
      this.blockScalarGapToUtf16Gap(startGap),
      this.blockScalarGapToUtf16Gap(endGap),
    );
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
  flat: (initialText) => new Flat(initialText),
  chunk: (initialText) =>
    new TextBuffer(initialText, {
      coordinateSteps: 0,
      pairWrites: 0,
      chunksMade: 0,
      unitsIndexed: 0,
      directoryWrites: 0,
      lookups: 0,
      unitsJoined: 0,
    }),
  piece: (initialText) => new PieceTree(initialText),
};
