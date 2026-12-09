---
id: CHRYSALIS-I-REVIEW
model: TRANSITION
status: submitted-for-human-architectural-review
baseline: 408315f035748c13d7d3e9a6427a72b02354c060
---
# Chrysalis I · Requirements and technical design review

**Refined design submitted for review · 8 December 2026.** A researcher corrects an annotated word in a resizable Window. The annotation follows the correction. Its other segment, in a second Text Block, keeps its identity and position. A headless caller can apply and reverse the same edit while both Blocks are offscreen. The [disposition report and traceability matrix](refinement.md) identify the approved decisions, outstanding questions and qualification gates.

**Current allocation.** I1 is complete. The numbered design sections below preserve detailed contracts and historical proposals. Use the revised increment plan and matrix for delivery timing, evidence reuse and exclusions. [Roadmap](roadmap.md) · [Requirement allocation](allocation.md) · [I2 review brief](i2-brief.md)

## Try the prototypes

The I1-C experiment embeds the native editor in a SolidJS component. Close the editor, use **Append punctuation**, then reopen to see the same Document. [Open the SolidJS experiment](../../chrysalis-i/html/i1-solid.html) · [I1-C qualification and review guide](../../chrysalis-i/CONSOLIDATION.md)

[Open the authorised I1 trial editor](../../chrysalis-i/html/i1.html). Select the pink or blue text, type over it and undo. The range inspector shows the new scalar gaps after each accepted edit. [Source and qualification record](../../chrysalis-i/REVIEW.md)

[Open the two interactive text prototypes](../../../atlas-viewer/prototypes/chrysalis.html) in the local Atlas. In the compact Document experiment, replace “Second”, close the first occurrence, and undo. In the Cell endpoint experiment, replace “bc” and inspect the surviving ranges. Both run earlier repository algorithms on disposable data. The Cell experiment's removal of a fully consumed range illustrates the behaviour superseded by this refinement. [Compact Document experiment](../../../scripts/compact-canonical/README.md) · [Cell endpoint source](../../../experiments/lightweight-cells/cells.mjs)

## Executive summary

- The Document owns Standoff semantics and segment records. A segment anchors a range or intentional point in exactly one owned Text Block. The I1-D engine uses Block-local sparse endpoints and an indexed overlap query. The numeric scan remains the reference oracle. Ordinary typing never visits unrelated Blocks.
- Complete replacement preserves the Property and anchors its consumed segment to the replacement by default. Pure deletion and explicit annotation removal have separate policies. One Document transaction carries explicit outcomes and inverses independent of client lifetime.
- A versioned type key, composable capabilities and reciprocal relationship rules permit text, composition and asset behaviour in the same Block. A custom bracket renderer, contextual input handler, Block Property effect and line effect exercise public SDK surfaces.
- Demand drives Block mounts, intra-Block text windows and Standoff resources. Clients retain logical selection and may retain useful geometry after DOM eviction. Session/client ephemeral layers bulk-replace search results without changing Document history or persistence.
- The versioned Chrysalis profile uses filesystem storage through a narrow asynchronous port. One local authority handles resident and backend edits. Headless find-and-replace commits a batch, not a sequence of independent saves.
- Demonstrate the first visible Workspace–Window–Application editing path immediately after minimal registered mutation works. Compare simpler representations first and qualify both long-single-Block and many-Block Documents through one million characters.

## Review package

**SemanticInput · contract only.** A standalone form can host one registered Text Block, keep its draft in a transient Document and receive a plain or annotated value on commitment. The assessment identifies the storage and Application dependencies to make optional, the service attachment port and the future twenty-field qualification. [Architectural assessment and proposed interfaces](semantic-input.md)

**Contract addition · character rendering and ephemeral syntax highlighting.** A registered Standoff type may supply the inline glyph. The first applicable provider in application order wins; augmentations can still draw alongside it. Language extensions can analyse authoritative text headlessly and patch their own compact token layers. Both contracts and their four qualification scenarios are deferred from I.1 construction. [Standoff SDK](sdk.md#glyph-substitution) · [Syntax layers](sdk.md#syntax-layers) · [Rendering and invalidation](algorithms.md#glyph-damage)

**Contract addition · managed Text Ranges and Text Layers.** Follow an autocomplete delimiter from client-only text to authored punctuation and back through Undo. The contract also covers generated labels, point markers and future projections. Implementation is deferred. [Specification and worked trace](text-layers.md)

| Pass and artefact | What the reviewer can inspect |
|---|---|
| A · [Functional and non-functional requirements](requirements.md) | Original and refined functional/non-functional outcomes, observable acceptance, principle traceability, additions and exclusions |
| B · [Type Atlas](types.md) | Identity scopes, wire and resident declarations, client materialisations and the five foundational Blocks |
| C · [Service Atlas](services.md) | Dependency diagram, public ports, concurrent resolution, lifecycle and circular dependency analysis |
| D · [Three SDKs](sdk.md) | Registration schemas, reciprocal roles, type library, Property cascade and extension withdrawal |
| E · [Mutation and transaction protocol](transactions.md) | Command gate, reversible vocabulary, annotated replacement and structural inverse, history and incremental delivery |
| F · [Persistence](persistence.md) | Linked Workspace and Document examples, JSON Schema, file binding, conditional replacement, migrations and restart cases |
| G · [Algorithms and cadences](algorithms.md) | Cell sequence alternatives, units, boundary indexes, reflow, stable lanes, cost and trust boundaries |
| H · [Interaction sequences](sequences.md) | Thirty end-to-end sequence diagrams, failure-path pseudocode and gesture semantics |
| I · [Experimental register](experiments.md) | Seventeen experiments with candidates, discriminating experiments and decision criteria; repeatable instrumentation and provisional performance budgets |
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

## Review status

The architect approved the dispositions recorded in §3 of the refinement brief. The updated A–J suite gives them concrete wire, command, publication, viewport and extension contracts. The detailed policies for a last segment, future ownership transfer, projection mapping and geometry retention remain scoped to their stated maturity. [Disposition and outstanding decisions](refinement.md) · [Atlas decision register](../../decisions/register.md#chrysalis-refinement)

Locality, extension-first construction, local authority, temporal leverage and human-readable responsibilities govern the slice. Demand-driven materialisation and the independent lifetime of presentation geometry refine those principles. Knowledge-graph persistence, cloud adapters, symbolic rename, full transclusion, distributed editing and Scroll LOD stay with future investigations. [Constitution](../../constitution/principles.md) · [Qualification gates](roadmap.md)

## Glossary

- [Correctness oracle](../../ontology/glossary.md#term-oracle) — An independent way to compute an expected result, such as applying scalar edits to a plain array.
- [Qualification](../../ontology/glossary.md#term-qualification) — Checks and evidence used to judge whether the stated requirements were met.
- [Mutable](../../ontology/glossary.md#term-mutable) — The authoring environment and SDK investigated by Project Metamorphosis.
- [Block](../../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Standoff](../../ontology/glossary.md#term-standoff) — Storing an annotation separately from its source text and tying it to a range or point.
- [Document](../../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
- [Ephemeral Property layer](../../ontology/glossary.md#term-property-layer) — A proposed SDK lease groups temporary highlights, tokens or other annotation effects for a client or Document session.
