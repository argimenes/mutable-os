# Design Intent Records

These records preserve **human-supplied intent** from the Phase II review and Phase III directive. The examples illustrate consequences. Code and tests provide archaeological support, never evidence of an author's private motivation. No earlier historical motive is asserted beyond the available record. [Directive](phase-ii-directive.md) · [Decisions](../decisions/register.md)

<a id="dir-001"></a>
### DIR-001 · Semantic Independence

**Intent and motivation.** Let an author assert meaning that survives changes in rendering or host. Two entity references can overlap a style range. Switching the style off must preserve the authored assertions and targets. Geometry may change completely when a passage wraps. **Implication:** associate meaning with logical text and persist enough to recover it. Status is constitutional. The boundary encoding and behaviour of a partially consumed reference remain open. [PROP and RANGE evidence](../archaeology/reference-anchors/INDEX.md#a18) · [ADR-001](../decisions/register.md#adr-001)

<a id="dir-002"></a>
### DIR-002 · Resource Independence

**Intent and motivation.** Let an author bring the same Document to the environment appropriate to the work. A publication can appear in Flint while its comparative reading tools live in Folio. A Scroll Space can change arrangement without changing its source. **Implication:** distinguish resource, binding, preferred workflow, active host and current occurrence. Status is constitutional. Copy and cross-vault transfer policy remain open. [DOC and HOST evidence](../archaeology/reference-anchors/INDEX.md#a05) · [ADR-002](../decisions/register.md#adr-002)

<a id="dir-003"></a>
### DIR-003 · Block Sovereignty

**Intent and motivation.** A reader opening an embedded Folio Document in Flint should recognise and use its constituent Blocks. The Spread owns the relationship of its Leaves. A host supplies space and available operations. **Implication:** make intrinsic rendering reusable and identify what each operation requires. Status is constitutional. How a Block reports partial support remains open. [BLOCK and CAP study](../specifications/block-sovereignty.md) · [ADR-003](../decisions/register.md#adr-003)

<a id="dir-004"></a>
### DIR-004 · Representational Independence

**Intent and motivation.** A live paragraph, an SVG inscription and a search excerpt serve different reading and editing needs. An edit to their common Block must remain intelligible even if only one has character SPANs. **Implication:** speak in terms of logical changes and revision agreement. Status is constitutional. Block-level synchronisation and independent materialisations are endorsed directions. Delivery mechanism and shared-storage optimisations are open. [SYNC scenarios](../specifications/block-synchronisation.md) · [ADR-001](../decisions/register.md#adr-001)

<a id="dir-005"></a>
### DIR-005 · Locality

**Intent and motivation.** Keep typing responsive as unrelated files, windows and semantic objects accumulate. A second visible copy at a different width can legitimately require another layout. **Implication:** attribute each update to a changed dependency, measure unrelated work separately and delay or release representations when their use permits. Status is constitutional, empirical thresholds are open. [GEOM and SYNC experiments](../verification/evidence-plan.md#locality) · [Decision status](../decisions/register.md)

<a id="dir-006"></a>
### DIR-006 · Human Legibility

**Intent and motivation.** A human should be able to follow a change from its author to the affected Block and the view that displays it. A failed host transfer should have an identifiable owner and recovery step. **Implication:** name dependencies, keep operations small, and justify a common abstraction by what two callers actually need. Status is constitutional. Detailed module boundaries and technology are open. [HOST example](../archaeology/reference-anchors/INDEX.md#a05) · [ADR-003](../decisions/register.md#adr-003)

<a id="dir-007"></a>
### DIR-007 · Addressable characters and resident annotation boundaries

**Intent and motivation.** Give a materialised character a handle suitable for editing and for retaining the start or end of an annotation. A character insertion before a passage can leave both handles pointing to the same surviving letters. **Implication:** distinguish surviving object, shifted logical index and changed visual coverage. Status is human-established for the transient Cell role. The exact coordinate convention and per-materialisation SPAN mapping remain open. [Historical Cell and property](../archaeology/reference-anchors/INDEX.md#a15) · [Resident endpoint evidence](../archaeology/reference-anchors/INDEX.md#a39) · [ADR-001](../decisions/register.md#adr-001)

## Phase III additions

The earlier DIR identifiers remain stable. Constitutional numbers express order, while DIR identifiers identify records across reviews. Each record below pairs a reason with a failure witness. [Human direction](phase-iii-directive.md) · [Constitution](principles.md)

| Record | Intent and review witness |
|---|---|
| <a id="dir-008"></a>DIR-008 · Mutability (01) | Preserve meaningful continuity across changes of form. Move a cited Block, then distinguish the continuing Block from a newly derived edition. [Witnesses](../atlas/mutability.md) |
| <a id="dir-009"></a>DIR-009 · Provenance (04) | Let a reader distinguish observation, assertion, transformation and acceptance. Import a disputed assertion and recover its original attribution. [Exchange](../specifications/workspace-exchange.md) |
| <a id="dir-010"></a>DIR-010 · Composability (07) | A researcher can reuse an object in another arrangement. Remove one placement and inspect surviving targets. [Material Grammar](../specifications/material-grammar.md) |
| <a id="dir-011"></a>DIR-011 · Local Authority (08) | An offline workspace can accept an edit and later compare an incoming contribution against its own current state. [Reconciliation](../specifications/workspace-exchange.md) |
| <a id="dir-012"></a>DIR-012 · Knowledge Graph Coherence (09) | A Claim can lead to an independently stored source. A missing source remains intelligible and recoverable. [Workspace graph](../atlas/knowledge/INDEX.md) |
| <a id="dir-013"></a>DIR-013 · Latent Complexity (11) | Typing with Scry closed and retrieval disabled should incur no discovery or embedding work. [Workloads](../verification/knowledge-workloads.md) |
| <a id="dir-014"></a>DIR-014 · Architectural Economy (12) | Trace one rename from two interfaces to one authority. Require a concrete failure before adding another coordination mechanism. [Operations](../specifications/semantic-operations.md) |
| <a id="dir-015"></a>DIR-015 · Local-first Responsiveness (14) | Compare matched edits as unrelated graph size grows. Keep invocation costs visible and preserve input correctness. [Evidence plan](../verification/knowledge-workloads.md) |

### Dossier supplementary intent

The human architect supplied the direction and endorsed structured metadata. The contracts and verification cases below remain proposals. [Complete directive](dossier-directive.md)

| Record | Intent, consequence and review |
|---|---|
| <a id="dir-016"></a>DIR-016 · Authorable research environments | A researcher can build and revise an Atlas-like investigation from shared composition, navigation and semantic capabilities. The Dossier can grow in place and be opened by a compatible host. [Resource](../specifications/dossier.md) · [DV02](../verification/dossier-scenarios.md#dv02) |
| <a id="dir-017"></a>DIR-017 · Inspectable research instruments | A scholar can identify the question, scope, parameters, units, evidence, evaluation time, omissions and live/captured status of a result. Preserve those qualifications when publishing it. [Instrument](../atlas/dossier/instruments.md) · [DV03–04](../verification/dossier-scenarios.md#dv03) |
| <a id="dir-018"></a>DIR-018 · Declarative, portable composition | Templates and AI can propose editable structures under local authorisation. Markdown, declarative metadata and diagram sources can be imported and interpreted independently of the interim viewer. [Authoring and import](../atlas/dossier/authoring.md) · [DV05](../verification/dossier-scenarios.md#dv05) · [DV08](../verification/dossier-scenarios.md#dv08) |

<a id="dir-019"></a>
### DIR-019 · Capability before choreography

Human architectural direction, 7 December 2026. Give Folio and Dossier particular research priority. Specify the independently identifiable contributions and the human/AI collaboration protocol at the heart of Dialectic. Prefer a mature presentation when it exposes the essential scholarly act. Preserve experimental designs as alternative presentations. Evaluate shared graph infrastructure against the different meanings and write authorities of its consumers. The initial surfaces and acceptance cases are proposals for architectural review. [Programme and comparison](../progress/investigation-programme.md#capability-first) · [DCP](../specifications/dialectic-collaboration.md) · [Graph presentation](../specifications/shared-graph-presentation.md)

<a id="dir-020"></a>
### DIR-020 · Folio preserves the route back to the source

The architect gives priority to source fidelity, durable correspondence, editorial provenance and semantic reading. A researcher may work with several transcriptions, translations and editions in different hosts. Keep Spread, Leaf, linked scrolling, semantic drawers, spatial connections and marginalia available as design knowledge. The proposed initial review uses an ordinary source pane and a native editor. [Contract, source witnesses and open decisions](../specifications/folio-source-correspondence.md)

<a id="dir-021"></a>
### DIR-021 · Core editor mechanics

The Phase V directive gives ordinary local editing, precise scholarly boundaries and representation independence joint priority. A one-character edit must preserve distinct endpoint, wording, meaning and geometry consequences while keeping its work tied to affected records. Existing experimental UX and optional consumers can use the same accepted operation. [Directive](phase-v-directive.md) · [Invariants](../specifications/core-editor.md) · [Counterexamples](../atlas/microarchitecture/core-mutation-traces.md)

<a id="dir-022"></a>
### DIR-022 · First-party construction through extension

The architect intends Astra to build substantial new Mutable functionality through the same expressive contracts that define the prospective SDK. Review the construction cost, withdrawal behaviour and effect on existing Nexus Points before widening a foundation. Scope any generalisation to a demonstrated need and retain the counterexample that justified it. [Authorisation](extension-first-directive.md) · [Exercises and construction evidence](../atlas/extension-first-exercises.md)

## Glossary

- [Folio](../ontology/glossary.md#term-folio) — A series of source-reading experiments.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Dossier](../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Vault / Cavern / Space](../ontology/glossary.md#concept-vault) — A Vault establishes storage and knowledge scope. Cavern startup selects a folder and session. A Scroll Space is an authored arrangement with its own binding and history.
- [Witness](../ontology/glossary.md#term-witness) — In the archaeology records, a witness states what a cited artifact demonstrates and where that inference stops.
