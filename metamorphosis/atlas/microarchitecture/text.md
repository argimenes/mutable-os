# What a character identifies

### Map 6 · Follow a character from storage into two layouts

**AS-IS · informational and presentational · L2–L4.** Scope is an eligible compact, mounted TextBlock. Some content uses the expanded inline representation. Allocation is lazy. Box labels distinguish semantic identity from working addresses. [Logical units](../../archaeology/reference-anchors/INDEX.md#a16) · [Resident Cells](../../archaeology/reference-anchors/INDEX.md#a17) · [DOM presentation](../../archaeology/reference-anchors/INDEX.md#a20). ADR-001 establishes that Cell identity ends with its materialisation. The shared resident sequence below describes the observed compact path. [Independent materialisations](../../specifications/text-materialisation.md#resident)

```mermaid
flowchart TD
    TEXT["TEXT · ordered logical text"] -->|represented by| Compact["Compact spans and numeric ranges on file"]
    TEXT -->|eligible editing lease| CELL["CELL · resident code-point sequence"]
    PROP["PROP · typed annotation and optional target"] -->|endpoints while resident| CELL
    PROP -->|authored bounds on capture| Compact
    CELL -->|presentation correspondence| S1["SPAN · Flint mount"]
    CELL -->|presentation correspondence| S2["SPAN · second mount"]
    SEL["SEL · occurrence selection"] -->|logical boundaries| TEXT
    S1 --> G1["GEOM · local fragments in Flint"]
    S2 --> G2["GEOM · local fragments in second mount"]
```

| Representation | Lifetime and meaning |
|---|---|
| Logical text / storage | Ordered content and inline objects are authored. Compact spans or expanded inline placements realise that order. A Space projection can borrow the same content. |
| Character / position | A text code point is an editing unit in these paths. A position is a boundary between units, including either end. An inline embed can occupy one unit without being a Unicode character. |
| CELL | The imperative Cell holds a SPAN back-pointer. A resident Cell holds identity, value and positions for eligible mounted text. The Phosphor Cell addresses a screen column and row. |
| SPAN / layout | One character can have an addressable SPAN per interactive mount. Width, local origin, line and visual order belong to that mount. A file needs none of these. |
| SEL / RANGE | Anchor and head preserve selection direction. Replacement takes ordered half-open boundaries. An authored extent in native standoff data generally stores inclusive first and last Cell indices. A point has an explicit zero-width flag and affinity. |
| PROP / semantic identity | An annotation occurrence, a shared annotation definition and its Entity target can each have an independent identity. Numeric offsets alone cannot distinguish coincident annotations. |

At the archaeology revision, compact canonical text, resident boundaries and identity-based DOM addressing are enabled by default. Eligibility checks still matter. The compact milestone distinguishes plain or supported inline spans from records requiring expanded processing. The reconstruction's representation remains open for review. [Configuration](../../../src/configuration.ts) · [Compact admission and compatibility](../../../COMPACT_CANONICAL_TEXT_MILESTONE_3_IMPLEMENTATION.md)

### Coordinate specimen

Take the text **A😀é** with decomposed final letter (U+0065 U+0301). Its four code points have logical boundaries **0, 1, 2, 3, 4**. The corresponding JavaScript UTF-16 offsets are **0, 1, 3, 4, 5**. Its user-perceived grapheme boundaries are **0, 1, 2, 4** in Cell units. Selecting the last visible letter gives logical edit range **[2,4)**, native inclusive extent **[2,3]** and SQL UTF-16 extent **[3,5)** on the Thesis path. A change of visual order in bidirectional text leaves this logical sequence intact. A DOM offset belongs to a particular text node and needs its local address before conversion. [Grapheme segmenter and fallback](../../archaeology/reference-anchors/INDEX.md#a19) · [SQL conversion](../../archaeology/reference-anchors/INDEX.md#a27)

**TO-BE.** Require every offset-bearing contract to name resource or block, coordinate unit, interval convention and version where delayed use is possible. Distinguish a typed space, an inline line break, a structural paragraph boundary and a visual wrap. Preserve the ability to address a single character or point even when styling spans overlap. Keep RTL selection direction, emoji sequences joined with U+200D, combining marks, leading/trailing space and empty blocks in the acceptance corpus. Grapheme navigation under fallback and the fidelity promised by terminal and read-only representations need review. [Question Q4](../../progress/open-questions.md#q4)

**TRANSITION.** Preserve precise bidirectional correspondence between logical positions and mounted input. Retain reconstructible character objects. Investigate their correspondence to DOM separately. The historical model provides evidence for stable endpoints and geometric control. Compact admission and resident leases provide independent evidence that different lifetimes work. [Historical lessons](../../archaeology/historical-lessons.md)

**Passports** · [TEXT](../../ontology/entity-catalogue.md#text) · [CELL](../../ontology/entity-catalogue.md#cell) · [SPAN](../../ontology/entity-catalogue.md#span) · [PROP](../../ontology/entity-catalogue.md#prop)

## Glossary

- [Character / Cell / SPAN](../../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [UTF-16 code unit](../../ontology/glossary.md#term-utf16-unit) — The 16-bit unit used by JavaScript strings and DOM text offsets.
- [Position / Range](../../ontology/glossary.md#concept-position) — A boundary or extent whose unit, origin and endpoint rules must be specified.
- [Vault / Cavern / Space](../../ontology/glossary.md#concept-vault) — A Vault establishes storage and knowledge scope. Cavern startup selects a folder and session. A Scroll Space is an authored arrangement with its own binding and history.
- [Flint](../../ontology/glossary.md#term-flint) — The text editing application used as an editor-performance witness.
- [Admission](../../ontology/glossary.md#term-admission) — The boundary at which an owner checks a requested change or declaration against its current constraints.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
