/** Create independent counter sets for a graph runtime or a Workspace writer.
 * Each owner borrows its host's counters. Public queries return snapshots.
 *
 * Glossary
 * [Bounded work](../../ontology/glossary.md#term-bounded-work) — Work charged as unrelated content grows.
 * [Document](../../ontology/glossary.md#concept-document) — Owner of a coherent transaction history.
 */
import type { Work, Diagnostics } from '../sdk.ts';

/** Start every cumulative count and current gauge at zero for a new host lifetime.
 *
 * Pseudocode
 * Give the runtime fresh work counters and diagnostic gauges, all starting at zero.
 * The runtime’s writers charge their own operations to these shared objects.
 * Example: a graph starts counting from zero even if another graph is already open and editing.
 */
export function createRuntimeCounters() {
  const work: Work = {
    blockReads: 0,
    textReads: 0,
    markReads: 0,
    segmentVisits: 0,
    changedSegments: 0,
    transactions: 0,
    deliveries: 0,
    listenerFailures: 0,
  };
  const detail: Diagnostics = {
    semanticInventories: 0,
    semanticHits: 0,
    semanticHistoryUnits: 0,
    coordinateSteps: 0,
    pairWrites: 0,
    chunksMade: 0,
    unitsIndexed: 0,
    directoryWrites: 0,
    lookups: 0,
    unitsJoined: 0,
    historyUnits: 0,
    historyPropertyChanges: 0,
    propertyLookups: 0,
    liveAnchors: 0,
    anchorsRelocated: 0,
    boundaryWrites: 0,
    anchorIndexSteps: 0,
    intervalIndexSteps: 0,
    ownerDeliveries: 0,
    eligibleBlockListeners: 0,
    eligibleOwnerListeners: 0,
  };
  return { work, detail };
}
