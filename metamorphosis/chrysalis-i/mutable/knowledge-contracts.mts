/** Knowledge ports for independent readers and the administrative application.
 * Records leave the provider as detached values. Identity survives rename or soft deletion.
 *
 * Glossary
 * [Provider](../../ontology/glossary.md#term-provider) — service that owns query and mutation policy.
 * [Entity](../../ontology/glossary.md#concept-entity) — knowledge record identified by a reference in authored text.
 */
export type RecordFamily = 'entities' | 'claims' | 'relationships';
/** Canonical identity independent of activation, file path and labels. */
export interface KnowledgeTarget {
  /** Durable identifier of the Cabinet owning the canonical record. */ cabinet: string;
  /** Versioned source namespace of the target. */ namespace: string;
  /** Record family within the namespace. */ family: RecordFamily;
  /** Original canonical record identifier. */ id: string;
}
export type KnowledgeResolutionStatus = 'resolved' | 'missing' | 'retired' | 'unavailable' | 'ambiguous' | 'unqualified';
/** Saved Entity witness in the reader's pinned Cabinet. */
export interface SavedEntitySource {
  /** Format boundary that owns this index row. */ readonly kind: 'native' | 'historical';
  /** Source Document identity. */ readonly document: string;
  /** Native wire Property ID or retained historical logical identity. */ readonly property: string;
  /** Cabinet-relative binding observed by the index. */ readonly path: string;
  /** Saved title, when available. */ readonly title: string | null;
  /** Local Block IDs within document. Multiple Blocks can belong to one Property. */ readonly blocks: readonly string[];
  /** Present only for exact native single-extent coverage. */ readonly coordinate?: 'scalar-half-open' | null;
  /** Inclusive starting scalar gap measured from the native Text Block's start. */ readonly startGap?: number | null;
  /** Exclusive ending scalar gap measured from the same origin. */ readonly endGap?: number | null;
}
/** One bounded page per source format. Historical rows follow retained
 * indexed coverage. Native rows must still match their verified saved binding. */
export interface SavedEntitySources {
  /** Current status of the observed native search coverage within this activation. */
  readonly coverage: 'current' | 'partial' | 'unavailable';
  /** Historical rows and independently verified native rows. */ readonly rows: readonly SavedEntitySource[];
  /** Zero-based continuation page, or null when both source queries end. */ readonly next: number | null;
}
/** Deferred exact source address within a native saved observation. */
export interface SavedLinkedAddress {
  /** Native envelope owner. */ readonly owner: string;
  /** Local native Property identity. */ readonly property: string;
  /** Verified saved file token of the owner. */ readonly generation: string;
}
export interface SavedLinkedCoverage {
  /** Complete only for the established eligible managed evidence scope. */ readonly state: 'complete' | 'partial';
  /** Whether native establishment and known pending coverage are complete. */ readonly nativeEstablished: boolean;
  /** Physical source heads examined. */ readonly observedHeads: number;
  /** Heads excluded by admission or profile. */ readonly withheldHeads: number;
  /** Unsupported Entity-reference Properties counted once in admitted heads. */ readonly omittedReferences: number;
  /** Known locations whose verification is outstanding. */ readonly unknownLocations: number;
  /** Additional unknown coverage, including an incomplete establishment. */ readonly moreUnknown: boolean;
}
export interface SavedLinkedGroup {
  /** Exact qualified canonical candidate. */ readonly target: KnowledgeTarget;
  /** Number of matching actual authored extents in this window. */ readonly count: number;
  /** At most two deferred evidence addresses in physical order. */ readonly examples: readonly SavedLinkedAddress[];
}
export interface SavedLinkedExample {
  /** Exact canonical target of this native link. */ readonly target: KnowledgeTarget;
  /** Verified source address, independently of the invoking live destination. */ readonly extent: SavedLinkedAddress & {
    /** Native Cabinet binding qualifier. */ readonly scope: string;
    /** Recorded native root identity. */ readonly root: string;
    /** Cabinet-relative filename. */ readonly binding: string;
    /** Saved title if available. */ readonly title: string | null;
    /** Local TextBlock identity. */ readonly block: string;
    /** Original native Segment identity. */ readonly segment: string;
    /** Inclusive zero-based saved Block scalar gap. */ readonly start: number;
    /** Exclusive saved Block scalar gap. */ readonly end: number;
  };
  /** Actual original saved scalar slice. */ readonly wording: string;
  /** True when another exact interval remains. */ readonly clipped: boolean;
  /** Next saved Block scalar gap for explicit disclosure. */ readonly nextStart?: number;
}
/** Narrow read-only capability on the pinned Cabinet Knowledge reader.
 * Each query resumes only its own observation and exact predicate. */
export interface SavedLinkedTextReader {
  search(query: {interest: string; term: string; exact: boolean; observation?: string; after?: string}, signal: AbortSignal): Promise<{
    /** Native observation stamp independent of Graph consent. */ observation: string;
    /** Scope admission at the observed generations. */ coverage: SavedLinkedCoverage;
    /** Physical bounded groups. */ groups: readonly SavedLinkedGroup[];
    /** Physical candidates consumed in the continuation, including withheld and nonmatching rows. */ visited: number;
    /** Candidate entries returned by physical SQL calls, including fetched rows not consumed. */ examined: number;
    /** Bounded physical SQL page read count. */ physicalPages: number;
    /** Largest synchronous physical candidate read in milliseconds. */ maxBatchMs: number;
    /** Exclusive bound continuation of the same observation and predicate. */ next?: string;
  }>;
  example(query: {observation: string; term: string; exact: boolean; target: KnowledgeTarget; address: SavedLinkedAddress; start?: number}, signal: AbortSignal): Promise<SavedLinkedExample>;
  check(observation: string, signal: AbortSignal): Promise<{observation: string; coverage: SavedLinkedCoverage}>;
  /** Observe native admission changes in the pinned Cabinet. */
  observe(changed: () => void, signal: AbortSignal): () => void;
  /** Release one explicit demand interest; unrelated native Save continues. */
  release(interest: string): Promise<unknown>;
}
/** Bounded read result detached from the provider. */
export interface KnowledgeInspection {
  /** Outcome for this exact request. */ status: KnowledgeResolutionStatus;
  /** Reader revision for the SQLite transaction that observed the record and joined dependencies. */ consistency?: string;
  /** False when one or more joined collections exceed the response window. */ complete?: boolean;
  /** Requested record, including its source data when available. */ record?: KnowledgeRecord & { readonly qualifiers?: readonly KnowledgeParticipant[] };
  /** Present when Entity inspection explicitly requested saved source membership. */ savedSources?: SavedEntitySources;
}
/** Canonical Entity participation, including unresolved and retired references. */
export interface KnowledgeParticipant {
  /** Role in the Claim or direction of a Relationship endpoint. */ role: string | null;
  /** Snapshot of the original incidence, when stored separately. */ incidence?: Readonly<Record<string, unknown>>;
  /** Qualified canonical Entity endpoint. */ target: KnowledgeTarget;
  /** Result of looking up the endpoint in the same read transaction. */ status: KnowledgeResolutionStatus;
  /** Name of the current Entity when present. */ name?: string;
  /** Cabinet-native Time fields including authored precision and raw components, when present. */ time?: Readonly<Record<string, unknown>>;
}
export interface KnowledgeRecord {
  /** Stable provider identity. */ id: string;
  /** Durable Cabinet qualifier. Absent on transient provider records. */ cabinet?: string;
  /** Complete canonical identity, present on persistent records. */ target?: KnowledgeTarget;
  /** Authored Claim expression, including null when absent in the source. */ expression?: string | null;
  /** Canonical attribution fields, including source nulls. */ attribution?: Readonly<Record<string, string | null>>;
  /** Detached authored attributes and import provenance. */ attributes?: unknown;
  /** Claim incidences in source order. */ participants?: readonly KnowledgeParticipant[];
  /** Ordered directed Relationship endpoints. */ endpoints?: readonly KnowledgeParticipant[];
  /** Attached Claim evidence records in the returned window. */ evidence?: readonly Readonly<Record<string, unknown>>[];
  /** Current canonical revision, independent of connection and Document revisions. */ revision?: number;
  /** A plain writer must preserve range-bearing names and rich descriptions. */
  nameProtected?: boolean;
  /** Rich description edits require the corresponding semantic editor. */
  descriptionProtected?: boolean;
  /** Canonical local insertion UTC, null when unknown. Present in native catalogue pages and canonical date-ordered pages. */ addedUtc?: string | null;
  /** Name shown by record search and the local mention catalogue. */ name: string;
  /** Optional kind as reported by the source graph. */ type?: string;
  /** Alternative names for entity search. */ aliases?: readonly string[];
  /** Actual canonical fields matching the page predicate. Alias evidence retains its stored origin. */
  matchingForms?: readonly ({ kind: 'name'; wording: string } |
    { kind: 'alias'; wording: string; origin: 'curated' | 'imported' })[];
  /** Human description, when available in the source. */ description?: string;
  /** Session-only records may be referenced only by an unpersistable demonstration. */ temporary?: boolean;
  /** Soft-deleted records keep their stable identities. */ deleted?: boolean;
  /** Subject entity of a relationship. */ subject?: string;
  /** Object entity of a relationship. */ object?: string;
  /** Source-provided qualifier records on a claim. */ qualifiers?: readonly unknown[];
}
export interface KnowledgeQuery {
  /** Case-insensitive literal fragment of an ID, type, name or alias. */ term?: string;
  /** Select soft-deleted records. */ deleted?: boolean;
  /** Native CARDex catalogue status and presentation order. */
  status?: 'active' | 'deleted' | 'all';
  orderBy?: 'name' | 'type' | 'created';
  direction?: 'asc' | 'desc';
  /** Exact eligible Entity kind, with an actual Time extension for Time. */
  eligibleKind?: string;
  /** Stable ordering within the selected family. */ sort?: 'name' | 'type' | 'id';
  /** Number of matching rows preceding the requested page. */ offset?: number;
  /** Maximum number of detached records in this page. */ limit?: number;
  /** Include a bounded plain description and one matching alias per returned Entity where available. */
  candidateDetails?: boolean;
  /** Explicit canonical field search for Entity pages. Default family search is independent. */
  canonical?: {
    /** Canonical preferred name, authored aliases, or the union of both. */
    field: 'name' | 'alias' | 'name-or-alias';
    /** Match the complete normalized key or a literal normalized substring. */
    match: 'exact' | 'contains';
    /** Effective canonical sort dimension. Omission preserves the outer legacy family sort. */ orderBy?: 'name' | 'created';
    /** Direction of primary sort keys. Identity tie and unknown-date partition remain ascending. */ direction?: 'asc' | 'desc';
    /** Require a new owner observation for explicit consent, only for rank-only zero/one-member reads. */ consent?: true;
    /** IEL singleton consent may reassess the same selected record at a newer domain revision. */
    reassess?: true;
    /** Optional complete set of admitted local canonical member keys, before count and pagination. */
    members?: readonly KnowledgeTarget[];
    /** Host-issued cursor bound to this query, Graph connection and data revision. */
    after?: string;
    /** Explicit bounded member rank-only projection, no summary fields. */
    rankOnly?: boolean;
    /** Exact current connection/read consistency from the first partition. */
    consistency?: string;
  };
}
export interface SavedReferenceBinding {
  /** Direct Cabinet-relative media binding. */ key: string;
  /** Cabinet activation which issued the publishing file binding. */ activation: string;
  /** Persisted owner of the authored Property. */ document: string;
  /** Exact saved SHA-256 acknowledged by the publishing occurrence. */ token: string;
}
export interface HistoricalReferenceEvidence {
  /** Persisted owner of this Property. */ document: string;
  /** Original Property ID in its saved representation. */ property: string;
  /** Original lexical value retained in the Document. */ lexical: string;
  /** SHA-256 of the saved image to which this interpretation applies. */ fingerprint: string;
}
export interface HistoricalReferenceView {
  /** Identity and lexical evidence from the verified saved source. */ source: HistoricalReferenceEvidence;
  /** Authored rank and Block-local scalar extents for matching a live Property. */
  selector: {
    /** Rank in the saved image. */ order: number;
    /** Segments in authored order, using half-open scalar ranges or point affinity. */
    segments: readonly Pick<import('../sdk.ts').StandoffSegment, 'block' | 'anchor'>[];
  };
  /** Explicit interpretations for this saved Property, in the ledger-derived result. */
  evidence: readonly {
    /** Durable interpretation ID. */ id: string;
    /** Original selected target GUID in the local graph. */ target: string;
    /** Current name when the interpretation target exists. */ name?: string;
    /** Originating declared Actor ID. */ actor: string;
    /** UTC commitment time. */ at: string;
  }[];
}
/** Compact owner-projected CARDex pages; cursors are bound to an opener and predicate. */
export type CardexRead = { readonly after?: string } & (
  | { readonly kind: 'connected'; readonly family: 'claims' | 'traits' | 'relationships'; readonly entity: KnowledgeTarget }
  | { readonly kind: 'claims'; readonly claimKind?: string; readonly expression?: string;
      readonly roles?: readonly { readonly family: 'participant' | 'qualifier'; readonly role: string; readonly entity: KnowledgeTarget }[];
      readonly years?: { readonly from?: number; readonly to?: number }; readonly source?: { readonly cabinet: string; readonly document: string } }
  | { readonly kind: 'relationships'; readonly source?: KnowledgeTarget; readonly target?: KnowledgeTarget;
      readonly type?: string; readonly relativeTo?: KnowledgeTarget; readonly direction?: 'any' | 'out' | 'in' | 'both' }
  | { readonly kind: 'sources'; readonly term?: string }
);
export type CardexSummary = { readonly id: string; readonly name: string; readonly type?: string;
  readonly target?: KnowledgeTarget; readonly source?: string | { readonly cabinet: string; readonly document: string };
  readonly destination?: string; readonly revision?: number; readonly sourceName?: string; readonly targetName?: string;
  readonly roles?: readonly { readonly family: 'participant' | 'qualifier'; readonly role: string | null; readonly name: string; readonly target: KnowledgeTarget; readonly status: string }[];
  readonly moreContext?: boolean; readonly direction?: 'in' | 'out' | 'both'; readonly status?: string;
};
export interface RelationshipWriter {
  /** Identify the exact Cabinet of this scoped writer. */ identify(): Promise<string>;
  /** Capture the original participation interval. */ captureOrigin(): string | undefined;
  /** Create or edit only one identified binary edge under the canonical ledger. */
  write(change: { readonly cabinet: string; readonly id: string; readonly operationId: string;
    readonly expected: number | null; readonly source: KnowledgeTarget; readonly target: KnowledgeTarget; readonly type: string },
    origin: string | undefined): Promise<{ readonly id: string; readonly target: KnowledgeTarget }>;
}

/** One Document observed under the reader's active Cabinet, without a location. */
export type SavedDocument = Pick<SavedEntitySource, 'kind' | 'document' | 'path' | 'title'> & {
  /** Cabinet owning the observed binding. */ readonly cabinet: string;
};
export interface SavedDocumentPage {
  /** Distinct format and Document keys emitted this step only. */ readonly rows: readonly SavedDocument[];
  /** Known gaps accumulate across steps. No cross-page snapshot. */ readonly coverage: 'current' | 'partial';
  /** A resumable search even after zero emissions, null only at exhaustion. */ readonly next: string | null;
}

export interface KnowledgeReader {
  /** Observe distinct saved Documents for one qualified Entity, without counting other pages. */
  savedDocuments?(entity: KnowledgeTarget, after: string | undefined, signal: AbortSignal): Promise<SavedDocumentPage>;
  /** Contextual, bounded native CARDex pages. */
  cardexRead?(query: CardexRead, signal?: AbortSignal): Promise<{ readonly rows: readonly CardexSummary[]; readonly next?: string; readonly complete: boolean }>;
  /** Explicit enrolled mark inspection or bounded inverse discovery. */
  standoff?: {
    (query: import('./standoff-contracts.mts').StandoffRead, signal?: AbortSignal):
      Promise<import('./standoff-contracts.mts').EnrolledStandoff | import('./standoff-contracts.mts').StandoffPage | null>;
    (query: import('./standoff-contracts.mts').SavedStandoffRangeQuery, signal?: AbortSignal):
      Promise<import('./standoff-contracts.mts').SavedStandoffRangePage>;
  };
  /** Optional explicit Claim query. All predicates use exact Cabinet Entity targets. */
  inquireClaims?(query: ClaimInquiry, signal?: AbortSignal): Promise<ClaimInquiryPage>;
  /** Retirement of the pinned acquisition, if the provider has a continuous scope. */
  readonly lifetime?: AbortSignal;
  /** Families this provider can discover. Legacy readers expose their existing catalogue. */
  readonly families?: readonly RecordFamily[];
  /** Optional saved native linked-wording read in the current Cabinet. */
  readonly savedLinkedText?: SavedLinkedTextReader;
  /** Durable graph identity of this pinned reader, for semantic mention grouping.
   * Fails if the Cabinet acquisition is unavailable or the reader has retired. */
  referenceCabinet?(signal?: AbortSignal): Promise<string>;
  /** Distinguish acquisition state from the outcome of a particular record query. */
  availability?(signal?: AbortSignal): Promise<{
    /** Store state within the continuous activation pinned by this reader. */
    status: 'no-cabinet' | 'not-established' | 'empty' | 'populated' | 'unavailable';
    /** Provider-owned diagnostic for an unavailable acquisition. */
    message?: string;
  }>;
  /** Inspect saved historical Properties and their interpretations for a single
   * published source. This read does not establish an individual association. */
  historicalReferences?(binding: SavedReferenceBinding, lexical: string, signal?: AbortSignal): Promise<readonly HistoricalReferenceView[]>;
  /** Exact inspection under a durable target or an explicitly bound historical
   * convention. An explicit zero-based Entity source page requests saved membership. */
  inspect?(kind: RecordFamily, target: string | KnowledgeTarget, signal?: AbortSignal,
    source?: 'codex/claim-reference' | 'codex/trait-reference' | 'codex/meta-relation-reference',
    savedSourcePage?: number): Promise<KnowledgeInspection>;
  /** Resolve authored Entity references under this provider's scope. Explicit
   * observed evidence permits eligible settled display metadata. Current
   * evidence (the default) goes through the ordinary authoritative read. */
  resolveReferences?(targets: Iterable<string | KnowledgeTarget>, signal?: AbortSignal,
    options?: { evidence?: 'observed' | 'current' }): Promise<readonly KnowledgeInspection[]>;
  /** Return detached entity snapshots by identifier. Unresolved IDs have undefined values. */
  resolve(
    ids: Iterable<string>,
    signal?: AbortSignal,
  ): Promise<ReadonlyMap<string, KnowledgeRecord | undefined>>;
  /** Read one page. The provider supplies an exact count or bounded lookahead. */
  search(
    kind: RecordFamily,
    query?: KnowledgeQuery,
    signal?: AbortSignal,
  ): Promise<{
    /** Current total number of matching records before pagination. */
    total?: number;
    /** Another page exists when the provider supplies bounded discovery. */
    hasMore?: boolean;
    /** Forward and backward cursors for the exact canonical query. */
    next?: string;
    previous?: string;
    /** Number of constrained member identities without a current canonical Entity. */
    unresolved?: number;
    /** Exact connection and Entity-search observation of a canonical page or member partition. */
    consistency?: string;
    /** Owner-issued evidence of complete zero for the unrestricted Inline Name-or-alias Contains predicate. */
    zeroObservation?: string;
    /** Complete sort keys of one bounded explicitly addressed rank partition. */
    ranks?: readonly { readonly id: string; readonly target: KnowledgeTarget; readonly nameKey: string; readonly kind: string | null; /** Current preferred wording for explicit singleton reassessment only. */ readonly name?: string; /** Date-mode canonical insertion UTC, or null for unknown. */ readonly addedUtc?: string | null }[];
    /** Detached records included in this requested page. */
    rows: readonly KnowledgeRecord[];
  }>;
  /** Subscribe to subsequent commits in this provider. Each call owns an independent,
   * idempotent withdrawal. The optional signal expires this consumer interval, including
   * before its abort handlers run. Direct readers may instead own the returned stop.
   * A local provider can enter synchronously after installation. A Cabinet provider
   * enters on its host commit stream. Nested writes have their own cohort.
   * The writer does not await returned work. A throw or eventual rejection detaches
   * only this registration. Already-entered work can finish after withdrawal. */
  /* <site id="knowledge.reader-observe" declares="concept:ObserveKnowledgeCommit"/> */
  observe(
    changed: (event: {
      /** Family of the changed record. */
      kind: RecordFamily;
      /** Stable identity of the changed record. */
      id: string;
      /** Durable identity when delivered by a Cabinet provider. */
      target?: KnowledgeTarget;
    }) => void,
    lifetime?: AbortSignal,
  ): () => void;
}
export interface KnowledgeService {
  /** Query-only role shared with readers. */ reader: KnowledgeReader;
  /** Return the detached version installed by this call. Refusal precedes installation.
   * A nested write can supersede the installed version before return. Observer or
   * diagnostic failure cannot turn a committed record into a failed write receipt. */
  /* <site id="knowledge.writer-contract" declares="assertion:KnowledgeWriteOutcome"/> */
  write(kind: RecordFamily, patch: Partial<KnowledgeRecord>): KnowledgeRecord;
}

/** Narrow durable writer port. Its condition is mandatory even for creation. */
export interface EntityWriter {
  /** Durable Cabinet served by this acquisition. Resolve it only on explicit interaction. */
  identify(): Promise<string>;
  /** Optional opaque originating interval, captured before the first dispatch and
   * retained with the submitted request on uncertainty. */
  captureOrigin?(): string | undefined;
  /** Install plain Entity fields. Retry uncertainty with the identical request and operation ID. */
  write(kind: 'entities', patch: { id: string; name?: string; type?: string; description?: string }, condition: {
    /** UUID identifying this logical mutation and all equivalent retries. */
    operationId: string;
    /** Current Entity revision for edit, or null for create. */
    expected: number | null;
    /** Original interval supplied on an equivalent retry after Profile selection. */
    origin?: string;
    /** Narrow observed-zero creation condition; checked inside the canonical write transaction. */
    zeroObservation?: { readonly term: string; readonly proof: string };
  }): Promise<KnowledgeRecord>;
}
/** A role predicate belongs to its named incidence family and exact Cabinet Entity. */
export interface ClaimPredicate {
  readonly role: string;
  readonly entity: KnowledgeTarget;
}
export interface ClaimInquiry {
  /** Durable scope reused on every page. */ readonly cabinet: string;
  /** Optional canonical statement kind. */ readonly typename?: string;
  /** Independent conjunctive participation predicates. */ readonly participants: readonly ClaimPredicate[];
  /** Independent conjunctive applicability predicates. */ readonly qualifiers: readonly ClaimPredicate[];
  /** Maximum number of statements in this page, from 1 to 100. */ readonly limit: number;
  /** Keyset continuation tied to the server revision. */ readonly after?: string;
  /** Graph revision returned by the previous page. Omit for a new sequence. */ readonly revision?: number;
}
export interface ClaimInquiryPage {
  /** Actual Cabinet inspected by the writer-owned reader. */ readonly cabinet: string;
  /** Bounded detached statements in GUID order. */ readonly rows: readonly KnowledgeRecord[];
  /** True if this page has no unseen continuation. */ readonly complete: boolean;
  /** Whether the next page can be requested at this revision. */ readonly hasMore: boolean;
  /** Opaque continuation for the same query. */ readonly nextAfter?: string;
  /** Store revision for the page. */ readonly revision: number;
}
export interface ClaimDraftIncidence {
  /** Stable incidence identity retained on edit and exact retry. */ readonly id: string;
  /** Participant or qualifier role in its enclosing array. */ readonly role: string | null;
  /** Exact qualified Entity endpoint. */ readonly target: KnowledgeTarget;
}
/** An explicitly selected saved quotation. Gaps use native UTF-16 units
 * and are half-open in the acknowledged Block text at this generation. */
export interface ClaimEvidencePassage {
  /** Cabinet file token, activation and durable Document identity. */
  readonly binding: SavedReferenceBinding;
  /** Local Text Block ID within the acknowledged Document. */
  readonly block: string;
  /** Inclusive lower UTF-16 boundary in the Block. */ readonly startIndex: number;
  /** Exclusive upper UTF-16 boundary in the Block. */ readonly endIndex: number;
  /** Captured quotation to compare against the acknowledged source. */ readonly quote: string;
}
/** Amend exactly one independently owned canonical ClaimEvidence record. */
export type ClaimEvidenceEdit =
  | { readonly op: 'add'; readonly id: string; readonly expected: null; readonly passage: ClaimEvidencePassage }
  | { readonly op: 'update'; readonly id: string; readonly expected: number; readonly passage: ClaimEvidencePassage }
  | { readonly op: 'remove'; readonly id: string; readonly expected: number };

export interface ClaimDraftCommit {
  /** Durable Cabinet governing the Claim and every incidence. */ readonly cabinet: string;
  /** Identified Claim, preassigned before creation. */ readonly id: string;
  /** Logical write identity retained on equivalent retry. */ readonly operationId: string;
  /** Observed Claim revision, or null for creation. */ readonly expected: number | null;
  /** Authored canonical kind, including absence. */ readonly kind: string | null;
  /** Authored expression, including absence. */ readonly expression: string | null;
  /** Ordered participants. */ readonly participants: readonly ClaimDraftIncidence[];
  /** Ordered qualifiers. */ readonly qualifiers: readonly ClaimDraftIncidence[];
  /** Explicit evidence amendments. Omission leaves every evidence association intact. */
  readonly evidenceEdits?: readonly ClaimEvidenceEdit[];
}
export interface ClaimWriter {
  /** Resolve the current Cabinet through this acquired writer. */ identify(): Promise<string>;
  /** Capture the originating local participation before dispatch. */ captureOrigin(): string | undefined;
  /** Submit or recover this unchanged command through the durable ledger. */
  commitClaim(change: ClaimDraftCommit, origin: string | undefined): Promise<{
    readonly id: string; readonly revision: number; readonly target: KnowledgeTarget;
  }>;
}
/** Independent read and mutation capabilities accepted by CARDex. */
export interface ClaimAuthoringCapabilities {
  /** Query role. */ reader: KnowledgeReader;
  /** Optional revision-checked Entity writer. */ entityWriter?: EntityWriter;
  /** Optional independently acquired Claim writer. */ claimWriter?: ClaimWriter;
  /** Private binary Relationship creator/updater. */ relationshipWriter?: RelationshipWriter;
  /** Optional dedicated authority for explicit Standoff Graph operations. */
  standoffWriter?: import('./standoff-contracts.mts').StandoffWriter;
  /** Optional independent Query read and writer grants. */
  inquiryReader?: import('./inquiry-contracts.mts').InquiryReader;
  inquiryWriter?: import('./inquiry-contracts.mts').InquiryWriter;
  /** Current Profile lifetime for Query presentation. It changes on selection. */
  inquiryParticipation?: () => AbortSignal | undefined;
  /** Optional session record editor with deletion and restoration. */ write?: KnowledgeService['write'];
}
/** Cabinet service keeps the previously published write entry point alongside capability discovery. */
export interface PersistentKnowledgeService extends EntityWriter {
  /** Compatibility marker. CARDex discovers individual operations instead. */ readonly mode: 'persistent';
  /** Query role independent of this writer. */ reader: KnowledgeReader;
  /** Declared Entity writer discoverable by Applications. */ entityWriter: EntityWriter;
}
