/** Detached CARDex Standoff capabilities. Document selection lends only
 * identity, saved-file evidence and exact navigation. Graph writes remain a
 * separate Cabinet grant.
 *
 * Glossary
 * [Standoff Property](../../ontology/glossary.md#concept-standoff-property) — a mark with a persisted owner-local identity.
 * [Receipt](../../ontology/glossary.md#term-acknowledgement) — acknowledgement of an established writer outcome.
 */
import type { KnowledgeTarget, SavedReferenceBinding } from './knowledge-contracts.mts';

/** Persisted source identity within an already pinned Cabinet. */
export interface StandoffAddress {
  /** Enduring native Document owner. */ readonly document: string;
  /** Wire Property ID within that Document. */ readonly property: string;
}
export interface LiveStandoff extends StandoffAddress {
  /** Exact authored Entity referent for the current supported source. */ readonly target: KnowledgeTarget;
  /** Bounded live text from the first presented segment. */ readonly excerpt: string;
  /** Acknowledged currently matching native generation when one exists. */ readonly binding?: SavedReferenceBinding;
}
export interface StandoffEditionSource {
  /** Capture supported marks intersecting the current selection or caret. */
  capture(cabinet: string): readonly LiveStandoff[];
  /** Re-read the exact current address in this lending Edition, without a file scan. */
  resolve(address: StandoffAddress, cabinet: string): LiveStandoff | undefined;
  /** Re-read anchors and navigate one eligible present segment. */
  navigate(address: StandoffAddress, cabinet: string): void;
}
export type StandoffMode = 'authored-target' | 'enrichment-target';

export interface EnrolledStandoff {
  /** Stable Cabinet Graph identity. */ readonly id: string;
  /** Durable Actor recording enrolment. */ readonly createdByActorGuid: string;
  /** Most recently verified saved observation. It supplies no current live location. */
  readonly source: StandoffAddress & {
    readonly key: string;
    readonly generation: string;
    readonly observed: 'verified-saved' | 'withdrawn';
    readonly authoredEntity?: string | null;
  };
  /** First bounded page of outgoing relations in stable Graph order. */
  readonly associations: readonly StandoffAssociation[];
  /** False when more relations exist than are shown. */
  readonly associationsComplete: boolean;
}
export interface StandoffAssociation {
  /** Stable identified outgoing relation. */ readonly id: string;
  /** Explicit relation role from mark to target. */ readonly role: string;
  /** Canonical row revision used for edits or withdrawal. */ readonly revision: number;
  /** The target's canonical family. */ readonly family: 'claims' | 'entities';
  /** Graph identity, resolved in the same Cabinet as the mark. */ readonly targetId: string;
  /** Current target label for display only. */ readonly label: string;
}

export type StandoffRead =
  | ({ readonly kind: 'source' } & StandoffAddress)
  | { readonly kind: 'record'; readonly id: string }
  | { readonly kind: 'inverse'; readonly mode: StandoffMode; readonly target: KnowledgeTarget;
      readonly limit: number; readonly after?: string; readonly revision?: string };

export interface StandoffPage {
  /** A continuation may stop after the underlying SQLite revision changes. */
  readonly status: 'available' | 'stale';
  /** Only explicitly enrolled marks participate. */ readonly coverage: 'enrolled-only';
  /** Rows are in stable Graph ID order. */ readonly rows: readonly {
    readonly id: string; readonly label: string; readonly observed: 'verified-saved' | 'withdrawn';
  }[];
  /** Graph snapshot revision and next mark key, if available. */
  readonly revision?: string;
  readonly next?: string;
}

/** Ask the pinned Cabinet for exact saved single-extent Entity-reference
 * membership within one native Text Block. */
export interface SavedStandoffRangeQuery {
  /** Select saved native projection rather than Graph enrolment. */ readonly kind: 'saved-native-range';
  /** Durable owner identity of the Text Block. */ readonly document: string;
  /** Owner-local Text Block identifier in that saved generation. */ readonly block: string;
  /** First scalar gap, counted from the saved Block's start. */ readonly start: number;
  /** Exclusive last scalar gap in the same Block. */ readonly end: number;
  /** Zero-based continuation page, defaulting to zero. */ readonly page?: number;
}

/** Exact overlapping native Entity-reference extents, in scalar-gap order. */
export interface SavedStandoffRangePage {
  /** Partial means some Entity marks in the Document have no exact range coverage. */
  readonly status: 'current' | 'partial' | 'unavailable';
  /** One result per eligible single-extent mark in the requested saved Block. */
  readonly rows: readonly {
    /** Durable Property identity within the requested Document. */ readonly property: string;
    /** Saved registered type key. */ readonly typename: string;
    /** Local Text Block ID within that Document. */ readonly block: string;
    /** Inclusive scalar gap from the start of that Block. */ readonly startGap: number;
    /** Exclusive scalar gap from the same origin. Equal gaps identify a point. */ readonly endGap: number;
  }[];
  /** Document-wide count of Entity marks with deferred exact range coverage. */ readonly rangeOmissions?: number;
  /** Zero-based continuation page, or null when the overlap query ends. */ readonly next: number | null;
}

export type StandoffWrite =
  | { readonly kind: 'enrol'; readonly operationId: string; readonly binding: SavedReferenceBinding; readonly property: string }
  | { readonly kind: 'associate'; readonly operationId: string; readonly markId: string; readonly associationId?: string;
      readonly expected: number | null; readonly role: string; readonly target: KnowledgeTarget }
  | { readonly kind: 'withdraw'; readonly operationId: string; readonly markId: string; readonly associationId: string; readonly expected: number };

export interface StandoffWriter {
  /** Origin captured before entering native asynchronous authority. */
  captureOrigin(): string | undefined;
  /** Submit an immutable request. Receipt-only recovery can retrieve an established
   * outcome under this acquisition and refuses fresh mutation admission. */
  write(change: StandoffWrite, origin?: string, receiptOnly?: boolean): Promise<{ readonly id: string }>;
  /** Verify one saved source and replace only its derived observation. */
  refresh(markId: string, binding?: SavedReferenceBinding): Promise<{
    readonly status: 'verified-saved' | 'withdrawn' | 'unavailable'; readonly message?: string;
  }>;
}
