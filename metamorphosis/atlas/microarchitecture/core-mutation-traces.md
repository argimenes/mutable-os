---
id: CORE-MUTATION-TRACES
model: TO-BE
operations: [ED01, ED03, ED04, ED07, ED09, ED10, ED11, ED19]
verification: [ET01, ET02, ET03, ET04, ET05, ET06, ET07, ET08, ET09, ET10, FV01, FV02, FV03, FV04]
invariants: [EI01, EI02, EI03, EI04, EI05, EI06]
---
# Ten edits under magnification

Each example starts from its own saved preimage. Lowercase letters name text. A subscript distinguishes resident objects; vertical bars mark gaps. All numeric ranges here are half-open logical slots. A single tick has three observable boundaries: admission at the resource, reconciliation in a mount, and subsequent drawing. For each example, Undo must recover the old authored state even after every mount has closed. [Operation contracts](../../specifications/core-editor-operations.md) · [Policies and coordinate conversions](../../specifications/core-editor.md)

<a id="et01"></a>
### ET01 · Insert inside an annotation

Before: text `ab|cd`; Cells a₁,b₁,c₁,d₁; SPANs Sa,Sb,Sc,Sd; P covers [1,3), first=b₁ and last=c₁. Insert X at gap 2. Text becomes `abX|cd`; P covers [1,4). Splice one new Cell x₁ between b₁ and c₁ and insert Sx before Sc. Both endpoint references survive. The caret's logical gap is 3 and its DOM address belongs to this mount. The visible underline now includes X. The wording of an Entity Mention would need review. Verify one accepted edit, one Undo and no unrelated endpoint visits.

```mermaid
flowchart TB
 subgraph Seq["Resident order after admission"]
 direction LR
 a["a₁"] --> b["b₁"] --> x["new x₁"] --> c["c₁"] --> d["d₁"]
 end
 P["P · b through c"] -->|first| b
 P -->|last| c
 b --> sb["retained Sb"]
 x --> sx["inserted Sx"]
 c --> sc["retained Sc"]
 K["Caret at gap 3"] -.->|before| sc
 P -.-> F["remeasure affected line fragments"]
```

<a id="et02"></a>
### ET02 · Delete a boundary character

Before: `a[bc]d`, P=[1,3), point N at gap 1 after-affine. Delete [1,2) → `a|cd`. Ordinary P now covers c [1,2); c is both endpoints. A reviewed source alignment keeps its cited `bc` at the old revision and records the surviving c as a candidate current passage. Ordinary N attached inside the deletion retires; a persistent editorial pin can remain at gap 1. Retire b₁ and Sb after unlinking all owners; preserve a₁,c₁,d₁. Map foreign carets by affinity, repaint P and invalidate the first affected line. Verify old proof plus current textual mismatch.

<a id="et03"></a>
### ET03 · Consume an entire passage

Before: `a[bc]d`. Delete [1,3) → `a|d`. The surviving neighbour pair is a₁/d₁, no live extent of the old ordinary P remains. A pinned historical Claim evidence record can still cite B@r:[1,3) and excerpt `bc`. An editorial point retained by policy resolves at the cut. Ordinary Delete produces inverse text, property state and selection for Undo. Explicit **Unwrite** can instead create a Ghost with its own identity, clipped properties and provenance, plus a point in B. If that anchor is subsequently detached or the source Block removed, the Ghost remains inspectable where retained. Choose a fresh permitted destination in the same Document for restoration. Restored clipped non-style annotations are historical fragments; a complete Entity identification requires separate evidence. Test Delete/Undo, Unwrite, and explicit Restore as three distinguishable histories. [Current restoration](../../../src/features/ghosts/commands.ts#L214)

<a id="et04"></a>
### ET04 · Overlap and nesting

Before: `abcdef`. P=format `bcd` [1,4); Q=mention `cde` [2,5); R=token `c` [2,3), nested in both. Insert X between c and d: `abcX|def`. P→[1,5) `bcXd`, Q→[2,6) `cXde`, R→[2,3) `c` under excluded end affinity. All six endpoint references can survive. P needs interior redraw, Q needs wording review, and R's token boundary may need reanalysis because the adjacent text changed. No endpoint was deleted. To inspect the original Cell c, scan the Block’s master Properties: all three contain c, but only Q and R start there and only R ends there. To assess the insertion gap after c, test the same segment limits with the insertion and token-adjacency policies when a consumer needs that answer. [Containment and boundary lookup](../../specifications/core-editor.md#containment) Preserve group identities and independent layer order. Test the interior-line change with endpoint coordinates deliberately held equal.

<a id="et05"></a>
### ET05 · Split a cited passage

Before: B@7=`ab|cd`, A=[1,3) `bc`. Split at 2 → B@8=`ab`, new C=`|cd`. B keeps the original logical Block ID. The proposed grouped scholarly reading becomes (B,[1,2),`b`), (C,[0,1),`c`) in that order, pending admission by its owner. A format occurrence can become two local pieces with common origin. A consumer lacking grouping preserves the source reference and reports a partial current binding. Do not transfer a resident Cell pointer from B into C as a durable reference. A pinned citation still reads B@7:[1,3); a Dossier can reveal both current segments separately. Undo reunites original IDs and extents. Check start/end splits and points on the seam with both affinities.

<a id="et06"></a>
### ET06 · Merge adjacent Blocks

Before: B=`a[b]`, C=`[c]d`. The two mentions have IDs M₁ and M₂, even if both identify one person. Join → B=`ab|cd`; gap 0 in C maps to 2 in B. M₁=[1,2), M₂=[2,3). A second style formerly coincident with M₂ stays distinct. The old C locator can be verified historically and its current location offered through the recorded structural map. Clear C's geometry generation. New line wrapping in B may affect the whole paragraph. If C has an independently owned placement or incompatible type, require explicit compatible ownership or reject the join. Test merge/undo without inventing a unified mention or losing source provenance.

<a id="et07"></a>
### ET07 · Structured replacement

Before: B=`a[bc]d` where P identifies the whole old mention. Replace the selected range with fragment `XY` carrying style F=[0,2) and reference R=[1,2). After: B=`aXY|d`, old P retired, fresh F′=[1,3), R′=[2,3). Resolve R's target in destination scope or retain the unresolved reference with its origin. Distinct identities survive a second paste of the same fragment. Preserve surviving a₁ and d₁ where the mount supports it. If the fragment contains two paragraphs, carry the suffix into the last one and select before d there. One inverse restores text, P, original selection and prior definition membership. Reject malformed nested ranges before the destination changes.

<a id="et08"></a>
### ET08 · Two occurrences, one admission

B@12=`ab`. Flint A has a₁,b₁ and caret `a|b`. A second native host has a₂,b₂ with a backward selection from gap 2 to gap 0. At A insert X → B@13=`aXb`. A has a₁,x₁,b₁ and caret 2. Peer allocates its own x₂, retains a₂,b₂, maps its anchor 2→3 and head 0→0. Their DOM nodes and line boxes differ. A CodeMirror peer can instead apply a UTF-16 ChangeSet with no resident Cells. Deliver the same revision twice, then simulate missing the next revision. The duplicate performs no second edit; the gap triggers a scoped reread. Close the second occurrence during IME and verify disposal, no history for the candidate, and one canonical edit from A. [Occurrence contract](../../specifications/core-editor-occurrences.md)

<a id="et09"></a>
### ET09 · Source-linked OCR correction

Original scan S contains a line read by OCR as `rnay`. The retained OCR line carries its polygon, confidence and snapshot ID. B@3=`rnay`, aligned to S by reviewed A@1. Correct [0,2) `rn` to `m` → B@4=`m|ay`. The rest of the word survives. A current candidate [0,3) resolves structurally, the old text proof `rnay` differs, and the semantic reading awaits a scholar. A@1 and a Claim citing B@3 do not change. No OCR or Claim rewrite occurs during typing. Reopen from Flint or Dossier after Folio closes (FV01); query a second transcription and translation separately (FV02). Re-extract S into a new run and compare old/current/candidate, retaining the editor's `m` until review (FV03). Verify units on a non-BMP neighbouring word and round-trip source geometry at changed zoom (FV04). Moving a Block by identity can preserve the wording; splitting or merging needs a segment map; a total replacement can leave only the historical route. [Folio acceptance cases](../../specifications/folio-source-correspondence.md#verification)

<a id="et10"></a>
### ET10 · An analytical annotation survives its bounds

Before: `I saw her`. Token T=[2,5) `saw`; POS=verb; dependency arc has T as its head. Insert `d` at excluded end gap 5 → `I sawd| her`. T can still resolve to [2,5) and its exact old slice still matches `saw`. The lexical boundary changed; the tokenisation, POS and incident dependency no longer qualify as current. This demonstrates structural=yes, textual=matches, semantic=requires review. A fresh run might produce different token IDs or a wider parse, and must declare its input span, analyzer/version and relationship to the earlier run. Until then Q's analytical table can show the old run with its revision. Verify no parse invocation on the keystroke and no refresh of unrelated analyses.

[Source witnesses](../../archaeology/core-editor-lineage.md) · [Verification workloads](../../verification/core-editor-workloads.md)

## Glossary

- [Ghost](../../ontology/glossary.md#concept-ghost) — Retired text or material with source provenance and optional anchors.
- [Admission](../../ontology/glossary.md#term-admission) — The boundary at which an owner checks a requested change or declaration against its current constraints.
- [Entity / Mention](../../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Endpoint affinity](../../ontology/glossary.md#term-affinity) — The side of a gap an endpoint follows when text is inserted exactly there.
- [Selection / caret](../../ontology/glossary.md#concept-selection) — A selection records an anchor and head in an occurrence, including direction. A caret denotes the insertion boundary of a collapsed selection.
- [Character / Cell / SPAN](../../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
