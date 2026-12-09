# Semantic viewers and research instruments

**SEM · L2–L5 · AS-IS archaeology and proposed contracts.** Start with the question a researcher can answer and ask what one result row represents. The same Claim can have two participants and two evidence passages. A count of paths, Claims, passages or people can therefore give four different answers. [Historical source index](../../archaeology/academic-codex-sources.md) · [CARDex capability matrix](../../specifications/cardex-workbench.md)

<a id="catalogue"></a>
### Historical research questions and comparison

**Implemented** denotes a traceable source path. **Partial** identifies a missing or mismatched handoff. **Not located** records the limits of this inspection. Scope and source navigation below refer to the particular viewer.

| Instrument and scholarly question | Academic Codex predicates, result and presentation | Mutable counterpart and proposed treatment |
|---|---|---|
| Mention heatmap · Where are the referents of particular source wordings located? | Implemented search, per-result coordinate grouping and weighted map; partial method controls. Optional Section, Agent and wording. Coordinates belong to Agent properties. Result groups link to Text and Agent details. | Document reference list supplies local frequency and highlights. A geographic viewer over verified typed coordinates is proposed. Keep map and source table linked. [HX07](../../archaeology/academic-codex-sources.md#hx07) |
| Timeline · What dated assertions involve this Agent, in which role and according to what source? | Implemented filtered list with dates, roles, Claim type and supporting sentences. Role, Agent and date-component predicates are present. One generic opener and the Section control need qualification. | Canonical Claim/Time/evidence exists; this general research timeline was not located. Offer a projection over qualifying Claims and show what is undated or excluded. [HX08](../../archaeology/academic-codex-sources.md#hx08) |
| Claim map · Which other participants in an Agent's Claims have geographical properties? | Partial. SearchMapAsync returns Claim, ClaimType, optional Time and role-bearing Agents with typed properties. AgentController.Map computes it and returns to Index. A working map presentation on this route was not established. | Keep distinct from geographic Mention search; a future map must name whose place it draws and why. [Graph query](../../../codex.netcore-master/Codex2.Core/Services/Events/ClaimService.cs) |
| Agent / Text graph · Which typed relationships surround an Agent or the material in a Text? | Implemented graph client, selected-identity API, node click expansion and contextual actions. AgentGraph consumes MetaRelations/ManyMetaRelations. Other modules target Text and Mention neighbourhoods. | Flint, Gloss and Scroll cartography cover different local scopes. Preserve progressive expansion and expose edge IDs, direction, omitted frontier and source proof. [HX09](../../archaeology/academic-codex-sources.md#hx09) · [MU A70](../../archaeology/reference-anchors/INDEX.md#a70) |
| Proximity and lexical cloud · Who or what appears near a named referent? | Contextual Agent control changes same-Text, same-sentence or syntactically linked mode. The service counts matches, can constrain by Section and threshold depending on mode. Returned Agent/Total rows feed a word cloud. LexChart instead aggregates lower-cased words along lexical paths. | Reusable query families proposed. Co-occurrence produces discovery evidence; it cannot assert a Relationship. Preserve the selected mode, grain, threshold and source set. [HX10](../../archaeology/academic-codex-sources.md#hx10) |
| Quantitative text chart · In which Documents is this Agent most often mentioned? | Implemented TextChart groups incidences by Text and returns Guid, Date and Total. Date is populated from Text.Name. Chart.js consumes labels and counts. Exact passage navigation from a chart point was not verified. | Counts and summaries exist. A date axis requires actual time evidence. Display titles as categorical labels or verify chronology. [HX10](../../archaeology/academic-codex-sources.md#hx10) |
| Set and datapoint navigators · What observations belong in this collection or a subset, measured where and in what unit? | Implemented set detail, hierarchy traversal, search result clusters and forms. DataPoint has raw string value and citation. A general chart of unit-normalised DataPoints was not located. | MU has typed values, dimensions and membership. Table/detail are appropriate initial projections. Numeric aggregation requires comparable units and traceable observations. [HX05](../../archaeology/academic-codex-sources.md#hx05) |
| Corpus text-block search · Which blocks match wording and also contain a Mention of this Agent? | Implemented scoped Text/Block query with author, optional Section, Agent, whole-word, case and substring options. Separate count and result builders. Returns source context and eligible annotations. | Current lexical retrieval and canonical Entity discovery solve adjacent tasks. Preserve exact constraint intersection and mark coverage/freshness. [HX11](../../archaeology/academic-codex-sources.md#hx11) |
| Corpus POS comparison · Which letters have the largest stored pronoun percentage? | A documented Michelangelo / Letters query and executable parameterised service rank Texts by a stored aggregate. JSON action exists. Dedicated Percentages view was not located under Admin/Views/Text. | Proposed linguistic-comparison view. Show corpus, analysis version, denominator and source before comparing Documents. [HX11](../../archaeology/academic-codex-sources.md#hx11) |
| Token, dependency and semantic inspection · Which grammatical patterns occur in passages mentioning an Agent? | Implemented POS highlighting, selected-tag word frequencies and overlap queries. Dependency traversal is present, while a pipeline that creates dependency trees in this checkout is partly commented. | General standoff and overlapping annotations exist. Automatic parser output should be a separately attributed analysis layer. [Linguistic slice](#language) |
| Trait sentences, linked references and text exploration · Where is another attribution of the same characteristic supported? | TraitSentencesAsync uses a supplied Claim to reach its type and related assertions and source properties. Entity-panel and text-search components expose contextual source reading; exact wiring of every specialised endpoint to a menu was not established. | Preserve assertion, referent, role and source identity through drill-down. Gloss links and source Mention counts have separate scopes. [Text service](../../../codex.netcore-master/Codex2.Core/Services/Texts/TextService.cs) · [Entity panel](../../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/parts/entity-panel.js) |

<a id="queries"></a>
### Three research queries traced from controls to source

**QRY-A · Wording × identity × geography.** In Text/Mentions, the reader enters wording, chooses a Section and optionally an Agent, submits the search and inspects results beside a heatmap. The Knockout client serialises filter state to GET /Admin/Text/SearchMentions. The controller sets Infinite and selects one of three StandoffPropertyService builders by Method. For ordinary wording search the graph path is Text → authored property with bounds → Agent. A Section may restrict the Text. Typed properties on the Agent are optional. The result extracts the original substring using inclusive endpoints, filters exact wording or a like predicate, groups reference payloads, and returns Results, Count, Page and MaxPage. In the lemma branch, a syntax token matching a lemma must lie *inside* the Agent Mention. In the morphology branch the Agent Mention must lie *inside* the matching lexical scope. Reversing that comparison changes the research question. [HX07](../../archaeology/academic-codex-sources.md#hx07)

The browser flattens returned references and Agents, reads latitude from property slot 1 and longitude from slot 0, drops absent pairs and groups equal coordinate strings. Each heatmap weight is the number of flattened pairs in the returned data. The list links to a Text GUID or an Agent GUID. Grouping and distinct operations occur before the map, and the result shape lacks an individually addressable occurrence for every plotted unit. The weight is insufficient proof of a corpus-wide occurrence frequency. Also, the inspected Razor view binds a UseLemma checkbox while the client declares Method and the controller dispatches on Method. The deeper branches are implemented; reachability through this particular checkbox is unverified. These details affect whether a reader can reproduce a finding. [HX07](../../archaeology/academic-codex-sources.md#hx07)

**QRY-B · Dated Claims with passages.** The search-timeline panel binds Agent GUID/role, Claim type, Section and year/month/day. searchClicked serialises its observable filter into GET /Admin/Agent/Timeline. AgentController binds SearchClaimCluster. AgentService.TimelineAsync traverses acted_in_claim, claim_at_time and type_of_claim, then finds all participating Agents and Text → standoff → Claim citations contained in source Blocks. It collects distinct roles and sentence records including TextGuid, SentenceGuid, substring, positions and non-syntax annotations. Numeric role codes are converted for display and records sorted by descending date components. The panel opens a source Text by GUID. Its filter exposes Section, yet the inspected builder applies no Section predicate. A separate timeline-viewer sends id where the builder filters AgentGuid. Exact per-Agent scoping through that shortcut needs verification. Mandatory joins also exclude uncited, untyped or undated statements. A blank timeline cannot establish that the Agent has no Claims. [HX08](../../archaeology/academic-codex-sources.md#hx08)

**QRY-C · Relational versus linguistic proximity.** From a selected Entity reference, the contextual proximity panel requests /Admin/Agent/ProximityChart with the focal GUID and mode. The controller dispatches to three different AgentService methods. In syntactically linked mode, start at the Agent's bounded Mention, find a syntax property within it, traverse zero-or-more subset_of_standoff_property links, find another Agent whose Mention contains the reached token, and exclude the focal Agent. The optional Section and minimum total constrain the result. Aggregate by other Agent and return Agent/Total. The client can show the same rows as a list or weighted cloud. This derived link is sensitive to corpus selection, token boundaries and completeness of dependency edges. The aggregate payload alone cannot return the precise path behind each count. A proposed detail query should supply matching occurrences and analysis provenance. [HX10](../../archaeology/academic-codex-sources.md#hx10)

**An actual corpus example.** The source comment for PercentagesAsync names the Section **Michelangelo / Letters** and the exact property type **syntax/aggregate/tag-pron**. The implemented method parameterises the section GUID and type, extracts an integer from the first stored attribute, returns Text name, GUID and percentage and sorts descending. It ranks precomputed values. It does not tokenise the letters or recompute a denominator during this query. Corpus membership, availability of aggregates and comparability of analyses require independent verification. No numeric research result was inferred. [HX11](../../archaeology/academic-codex-sources.md#hx11)

**AS-IS sequence for QRY-A.**

```mermaid
sequenceDiagram
 actor R as Researcher
 participant V as Mentions view
 participant C as Text controller
 participant S as Standoff service
 participant G as Graph
 R->>V: Choose wording, Section and optional Agent
 V->>C: Submit current filter
 C->>S: Select wording, lemma or morphology strategy
 S->>G: Match bounds, identity and optional typed properties
 G-->>V: Grouped wording and references via service and controller
 V->>V: Group returned coordinate pairs by location
 R->>V: Follow Text or Agent identity from result list
```

**Source-derived UX reconstructions.** Region placement is schematic. The underlying controls, result payloads and return actions are attested by the linked sources.

```text
MENTIONS / GEOGRAPHY                       TIMELINE
┌─────────────────────────────────┐       ┌──────────────────────────────┐
│ wording [ ] exact □ Agent [..]  │       │ Agent / role / Claim type    │
│ Section [ ]   page / order      │       │ Section / year / month / day│
├────────────────┬────────────────┤       ├──────────────────────────────┤
│ wording groups │ weighted map   │       │ dated assertion + roles      │
│ Text → source  │ returned pairs │       │ source sentence → open Text  │
│ Agent → detail │ no exact span  │       │ next dated assertion         │
└────────────────┴────────────────┘       └──────────────────────────────┘

GRAPH / PROXIMITY                          SYNTAX VISUALISER
┌─────────────────────────────────┐       ┌──────────────────────────────┐
│ selected Agent / scope / mode   │       │ POS tags  □ noun  □ pronoun │
│ node → neighbours / next query  │       │ selected colours → source   │
│ relation label / context action │       │ selected words → count cloud│
└─────────────────────────────────┘       └──────────────────────────────┘
```

<a id="language"></a>
### Linguistic and semantic annotations over the same wording

**Observed import and analysis boundary.** TextController.GetSyntaxAnnotations accepts text and language. GenerateSyntax separately requests syntax, sentiment and sentence containers for an existing Text. TextService.GetSyntaxAsync calls a configured external /api/syntax/PostGenerate route. The generation path purges the previous syntax layer, reads the source text, obtains properties and writes fresh identified standoff nodes and text_has_standoff_property edges. The bundled Node service implements /analyze for named-entity analysis. Its presence is insufficient evidence that it supplies the syntax endpoint. Older methods for token head indices, dependency edges, lexical scopes and percentages are present in commented code. Queries consuming those structures demonstrate a reader contract, not that this active generator populated them. [HX12](../../archaeology/academic-codex-sources.md#hx12)

**Observed inspection.** syntax/part-of-speech properties carry ranges and attributes such as tag, lemma, token ID and language. SyntaxVisualiser selects properties in the current editor, lists distinct tags with colours and toggles highlights for matching properties. Selected property words are counted into a new cloud. The syntax tag module defines specialised rendering/attributes, including SVG for particular annotation types. Over the same text, a semantic Mention identifies an Agent and can overlap several tokens. AgentService's overlapping-POS and dependency-based query paths use bounds, source text and semantic identity. A surface highlight alone cannot express a directed head/dependent relation. [HX13](../../archaeology/academic-codex-sources.md#hx13) · [HX10](../../archaeology/academic-codex-sources.md#hx10)

**Proposed boundary.** General standoff owns typed ranges, coordinate conversion, stable source proof, independent visibility, overlap and occurrence-local decorations. Linguistic tooling owns tokenisation and language/profile, token/head IDs, dependency type, POS taxonomy, diagnostics and aggregation. Persist the source revision, coordinate convention, generator/model and version where available, language and human review state. If a new run fails, retain the old result as stale until the replacement is accepted. A token split or edited source may invalidate a dependency even where its endpoint offsets can still be rebased. A human can cite an analysis as evidence or accept a proposed binding through a local semantic operation. Neither action is implied by rendering a prediction. [Editor leads](../../archaeology/academic-speedy.md)

<a id="projection"></a>
### Query, result and projection contracts

**TO-BE formal roles, L3–L5.** The current ground for reuse is that the same input can feed a table, cloud or graph, and that a query can outlive a particular window. Promote a named query to a resource when a researcher needs to rerun, cite, share or embed it. An ad hoc filter can stay with its view.

| Role | Identity, authority and lifecycle | Contract and failure witness |
|---|---|---|
| SQUERY · reusable semantic query | Optional authored identity, name, scope, parameter definitions, required capabilities and revision. Record creator and derivation. | Validate parameters and permissions; revising a definition preserves lineage. A shared definition can be rebound to a compatible corpus only through explicit choices. |
| SRESULT · semantic result | One evaluation with bound values, source versions, evaluation time, grain, coverage and proof. An immutable captured result may acquire a durable identity. | Re-execute to obtain a new evaluation. Keep older snapshots attributable. Missing coverage is distinguishable from a verified empty answer. |
| SPROJECTION · result projection | Maps columns, roles and evidence to marks, rows or text. Presentation selections and viewport belong to the occurrence. | Declare required fields and unit. Changing layout changes neither the result nor the assertions. Missing coordinates preclude only the affected geographical marks. |
| SVIEWER · semantic viewer | Hosted capability with a scoped result lease and selection model. Its owner releases subscriptions and outstanding work. | Select or expand reveals underlying IDs and can issue a bounded follow-up query. Only an explicit semantic operation may change authored records. |

```mermaid
classDiagram
 class SQUERY
 class SRESULT
 class SPROJECTION
 class SVIEWER
 SQUERY "1" --> "0..*" SRESULT : evaluated with scope and parameters
 SRESULT "1" --> "0..*" SPROJECTION : rendered as
 SVIEWER ..> SPROJECTION : admits compatible shape
```

| Projection | Required information and meaningful selection |
|---|---|
| Temporal | Attested date/interval or literal uncertainty, Claim ID and source. Show omitted dates; selecting an entry reveals roles and passages. |
| Geographical | Typed latitude/longitude, coordinate reference, source of location, weight unit and coverage. Select a cluster to inspect contributing records. |
| Quantitative | Typed values, compatible units, grouping grain, denominator where applicable and original observations. Mark incompatible quantities. |
| Tabular | Stable row identity or explicit group key, sort/filter schema, completeness and paging. Keep the source available when reordering. |
| Graph | Separate node and edge identities, roles, direction, multiplicity and expansion boundary. Preserve homonyms, parallel edges and competing Claims. |
| Textual / source evidence | Wording, resource/Block, range unit and version proof. Reveal an exact current passage only after validation; stale material stays inspectable. |

CARDex can own query composition and comparison. A Dossier can curate a captured result with its question, caveats and evidence. A Document or Scroll composition can host a compatible viewer Block or a stable reference. Dialectic may request a bounded excerpt for inquiry with the appropriate read/disclosure authority. A specialised application is justified by a distinct analytical workflow. Live views re-evaluate only when relevant data changes and while visible or explicitly scheduled. Snapshots preserve the original result after a query or corpus changes. Export can share the definition, bound parameters, result or a deliberate combination; declare omissions and dependencies. Saved-query administration, versioned sharing and arbitrary host embedding are proposed capabilities. The historical evidence establishes reusable *code paths* and transient filters. [Workbench contracts](../../specifications/cardex-workbench.md) · [Exchange](../../specifications/workspace-exchange.md)

The [Dossier instrument investigation](../dossier/instruments.md) extends these contracts to a serialisable MutaQL definition, bound evaluation, multiple compatible viewers and an attributable capture. [Diary example](../dossier/compositions.md#diary)

## Glossary

- [Claim / Claim Qualifier](../../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Entity / Mention](../../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Edge / Layer](../../ontology/glossary.md#concept-edge) — A material edge is a side available for attachment.
- [Standoff](../../ontology/glossary.md#term-standoff) — Storing an annotation separately from its source text and tying it to a range or point.
- [Projection](../../ontology/glossary.md#concept-projection) — A representation derived from a specified source for a view or other consumer. A saved fact projection also records the evidence behind the derivation.
- [Capability / permission](../../ontology/glossary.md#concept-capability) — A capability makes an operation available for a target. Permission determines whether the current caller may invoke it.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
