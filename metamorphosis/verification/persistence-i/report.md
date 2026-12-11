# Persistence I · The Return of Knowledge

Qualified implementation `a001a2a9` on `semantica-prototypes`.

CARDex now opens Entity records from the selected Cabinet. It lists and searches bounded pages, reads exact records, creates Entities and edits plain fields against their revisions. The browser acquires an Application-scoped reader or writer. The local server owns the connection. A durable receipt and a record change commit together before any observer is notified. [Requirements](../../semantica/revisions/persistence-i.xml) · [Commit and activation passport](../../atlas/coherence-cadence-passports.md#persistence-i--cabinet-knowledge-commitment)

| Extension cost | Reuse and change |
|---|---|
| SQLite current and audit stores | Reused the numbered migrations, schema validation, existing writer lock, Entity interpreter, current-store ledger and recoverable audit outbox. Added a server adapter and an establishment marker tied to the existing schema GUID. It refuses overlapping roots, missing established storage and concurrent activation of the same durable identity. No migration SQL changed. |
| Public Knowledge capabilities | Retained the reader shape and shared observation delivery with the transient provider. Added one narrow asynchronous writer condition with an operation UUID and expected revision. The client pins a continuous Cabinet activation. The server binds the role to a ticket and rechecks it after I/O and inside the transaction. |
| CARDex | Reused the existing panel, list and detail form. The persistent writer enables Entity creation and plain field edits. The form retains an uncertain operation for an identical retry. It preserves historical aliases and rich fields. CARDex owns its observation and ticket. Its closure leaves the Cabinet connection and other consumers live. |
| Native Documents | The file checkpoint still belongs to explicit Save. Neither the Knowledge writer nor its observation path opens or indexes Document text. The SQLite bridge is reachable only from the local server, and the browser loads no database dependency. |

The browser driver lost a successful write response, retried the same operation and recovered the original receipt. The independent headless reader saw one notice for creation and one for edit. Its peer threw and a retired observer received no notice. After closing CARDex the reader still resolved the Entity. A fresh host reopened the edited record at revision 1 with the same Cabinet and Entity IDs. The production path inspected the historical Florence record by its original GUID. A read-only SQLite transaction supplied that record to a disposable migrated database. Whole-database copies hit `SQLITE_FULL`, so the historical evidence covers a consistent record extract. [CARDex browser results](evidence/cardex.json) · [Historical source witness](evidence/historical.json)

The real SQLite driver exercised final-check rollback, stale revision refusal, equivalent and conflicting retries, audit interruption, replacement of admitted files, migration rollback and recovery, relocation, concurrent copy refusal and database-only restore. The independent review found incorrect transport field precedence and cases where replaced database files could outlive their eligibility. The repaired transport projects participant fields and preserves operation authority. The repaired file checks keep the receipt pending after an audit replacement. [Authority evidence](evidence/authority.tap) · [Independent review](independent-review.md)

Typing and manual Save issued zero Knowledge requests in the production witness. CARDex writes preserved native file bytes, and the file checkpoint changed only on explicit Save. [Browser results](evidence/cardex.json)

The 404 package tests, 94 sovereignty tests, 18 existing SQLite schema tests, native browser suite and Desktop gate passed. The Flint typing workload recorded zero file requests and unrelated row mutations. The independent transient CARDex passed alias search, deletion and restoration. [Package tests](evidence/suite.tap) · [Sovereignty tests](evidence/architecture.tap) · [SQLite schema tests](evidence/sqlite-schema.tap) · [Native browser](evidence/native-browser.log) · [Flint](evidence/reading.json) · [Independent Desktop](evidence/independent-desktop-result.json) · [Transient CARDex](evidence/edition-browser.json)

## Decisions and limits

- Attribution is explicitly null for new operations. Prior actor records and before-images retain their original attribution. Editing a rich name or description requires a presenter that can preserve its ranges.
- A browser grant retires locally immediately and remotely when the server admits revocation. Each SQLite transaction runs synchronously on the separate local server process. Its last in-transaction check and commit precede a later server revocation. The outgoing writer may receive a previously committed receipt. Retired readers and presenters cannot receive or republish new results. The browser keeps a retry identity for the lifetime of its open form.
- A Cabinet with a missing audit file can serve current reads. An operation whose receipt cannot be determined reports uncertainty. Each open or write attempts a bounded audit recovery batch. A missing current file after establishment and an interrupted establishment require explicit recovery. The backup and restore witness covers the database pair. Cross-database snapshots have separate checkpoints. Native Documents need their own recovery.
- The identity lock coordinates local Persistence I writers. A second path cannot use an already active identity through this host. After the first activation retires, filesystem observation alone cannot distinguish a closed copy from a move. Production fork, cross-machine coordination and full Cabinet exchange remain architectural decisions.
- Literal search bounds the returned rows. Exact totals and substring matching can still scan Entity candidates. This slice has no FTS or passage projection.

**Recommended next slice.** Add read-only Claim and Trait inspection through the existing versioned source namespaces. Qualify one real historical Claim and its Entity participants, including missing or retired references, before admitting additional mutations.

## Glossary

- [Cabinet](../../ontology/glossary.md#concept-cabinet) — directory owning the Knowledge store and native file bindings.
- [Commit](../../ontology/glossary.md#term-commit) — transaction making the record and retry receipt durable.
- [Entity](../../ontology/glossary.md#concept-entity) — persistent record identified here by Cabinet and source GUID.
