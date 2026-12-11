/** Knowledge ports for independent readers and the administrative application.
 * Records leave the provider as detached values. Identity survives rename or soft deletion.
 *
 * Glossary
 * [Provider](../../ontology/glossary.md#term-provider) — service that owns query and mutation policy.
 * [Entity](../../ontology/glossary.md#concept-entity) — knowledge record identified by a reference in authored text.
 */
export type RecordFamily = 'entities' | 'claims' | 'relationships';
export interface KnowledgeRecord {
  /** Stable provider identity. */ id: string;
  /** Durable Cabinet qualifier. Absent on transient provider records. */ cabinet?: string;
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
export interface KnowledgeReader {
  /** Return detached entity snapshots by identifier. Unresolved IDs have undefined values. */
  resolve(
    ids: Iterable<string>,
    signal?: AbortSignal,
  ): Promise<ReadonlyMap<string, KnowledgeRecord | undefined>>;
  /** Read one page and its full matching count, rejecting cancellation before publication. */
  search(
    kind: RecordFamily,
    query?: KnowledgeQuery,
    signal?: AbortSignal,
  ): Promise<{
    /** Current total number of matching records before pagination. */
    total: number;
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
export interface PersistentKnowledgeService {
  /** Allows a consumer to offer only capabilities granted by this provider. */
  readonly mode: 'persistent';
  /** Query-only capability scoped to this Cabinet and acquisition. */
  readonly reader: KnowledgeReader;
  /** Install plain Entity fields. A rejected or uncertain result carries a diagnostic code.
   * On uncertainty, retry the identical request with the same operation ID. */
  write(kind: 'entities', patch: { id: string; name?: string; type?: string; description?: string }, condition: {
    /** UUID identifying this logical mutation and all equivalent retries. */
    operationId: string;
    /** Current Entity revision for edit, or null for create. */
    expected: number | null;
  }): Promise<KnowledgeRecord>;
}
