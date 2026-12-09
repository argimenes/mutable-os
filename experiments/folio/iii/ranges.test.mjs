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
import { legalBreak as findGraphemeSafePageBreak } from './ranges.mjs';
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
