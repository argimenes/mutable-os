# Semantic knowledge ontology

**SEM · L2–L5.** The architectural ontology identifies things required to run Mutable. The semantic ontology identifies things a researcher can assert, cite, classify and contest. A Document can play both roles. A Claim can be displayed in three applications and still have one authoring identity. A Cell may locate a passage during editing without becoming an object of scholarship. [Architectural passports](entity-catalogue.md#sem) · [Workspace graph](../atlas/knowledge/INDEX.md)

### Conceptual model · what an assertion says

```mermaid
flowchart TD
 SEM["Semantic knowledge"] --> E["Referents and classification"]
 SEM --> C["Statements and interpretations"]
 SEM --> S["Sources and occurrences"]
 SEM --> O["Observations"]
 C --> CL["Claim with participants"]
 CL --> TR["Trait as a kind of Claim"]
 CL --> Q["Qualification of the statement"]
 E --> R["Directed Relationship between referents"]
 S --> M["Mention identifies a referent"]
 S --> EV["Evidence supports or documents an interpretation"]
 Q --> T["Historical time expression"]
 O --> D["Typed value in dimensions and collections"]
```

<a id="classification"></a>
### ENTITY and CLASS · referents, names and classification

**AS-IS.** ENTITY identifies a referent by GUID. Its nonblank name, description, type name, attributes, revision and recovery state describe it. A name key enables lookup. An alias has its own GUID, parent and origin (curated, observed, recovered or imported). Equal labels can identify different people. A recovered identity and a curated alias carry different evidence. A resource–Entity association can describe the subject of a whole Document, even without any Mention. [ENTITY passport](entity-catalogue.md#entity) · [A56](../archaeology/reference-anchors/INDEX.md#a56)

**CLASS passport.** A type classifies a referent. The current type name and separately modelled Concept targets constrain specific operations. A name edit preserves GUID. Changing type is subject to dependants, including a Time extension and a Concept used in a type-of qualifier. An alias or type label supplies no proof of equivalence. The legacy exports contain an explicit Concept-to-Concept subset relation. The import plan proposes a subset-of Relationship and preserves its original attributes. That is evidence for an authored hierarchy of Concepts. A general Entity-type hierarchy, inherited type closure, authoritative Entity merge and reversible redirect contract remain open. CARDex soft deletion supplies retirement evidence. Review a homonym and two aliases of one historical person before defining merge. [Operation witnesses](../specifications/semantic-operations.md#entities)

<a id="occurrence"></a>
### MENTION · an occurrence with an interpretation

A Mention binds authored source material to an Entity. Its authored property identity, Block/segment scope and current boundaries distinguish it from both its referent and a row in a results list. A standoff property is a more general annotation mechanism. Some properties are stylistic or documentary and bind no Entity. Several occurrences can refer to one Entity. An annotation definition may have multiple segments, so occurrence counts must state their unit and scope. A second view of the same passage creates no authored Mention. On rebind, change the target and preserve the wording under a preserve-wording command. Copy needs fresh authored identities and valid remaps. [MENTION passport](entity-catalogue.md#mention) · [Authority scenarios](../specifications/text-graph-authority.md) · [A63](../archaeology/reference-anchors/INDEX.md#a63)

<a id="statement"></a>
### CLAIM, PARTICIPANT and QUALIFIER · the statement as a nexus

**AS-IS logical model.** A Claim has its own GUID, optional expression and type name, revision and actor history. It can organise an arbitrary collection of role-bearing incidences. Its identity need not be shared with any participating Entity. Each participant has its own GUID, Claim, Entity, role (nullable in current storage) and ordered slot. Each qualifier has a GUID, Claim, Entity, nonblank role and ordered slot. Orders are scoped to each child collection. Evidence is separately identified. Query either by Claim to preserve the incidences, or by Entity/role to discover Claims. Paginate or disclose incomplete reads. [CLAIM passport](entity-catalogue.md#claim) · [A57](../archaeology/reference-anchors/INDEX.md#a57) · [Historical sample A58](../archaeology/reference-anchors/INDEX.md#a58)

```mermaid
erDiagram
 CLAIM ||--o{ PARTICIPANT : involves
 CLAIM ||--o{ QUALIFIER : qualifiedBy
 CLAIM ||--o{ EVIDENCE : cites
 ENTITY ||--o{ PARTICIPANT : fills
 ENTITY ||--o{ QUALIFIER : supplies
 ENTITY ||--o{ RELATIONSHIP : source
 ENTITY ||--o{ RELATIONSHIP : target
```

| Passport | Responsibility, lifecycle and review witness |
|---|---|
| CLAIM | Create a statement, revise its expression, qualify it or cite evidence. Query from an Entity, edit through shared semantic commands, inspect in CARDex/Pivot. Changing a transcription can preserve identity. Preserve the independent attribution of rival interpretations when supplied. The Claim can exist with no scholarly attribution or documentary witness. Identical expressions establish neither truth nor equivalence on their own. [Confirmed Claim meaning](domain-foundations.md#4-facta-claims-traits-and-the-nature-of-knowledge) |
| <a id="participant"></a>PARTICIPANT | Identify one incidence with a role, including repeated appearances of the same referent. Validate parent, endpoint, ordinal and affected revisions. Removing one incidence leaves the referent and other roles intact. Test two roles held by one person. |
| <a id="qualifier"></a>QUALIFIER | Say under what qualification the assertion applies. Adding at-time requires an actual Time extension. Type-of requires a Concept. Editing a child validates the parent revision too. Test two competing temporal attributions and stale simultaneous additions. |

**Simple worked statement.** “Mara copied the letter.” One Claim can bind Mara as copyist and the letter as object, with a passage as evidence. A Mention of Mara in that passage is independently useful and optional. A bare link between Mara and the letter loses the act's identity and evidence.

**Recovered example.** Imported Claim `c3f6be8c-b260-409e-8848-fad17c5e28ef` expresses an intention. Michelangelo appears twice, as Subject and AccordingTo. Florence fills To and Serravezza fills From. Four participant incidences thus identify three people/places. A type-of Concept and a Time qualified by “After” occupy two independent qualifier slots. Two evidence children cite different Blocks of the same letter, at end-exclusive cell ranges [324, 326) and [494, 503). Both matched the indexed resource hash at inspection. The report did not revalidate the live file. Removing either of Michelangelo's roles, inferring a closed date interval or combining the two Block offsets would change the meaning of this record. [A58 · inspected Claim and provenance](../archaeology/reference-anchors/INDEX.md#a58)

**Scholarly worked statement, illustrative roles.** “According to B, A attributed the letter to C around the winter of 1540.” Keep B as the attributed source, A and C as separate participants with distinct roles, the letter as the object, and the uncertain temporal expression as a Time qualifier. The modern researcher who records the Claim is a separate actor. Two evidence children can cite a manuscript and a later edition. An editor who dates the attribution to 1542 may contribute another Claim citing a third passage. Qualifier roles and authored expression can preserve what the sources say. A calibrated claim-confidence scale, universal Claim-to-Claim predicates and inference over disagreements were not established. Local Gloss argument links and Thesis Propositions have different ownership. [UX](../atlas/knowledge/interactions.md) · [Source history](../archaeology/reference-anchors/INDEX.md#a59)

<a id="trait"></a>
### TRAIT · an attributed characteristic

Historical QuickAdd distinguishes Subject, AccordingTo, Trait target and Time. That separation lets an attribution be contested and time-bounded. Today a typed Claim can identify its subject and classify an attributed characteristic through a type-of Concept qualifier. Attach evidence and at-time independently. “The witness described A as loyal” and another writer's contrary assessment can coexist. Trait class, asserted subject, descriptive value and person making the attribution are distinct. A Concept taxonomy or an explicit value could be modelled where warranted. The evidence does not establish a transitive Trait hierarchy, inherited truth, numerical Trait-value system or propagation to descendants. Review loss of attribution before any flattening into an Entity attribute. [A57](../archaeology/reference-anchors/INDEX.md#a57) · [A59](../archaeology/reference-anchors/INDEX.md#a59)

<a id="relationship"></a>
### REL · an identified directed Relationship

One GUID identifies a typed, directed incidence with one source Entity and one target Entity. Endpoint roles follow direction. Preserve parallel links and self-links when returning a neighbourhood. An update or unlink needs the intended edge identity and valid revision. Two equal endpoints and a type can describe distinct authored edges. Current core fields include attributes and actor/revision metadata. A first-class collection of per-edge ClaimEvidence and temporal qualifiers was not established here. For evidence-bearing, attributed, many-party or time-qualified assertions, a statement can retain more information. Whether an edge projects a Claim, has independent authorship or can be converted losslessly is a per-case question. [REL passport](entity-catalogue.md#rel) · [A56](../archaeology/reference-anchors/INDEX.md#a56)

Historical MetaRelation QuickAdd exposed dominant/subordinate agents and a typed relation. A legacy import investigation found 835 binary MetaRelations with one incidence of each role, and ten time links. Its proposed simplification requires reconstructible incidence facts and provenance. It also found malformed property-at-time targets pointing to PropertyType. Preserve anomalous source records for review. These observations constrain a migration and do not establish that every historical assertion can be a contemporary edge. [A59](../archaeology/reference-anchors/INDEX.md#a59)

<a id="time"></a>
### TIME · scholarly time

A temporal referent can retain a literal expression, partial start/end components from year through second, precision, approximation, certainty, extent kind and qualifier. Time extends an Entity using the same GUID. Historical forms expose Around, Season and Section. “Towards the end of the winter after the siege” carries relative, seasonal and uncertain information even when its numeric bounds cannot be established. Preserve the expression, supplied components and attribution. Current writes reject normalisation profiles and derived day bounds. Relative-date arithmetic, season-to-calendar expansion and sorting all such expressions by a single true instant remain open. Apply at-time to a Claim or time to a DataPoint dimension. Native edge qualification needs separate evidence. [A57](../archaeology/reference-anchors/INDEX.md#a57) · [Historical controls](../archaeology/reference-anchors/INDEX.md#a59)

<a id="quantity"></a>
### DATASET, DATAPOINT, DIMENSION and MEMBERSHIP · observations

```mermaid
flowchart LR
 DS["DataSet"] --> MB["Membership"] --> DP["DataPoint and typed authored value"]
 DP --> DM["Ordered dimension with role"] --> E["Entity for unit, place or other context"]
 DM -->|time role| T["Entity with Time extension"]
 CL["Claim"] -->|at-time qualifier| T
```

A DataPoint owns a typed authored value and dimensions. The write path checks the type against its encoded value. A dimension identifies an Entity in a role and order. DataSetMembership separately identifies inclusion and constrains the set/point pair. One point may belong to several collections. The set does not own the point's existence. Historic forms give unit, place and time a scholarly purpose. For “12 measures in the spring”, retain the authored value and unit referent, and qualify date only to the supplied precision. Membership may change without changing the observation. Numeric normalisation is rejected by current writes. Unit conversion, comparable-value aggregation, direct Claim-to-measurement evidence and general charting need specifications. A chart or total should declare compatible units, coverage and source observations before becoming evidence for another assertion. [A57](../archaeology/reference-anchors/INDEX.md#a57) · [A59](../archaeology/reference-anchors/INDEX.md#a59)

| Passport | Owner, invariant and failure witness |
|---|---|
| <a id="dataset"></a>DATASET | Independently identified collection. Rename the set or change its memberships. Removing a membership leaves the point available in its other sets. |
| <a id="datapoint"></a>DATAPOINT | Owns an authored value, type and dimensions. Correct a transcription with history, or create a new observation for an independent measurement. Preserve the raw value when conversion lacks a declared profile. |
| <a id="dimension"></a>DIMENSION | Identified, ordered role on a single point. Changing its Entity changes the interpretation of the observation. Verify a time extension before admitting a time dimension. |
| <a id="membership"></a>MEMBERSHIP | Identified association between a DataSet and DataPoint. Validate both endpoints and reject duplicate membership for the same pair. Releasing a chart does not alter it. |

<a id="evidence"></a>
### SOURCE, EVIDENCE and attribution

A source is material that someone can consult. A passage is a bounded part of it. A Mention interprets wording as referring to a particular Entity. An evidence reference records why a researcher cites a passage in relation to an assertion. Its child GUID belongs to a Claim, with resource and Block, optional authored property, source content hash, start and exclusive end, coordinate kind, evidence kind and optional excerpt. A multi-Block argument can cite separate bounded passages. Do not concatenate their coordinates across Blocks. Verify the appropriate cell or UTF-16 convention before navigating. A saved excerpt and hash can document an earlier reading after the current passage changes. [A57](../archaeology/reference-anchors/INDEX.md#a57) · [Source navigation](../specifications/text-graph-authority.md)

```mermaid
flowchart LR
 A["Recording actor"] -->|authored| C["Interpretive Claim"]
 B["Attributed historical speaker"] -->|AccordingTo role| C
 C --> EV["Evidence reference with source proof"] --> P["Passage in a source version"]
 I["Original contributor or AI proposal"] --> AC["Local acceptance with attribution"] --> C
 P --> M["Mention"] --> E["Referent"]
```

**Passport witness.** Moving a Block, correcting a transcription, importing an edition, or restoring from a Ghost can change present reachability without changing what the original researcher cited. Show verified, historical/stale, unavailable and unresolved states explicitly. A deliberate relink records the old and new evidence and who accepted it. Preserve independent attribution for quoted source, scholarly interpretation, machine suggestion and accepting local actor. [Lifecycle matrix](../specifications/text-graph-authority.md) · [Exchange](../specifications/workspace-exchange.md)

### Academic Codex comparison and query entities

The historical Agent, attributed Trait, MetaRelation, Statement and observation each map differently to the present ontology. Claim-specific participation can carry a role, a temporal qualifier can preserve a literal, and an evidence incidence can support two competing assertions. Retain those distinctions when interpreting historical graph labels or simplifying a schema. Historical and current writers differ in how they validate and identify child incidences. [Concept-by-concept comparison](../archaeology/academic-admin-slices.md) · [Capability matrix](../specifications/cardex-workbench.md#matrix)

A researcher can also author a question. A named query (SQUERY), an evaluation (SRESULT), its presentation mapping (SPROJECTION) and the hosted viewer (SVIEWER) are proposed roles with independent lifetimes. A captured answer can remain attributable after the definition changes. OP16 evaluates a query, OP17 aggregates records, OP19 projects results and OP12 attaches reviewed evidence to a Claim. [Query and result passports](../atlas/knowledge/research-instruments.md#projection) · [Operations](../specifications/semantic-operations.md)

## Glossary

- [Trait](glossary.md#concept-trait) — CARDex counts distinct participated Claims whose typename is Trait.
- [Claim / Claim Qualifier](glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Passport](glossary.md#term-passport) — An architectural record of one concept or structure, naming its identity, authority, lifetime, collaborators and outstanding decisions.
- [Entity / Mention](glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Relationship](glossary.md#concept-relationship) — Explicit, scoped connection among referents.
- [Witness](glossary.md#term-witness) — In the archaeology records, a witness states what a cited artifact demonstrates and where that inference stops.
- [Model status](glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
