# Semantic operation catalogue

**L3–L5 · AS-IS witnesses and TO-BE responsibilities.** Operation names express researcher intent. They are neither a wire vocabulary nor a command registry proposal. The same operation can originate from a command, a panel, an import or an authorised agent. [Interaction traces](../atlas/knowledge/interactions.md) · [Semantic concepts](../ontology/semantic-knowledge.md)

| Authority used below | Commit, durability, provenance and recovery |
|---|---|
| K · canonical knowledge | Current service validates inputs and affected revisions in a local transaction. Where the canonical ledger applies, an operation ID and receipt identify retries and actor/before/after facts support recovery. A successful write may precede audit delivery. Recover a contested change by inspecting and submitting a valid compensating change. A general desktop Undo for all SQL operations is unverified. [A56](../archaeology/reference-anchors/INDEX.md#a56) · [A60](../archaeology/reference-anchors/INDEX.md#a60) |
| D · Document | Revalidate source identity, ownership and ranges. Commit through the owning editor's transaction and Undo boundary. Mark only affected Documents dirty. Manual Save persists authored content and annotations. Cancelled previews leave the binding unchanged. [A62](../archaeology/reference-anchors/INDEX.md#a62) |
| R · read or projection | Read in declared scope, verify coverage and freshness, cancel obsolete work. Results own neither source nor referent. Dismiss or repeat a read. Authored insertion into a Document requires a distinct D operation. [Authority](text-graph-authority.md) |
| X · exchange proposal | Capture selection and provenance, preview mappings and dependencies, revalidate before accepting. Authority follows the accepted object. Partial cross-owner failure and recovery need a declared policy. [Exchange](workspace-exchange.md) |

<a id="entities"></a>
### Entity and occurrence operations

| Intent | Input and admission | Result, side effects and failure witness | Interface and evidence |
|---|---|---|---|
| OP01 Create Entity · K | A nonblank name, optional type/description, distinct valid identity. Inspect homonyms. | Return new GUID. Publish affected discovery results. An exact retry recovers its receipt. Identical names alone cannot decide reuse. | CARDex, explicit Scry creation. [A56](../archaeology/reference-anchors/INDEX.md#a56) |
| OP02 Rename Entity · K | Chosen GUID, new name, current revision. | Same GUID, updated label. Check stale revision and refresh visible labels. Historical source wording survives. | CARDex detail and shared knowledge service. [A56](../archaeology/reference-anchors/INDEX.md#a56) |
| OP03 Merge Entities · X/K, proposed | Two candidate identities, evidence of equivalence, dependant inventory, selected survivor or equivalence mapping. | Preview aliases, roles, links and external references including collisions. Preserve both origins and a mapping. Cancel or keep separate. Recovery requires an attributable reversal plan. | Proposed reconciliation inspection. A complete general merge is unverified. [Exchange](workspace-exchange.md) |
| OP04 Reclassify Entity · K | GUID, old revision and requested type. Validate typed dependants. | Same identity. Refuse invalidating a Time extension or an in-use type-of Concept. | Entity detail/update. [A56](../archaeology/reference-anchors/INDEX.md#a56) |
| OP05 Retire Entity · K | Select an identified live record, inspect affected references, confirm scope. | Soft-deleted record can be inspected/restored under CARDex rules. Keep historical incidences intelligible. Missing identity or stale selection needs refresh. | CARDex bulk or single retirement/restore. [A64](../archaeology/reference-anchors/INDEX.md#a64) |
| OP06 Bind Mention · D | Chosen Entity and current source range(s), explicit wording policy, writable owner. | New authored incidence(s) refer to existing GUID. Preserve literal wording or explicitly replace as requested. Validate overlaps and reviewed batch before one Undo unit. | Scry / Link Entity Reference. [A62](../archaeology/reference-anchors/INDEX.md#a62) |
| OP07 Rebind Mention · D | Existing property identity and expected binding, new Entity, live source proof. | Change target, refresh old/new incidence inventories and preserve wording. If anchor vanished, dismiss/reacquire. Undo at source. | Pivot and reference authoring. [A65](../archaeology/reference-anchors/INDEX.md#a65) |
| OP08 Remove Mention · D | Select the bound authored annotation and identify affected segments. | Remove the interpretation. Wording, referent and independent Claims survive. Undo restores binding. A vanished property cannot be deleted twice as a new change. | Document annotation controls. [A63](../archaeology/reference-anchors/INDEX.md#a63) |

```mermaid
flowchart LR
 New["Create Entity"] --> E["GUID, name, revision"]
 E -->|rename after validation| Same["same GUID and new revision"]
 E --> Review["compare with another Entity"]
 Review -->|insufficient evidence| Both["retain both"]
 Review -->|deliberate merge proposal| Map["review dependant mappings and reversibility"]
 M["Capture source"] -->|bind| P["property → Entity A"] -->|rebind| Q["same occurrence → Entity B"]
```

<a id="statements"></a>
### Statements and edges

**Extending the vocabulary.** A new Entity classification can reuse the existing identity if dependent role and type constraints still hold. A new Claim kind declares permitted participants, role multiplicity, qualification, time and evidence. A Trait records a sourced characteristic and a Relationship declares direction and endpoints. Multiple scholarly interpretations keep separate identities and attribution. A linguistic provider may emit a versioned candidate over a bounded passage. Promoting it to a reviewed annotation or Claim requires an explicit domain operation. A changed tokeniser retains the prior analysis and proposes a replacement alignment for review. Reject an invalid incidence before publication. Only propose a new semantic contract when the existing typed operation cannot express the required scholarly distinction. [Knowledge passports](../ontology/semantic-knowledge.md) · [Scholarly Property exercise](../atlas/extension-first-exercises.md#e03)

| Intent | Input and admission | Result, side effects and failure witness | Interface and evidence |
|---|---|---|---|
| OP09 Create Claim · K | Statement expression/type, optional role-bearing children, valid targets and ordinals. | New Claim GUID and distinct child identities. Validate aggregate before publishing. An independent rival Claim may coexist. | CARDex Claim form and shared semantic service. [A57](../archaeology/reference-anchors/INDEX.md#a57) |
| OP10 Modify Claim · K | Claim GUID, expected revision, proposed expression or specific participant edits. | Preserve continuing assertion and surviving children. Reject stale parent/child changes. Fork when attribution or interpretation requires an independent assertion. | Claim details or semantic authoring. [A57](../archaeology/reference-anchors/INDEX.md#a57) |
| OP11 Qualify Claim · K | Claim, named role, Entity, ordinal, current parent revision. | Add identified child and advance parent. Check type-of / at-time endpoint requirements. Reversing removes or corrects the chosen incidence. | Semantic service. The shared CARDex form displays qualifiers. [A57](../archaeology/reference-anchors/INDEX.md#a57) |
| OP12 Attach evidence · K | Claim, resource, Block, coordinate, range, source hash, kind and optional excerpt/property. | Identified evidence child. Validate fields and parent revision. Field validation alone cannot guarantee present source reachability. Report stale passage separately. | Semantic service evidence.attach and separate passage inspection. [A57](../archaeology/reference-anchors/INDEX.md#a57) |
| OP13 Create Relationship · K | Chosen source/target Entity GUIDs and type. | New edge GUID. Preserve direction, even for equal endpoints, and multiplicity across parallel rows. Reject missing endpoint. | CARDex Relationship form. [A56](../archaeology/reference-anchors/INDEX.md#a56) |
| OP14 Modify Relationship · K | Specific edge GUID/revision and allowed change. For unlink, confirm the intended endpoints. | Update identified incidence or deliberately unlink. Requery both endpoint neighbourhoods as affected. Refuse stale/mismatched confirmation. | CARDex detail, reused in Pivot. [A56](../archaeology/reference-anchors/INDEX.md#a56) |
| OP15 Traverse Relationships · R | Start GUID, direction/type, depth or page scope. | Return identified edges and neighbours. Preserve parallel incidences, prevent repeated expansion and report incomplete pages. No mutation. | Relation panels and graph views. [A64](../archaeology/reference-anchors/INDEX.md#a64) · [A70](../archaeology/reference-anchors/INDEX.md#a70) |

```mermaid
flowchart LR
 A["Choose interpretation and referents"] --> C["Create Claim with participants"]
 C --> Q["Add typed qualifier after checking parent revision"]
 C --> P["Select proof of source passage"]
 P --> E["Attach evidence as a separate child"]
 E --> V{"Passage still verifies?"}
 V -->|yes| N["navigate"]
 V -->|no| H["show historical evidence and review"]
```

<a id="queries"></a>
### Queries, projections and exchange

| Intent | Input and admission | Result, side effects and failure witness | Interface and evidence |
|---|---|---|---|
| OP16 Query semantic knowledge · R | Scope, name/alias, role, type or passage criteria. Check vault and available coverage. | Return identified, paged results with freshness. Cancel stale searches. A failed query cannot establish absence. | Scry / CARDex / Pivot. [A62](../archaeology/reference-anchors/INDEX.md#a62) · [A64](../archaeology/reference-anchors/INDEX.md#a64) |
| OP17 Aggregate knowledge · R | Specify unit (distinct Entity, incidence, Claim, Document), scope and coverage. | Preserve duplicate-role meaning. Mark incomplete counts and distinguish local unsaved from workspace-saved counts. | LER summaries and CARDex global sort. [A63](../archaeology/reference-anchors/INDEX.md#a63) |
| OP18 Navigate to source · R | Resource, Block, authored identity or proven passage/version with explicit coordinate. | Open or focus owner, resolve current location, select/reveal. Return stale, missing or ambiguous if proof fails. No automatic rewrite. | CARDex, Pivot, Thesis, retrieval. [A64](../archaeology/reference-anchors/INDEX.md#a64) · [A68](../archaeology/reference-anchors/INDEX.md#a68) |
| OP19 Project semantic information · R or D | Reference, field, placement, live/snapshot choice. Validate target and field. | Proposed live projection tracks target; explicit snapshot inserts attributed authored content with its own Undo. Missing reference remains visible. | Dynamic-field design and current read-only previews. [Interactions](../atlas/knowledge/interactions.md#fields) |
| OP20 Import knowledge · X | Inspect origin, declared contents, scope, dependencies and rights to write. | Build candidate mappings without modifying local authority. Invalid references or incomplete selection surface for review. | Existing single-Document archive/copy and wider proposed workbench. [A69](../archaeology/reference-anchors/INDEX.md#a69) |
| OP21 Export knowledge · X/read | Selected roots, known versions, optional neighbours/assets and disclosure choices. | Produce portable selection and source/dependency inventory. Preserve original IDs and declared omissions. Abort a stale capture or explicitly capture a version. | Ink export and proposed workspace exchange. [A69](../archaeology/reference-anchors/INDEX.md#a69) |
| OP22 Reconcile knowledge · X → K/D | Compare incoming identities, lineage, local dirty state and reviewed choices. | Accept, map, fork, retain both, defer or reject. Record source and local acceptance. Recheck affected versions and recover a retry without duplicate mutations. | Proposed import review. [Exchange scenarios](workspace-exchange.md) |

**Shared behaviour and duplication.** Scry bracket entry and Link Entity Reference use the same authoring interface. Pivot reuses CARDex detail components. CARDex and Dialectic reach common canonical write machinery through different entry paths. Source anchoring, local previews and presentation still require context-specific code. A shared React/Solid component is neither necessary nor sufficient for equivalent mutation semantics. Compare identical stale-revision, missing-target and retry outcomes before consolidating any two paths. [A62](../archaeology/reference-anchors/INDEX.md#a62) · [A65](../archaeology/reference-anchors/INDEX.md#a65) · [A67](../archaeology/reference-anchors/INDEX.md#a67)

## Glossary

- [Claim / Claim Qualifier](../ontology/glossary.md#concept-claim) — A Claim is an authored assertion. A Claim Qualifier connects that assertion with a qualifying Entity and its role.
- [Entity / Mention](../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Relationship](../ontology/glossary.md#concept-relationship) — Explicit, scoped connection among referents.
- [Transaction](../ontology/glossary.md#concept-transaction) — A set of validated changes with an atomic publication boundary.
- [Command](../ontology/glossary.md#term-command) — A request to perform an operation.
- [Witness](../ontology/glossary.md#term-witness) — In the archaeology records, a witness states what a cited artifact demonstrates and where that inference stops.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
