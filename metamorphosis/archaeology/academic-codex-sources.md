# Two-repository source inventory and Architectural Witnesses

**AS-IS · Phase III-B.** AC denotes the locally extracted academic Codex tree at `codex.netcore-master/`. It has no nested Git metadata and is ignored by the enclosing Mutable checkout. Its upstream commit and deployed database version could not be established. MU denotes Mutable revision `18ec3c7ed7102a6d364070dcb5a1fb783eb2f405`. Locations are one-based in the supplied AC file. Ranges mark a relevant method body or excerpt. A single line identifies the entry point for the named symbol or file. Each AC file carries the first 12 hexadecimal digits of its SHA-256 digest to distinguish this snapshot from other copies. Links require the local extract in its supplied position. Existing A and W identifiers retain their original repositories and baselines.

| Area in AC | What it establishes | Limit |
|---|---|---|
| Codex2.Web/Areas/Admin | MVC controllers, models and Razor detail, search, graph-edit and relation-edit forms for Agents, Claims, Concepts, DataSets, DataPoints, properties, Statements, Texts, Time, sections and user administration | A form or a visible field cannot prove a write. Compare controller mapping and service branching. |
| Codex2.Web/wwwroot | Knockout/RequireJS client modules, static dialog templates, contextual inspectors, charts, graph and editor surfaces | Several generations and copies coexist. Follow the issuing module, request parameters and response consumer. |
| Codex2.Core | Typed graph nodes, relation vectors, service-specific Cypher builders and result clusters. Events/ contains the Claim service. | Node labels and graph edges do not determine a future canonical ontology. |
| Neo4jClient.Vector | Typed graph persistence, endpoint lookup, relation writes, transaction scopes and paging | A query generated at runtime is documented by its builder and clause semantics. No database was queried. |
| migrations/, nlp/ | Historical graph transformation scripts and separate analysis service source | A script records an available transformation. A deployed migration or external provider response needs separate evidence. |
| MU | Current Entity/semantic services, SQLite migrations, CARDex, Pivot, Gloss, cartography, retrieval and Ink evidence from Phases III–IV | A service operation, an implemented screen action and a proposed handoff are distinguished throughout. |

The entries below act as a reverse index: follow an AC file to its proposition, owning investigation and current MU witness. Conversely the studies and comparison matrix lead back to these entries. Status **observed** means visible in static source. **Inferred** means a scholarly purpose inferred from controls and data flow. **Historical intent** covers design/migration text. **Proposed** identifies a reconstruction choice.

<a id="hx01"></a>
### HX01 · Claim form and typed vectors

<a id="w23"></a>
**W23 · implementation / consumer witness.** Form selects a role and endpoints; the graph-save method writes a subset of its displayed model. Review actual writer coverage. [Investigation](academic-admin-slices.md) · [MU A57](reference-anchors/INDEX.md#a57)

- AC · [Codex2.Web/Areas/Admin/Views/Claim/EditGraph.cshtml](../../codex.netcore-master/Codex2.Web/Areas/Admin/Views/Claim/EditGraph.cshtml) · line 27 · BeginForm · `7426bf34837a`
- AC · [Codex2.Web/Areas/Admin/Models/Claims/ClaimModel.cs](../../codex.netcore-master/Codex2.Web/Areas/Admin/Models/Claims/ClaimModel.cs) · line 19 · class ClaimGraphModel · `494f035586c5`
- AC · [Codex2.Web/Areas/Admin/Controllers/ClaimController.cs](../../codex.netcore-master/Codex2.Web/Areas/Admin/Controllers/ClaimController.cs) · line 383 · EditGraph(ClaimGraphModel · `26485ea78e81`
- AC · [Codex2.Core/Nodes/Claim.cs](../../codex.netcore-master/Codex2.Core/Nodes/Claim.cs) · line 29 · class ClaimGraph · `2a5923ad5ce5`
- AC · [Codex2.Core/Services/Events/ClaimService.cs](../../codex.netcore-master/Codex2.Core/Services/Events/ClaimService.cs) · lines 294–348 · Task<Result> SaveOrUpdateGraphAsync(ClaimGraph data) · `4469931229f0`
- AC · [Neo4jClient.Vector/Services/Service.cs](../../codex.netcore-master/Neo4jClient.Vector/Services/Service.cs) · line 80 · protected async Task<Result> SaveVectorAsync · `ae3b7d67587d`

<a id="hx02"></a>
### HX02 · Trait attribution and vocabulary

<a id="w24"></a>
**W24 · implementation / consumer witness.** Typed assertion, explicit speaker and classified characteristic are recoverable. Descendant lookup does not entail inheritance. [Investigation](academic-admin-slices.md) · [MU A59](reference-anchors/INDEX.md#a59)

- AC · [Codex2.Web/wwwroot/Static/Templates/Trait/SearchModal.html](../../codex.netcore-master/Codex2.Web/wwwroot/Static/Templates/Trait/SearchModal.html) · line 1 · file entry · `44f0480f1a9c`
- AC · [Codex2.Web/wwwroot/Scripts/app/parts/trait-add.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/parts/trait-add.js) · line 322 · /Admin/Claim/QuickAddTrait · `9c15e882cf75`
- AC · [Codex2.Web/Areas/Admin/Controllers/ClaimController.cs](../../codex.netcore-master/Codex2.Web/Areas/Admin/Controllers/ClaimController.cs) · line 539 · async Task<Result> SaveOrUpdateAsync(QuickAddTraitModel · `26485ea78e81`
- AC · [Codex2.Web/wwwroot/Scripts/app/parts/trait-concept-search.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/parts/trait-concept-search.js) · line 17 · ChildrenOf · `3a632b19d1db`
- AC · [Codex2.Core/Services/Concepts/ConceptService.cs](../../codex.netcore-master/Codex2.Core/Services/Concepts/ConceptService.cs) · line 135 · query.ChildrenOfCode · `69fc90278e9e`

<a id="hx03"></a>
### HX03 · MetaRelation and conversion

<a id="w25"></a>
**W25 · implementation / consumer witness.** Dominance, type, time and assertion reification are separate concerns. Migration text records intent; application to any vault is unknown. [Investigation](academic-admin-slices.md) · [MU A59](reference-anchors/INDEX.md#a59)

- AC · [Codex2.Web/wwwroot/Scripts/app/parts/meta-relation-add.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/parts/meta-relation-add.js) · line 257 · /Admin/MetaRelation/QuickAdd · `a2e1888737c8`
- AC · [Codex2.Web/Areas/Admin/Controllers/MetaRelationController.cs](../../codex.netcore-master/Codex2.Web/Areas/Admin/Controllers/MetaRelationController.cs) · line 158 · QuickAdd( · `8b52cec753f4`
- AC · [Codex2.Core/Services/MetaRelations/MetaRelationService.cs](../../codex.netcore-master/Codex2.Core/Services/MetaRelations/MetaRelationService.cs) · line 155 · public async Task<Result> SaveOrUpdateGraphAsync · `54e35ad4d7dd`
- AC · [migrations/003. Converting meta-relations into relation statements.txt](../../codex.netcore-master/migrations/003.%20Converting%20meta-relations%20into%20relation%20statements.txt) · line 1 · // Converting · `243d32f1687a`
- AC · [migrations/004. Add [is_meta_related_to].txt](../../codex.netcore-master/migrations/004.%20Add%20%5Bis_meta_related_to%5D.txt) · line 1 · file entry · `dc6c1986563a`

<a id="hx04"></a>
### HX04 · Agent identity, curation and transfer

<a id="w26"></a>
**W26 · implementation / consumer witness.** Administrative transfer returns per-family results. Investigate missing families, reversibility and rights before calling it equivalence. [Investigation](academic-admin-slices.md) · [MU A56](reference-anchors/INDEX.md#a56)

- AC · [Codex2.Web/Areas/Admin/Views/Agent/Index.cshtml](../../codex.netcore-master/Codex2.Web/Areas/Admin/Views/Agent/Index.cshtml) · line 1 · file entry · `5f74e42e61de`
- AC · [Codex2.Web/Areas/Admin/Controllers/AgentController.cs](../../codex.netcore-master/Codex2.Web/Areas/Admin/Controllers/AgentController.cs) · line 525 · Transfer(Guid from, Guid to) · `4bb7bc28a575`
- AC · [Codex2.Core/Services/Agents/AgentService.cs](../../codex.netcore-master/Codex2.Core/Services/Agents/AgentService.cs) · line 1760 · async Task<Result<int>> TransferAsync · `c88aaccbfdf5`
- AC · [Codex2.Web/wwwroot/Scripts/app/parts/agent-search.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/parts/agent-search.js) · line 1 · file entry · `00f05d7f9cbd`

<a id="hx05"></a>
### HX05 · Set membership and observations

<a id="w27"></a>
**W27 · implementation / consumer witness.** Set descendants, authored observation, unit and place can be queried together. No proof of automatic unit conversion. [Investigation](academic-admin-slices.md) · [MU A57](reference-anchors/INDEX.md#a57)

- AC · [Codex2.Web/Areas/Admin/Views/DataSet/Index.cshtml](../../codex.netcore-master/Codex2.Web/Areas/Admin/Views/DataSet/Index.cshtml) · line 104 · Add Data Point · `32eb66b2cfb9`
- AC · [Codex2.Web/wwwroot/Static/Templates/DataPoint/SearchModal.html](../../codex.netcore-master/Codex2.Web/wwwroot/Static/Templates/DataPoint/SearchModal.html) · line 1 · file entry · `c131e6d28a98`
- AC · [Codex2.Web/wwwroot/Scripts/app/parts/data-point-add.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/parts/data-point-add.js) · line 213 · /Admin/DataPoint/QuickAdd · `705b0847ee9f`
- AC · [Codex2.Web/Areas/Admin/Controllers/DataPointController.cs](../../codex.netcore-master/Codex2.Web/Areas/Admin/Controllers/DataPointController.cs) · line 197 · QuickAdd(QuickAddModel · `95d876854c16`
- AC · [Codex2.Core/Nodes/DataPoint.cs](../../codex.netcore-master/Codex2.Core/Nodes/DataPoint.cs) · line 22 · class DataPointCluster · `b8d110a3c755`
- AC · [Codex2.Core/Services/DataPoints/DataPointService.cs](../../codex.netcore-master/Codex2.Core/Services/DataPoints/DataPointService.cs) · line 275 · public async Task<SearchDataPointCluster> SearchAsync · `fc8cceeb2b51`

<a id="hx06"></a>
### HX06 · Classification, time and evidence

<a id="w28"></a>
**W28 · implementation / consumer witness.** Typed hierarchy, calendar vocabulary and source incidences demonstrate distinct scholarly operations. A historical Statement also has its own admin area. [Investigation](academic-admin-slices.md) · [MU A58](reference-anchors/INDEX.md#a58)

- AC · [Codex2.Web/Areas/Admin/Views/Concept/EditKindOf.cshtml](../../codex.netcore-master/Codex2.Web/Areas/Admin/Views/Concept/EditKindOf.cshtml) · line 1 · file entry · `3fd745906f75`
- AC · [Codex2.Core/Services/Concepts/ConceptService.cs](../../codex.netcore-master/Codex2.Core/Services/Concepts/ConceptService.cs) · line 135 · query.ChildrenOfCode · `69fc90278e9e`
- AC · [Codex2.Core/Nodes/Time.cs](../../codex.netcore-master/Codex2.Core/Nodes/Time.cs) · line 40 · enum Around · `9f02f380ad71`
- AC · [Codex2.Core/Relationships/StandoffPropertyRefersToClaim.cs](../../codex.netcore-master/Codex2.Core/Relationships/StandoffPropertyRefersToClaim.cs) · line 9 · class  · `04bbd63267f0`
- AC · [Codex2.Web/Areas/Admin/Views/Statement/Index.cshtml](../../codex.netcore-master/Codex2.Web/Areas/Admin/Views/Statement/Index.cshtml) · line 1 · file entry · `c0a38d7410b0`

<a id="hx07"></a>
### HX07 · Mention map controls and result

<a id="w29"></a>
**W29 · implementation / consumer witness.** Geographical weights aggregate returned references with positional property assumptions. Inspect grain and coordinate roles. [Investigation](../atlas/knowledge/research-instruments.md) · [MU A63](reference-anchors/INDEX.md#a63)

- AC · [Codex2.Web/Areas/Admin/Views/Text/Mentions.cshtml](../../codex.netcore-master/Codex2.Web/Areas/Admin/Views/Text/Mentions.cshtml) · line 91 · id="map" · `44ae8ad165b3`
- AC · [Codex2.Web/wwwroot/Scripts/app/modals/search-mentions.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/modals/search-mentions.js) · line 192 · Modal.prototype.setMap · `12268b1d3312`
- AC · [Codex2.Web/Areas/Admin/Controllers/TextController.cs](../../codex.netcore-master/Codex2.Web/Areas/Admin/Controllers/TextController.cs) · line 457 · SearchMentions(SearchMentions · `1aebff231e05`
- AC · [Codex2.Core/Services/StandoffProperties/StandoffPropertyService.cs](../../codex.netcore-master/Codex2.Core/Services/StandoffProperties/StandoffPropertyService.cs) · lines 400–443 · public async Task<SearchMentions> SearchMentionsAsync · `78a90f76d0c2`

<a id="hx08"></a>
### HX08 · Timeline and source return

<a id="w30"></a>
**W30 · implementation / consumer witness.** Source-linked dated assertions are the result grain. Verify that displayed filters match predicates. [Investigation](../atlas/knowledge/research-instruments.md) · [MU A58](reference-anchors/INDEX.md#a58)

- AC · [Codex2.Web/wwwroot/Static/Templates/Agent/search-timeline-panel.html](../../codex.netcore-master/Codex2.Web/wwwroot/Static/Templates/Agent/search-timeline-panel.html) · line 1 · file entry · `d8f35f90d47b`
- AC · [Codex2.Web/wwwroot/Scripts/app/parts/search-timeline.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/parts/search-timeline.js) · line 238 · "/Admin/Agent/Timeline" · `f0f010ea9227`
- AC · [Codex2.Web/wwwroot/Scripts/app/components/timeline-viewer.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/components/timeline-viewer.js) · line 79 · "/Admin/Agent/Timeline" · `83a288c82862`
- AC · [Codex2.Web/Areas/Admin/Controllers/AgentController.cs](../../codex.netcore-master/Codex2.Web/Areas/Admin/Controllers/AgentController.cs) · line 516 · Timeline(Core. · `4bb7bc28a575`
- AC · [Codex2.Core/Services/Agents/AgentService.cs](../../codex.netcore-master/Codex2.Core/Services/Agents/AgentService.cs) · lines 1196–1236 · public async Task<IEnumerable<SentencesWithClaim>> TimelineAsync · `c88aaccbfdf5`

<a id="hx09"></a>
### HX09 · Neighbourhood and graph expansion

<a id="w31"></a>
**W31 · implementation / consumer witness.** Click-to-expand is useful. Display-name keys can collapse homonyms or parallel authored edges. [Investigation](../atlas/knowledge/research-instruments.md) · [MU A70](reference-anchors/INDEX.md#a70)

- AC · [Codex2.Web/wwwroot/Scripts/app/parts/agent-graph-cyto.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/parts/agent-graph-cyto.js) · line 104 · sourceName + "_" · `3c5612e1e7ca`
- AC · [Codex2.Web/wwwroot/Scripts/app/components/text-graph-viewer.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/components/text-graph-viewer.js) · line 1 · file entry · `eb046f22478d`
- AC · [Codex2.Web/wwwroot/Scripts/app/parts/text-graph-cyto.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/parts/text-graph-cyto.js) · line 1 · file entry · `9ed291e16302`
- AC · [Codex2.Web/Areas/Admin/Controllers/AgentController.cs](../../codex.netcore-master/Codex2.Web/Areas/Admin/Controllers/AgentController.cs) · line 508 · ManyMetaRelations(string · `4bb7bc28a575`
- AC · [Codex2.Core/Services/Agents/AgentService.cs](../../codex.netcore-master/Codex2.Core/Services/Agents/AgentService.cs) · line 34 · MetaRelationsAsync(AgentMetaRelationArgs · `c88aaccbfdf5`

<a id="hx10"></a>
### HX10 · Contextual charts and proximity

<a id="w32"></a>
**W32 · implementation / consumer witness.** A sentence co-occurrence, dependency path and curated relation answer different questions. Chart of document totals uses a name as date label. [Investigation](../atlas/knowledge/research-instruments.md) · [MU A70](reference-anchors/INDEX.md#a70)

- AC · [Codex2.Web/wwwroot/Scripts/app/tags/semantic.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/tags/semantic.js) · line 1200 · "/Admin/Agent/ProximityChart" · `5d459324b878`
- AC · [Codex2.Web/wwwroot/Static/Templates/Agent/proximity-panel.html](../../codex.netcore-master/Codex2.Web/wwwroot/Static/Templates/Agent/proximity-panel.html) · line 1 · file entry · `99653a38644d`
- AC · [Codex2.Web/Areas/Admin/Controllers/AgentController.cs](../../codex.netcore-master/Codex2.Web/Areas/Admin/Controllers/AgentController.cs) · line 556 · ProximityChart(ProximityChartArgs · `4bb7bc28a575`
- AC · [Codex2.Core/Services/Agents/AgentService.cs](../../codex.netcore-master/Codex2.Core/Services/Agents/AgentService.cs) · lines 1140–1154 · public async Task<IEnumerable<AgentProximityChartItem>> SyntacticallyLinkedAgentsChartAsync · `c88aaccbfdf5`

<a id="hx11"></a>
### HX11 · Corpus and passage search

<a id="w33"></a>
**W33 · implementation / consumer witness.** Text search intersects section, wording and a bound Agent. A separate worked corpus query ranks stored pronoun percentages. [Investigation](../atlas/knowledge/research-instruments.md) · [MU A68](reference-anchors/INDEX.md#a68)

- AC · [Codex2.Web/wwwroot/Scripts/app/parts/search-text-blocks2.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/parts/search-text-blocks2.js) · line 592 · /Admin/Text/SearchTextBlocks · `764151b8f8ab`
- AC · [Codex2.Web/Areas/Admin/Controllers/TextController.cs](../../codex.netcore-master/Codex2.Web/Areas/Admin/Controllers/TextController.cs) · line 137 · SearchTextBlocks( · `1aebff231e05`
- AC · [Codex2.Core/Services/Texts/TextService.cs](../../codex.netcore-master/Codex2.Core/Services/Texts/TextService.cs) · line 665 · public async Task<SearchTextBlocks> SearchTextBlocksAsync · `58851d1f900f`
- AC · [Codex2.Core/Services/Texts/TextService.cs](../../codex.netcore-master/Codex2.Core/Services/Texts/TextService.cs) · lines 2217–2235 · Name: 'Michelangelo / Letters' · `58851d1f900f`

<a id="hx12"></a>
### HX12 · Automated linguistic layer

<a id="w34"></a>
**W34 · implementation / consumer witness.** Separate active external analysis calls and persisted ranges from commented dependency generation and the bundled named-entity endpoint. [Investigation](../atlas/knowledge/research-instruments.md#language) · [MU A67](reference-anchors/INDEX.md#a67)

- AC · [Codex2.Web/Areas/Admin/Controllers/TextController.cs](../../codex.netcore-master/Codex2.Web/Areas/Admin/Controllers/TextController.cs) · line 545 · GenerateSyntax(Guid · `1aebff231e05`
- AC · [Codex2.Core/Services/Texts/TextService.cs](../../codex.netcore-master/Codex2.Core/Services/Texts/TextService.cs) · lines 1046–1060 · public async Task<List<SyntaxStandoffProperty>> GenerateSyntaxFromWebAPIAsync · `58851d1f900f`
- AC · [Codex2.Core/Services/Texts/TextService.cs](../../codex.netcore-master/Codex2.Core/Services/Texts/TextService.cs) · line 2070 · ICypherFluentQuery CreateSyntaxPropertiesAsync · `58851d1f900f`
- AC · [nlp/src/index.ts](../../codex.netcore-master/nlp/src/index.ts) · line 52 · '/analyze' · `3f18cc5a4204`

<a id="hx13"></a>
### HX13 · Linguistic inspection

<a id="w35"></a>
**W35 · implementation / consumer witness.** Tag selection and source highlighting share properties with word-frequency projection. Cross-layer containment queries carry different assumptions. [Investigation](../atlas/knowledge/research-instruments.md#language) · [MU A66](reference-anchors/INDEX.md#a66)

- AC · [Codex2.Web/wwwroot/Scripts/app/components/syntax-visualiser.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/components/syntax-visualiser.js) · line 40 · highlightPartOfSpeech(tag · `090034f5495b`
- AC · [Codex2.Web/wwwroot/Scripts/app/tags/syntax.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/tags/syntax.js) · line 191 · "lemma" · `2b8b4752b33f`
- AC · [Codex2.Web/wwwroot/Scripts/app/parts/word-cloud.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/parts/word-cloud.js) · line 1 · file entry · `d0f3f9a55552`
- AC · [Codex2.Core/Services/Agents/AgentService.cs](../../codex.netcore-master/Codex2.Core/Services/Agents/AgentService.cs) · line 1355 · public async Task<SearchSentencesWithAgentAndPartsOfSpeech> SentencesWithAgentAndPartOfSpeechOverlapAsync · `c88aaccbfdf5`

<a id="hx14"></a>
### HX14 · Speedy character and geometry

<a id="w36"></a>
**W36 · historical / implementation witness.** Mounted spans carry speedy metadata and adjacency. Previous geometry supports selective drawing while measurement can still sweep widely. [Investigation](academic-speedy.md) · [MU A13](reference-anchors/INDEX.md#a13)

- AC · [Codex2.Web/wwwroot/Scripts/app/modules/speedy/editor-new-2.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/modules/speedy/editor-new-2.js) · lines 2924–2942 · createSpan(data) { · `82725893fde5`
- AC · [Codex2.Web/wwwroot/Scripts/app/modules/speedy/editor-new-2.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/modules/speedy/editor-new-2.js) · lines 3056–3093 · calculateCellOffsets() { · `82725893fde5`
- AC · [Codex2.Web/wwwroot/Scripts/app/modules/speedy/editor-new-2.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/modules/speedy/editor-new-2.js) · lines 1432–1492 · deleteCell(args) { · `82725893fde5`
- AC · [Codex2.Web/wwwroot/Scripts/app/modules/speedy/editor-new-2.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/modules/speedy/editor-new-2.js) · lines 1597–1628 · getCaret() { · `82725893fde5`
- AC · [Codex2.Web/wwwroot/Scripts/app/modules/speedy/renderer.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/modules/speedy/renderer.js) · line 1 · file entry · `2be8ef373151`
- AC · [Codex2.Web/wwwroot/Scripts/app/modules/speedy/monitor-bar.js](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/modules/speedy/monitor-bar.js) · line 1 · file entry · `fca8f3d9dc0a`

[Academic administration](academic-admin-slices.md) · [Research instruments](../atlas/knowledge/research-instruments.md) · [CARDex comparison](../specifications/cardex-workbench.md) · [Phase V editor leads](academic-speedy.md)

[Source reference index](reference-anchors/INDEX.md) · [Architectural Witness index](witnesses.md)

## Glossary

- [Trait](../ontology/glossary.md#concept-trait) — CARDex counts distinct participated Claims whose typename is Trait.
- [Witness](../ontology/glossary.md#term-witness) — In the archaeology records, a witness states what a cited artifact demonstrates and where that inference stops.
- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Mutable](../ontology/glossary.md#term-mutable) — The authoring environment and SDK investigated by Project Metamorphosis.
- [Position / Range](../ontology/glossary.md#concept-position) — A boundary or extent whose unit, origin and endpoint rules must be specified.
- [Edge / Layer](../ontology/glossary.md#concept-edge) — A material edge is a side available for attachment.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
