/** Index the projected addresses currently demanded by one mounted occurrence. Each
 * end bucket names the leases affected by suffix reflow. Each coincident gap pair owns
 * one reference-counted physical image. Closing the occurrence discards both indexes.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — one mounted coordinate origin.
 * [UTF-16 gap](../../ontology/glossary.md#term-utf16-unit) — boundary from projected text start.
 * [Fragment](../../ontology/glossary.md#term-fragment) — native rectangle in local CSS pixels.
 */
import type { LocalRangeBox } from './browser-range-geometry.ts';
import { lowerBound } from './fragment-lanes.ts';
export interface Span {
  /** Inclusive projected UTF-16 gap. */ start: number;
  /** Exclusive projected UTF-16 gap, equal to start for a point. */ end: number;
  /** Source scalar gap, when the projection covers a saved fragment or mixed-width edits. */
  sourceStart?: number;
  /** Exclusive source scalar gap; it may change independently of the projected UTF-16 end. */
  sourceEnd?: number;
}
// Renderer keys are source IDs encoded as strings. Independent range leases use
// private symbols, so even an arbitrary persisted string cannot collide with a lease.
export type DemandKey = string | symbol;
export interface IndexedDemand {
  /** Last installed demand, used to locate affected suffixes without polling prior ranges. */
  span?: Span;
  /** Cache key shared by active coincident intervals. */
  cacheKey?: string;
}
interface SharedMeasurement {
  /** Current demand count for this pair of projected boundaries; remove at zero. */
  users: number;
  /** Browser measurements if still valid. Geometry invalidation clears this field before reuse. */
  boxes?: readonly LocalRangeBox[];
}
const numbers = (value: number) => value;

/** Keep suffix invalidation and coincident image lifetime in agreement as an individual
 * demand moves. Native reads, placement, reaction submission and source joins belong to callers. */
export function createDemandDirectory() {
  const ends: number[] = [];
  const byEnd = new Map<number, Set<DemandKey>>();
  const shared = new Map<string, SharedMeasurement>();
  /** Move this demand between end buckets and transfer its reference to the coincident
   * range image. The final departure releases that image. An unchanged prefix incurs one binary
   * lookup at flush, and no mark joins or layout reads for its earlier demands. */
  function reindexDemandSpan(key: DemandKey, demand: IndexedDemand, span: Span | undefined) {
    const end = demand.span?.end;
    if (end !== span?.end) {
      if (end !== undefined) {
        const group = byEnd.get(end)!;
        group.delete(key);
        if (!group.size) {
          byEnd.delete(end);
          ends.splice(lowerBound(ends, end, numbers), 1);
        }
      }
      if (span) {
        let group = byEnd.get(span.end);
        if (!group) {
          group = new Set();
          byEnd.set(span.end, group);
          ends.splice(lowerBound(ends, span.end, numbers), 0, span.end);
        }
        group.add(key);
      }
    }
    demand.span = span;
    const cacheKey = span ? span.start + ':' + span.end : undefined;
    if (demand.cacheKey !== cacheKey) {
      if (demand.cacheKey) {
        const prior = shared.get(demand.cacheKey)!;
        if (!--prior.users) shared.delete(demand.cacheKey);
      }
      demand.cacheKey = cacheKey;
      if (cacheKey) {
        let image = shared.get(cacheKey);
        if (!image) {
          image = { users: 0 };
          shared.set(cacheKey, image);
        }
        image.users++;
      }
    }
  }
  return {
    reindexDemandSpan,
    /** Return the retained cache slot for a currently indexed projected span. */
    image(key: string) {
      return shared.get(key);
    },
    /** Visit only leases ending at or beyond this inclusive projected UTF-16 boundary. */
    *affectedFrom(from: number) {
      for (let i = lowerBound(ends, from, numbers); i < ends.length; i++)
        yield* byEnd.get(ends[i])!;
    },
    clear() {
      shared.clear();
      byEnd.clear();
      ends.length = 0;
    },
  };
}
