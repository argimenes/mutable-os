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
/** Bounded read result detached from the provider. */
export interface KnowledgeInspection {
  /** Outcome for this exact request. */ status: KnowledgeResolutionStatus;
  /** Reader revision for the SQLite transaction that observed the record and joined dependencies. */ consistency?: string;
  /** False when one or more joined collections exceed the response window. */ complete?: boolean;
  /** Requested record, including its source data when available. */ record?: KnowledgeRecord & { readonly qualifiers?: readonly KnowledgeParticipant[] };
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
  /** Name shown by record search and the local mention catalogue. */ name: string;
  /** Optional kind as reported by the source graph. */ type?: string;
  /** Alternative names for entity search. */ aliases?: readonly string[];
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
  /** Stable ordering within the selected family. */ sort?: 'name' | 'type' | 'id';
  /** Number of matching rows preceding the requested page. */ offset?: number;
  /** Maximum number of detached records in this page. */ limit?: number;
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
export interface KnowledgeReader {
  /** Retirement of the pinned acquisition, if the provider has a continuous scope. */
  readonly lifetime?: AbortSignal;
  /** Families this provider can discover. Legacy readers expose their existing catalogue. */
  readonly families?: readonly RecordFamily[];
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
  /** Exact inspection under a durable target or an explicitly bound historical convention. */
  inspect?(kind: RecordFamily, target: string | KnowledgeTarget, signal?: AbortSignal,
    source?: 'codex/claim-reference' | 'codex/trait-reference'): Promise<KnowledgeInspection>;
  /** Resolve authored Entity references with this provider's scope and qualification policy. */
  resolveReferences?(targets: Iterable<string | KnowledgeTarget>, signal?: AbortSignal): Promise<readonly KnowledgeInspection[]>;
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
  }): Promise<KnowledgeRecord>;
}
/** Independent read and mutation capabilities accepted by CARDex. */
export interface CardexCapabilities {
  /** Query role. */ reader: KnowledgeReader;
  /** Optional revision-checked Entity writer. */ entityWriter?: EntityWriter;
  /** Optional session record editor with deletion and restoration. */ write?: KnowledgeService['write'];
}
/** Cabinet service keeps the previously published write entry point alongside capability discovery. */
export interface PersistentKnowledgeService extends EntityWriter {
  /** Compatibility marker. CARDex discovers individual operations instead. */ readonly mode: 'persistent';
  /** Query role independent of this writer. */ reader: KnowledgeReader;
  /** Declared Entity writer discoverable by Applications. */ entityWriter: EntityWriter;
}
