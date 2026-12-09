# Application and feature inventory

**AS-IS · baseline survey.** “Launcher” below means a declared command in the sampled desktop catalogue. Registration, flags and available services can affect admission. A named tool, view and knowledge object can share a product name. [Desktop catalogue and dispatch](../../src/application/desktop-applications.tsx) · [Application presentation contracts](../../src/feature-api/application-presentation.ts)

| Name | Evidence and current boundary | TRANSITION question |
|---|---|---|
| Flint | Launcher and [Document shell](../../src/features/flint/shell.tsx). Hosts tabs, passage navigation and shared editors. | Which explorer and view actions require a Flint host? |
| Scroll / Scrollspace | Launcher label Scroll, implementation scrollspace. Arranges occurrences in a separately saved Space and can edit shared Documents. [Space session](../../src/features/scrollspace/resource.ts) | Preserve independent launch, file and history boundaries. |
| Dialectic | Launcher, conversation/sequence coordination, attachments and graph views. [Conversation coordinator](../../src/features/dialectic/conversation-coordinator.ts) | Identify conversation authorship versus service submission, pending results and recovery. |
| Dossier | CARDex displays a Dossier tab with unavailable associations. The reviewed implementation does not establish a freestanding Dossier lifecycle. [Detail panes](../../src/features/cardex/details.tsx) | Does the object own material, curate references, or combine both? |
| Cavern | Desktop callback and startup context for opening/creating a managed folder, binding a server session and recovery. [Cavern startup](../../src/application/cavern-startup.tsx) | Separate chooser UI, durable context identity and scoped service access. |
| CARDex | Launcher, Entity instruments and saved graph queries for mentions, claims and relationships. [Detail panes](../../src/features/cardex/details.tsx) · [Query implementation](../../src/knowledge-sqlite/cardex-query.mjs) | Preserve separation between an Entity record and its instrument/window. |
| Quill | Launcher, SVG text composition, editable layers, native fallback and interchange. [SVG input](../../src/features/quill/input.ts) | Document the supported repertoire and how selection survives returning to native input. |
| Acetate | Named saved placeholder kept distinct from Quill. [Desktop catalogue](../../src/application/desktop-applications.tsx) | Obtain a brief before assigning capabilities. |
| Orb | Future graph interface named by the [presentation brief](../../docs/prompts/Universal%20Application%20Presentation%20Contract.md). | Clarify its relation to the launcher's Graph view of Flint. |
| Phosphor | Launcher, text and marks with spatial/prose screen settings. [Screen model](../../src/features/phosphor/model.ts) · [application port](../../src/features/phosphor/port.ts) | Identify projection fidelity and semantics specific to a character grid. |
| Thesis | Launcher, passage-to-Proposition transfer, provenance and graph serialisation. [Transfer and SQL conversion](../../src/features/thesis/model.ts) | Which edits copy a source and which retain live reference semantics? |
| Planetarium | Named as a graph consumer in the [Pivot assessment](../../PIVOT_ARCHITECTURAL_ASSESSMENT.md). Independent launch or module boundary unverified. | Identify a concrete workflow and entry point before assigning responsibility. |
| TEI Studio | Named as outside the CodeMirror investigation. TEI P5 import has its own conversion and registration. [Investigation](../../CODE_MIRROR_STANDOFF_INVESTIGATION.md) · [import feature](../../src/features/tei-import/index.ts) | Distinguish a planned editing environment from import fidelity. |
| Folio | Launcher and evidence for spreads, semantic reading and threads. [Folio reading report](../../FOLIO_III_SEMANTIC_READING_IMPLEMENTATION_REPORT.md) | Which properties belong to the spread, note or current reading surface? |

### Other capabilities visible across those tools

| Domain | Initial inventory and reference |
|---|---|
| Document structure and projection | Blocks, inline objects, owned relations, shared definitions, external references, pages, multiple mounts and virtual flows. [Canonical types](../../src/block-tree/types.ts) · [Virtual flow](../../src/rendering/virtual-text-flow.tsx) |
| Annotation and interaction | Typed CSS and SVG properties, shared annotations, CodeMirror source, input overrides, temporary highlights, multiple selections, copy/paste, undo and restoration. [Rendering overview](../../docs/architecture/SVG_AND_OVERLAYS.md) · [Source editor](../../STANDOFF_CODE_MIRROR_IMPLEMENTATION.md) |
| Discovery and semantics | Entity references, backlinks, Claims, graph relationships, source-bound evidence, search, retrieval and verified saved/live composition. [Knowledge baseline](../../docs/architecture/PERSISTENCE_AND_HISTORY.md) |
| Material and research | Reversible Blocks, Liminal Spaces, Ghosts, Portals, Pivot panels, tethers, sticky material, collections, trails and waypoints. [Composition inventory](../specifications/material-grammar.md) |
| Desktop alternatives and extension | Textual, canvas and spatial presentations, application and block contribution points, registered modes and effects. [Textual parity ledger](../../docs/development/textual-workspace/TEXTUAL_FEATURE_PARITY.md) · [Extension guide](../../docs/development/EXTENSION_ARCHITECTURE.md) |

These are evidenced entry points for later passes. They do not establish complete interaction parity or equal product maturity.

## Glossary

- [Registration](../ontology/glossary.md#term-registration) — A particular listener or extension entry installed with an owner.
- [Waypoint / Trail](../ontology/glossary.md#concept-waypoint) — A Waypoint identifies a navigable target. A Trail orders stops that reference Waypoints and can carry notes between them.
- [Vault / Cavern / Space](../ontology/glossary.md#concept-vault) — A Vault establishes storage and knowledge scope. Cavern startup selects a folder and session. A Scroll Space is an authored arrangement with its own binding and history.
- [Dossier](../ontology/glossary.md#concept-dossier) — The early archaeology treats a Dossier as a candidate collection of research material. The later proposal gives it an authored composition, navigation and revision of its own.
- [Flint](../ontology/glossary.md#term-flint) — The text editing application used as an editor-performance witness.
- [Folio](../ontology/glossary.md#term-folio) — A series of source-reading experiments.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
