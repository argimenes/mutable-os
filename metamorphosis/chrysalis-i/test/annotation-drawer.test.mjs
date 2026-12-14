/** Discriminate invocation lifetime from half-open discovery and ordinary edits.
 * Glossary. A text gap is a Block-local boundary. See ../../ontology/glossary.md#term-text-gap.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { captureInvocationRegion, insideInvocationRegion, proposeCharacterEdit, revalidateInvocationRegion } from '../mutable/annotation-drawer/operations.mts';
import { readCharacterStandoff } from '../index.ts';

const range = (start, end) => ({ kind: 'range', start, end });

test('the original region is local, inclusive at its outer gaps, and never grows transitively', () => {
  const occurrence = {};
  const region = captureInvocationRegion(occurrence, 4, [
    range(2, 5), range(4, 8), range(6, 12), { kind: 'point', at: 4, affinity: 'after' },
  ]);
  assert.equal(insideInvocationRegion(region, occurrence, 8), true);
  assert.equal(insideInvocationRegion(region, occurrence, 9), false);
  assert.equal(insideInvocationRegion(region, {}, 4), false);
  const empty = captureInvocationRegion(occurrence, 9, []);
  assert.equal(insideInvocationRegion(empty, occurrence, 9), true);
  assert.equal(insideInvocationRegion(empty, occurrence, 10), false);
  const directed = { anchor: 4, head: 4 };
  const revised = revalidateInvocationRegion(region, directed, { at: 0, removedScalars: 1, insertedScalars: 4 });
  assert.deepEqual(revised, {
    region: { occurrence, start: 5, end: 11 },
    selection: { anchor: 7, head: 7 },
  });
  assert.equal(revalidateInvocationRegion(region, directed, { at: 4, removedScalars: 0, insertedScalars: 1 }), undefined);
});

test('ordinary movement preserves logical character length and affinity and independently adjusts either boundary', () => {
  const text = 'α e\u0301 hi 👩‍💻 yo';
  const editor = { revision: 1, read: () => text, readRange: (start, end) => [...text].slice(start, end).join('') };
  const characters = readCharacterStandoff(editor);
  assert.deepEqual(proposeCharacterEdit(characters, range(2, 4), 'later'), range(4, 5));
  assert.deepEqual(proposeCharacterEdit(characters, range(2, 4), 'next-word', editor), range(5, 7));
  assert.deepEqual(proposeCharacterEdit(characters, range(5, 7), 'extend-start'), range(4, 7));
  assert.deepEqual(proposeCharacterEdit(characters, range(5, 7), 'shorten-end'), range(5, 6));
  const point = { kind: 'point', at: 4, affinity: 'before' };
  assert.deepEqual(proposeCharacterEdit(characters, point, 'earlier'), { ...point, at: 2 });
  assert.throws(() => proposeCharacterEdit(characters, range(2, 3), 'later'), /inside a character/);
  assert.throws(() => proposeCharacterEdit(characters, range(2, 4), 'shorten-end'), /nonempty/);
});
