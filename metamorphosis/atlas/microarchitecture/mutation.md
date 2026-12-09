# What survives a text edit?

### Map 7 · Replace one selection in an annotated paragraph

**AS-IS · behavioural, operational and temporal · L2–L6.** Scope is the pathways through one logical replacement, including fallback. Arrows indicate effects or subsequent user actions. [Repository](../../archaeology/reference-anchors/INDEX.md#a07) · [Range mapping](../../archaeology/reference-anchors/INDEX.md#a18) · [Resident parity tests](../../archaeology/reference-anchors/INDEX.md#a31). Property-specific semantic policy beyond the traced cases remains open.

```mermaid
flowchart TD
    INPUT["INPUT · resolve owner and committed intent"] --> Bounds["Check target, permission and boundaries"]
    Bounds -->|eligible| Resident["CELL · splice and adjust affected endpoints"]
    Bounds -->|other supported edit| Numeric["RANGE · plan numeric or structural transformation"]
    Resident --> TX["TX · validate and publish"]
    Numeric --> TX
    TX --> Undo["Record inverse / undo information"]
    TX --> VIEW["VIEW · update affected occurrences and caret"]
    TX --> Dirty["Mark DOC dirty"]
    Dirty -->|author saves| STORE["STORE · encode native file"]
    VIEW --> GEOM["GEOM · invalidate changed coverage or layout"]
```

### An edge case with an observable answer

Begin each row with **abcdef**, with ordinary annotation **bcd** at inclusive Cells **[1,3]**. Edit positions below are half-open boundaries in code points. These examples follow the numeric mapper. The resident path has a differential oracle for eligible inputs.

| Edit | Resulting text | Surviving ordinary annotation | Explanation |
|---|---|---|---|
| Insert X at 1 | aXbcdef | bcd [2,4] | Insertion at the start edge stays outside. |
| Insert X at 2 | abXcdef | bXcd [1,4] | Surviving endpoints enclose the inserted Cell. |
| Insert X at 4 | abcdXef | bcd [1,3] | Insertion after the last covered Cell stays outside. |
| Replace [0,3) with X | Xdef | d [1,1] | Only the right side survives. |
| Replace [3,5) with X | abcXf | bc [1,2] | Only the left side survives. |
| Replace [1,4) with X | aXef | removed | No previously covered Cell survives. A portal/passage or liminal/note-anchor here retains X [1,1]. |
| Delete [1,4) | aef | removed | The durable correction exception requires inserted text. |

For a **point at boundary 2**, insertion at 2 leaves a before-affine point at 2 and moves an after-affine point past the insertion. For deletion of **[2,4)** the after-affine point at 2 is included, and an ordinary included point disappears. A text/ghost point survives at the cut. On replacement its affinity chooses the near or far side of the inserted text. A legacy Ghost can encode end = start − 1. Point identity cannot be inferred solely from two equal numbers. [Point and durable passage rules](../../archaeology/reference-anchors/INDEX.md#a18)

**Pseudocode · explanatory model of the numeric mapper, for well-formed properties**

```text
For each property in authored order
    For a point, test inclusion by affinity and apply the point policy.
    For a pure insertion, retain, shift or extend by its position against the endpoints.
    For a non-overlap, retain or shift the whole extent.
    For a correction contained in an eligible durable passage, include the replacement.
    Otherwise keep the interval between surviving covered characters.
    If neither side survives, remove the ordinary extent.
```

Each range transforms independently, so nesting and crossing require no DOM nesting discipline. For example, properties over **bc** and **cd** cross the cut at different edges. Deleting **c** leaves two distinct single-character properties on **b** and **d**. A replacement in a coincident property can change its meaning even when geometry remains identical. Preserve authored order, type and target when checking results.

### Other operations and their acceptance witnesses

| Operation | Observed evidence or draft requirement | Boundary to verify next |
|---|---|---|
| Select / copy | A selection has direction and belongs to a view. Copy clips or materialises eligible properties and does not dirty the source. | Two views of one content record, reversed selection, partial semantic references. |
| Paste / replace | Decode and validate the transfer, allocate/remap local IDs and apply one edit. Delayed clipboard input can become stale. | Foreign reference scope, empty paste, protected destination, intervening edit. |
| Split / merge | Structural replacement composes prefix, inserted text and suffix. Existing cross-block tests cover first identity, properties, margins and CRLF. | Property segments at the seam, empty boundary paragraphs, mode and protected joins. |
| Move / drag | Moving a placement, moving selected text and dragging a Space occurrence target different owners. | Specify copy versus move of annotation IDs and undo across source/destination before generalisation. |
| Multiple ranges | Selection sets and multi-selection editor are existing mechanisms. | Normalise overlapping or adjacent ranges, specify order and single undo grouping. |
| Composition | Provisional text and caret belong to the engaged mount. On commit validate target and version. | Interrupted IME, stale peer edit, undo after cancellation, SDK/native equivalence. |
| Undo / redo | Restore text, annotations and structure across resident/numeric transitions. | Assert retained historical values and selection restoration even after eviction and remount. |

[Cross-block tests](../../archaeology/reference-anchors/INDEX.md#a33) · [Selection and multi-range editor](../../../src/input/multi-selection-editor.ts) · [Clipboard integration](../../../src/interchange/clipboard.test.ts) · [Mounted compact integration](../../../src/rendering/compact-production.test.tsx)

### Retirement has its own intent

**AS-IS.** Unwrite requires a nonempty selection of text Cells, checks the source revision when supplied and rejects a selection owning alternative readings. It places a Ghost TextBlock in the Document's ghosts relation, snapshots clipped properties with fresh IDs and source provenance, transfers existing enclosed Ghost anchors, and leaves a point in the source. The changes form one transaction. Attach, detach and restore are separate commands. Ordinary Delete uses the range rules above. [Unwrite and restore](../../archaeology/reference-anchors/INDEX.md#a23) · [Structural Ghost anchor placement](../../../src/features/ghosts/model.ts)

Restore has an important asymmetry. It inserts text at a chosen boundary in the same Document, gives restored properties fresh IDs and records their Ghost origin. A clipped non-style property becomes a historical fragment with its original type recorded. A fragment of an Entity mention can therefore return as evidence of its former meaning without asserting a new complete mention. The Ghost remains available. [Restore implementation](../../archaeology/reference-anchors/INDEX.md#a23)

**TRANSITION.** Preserve explicit retirement, reference resolution, atomic failure and full Undo. Decide which property types deserve durable correction, when a cross-block association has one logical identity, and how cloned definitions differ from copied mentions. [Question Q5](../../progress/open-questions.md#q5)

**Passports** · [RANGE](../../ontology/entity-catalogue.md#range) · [TX](../../ontology/entity-catalogue.md#tx) · [PROP](../../ontology/entity-catalogue.md#prop)

## Glossary

- [Ghost](../../ontology/glossary.md#concept-ghost) — Retired text or material with source provenance and optional anchors.
- [Selection / caret](../../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
- [Position / Range](../../ontology/glossary.md#concept-position) — A boundary or extent whose unit, origin and endpoint rules must be specified.
- [Endpoint affinity](../../ontology/glossary.md#term-affinity) — The side of a gap an endpoint follows when text is inserted exactly there.
- [Character / Cell / SPAN](../../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Anchor](../../ontology/glossary.md#concept-anchor) — A position with affinity, or a durable locator of an object/passage.
- [IME composition](../../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
