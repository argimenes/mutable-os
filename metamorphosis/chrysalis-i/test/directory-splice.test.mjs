/** Cross the large-paste directory installation boundary in both TextBuffer and CellRuns.
 * The case uses supplementary scalars so numeric assertions distinguish UTF-16 units from
 * scalar gaps. Hold materialised neighbours across replacement and deletion to detect
 * identity loss independently of text correctness. */

/**
 * Glossary
 * Leaf — A bounded text fragment with its own coordinate index.
 * Run — A range of Cell positions that can be represented without allocating every Cell.
 * Scalar gap — A boundary between Unicode scalars, independent of UTF-16 width.
 * Survivor — A pre-existing Cell outside the replaced interval whose object identity must
 * remain stable.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { CellRuns } from '../core/cell-runs.ts';
import { TextBuffer } from '../core/text-buffer.ts';

test('large pasted spans remain lazy and preserve both boundary Cell identities', () => {
  /** This fixture exceeds a thousand directory entries without sharing either
   * implementation’s packing constants. Changing a production threshold must not lower the
   * independently chosen input size. */
  const pastedScalars = 530_000;
  const supplementaryPaste = '🦋'.repeat(pastedScalars);
  const counters = { allocated: 0, copied: 0, released: 0, indexWrites: 0, lookups: 0 };
  const buffer = new TextBuffer('abc');
  const cells = new CellRuns(buffer.length, (start, end) => buffer.slice(start, end), counters);
  const prefixCell = cells.at(0);
  const suffixCell = cells.at(2);
  const allocatedBefore = counters.allocated;

  /** The text buffer can stage and discard an edit while readers still see the old text.
   * Install before applying the matching scalar splice to the independent Cell projection. */
  const preparedReplacement = buffer.prepare(1, 2, supplementaryPaste);
  assert.equal(buffer.read(), 'abc', 'prepared text must stay private until installed');
  assert.equal(preparedReplacement.scalars, pastedScalars);
  preparedReplacement.install();
  cells.splice(1, 1, preparedReplacement.scalars);

  assert.equal(
    counters.allocated,
    allocatedBefore,
    'pasting into a raised page must leave new slots cold',
  );
  assert.equal(counters.released, 1);
  assert.equal(cells.at(0), prefixCell);
  assert.equal(cells.at(530_001), suffixCell);
  assert.equal(buffer.unit(530_001), 1_060_001);
  assert.throws(() => buffer.scalar(2), /inside surrogate pair/);
  assert.equal(buffer.slice(530_000, 530_002), '🦋c');

  buffer.prepare(1, 530_001, '').install();
  cells.splice(1, pastedScalars, 0);
  assert.equal(buffer.read(), 'ac');
  assert.equal(cells.at(1), suffixCell);
  cells.close();
  assert.equal(cells.length, 0);
});
