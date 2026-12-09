/** Publish the installed geometry inventory of one occurrence. The mount supplies passive
 * reads and owns the Channel. A subscriber owns its withdrawal and its failure boundary.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted geometry origin.
 * [Publication](../../ontology/glossary.md#term-publication) — notification following installation.
 * [Segment](../../ontology/glossary.md#term-segment) — identified source extent represented by a row.
 */
import { Channel } from '../shared/publication.ts';
import { requireSynchronousResult, type FrameScope } from './frame-coordinator.ts';
import type { RenderSlice } from './standoff-rendering.ts';

type SegmentId = number | string;
export interface GeometryRow {
  /** Source identity, including while its first exact image is pending. */
  readonly id: SegmentId;
  /** Immutable joined image at capture. Absent while semantic or physical repair is owed. */
  readonly slice?: RenderSlice;
}
interface GeometryBatch {
  /** Unique to this mount, including when the same source is reopened. */
  readonly occurrence: symbol;
  /** Monotonic occurrence publication count, independent of both source and physical revisions. */
  readonly sequence: number;
  /** All registered drawing rows on reset, changed surviving rows on delta. */
  readonly rows: readonly GeometryRow[];
}
export type GeometryNotice = GeometryBatch &
  (
    | {
        /** Replace the subscriber inventory at this cursor. */
        readonly kind: 'reset';
      }
    | {
        /** Apply after the predecessor on the same mount. */ readonly kind: 'delta';
        /** Last sequence this delta extends. */ readonly previous: number;
        /** Identities retired since the predecessor. */ readonly removed: readonly SegmentId[];
      }
  );

/** Serialize synchronous changes across reentrant observers. At most one deferred delta is
 * retained. A second nested change supersedes it with a reset, constructed only at delivery.
 * Cold initialization enumerates this mount's drawing bindings. Steady delivery reads changed IDs. */
export function createGeometryObservation(
  occurrence: symbol,
  inventory: () => readonly GeometryRow[],
  row: (id: SegmentId) => GeometryRow | undefined,
) {
  const channel = new Channel<GeometryNotice>();
  // Cursor counts installed batches during this mount, including unobserved batches.
  let sequence = 0;
  let delivering = false;
  let closed = false;
  let pending: GeometryNotice | 'reset' | undefined;

  /** Capture installed drawing rows at this cursor. A closed mount has no inventory. */
  function snapshot(): GeometryNotice {
    return Object.freeze({
      kind: 'reset',
      occurrence,
      sequence,
      rows: Object.freeze(closed ? [] : inventory()),
    });
  }
  /** Give a joining reader its initial state immediately, including during delivery.
   * Its nested publications wait for the outer callback and the eligible peer listeners. */
  function deliverThenDrainGeometryNotices(operation: () => void) {
    if (delivering) {
      operation();
      return;
    }
    delivering = true;
    try {
      operation();
      while (pending && !closed) {
        const batch = pending === 'reset' ? snapshot() : pending;
        pending = undefined;
        channel.notifyEligibleListeners(
          batch,
          () => {},
          () => {},
        );
      }
    } finally {
      delivering = false;
    }
  }
  return {
    snapshot,
    /** Re-establish a cold inventory when a reader joined inside the source publication
     * fence. Normal edits and ordinary late joins never request this exceptional reset. */
    resetAfterSourceInstall() {
      if (closed || !channel.size) return;
      sequence++;
      pending = 'reset';
      deliverThenDrainGeometryNotices(() => {});
    },
    publish(ids: readonly SegmentId[]) {
      if (closed || !ids.length) return;
      const previous = sequence++;
      if (!channel.size) return;
      if (pending) {
        pending = 'reset';
        return;
      }
      const rows: GeometryRow[] = [],
        removed: SegmentId[] = [];
      for (const id of ids) {
        const current = row(id);
        if (current) rows.push(current);
        else removed.push(id);
      }
      pending = Object.freeze({
        kind: 'delta',
        occurrence,
        sequence,
        previous,
        rows: Object.freeze(rows),
        removed: Object.freeze(removed),
      });
      deliverThenDrainGeometryNotices(() => {});
    },
    /** Enroll withdrawal before invoking the initial callback. An observer joining during
     * delivery skips any already-covered batch. Failure revokes its component resources. */
    observe(owner: FrameScope, receive: (notice: GeometryNotice) => void) {
      if (closed || owner.closed) return () => {};
      let seen = -1;
      function accept(batch: GeometryNotice) {
        if (owner.closed || closed || batch.sequence <= seen) return;
        const notice = batch.kind === 'delta' && batch.previous !== seen ? snapshot() : batch;
        seen = notice.sequence;
        requireSynchronousResult(receive(notice));
      }
      const release: () => void = owner.own(
        channel.registerListener(accept, () => release(), owner.fail),
      );
      deliverThenDrainGeometryNotices(() => {
        try {
          accept(snapshot());
        } catch (reason) {
          owner.fail(reason);
        }
      });
      return release;
    },
    dispose() {
      closed = true;
      pending = undefined;
      channel.withdrawAndCloseListeners(() => {});
    },
  };
}
