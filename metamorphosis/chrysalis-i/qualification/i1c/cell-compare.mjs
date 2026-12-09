/** Compare four ways to retain Cell identities under identical scalar edits. Each model
 * supplies lookup, spliceCells and disposal. The harness times lookup and insertion in
 * milliseconds, samples heap bytes after forced GC, and asserts that neighbouring
 * preexisting Cells survive the insert/delete pair. */

/**
 * Glossary
 * Cell — An object representing one Unicode scalar; existing references must survive edits
 * to its neighbours.
 * Finger — The most recently located linked-list Cell and its scalar position.
 * Sparse model — A map that materialises a Cell only when its position is requested.
 * Release — Detach the representation’s references; a later GC sample estimates changes in
 * retained heap bytes.
 */

import assert from 'node:assert/strict';
import { CellRuns } from '../../core/cell-runs.ts';
import { source, timed, rng, stats, sequences } from './workloads.mjs';
const rows = [];
const heap = () => {
  global.gc();
  return process.memoryUsage().heapUsed;
};
for (const scalarCount of [1000, 10000, 100000, 1000000]) {
  for (const kind of ['array', 'linked', 'runs', 'sparse']) {
    const text = sequences.chunk(source(scalarCount));
    const heapBefore = heap();
    const pick = rng(551);
    const work = { allocated: 0, copied: 0, released: 0, indexWrites: 0, lookups: 0 };
    const make = (scalar) => {
      work.allocated++;
      return { scalar };
    };
    // Each adapter supplies the same three operations. lookupCell takes a scalar index
    // and must preserve the identity it hands out. Runs and the sparse map materialise
    // on demand, while the array and linked list build Cells eagerly.
    let lookupCell;
    // The text model is already committed. Replace removedScalars positions at startGap
    // with the scalars of insertedText while retaining unaffected Cell objects.
    let spliceCells;
    // Detach the model’s roots before the final retained-heap reading.
    let releaseCells;
    const [buildMs] = timed(() => {
      if (kind === 'runs') {
        const runs = new CellRuns(scalarCount, (startGap, endGap) => text.readScalarRange(startGap, endGap), work);
        lookupCell = (i) => runs.getOrMaterialiseCell(i);
        spliceCells = (startGap, removedScalars, insertedText) =>
          runs.remapCellsAfterTextReplacement(startGap, removedScalars, [...insertedText].length);
        releaseCells = () => runs.releasePagesAndReader();
      } else if (kind === 'array') {
        let cells = Array.from(text.readWholeText(), make);
        lookupCell = (i) => cells[i];
        spliceCells = (startGap, removedScalars, insertedText) => {
          cells = cells
            .slice(0, startGap)
            .concat(Array.from(insertedText, make), cells.slice(startGap + removedScalars));
          work.copied += cells.length;
          work.released += removedScalars;
        };
        releaseCells = () => {
          cells = [];
        };
      } else if (kind === 'linked') {
        const head = {};
        const tail = { prev: head };
        head.next = tail;
        /** Link a new scalar immediately after the supplied node, repairing both
         * neighbours. Sentinel head and tail allow insertion at either document edge. */
        function insert(after, scalar) {
          const item = make(scalar);
          item.prev = after;
          item.next = after.next;
          item.next.prev = item;
          after.next = item;
          return item;
        }
        for (const c of text.readWholeText()) insert(tail.prev, c);
        /** Keep a cursor near the last requested scalar. Linked lookup work counts actual
         * forward and backward steps, making distant random access visible. */
        let finger = head;
        let fingerIndex = -1;
        lookupCell = (i) => {
          while (fingerIndex < i) {
            finger = finger.next;
            fingerIndex++;
            work.lookups++;
          }
          while (fingerIndex > i) {
            finger = finger.prev;
            fingerIndex--;
            work.lookups++;
          }
          return finger;
        };
        spliceCells = (startGap, removedScalars, insertedText) => {
          // Anchor on the surviving predecessor (the head sentinel for a prefix edit).
          // That leaves the lookup finger valid after removed nodes have been detached.
          let cursor = lookupCell(startGap - 1);
          while (removedScalars--) {
            const old = cursor.next;
            cursor.next = old.next;
            old.next.prev = cursor;
            old.next = null;
            old.prev = null;
            work.released++;
          }
          for (const c of insertedText) cursor = insert(cursor, c);
        };
        releaseCells = () => {
          finger = head;
          head.next = tail;
          tail.prev = head;
        };
      } else {
        let map = new Map();
        lookupCell = (i) => {
          if (!map.has(i)) map.set(i, make(text.readScalarRange(i, i + 1)));
          return map.get(i);
        };
        spliceCells = (startGap, removedScalars, insertedText) => {
          // Reindex only Cells that earlier probes materialised. New positions have no
          // entry until lookupCell first requests them from the committed text.
          const survivingCells = new Map();
          const shift = [...insertedText].length - removedScalars;
          for (const [scalarIndex, cell] of map) {
            work.lookups++;
            if (scalarIndex < startGap) survivingCells.set(scalarIndex, cell);
            else if (scalarIndex >= startGap + removedScalars)
              survivingCells.set(scalarIndex + shift, cell);
            else work.released++;
          }
          map = survivingCells;
        };
        releaseCells = () => map.clear();
      }
    });
    /** Build, then sample a sequential prefix before the random lookups. Retaining
     * identities across edits measures a different obligation from returning the same
     * scalar contents. */
    const initialBytes = heap() - heapBefore;
    const [sequentialMs] = timed(() => {
      for (let i = 0; i < Math.min(2048, scalarCount); i++) lookupCell(i);
    });
    const lookupSamples = [];
    const insertSamples = [];
    for (let i = 0; i < 20; i++) {
      const scalarIndex = pick(scalarCount - 2);
      const [ms, original] = timed(() => lookupCell(scalarIndex));
      lookupSamples.push(ms);
      const before = lookupCell(scalarIndex + 1);
      text.prepareTextReplacement(scalarIndex, scalarIndex, 'G').installTextReplacement();
      insertSamples.push(timed(() => spliceCells(scalarIndex, 0, 'G'))[0]);
      assert.equal(lookupCell(scalarIndex + 1), original);
      assert.equal(lookupCell(scalarIndex + 2), before);
      text.prepareTextReplacement(scalarIndex, scalarIndex + 1, '').installTextReplacement();
      spliceCells(scalarIndex, 1, '');
      assert.equal(lookupCell(scalarIndex), original);
    }
    const retained = heap() - heapBefore;
    const [releaseMs] = timed(releaseCells);
    const afterClose = heap() - heapBefore;
    rows.push({
      kind,
      n: scalarCount,
      buildMs,
      initialBytes,
      sequentialMs,
      index: stats(lookupSamples),
      insert: stats(insertSamples),
      retained,
      afterClose,
      releaseMs,
      work,
    });
  }
}
console.log(JSON.stringify(rows, null, 2));
