# Knowledge infrastructure

**SEM · L1–L5 · workspace graph and navigation.** Start with a passage, an assertion or a resource. Each has an independent identity at the level where its meaning resides. The graph connects them across the workspace. For example, a Document is an architectural resource with an editor and a save destination. It can also be the subject of an assertion or the source of evidence. The two roles need an explicit association whenever their identifiers differ. [OS passport](../../ontology/entity-catalogue.md#os) · [SEM passport](../../ontology/entity-catalogue.md#sem)

```mermaid
flowchart TD
 OS["Mutable OS"] --> DOC["Document infrastructure"]
 OS --> SEM["SEM · knowledge"]
 OS --> HOST["Desktop and applications"]
 OS --> MAT["Composition and Material Grammar"]
 SEM --> WG["workspace graph"]
 SEM --> ON["semantic ontology"]
 SEM --> OP["semantic operations"]
 SEM --> UX["knowledge interactions"]
 SEM --> TG["text and graph"]
 SEM --> DB["persistence and retrieval"]
 SEM --> EX["workspace exchange"]
 SEM --> SV["Semantic viewers and research instruments"]
 SV --> UX
 DOC --> TG
 MAT --> WG
 HOST --> UX
```

| Magnify a branch | Questions and entry points |
|---|---|
| WG · workspace graph · L2 | Which resources can a person follow, and where is each represented today? See the inventory below. |
| SEM · concepts · L3–L5 | [Entity and classification](../../ontology/semantic-knowledge.md#classification), [Mention](../../ontology/semantic-knowledge.md#occurrence), [Claim](../../ontology/semantic-knowledge.md#statement), [participants](../../ontology/semantic-knowledge.md#participant), [qualifiers](../../ontology/semantic-knowledge.md#qualifier), [Trait](../../ontology/semantic-knowledge.md#trait), [Relationship](../../ontology/semantic-knowledge.md#relationship), [Time](../../ontology/semantic-knowledge.md#time), [observations](../../ontology/semantic-knowledge.md#datapoint) and [set membership](../../ontology/semantic-knowledge.md#membership), [source and evidence](../../ontology/semantic-knowledge.md#evidence). |
| OP · actions · L3–L5 | [Catalogue by action and authority](../../specifications/semantic-operations.md). Each row names inputs, continuity, validation and recovery. |
| UX · knowledge interactions · L3–L5 | [Scry, CARDex, Pivot, Gloss, LER, projections and research workflows](interactions.md). |
| SVIEWER · Semantic Viewers and Research Instruments · L2–L5 | [Historical instruments and scholarly questions](research-instruments.md#catalogue), [query traces](research-instruments.md#queries), [linguistic layers](research-instruments.md#language) and [viewer contracts](research-instruments.md#projection). Compare the [CARDex workbench](../../specifications/cardex-workbench.md). |
| TG · text and graph · L3–L5 | [Authority by object and ten lifecycle traces](../../specifications/text-graph-authority.md). |
| STORE · persistence and retrieval · L3–L5 | [Physical model, recovery, search and context assembly](../../archaeology/knowledge-persistence.md). |
| EXCHANGE · L3–L5 | [Select, export, inspect, reconcile and accept a contribution](../../specifications/workspace-exchange.md). |

### Which workspace objects have a graph representation?

**AS-IS evidence with TO-BE logical relationships.** “Represented” can mean a primary record, a saved projection, an embedded definition or a link requiring resolution. A join or product name alone says little about ownership. [Physical sources](../../archaeology/knowledge-persistence.md) · [Existing resource passports](../../ontology/entity-catalogue.md) · [Source anchors](../../archaeology/reference-anchors/INDEX.md)

| Logical node or edge | Current evidence and limits |
|---|---|
| Workspace / Cavern scopes resources | Local vault binding and database metadata identify scope. Desktop sessions and vaults have distinct lifetimes. No universal workspace vertex required. |
| Document contains Blocks | Native saved file, resident owner while editing, saved Resource and Block projections for lookup. Path is a locator. |
| Document describes an Entity | DocumentEntityAssociation explicitly records a resource–Entity association. This has a different meaning from textual incidence. |
| Block contains a Mention referring to an Entity | Authored standoff identity and segments live in the Document. Saved property/block facts project it into queries. Numerous visual occurrences may display one binding. |
| Entity participates in Claim or Relationship | Canonical semantic records, ordered role-bearing Claim children, two directed Relationship endpoints. The same person may participate multiple times. |
| Qualifier, Trait, Time, DataPoint and DataSet | Direct semantic children, typed Claim, Entity extension, authored value/dimensions and explicit membership respectively. |
| Source and evidence | A source may be a Document, external identity or preserved snapshot. ClaimEvidence stores passage proof. Existence of the Claim does not establish present reachability of the passage. |
| Trail / Waypoint / Portal | Trail and Waypoint have independently versioned files. A Trail orders identified stops that reference Waypoint IDs. A Portal references a resource or placement, and a Waypoint can require a local marker. [A72](../../archaeology/reference-anchors/INDEX.md#a72) A global canonical SQL vertex for each was not established. |
| Space | A Scroll Space owns a file binding, history and arrangement referencing external Documents. [A34](../../archaeology/reference-anchors/INDEX.md#a34) A window's current geometry is operational state. Coverage as a workspace-wide semantic node remains open. |
| Dossier | Curated grouping is a design use case. The CARDex tab is a placeholder. No verified general Dossier membership authority or exchange contract. |
| Assets and other scholarly resources | File references and typed records (e.g. IIIF/source snapshots, Propositions) can participate through declared identity or dependency. An asset file path alone does not establish authorship or equivalence. |
| Cells, SPANs, caret, previews, caches | Materialisation/session objects. Persist human-authored anchors or spatial arrangements where meaningful. Recreate incidental display state separately. |

```mermaid
flowchart LR
 W["Workspace"] --> D["Document"]
 W --> T["Trail"] --> Y["Waypoint"] --> B["Block / passage"]
 D --> B --> M["Mention"] --> E["Entity"]
 C["Claim"] --> P["Participant"] --> E
 C --> Q["Qualifier"] --> TM["Time Entity"]
 C --> EV["Evidence reference"] --> B
 E --> R["Relationship"] --> E2["Entity"]
```

The four coordinated views answer different questions. The [conceptual and logical models](../../ontology/semantic-knowledge.md) explain meaning and identity, the [physical model](../../archaeology/knowledge-persistence.md) identifies current storage and failure boundaries, and the [interaction model](interactions.md) traces how a researcher acts on the same objects. [Mutability dimension](../mutability.md)

**Dossier research environments.** A curator can bind one independently meaningful question to several projections and capture an attributed answer. [MutaQL and result transparency](../dossier/instruments.md) · [Authored and derived navigation](../dossier/authoring.md) · [Atlas, Sistine ceiling and Diary scenarios](../dossier/compositions.md)

## Glossary

- [Waypoint / Trail](../../ontology/glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Trait](../../ontology/glossary.md#concept-trait) — CARDex counts distinct participated Claims whose typename is Trait.
- [Passport](../../ontology/glossary.md#term-passport) — An architectural record of one concept or structure, naming its identity, authority, lifetime, collaborators and outstanding decisions.
- [Entity / Mention](../../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Document](../../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Portal](../../ontology/glossary.md#concept-portal) — Material providing access to another target such as a block, section or passage.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
