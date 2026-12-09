# Materialising text and recovering annotation boundaries

**Approved:** one Cell is a temporary object representing a character instance in a materialised text stream. Stable object endpoints can be useful even for a renderer that has no character SPANs. Persistent meaning survives release of every Cell. **Open:** the character unit, boundary encoding, exact owner, sharing policy and within-materialisation DOM mapping. [ADR-001](../decisions/register.md#adr-001) · [Historical Cell relationships](../atlas/microarchitecture/text.md)

<a id="resident"></a>
### Map II.10 · Reconstruct two resident endpoints

**TO-BE hypothesis · structural / informational · L3–L6.** A single valid representation of one nonempty range at revision r. Solid lines describe logical association. The diagram shows **one possible interactive materialisation**. The saved endpoint encoding is abstract. [Original standoff endpoints](../archaeology/reference-anchors/INDEX.md#a15) · [Resident implementation](../archaeology/reference-anchors/INDEX.md#a39)

```mermaid
flowchart TD
    BLOCK["BLOCK at r"] --> STREAM["STREAM · ordered text"]
    BLOCK --> PROP["PROP · type, metadata, recoverable bounds"]
    STREAM --> MATERIAL["MATERIAL · local stream at r"]
    MATERIAL --> First["CELL · first covered character"]
    MATERIAL --> Last["CELL · last covered character"]
    PROP --> Bound["Resident binding for this property at r"]
    Bound --> First
    Bound --> Last
    First -. optional local address .-> SPAN["SPAN · native presentation"]
```

Within the historical imperative editor a Cell created its SPAN and held a back-pointer. In the compact editor a mount indexes nodes and can resolve a resident identity at the current index. A test expressly checks shared identity across two mounts. A read-only excerpt can use one text node for many characters. Combining marks or provisional input can require multiple logical or display addresses; do not infer universal cardinality from any one renderer. [Imperative Cell](../archaeology/reference-anchors/INDEX.md#a14) · [Current addressing](../archaeology/reference-anchors/INDEX.md#a40) · [Shared identity test](../archaeology/reference-anchors/INDEX.md#a41)

<a id="release"></a>
### Map II.11 · Mount, release and reconstruct

**TO-BE · temporal / operational · L3–L5.** This is a lifetime model for materialisations that need Cells. A detached materialisation may be retained if a justified consumer still holds it. Cache policy and exact lease owner remain open. [Existing release path](../archaeology/reference-anchors/INDEX.md#a38)

```mermaid
stateDiagram-v2
    [*] --> Cold
    Cold --> Resident: Need current character handles
    Resident --> Mounted: Bind local presentation
    Mounted --> Mounted: Reconcile accepted edit
    Mounted --> Resident: Unmount and release DOM addresses
    Resident --> Cold: Release final justified lease
    Cold --> [*]: Release resource when eligible
```

Before eviction the authoritative logical text, annotation bounds and history must remain readable at their respective revisions. Release DOM lookups, observers and geometry; reject callbacks for the old lifetime. A remount at a new width creates new local geometry. Rebinding to a later revision must not revive obsolete object references. A plain-text projection can go from cold content directly to displayed text without entering this Cell lifecycle.

<a id="coordinates"></a>
### Which coordinate answers which question?

| Boundary | AS-IS evidence and choices for TO-BE |
|---|---|
| File storage | Text strings or inline spans plus ranges can represent content compactly. Byte encoding and durable range coordinate are separate decisions. Record the codec/version. |
| Annotation | Native standoff extents commonly use inclusive code-point/Cell endpoints or explicit points. A normalised half-open extent simplifies empty and sliced ranges if point affinity and legacy sentinels survive conversion. Evaluate both. |
| Resident character | Current eligible Cells hold a code point, serial, index and UTF-16 offset. A grapheme-sized Cell would simplify some gestures but grapheme boundaries can change when neighbours combine. |
| Caret and deletion | Use logical boundaries and direction. User-perceived deletion may remove a whole grapheme, including several code points. Visual-arrow movement also needs layout and bidi affinity. |
| DOM | A text-node offset counts UTF-16 units, an element offset counts child nodes. Resolve node, occurrence and generation before conversion. A half-surrogate boundary may be representable natively but invalid for a logical edit. |
| External SDK and interchange | CodeMirror changes use UTF-16 positions. Tests reject surrogate splits and preserve original CRLF until explicit normalisation. Thesis exports half-open UTF-16 offsets. Each adapter must specify where conversion or rejection occurs. |

[A16 · logical inline](../archaeology/reference-anchors/INDEX.md#a16) · [A19 · segmentation and fallback](../archaeology/reference-anchors/INDEX.md#a19) · [A27 · Thesis](../archaeology/reference-anchors/INDEX.md#a27) · [A43 · SDK tests](../archaeology/reference-anchors/INDEX.md#a43)

**Worked trace.** For A😀é (U+0041, U+1F600, U+0065, U+0301), code-point boundaries 0, 1, 2, 3, 4 map to UTF-16 boundaries 0, 1, 3, 4, 5. The selection of é is [2,4) logically, [3,5) in UTF-16 and [2,3] in the native inclusive convention. Backspace at the end can delete one grapheme containing two code points. An SDK offset of 2 would split the emoji. Reject it before mutation or apply an explicitly documented conversion policy. Never guess silently. Two materialisations can compute the same extent with different endpoint objects. On a bidi line the visual edge of the selection may be on the opposite side of its first logical character.

<a id="endpoints"></a>
### Mutation specimen at the endpoint

Begin each case independently with **abcde** and ordinary annotation **bcd**. Name the resident endpoints b₁/d₁ in one materialisation and b₂/d₂ in another. These names expire with their streams.

| Operation | Observed outcome or question | Consequence for independent materialisations |
|---|---|---|
| Insert X before a | Xabcde, original b and d survive. | Numeric indices shift. Endpoint objects remain valid locally. Updating suffix positions still costs work. |
| Insert at the left or right extent edge | aXbcde or abcdXe. Ordinary extent still covers bcd. Inside after b it covers bXcd. | Distinguish stable endpoints from changed coverage and layout. A before-/after-affine point at the insertion maps to different gaps. |
| Delete b | acde, ordinary property covers cd. | Each stream chooses its own c as new start. Retarget owners of the deleted endpoint; invalidate stale DOM addresses. |
| Delete c | abde, property covers bd. | The endpoints survive. The text of a mention and its shape may still change. |
| Replace bcd with X | Ordinary extent is consumed. A durable portal/passage correction in the traced case can retain X. | Record resulting semantic membership; a point or surviving property must follow its own policy. |
| Split before c, later merge | Source ranges become block-local. In a candidate split, b remains on the first side, cd on the second. | Decide whether one logical annotation spans two segments, which IDs persist, and whether merging reunites them. Never move endpoint pointers across Block identities as a public contract. |
| Serialise and reconstruct | Resolve live bounds at the captured revision, encode the type, flags, target and metadata, release and read back. | Verify text, covered characters, affinity, meaning and revision. Object equality after reopen has no role. |

An empty paragraph admits a gap but has no character Cell to point to. Before/after sentinels or gap anchors are possible resident representations. Legacy Ghost points can carry an end one less than start. Preserve that distinction at the format boundary; choose the internal convention separately. Test full consumption, duplicate IDs, two coincident properties, unknown fields and a split/merge across ownership boundaries before choosing a range codec. [Numeric rules and examples](../atlas/microarchitecture/mutation.md) · [Resident ownership and survivor scan](../archaeology/reference-anchors/INDEX.md#a39) · [Two-occurrence contract](block-synchronisation.md#scenario-b)

## Glossary

- [UTF-16 code unit](../ontology/glossary.md#term-utf16-unit) — The 16-bit unit used by JavaScript strings and DOM text offsets.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Endpoint affinity](../ontology/glossary.md#term-affinity) — The side of a gap an endpoint follows when text is inserted exactly there.
- [Position / Range](../ontology/glossary.md#concept-position) — A boundary or extent whose unit, origin and endpoint rules must be specified.
- [Text coordinates](../ontology/glossary.md#term-coordinates) — The origin and unit used to interpret an index or gap in text.
- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
