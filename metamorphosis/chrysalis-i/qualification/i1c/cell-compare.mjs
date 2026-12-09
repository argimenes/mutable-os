/** Compare four ways to retain Cell identities under identical scalar edits. Each model
 * supplies Cell lookup, reconciliation after committed text edits and disposal. The harness times lookup and insertion in
 * milliseconds, samples heap bytes after forced GC, and asserts that neighbouring
 * preexisting Cells survive the insert/delete pair. */

/**
 * Glossary
 * [Cell](../../../ontology/glossary.md#term-cell) — An object representing one Unicode scalar; existing references must survive edits
 * to its neighbours.
 * [Finger](../../../ontology/glossary.md#term-finger) — The most recently located linked-list Cell and its scalar position.
 * [Sparse model](../../../ontology/glossary.md#term-sparse-model) — A map that materialises a Cell only when its position is requested.
 * [Release](../../../ontology/glossary.md#verb-release) — Detach the representation’s references; a later GC sample estimates changes in
 * retained heap bytes.
 */

import assert from 'node:assert/strict';
import { CellDirectory } from '../../core/cell-directory.ts';
import {
  createMixedScalarText,
  measureOperationAndResult,
  createSeededIndexSampler,
  summarizeSampleDistribution,
  sequences,
} from './workloads.mjs';
const rows = [];
const collectAndReadHeapBytes = () => {
  global.gc();
  return process.memoryUsage().heapUsed;
};
for (const scalarCount of [1000, 10000, 100000, 1000000]) {
  for (const kind of ['array', 'linked', 'runs', 'sparse']) {
    const text = sequences.chunk(createMixedScalarText(scalarCount));
    const heapBefore = collectAndReadHeapBytes();
    const pickScalarIndex = createSeededIndexSampler(551);
    /** Historical output fields for the three comparison models. Each begins at zero. */
    const alternativeCellCounters = {
      /** Scalar Cell objects constructed; the linked-list sentinels do not count. */
      allocated: 0,
      /** Array model only: length of the concatenated replacement array for each edit. */
      copied: 0,
      /** Cells discarded by edits: removed scalar positions in eager models, materialised entries dropped by the sparse map. */
      released: 0,
      /** Historical slot for directory-end assignments; the array, linked and sparse alternatives leave it zero. */
      indexWrites: 0,
    };
    /** Number of next/previous links followed to move the retained linked-list lookup finger. */
    let linkedFingerSteps = 0;
    /** Materialised scalar-index entries examined while rebuilding the sparse map after text replacement. */
    let sparseEntriesExaminedDuringReindex = 0;
    /** Production-directory counters keep their own units until converted into the historical row below. */
    const directoryCounters = {
      /** Frozen Cell objects materialised by a read, including other missing Cells in the requested page. */
      cellObjectsCreated: 0,
      /** Materialised survivor references copied into replacement boundary pages. */
      survivingReferencesTransferred: 0,
      /** Materialised references dropped within a removed scalar range; final disposal adds zero. */
      removedCellReferencesDropped: 0,
      /** Cumulative scalar-end assignments during directory reconciliation. */
      pageEndsRewritten: 0,
      /** Page-end comparisons when searching for a scalar index, including locating edit boundaries. */
      pageSearchComparisons: 0,
    };
    const createModelCell = (scalar) => {
      alternativeCellCounters.allocated++;
      return { scalar };
    };
    // Each adapter supplies the same three operations. getOrMaterialiseModelCell takes a scalar index
    // and must preserve the identity it hands out. The directory and sparse map materialise
    // on demand, while the array and linked list build Cells eagerly.
    let getOrMaterialiseModelCell;
    // The text model is already committed. Replace removedScalars positions at startGap
    // with the scalars of insertedText while retaining unaffected Cell objects.
    let reconcileModelCellsAfterReplacement;
    // Detach the model’s roots before the final retained-heap reading.
    let releaseModelCells;
    const [buildMs] = measureOperationAndResult(() => {
      if (kind === 'runs') {
        const cellDirectory = new CellDirectory(
          scalarCount,
          (startGap, endGap) => text.readScalarRange(startGap, endGap),
          directoryCounters,
        );
        getOrMaterialiseModelCell = (scalarIndex) =>
          cellDirectory.getOrMaterialiseCell(scalarIndex);
        reconcileModelCellsAfterReplacement = (startGap, removedScalars, insertedText) =>
          cellDirectory.reconcileCellsAfterTextReplacement(
            startGap,
            removedScalars,
            [...insertedText].length,
          );
        releaseModelCells = () => cellDirectory.releasePagesAndReader();
      } else if (kind === 'array') {
        let cells = Array.from(text.readWholeText(), createModelCell);
        getOrMaterialiseModelCell = (scalarIndex) => cells[scalarIndex];
        reconcileModelCellsAfterReplacement = (startGap, removedScalars, insertedText) => {
          cells = cells
            .slice(0, startGap)
            .concat(
              Array.from(insertedText, createModelCell),
              cells.slice(startGap + removedScalars),
            );
          alternativeCellCounters.copied += cells.length;
          alternativeCellCounters.released += removedScalars;
        };
        releaseModelCells = () => {
          cells = [];
        };
      } else if (kind === 'linked') {
        const head = {};
        const tail = { prev: head };
        head.next = tail;
        /** Link a new scalar immediately after the supplied node, repairing both
         * neighbours. Sentinel head and tail allow insertion at either document edge. */
        function insertLinkedCellAfter(after, scalar) {
          const item = createModelCell(scalar);
          item.prev = after;
          item.next = after.next;
          item.next.prev = item;
          after.next = item;
          return item;
        }
        for (const scalar of text.readWholeText()) insertLinkedCellAfter(tail.prev, scalar);
        /** Keep a cursor near the last requested scalar. Linked lookup work counts actual
         * forward and backward steps, making distant random access visible. */
        let finger = head;
        let fingerIndex = -1;
        getOrMaterialiseModelCell = (scalarIndex) => {
          while (fingerIndex < scalarIndex) {
            finger = finger.next;
            fingerIndex++;
            linkedFingerSteps++;
          }
          while (fingerIndex > scalarIndex) {
            finger = finger.prev;
            fingerIndex--;
            linkedFingerSteps++;
          }
          return finger;
        };
        reconcileModelCellsAfterReplacement = (startGap, removedScalars, insertedText) => {
          // Anchor on the surviving predecessor (the head sentinel for a prefix edit).
          // That leaves the lookup finger valid after removed nodes have been detached.
          let cursor = getOrMaterialiseModelCell(startGap - 1);
          while (removedScalars--) {
            const removedCell = cursor.next;
            cursor.next = removedCell.next;
            removedCell.next.prev = cursor;
            removedCell.next = null;
            removedCell.prev = null;
            alternativeCellCounters.released++;
          }
          for (const scalar of insertedText) cursor = insertLinkedCellAfter(cursor, scalar);
        };
        releaseModelCells = () => {
          finger = head;
          head.next = tail;
          tail.prev = head;
        };
      } else {
        let cellsByScalarIndex = new Map();
        getOrMaterialiseModelCell = (scalarIndex) => {
          if (!cellsByScalarIndex.has(scalarIndex))
            cellsByScalarIndex.set(
              scalarIndex,
              createModelCell(text.readScalarRange(scalarIndex, scalarIndex + 1)),
            );
          return cellsByScalarIndex.get(scalarIndex);
        };
        reconcileModelCellsAfterReplacement = (startGap, removedScalars, insertedText) => {
          // Reindex only Cells that earlier probes materialised. New positions have no
          // entry until getOrMaterialiseModelCell first requests them from the committed text.
          const survivingCells = new Map();
          const scalarIndexDelta = [...insertedText].length - removedScalars;
          for (const [scalarIndex, cell] of cellsByScalarIndex) {
            sparseEntriesExaminedDuringReindex++;
            if (scalarIndex < startGap) survivingCells.set(scalarIndex, cell);
            else if (scalarIndex >= startGap + removedScalars)
              survivingCells.set(scalarIndex + scalarIndexDelta, cell);
            else alternativeCellCounters.released++;
          }
          cellsByScalarIndex = survivingCells;
        };
        releaseModelCells = () => cellsByScalarIndex.clear();
      }
    });
    /** Build, then sample a sequential prefix before the random lookups. Retaining
     * identities across edits measures a different obligation from returning the same
     * scalar contents. */
    const initialBytes = collectAndReadHeapBytes() - heapBefore;
    const [sequentialMs] = measureOperationAndResult(() => {
      for (let i = 0; i < Math.min(2048, scalarCount); i++) getOrMaterialiseModelCell(i);
    });
    const lookupSamples = [];
    const insertSamples = [];
    for (let i = 0; i < 20; i++) {
      const scalarIndex = pickScalarIndex(scalarCount - 2);
      const [ms, originalCell] = measureOperationAndResult(() =>
        getOrMaterialiseModelCell(scalarIndex),
      );
      lookupSamples.push(ms);
      const followingCell = getOrMaterialiseModelCell(scalarIndex + 1);
      text.prepareTextReplacement(scalarIndex, scalarIndex, 'G').installTextReplacement();
      insertSamples.push(
        measureOperationAndResult(() =>
          reconcileModelCellsAfterReplacement(scalarIndex, 0, 'G'),
        )[0],
      );
      assert.equal(getOrMaterialiseModelCell(scalarIndex + 1), originalCell);
      assert.equal(getOrMaterialiseModelCell(scalarIndex + 2), followingCell);
      text.prepareTextReplacement(scalarIndex, scalarIndex + 1, '').installTextReplacement();
      reconcileModelCellsAfterReplacement(scalarIndex, 1, '');
      assert.equal(getOrMaterialiseModelCell(scalarIndex), originalCell);
    }
    const retained = collectAndReadHeapBytes() - heapBefore;
    const [releaseMs] = measureOperationAndResult(releaseModelCells);
    const afterClose = collectAndReadHeapBytes() - heapBefore;
    rows.push({
      /** Cell representation. The historical runs value identifies the production paged directory. */
      kind,
      /** Unicode scalar count in the starting text; paired insertion/deletion restores this length. */
      n: scalarCount,
      /** Milliseconds spent constructing this Cell model and binding its access, edit and release operations. */
      buildMs,
      /** Collected heap bytes above the pre-model baseline immediately after model construction. */
      initialBytes,
      /** Total milliseconds for the first min(2048, n) scalar-index reads in increasing order. */
      sequentialMs,
      /** Distribution in milliseconds of twenty seeded random single-Cell lookups after the sequential prefix. */
      index: summarizeSampleDistribution(lookupSamples),
      /** Distribution in milliseconds of twenty one-scalar insert reconciliations after the text edit is installed. */
      insert: summarizeSampleDistribution(insertSamples),
      /** Collected heap bytes above the pre-model baseline after lookup and edit trials, before releasing Cells. */
      retained,
      /** Collected heap bytes above the same baseline after releasing the Cell model; a delta can be negative. */
      afterClose,
      /** Milliseconds spent detaching the Cell model, excluding the subsequent collection. */
      releaseMs,
      /** Cumulative construction, lookup and edit counters in the units of the selected Cell model. */
      work:
        kind === 'runs'
          ? {
              /** Number of frozen Cell objects materialised by directory reads. */
              allocated: directoryCounters.cellObjectsCreated,
              /** Number of existing Cell references carried over into replacement boundary pages. */
              copied: directoryCounters.survivingReferencesTransferred,
              /** Number of materialised references discarded by deletions. Releasing the directory adds zero. */
              released: directoryCounters.removedCellReferencesDropped,
              /** Number of cumulative page ends assigned during directory reconciliation. */
              indexWrites: directoryCounters.pageEndsRewritten,
              /** Number of page-end comparisons in directory searches for reads and edit boundaries. */
              lookups: directoryCounters.pageSearchComparisons,
            }
          : {
              ...alternativeCellCounters,
              /** Historical field in model-specific units. Linked trials count finger steps, sparse trials count entries examined during reindexing, and array trials charge zero. */
              lookups: {
                array: 0,
                linked: linkedFingerSteps,
                sparse: sparseEntriesExaminedDuringReindex,
              }[kind],
            },
    });
  }
}
console.log(JSON.stringify(rows, null, 2));
