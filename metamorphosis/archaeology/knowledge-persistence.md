# Persistence, retrieval and recovery archaeology

**STORE · L3–L5 · AS-IS at 3faaa35.** One workspace graph spans several authorities. The original knowledge architecture also used different storage technologies. Recover the obligations a replacement must satisfy before choosing a store. [Authority by object](../specifications/text-graph-authority.md) · [Evidence catalogue](reference-anchors/INDEX.md#a60)

### Existing physical model

```mermaid
flowchart LR
 F["Native Documents"] --> I["saved resource extraction and reconciliation"]
 I --> D["mutable.db: Resource, Block and saved property facts"]
 D --> FT["BlockTextRun and BlockSearch FTS5"]
 K["Entity, Alias, Relationship, Claim and children, Time and observations"] --> DB["mutable.db: canonical rows"]
 DB --> ES["EntitySearch and EntityAliasSearch FTS5"]
 DB --> PA["PendingAuditMutation"]
 PA --> AU["audit.db: AuditMutation and AuditEvent"]
 D --> RT["optional retrieval.db: passages and indexes"]
```

| Boundary | Evidence and architectural consequence |
|---|---|
| Workspace binding and startup | Cavern lifecycle resolves a selected folder, binds native files, history and knowledge services to that root, guards vault scope and handles switching. SQLite leases, worker lifetime and reacquisition of expired index leases have distinct costs from opening an ordinary editor. Distinguish establishing a vault from reading an existing vault. [A61](reference-anchors/INDEX.md#a61) |
| Store integrity | openFoundation validates scope and holds writer protection on writable opens. Schema metadata, application ID, vault GUID, ordered migrations/checksums and integrity checks guard against opening or upgrading the wrong store. A missing current DB beside existing audit data requires explicit recovery. A backup records a manifest and verifies database copies. Restore validates an empty destination. A database recovery snapshot and a research exchange have different meanings. [A60](reference-anchors/INDEX.md#a60) |
| Identity and indexes | Local integer primary keys implement storage. GUIDs identify authored records across service calls. Entity name keys and alias origins support discovery. Relationship source/target and participant/qualifier indexes support directional and role-based lookup. BlockTextRun + FTS5 and Entity/Alias FTS5 answer different searches. Identify provisional, indexed and canonical facts by provenance before combining results. [A56](reference-anchors/INDEX.md#a56) · [A57](reference-anchors/INDEX.md#a57) |
| Query surface | Typed requests enter Entity, semantic and CARDex services. Resolve by identity, filter by role, page over details and report bounded child sets. A Claim with more children than a detail budget is an incomplete view. Traversal can join indexed incidences or expand selected neighbours without reconstructing the whole vault. Regex search has a bounded worker. [A57](reference-anchors/INDEX.md#a57) · [A64](reference-anchors/INDEX.md#a64) |
| Transactions and revision checks | For ledger-governed writes, check operation identity and expectations, stage affected record changes, commit current state and a pending receipt together. Same operation ID plus same request returns the prior result. Changed payload fails. Parent/child edits validate revisions at the affected aggregate. [A60](reference-anchors/INDEX.md#a60) |
| Audit and recovery | Audit delivery is separately committed. Canonical ledger retains before/after information, timestamp and actor where supplied. Recovery can distinguish pending, delivered, uncommitted and unavailable outcomes. On retry compare payload and recorded events before clearing a pending item. A failed audit read provides no licence to replay a change blindly. [A60](reference-anchors/INDEX.md#a60) |
| Saved coverage | The saved indexer prepares a projection for an identified file and generation. Reconciliation compares expected baseline again when committing. Only confirmed deletion removes saved facts. IndexIssue and partial/uncertain coverage must survive failures, malformed input, interruption or stale work. Retired Ghost references can remain in saved data and be excluded by active-source queries. [A61](reference-anchors/INDEX.md#a61) · [A71](reference-anchors/INDEX.md#a71) |
| Lifecycle and unloading | A host can retain a resident dirty Document after its occurrence unmounts. Close or switch vault-scoped readers, subscriptions and workers independently. Retrieval aborts an invalidated epoch and closes its worker on the last lease. Preserve only explicitly acquired resources. [A61](reference-anchors/INDEX.md#a61) · [A68](reference-anchors/INDEX.md#a68) |

**Coverage on a default installation.** At this baseline the native saved-knowledge reader flag is disabled by default. Physical tables, a reconciled file, an enabled consumer and a verified current answer are four separate conditions. A UI reporting “zero mentions” should establish which sources actually answered. [Configuration](../../src/configuration.ts) · [Saved and live knowledge guidance](../../docs/architecture/PERSISTENCE_AND_HISTORY.md)

**Storage history.** Earlier Entity search documentation uses SurrealQL Agent records and a standoff-property-to-agent relation. Historical QuickAdd surfaces and the legacy import investigation preserve role and temporal meaning that could disappear during conversion to binary edges. The SQLite evidence now separates canonical semantic records, audit and file-derived projections, and retains ordered incidences. These sources demonstrate a transition in representation. They do not establish a universal performance ranking of database engines. Malformed legacy links merit quarantine with source identity and reason so that a researcher can assess them. [Legacy search](../../docs/development/ENTITY_SEARCH_MIGRATION.md) · [A59](reference-anchors/INDEX.md#a59)

<a id="retrieval"></a>
### Retrieval, GraphRAG and evidence-grounded context

```mermaid
flowchart TD
 F["Verified saved source"] --> P["Per-resource passages and lexical index"]
 P -->|permitted embedding| V["versioned derived vectors"]
 Q["Query"] --> L["lexical candidates"]
 Q -->|separate consent for hosted query| V
 P --> L
 L --> H["hybrid ranked passages"]
 V --> H
 E["Entity and bounded semantic neighbourhood"] -. proposed graph context .-> C["reviewed context with source proof"]
 H --> C --> A["answer or suggested enrichment"]
 A -->|local review and explicit mutation| K["authored Claim or annotation"]
```

**AS-IS.** The optional retrieval worker opens mutable.db read-only and owns .mutable/retrieval.db. Milestone C attaches after explicit Cavern opt-in or a local lexical search. Per-resource indexing uses saved source identity, hash, extraction profile and generation. Passages retain Block identity, occurrence path, cell/UTF-16 positions, text proof and contribution context when present. Full-text discovery can precede optional embedding. Availability of a feature or permission to index one source cannot grant permission to send a different source or a query to a hosted provider. Search results can identify saved passages while live currency is unknown or dirty. Verify proof at use. [A68](reference-anchors/INDEX.md#a68)

**Invalidation.** Save and reconciliation can invalidate affected passages and generations outside input handling. Abort stale work, reject queries when coverage is unconfirmed, and re-index from a verified new source/profile. Confirmed deletion makes removed source passages ineligible. An external edit unknown to the saved index is a real freshness gap. Never promote vectors, summaries or a cached evidence snippet to the current source of record. [Retrieval service](../../src/retrieval/README.md) · [Saved reconciliation](reference-anchors/INDEX.md#a61)

**TO-BE GraphRAG exploration.** Given a person, collect a bounded set of identified incident Claims, typed roles, directed edges and evidence references. Retain conflicting assertions and their authors. Resolve only selected citations to verified passages, return the frontier/coverage, rank or select under a context budget, and identify exactly which material left the workspace. A query on names/aliases identifies candidate referents. A passage search identifies candidate text. A scholarly neighbourhood answers a third question. Verified hybrid Scry search and Dialectic source reading establish parts of this workflow. No general canonical graph inference or end-to-end GraphRAG truth engine is established. A generated answer may be retained as a suggestion with input IDs, source versions, provider/actor and acceptance history. [Research UX](../atlas/knowledge/interactions.md) · [AI participation](../specifications/workspace-exchange.md)

## Glossary

- [Vault / Cavern / Space](../ontology/glossary.md#concept-vault) — A Vault establishes storage and knowledge scope. Cavern startup selects a folder and session. A Scroll Space is an authored arrangement with its own binding and history.
- [Entity / Mention](../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Mutable](../ontology/glossary.md#term-mutable) — The authoring environment and SDK investigated by Project Metamorphosis.
- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Surface / Face](../ontology/glossary.md#concept-surface) — A surface presents material. A face is a selectable side of a reversible presentation; a managed runtime surface can instead be a dialog or tool.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
