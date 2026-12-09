/** Cross the large-paste directory installation boundary in both TextBuffer and CellDirectory.
 * The case uses supplementary scalars so numeric assertions distinguish UTF-16 units from
 * scalar gaps. Hold materialised neighbours across replacement and deletion to detect
 * identity loss independently of text correctness. */

/**
 * Glossary
 * [Leaf](../../ontology/glossary.md#term-leaf) — A bounded text fragment with its own coordinate index.
 * [Cell page](../../ontology/glossary.md#term-cell-page) — A range of scalar positions that can be represented without allocating every Cell.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — A boundary between Unicode scalars, independent of UTF-16 width.
 * [Survivor](../../ontology/glossary.md#term-survivor) — A pre-existing Cell outside the replaced interval whose object identity must
 * remain stable.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { CellDirectory } from '../core/cell-directory.ts';
import { TextBuffer } from '../core/text-buffer.ts';

test('large pasted spans remain lazy and preserve both boundary Cell identities', () => {
  /** This fixture exceeds a thousand directory entries without sharing either
   * implementation’s packing constants. Changing a production threshold must not lower the
   * independently chosen input size. */
  const pastedScalars = 530_000;
  const supplementaryPaste = '🦋'.repeat(pastedScalars);
  // This fixture owns a fresh cumulative work record. Compare cellObjectsCreated before and
  // after paste, then verify removedCellReferencesDropped counts the single occupied slot
  // removed at the initial scalar gap. External references may survive its removal.
  const counters = {
    cellObjectsCreated: 0,
    survivingReferencesTransferred: 0,
    removedCellReferencesDropped: 0,
    pageEndsRewritten: 0,
    pageSearchComparisons: 0,
  };
  const buffer = new TextBuffer('abc');
  const cellDirectory = new CellDirectory(
    buffer.scalarLength,
    (startGap, endGap) => buffer.readScalarRange(startGap, endGap),
    counters,
  );
  const prefixCell = cellDirectory.getOrMaterialiseCell(0);
  const suffixCell = cellDirectory.getOrMaterialiseCell(2);
  const allocatedBefore = counters.cellObjectsCreated;

  /** The text buffer can stage and discard an edit while readers still see the old text.
   * Install before applying the matching scalar splice to the independent Cell projection. */
  const preparedReplacement = buffer.prepareTextReplacement(1, 2, supplementaryPaste);
  assert.equal(buffer.readWholeText(), 'abc', 'prepared text must stay private until installed');
  assert.equal(preparedReplacement.insertedScalarCount, pastedScalars);
  preparedReplacement.installTextReplacement();
  cellDirectory.reconcileCellsAfterTextReplacement(1, 1, preparedReplacement.insertedScalarCount);

  assert.equal(
    counters.cellObjectsCreated,
    allocatedBefore,
    'pasting into a raised page must leave new slots cold',
  );
  assert.equal(counters.removedCellReferencesDropped, 1);
  assert.equal(cellDirectory.getOrMaterialiseCell(0), prefixCell);
  assert.equal(cellDirectory.getOrMaterialiseCell(530_001), suffixCell);
  assert.equal(buffer.blockScalarGapToUtf16Gap(530_001), 1_060_001);
  assert.throws(() => buffer.blockUtf16GapToScalarGap(2), /inside surrogate pair/);
  assert.equal(buffer.readScalarRange(530_000, 530_002), '🦋c');

  buffer.prepareTextReplacement(1, 530_001, '').installTextReplacement();
  cellDirectory.reconcileCellsAfterTextReplacement(1, pastedScalars, 0);
  assert.equal(buffer.readWholeText(), 'ac');
  assert.equal(cellDirectory.getOrMaterialiseCell(1), suffixCell);
  cellDirectory.releasePagesAndReader();
  assert.equal(cellDirectory.scalarLength, 0);
});

test('Cell work distinguishes new identities from transferred and dropped references', () => {
  let currentText = 'a🦋c';
  const work = {
    cellObjectsCreated: 0,
    survivingReferencesTransferred: 0,
    removedCellReferencesDropped: 0,
    pageEndsRewritten: 0,
    pageSearchComparisons: 0,
  };
  const directory = new CellDirectory(
    3,
    (start, end) => [...currentText].slice(start, end).join(''),
    work,
  );
  const first = directory.getOrMaterialiseCell(0);
  const last = directory.getOrMaterialiseCell(2);
  currentText = 'axc';
  directory.reconcileCellsAfterTextReplacement(1, 1, 1);
  const expectedAfterReplacement = {
    cellObjectsCreated: 3,
    survivingReferencesTransferred: 2,
    removedCellReferencesDropped: 1,
    pageEndsRewritten: 1,
    pageSearchComparisons: 0,
  };
  assert.deepEqual(work, expectedAfterReplacement);
  assert.equal(directory.getOrMaterialiseCell(0), first);
  assert.equal(directory.getOrMaterialiseCell(2), last);
  assert.equal(directory.getOrMaterialiseCell(1).scalar, 'x');
  const expectedAfterRead = { ...expectedAfterReplacement, cellObjectsCreated: 4 };
  assert.deepEqual(work, expectedAfterRead);
  directory.releasePagesAndReader();
  assert.deepEqual(work, expectedAfterRead);
});

test('one valid lookup can compare several page ends and an invalid index compares none', () => {
  const work = {
    cellObjectsCreated: 0,
    survivingReferencesTransferred: 0,
    removedCellReferencesDropped: 0,
    pageEndsRewritten: 0,
    pageSearchComparisons: 0,
  };
  const directory = new CellDirectory(4096, (start, end) => 'x'.repeat(end - start), work);
  assert.equal(directory.getOrMaterialiseCell(-1), undefined);
  assert.equal(work.pageSearchComparisons, 0);
  const first = directory.getOrMaterialiseCell(0);
  const comparisonsPerSearch = work.pageSearchComparisons;
  const initialAllocation = work.cellObjectsCreated;
  assert.ok(comparisonsPerSearch > 1);
  assert.equal(directory.getOrMaterialiseCell(0), first);
  assert.equal(work.pageSearchComparisons, 2 * comparisonsPerSearch);
  assert.equal(work.cellObjectsCreated, initialAllocation);
  directory.releasePagesAndReader();
});
