/** Optional detached counters for the isolated browser qualification.
 * No state from the Document or capability object is exposed.
 *
 * Glossary. [Bounded work](../../../ontology/glossary.md#term-bounded-work)
 * measures operation counts as unrelated data grows.
 */
import type { PlacementWork } from './ordered-placement';

export interface LERCounters {
  /** Actual counters owned by the II-C placement and its index. */ placement: PlacementWork;
  /** Current admitted experimental LER membership registrations. */ membership: number;
  /** Current Block excerpt registrations owned by visible experimental detail. */ excerpts: number;
  /** Current logical Knowledge observations requested by eligible experimental occurrences. */ knowledge: number;
  /** Cumulative row handles examined by explicit order, affected removal, placement and order publication. */
  rowVisits: number;
  /** Cumulative invocations of the LER placement and sorting comparison. */
  orderComparisons: number;
  /** Cumulative array insertions of affected handles. Actual DOM moves are counted separately. */
  affectedPlacements: number;
  /** Cumulative array slots copied for single-row order replacement, without dereferencing the rows. */
  copiedRowReferences: number;
}

/** Charge a registration only after the real provider accepts its request.
 * The exact lifetime used in that request releases this counter once. */
export function countLiveRegistration(counters: LERCounters | undefined, member: 'membership' | 'excerpts' | 'knowledge', signal: AbortSignal) {
  if (!counters || signal.aborted) return;
  counters[member]++;
  signal.addEventListener('abort', () => { counters[member]--; }, { once: true });
}
