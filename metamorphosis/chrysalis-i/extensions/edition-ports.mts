/** Typed cooperation between a Document presentation and independent readers. Each
 * capability borrows one occurrence. The publishing Application owns the lease.
 * Consumers have no access to that lease, the DOM selection, or a sibling's window.
 *
 * Glossary
 * [Occurrence](../../ontology/glossary.md#term-occurrence) — mounted source with its own wrapping, selection and lifetime.
 * [Segment](../../ontology/glossary.md#term-segment) — an identified anchored extent of a Property.
 * [Scalar gap](../../ontology/glossary.md#term-text-gap) — boundary counted in Unicode scalars from one Block's beginning.
 */
import type { StandoffEditionSource } from '../mutable/standoff-contracts.mts';
import type { Disposition } from '../application/input.ts';
import type { BlockScalarGap, JsonValue } from '../sdk.ts';
import type { PresentationInspection } from '../html.ts';

import type { CapturedPropertyApproval } from './edition-proposal-authoring.mts';
import { defineScopedCapability } from '@metamorphosis/chrysalis-i1/desktop';

/** Check callable members at the untyped installation boundary without invoking the port. */
function hasMethods(value: unknown, names: readonly string[]): boolean {
  return (
    typeof value === 'object' &&
    value !== null &&
    names.every((name) => typeof Reflect.get(value, name) === 'function')
  );
}
/** Independently installable Document roles. A publisher may implement any subset. */
export const editionPorts = Object.freeze({
  /** Entity-reference membership and navigation. */ mentions: defineScopedCapability(
    'mutable/mention-navigation@1',
    (v): v is MentionSource =>
      hasMethods(v, ['observe', 'rows', 'excerpts', 'navigate', 'emphasise']) &&
      typeof Reflect.get(v as object, 'resonance') === 'boolean',
  ),
  /** Selection, literal search and optional authorship. */ passages: defineScopedCapability(
    'mutable/passage-selection@1',
    (v): v is PassageSource => hasMethods(v, ['capture']),
  ),
  /** Explicit identity and exact navigation for native Entity-reference marks. */
  standoff: defineScopedCapability('mutable/standoff-selection@1',
    (v): v is StandoffEditionSource => hasMethods(v, ['capture', 'resolve', 'navigate']),
  ),
  /** Native occurrence geometry and navigation. */ overview: defineScopedCapability(
    'mutable/occurrence-overview@1',
    (v): v is OverviewSource => hasMethods(v, ['blocks', 'geometry', 'observe', 'navigate']),
  ),
  /** Explicit title and reference-count query. */ summary: defineScopedCapability(
    'mutable/document-summary@1',
    (v): v is DocumentSummarySource => hasMethods(v, ['inspect']),
  ),
});

export interface MentionRow {
  /** Numeric Segment handle; it is meaningful only in this source. */
  id: number;
  /** Stable local target Block identity. */
  block: string;
  /** Source text at the current revision or the point marker label. */
  text: string;
}
/** Only Edition can interpret this borrower's row handles. */
export interface ConcertinaReader {
  /** Opaque, valid during continuous membership of this displayed key. */
  row(key: string): object | undefined;
  /** True when the current row's contribution was toggled. */
  toggle(row: object): boolean;
  /** Move through the union without moving a native selection. */
  step(direction: 1 | -1): void;
  /** Change only the transient omission preference of this Window. */
  setHideUnmatchedPages?(hide: boolean): void;
  /** Revalidate the destination held during a native interaction. */
  retry?(): void;
  /** Forget checked rows and return to ordinary flow. */
  full(): void;
}
export interface ConcertinaStatus {
  /** Exact projection keys currently checked. */ selected: string[];
  /** Whether the invoking Document contains any Pages. */ hasPages?: boolean;
  /** Current Window preference, retained through Full view. */ hideUnmatched?: boolean;
  /** An ongoing input interaction prevented a provider switch. */ deferred?: boolean;
  /** One based Document position, zero until successfully reached. */ ordinal: number;
  /** Number of distinct admitted Segment identities. */ locations: number;
  /** Truthful Page, exclusion and placement summary for the Window. */ message: string;
}
export interface MentionSource {
  /** Optional editable Document presentation. A repeated launch raises the original
   * borrow and returns no new claim. Closing this borrower drops its effects. */
  concertina?(signal: AbortSignal, report: (state: ConcertinaStatus) => void,
    raiseWindow: () => void): ConcertinaReader | undefined;
  /** Listen for membership changes. The returned live index groups Segment IDs
   * by semantic referent and Property ID. The optional Cabinet comes from a
   * pinned Knowledge reader and supplies the scope of ordinary Codex GUIDs. */
  observe(
    changed: (keys: readonly string[]) => void,
    signal: AbortSignal,
    cabinet?: string,
  ): ReadonlyMap<string, ReadonlyMap<number, readonly number[]>>;
  /** Locate the publishing Cabinet's saved source without exposing a writer. */
  savedReferenceSource?(): { key: string; activation: string; token: string; document: string } | undefined;
  /** Capture a historical Property at the occurrence's current revision. The
   * selector uses Block-local scalar gaps and the property's saved rank. */
  historicalProperty?(handle: number): {
    /** Authored rank. Equal ranks are possible and require distinct segments. */ order: number;
    /** Original semantic string. */ lexical: string;
    /** Same-revision local segment captures in authored order. */
    segments: readonly Pick<import('../sdk.ts').StandoffSegment, 'block' | 'anchor'>[];
    /** Revision of the live source used to refuse stale confirmation. */ revision: number;
    /** True when the resident still matches its acknowledged image. */ saved: boolean;
  } | undefined;
  /** Read current text and sort requested Segment handles in this occurrence's reading order. */
  rows(ids: Iterable<number>): MentionRow[];
  /** Listen only to affected excerpts in this one expanded Block until the caller closes or collapses it. */
  excerpts(
    block: string,
    ids: ReadonlySet<number>,
    changed: (id: number, text: string) => void,
    signal: AbortSignal,
  ): void;
  /** Resolve present anchors and focus the source occurrence. */
  navigate(segment: number): void;
  /** Apply or remove one borrower's independent emphasis request. */
  emphasise(owner: symbol, properties?: Iterable<number>): void;
  /** Whether pointer inspection emphasises other references to the same entity in this occurrence. */
  resonance: boolean;
  /** Read and observe the authoritative occurrence preference until this borrow ends. */
  observeResonance?(changed: (enabled: boolean) => void, signal: AbortSignal): void;
}

export interface Passage {
  /** Origin Block of the half-open interval. */
  block: string;
  /** Inclusive Block-local scalar gap at capture time. */
  start: BlockScalarGap;
  /** Exclusive Block-local scalar gap at capture time. */
  end: BlockScalarGap;
}
export interface OccurrenceKey {
  /** Unmodified physical key, already outside native composition. */ gesture: string;
  /** True for an auto-repeated keydown while a physical key remains held. */ repeat: boolean;
}
export interface OccurrenceInputMode {
  /** Claim or delegate synchronously. Behaviour may start cancellable asynchronous work. */
  handle(key: OccurrenceKey): Disposition;
  /** Called once after frame detachment, including unwinding of a nested frame. */
  ended?(): void;
}
export interface CapturedPassageEvidence {
  /** Exact capture identity across the edition boundary. */ readonly identity: symbol;
  /** Persisted Document owner. */ readonly document: string;
  /** Captured owner revision. */ readonly revision: number;
  /** Block-local half-open scalar interval. */ readonly extent: Readonly<Passage>;
  /** Text at that captured extent. */ readonly quote: string;
}

/** Installed, edition-owned single-Property operation. The registered object is the exact identity. */
export interface CapturedPropertyEffect {
  /** Vocabulary type of the only Property this operation can install. */ readonly type: string;
  /** Whether the native Property belongs to the Document or its captured Block. */ readonly owner: 'document' | 'block';
  /** Validate a detached value against this extension's native contract. */
  accepts(value: unknown): value is JsonValue;
}

export interface PassageCapture {
  /** Whether the original directed selection and owner revision are still current. */
  current?(requireFocus?: boolean): boolean;
  /** Exact native source evidence for detached proposals, if the publisher exposes it. */
  sourceEvidence?: CapturedPassageEvidence;
  /** Install only an approved Property under a contract admitted by the publisher. */
  installApprovedProperty?(approval: CapturedPropertyApproval): void;
  /** Capture the exact acknowledged passage for a separate optional Graph action. */
  savedClaimEvidence?(): import('../mutable/knowledge-contracts.mts').ClaimEvidencePassage;
  /** Text of the source selection at invocation. */
  initial: string;
  /** Count distinct authored Entity-reference Properties intersecting the captured selection. */
  entityReferences?(): number;
  /** Original selection interval, absent for a caret. */
  selection?: Passage;
  /** Original collapsed selection in that Block's scalar gaps, when present. */
  caret?: Readonly<{ block: string; at: number }>;
  /** Return literal matches at the captured revision in presentation reading order. */
  find(term: string): Passage[];
  /** Human-readable location and current text of a match, refused after a stale capture. */
  label(hit: Passage): string;
  /** Create temporary highlights until withdrawn or source disposal. */
  preview(hits: readonly Passage[]): () => void;
  /** Restore focus and directed selection if the original occurrence and revision survive. */
  restore(): void;
  /** Existing relationship marks intersecting this captured passage. */
  relationshipMarks?: readonly { id: number; value: unknown }[];
  /** Cite a previously committed Claim without modifying Graph Knowledge. */
  citeClaim?(target: import('../mutable/knowledge-contracts.mts').KnowledgeTarget,
    lifetime: AbortSignal): void;
  /** Create a citation, or update only the specified captured mark. The
   * caller supplies a selected association and a live exact-read lifetime. */
  citeRelationship?(target: import('../mutable/knowledge-contracts.mts').KnowledgeTarget,
    lifetime: AbortSignal, property?: number): void;
  /** Optional authoring grant creates one collective reference after checking captured revision and target lifetime. */
  link?(
    target: {
      /** Knowledge record to reference from the selected passages. */
      id: string;
      /** Durable Cabinet identity from a persistent reader. */
      cabinet?: string;
      /** Complete authored Knowledge identity for a durable Entity. */
      target?: import('../mutable/knowledge-contracts.mts').KnowledgeTarget;
      /** True for a target whose identity exists only in this demonstration session. */
      temporary?: boolean;
    },
    hits: readonly Passage[],
    /** Optional approval scope checked again at native installation. */
    approval?: AbortSignal,
  ): void;
}
/** A current relationship citation resolved inside a single Edition. Native
 * handles are meaningful within the named Document and its live lease. */
export interface RelationshipWitness extends Passage {
  /** Canonical Document identity. */ readonly document: string;
  /** Current native mark and segment handles. */ readonly property: number;
  readonly segment: number;
  /** Selected association the mark must still cite at navigation. */
  readonly association: import('../mutable/knowledge-contracts.mts').KnowledgeTarget;
}

export interface PassageSource {
  /** Find exact authored occurrences in this Edition on explicit demand. */
  relationshipWitnesses?(target: import('../mutable/knowledge-contracts.mts').KnowledgeTarget): {
    readonly rows: readonly RelationshipWitness[]; readonly more: boolean;
  };
  /** Recheck the semantic target and resolve the current extent before moving focus. */
  navigateRelationshipWitness?(witness: RelationshipWitness): void;
  /** Pin the current selection, lease epoch and Document revision for this borrower's interaction. */
  capture(signal: AbortSignal): PassageCapture;
  /** Subscribe to selection availability for this source only. No text or DOM handles escape. */
  observeSelection?(changed: (canLink: boolean) => void, lifetime: AbortSignal): void;
  /** Borrow a temporary frame for this occurrence without changing underlying keys. */
  borrowInput?(mode: OccurrenceInputMode, lifetime: AbortSignal): () => void;
}
export interface OverviewSource {
  /** Ordered IDs of currently mounted Text Blocks. Allocation occurs on instrument open. */
  blocks(): readonly string[];
  /** Borrow published fragment geometry for one mounted Block, with no independent native measurement. */
  geometry(id: string):
    | (Pick<PresentationInspection, 'observeCurrent' | 'slice'> & {
        /** Borrow this occurrence's coordinated reaction queue. */
        frame: Pick<PresentationInspection['frame'], 'reactions'>;
      })
    | undefined;
  /** Observe Block heights in CSS pixels and viewport fractions in [0,1]; release both at scope expiry. */
  observe(
    changed: {
      /** Publish the mounted Block height in occurrence-local CSS pixels. */
      block: (id: string, height: number) => void;
      /** Publish top and extent as fractions of this occurrence’s scrollable content. */
      viewport: (top: number, height: number) => void;
    },
    signal: AbortSignal,
  ): void;
  /** Navigate this occurrence's own scroll container to a currently mounted Block. */
  navigate(id: string): void;
}
export interface DocumentSummarySource {
  /** Compute counts on an explicit gesture. An established graph Cabinet
   * supplies the identity of recognised scalar Entity references. */
  inspect(cabinet?: string): {
    /** Name of the inspected Document. */
    title: string;
    /** Current entity references grouped by knowledge record. */
    rows: {
      /** Referenced knowledge identity. */
      id: string;
      /** Current number of Segments across this Document's matching reference Properties. */
      count: number;
    }[];
  };
}
