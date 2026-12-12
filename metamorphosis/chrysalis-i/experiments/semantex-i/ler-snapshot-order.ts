/** Preserve the earlier Semantex snapshot ordering path for its existing
 * specimens. II-C mounts a different list consumer before receiving data.
 * Glossary. [Bounded work](../../../ontology/glossary.md#term-bounded-work)
 * distinguishes this snapshot path from local directed placement.
 */
import { createSignal } from 'solid-js';
import type { EntityRow } from './ler-controller';
import type { LERCounters } from './qualification-counters';

/** Publish legacy Solid order for the historical snapshot specimens. */
export function createLERSnapshotOrder(config: {
  /** Instrument owning focus and row lifetime. */ panel: HTMLElement;
  /** Lifetime of this view. */ signal: AbortSignal;
  /** Actual source rows for an explicit global ordering. */ rows(): Iterable<EntityRow>;
  /** Whether this exact handle is a current row. */ contains(row: EntityRow): boolean;
  /** Current domain-only visibility policy. */ matches(row: EntityRow): boolean;
  /** Current domain-only ordering policy. */ compare(a: EntityRow, b: EntityRow): number;
  /** Optional qualification metrics. */ counters?: LERCounters;
}) {
  const { panel, signal, rows, contains, matches, compare, counters } = config;
  const [visibleRows, setVisibleRows] = createSignal<readonly EntityRow[]>([]);
  const indices = new WeakMap<EntityRow, number>();
  /** Preserve browser focus if Solid moves the same keyed DOM node. */
  function publishRowOrder(order: readonly EntityRow[], changed?: { start: number; end: number }) {
    const previous = visibleRows();
    if (!changed && previous.length === order.length && order.every((row, index) => {
      if (counters) counters.rowVisits++;
      return row === previous[index];
    })) return;
    const focussed = panel.contains(document.activeElement) ? document.activeElement as HTMLElement : undefined;
    const start = changed?.start ?? 0;
    const end = changed?.end ?? order.length;
    for (let index = start; index < end; index++) {
      indices.set(order[index], index);
      if (counters) counters.rowVisits++;
    }
    setVisibleRows(order);
    if (focussed) queueMicrotask(() => {
      if (!signal.aborted && focussed.isConnected && document.activeElement === document.body)
        focussed.focus({ preventScroll: true });
    });
  }
  function publishExplicitOrder() {
    const snapshot = Array.from(rows());
    if (counters) counters.rowVisits += snapshot.length;
    publishRowOrder(snapshot.filter(matches).sort(compare));
  }

  /** Find a changed handle's position in an already ordered array. A placement
   * is an array insertion. Solid decides what DOM movement it requires. */
  function placeOrderedRow(order: EntityRow[], row: EntityRow): number {
    let low = 0;
    let high = order.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (compare(order[middle], row) < 0) low = middle + 1;
      else high = middle;
    }
    order.splice(low, 0, row);
    if (counters) counters.affectedPlacements++;
    return low;
  }

  /** A single changed handle uses live neighbours for the no-move case. For
   * a move, copy only array references and update indices along its travel. */
  function repositionSingleRow(row: EntityRow) {
    const previous = visibleRows();
    const at = indices.get(row) ?? -1;
    const visible = previous[at] === row;
    const included = contains(row) && matches(row);
    if (!visible && !included) return;
    if (visible && included) {
      const lower = previous[at - 1];
      const upper = previous[at + 1];
      if (counters) counters.rowVisits += 1 + Number(!!lower) + Number(!!upper);
      if ((!lower || compare(lower, row) <= 0) && (!upper || compare(row, upper) <= 0)) return;
    }
    if (counters) counters.copiedRowReferences += previous.length;
    const order = previous.slice();
    if (visible) order.splice(at, 1);
    const position = included ? placeOrderedRow(order, row) : at;
    publishRowOrder(order, {
      start: visible && included ? Math.min(at, position) : position,
      end: visible && included ? Math.max(at, position) + 1 : order.length,
    });
  }

  /** A batch can invalidate neighbours simultaneously. Remove only its handles
   * before placing them against the remaining, still-ordered collection. */
  function repositionRows(affected: ReadonlySet<EntityRow>) {
    if (affected.size === 1) {
      const row = affected.values().next().value;
      if (row) repositionSingleRow(row);
      return;
    }
    const previous = visibleRows();
    if (counters) counters.rowVisits += previous.length;
    const remaining = previous.filter(row => !affected.has(row));
    for (const row of affected)
      if (contains(row) && matches(row)) placeOrderedRow(remaining, row);
    publishRowOrder(remaining);
  }

  return { visibleRows, publishExplicitOrder, repositionRows };
}
