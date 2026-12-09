/** Invoke the independently registered renderer with immutable public slices. Synthetic
 * coordinates are an oracle for path composition. The separate Chrome exercise measures
 * the correctness of real layout and end-to-end ownership.
 *
 * Glossary
 * [Fragment](../../ontology/glossary.md#term-fragment) — measured piece in an occurrence's CSS pixel space.
 * [Segment](../../ontology/glossary.md#term-segment) — one full authored extent even when clipped by a view.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry } from '@metamorphosis/chrysalis-i1';
import { installProofBracket, proofBracket } from '../qualification/i5c/proof-bracket.mjs';

test('external bracket uses the public measured fragments, true RTL hook and isolated drawing capability', () => {
  const registry = createRegistry();
  let provider;
  installProofBracket(registry, {
    registerStandoffRenderer(key, renderer) {
      assert.equal(key, proofBracket);
      provider = renderer;
    },
  });
  assert.equal(registry.annotation(proofBracket).validateValue('#123abc'), true);
  assert.equal(registry.annotation(proofBracket).validateValue('url(elsewhere)'), false);
  const draws = [];
  const drawing = Object.freeze({ path: (...args) => draws.push(args) });
  const slice = {
    header: { id: 'outside', type: proofBracket, value: '#123abc' },
    segment: { id: 's', anchor: { kind: 'range', start: 1, end: 20 } },
    coverage: { start: 5, end: 20 },
    fragments: [
      { key: 'one', x: 4, width: 11, laneY: 21 },
      { key: 'two', x: 3, width: 9, laneY: 36, endX: 3 },
    ],
  };
  provider.render(slice, drawing);
  assert.deepEqual(draws, [
    ['one', 'M 4 21 H 15', '#123abc'],
    ['two', 'M 3 36 H 12 M 3 36 v -4', '#123abc'],
  ]);
  draws.length = 0;
  provider.render(
    {
      ...slice,
      segment: { id: 3, anchor: { kind: 'point', at: 0, affinity: 'after' } },
      fragments: [{ key: 'point', x: 2, width: 0, laneY: 10, startX: 2, endX: 2 }],
    },
    drawing,
  );
  assert.deepEqual(draws, [['point', 'M 2 7 l 3 3 l -3 3 l -3 -3 Z', '#123abc']]);
});
