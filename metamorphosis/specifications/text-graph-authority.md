# Text, graph and authority

**TG · L3–L5 · AS-IS ownership, TO-BE coherence witnesses.** A researcher can legitimately see a dirty source, a saved workspace count and a Claim accepted after the last Document save. Each describes a different state. Display the scope and version used for an answer. A physical file or database can contain both primary information and rebuildable records. [Physical model](../archaeology/knowledge-persistence.md) · [Phase II resource model](../ontology/resource-model.md)

The authority table describes current admitted paths. Documenthood also covers empty and memory-only containers. The Document owns its authored mark, including its intent and extent. Where a graph representation of a mark gains independent associations, those associations belong to the Graph Domain. A rebuild of saved mark facts can restore the source-derived representation. The graph-only associations have a separate preservation boundary, and their disposition after source-mark deletion remains open. [Confirmed domain foundations](../ontology/domain-foundations.md#3-two-sovereign-domains)

<a id="authority-table"></a>

| Object | Canonical meaning and resident authority | Durable authority at this revision | Derived, cached or presented state |
|---|---|---|---|
| Document / Block content and structure | Owning resource's resident revision, including unsaved text, definitions, placements and relations | Manual Save to opened native Mutable JSON; independently authored resources may have separate owners | File-derived SQL facts, FTS runs, outline, occurrences |
| Standoff definition and segments | Document owns property identity, value, target and logical extent. Materialisation maintains live endpoints. | Authored native definitions and spans, with the source's coordinate contract | Saved property/Block rows, DOM/SVG decoration and cached geometry |
| Mention identity / target | Authored Entity-reference property or identified occurrence within its declared segment scope | Saved annotation and reference GUID | Results lists and totals group or expand incidences. A render node is disposable. |
| Mention location | Owning Block and current logical endpoints. Edits can rebase endpoints without changing membership. | Last saved source range/segment context | Cached offsets and excerpt locations require verification on navigation |
| Entity / aliases | Local canonical knowledge service, with an identified Entity and separately originated aliases | Canonical Entity and EntityAlias records in mutable.db | Search keys and FTS, cached summary, label in Pivot |
| Claim / participants / qualifiers | Local semantic authority validates aggregate and role-bearing child revisions | Independent canonical Claim and child records | CARDex and Pivot detail, counts, graph neighbours |
| Relationship | Directed edge identity/type and both endpoints at its authority | Canonical Relationship record | Adjacency lists, traversal results and layout |
| Evidence | Claim owns identified reference to a specific source version, range and coordinate | ClaimEvidence and optional excerpt/hash. Source content belongs to its own authority. | Verified highlight in current source or stale/historical citation |
| Unsaved resource changes / revision | Resident session, cheap dirty state and local history. Reconciliation must consult the live owner. | Last saved revision establishes a durability boundary. Explicit recovery mechanisms have their own guarantees. | Dirty indicator and pending UI are projections |
| Saved resource state | File identity and proven saved generation used by the indexer | Bound native resource; source format governs content | SQL saved projection carries hash, profile, generation and coverage |
| Search index / saved mark projection | Rebuild these derived records from their applicable sources. Independent graph enrichment retains its own authority and preservation boundary. | FTS, derived SQL rows and optional retrieval store can be persisted as accelerators | Ranked results, navigation candidates and counts with scope |
| Embeddings / passage chunks | Derived from specific version, extraction and provider profile under applicable consent | Optional retrieval.db, independently invalidatable | Ranked passages and assembled context |
| Cached semantic summaries / presentation | Per-query or session cache with dependencies; authority remains at source | No semantic fact derives its truth from presence in a cache | Selection, popup position, rendered text, summary and temporary SVG |

```mermaid
flowchart LR
 I["Local input owner"] --> D["Resident Document and authored annotations"]
 D -->|manual Save| F["Native saved resource"]
 F -->|verified extraction| P["Saved mark projection and FTS"]
 K["Canonical Entity, Claim and evidence"] --> U["knowledge query"]
 D -->|live source scope| U
 P -->|saved coverage| U
 P -->|optional| R["passages and vectors"]
 U --> V["visible result with scope and proof"]
```

### Ten lifecycle witnesses

| Event | Synchronous invariant | Subsequent work, recovery and counterexample |
|---|---|---|
| 1 · Insert before Mention | Mutate source, rebase affected positions, retain property/target and correct caret/Undo. | Resolve fresh range on reveal. No Entity inventory rebuild or graph write solely for offset drift. Save later publishes current locators. |
| 2 · Edit inside Mention | Apply the property's extent/affinity rule at the owner. Wording can diverge from canonical name. | If membership survives, refresh only affected previews. Complete consumption needs an explicit property policy. Preserve undoable state and old evidence proof. |
| 3 · Delete Mention | Remove intended reference and affected segments. Preserve Entity and other assertions. | Membership events update that Document's counts. Saved coverage catches up after Save. Undo restores through the Document. |
| 4 · Rename Entity | Update canonical identity record at expected revision. | Label consumers invalidate. Unchanged quoted wording and passage proof survive. A fresh canonical alias requires explicit intent. |
| 5 · Rebind Mention | Verify current property and old/new targets. Commit new binding at Document owner. | Refresh old/new memberships. Keep independently evidenced Claims. A stale Pivot must reacquire the anchor. |
| 6 · Move containing Block | Establish identity, old/new owning contexts, affected references and the structural transaction. | Local navigation can use a stable Block identity. Resource-qualified saved locators may go stale. Cross-file save/recovery and proof of redirects remain open. |
| 7 · Transclude Block | New placement identifies same target and can hold independent occurrence state. | A target query counts one authored incidence. A placement query may report two views. Releasing a placement releases only its subscriptions. |
| 8 · Retire into Ghost | Retain historical material, source context and association, distinguish retired from active mentions. | Saved Ghost extraction marks retired incidences. Restore through the documented resource operation and verify surviving anchors. An unproven evidence pointer stays historical. [A71](../archaeology/reference-anchors/INDEX.md#a71) |
| 9 · Delete or restore Document | Validate the confirmed resource, dirty state and requested lifecycle action. A missing file during an incomplete scan proves little. | Remove confirmed derived coverage. Keep independent Entity/Claim/evidence identity. On restore, verify lineage, content and locators before promoting stale results to current. |
| 10 · Import external knowledge | Inspect origin, scope, typed targets, versions and mappings before local acceptance. | Retain rival Claims, unresolved sources and provenance. Explicitly revalidate any dirty Document before a resource-changing acceptance. [Exchange](workspace-exchange.md) |

<a id="retrieval-freshness"></a>

**Freshness rule for retrieval and cited passages.** Prefer authoritative live source for an open editing context. For a saved-source question consult verified saved facts, then a verified native file where supported. An unavailable or partially indexed source gives an incomplete answer. Carry the distinction through a count, evidence link or retrieval result. Document editing and manual Save retain their own admission rules when an Entity is missing or unavailable. Exact reference selection at creation and explicit reassignment remains required. [Persistence guidance](../../docs/architecture/PERSISTENCE_AND_HISTORY.md) · [A61](../archaeology/reference-anchors/INDEX.md#a61) · [Referential independence](../semantica/revisions/emergence-iib-final.xml)

**Open recovery boundary.** A new canonical Claim can outlive an unsaved passage cited from it. A candidate UX could require a saved passage for an exact durable citation, or capture immutable evidence and label the live location provisional. Both require preserving the source version and exposing later verification. A hidden Document save would change the user's workflow. [Manual Save and authority](../constitution/engineering-requirements.md) · [Review questions](../progress/open-questions.md)

## Glossary

- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Entity / Mention](../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Document](../ontology/glossary.md#concept-document) — An identifiable logical container whose current session and saved representation have separate scopes.
- [State owner](../ontology/glossary.md#term-authority) — The participant responsible for the authoritative version of a particular resource and for admitting changes to it.
- [Ghost](../ontology/glossary.md#concept-ghost) — Retired text or material with source provenance and optional anchors.
- [Placement / occurrence](../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
