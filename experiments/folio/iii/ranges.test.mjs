/**
 * Check that a two-frame continuation cut remains a complete grapheme boundary across text edits.
 * Concatenating the split halves must preserve the original scalar sequence exactly.
 *
 * Glossary
 * [Grapheme](../../../metamorphosis/ontology/glossary.md#term-grapheme) — A user-perceived character, possibly made of several Unicode scalars; continuation cuts must preserve it.
 * [Scalar gap](../../../metamorphosis/ontology/glossary.md#term-text-gap) — A text position between Unicode scalar values. A supplementary character advances it by one.
 * [Continuation](../../../metamorphosis/ontology/glossary.md#term-continuation) — A second or subsequent frame displaying another slice of the same canonical text block.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPublicationFrameLookup, legalBreak as findGraphemeSafePageBreak } from './ranges.mjs';
test('edited continuations preserve every grapheme once in canonical order', () => {
  const continuationCases = [
    'One 👩🏽‍🔬 words e\u0301 and another',
    'Inserted words before 👩🏽‍🔬 words e\u0301 and another',
    '👩🏽‍🔬',
    'a'.repeat(80) + '👩🏽‍🔬',
  ];
  for (const text of continuationCases) {
    const scalarText = [...text];
    const graphemeGaps = new Set([
      0,
      ...Array.from(
        new Intl.Segmenter().segment(text),
        (s) => [...text.slice(0, s.index + s.segment.length)].length,
      ),
    ]);
    const selectedCuts = [0, 3, 8, 10, 64, undefined].map((n) =>
      findGraphemeSafePageBreak(text, n),
    );
    assert.deepEqual(
      selectedCuts,
      [...selectedCuts].sort((a, b) => a - b),
    );
    assert.ok(selectedCuts.every((n) => graphemeGaps.has(n)));
    assert.equal(
      selectedCuts
        .slice(1)
        .map((end, i) => scalarText.slice(selectedCuts[i], end).join(''))
        .join(''),
      text,
    );
  }
  assert.equal(findGraphemeSafePageBreak('one two three', 7), 8);
});

test('page lookups visit the chosen block and read current text only for continuations', () => {
  const first = { id: 'continued', end: 2 };
  const second = { id: 'continued', start: 2 };
  const whole = { id: 'whole' };
  let unrelatedCutReads = 0;
  const unrelated = Array.from({ length: 1024 }, (_, index) => ({
    id: 'other-' + index,
    get start() { unrelatedCutReads++; return 1; },
  }));
  const locations = createPublicationFrameLookup([
    { number: 1, frames: [first, ...unrelated] },
    { number: 2, frames: [whole, second] },
  ]);
  let textReads = 0;
  const readText = (key) => {
    assert.equal(key, 'continued-content');
    textReads++;
    return 'abcdef';
  };
  const range = { contentKey: 'continued-content', start: 2, end: 3 };
  assert.deepEqual(locations.findRangeLocations('missing', range, readText), []);
  assert.deepEqual(locations.findRangeLocations('whole', range, readText), [{ page: 2, f: whole }]);
  assert.equal(textReads, 0);
  assert.deepEqual(locations.findRangeLocations('continued', range, readText), [{ page: 2, f: second }]);
  assert.equal(textReads, 1);
  assert.equal(unrelatedCutReads, 0);
  assert.deepEqual(locations.locationsForBlock('continued').map(({ page }) => page), [1, 2]);
  assert.equal(locations.hasBlock('missing'), false);
});
