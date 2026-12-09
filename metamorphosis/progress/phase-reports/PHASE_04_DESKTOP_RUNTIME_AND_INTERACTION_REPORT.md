# Phase IV · Desktop architecture, application runtime and interaction infrastructure

**Submitted for human architectural review.** Source baseline `ca2fd430dd031dcdca0b88e96addafb2b1b464f4`. The human architect approved Phase III and authorised this documentary investigation. [Phase IV directive](../../constitution/phase-iv-directive.md)

### Executive summary

A Window can be raised without receiving keyboard focus. A minimised paper can release its DOM while its dirty Document and history remain resident. Scry can move keyboard focus to a search field and still bind the words the researcher originally selected. These three cases establish why a Window, application session, mounted occurrence, selection owner and mutation authority need distinct lifetimes. The specification names those distinctions where they change observable behaviour. [Window and session models](../../specifications/desktop-runtime.md) · [Scry trace](../../atlas/interaction-workflows.md#scry)

The proposed input contract has one rule across interfaces: establish the eligible owner, preserve native behaviour where appropriate, and execute an accepted action once. An SDK may handle local input and explicitly delegate Save. A menu, Pivot panel or authorised AI can request an operation directly. Local typing needs neither a global command search nor an application-wide broadcast. The exact override rules for modal surfaces, environment shortcuts and composition still need human review. [Input and command contracts](../../specifications/interaction-runtime.md) · [Interaction hot path](../../verification/desktop-workloads.md)

### What the formal model adds

Twelve typed relationships name their ends, ownership, lifecycle effects and qualified multiplicities. Twenty-two Architectural Witnesses explain propositions evidenced by code, consumers, tests and historical qualifications. Each links back to an anchor at the inspected revision. The source index provides a reverse link. The verification index connects the same records to constitutional principles, decisions, contracts, UX regions and falsifying cases. [Definitions](../../ontology/runtime-passports.md) · [Relationships](../../ontology/runtime-relationships.md) · [Witnesses](../../archaeology/witnesses.md) · [Reverse trace](../../verification/runtime-traces.md)

**TRANSITION · representative class view.** The host multiplicity counts an admitted, mounted occurrence. An authored Block can have no mounted occurrence. An owner-modal surface may disappear with its Window while the Document remains available elsewhere.

```mermaid
classDiagram
 class WIN
 class SURFACE
 class HOST
 class OCC
 class BLOCK
 WIN "0..1" -- "0..*" SURFACE : accommodates RX02
 HOST "1" -- "0..*" OCC : hosts RX04
 OCC "0..*" --> "1" BLOCK : presents RX12
```

**TO-BE · focus restoration.** A bookmark preserves the intended logical source only while its evidence remains valid. Returning focus is a conditional request to the current host.

```mermaid
sequenceDiagram
 participant E as Editor occurrence
 participant S as Scry
 participant K as Entity service
 participant D as Document authority
 E->>S: Capture source and wording policy
 S->>K: Query with scope and generation
 K-->>S: Candidates
 S->>D: Bind chosen Entity if source still valid
 D-->>E: Accepted change and local history
 S-->>E: Restore eligible editing context or release
```

### Discoveries and consequences

| Domain | What the evidence establishes | Consequence or limit |
|---|---|---|
| Desktop and Windows | WindowRegistry tracks rank, observed focus, visibility, generation and modal counts. WindowLifecycle applies DOM focus and close guards. Persisted arrangement descriptors represent a smaller, durable selection of state. | Preserve actual focus observation, guarded close and stale-release rejection. Give app-specific launch and retention policy an owner. A restored descriptor cannot replay a live modal, pending write or DOM focus handle. [W01–W07](../../archaeology/witnesses.md#w01) |
| Application lifecycle | Registration, instance discovery, admission and presentation availability are distinguishable. A general-purpose host can acquire an existing resource. A retained session can survive hidden-paper release. | A host slot may need an identity or lease; a separate session service is justified only where lifecycle requires it. Eager feature registration and runtime mounting have different costs. [App lifecycle](../../specifications/desktop-runtime.md#apps) |
| Hosting and Block Sovereignty | Spread has intrinsic rendering. Some Folio occupant registrations share a feature gate with specialist support. Quill feature setup registers its type and tools. Scroll can operate without a mounted Flint. | Keep intrinsic behaviour available to compatible hosts, preserve explicit passive/edit admission and avoid hidden specialist dependencies. Complete compatibility for every host/type pairing has not been established. [Hosting matrix](../../specifications/desktop-runtime.md#hosts) |
| Transfers and restoration | Preparing another occurrence can succeed even when transferring a retained session is forbidden. Reconstruction qualification identified separate Save routing, session-reference and exact-source Return obligations. | A failed transfer preserves the source. A reconstructed replacement requires additional proof before it can be offered as equivalent. [Transfer evidence](../../archaeology/witnesses.md#w08) · [Reconstruction qualification](../../../docs/development/window-manager/MUTABLE_WINDOW_MANAGER_RECONSTRUCTION_QUALIFICATION.md) |
| Embedded input and history | Event path, current owner lease, SDK focus, composition and popup state all affect eligibility. Standoff CodeMirror has occurrence-local SDK state and reconciles canonical changes. Quill's SVG input has a narrower composition path. | Keep local fast paths and single acceptance. An unrelated Document Undo must never be a fallback for an accepted SDK operation. The standoff CodeMirror UI delegates history to its editor repository. Which edit Undo should reverse after another Document or occurrence commits remains open, as does full platform IME/accessibility verification. [Ownership and history](../../specifications/interaction-runtime.md#precedence) |
| Commands and notifications | CommandRegistry rechecks authoring and lifecycle permits at execution. ModelEventBus has category-wide subscribers. AnnotationRangeEvents also supports keyed consumers. | Preserve action-time admission. A notification cannot confer mutation authority. Qualify broad fan-out with work counters before retaining it on the editing path. [C01–C10](../../specifications/interaction-runtime.md#commands) |
| Addressability | Scoped identities, file bindings, native or saved passage proofs and app-specific reveal paths already exist. CARDex inspects Claim evidence and navigates from Mentions. The semantic service can resolve evidence. | A general direct evidence-row navigation request and host-neutral presenter are proposals. Preserve source proof across host choice; distinguish historical, missing, ambiguous and forbidden. URI syntax and indexing remain open. [Addressability](../../specifications/resource-addressability.md) |

### Representative witnesses and workflows

W01 records how the registry distinguishes raise from observed focus. W03 qualifies that definition with the actual focus and modal consumer, W04 adds historical and current geometry, and W21 measures what happens when a hidden paper releases its presentation. For Cells, W16 links historical geometry and occurrence-local addressing to tests, while W17 shows a different SDK representation reconciling at the resource boundary. Together these witnesses explain why neither persistent DOM references nor permanent shared Cells are a prerequisite for a desktop resource. [Window witnesses](../../archaeology/witnesses.md#w01) · [Cell and SDK witnesses](../../archaeology/witnesses.md#w16) · [Performance witness](../../archaeology/witnesses.md#w21)

The principal workflow traces sixteen stages from text selection into Scry and back. Six further cases cover entering and leaving CodeMirror, editing a Claim in Pivot, switching Flint/Scroll, navigating from CARDex, minimising/restoring a Window and accepting or rejecting an AI proposal. The region maps show which control owns input, where a command acts and what is released on dismissal. [Workflows](../../atlas/interaction-workflows.md) · [Eight UX anatomy diagrams](../../atlas/desktop-anatomy.md)

### Performance and outstanding contradictions

In a historical Flint/Scroll comparison, releasing the minimised paper eliminated all 40 hidden text mutations while two Document sessions remained resident. Handler p95 moved in opposite directions for compact and expanded representations. This supports eliminating that hidden work; it cannot establish a general latency improvement. The ownership qualification separately recorded zero unrelated mount enumeration in its classification fixture. The updated plan separates cold startup, activation, input handling, explicit knowledge queries, gesture/geometry handling, background retention and last-owner release. No new benchmark was run in Phase IV. [Recorded workload conditions and measurements](../../verification/desktop-workloads.md)

Three potential contradictions require attention in later work. An intrinsic renderer can still be coupled to a specialist feature's registration. A universal input policy can acquire app-specific branches in its gateway. A short-lived overlay can legitimately hold an element or Range, yet that handle cannot prove durable selection identity after unmount. The proposed amendments address admission, scoped input and source proof respectively. The human decisions on Blocks, Cells, semantic independence, Mutability, local authority and asynchronous collaboration remain the basis for review. [Decision register](../../decisions/register.md) · [Modelling conventions](../../atlas/modelling.md)

### Human decisions and recommended reading order

1. Read the [desktop specification](../../specifications/desktop-runtime.md) beside the [UX anatomy](../../atlas/desktop-anatomy.md). Decide instance reuse, durable restoration, suspension and exact-source Return requirements. [Q23](../open-questions.md#q23) · [Q25](../open-questions.md#q25)
2. Read the [input protocol](../../specifications/interaction-runtime.md) and [Scry workflow](../../atlas/interaction-workflows.md#scry). Decide which modal or environment actions can override an embedded owner, and how history/grants behave under interleaving. [Q24](../open-questions.md#q24) · [Q28](../open-questions.md#q28)
3. Review [resource navigation](../../specifications/resource-addressability.md) and the [historical cost evidence](../../verification/desktop-workloads.md). Decide which version and host a reference can promise and which subscriptions deserve retention. [Q26](../open-questions.md#q26) · [Q27](../open-questions.md#q27)
4. Use the [formal entity definitions](../../ontology/runtime-passports.md), [relationship catalogue](../../ontology/runtime-relationships.md), [witness catalogue](../../archaeology/witnesses.md) and [trace index](../../verification/runtime-traces.md) to test a proposition against multiple kinds of evidence.

### Deliverable coverage

| Directive §37 | Principal deliverables |
|---|---|
| 1–5 | [Modelling and formal definition conventions](../../atlas/modelling.md), [typed relationships](../../ontology/runtime-relationships.md), [Architectural Witnesses](../../archaeology/witnesses.md), [reverse source index](../../archaeology/reference-anchors/INDEX.md#a73), [behavioural trace index](../../verification/runtime-traces.md) |
| 6–12 | [Desktop, Window lifecycle, application runtime, Block registration, hosting and capabilities](../../specifications/desktop-runtime.md) |
| 13–18 | [Input gateway and precedence, embedded editors, command and event contracts](../../specifications/interaction-runtime.md), [focus and selection preservation](../../atlas/interaction-workflows.md#scry) |
| 19–21 | [Universal addressability](../../specifications/resource-addressability.md), [seven end-to-end workflows](../../atlas/interaction-workflows.md), [eight UX anatomy schematics](../../atlas/desktop-anatomy.md) |
| 22–25 | [Interaction hot path and performance evidence plan](../../verification/desktop-workloads.md), [expanded passports](../../ontology/entity-catalogue.md#shell), [source anchors](../../archaeology/reference-anchors/INDEX.md#a73) |
| 26–28 | [Hierarchical maturity ledger](../entity-coverage.md#runtime), [question register](../open-questions.md#q23), [revised programme](../investigation-programme.md) |

### Documentation verification

| Check performed | Result |
|---|---|
| Local Markdown links, explicit anchors, heading fragments and navigation | All 2,026 local links resolved. All 63 Markdown files were reachable from both the workspace README and the Atlas index. No duplicate explicit anchor was found within a file. |
| Formal references and source traceability | Verified unique definitions for 12 RX relationships, 22 Witnesses, 10 command contracts and nine verification cases. Checked the bidirectional W ↔ source-anchor and W ↔ relationship links for every witness, all named RX references in diagrams, and the complete sixteen-stage Scry trace. |
| Diagram renderability | Rendered all 82 Mermaid diagrams with the existing Mermaid installation and headless Chrome. Each produced a nonempty SVG without a renderer error. The eight anatomy schematics are Markdown text figures. |
| Ownership and decision consistency | Compared the register, passports, lifecycle models and workflows for focus versus raise, lease versus resource, typed reference versus location, provisional versus accepted edits, and observed versus proposed source navigation. Reviewed Phase III approval and Phase IV proposal status against the supplied directive. |
| Scope and source integrity | Compared the archived directive byte-for-byte with the attachment. All 28 new or updated project documents are Markdown under metamorphosis/. Git whitespace checks passed. |

This was documentation verification. The evidence for product behaviour consists of repository source, test definitions and earlier qualifications. Native IME, screen-reader behaviour, general AI authorisation, host-neutral evidence navigation and performance budgets require subsequent product or human verification.

### Proposed Phase V

Investigate the core standoff text editor. Follow one character through logical text, resident Cell, mounted SPAN, selection and annotation endpoints, mutation, layout invalidation and incremental rendering. Reuse the witness convention to compare historical implementation, current authority, different occurrences, consumers and bounded-work tests. Carry forward unresolved coordinate, affinity, IME and history questions. Phase IV stops here for human review. [Investigation programme](../investigation-programme.md)

## Glossary

- [Registration](../../ontology/glossary.md#term-registration) — A particular listener or extension entry installed with an owner.
- [Relationship](../../ontology/glossary.md#concept-relationship) — Explicit, scoped connection among referents.
- [Witness](../../ontology/glossary.md#term-witness) — In the archaeology records, a witness states what a cited artifact demonstrates and where that inference stops.
- [Command / Event](../../ontology/glossary.md#concept-command) — A command requests an operation that an owner can refuse. An event reports input or something that occurred.
- [Anchor](../../ontology/glossary.md#concept-anchor) — A position with affinity, or a durable locator of an object/passage.
- [Qualification](../../ontology/glossary.md#term-qualification) — Checks and evidence used to judge whether the stated requirements were met.
- [IME composition](../../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
