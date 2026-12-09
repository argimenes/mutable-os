# Academic Codex administration and authoring

**AS-IS · static archaeology.** A historical researcher could enter through a full MVC record page or a contextual Knockout picker in the editor. Both routes could address a graph node by GUID. They could have different validation, persistence and return behaviour. The distinctions below follow the calls past the visible controls. The screen diagrams are source-derived reconstructions. [Cross-repository inventory](academic-codex-sources.md) · [Proposed workbench](../specifications/cardex-workbench.md)

### 1 · Compose a Claim, then edit one participation

| Stage | Source-derived behaviour |
|---|---|
| Entry and presentation | Claim Index and AddGraph/EditGraph lead to a conventional HTML form. The GET action reads FindGraphAsync and maps ClaimGraph to a view model. Razor displays entity fields, an instigator selector, its role, Claim type, place, time, parent and description. Validation messages are adjacent to inputs. |
| Interaction and request | The browser posts named fields to EditGraph. Rich description editing is client-side. No intervening client-side graph repository is required. ClaimGraphModel contains endpoint/relationship models. A separate EditActedOn action takes a relation ID, so the user can address participation independently. |
| Admission and authority | The controller checks ModelState.IsValid, maps to domain values and awaits SaveOrUpdateGraphAsync. The acted-in role model marks AgentRole required. Distinguish model validation from referential checks and observed writer coverage. |
| Persistence and query | The Claim service opens a scope, saves the Claim, handles Instigator by deleting/re-establishing the relation, and handles Time and TypeOfClaim through SaveVectorAsync. The vector layer resolves endpoints, matches source and target GUIDs and executes a typed relation write. This graph writer does not demonstrate writes for every displayed selector, notably Parent and Place. |
| Result and return | Success redirects to Index for the Claim GUID. Failure redisplays the model. Editing one incidence loads its relation by GUID, checks the posted model, calls ActedOnAsync and returns to the source Claim on success. The full-form route and relation-specific route preserve different contexts. |

[HX01 · Razor, controller, service and vector writer](academic-codex-sources.md#hx01) · [MU assertion nexus](../ontology/semantic-knowledge.md#statement)

```text
Claim index → Edit graph                          Edit one participation
┌────────────────────────────────────┐            ┌──────────────────────────┐
│ Name / role / description          │            │ Claim (source GUID)      │
│ Instigator [Agent]  role [choice]  │── inspect →│ Agent + role + relation │
│ Type [Concept]  Time [reference]   │            │ Validation  Save / back │
│ Place / Parent   [choices]         │            └──────────────────────────┘
│ Field errors             Save     │
└────────────────────────────────────┘ → saved Claim detail or same form
```

### 2 · Attribute a Trait while a source is open

The Trait modal supplies Subject, Trait, AccordingTo and Time. A nested Concept picker can narrow the classification vocabulary. Knockout observables hold selected identities and labels. QuickAdd.save serialises the model and posts to /Admin/Claim/QuickAddTrait. On ModelState success the controller creates or reuses a Claim, saves it, then conditionally writes Subject and AccordingTo as identified Agent-role incidences, the Trait as a classification vector, and a Time obtained from SaveOrReturnExistingAsync. The success response returns the Claim GUID to the invoking selection handler. This path makes the speaker and subject independently inspectable. The helper returns the initial Claim save result after its conditional child calls: it supplies weaker evidence of all-or-nothing authoring than the scoped graph editor. A new design needs a verified aggregate result and retry semantics. [HX02](academic-codex-sources.md#hx02) · [Claim service versus current canonical commands](../specifications/semantic-operations.md#statements)

```text
Source selection → Trait picker
┌──────────────────────────────────────────────────┐
│ Subject [find Agent]   According to [find Agent] │
│ Characteristic [browse Concept / descendants]   │
│ Time [Around / Season / Section / components]   │
│ Save attribution → identified Claim → caller    │
└──────────────────────────────────────────────────┘
```

**Classification has two meanings here.** An Agent can be classified, and a Claim can be classified by the characteristic it attributes. ConceptService.SearchAsync can constrain by ancestor code or GUID via subset_of_concept paths and return immediate parents and distinct ancestor names. Traversal can include the root at depth zero. This is evidence for browsing a taxonomy. It establishes no rule that a person inherits every Trait attached to an ancestor, nor that two contradictory Traits are invalid. [HX06](academic-codex-sources.md#hx06)

### 3 · Navigate a DataSet and enter a measured observation

| Stage | Historical slice |
|---|---|
| Browse | DataSet Index links its parent, subset relationship editing, nested sets and Add Data Point. The separate DataPoint search dialog keeps filters/session selections and queries /Admin/DataPoint/SearchJson. The service can constrain points by set identity through PartOfDataSet followed by zero-or-more SubsetOfDataSet edges. |
| Compose | The QuickAdd form and client capture authored value, collection, unit, place and time. The client sends a JSON-shaped form model to /Admin/DataPoint/QuickAdd. The domain DataPoint carries string Value, Description and free-text Citation. |
| Check and write | ModelState and root save gate the action. The controller writes identified graph vectors for supplied DataSet, Unit and Place and resolves Time before linking it. Domain relation methods eventually reach typed endpoint matching and a graph write. Per-child outcomes are not aggregated in this action. The separate SaveOrUpdateGraphAsync method shown in DataPointService saves the root and Place; its name alone overstates its coverage. |
| Return | QuickAdd returns the new GUID for the parent picker; normal MVC editing can return to detail. Search returns paged DataPointCluster rows, with related sets, Unit, Place and Time where available. A recorded measurement need not be immediately comparable to another value with a different unit. |

[HX05 · DataSet and DataPoint sources](academic-codex-sources.md#hx05) · [DataPoint search client](../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/parts/data-point-search.js) · [Current measurement model](../ontology/semantic-knowledge.md#quantity)

```text
Set detail                                Observation picker/editor
┌──────────────────────────────┐          ┌──────────────────────────────┐
│ Set title / parent / Edit    │          │ Search within set / subgroup│
│ Children → navigate subtree │          │ Result: value, unit, place  │
│ Points → choose / Add point ├─────────→│ Edit value and source note  │
└──────────────────────────────┘          │ Time / set / unit    Save  │
                                          └──────────────────────────────┘
```

### 4 · Maintain identity and relationships

**Agent.** Admin screens distinguish display name, local name, aliases, types, properties, sections and linked relations. AgentController exposes alias addition, name changes, folder placement, snapshot operations, external authority lookups (GND and Wikipedia) and media-specific entry points. Transfer(from,to) checks that both Agents exist, then invokes five service operations for standoff links, properties, MetaRelations, Statements and types. It returns separate outcomes. A source-to-destination transfer of selected edge families supplies neither a universal proof of identity equivalence nor a guaranteed redirect for every Claim or external citation. The observed endpoint uses GET for a write. For CARDex, a confirmed preview, attribution, affected-record validation and recoverable receipt are proposed. [HX04](academic-codex-sources.md#hx04)

**MetaRelation.** The QuickAdd client separates type and the dominant/subordinate Agent. The controller admits a posted model and can preserve temporal applicability. Service search joins incidence, related Agent and type, and can associate source Text via a standoff reference. Historical migration 003 explicitly proposes reifying a MetaRelation as a RelationshipStatement Claim, preserving dominant/subordinate role and type and transferring time relations. Migration 004 introduces an additional related-Agent representation. These scripts are evidence of competing representations. Deployment and lossless migration for all records are unknown. In MU, a directed Relationship has its own GUID and two endpoints, while a Claim has identified role and qualifier children. Test identity, duplicate links, direction, source citations and time before converting between them. [HX03](academic-codex-sources.md#hx03) · [Current Relationship model](../ontology/semantic-knowledge.md#relationship)

**Deletion and maintenance.** Concept, DataSet and DataPoint controllers expose Delete and Undelete. Claim, Text, Agent and MetaRelation controllers also contain Purge paths. Removing a particular role, type or subset edge is a different action again. User, Role and Permission administration establish a historical access-management area. A route name alone cannot establish the deployed permission policy, complete cascading behaviour, or safe undo. Separate retirement, unlink, restore and permanent removal in the proposed workbench. [Concept controller](../../codex.netcore-master/Codex2.Web/Areas/Admin/Controllers/ConceptController.cs) · [DataSet controller](../../codex.netcore-master/Codex2.Web/Areas/Admin/Controllers/DataSetController.cs) · [MU soft deletion](reference-anchors/INDEX.md#a64)

### Semantic correspondences and limits

| Academic Codex | Mutable and reconstruction implications |
|---|---|
| Agent identity versus its displayed names, aliases, external IDs and source spellings | MU Entity preserves independent identity. Name change, alias curation, local transcription and Mention rebinding must remain separate commands. |
| Claim.Role, typed claim Concept, acted_in_claim relation with AgentRole, Claim parent/children and optional preceding Claim | MU's typename, participant and qualifier GUIDs/ordinals give strong incidence identity. Historical typed and sequential links are leads for explicit Claim-to-Claim semantics. QuickAdd includes FollowedByClaim; a universal current Claim-to-Claim relation remains unverified. |
| AccordingTo, Subject and text-has-standoff-property → refers-to-Claim | Historical speaker, assertion content, submitting actor and source annotation have different roles. MU ClaimEvidence adds source hash, Block, coordinate and range proof. A historical Text GUID/excerpt alone does not guarantee a current exact passage. |
| Time with Around, Season, Section and partial calendar components | MU Time extends an Entity, preserves expression, precision and uncertainty. Recover a historical expression and code faithfully before considering normalisation. |
| Statement with historical-source vocabulary, separately administered from Claim; Property and PropertyType records; concept and collection subsets | Compare semantics case by case. A historical Property node is not automatically a current standoff annotation, a current Trait, or an ordinary scalar field. Primary, Secondary and Supposition are evidence classifications worth examining. |
| DataPoint string value, citation, unit/place/time and dataset ancestry | MU preserves typed authored values, role-bearing dimensions and explicit membership. Historical hierarchy browsing is a distinct capability; unit conversion and general charting of measurements remain open. |
| Text/Agent folders, archive and section scope, authority IDs, snapshots and media objects | Preserve discoverable corpus scope and provenance. Physical folder placement and a scholar's curated Dossier membership may evolve independently. |

[Historical nodes and classifications](academic-codex-sources.md#hx06) · [Claim client/controller evidence](academic-codex-sources.md#hx01) · [MU semantic passports](../ontology/semantic-knowledge.md)

## Glossary

- [Trait](../ontology/glossary.md#concept-trait) — CARDex counts distinct participated Claims whose typename is Trait.
- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Relationship](../ontology/glossary.md#concept-relationship) — Explicit, scoped connection among referents.
- [Standoff](../ontology/glossary.md#term-standoff) — Storing an annotation separately from its source text and tying it to a range or point.
- [Edge / Layer](../ontology/glossary.md#concept-edge) — A material edge is a side available for attachment.
- [Entity / Mention](../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
