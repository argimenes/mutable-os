# Phase II · Identity, ownership, representation and the architectural ontology

**Submitted for architectural review · 6 December 2026**  
Source baseline `ef01e355c13601eca867b7f954756e1cda440021`. The Phase I baseline is retained with its original source anchors.

## Executive summary

A reader can open an annotated paragraph in Flint, transclude it into another Document and inspect it as a search excerpt. There is one logical question on which the live occurrences must agree: what text and meaning does this Block have at the revision I am showing? Each occurrence can answer through its own representation. A native editor can retain Cells at annotation endpoints, an excerpt can use ordinary text, and SVG can derive fragments in its own layout. Only the editing materialisation needs to know its particular Cell objects. A pinned excerpt answers a different question by naming the historical revision it preserves. [Representation map](../../ontology/resource-model.md#representations) · [Five synchronisation scenarios](../../specifications/block-synchronisation.md)

**The principal unresolved decision is what happens to the second occurrence's pending edit when the Block has advanced.** Suppose one occurrence inserts a prefix while another has selected a word. A known position map may preserve that selection. An overlapping replacement or an unfinished IME composition may invalidate it. Which edit may proceed, which Undo the author receives, and what happens after a missed update constrain any viable synchronisation protocol. [Worked two-editor trace](../../specifications/block-synchronisation.md#scenario-b)

## Recommended reading order

1. Read the three [approved decisions](../../decisions/register.md) and the [constitutional principles](../../constitution/principles.md).
2. Descend from [Mutable OS](../../atlas/INDEX.md#hierarchy) to [BLOCK](../../ontology/entity-catalogue.md#block). Follow the [ontology diagram](../../ontology/resource-model.md#representations) and [identity matrix](../../ontology/identity-lifecycle.md) to distinguish the authored target, its placement and the current occurrence.
3. Compare [Spread hosting in Flint and Folio](../../specifications/block-sovereignty.md#host-contract), [independent editable views](../../specifications/block-synchronisation.md#scenario-b) and [Cell materialisation](../../specifications/text-materialisation.md#resident).
4. Review the [constituent maturity ledger](../entity-coverage.md), [performance proposals](../../verification/evidence-plan.md#locality) and [open decisions](../open-questions.md).

## Changes following the Phase I review

| Established human decision | Consequence for the Atlas |
|---|---|
| A Cell represents one character instance in a materialised stream. It supports manipulation and resident property boundaries. Cell identity is transient and never required on disk. | Closed the durable-Cell question in the active passport and Q4. Kept the observed shared-sequence diagram with its AS-IS scope. Added reconstruction and endpoint examples. [ADR-001](../../decisions/register.md#adr-001) |
| Documents have identity independent of their host. Flint is a general-purpose manager. | The identity matrix separates Document, binding, preferred workflow, host and occurrence. Any application-specific conventions need their own evidence. [ADR-002](../../decisions/register.md#adr-002) |
| Blocks own intrinsic behaviour and presentation. A compatible host can use that machinery; specialist tools can remain in the application. | Added a capability study covering seven examples. It distinguishes faithful presentation, interaction, editing and specialist workflows. [ADR-003](../../decisions/register.md#adr-003) |

The Atlas now opens at the entity hierarchy. Each passport links to parent, relevant children or collaborators, evidence, behaviour, decisions and verification. Independent dimension and perspective routes remain available. The Phase I VIEW entry remains reachable and now distinguishes an occurrence (OCC) from its projection. Design Intent Records identify human-supplied motivation separately from decision status and historical evidence. [Entity Atlas](../../atlas/INDEX.md#axes) · [Passports](../../ontology/entity-catalogue.md) · [Design Intent Records](../../constitution/design-intents.md)

## Principal discoveries, tensions and alternatives

| What existing Mutable demonstrates | Architectural consequence and alternative still open |
|---|---|
| The compact repository leases one resident sequence by content key. A production integration test explicitly checks that two mounts resolve the same resident character. Each flow still owns its DOM lookup. | Preserve local addressability, endpoint behaviour and final release. A shared-identity assertion contradicts the proposed independence **if applied to all representations**. It remains a valid test of that optional mechanism. Compare shared leases and independent materialisations on identical edit streams. [Repository leases](../../archaeology/reference-anchors/INDEX.md#a38) · [Integration test](../../archaeology/reference-anchors/INDEX.md#a41) |
| Two CodeMirror instances have their own editor states. The controller recognises its own write, schedules reconciliation for relevant foreign changes, and tests cover Undo, stale composition and invalid surrogate splits. | There is working precedent for independent editing views. Use the outcome as evidence for Block-level agreement while leaving push, pull, ordering and history ownership undecided. [Controller](../../archaeology/reference-anchors/INDEX.md#a42) · [Tests](../../archaeology/reference-anchors/INDEX.md#a43) |
| Spread rendering and Folio application launch have distinct registration paths. The Spread checks Leaf compatibility and provides its own intrinsic layout. Publication-specific occupant registration still shares the Folio activation flag, and the common outlet contains feature-specific policy. | Block Sovereignty has a concrete precedent and an observable limit. A compatible host can supply narrow facilities. Declaring a type renderable alone does not prove its passive, editing or specialised workflows work. [Observed hosting map](../../specifications/block-sovereignty.md#observed) |
| A resident range can keep its endpoint objects through insertion before the range. Suffix positions may still change. Deleting a shared endpoint can visit multiple owners and lead to a scan of the surviving range list. | Object identity can save endpoint work without eliminating downstream costs. Compare numeric versus resident geometry/annotation work explicitly. Distinguish inserted coverage, retargeted endpoints and changed semantic membership. [Source](../../archaeology/reference-anchors/INDEX.md#a39) · [Worked cases](../../specifications/text-materialisation.md#endpoints) |
| A Portal definition can name a Block and optional placement, passage or section. A Scroll cache can retain drawing at a given stamp while the source changes independently. | Separate resource, attachment, occurrence, projection, revision and cache validity. A live transclusion, location-bound link, pinned historical view, snapshot and independent copy need different failure/recovery outcomes. [Portal target](../../archaeology/reference-anchors/INDEX.md#a51) · [Lifecycle scenario](../../specifications/block-synchronisation.md#scenario-e) |

**Performance implications.** Independent streams may multiply allocations and suffix/index work. Sharing can reduce duplicated logical work while extending retention or coupling eviction across consumers. Neither approach eliminates local wrapping and layout. A prior headed compact run recorded next-frame p95 of 17.5 ms with the Portal manager closed and 33.8 ms with five related visible Portals. That result isolates a useful workload; it does not select a new architecture. The plan compares equal logical outcomes, counts unrelated callbacks and layout reads, and measures retained heap, demand-driven rematerialisation and time to usable input separately. [Historical evidence](../../../SHARED_OCCURRENCE_PERFORMANCE_QUALIFICATION_REPORT.md) · [Locality plan](../../verification/evidence-plan.md#locality)

## Deliverables and representative maps

| Deliverable | Entry point |
|---|---|
| Mandate, constitution, motivations and status | [Phase II directive](../../constitution/phase-ii-directive.md) · [principles](../../constitution/principles.md) · [DIRs](../../constitution/design-intents.md) · [ADRs](../../decisions/register.md) |
| Hierarchical, multidimensional Atlas | [OS decomposition](../../atlas/INDEX.md#hierarchy) · [perspective/dimension index](../../atlas/INDEX.md#axes) · [passports](../../ontology/entity-catalogue.md) · [operation-level descent](../../atlas/microarchitecture/operations.md) |
| Ontology, identity and lifecycle | [Ontology and cardinalities](../../ontology/resource-model.md) · [glossary](../../ontology/glossary.md) · [identity matrix](../../ontology/identity-lifecycle.md) · [deletion, unload and restore](../../specifications/block-synchronisation.md#scenario-e) · [resource and occurrence lifetimes](../../specifications/block-synchronisation.md#resource-occurrence-lifetimes) |
| Block Sovereignty and shared infrastructure | [General/specialised host sequence](../../specifications/block-sovereignty.md#host-contract) · [dependency map and examples](../../specifications/block-sovereignty.md#dependencies) |
| Block-level change and representations | [Candidate logical change](../../specifications/block-synchronisation.md#change) · [search](../../specifications/block-synchronisation.md#scenario-a) · [two editors](../../specifications/block-synchronisation.md#scenario-b) · [SVG](../../specifications/block-synchronisation.md#scenario-c) · [Scroll detail](../../specifications/block-synchronisation.md#scenario-d) |
| Cells and coordinates | [Resident endpoints](../../specifications/text-materialisation.md#resident) · [materialisation and release](../../specifications/text-materialisation.md#release) · [coordinate alternatives and specimen](../../specifications/text-materialisation.md#coordinates) |
| Evidence and review | [Phase II anchors A37–A55](../../archaeology/reference-anchors/INDEX.md#a37) · [future performance evidence](../../verification/evidence-plan.md#locality) · [coverage matrix](../specification-matrix.md) · [constituent coverage](../entity-coverage.md) · [open questions](../open-questions.md) |

<a id="phase-iii"></a>
## Proposed Phase III scope, subject to review

1. **Settle mutation ownership and recovery for one Block.** Choose the user-visible outcomes for simultaneous overlapping edits, a duplicate, a missed revision and Undo from the other occurrence. Identify which authority can accept, reject or rebase. Publish a decision table before selecting a transport. [Q11–Q12](../open-questions.md#q11)
2. **Specify text and standoff operations against those outcomes.** Extend the coordinate specimen to split, join, paste, move, multi-selection, composition and Ghost restore. Set explicit rules for persisted extents, points, affinity, interval ends, unknown types and cross-block identity. Preserve the approved transient Cell decision. [Q4–Q5](../open-questions.md#q4)
3. **Use two projections as acceptance witnesses.** Specify an active editor beside a read-only or SVG projection, then repeat with two editors. Identify compatible-host requirements and when stale input, unavailable tooling or a deleted source must be reported. Decide which performance experiments deserve later execution. [Q10](../open-questions.md#q10) · [Q13–Q14](../open-questions.md#q13)

Phase II establishes architectural evidence, alternatives and reviewable contracts. The investigation used tracked source, existing tests as witnesses and earlier measured reports. The new diagrams are documentary. Protocols, technology selection, benchmark execution and implementation await subsequent authorisation.

**Documentary verification.** All 40 Markdown documents were reachable from the workspace README, including 38 entity passports in the catalogue. All 1,137 relative links and fragments resolved. Chromium rendered all 27 Mermaid diagrams using the repository's installed distribution. Both recorded directives matched their supplied attachments byte for byte.

## Glossary

- [Portal](../../ontology/glossary.md#concept-portal) — Material providing access to another target such as a block, section or passage.
- [Attachment](../../ontology/glossary.md#concept-attachment) — Bind a thing to a declared owner or target.
- [Passport](../../ontology/glossary.md#term-passport) — An architectural record of one concept or structure, naming its identity, authority, lifetime, collaborators and outstanding decisions.
- [Folio](../../ontology/glossary.md#term-folio) — A series of source-reading experiments.
- [Character / Cell / SPAN](../../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Block](../../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [IME composition](../../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
