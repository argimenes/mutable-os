# Investigation programme

The Phase IV directive records approval of Phase III and authorises the desktop and interaction investigation. The phase reports preserve earlier proposals in their original review context. The Phase V directive approves the Folio study and authorises the core editor investigation. Later phases remain provisional. [Sequencing decision](../constitution/phase-iii-directive.md) · [Open questions](open-questions.md)

| Phase and status | Principal investigation | Reviewable outcome |
|---|---|---|
| I · complete | Architectural archaeology | Source inventory, reference anchors and historical findings. [Report](phase-reports/PHASE_01_ARCHITECTURAL_ARCHAEOLOGY_REPORT.md) |
| II · complete | Identity, ownership and representation | Resource, Block, Cell, materialisation and local synchronisation decisions and questions. [Report](phase-reports/PHASE_02_IDENTITY_OWNERSHIP_AND_ONTOLOGY_REPORT.md) |
| III · complete | Workspace knowledge graph, semantic ontology and knowledge UX | Trace a passage to a referent, a disputed assertion and its cited source. Inspect authority, exchange and cost. [Report](phase-reports/PHASE_03_KNOWLEDGE_ONTOLOGY_AND_UX_REPORT.md) |
| III-B · supplement submitted for review | Academic Codex administration, CARDex and semantic research instruments | Compare both repositories, trace source queries and review the proposed workbench and Dossier boundaries. [III-B report](phase-reports/PHASE_03B_ACADEMIC_CODEX_ARCHAEOLOGY_REPORT.md) |
| IV · submitted for review | Desktop, windows, application runtime and input gateway | Trace launch, focus, transfer, suspend, close and restore across two windows. [Phase IV report](phase-reports/PHASE_04_DESKTOP_RUNTIME_AND_INTERACTION_REPORT.md) Resolve who owns input as Scry, Pivot, a native editor or CodeMirror takes focus, including IME, keyboard access and late results. |
| Supplement · submitted for review | Dossier as an authorable research environment | [Design witness, formal contracts, scenarios and open decisions](phase-reports/DOSSIER_AUTHORABLE_RESEARCH_ENVIRONMENTS_REPORT.md). This bounded study informs the later composition investigation. |
| Supplement · approved | Folio source correspondence | [Scope of approval](../decisions/register.md#phase-v-authority) · [Study](../specifications/folio-source-correspondence.md) |
| V · submitted for human review | Core text, Cell and standoff mechanics | [Phase V report](phase-reports/PHASE_05_CORE_STANDOFF_EDITOR_REPORT.md) · [19 operations](../specifications/core-editor-operations.md) · [Ten traces](../atlas/microarchitecture/core-mutation-traces.md) |
| VI · proposed | Resource mutation, synchronisation and history | Establish local ordering, revision checks, failure/Undo scope and stale-peer recovery for editable occurrences and cross-resource moves. Verify that coalesced presentation preserves accepted revision order. [Publication and frame handoff](../specifications/block-synchronisation.md#presentation-timing) |
| VII · proposed | Composition and Material Grammar | Compare intrinsic operations on Spread, Trail, Portal, Ghost, Envelope and Dossier, including reference survival and constrained hosts. |
| VIII · proposed | Rendering, geometry and performance | Establish cache validity and locality by occurrence. Measure forced layout, affected Cells, repeated geometry reads, and frame-budget use for coordinated versus independent consumers. [Phase VIII measurement plan](../verification/core-editor-workloads.md#frame-cost) |
| IX · proposed | Persistence, indexing, retrieval and recovery | Trace manual Save, interrupted extraction, query coverage, audit delivery, import acceptance and verified recovery. |
| X · proposed | Architectural reconciliation and specification verification | Resolve conflicts between contracts using end-to-end witnesses and record human approval or explicit deferral for outstanding choices. |

**Consolidation opportunities.** Reuse one annotated passage and two differently rendered occurrences in V, VI and VIII. Preserve separate conclusions on coordinate correctness, mutation authority and rendering cost. Carry the Phase III disputed-Claim exchange into VII and IX to distinguish composition from durable recovery. Reuse the same comparison in X to verify the boundaries. Phase V has reached its human review gate. Phase VI can use its proposed edit and revision maps as inputs when authorised.

<a id="capability-first"></a>
### Capability before choreography

The architect gives Folio and Dossier particular research priority. Use them together to review one scholarly act: cite a passage in a publication, compare it with another reading, and let a colleague reopen the evidence from a curated investigation. These priorities guide the existing phases. A release schedule, a graph engine and the proposed exchange contracts remain open. [Architectural intent](../constitution/design-intents.md#dir-019)

| Investigation | First presentation to evaluate | What the reviewer must be able to do |
|---|---|---|
| **Folio** · native publication, source fidelity and passage identity | Pair an independent PDF or IIIF viewer with a native editor. Select among transcriptions and translations. Preserve physical placement when an authored Spread carries meaning. [Source correspondence](../specifications/folio-source-correspondence.md) | Cite the selected passage, follow it from another host and distinguish a changed edition or missing asset. The existing Folio III study also preserves visual Threads, gallery and spotlight as alternatives. [Folio III qualification and visual evidence](../../FOLIO_III_SEMANTIC_READING_IMPLEMENTATION_REPORT.md) |
| **Dossier** · authored membership, navigation and inspectable research instruments | Open a contents list, an authored reading order, a pinned source and a labelled table of results. Preserve the curator's intended juxtaposition when it carries an argument. | Reopen an item, recognise a missing source and tell a live answer from a cited capture after the corpus changes. Explore richer boards with the same entries and query definitions. [Dossier contracts](../specifications/dossier.md) · [Instruments](../atlas/dossier/instruments.md) |
| **Dialectic** · human and AI collaboration through DCP | Offer a contribution list, conventional graph, Block editor and review inspector. A canvas can host the graph. | Recover attribution and context, follow a passage citation and accept one independent proposed effect after asynchronous delivery. Guided sequences can then replay the same record. [Collaborative record and worked example](../specifications/dialectic-collaboration.md) |
| **CARDex, graphical MutaQL, Thesis and Trails** · domain authoring and traversal | Pair a relation list, query form or ordered stops with a focused graph where connectivity aids reading. | Distinguish editing a Claim, revising a question, citing evidence for a Proposition and moving a stop. Each operation reaches its own authority. [Domain comparison](../specifications/shared-graph-presentation.md) |
| **Flint and Scroll** · native editing, occurrence identity and composition | Use a focused editor and ordinary pane or Space controls to open the same Document twice. | Edit, undo, save and return to the passage from either occurrence. Evaluate additional navigation gestures against preservation of selection, focus, IME and typing locality. [Interaction scenarios](../atlas/interaction-workflows.md) |

For each experimental presentation, retain the brief, its source or visual witness, the scholarly task it serves and its required domain operations. Revisit it when a conventional reader loses meaning or makes a recurring task impractical. Compare the two presentations on the same material: can the scholar recover the same source, explain the same relationships and finish the task with keyboard access? Record errors, effort and work incurred while inactive. An authored sequence or spatial argument must remain recoverable even if a host offers only a list and captions. [Dialectic design archive](../../docs/development/dialectic/DIALECTIC_FEATURE_BRIEF.zip) · [Maturity and open evaluations](entity-coverage.md#collaboration)

### Foundational data structures across the remaining phases

Phases VI and VIII share one annotated edit trace. VI establishes which guarantees hold by publication, even when frames are paused. VIII tests which later reads and draws benefit from the same measured fragments and what budget they consume. Record costs against the operation that incurred them. [Coherence Cadence Passports](../atlas/coherence-cadence-passports.md)

| Phase | Review the structure through the operation it serves |
|---|---|
| VI · mutation, synchronisation and history | Start with DS03–10: authoritative resident Block state, accepted mutation descriptions, occurrence registries, scoped subscribers, inverse/history entries, dirty state, resource revisions and peer reconciliation. Trace one accepted edit, one rejected edit, two occurrences, Undo and manual Save before choosing storage boundaries. [Phase VI candidates](../atlas/data-structure-passports.md#ds03) |
| VII · composition | Follow insert, move and remove through ownership, ordered placements and external references. Record which structure lets a Dossier remove an entry while its cited resource survives. |
| VIII · geometry and performance | Compare the Cell and geometry baselines over their full lifetimes. Measure actual accesses, cache hits, maintenance, layout, memory and release across active and dormant occurrences. [Workload matrix](../verification/core-editor-workloads.md) |
| IX · persistence and recovery | For Save, reopen and replay, trace the durable representation and each resident structure reconstructed from it. Exercise version mismatch, interrupted Save, and loss of a derived index. |
| X · architectural reconciliation | Complete the consolidated pre-implementation review, resolve duplicated authority and record which structure decisions are approved, provisional or still require measurement. [Review ledger](../verification/foundational-data-structure-review.md) |

<a id="requirements-gate"></a>
### Revised route from investigation to construction

The phase table above preserves the original investigation plan. The Extension-First review proposes the following working order subject to human disposition. [Final report](phase-reports/EXTENSION_FIRST_ARCHITECTURAL_REVIEW_REPORT.md) · [Requirements gates](../verification/requirements-readiness.md)

| Investigation | What happens next and why | Exit evidence |
|---|---|---|
| V and VI · essential behavioural decisions | Review Phase V’s text units and consumed-range policies at the point a promise needs them. Prioritise one accepted edit, stale peer and Undo. Combine VI with IX for a two-owner failure involving an unsaved source and an accepted Claim. | Human-readable pre/post state, accepted and refused effects, permission, history owner, restart and retry result. |
| VII · consolidate with requirements | Use the verse, Spread and Dossier exercises to decide structural closure and safe contraction. Carry native family policy and composite export questions into their respective requirements. Defer elaborate material choreography. | Retention, nesting and deletion witnesses, one incompatible child and one absent provider. |
| VIII · empirical qualification | Specify observable input, selection and geometry guarantees now. Compare candidate representations on real Flint workloads and specialist fallback during authorised qualification. | Bounded counts with unrelated resources varied, frame and input budgets under representative conditions, retained memory after release. |
| IX · split persistence obligations from retrieval optimisations | Establish manual Save, interrupted multi-owner recovery, exchange identity and disclosure before promising them. Write lexical-only, partial-coverage and model-replacement outcomes during requirements engineering. Choose provider, storage and ranking through later comparison. | Saved generation, retry identities, stale hit, refused disclosure and a verified source after reopen. |
| X · integrate continuously and review before production | Use the worked requirements traces rather than waiting for an exhaustive feature inventory. Preserve unsettled alternatives and preserve experimental UIs for later construction. | Approved requirement scope, consolidated structure review, conformance/measurement plan and a fresh explicit authorisation before implementation. |

The shortest responsible sequence is a human decision on the contested promises, bounded functional requirements for the approved workflows, then a separate construction decision. Phase numbering alone cannot authorise implementation.

## Glossary

- [Folio](../ontology/glossary.md#term-folio) — A series of source-reading experiments.
- [Dossier](../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Waypoint / Trail](../ontology/glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Authored publication](../ontology/glossary.md#term-folio-publication) — An authored work or edition read through Folio.
- [Publication](../ontology/glossary.md#term-publication) — The point at which consumers can observe an installed change.
- [IIIF](../ontology/glossary.md#term-iiif) — The International Image Interoperability Framework. Its Presentation Manifest describes Canvases and their painted resources; the Folio proposal relates them to native pages and passages.
- [Placement / occurrence](../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
