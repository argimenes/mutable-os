/** Guard the targeted Cell Run's source budget independently of the stock
 * browser geometry witness. [Text gaps](../../ontology/glossary.md#term-text-gap)
 * are Block-local scalars. [Bounded work](../../ontology/glossary.md#term-bounded-work)
 * is the read slice width and the count of Cell rectangle requests.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readMeasuredCellRuns } from '../html/cell-runs.ts';

test('targeted Cell Runs bound source work and decline unproven or unmeasurable words', () => {
  /** Count only the source and geometry calls issued by the composition. The
   * fixture's scalar slice and UTF-16 conversion emulate the TextBuffer port. */
  function read(text, gap, available = true) {
    const scalars = [...text];
    const slices = [], rectangles = [];
    const editor = {
      length: scalars.length,
      unitAt: at => scalars.slice(0, at).join('').length,
      read: () => { throw Error('targeted demand read the whole Block'); },
      readRange(start, end) {
        slices.push(end - start);
        return scalars.slice(start, end).join('');
      },
    };
    const result = readMeasuredCellRuns(editor, { kind: 'word-at', gap, side: 'after' }, 8, (start, end) => {
      rectangles.push([start, end]);
      return available ? { x: 0, y: 0, width: 0, height: 11 } : undefined;
    });
    return { result, slices, rectangles };
  }

  for (const unrelated of [400, 16_000]) {
    const prefix = '🌿' + 'x'.repeat(unrelated) + ' ';
    const gap = [...prefix].length;
    const { result, slices, rectangles } = read(prefix + 'Cafe\u0301 ' + 'Z'.repeat(unrelated), gap);
    assert.deepEqual(slices, [256]);
    assert.equal(result.kind, 'exact');
    assert.equal(result.runs[0].text, 'Cafe\u0301');
    assert.deepEqual(result.runs[0].cells.map(cell => [cell.utf16Length, cell.geometry.width]),
      [[1, 0], [1, 0], [1, 0], [2, 0]]);
    assert.deepEqual(rectangles, [[gap + 1, gap + 2], [gap + 2, gap + 3],
      [gap + 3, gap + 4], [gap + 4, gap + 6]]);
  }

  const unbounded = read('x'.repeat(1000), 500);
  assert.deepEqual(unbounded.result, { kind: 'unavailable', reason: 'linguistic-boundary' });
  assert.deepEqual(unbounded.rectangles, []);
  assert.deepEqual(read('word', 0, false).result, { kind: 'unavailable', reason: 'occurrence' });
});
