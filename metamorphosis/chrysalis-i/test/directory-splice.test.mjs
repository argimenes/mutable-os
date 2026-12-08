// Cross both directory-install paths via the public behaviour of the two
// internal structures. A spread limit regression can otherwise hide behind
// green small-edit tests. Do not import the implementation's thresholds here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CellRuns } from '../core/cell-runs.ts';
import { TextBuffer } from '../core/text-buffer.ts';

test('large pasted spans remain lazy and preserve both boundary Cell identities', () => {
  const pasted = '🦋'.repeat(530_000);
  const counters = { allocated: 0, copied: 0, released: 0, indexWrites: 0, lookups: 0 };
  const buffer = new TextBuffer('abc');
  const cells = new CellRuns(buffer.length, (start, end) => buffer.slice(start, end), counters);
  const left = cells.at(0);
  const right = cells.at(2);
  const allocatedBefore = counters.allocated;

  const insertion = buffer.prepare(1, 2, pasted);
  assert.equal(buffer.read(), 'abc', 'prepared text must stay private until installed');
  assert.equal(insertion.scalars, 530_000);
  insertion.install();
  cells.splice(1, 1, insertion.scalars);

  assert.equal(counters.allocated, allocatedBefore, 'pasting into a raised page must leave new slots cold');
  assert.equal(counters.released, 1);
  assert.equal(cells.at(0), left);
  assert.equal(cells.at(530_001), right);
  assert.equal(buffer.unit(530_001), 1_060_001);
  assert.throws(() => buffer.scalar(2), /inside surrogate pair/);
  assert.equal(buffer.slice(530_000, 530_002), '🦋c');

  buffer.prepare(1, 530_001, '').install();
  cells.splice(1, 530_000, 0);
  assert.equal(buffer.read(), 'ac');
  assert.equal(cells.at(1), right);
  cells.close();
  assert.equal(cells.length, 0);
});
