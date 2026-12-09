# Phase III · Workspace knowledge graph, semantic ontology and knowledge UX

**Submitted for human architectural review · 7 December 2026.** Mutable source baseline `3faaa35258cfee05a7faad86a88fa4e541bfc81e`. The subsequent Phase III checkpoint `3141057` changed Atlas documents only. [Phase III directive](../../constitution/phase-iii-directive.md) · [Revised investigation programme](../investigation-programme.md)

### Executive summary

Mutable already supports a scholarly distinction worth preserving. A passage records what a source says, a Mention identifies whom the reader believes it refers to, and a Claim records an independently attributable assertion. A Claim can cite the passage, but each object can change on a different schedule. Renaming a person, correcting a transcription and disputing an interpretation therefore require three different operations. The proposed workspace graph makes those connections navigable across their existing owners. [Conceptual and logical models](../../ontology/semantic-knowledge.md) · [Authority matrix](../../specifications/text-graph-authority.md)

One practical consequence is visible in the editor. Inserting a word before a Mention moves the source location while preserving the binding. That edit needs correct local boundaries, caret, Undo and dirty state. It gives no reason to rebuild an Entity inventory, reindex a vault or run AI enrichment. The same distinction helps in exchange: two researchers can share a referent and cite the same passage while preserving competing Claims. [Ten lifecycle witnesses](../../specifications/text-graph-authority.md) · [Exchange cases](../../specifications/workspace-exchange.md#review) · [Performance witnesses](../../verification/knowledge-workloads.md)

### Constitutional and decision changes

The defining principle of Mutability is expressed in *Same Thing. Many Forms.* The revised Constitution groups fourteen principles into philosophical, architectural and engineering commitments. Each passport now asks what must survive a transformation, what acquires a new identity, who owns affected references and how a change can be traced or reversed. Meaningful immutable contributions and source versions belong in that account. Existing decisions on Cells, resource independence and Block Sovereignty continue to apply. [Constitution](../../constitution/principles.md) · [DIR-008–015](../../constitution/design-intents.md#dir-008) · [Mutability witnesses](../../atlas/mutability.md)

The human architect established local-first authority, primarily asynchronous human exchange, optional live co-editing including AI, logical coherence of the workspace graph, and Obsidian-like responsiveness as an ambition. Shared semantic operations, portable subgraphs and explicit reconciliation are endorsed directions. Physical stores, formats, algorithms, authorisation details and numerical budgets still require evidence and decisions. [ADR-004–007](../../decisions/register.md#adr-004)

### What the archaeology established

| Finding | Consequence for reconstruction |
|---|---|
| In a documented 2 November inspection of one vault, 1,972 Claims had 4,077 participant records, 3,632 qualifiers and 1,320 evidence records. Claim, participant, qualifier and evidence each have identity. | Preserve the statement and its incidences. In one imported letter Claim, Michelangelo fills both Subject and AccordingTo, Florence and Serravezza fill distinct place roles, and two evidence records cite different Blocks. Collapsing the person to a single edge loses a role. [Nexus evidence](../../archaeology/reference-anchors/INDEX.md#a58) |
| Historical Trait authoring distinguished Subject, AccordingTo, characteristic and time. Modern typed Claims and qualified Concept/Time targets preserve parts of that expressive range. | Keep attributed and competing Traits intelligible. General inheritance, implication and certainty arithmetic require further design. [Trait and temporal passports](../../ontology/semantic-knowledge.md#trait) |
| Directed Relationships have identities and two endpoints. Historical MetaRelations could also carry independent incidence and temporal information. | Preserve parallel edges and self-links. Admit a historical simplification only with evidence that the original scholarly roles and provenance remain recoverable. [Relationship archaeology](../../ontology/semantic-knowledge.md#relationship) |
| A Time extends an Entity with the same GUID. DataPoints hold typed authored values and role-bearing dimensions. A DataSet membership is independently represented. | Preserve uncertain expressions, supplied precision and units. Current writes reject normalised time bounds and numeric profiles. A schema column alone cannot establish supported arithmetic. [Time](../../ontology/semantic-knowledge.md#time) · [Quantitative knowledge](../../ontology/semantic-knowledge.md#quantity) |
| Native Documents, independent Trail/Waypoint files, Space arrangements, canonical SQLite rows, saved projections and the optional retrieval store contribute different facts. | Follow a logical reference with its owner, version and availability. A workspace, Window, Cell and retrieval cache have different lifetimes and claims to durability. [Workspace inventory](../../atlas/knowledge/INDEX.md) · [Physical model](../../archaeology/knowledge-persistence.md) |

### One passage through four models

**AS-IS · conceptual and informational views, L2–L4.** The researcher can identify a referent without endorsing any Claim. The evidence child belongs to a Claim and cites a source version. That direction matters when the source is edited or retired.

```mermaid
flowchart LR
 D["Document"] --> B["Block and source wording"]
 B --> M["Authored Mention"] --> E["Entity"]
 C["Claim"] --> I["Role-bearing incidence"] --> E
 C --> EV["Evidence with version and coordinates"] --> B
 C --> Q["Qualifier"] --> T["Time Entity"]
```

The logical model formalises identities, roles, order and validity. The physical model shows where the current application commits or derives them. The interaction model determines whether a particular action is reachable from the selected surface. The semantic service, for example, exposes evidence attachment and resolution. CARDex's Claim form inspects evidence, and its Mentions tab opens passages. A direct attach-and-navigate action on a ClaimEvidence child was not verified in that form. [Logical model](../../ontology/semantic-knowledge.md#statement) · [Physical model](../../archaeology/knowledge-persistence.md) · [UX workflow](../../atlas/knowledge/interactions.md#workflows) · [Service evidence](../../archaeology/reference-anchors/INDEX.md#a57)

**TRANSITION · interaction and authority, L3–L5.** Solid paths below have distinct implementation witnesses. The dotted path is the proposed direct handoff from an inspected citation to a verified current passage.

```mermaid
flowchart LR
 S["Scry: capture wording and choose Entity"] --> D["Document binding and Undo"]
 D --> P["Pivot: inspect anchored Entity"]
 P --> C["Shared Claim detail and canonical write"]
 C --> I["Inspect evidence child"]
 I -. proposed direct handoff .-> V["Verify current source and reveal"]
 M["CARDex Mentions tab"] --> V
```

Scry makes source wording and search terms independently editable. Its round brackets preserve the original spelling and its reviewed batch can bind several occurrences in one Document Undo unit. Pivot places local binding actions beside canonical record actions. The Linked Entity References list separates local incidence counts from workspace summaries. Gloss permits a locally authored claim, premise or evidence annotation. Thesis Propositions, Dialectic contributions and canonical Claims retain distinct contracts. General Gloss promotion, dynamic semantic field syntax and Dossier curation remain proposals. [UX Atlas](../../atlas/knowledge/interactions.md) · [Operation catalogue](../../specifications/semantic-operations.md)

### Exchange, retrieval and recovery

The current Ink archive is a concrete single-Document interchange witness. Its bounded SQL slice is read-only auxiliary material. General workspace exchange needs a review in which the recipient can reuse a verified identity, compare versions, keep similar people separate, preserve contradictory assertions and defer missing dependencies. A dirty local Document or a stale approval preview requires renewed validation. An invited AI can use the same logical operations under local authorisation. Its suggestion, the historical source author's words and the accepted local mutation need separate attribution. [Existing package](../../archaeology/reference-anchors/INDEX.md#a69) · [Proposed collaboration and recovery](../../specifications/workspace-exchange.md)

Saved SQL facts and retrieval passages can lag resident text. Current storage checks vault scope and revisions, retains pending audit receipts and verifies source generations. Retrieval can combine lexical and optional vector results with passage proof. Expanding a bounded semantic neighbourhood into attributable research context is a further design step. Generated summaries and embeddings carry derivation and freshness. Promoting their content to an authored assertion requires a local knowledge operation. [Archaeology and GraphRAG boundaries](../../archaeology/knowledge-persistence.md#retrieval)

### Tensions and alternatives

| Architectural choice | Evidence, trade-off and disposition |
|---|---|
| One canonical store for every node, or logical links across domain authorities | The implementation already keeps resource files, authored knowledge and derived facts under different write contracts. A single store simplifies some joins but could obscure manual Save and ownership. Require coherent addressability first. Physical organisation remains open. |
| All scholarly assertions as binary edges, or identified statements alongside edges | A compact edge supports quick navigation. Flattening independently authored roles, qualifiers and evidence can lose which assertion they describe. Preserve the two observed contracts and review conversions individually. |
| Always follow the latest range, or preserve cited-version proof | Following live text supports reading and editing. A citation can outlive that text. Preserve historical proof and expose failure to verify current location. The exact handling of an unsaved source is a human decision. |
| Automatic import merge, or explicit reconciliation | Automatic same-name merging can conflate people. Blind revision comparison can overwrite independent work. Preview identity, ancestry, dependencies and local currency. Preserve legitimate disagreement. |
| Distributed ordering for every edit, or local ordering with optional exchange | Coherent local occurrences and asynchronous research exchange do not require a network-wide character protocol. Start with local mutation authority. Choose revision and recovery contracts after failure witnesses have been reviewed. |
| Eagerly maintain every knowledge view, or activate work at the point of use | Eager work offers immediate broad summaries at the cost of typing, startup and retained services. Target invalidation to changed meaning, expose incomplete coverage and measure explicit query costs. The user-visible budgets remain open. |

### Performance evidence and limits

Historical Gloss qualification recorded zero repository snapshots, unrelated projection updates and network requests on its tested paths with a 32,400-character annotated Document and a second unrelated Document. A retrieval report measured two different lexical queries at 512 ms cold and 45 ms warm. Those samples cannot establish a speedup or an Obsidian comparison. The proposed programme measures ordinary editing and separately invoked knowledge operations as unrelated Documents, Blocks, graph records, inactive applications, hidden occurrences and background indexing grow. It includes real Flint typing, correctness counters, user-visible latency distributions and release behaviour. Phase III used source and prior reports; it ran no product benchmark or new experiment. [Historical conditions and future workloads](../../verification/knowledge-workloads.md)

### Decisions for human review

1. Which changes continue an existing Claim, which create a separately attributed interpretation, and how should the researcher express that choice? [Q15](../open-questions.md#q15)
2. What durable promise can a researcher make when citing unsaved, moved, split or retired source material? Which authority recovers a partially accepted cross-resource change? [Q16–Q17](../open-questions.md#q16)
3. Which dependencies are required for a meaningful portable contribution, and which proof permits identity reuse, merge or fork? [Q18–Q19](../open-questions.md#q18)
4. What may an invited AI see or commit? Which fields, snapshots and Dossier memberships deserve durable identities? What measured conditions should set the responsiveness budget? [Q20–Q22](../open-questions.md#q20)

### Deliverables and reading order

| Read | Directive §26 coverage |
|---|---|
| 1 · [Constitution](../../constitution/principles.md), [Design Intent Records](../../constitution/design-intents.md), [architectural decisions](../../decisions/register.md) | 1–3 · commitments, rationale, approval and open implementation choices |
| 2 · [Mutability dimension and passport questions](../../atlas/mutability.md), [workspace knowledge Atlas](../../atlas/knowledge/INDEX.md) | 4–6 · transformations, hierarchy and workspace graph inventory |
| 3 · [Semantic knowledge and passports](../../ontology/semantic-knowledge.md), [physical model](../../archaeology/knowledge-persistence.md), [architectural catalogue](../../ontology/entity-catalogue.md#sem) | 7–8, 19 · conceptual, logical and existing physical models, with individually addressable concepts |
| 4 · [Semantic operations](../../specifications/semantic-operations.md), [knowledge UX and worked workflows](../../atlas/knowledge/interactions.md#workflows) | 9–11 · 22 operations, interfaces, end-to-end authoring, inspection and source navigation |
| 5 · [Text–graph integration and authority matrix](../../specifications/text-graph-authority.md) | 12–13 · ownership, durability, freshness and ten lifecycle cases |
| 6 · [Workspace exchange and optional AI](../../specifications/workspace-exchange.md), [import review](../../specifications/workspace-exchange.md#review) | 14–16 · six export scopes, reconciliation and locally authorised co-editing |
| 7 · [Persistence and retrieval archaeology](../../archaeology/knowledge-persistence.md), [performance evidence plan](../../verification/evidence-plan.md), [workload matrix](../../verification/knowledge-workloads.md) | 17–18 · storage, indexing, recovery, historical evidence and future comparisons |
| 8 · [Source anchors A56–A72](../../archaeology/reference-anchors/INDEX.md#a56), [specification maturity](../specification-matrix.md), [questions](../open-questions.md#q15), [programme](../investigation-programme.md) | 20–23 · evidence, maturity by concept, human review and the revised sequence |

**Evidence boundary.** Current code, SQL migrations and tests establish the traced paths at the stated revision. Historical forms and migration plans supply design history with uneven implementation coverage. The sampled vault and qualification fixtures cannot establish universal data or performance characteristics. An unverified workflow is recorded at the last demonstrated boundary. [Source catalogue](../../archaeology/reference-anchors/INDEX.md#a56)

**Proposed Phase IV.** Study desktop and window lifetimes, application activation and input ownership. Use the transition from a source editor into Scry or Pivot and back as a witness for focus, pending commands, stale responses and retained sessions. Include native text, CodeMirror, keyboard access and IME. Phase III ends here for human architectural review. [Revised programme](../investigation-programme.md)

## Glossary

- [Trait](../../ontology/glossary.md#concept-trait) — CARDex counts distinct participated Claims whose typename is Trait.
- [Claim / Claim Qualifier](../../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Document](../../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Waypoint / Trail](../../ontology/glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Entity / Mention](../../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Vault / Cavern / Space](../../ontology/glossary.md#concept-vault) — A Vault establishes storage and knowledge scope. Cavern startup selects a folder and session. A Scroll Space is an authored arrangement with its own binding and history.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
