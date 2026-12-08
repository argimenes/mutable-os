---
id: CHRYSALIS-I-REVIEW
model: TRANSITION
status: submitted-for-human-architectural-review
baseline: 408315f035748c13d7d3e9a6427a72b02354c060
---
# Chrysalis I · Requirements and technical design review

**Decision requested, 8 December 2026.** Review a first incarnation in which a researcher can open a spatial Workspace, edit and annotate text in a draggable Window, explicitly save the Document, and reopen both content and arrangement after restart. The strongest test is to close that Window and undo the same edit from a second client or a headless application. If that requires a surviving DOM node, the design has failed.

## Executive summary

- **One authority per owned entity.** Resolve a scoped Block identity through its owner. Simultaneous requests for siblings join one file load. A Window presents an Application, an Application opens a Document, and the Document owns its content. Closing the Window can release a whole client tree without disposing of the Document.
- **One author of the edit outcome.** The Text Block supplies text and annotation semantics. The Document admits a single reversible transaction. Its clients receive the actual splice and descriptor outcomes, patch their own Cells and map their own selections. This makes the same Undo work after its authoring client closes. A local agent uses the same command admission.
- **Three SDK contracts.** The foundational Blocks, five Block Property types and four Standoff types use the public registrations. A heading changes authored semantics. A font-size override may apply to just one saved occurrence. A red underline has an identified scalar range and a client-local SVG path. A module withdrawal must preserve all three sorts of authored records.
- **Two coherence deadlines.** Publish valid text, range outcomes, history and dirty state at commit. Show local text and caret immediately. Share measured line fragments at the next valid layout, with separate underline lanes on overlap. Establish a zero-unrelated-work gate before tuning latency.
- **Two manual save boundaries.** Workspace JSON records occurrences, placement and verified file hints. Document JSON records its complete owned graph. A successful save advances the baseline only to the state actually written. Review the proposed wire profile and its implications for current Mutable files before authorising a same-filename writer.

**Decide before construction** which native file profile to qualify, whether the proposed scalar units and consumed-range policy meet authoring needs, and whether the proposed division of Workspace, Application and Window authority is acceptable. **Decide from experiments** which Cell sequence and canonical endpoint index to ship, how Arabic shaping constrains DOM materialisation, how many underline lanes fit, and which input/render budgets hold on representative hardware. The review below gives alternatives and consequences.

## Review package

| Pass and artefact | What the reviewer can inspect |
|---|---|
| A · [Functional and non-functional requirements](requirements.md) | 20 mandatory functional and six non-functional outcomes, observable acceptance, principle traceability, additions and exclusions |
| B · [Type Atlas](types.md) | Identity scopes, wire and resident declarations, client materialisations and the five foundational Blocks |
| C · [Service Atlas](services.md) | Dependency diagram, public ports, concurrent resolution, lifecycle and circular dependency analysis |
| D · [Three SDKs](sdk.md) | Registration schemas, reciprocal roles, type library, Property cascade and extension withdrawal |
| E · [Mutation and transaction protocol](transactions.md) | Command gate, reversible vocabulary, annotated replacement and structural inverse, history and incremental delivery |
| F · [Persistence](persistence.md) | Linked Workspace and Document examples, JSON Schema, file binding, conditional replacement, migrations and restart cases |
| G · [Algorithms and cadences](algorithms.md) | Cell sequence alternatives, units, boundary indexes, reflow, stable lanes, cost and trust boundaries |
| H · [Interaction sequences](sequences.md) | Fourteen end-to-end sequence diagrams, failure-path pseudocode and gesture semantics |
| I · [Experimental register](experiments.md) | Ten disputes with candidates, discriminating experiments and decision criteria; repeatable instrumentation and provisional performance budgets |
| J · [Incremental roadmap](roadmap.md) | Dependencies, risks, qualification gates and separate product, architecture and extension demonstrations |

For a short review, read the worked replacement in E, inspect those same two files in F, then challenge the five decisions at the end of this page.

## AS-IS evidence and limits

Baseline for the source witnesses is Mutable checkout `408315f035748c13d7d3e9a6427a72b02354c060`, including its retained academic Codex sources. These observations establish behaviours or design counterexamples. None measures Chrysalis.

| Source witness | Observation and consequence for the proposal |
|---|---|
| Original SPEEDy, calculateCellOffsets / hasOffsetChanged | Retains previous offsets and measures cell geometry in a coordinated pass. Endpoint-position comparison can miss an interior rewrap. Preserve measurement reuse; qualify a narrower pass with a full fragment oracle. [Geometry pass](../../../src/library/original/modules/speedy/editor-new-2.js#L3056) · [Comparison](../../../src/library/original/modules/speedy/editor-new-2.js#L579) |
| Academic Codex page-label render.batchUpdate | Reads the start node's cached y and appends labels using a DocumentFragment. That second consumer illustrates the value of shared measurements; its DOM addresses belong to one occurrence. [Codex renderer](../../../codex.netcore-master/Codex2.Web/wwwroot/Scripts/app/tags/style.js#L243) |
| Mutable ResidentCells.characterAt / plan and mapStandoffPropertiesForReplacement | Indexed access, a planned splice and existing range mapping supply parity and cost controls. The interchange helper uses inclusive properties. Make source-coordinate conversion explicit before comparing outcomes. [Resident sequence](../../../src/block-tree/resident-cells.ts#L242) · [Range mapping](../../../src/interchange/ranges.ts#L37) |
| Mutable captureNative / nativeEnvelope / decodeNative | Captures explicit ownership while excluding reference targets; the current native envelope uses mutable-document and version 1. Its capture code traverses repository records. Keep such traversal at explicit persistence boundaries, review compatibility before reusing the envelope. [Capture](../../../src/persistence/native-resource.ts#L28) · [Native profile](../../../src/persistence/native-resource.ts#L134) |
| Mutable minimal-type-compatibility “direct semantic TextBlock limit” | The existing fixture distinguishes a retained semantic typename from a qualified native text representation. A new SDK registration must demonstrate cold reopen and editing through its advertised family. [Negative fixture](../../../src/block-tree/minimal-type-compatibility.test.ts#L58) |
| Mutable Flint typing benchmark | The browser harness opens the Michelangelo-letter fixture and distinguishes headless frame timing from display latency. Use its real input route as a comparison with independently reported headless algorithm costs. [Harness](../../../scripts/benchmark-flint-typing-browser.mjs) |

## TRANSITION · proposed amendments and trade-offs

The Constitution's approved ADR-001–007 retain their recorded scope. ADR-008–010 and EXT-REV-01–05 are proposals with distinct review histories. The slice adopts working hypotheses only for its own design. No existing ADR changes status in this submission. [Decision register](../../decisions/register.md) · [Engineering requirements](../../constitution/engineering-requirements.md)

| Atlas boundary or tension | Alternatives and implications | Recommended disposition and discriminating evidence |
|---|---|---|
| SHELL / WIN / APP. Phase IV treats WIN as a runtime container and APP as a registered definition. The brief calls them Blocks. | Persist live window/session objects and risk saving host dependencies; or persist identified configuration Blocks and recreate live registrations. App-owned Window composition also makes a headless session depend on chrome. | Propose configuration Blocks owned by Workspace, separate app definition/session, and non-owning presentation edges. Restore placement, then run the same edit after releasing the last Window. [Runtime passports](../../ontology/runtime-passports.md) · CX09 |
| RESOURCE / DOC / OCC. An Atlas placement can identify a structural edge; a saved presentation may also require identity. | One universal “Block ID” aliases entity, edge and mount. A new file per Block complicates a complete manual Document save. A globally indexed Block UUID requires a discovery service at cold lookup. | Use owner-qualified Block IDs, edge IDs and occurrence keys with live generations. Resolve one owner graph; allow legal reference cycles and stop recursive presentation locally. Qualify move/copy/rebind before extending to transclusion. [Resource model](../../ontology/resource-model.md) · CX06 |
| DS01 / DS03 / ADR-010. Shared character storage is optional in Phase V. The brief specifically puts Cells in clients and requires zero-client editing. | An authoritative Cell chain simplifies native endpoint maintenance but taxes headless operation. Sharing client sequences reduces memory but complicates independence and disposal. | Make the Text Block's logical descriptors readable with no Cells. Require independent native sequences in the dual-client experiment. Measure the extra memory and range maintenance against compact canonical anchors. [Core editor](../core-editor.md) · CX01/CX02/CX04 |
| ADR-008/009. Numeric annotations need an explicit unit and policy when their text is consumed. | UTF-16 is convenient for DOM and can split surrogates. Grapheme indices can change with an adjacent mark. Retaining a fully replaced style can unexpectedly transfer meaning to new text. | Propose scalar offsets, grapheme-safe gestures and default retirement on full replacement. Clients receive one authoritative outcome. Treat points, scholarly review and grouped segments as separate future cases. [Character-level traces](../../atlas/microarchitecture/core-mutation-traces.md) · CX03/CX07 |
| PROP / EXT-REV-01/02 / DS13. A range renderer cannot declare a heading's whole-Block meaning or occurrence-specific precedence. One-sided slots can admit incompatible participants. | A Property superclass or arbitrary callbacks could conceal distinct lifetime, range and validation costs. Hardcoded built-ins require privileged changes. | Share typed registration metadata and transactions; keep three public descriptors, reciprocal role admission and declared invalidations. Test a new Block plus both Property kinds with no core edits. [Relational contracts](../relational-contracts.md) · CX08 |
| MUT / EXT-REV-03. A Block owns its intrinsic semantics while history must span coherent edits to several Blocks. | Per-Block stacks cannot undo a structural operation as one action. An all-owner coordinator requires cross-file crash recovery. Broadcasting only commands duplicates boundary decisions. | Stage one owner-wide transaction with ordered per-Block outcomes, inverse preimages, monotonic revisions and scoped recovery. Refuse cross-owner atomic batches. Workspace placement uses its own history. [Synchronisation](../block-synchronisation.md) · CX04/CX07 |
| STORE / DS08. Existing Mutable files and an experimental graph schema may share a filename suffix. Content edits can race a manual save. | Reuse native wire through a qualified codec, or introduce a distinguishable profile. Silently rewriting an existing native file under an unqualified writer risks loss. | Trial a discriminated Chrysalis profile for new files. Qualify same-format round-trip or keep existing input in recovery. Require destination-bound capture, verified replacement and saved history token. [Compatible files](../../../src/persistence/compatible-document.ts) · CX06 |
| GEOM / CC02. Historical broad measurement is easy to reason about; a global scheduler would include dormant consumers. | Eager whole-editor reads simplify hit testing but charge every keystroke; isolated consumers duplicate forced layout. Path displacement can minimise lane height but is harder to read at crossings. | One occurrence-local frame pass, retained old/new fragments, stable lanes and explicit overflow. Use real font/width/scroll controls and count layout reads. Keep temporary ranges on the existing decoration path. [Cadence passports](../../atlas/coherence-cadence-passports.md) · CX05/CX10 |

**Coverage outside the slice.** The Atlas also describes the knowledge graph, Folio, Dossier, DCP, retrieval, Material Grammar and exchange. They supply boundary tests: a reference can outlive its target, a reader can lack its provider, a proposal needs current local authority, and external evidence can have a different owner. This design needs no graph persistence, model provider, query planner, cross-owner transaction service or scholarly reattachment policy to edit a Document. Those questions remain with their existing owners. [Atlas map](../../atlas/INDEX.md) · [Extension-first audit](../../atlas/extension-first-audit.md) · [Requirements readiness](../../verification/requirements-readiness.md)

## Decisions for the human architect

1. Accept or revise Workspace ownership of Window/Application configurations, scoped IDs and owner-keyed resolution. Specify whether moving a Block *between* Documents must preserve a globally addressable entity in a later slice.
2. Accept or revise scalar half-open wire bounds, grapheme-safe input, LF for the first Enter binding, and the four registered formatting types' replacement policies.
3. Choose the initial file profile and compatibility promise. Identify which existing native fixtures, if any, require editable same-filename Save at the first gate.
4. Accept or revise Document-level linear history, cross-owner refusal, occurrence property precedence and opaque-type recovery. Decide whether the initial undo grouping and selection-restoration rules match the intended two-client experience.
5. Endorse the order of experiments and the product, architecture and extension gates. Leave the Cell data structure, DOM run mapping, lane overflow and numeric performance budgets provisional until representative evidence is recorded.

Record dispositions and experimental findings through the [question register](../../progress/open-questions.md#q51), [coverage matrix](../../progress/specification-matrix.md) and [data structure passports](../../atlas/data-structure-passports.md). This submission stops at the design review.
