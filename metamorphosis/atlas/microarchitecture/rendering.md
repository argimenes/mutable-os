# Geometry belongs to a mounted occurrence

### Map 8 · Two consumers ask for the shape of the same passage

**TO-BE · presentational, operational and performance · L2–L4.** Scope is one mounted text flow and its annotation container. Arrows describe inputs to a shared geometry contract. Its invalidation granularity is a hypothesis. [Historical offsets](../../archaeology/reference-anchors/INDEX.md#a13) · [Current range fragments](../../archaeology/reference-anchors/INDEX.md#a21) · [Existing session decorations](../../archaeology/reference-anchors/INDEX.md#a22).

```mermaid
flowchart LR
    SPAN["SPAN · mounted character addresses"] --> GEOM["GEOM · valid local fragments"]
    Layout["Wrapping, font, transform and layout generation"] --> GEOM
    PROP["PROP · authored range and style"] --> Draw["Annotation shape"]
    GEOM --> Draw
    Preview["Session preview or selection"] --> Temp["Temporary SVG range"]
    GEOM --> Temp
    GEOM --> Hit["Caret and hit testing"]
    Draw --> Surface["Occurrence-local annotation surface"]
    Temp --> Surface
```

**AS-IS.** Speedy kept current and previous cell/container offsets and compared endpoint positions before rendering. Its frame callback swept containers and Cells. The current standoff renderer can measure a native Range, convert rectangles to local fragments, merge compatible fragments on a line, share an origin and reuse unchanged keyed SVG shapes. DirectCharacterCells keeps stable nodes in a mounted flow. The two systems establish different results. A complete persistent, shared per-Cell cache across all current consumers is unproven. [Historical comparison](../../archaeology/historical-lessons.md)

| Invalidation cause | TO-BE minimum obligation |
|---|---|
| Text edit, font/style or inline object size | Invalidate the affected address or run and the lines whose wrapping can change. A range spanning the insertion can change shape even if both endpoints survive. |
| Width, font load, zoom, transforms | Check the occurrence's layout generation and coordinate transform. Reflow may legitimately invalidate the whole mounted paragraph. Justify any wider propagation. |
| Scroll | Local SVG moves with the text's annotation container. Translate pointer/client coordinates at the boundary. Reuse valid local fragments as content scrolls. |
| Remount, hidden peer or disposal | Key by occurrence and generation. Release addresses, observers and pending callbacks. Reacquire geometry on reveal if invalid. |
| Two consumers in one frame | Resolve dirty dependencies, read layout before writing SVG, compare previous output and retain identical shapes. A cache miss never licenses reading an unrelated Document. |

**TO-BE contract.** Request fragments for a versioned logical range in a named occurrence and coordinate space. Return current visual fragments or an explicit unavailable/pending result. The consumer needs no Cell internals. Preserve discontinuous bidi fragments, line wraps and zero-width caret positions. Read-only projections, virtualised blocks and terminal grids can supply different geometry or declare unsupported effects. Expose a lower-detail representation only where it preserves the author's requested task. Keep active input, composition and native selection mounted through interaction.

**TRANSITION.** Prefer valid shared measurements, bounded invalidation and visible occurrence accounting. The [historical two-host and Portal measurements](../../../SHARED_OCCURRENCE_PERFORMANCE_QUALIFICATION_REPORT.md) separate cost for related visible peers from unrelated peers. Measure user-visible frame delivery and work counts separately. [Future experiment](../../verification/evidence-plan.md) · [Question Q6](../../progress/open-questions.md#q6)

**Passports** · [VIEW](../../ontology/entity-catalogue.md#view) · [GEOM](../../ontology/entity-catalogue.md#geom) · [SPAN](../../ontology/entity-catalogue.md#span)

**Strategic measurement.** Follow a Cell insertion through Speedy’s cached navigation and decoration paths, then compare the proposed six-stage pass and its phase-specific verification. [Historical trace](../../archaeology/core-editor-lineage.md#strategic-measurement) · [Frame contract](../../specifications/core-editor-occurrences.md#frame-pass) · [Four engineering strengths](../../constitution/principles.md#speedy-strengths) · [Phase VIII measurements](../../verification/core-editor-workloads.md#frame-cost)

## Chrysalis I5-C · live and retrieved text

One mounted Text occurrence has a native run directory, demanded physical fragments and a lane directory. A saved occurrence owns equivalent presentation state over its pinned source interval. The geometry generation qualifies the rectangles in the mount's local SVG space. Source ownership, the authority to commit, and the identity of a presentation each have separate lifetimes. Multiple occurrences in one view registry and browser Window acquire independent scopes in a shared three-phase Frame Coordinator. [Service flow](../../specifications/chrysalis-i/services.md#temporal-coherence-through-deferred-reactions) · [Implemented geometry passport](../../verification/i5c/geometry.md)

## Glossary

- [Container](../../ontology/glossary.md#concept-container) — A Block or arrangement that holds members under stated ownership rules.
- [Occurrence](../../ontology/glossary.md#term-occurrence) — One appearance of a Block or passage in a particular presentation.
- [Position / Range](../../ontology/glossary.md#concept-position) — A boundary or extent whose unit, origin and endpoint rules must be specified.
- [Character / Cell / SPAN](../../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Surface / Face](../../ontology/glossary.md#concept-surface) — A surface presents material. A face is a selectable side of a reversible presentation; a managed runtime surface can instead be a dialog or tool.
- [Selection / caret](../../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
