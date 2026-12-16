# Where to look in the existing repository

| Stratum | Entry points | What it can establish, and where it stops |
|---|---|---|
| Orientation | [Developer guide](../../docs/README.md), [old/new model](../../docs/architecture/OLD_TO_NEW_MODEL.md), [repository map](../../docs/development/REPOSITORY_MAP.md) | Vocabulary and intended boundaries. Older descriptions of one canonical Cell per character predate compact and resident paths. |
| Historical editor | [Original Speedy](../../src/library/original/modules/speedy/editor-new-2.js), [TypeScript Cell](../../src/library/cell.ts), [property](../../src/library/standoff-property.ts), [standoff Block](../../src/blocks/standoff-editor-block.ts) | DOM correspondence, property endpoints, layout and rendering lifecycle. Presence in the tree alone does not establish the active Flint call path. |
| Desktop and applications | [Workspace assembly](../../src/application/workspace-session.ts), [launcher](../../src/application/desktop-applications.tsx), [feature registration](../../src/application/features.ts), [applications and features](../../src/features), [configuration](../../src/configuration.ts) | Inspect launchability, host ports, supported presentations and feature flags together. An icon or folder alone is weak evidence. |
| Canonical records and authoring | [Block tree](../../src/block-tree), [reactive editor](../../src/reactive-editor), [runtime](../../src/runtime) | Admission, commands, inverse operations, identity, selection and projection. Trace the actual edit type through bounded and generic paths. |
| Interaction and rendering | [Gateway and bindings](../../src/input), [renderers](../../src/rendering), [feature API](../../src/feature-api) | Mount resolution, scoped commands, geometry and owned registrations. Read the local adapter as well as the global listener. |
| Resource and time | [Native sessions](../../src/persistence/native-session.ts), [interchange](../../src/interchange), [history](../../src/history), [storage server](../../server/workspace-store.ts) | Current record, saved generation, portable copy and immutable historical evidence have different lifetimes. |
| Knowledge and services | [Fact extraction](../../src/knowledge), [SQLite knowledge](../../src/knowledge-sqlite), [service contracts](../../src/application-services), [server implementations](../../server/application-services), [retrieval](../../src/retrieval) | Distinguish authored knowledge from verified file-derived facts, queries and live contributions. Historical [SurrealDB material](../../surrealDB) documents another generation. |
| Design and delivery records | [Architecture documents](../../docs/architecture), [development investigations](../../docs/development), [material studies](../../docs/design/material-grammar), [qualification evidence](../../docs/qualification) | Use design records to find intent, delivery reports to locate runs, and current symbols to check applicability. |
| Technical experiments | [Lightweight Cells](../../experiments/lightweight-cells), [character host](../../experiments/inline-character-host), [DOM addressing](../../experiments/dom-addressing), [Quill](../../experiments/quill), [Folio](../../experiments/folio) | Alternatives, costs and rejected approaches. A prototype cannot by itself establish product behaviour. |
| Verification and fixtures | [Browser harnesses](../../scripts), [qualification sources](../../src/qualification), [recorded artifacts](../../artifacts), [tracked data](../../data) | Existing browser scenarios and test oracles can ground a specification. Data fixtures are evidence of wire shapes, not a normative schema. |

The source-reference catalogue selects symbols where changing an assumption could affect persisted material, identity, access to user work or typing cost. The earlier [architecture overview](../../docs/architecture/OVERVIEW.md) is especially helpful for canonical records and projection. Read it alongside the later [Cell qualification](../../RESIDENT_CELL_BOUNDARY_QUALIFICATION_REPORT.md) and [application lifecycle report](../../MUTABLE_APPLICATION_INDEPENDENCE_AND_LIFECYCLE_REPORT.md).

## Chrysalis authored source scope

Use the [revision-pinned Chrysalis coverage reconciliation](../atlas/representation-flow/README.md#checked-revisions-and-inventories) to identify stock modules, compatible and experimental providers, generated representations, fixtures and validation material. The Atlas traces the actual consumers and authority crossings for each module family. The repository tree remains the file inventory.

## Glossary

- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Qualification](../ontology/glossary.md#term-qualification) — Checks and evidence used to judge whether the stated requirements were met.
- [Registration](../ontology/glossary.md#term-registration) — A particular listener or extension entry installed with an owner.
- [Flint](../ontology/glossary.md#term-flint) — The text editing application used as an editor-performance witness.
- [Standoff](../ontology/glossary.md#term-standoff) — Storing an annotation separately from its source text and tying it to a range or point.
- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
