/** Count observable runtime work and measure retained resources without exposing mutable implementation state.
 *
 * Glossary
 * [Bounded-work check](../../ontology/glossary.md#term-bounded-work) — Measures operation costs as unrelated data increases.
 * [Delta](../../ontology/glossary.md#term-delta) — Changes published for one accepted revision.
 */

/** Measure detailed work across the runtime. Most fields accumulate; liveAnchors, historyUnits, semanticHistoryUnits and historyPropertyChanges instead report retained state and may decrease. Compare snapshots at the same lifecycle point. */
export interface Diagnostics {
  /** Current UTF-16 units charged for serialized Standoff header values/metadata and owner component images retained in both owner history stacks. */
  semanticHistoryUnits: number;
  /** Cumulative calls to enumerate a semantic Property inventory, with or without a type filter. Local segment queries add zero. */
  semanticInventories: number;
  /** Cumulative joined segment/header pairs returned by semantic queries or Property inspection. Local endpoint translation adds zero. */
  semanticHits: number;
  /** Count each binary-search probe of supplementary positions in a text leaf, including preparation. A lookup in an empty position index adds zero. */
  coordinateSteps: number;
  /** Supplementary-position entries charged for initial indices, incoming text and any replacement index built during preparation. */
  pairWrites: number;
  /** Text leaves constructed while partitioning initial text or repacking a replacement. */
  chunksMade: number;
  /** UTF-16 code units charged for newly built text leaves or for inserted text on a single-leaf edit. */
  unitsIndexed: number;
  /** Count one entry when its two cumulative ends are recomputed. A suffix of three leaves charges three, even if recomputation yields the same numbers. */
  directoryWrites: number;
  /** Cumulative comparisons with a text leaf’s end during directory searches. A request can charge several comparisons, or zero in a one-leaf Block. This SDK field retains its original name. */
  lookups: number;
  /** Sum of UTF-16 units in whole-text strings rebuilt from leaves on cache misses. Cached reads and range reads add zero. */
  unitsJoined: number;
  /** Current retained UTF-16 units of inserted and removed text across undo and redo. Eviction, discarded redo and disposal subtract units. */
  historyUnits: number;
  /** Current number of retained explicit segment-change records, whole-component changes and per-target header damage IDs across undo and redo. Eviction or disposal releases them. */
  historyPropertyChanges: number;
  /** Calls to the editor’s single-ID mark lookup after its live-target and optional revision checks pass, including misses. */
  propertyLookups: number;
  /** Current number of shared endpoint handles retained by anchor directories. Releasing the last endpoint removes its handle. */
  liveAnchors: number;
  /** Individual surviving anchor offsets rewritten inside a partially translated page. Whole-page base shifts add zero. */
  anchorsRelocated: number;
  /** Count each explicit start or end detachment or attachment during installation. Replacing both endpoints can charge four. Translating surviving handles adds zero. */
  boundaryWrites: number;
  /** Anchor-index work charged for search iterations, visited entries or pages and displaced slots on insert, removal, split or merge. */
  anchorIndexSteps: number;
  /** Interval-tree traversal and update visits charged for membership changes and exact or overlapping range searches. */
  intervalIndexSteps: number;
  /** Attempted owner metadata listener deliveries, including dirty transitions on save acknowledgement. */
  ownerDeliveries: number;
  /** Sum of Block listener counts sampled before dispatching each Block delta. */
  eligibleBlockListeners: number;
  /** Cumulative sizes of the owner channels immediately before each delivery. Sample revision on every commit and dirty only on a dirty transition, including a manual save acknowledgement. A listener withdrawn before its turn can be counted without being called. */
  eligibleOwnerListeners: number;
}
/** Cumulative externally observable work categories for bounded-work checks. These counters
 * describe graph/runtime activity rather than elapsed time. */
export interface RuntimeWork {
  /** Active graph node lookups charged by the runtime when resolving a Block reference. */
  blockReads: number;
  /** Requests to an editor for the whole Block string, including cache hits. Local range reads are excluded. */
  textReads: number;
  /** Requests to materialise a Block’s complete Property inventory. */
  markReads: number;
  /** Property IDs visited as possible edit exceptions or reported as overlapping query hits. */
  segmentVisits: number;
  /** Explicit Property-change records installed across commits, including history replay. */
  changedSegments: number;
  /** Owner edits installed and published by the writer. */
  transactions: number;
  /** Block subscription callbacks attempted for committed deltas. */
  deliveries: number;
  /** Failures observed while delivering, withdrawing or closing listeners, including failures of notification hooks. */
  listenerFailures: number;
}

/** Compatibility spelling for RuntimeWork. */
export type Work = RuntimeWork;
