# Phase III-B report · Academic Codex archaeology

**Submitted for human architectural review.** Academic Codex let a researcher move between a passage, an identified referent, an attributed assertion and a question about a corpus. The most consequential capability to recover is the ability to inspect *why* a search, timeline or map includes a particular result. A geographical weight can count returned reference pairs, a timeline can exclude assertions missing a citation, and a dependency search can fail to find a neighbour because its analysis layer is incomplete. Those conditions belong beside the answer. [Research instrument catalogue](../../atlas/knowledge/research-instruments.md#catalogue)

| Principal deliverable | What to review |
|---|---|
| [Academic Codex inventory and cross-repository witnesses](../../archaeology/academic-codex-sources.md) | HX01–HX14 and W23–W36 connect academic source files, query builders and clients to Mutable counterparts. |
| [Historical administration atlas and semantic correspondences](../../archaeology/academic-admin-slices.md) | Four investigations follow forms, client state, writers, graph operations and the next user action. Three source-derived screen reconstructions show where these actions took place. |
| [Semantic Viewers and Research Instruments](../../atlas/knowledge/research-instruments.md) | Eleven instrument families, three query traces, a documented corpus query, source-derived UX diagrams and proposed query/result contracts. |
| [CARDex capability matrix and workbench](../../specifications/cardex-workbench.md) | Historical and current coverage side by side, proposed interactions, owner boundaries and cross-interface responsibilities. |
| [Speedy inventory](../../archaeology/academic-speedy.md) | Identical archived editor copies, character spans, boundary updates, selection, geometry and SVG leads for Phase V. |
| [Maturity ledger](../entity-coverage.md#academic) and [questions Q29–Q34](../open-questions.md#q29) | What source establishes, what is proposed, and what requires an architectural decision. |

### Administration, semantic expressiveness and provenance

The historical Claim interface could edit one participation by its own relation identity. The Trait composer separately captured the subject, the characteristic, the person to whom the attribution was ascribed and Time. Vocabulary traversal let a researcher search a broader characteristic while retaining the narrower classification actually selected. These details matter when two witnesses describe the same person differently. An aggregate form is weaker evidence of authoring capability than a traced write. The inspected Claim graph writer handles fewer fields than its view presents. [Claim and Trait traces](../../archaeology/academic-admin-slices.md) · [HX01–02](../../archaeology/academic-codex-sources.md#hx01)

Mutable's identified participant and qualifier children, typed observation values, revision checks and passage proofs provide a stronger basis for some operations. Academic Codex supplies evidence for temporal or attributed relationships, Claim sequencing, hierarchy-aware retrieval and raw observation citations. A historical migration describes turning a MetaRelation into a RelationshipStatement and translating the two positions into roles. Whether a particular corpus went through that migration remains unknown. Preserve original incidence, role, attribution and time before deciding that an edge and a Claim express the same thing. The source also distinguishes Statement, Claim, Property and standoff property. Similar names do not establish interchangeable semantics. [Historical ontology comparison](../../archaeology/academic-admin-slices.md) · [Current semantic passports](../../ontology/semantic-knowledge.md)

### Historical semantic viewers and significant research queries

| Researcher's question | What the traced path actually answers |
|---|---|
| Where are the referents of these words located? | Mention search joins wording, optional corpus Section and Agent identity to properties of the referent. The client groups returned coordinate pairs. Event location, unique people and total mentions are three different possible readings of a mark. |
| What dated Claims involve this Agent in this role? | The timeline requires type, time, participants and source evidence within a Block. It can return sentence offsets while its click opens the Text by identity. The inspected builder does not apply the visible Section filter. |
| Who appears syntactically near an Agent? | The proximity path joins a bounded semantic Mention, a token or linguistic scope, dependency edges and a second Mention. It counts other Agents. Same-sentence and same-Text modes answer broader questions. |
| Which of Michelangelo's letters have the highest stored pronoun percentage? | The documented query for *Michelangelo / Letters* selects a stored POS aggregate and sorts Texts by its percentage. It supplies an actual corpus and question. No source data or numerical result was available for validation here. |

The archive also contains expandable Agent and Text graphs, corpus block search, trait-sentence discovery, DataSet/DataPoint navigation, a text incidence chart and a POS inspector with a word cloud. A separate Claim-map action computes a result and redirects to the Agent index. Its implementation status differs from the Mention heatmap. [Queries and source-derived viewer anatomy](../../atlas/knowledge/research-instruments.md#queries) · [Source groups HX07–HX13](../../archaeology/academic-codex-sources.md#hx07)

### Recovered scholarly workflows

A scholar reading a letter could choose the wording of a Mention, inspect its referent, narrow a corpus search and see how returned references distribute geographically. The table offered a way back to a Text or Agent. A scholar investigating an attribution could choose a subject and speaker, search a classified vocabulary, then look for dated and sourced Claims about that subject. An observation-centred investigation began with a DataSet and its subsets, then inspected points, citations and dimensions. In each workflow the question changes when the researcher moves between an authored assertion, a textual incidence and an aggregate. Preserve the selected identity, question and path back to evidence at each transition. [Administration workflows](../../archaeology/academic-admin-slices.md) · [Viewer traces](../../atlas/knowledge/research-instruments.md#queries)

### Linguistic and semantic annotation experiments

The archive preserves both active and experimental pathways. Active service code requests external syntax annotations, replaces prior syntax properties, and writes source-linked ranges. The POS inspector highlights selected tags and counts words in a cloud. Readers traverse dependencies or intersect linguistic ranges with semantic Mentions. Portions of the older token/dependency generation path are commented out, and the bundled named-entity service exposes a different endpoint. A specialised query's existence establishes its input contract while leaving actual analysis coverage open. For reconstruction, record analysis source, language, version and range convention and preserve a route for a human to accept, contest or supersede an interpretation. [Linguistic investigation](../../atlas/knowledge/research-instruments.md#language)

### Reusable research mechanisms and implications for CARDex

The same result can admit several views where it supplies the required fields. A table may accept an identified Claim with no date, a timeline needs interpretable time, and a map needs a typed location with stated meaning. A query definition, one execution with bound parameters, a captured answer, and a viewer selection have different lifetimes. The proposed model allows a scholar to save, name, change, rerun or share a question and to retain an immutable, attributable result when needed. It leaves query syntax and physical execution open. Reconsider historic positional coordinate extraction, display-name graph keys and unqualified counts. Keep contextual pickers, independent role editing, progressive disclosure and the ability to drill into an answer. [Query, result and viewer definitions](../../atlas/knowledge/research-instruments.md#projection)

CARDex should expose persistent record browsing, detailed semantic authoring, comparison, provenance and deliberate bulk review. Editing a role from Pivot and editing it from CARDex should validate the same identified child and affected Claim. The workbench proposal includes a conflict path that preserves the researcher's staged edit, and a reconciliation path that can retain both candidates when identity is uncertain. A write to the graph and a rebind in an open Document retain distinct authority and durability. [CARDex capability matrix and UX anatomy](../../specifications/cardex-workbench.md#matrix) · [Interaction and recovery](../../specifications/cardex-workbench.md#workbench)

### Implications for Dossier, Scroll and Documents

A proposed Dossier curates the scholar's selection, order and commentary. It can cite an evolving question or preserve the evaluated answer, scope and evidence from a particular investigation. Reopening that Dossier after a corpus change should reveal which version the scholar used. A compatible viewer Block could also appear in a Document or Scroll, with its own local selection and lifetime. Dialectic may consume a bounded excerpt under the relevant authority. General Dossier membership, portable query execution and reliable offline reconstruction remain open. [Projection and hosting](../../atlas/knowledge/research-instruments.md#projection) · [Exchange boundaries](../../specifications/workspace-exchange.md)

### Implications for Phase V

The academic Speedy editor and Mutable's archived original have identical file hashes. Its spans carry adjacency and Property endpoint information; its frame-based geometry path keeps previous measurements and filters redraws. The same code still enumerates cells and properties in particular paths, while an SVG helper can independently read layout. This makes it a precise comparison point for testing how much work an edit performs. The Phase V inventory identifies candidate sources and cases covering overlapping semantic/linguistic ranges and multiple occurrences. Detailed investigation remains with the existing Phase V review gate. [Editor inventory and source ranges](../../archaeology/academic-speedy.md) · [Programme](../investigation-programme.md)

### Evidence, limitations and decisions

All work used static source. AC identifies the supplied ZIP extract without a Git revision. MU identifies the current comparison baseline, with earlier A-series anchors retaining the revisions recorded in their own catalogue. File fingerprints and source locations allow local reinspection. Historical screen diagrams reconstruct controls and navigation from source. Deployed behaviour, actual corpus coverage, numeric results, external-provider behaviour and performance remain unverified. No dependencies, migration or running application were needed. Both source implementations remain untouched. [Origin and witness conventions](../../archaeology/academic-codex-sources.md) · [Supplementary directive](../../constitution/phase-iiib-directive.md) · [Viewer addendum](../../constitution/phase-iiib-viewers-addendum.md)

The review decisions concern when to reify a relationship, what makes a captured answer citable, how a visual mark discloses its unit and source, who can approve a multi-owner reconciliation, and how generated linguistic evidence survives a changed analysis. The hosting decision is whether a particular use needs a live result, durable snapshot or both. These decisions determine which operations and evidence the future workbench must preserve. [Six decision cases](../open-questions.md#q29)

**Documentation checks.** All 67 entries in the AC source catalogue matched their local file, line location, symbol or file entry, and recorded digest. The two archived directives matched the supplied files byte for byte. All 71 Markdown documents were reachable from the project README, all 2,322 local links and their Markdown targets resolved, and all 85 Mermaid diagrams rendered. These checks cover the documentation and its references.

## Glossary

- [Trait](../../ontology/glossary.md#concept-trait) — CARDex counts distinct participated Claims whose typename is Trait.
- [Capability](../../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
- [Claim / Claim Qualifier](../../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Dossier](../../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Edge / Layer](../../ontology/glossary.md#concept-edge) — A material edge is a side available for attachment.
- [Entity / Mention](../../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
