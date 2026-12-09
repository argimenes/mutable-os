---
id: CORE-EDITOR
model: TO-BE
status: proposed-for-review
entities: [DOC, BLOCK, TEXT, MATERIAL, CELL, SPAN, PROP, RANGE, SEL, GEOM, CORRESPONDENCE, OCC]
invariants: [EI01, EI02, EI03, EI04, EI05, EI06]
decisions: [ADR-001, ADR-002, ADR-003, ADR-005, ADR-008, ADR-009, ADR-010]
design_intentions: [DIR-021]
witnesses: [W51, W52, W53, W54, W55, W56, W57, W58]
questions: [Q4, Q5, Q6, Q45, Q46, Q47]
---
# Core text, Cells and standoff boundaries

**TO-BE, submitted for review.** Follow a passage from a Dossier, to its Document in Flint, to one Text Block, its occurrence-local materialisation, a Cell and finally one splice. The resource owner admits the splice once. The participating mounts translate the accepted result into their own working objects. The [operation contracts](core-editor-operations.md), [input and drawing contracts](core-editor-occurrences.md) and [character-level traces](../atlas/microarchitecture/core-mutation-traces.md) give the next levels of detail.

## Objects and invariants

| ID | Owner, lifetime and reason for the boundary |
|---|---|
| EI01 · BLOCK / TEXT | The Text Block class owns a plain-text string field (`text`), initialised from its text layer on creation or load. Every accepted text-layer update maintains this field as part of the same mutation. A reader can read it directly at the published revision, even with all editors closed. The Block also supplies ordered logical content, revision and local standoff occurrences. The owning resource admits changes and records inverses. A logical inline object occupies one slot and requires its own admission policy. A paragraph break changes structure. A soft line break is content. A visual wrap is layout. |
| EI02 · MATERIAL / CELL | An editable materialisation at revision r may allocate one resident Cell per Unicode scalar in a text run. Only the Cell's live object identity distinguishes two equal letters in that materialisation. Ordered neighbours are the predecessor and successor within the run, or an edge gap. Keep either direct links or indexed adjacency when supported by measured workloads. Insertion preserves surviving identities. Removal retires a Cell after all local bindings detach. Allocate fresh identity on reinsertion or remount. Sharing a sequence requires compatible revisions and separate mount addresses. |
| EI03 · SPAN / GEOM | A DOM node belongs to one mount. Character-addressable rendering may bind one SPAN directly to a Cell or use an occurrence-local forward/reverse table. One text node can cover several Cells. A decorated character can have several display fragments. Store a text subrange or display role when mapping is not one-to-one. A single candidate input address per boundary and affinity prevents decorative duplicates receiving input. Read-only HTML, SVG or a proxy can instantiate zero Cells. |
| EI04 · PROP / RANGE | A property occurrence has a scoped ID, type, value, attributes and optional definition, target, provenance and segment group. Each nonempty segment stores a recoverable extent in a named Block. Its resident binding points to first and last covered Cells. Each Cell’s start/end Property arrays belong to that materialisation and are updated with the binding. The Text Block’s resident master collection supplies containment queries. Coincident properties have different IDs. Authoring order and IDs survive layout changes. A point has a gap and affinity. |
| EI05 · SEL / OCC | Caret, directed selection, pending composition, scroll, geometry and transient highlights belong to an occurrence. An accepted logical operation can map selections in more than one occurrence. Only the active input owner can project its selection into the browser's native selection. |
| EI06 · REF / CORRESPONDENCE | A citation pins a source version and passage proof. Change the editable counterpart under its owner. Historical source proof remains resolvable to the cited version where retained. Mark present applicability separately. Scholarly decisions require an attributable owner. |

```mermaid
classDiagram
 class BLOCK
 class PROP
 class MATERIAL
 class CELL
 class OCC
 class SPAN
 class GEOM
 BLOCK "1" --> "0..*" PROP : local occurrences
 BLOCK "1" --> "0..*" MATERIAL : text at a revision
 MATERIAL "1" *-- "0..*" CELL : ordered live handles
 OCC --> MATERIAL : optional editable lease
 OCC "1" *-- "0..*" SPAN : local display addresses
 OCC "1" *-- "0..1" GEOM : measured fragments
 PROP ..> CELL : endpoints bound per materialisation
 SPAN ..> CELL : local mapping when needed
```

**Materialise.** Read a consistent Block version, logical units, properties and host capabilities. Validate the coordinate codec before allocating. For an editable native run, allocate the sequence once, bind valid endpoints and mount a batched DOM fragment. Bind the occurrence's input address, selection and layout generation. An unknown property can retain its opaque fields with an unavailable renderer. A malformed range gets an unresolved diagnostic and keeps its original representation for recovery. A supported numeric path can handle records ineligible for the resident fast path. No character needs a signal or subscription of its own.

**Release.** Stop input observation for the mount, resolve/cancel provisional input, unregister forward/reverse addresses, invalidate queued callbacks by generation, release layout and decorations, then release the lease. The last lease may discard every Cell after authoritative text, recoverable property bounds and required history are independent of them. Reopening at a new revision reconstructs fresh local objects. A pool could reuse raw storage only after all aliases are dead and generation changes are guaranteed. The proposal uses fresh Cell objects until a measured need justifies pooling. [Source and lifetime witnesses](../archaeology/core-editor-lineage.md#w53)

### Which responsibilities communicate

```mermaid
flowchart LR
 Input["Occurrence · native or SDK input"] -->|typed edit and base| Owner["Block and Document authority"]
 Owner -->|published logical change| Mount["Interested local materialisation"]
 Owner -->|version and affected intervals| Proof["Passage or analysis consumer"]
 Mount -->|dirty lines| Layout["Occurrence geometry"]
 Layout -->|local fragments| Svg["SVG and hit testing"]
 Proof -->|explicit request| Review["Folio or scholarly review"]
```

A caret gap, coordinate conversion, edit descriptor, revision map and fragment list are values or pure calculations. They require no independent manager. A property occurrence needs identity because two coincident assertions can be edited separately. A Cell needs only resident identity to preserve adjacency and endpoints through a splice. A materialisation owns a lifetime because disposal invalidates its handles. A mount owns a lifetime because its focus and geometry can expire while the text remains live. The canonical owner already supplies admission, history and manual persistence. These responsibilities permit a direct local input call.

## Coordinate contract

The proposed logical text unit is a Unicode scalar for well-formed text. New durable text ranges use half-open Block-local logical offsets and explicitly tagged points. User-facing navigation and single-character deletion use extended grapheme clusters. A grapheme boundary can change when adjacent text is inserted. Store original code points without implicit normalisation. Selectors for scholarly marks may address an individual combining mark. An interactive mutation that would cut its cluster requires an explicitly identified scalar-level scholarly operation. Legacy ill-formed UTF-16 should be preserved with a diagnostic and gated for explicit repair. [Unicode grapheme segmentation](https://www.unicode.org/reports/tr29/) · [Bidirectional ordering](https://www.unicode.org/reports/tr9/) · [Observed fallback enumerates code points](../../src/input/graphemes.ts#L4)

| Exact text or input | Logical boundaries / UTF-16 | Editable consequence |
|---|---|---|
| `cat` | 0,1,2,3 in both units | Backspace from 2 deletes `a`. Start/end gaps have one adjacent Cell. |
| `A😀é` = U+0041 U+1F600 U+0065 U+0301 | Four scalar Cells, five UTF-16 units. Scalar gaps 0,1,2,3,4 map to UTF-16 gaps 0,1,3,4,5. Three graphemes, with scalar boundaries 0,1,2,4. | Select final grapheme [2,4) → UTF-16 [3,5), legacy inclusive [2,3]. UTF-16 offset 2 bisects 😀. Scalar gap 3 is legitimate for a mark selector but unsuitable for an ordinary deletion edge. |
| `👩‍🔬` = woman, ZWJ, microscope | Scalar gaps 0,1,2,3 → UTF-16 0,2,3,5. One extended grapheme. | A single Backspace removes all three scalars. A range proof may still describe their original sequence. |
| `אֶב` = alef, segol, bet | Three BMP scalars. Natural grapheme boundaries 0,2,3. | Backspace at logical 2 removes alef and segol. A visual arrow uses the rendered bidi run and caret affinity. It cannot be implemented by blindly subtracting one logical position. |
| Greek `α`, Arabic `ب`, Latin `A` and Han `水` in one citation | Each example letter occupies one scalar and one UTF-16 unit. Spaces, directionality controls and combining marks still count when present in the actual text. | Store logical order, direction and original spelling. A page's visual reading order or a normalised search key requires its own mapping to the cited version. |

**Conversion algorithm.** Resolve (resource, Block, revision, coordinate origin), then validate unit, interval convention and endpoints. For UTF-16 → scalar, walk the cited string or a valid indexed run, advancing by the actual encoded width. Return an exact gap or a diagnostic for split surrogate, out-of-range, stale revision or unknown unit. For a text node, add its run's logical base after decoding its local UTF-16 offset. For an element endpoint, interpret the offset as a child index, resolve adjacent editable nodes or the empty-host sentinel, and skip display-only nodes. The inverse uses the occurrence address plus scalar-to-UTF-16 mapping. Convert a legacy inclusive nonempty [i,j] to [i,j+1); export by subtracting one from the exclusive end. Read zero-width and Ghost sentinel flags before applying this rule. Preserve original flags/unknown fields in a compatibility round-trip. CRLF conversion requires an explicit reversible source map or explicit authored normalisation.

PDF text-run offsets refer to the immutable UTF-16 extraction. ALTO/PAGE offsets refer to the OCR reader's code-point sequence. A polygon or PDF page rectangle has a spatial coordinate system. Select the source snapshot and registered mapping before crossing any of these boundaries. When repeated words, a changed extraction or an unavailable grapheme segmenter prevents a verified user edit, expose the ambiguity or use a conformant segmentation fallback. Never silently split the cluster or guess a source match. [Folio selectors](folio-source-correspondence.md#contract) · [CodeMirror coordinate witness](../archaeology/core-editor-lineage.md#w58)

## Standoff algebra

A property follows the local sequence without forcing markup nesting. Annotation definition, occurrence and semantic target have distinct identities. A discontinuous annotation can group identified segments in one Block. A cross-Block interpretation can group (resource, Block, segment ID) endpoints; an individual Cell binding always stays within one materialisation. A group records its declared owner, segment order and explicit gaps. This grouping is proposed. Imported local segments alone cannot establish that they form one logical property.

**Gap map.** Replace [a,b) with k logical units. Gaps before a stay put; gaps after b shift by k−(b−a). At an insertion, a before-affine point at a stays at a and an after-affine point moves to a+k. For a deletion, the inside points include an after-affine point at a and a before-affine point at b. A surviving gap bound to the left outside neighbour maps to a; one bound to the right outside neighbour maps to a+k. For a consumed gap apply its type's retirement or pinning policy. The active caret after replacement normally follows inserted material even when a nearby authored point has opposite affinity.

**Nonempty ranges.** Default excluded insertion edges preserve surviving endpoint Cells. Insert strictly inside and the new text belongs to the span. If a boundary Cell is removed, take the nearest surviving previously covered Cell on that side. With survivors on both sides, a continuous range encloses the inserted text. With just one side, added text sits outside its new boundary. With no survivors, retire the live range unless its type explicitly follows a correction or collapses to a point. A type can opt into growth at either insertion edge. Determine this from the operation intent, range type and edge policy once. Avoid arbitrary per-property event handlers. [Numeric behaviour](../../src/interchange/ranges.ts) · [Examples and endpoint traces](../atlas/microarchitecture/core-mutation-traces.md)

| Test independently on `abcde`, range `bc` [1,3) | Result and ordinary surviving coverage |
|---|---|
| Insert X at 0 / at 1 / at 2 / at 3 / at 4 | Xabcde → bc [2,4); aXbcde → bc [2,4); abXcde → bXc [1,4); abcXde → bc [1,3); abcdXe → bc [1,3). Start-growth would also include X at 1; end-growth would include X at 3. |
| Delete [1,2) / replace [2,3) with X / replace [1,3) with X | acde → c [1,2); abXde → b [1,2); aXde → ordinary range retired. A reviewed correction policy can explicitly bind X [1,2) while marking the new reading for review. |
| Pin a point before/after at gap 2, insert X there | Both remain points. Before stays at 2, after moves to 3. A fully consumed range is never implicitly a point. |

### Structural, textual and semantic validity

A bound that still resolves says nothing by itself about the covered wording or the interpretation. Record these independently: **structural** (current, missing, ambiguous), **textual** (matches proof, differs, unchecked), **semantic** (reviewed for the cited revision, requires review, disputed, or inapplicable). A source citation may still be fully verified at its original revision while these statuses differ in the working edition. The following proposed defaults use four comprehensible effects: retain surviving extent, bind replacement as correction, pin a point, retire an extent. The type owner also chooses the review consequence.

| Type / owner | Interior edit or total consumption | Identity, meaning and evidence |
|---|---|---|
| Formatting / Document | Retain surviving extent; retire when empty. Explicit active typing style may grow an edge. | Same style occurrence while it survives. No scholarly review. Undo stores original extent and attributes. |
| Entity Mention / Document with separately owned referent | Retain surviving extent on partial edit and flag changed wording. Retire fully consumed live membership. | Preserve original Entity ID and provenance. Confirm or change the referent explicitly. A positional shift alone does not rebuild backlinks. |
| Linguistic token, POS or dependency / analysis producer | Mark affected tokenisation and dependent arcs stale on changed wording or segmentation; exclude stale results from current analytic answers or label them. Retire consumed live segments. | Preserve run, version, old tokens, head/dependent roles and confidence. Retokenise the declared dependency scope on request or scheduled analysis. No per-key parsing of the corpus. |
| Source correspondence / alignment owner; Claim evidence / Claim owner | Keep pinned source and old passage. Qualify the current binding on overlap, split, merge, replacement or loss. Propose new segments or correction subject to review. | Retain Claim/evidence and alignment IDs and original proof. A wording match after relocation may settle text while interpretation stays disputed. Competing transcriptions, translations and extraction candidates have their own versions. |
| Gloss / Document or definition owner | Preserve definition and retarget surviving attachment. A wholly consumed anchor can become unresolved. | Preserve authorship and previous attachment. Reattachment to replacement wording is an explicit decision. |
| Editorial note / note owner | Retain a range when possible. If the selected policy permits, collapse total deletion to a before- or after-affine point at the cut. | Keep note body, prior target and provenance; indicate loss of the original wording. Author chooses reattachment or retirement. |
| Ghost / Document | Only explicit Unwrite creates Ghost material. A surviving Ghost point may pin the cut. | Detach retains Ghost. Restore with provenance as a new insertion. Ordinary Undo uses the original inverse. [Restoration contract](core-editor-operations.md#ed19) |

**Locality of semantic review.** Read endpoint owners directly from the affected Cells. When a consumer needs all Properties whose wording overlaps the edit, scan the resident Text Block’s master collection at the required revision using the comparisons below. Wording edits intersecting an interior, joins at a token boundary, and secondary dependency arcs can all matter. Record the affected interval and revision synchronously; verify proof lazily or mark applicable projections pending. A text shift before a surviving range can leave the spelling and attribution intact. Save, passage reconciliation, MutaQL evaluation, Dossier instruments and Dialectic context assembly each have their own triggers. [Workload controls](../verification/core-editor-workloads.md)

<a id="containment"></a>
### Property containment and Cell index maintenance

**Default for reconstruction.** Each resident editable representation of a Text Block maintains one master collection of its standoff Properties. A live nonempty Property segment references its first and last covered Cells directly. A Cell carries its current Block-local character index and the inverse arrays of Properties starting and ending there. Unmounting a representation releases these bindings. The logical Block remains the authority, and two occurrences may reconstruct different Cell objects for the same text. [Historical and current source witnesses](../archaeology/core-editor-lineage.md#containment)

| Question | Operation at one materialisation and revision |
|---|---|
| Which Properties start or end **on this Cell**? | Read the Cell’s start and end arrays directly. For deletion of several Cells, collect affected Properties once while retaining which endpoint roles moved. A singleton appears in both roles. Authoring, retargeting and retirement update both the Property reference and its inverse array before readers see the new revision. |
| Which Properties **contain this Cell**? | Scan the Block’s master collection in authored order. For every active nonempty local segment, compare **first.index ≤ cell.index ≤ last.index**. Include both edges and singleton ranges. Return distinct Property identities for coincident annotations. For a grouped Property with several matching segments, return the identity once unless the caller requested segment-level results. |
| Which segments overlap a **nonempty** logical edit [a,b)? | Scan at the pre-edit revision using **first.index < b and last.index ≥ a**. After publication, use the post-edit revision for questions about new coverage. A point is a gap with affinity. Pure insertion at g uses interior **first.index < g ≤ last.index**, with explicit edge-growth rules at first.index or last.index+1. Adjacent token invalidation is a separate policy. |

For example, let P span b–d and Q span c–e in `abcde`. At c, the start array contains Q and the end array is empty. A containment scan returns P and Q. At d, the end array contains P and the same two Properties contain d. Inserting X before c changes covered text without changing the identity of any of the four boundary Cells. Only a caller needing coverage pays for the scan. A stale, retired or foreign Cell must be resolved against its own Block and revision before comparing indexes.

**Maintain positions once per accepted batch.** For a plain text run, each Cell’s scalar contributes one logical slot. Cache its intrinsic UTF-16 width when the Cell is created (one or two units). Reading the length of an immutable single-scalar JavaScript string also supplies that width without re-encoding it. An integration needing UTF-8 byte offsets can use the same sweep with intrinsic UTF-8 widths, if a measured consumer justifies keeping that coordinate resident. Grapheme boundaries depend on surrounding text and remain a separate calculation. Inline objects retain their declared logical width and require an explicit projection for any external text coordinate.

```text
capture removed endpoints and old coordinates while the preimage is valid
stage the splice and its Property boundary changes
seed index and UTF-16 offset at the edit gap from its surviving predecessor
    or start both at zero for the first gap
for each inserted Cell in order:
    assign its index and offset, then advance by one and its intrinsic width
for each surviving suffix Cell, only if a tracked cumulative coordinate shifted:
    update the changed coordinates and advance using the cached widths
update the terminal gap and expose the complete next revision
```

For a new or rebuilt materialisation, sweep the full sequence. On an ordinary edit the prefix already has valid positions. Appending visits the added Cells and terminal gap only. If a replacement keeps both the scalar count and total encoding width, only the replacement needs new positions. If just one cumulative coordinate shifts, update just that field on the suffix. For splits and joins, seed each affected Block in its own local coordinate space. Logical reindexing shares no dependency on DOM measurement, wrapping or scroll.

| Edit | Scalar indexes and UTF-16 starts | Consequence |
|---|---|---|
| `aXb` → `a😀b` | Indexes 0,1,2 both times. UTF-16 starts 0,1,2 → 0,1,3. Terminal offset 3 → 4. | b retains its Cell, index and endpoint arrays. Only its UTF-16 start shifts. |
| `a😀b` → `aXYb` | b moves from scalar index 2 to 3. Its UTF-16 start stays 3 because 😀 and XY both occupy two units. | Update b’s index. Both new Cells receive positions. Existing Property endpoints on b follow its new index directly. |

**Cost and decision boundary.** Enumerating one Cell’s boundaries costs the number of start/end entries on that Cell. A requested containment scan costs the number of Properties and local segments examined, plus returned results. A position sweep costs the inserted and genuinely displaced suffix Cells. Measure these independently. No representative comparison in this investigation establishes a need for an interval tree, a separate containment index or a per-Cell list of all covering Properties. Evaluate an alternative only after the direct baseline shows a repeatable task-level cost. [Workload and decision criteria](../verification/core-editor-workloads.md#containment)

### Algorithm at one accepted splice

```text
resolve writable Block, expected revision and typed gap boundaries
prepare removed slice, inserted units, property policies and inverse
collect endpoint owners at deleted cells and opt-in growth at insertion edges
if immediate coverage is required, scan the master Properties at the old revision
otherwise retain the affected interval and revision for its consumers
plan surviving endpoints, new ranges, retired bindings and selection mapping
validate affected records and structural dependencies against the same revision
set the affected Text Block’s plain-text field from the accepted splice
repair resident Cell links and endpoints and refresh displaced indexes and encoding offsets
publish text, accepted property changes, inverse and next revision together
for each interested mount, reconcile by local coordinates and schedule dirty layout
```

Paste, Undo, Redo and committed IME input follow the same rule. A split or merge sets the field on each resulting Text Block before publication. Provisional composition belongs to its occurrence. A rejected edit leaves the published field at its previous value. No endpoint refers to a retired Cell after publication. A retained endpoint can still need textual review, fresh interior geometry or both. Admit only after validation succeeds. Undo restores the previous authored state and applicability at its recorded version, subject to the authority and intervening-history rules. [Operations](core-editor-operations.md) · [Decisions awaiting review](../decisions/register.md#adr-008)

## Glossary

- [Unicode scalar](../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [UTF-16 code unit](../ontology/glossary.md#term-utf16-unit) — The 16-bit unit used by JavaScript strings and DOM text offsets.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Text gap](../ontology/glossary.md#term-text-gap) — A boundary between scalars, including the two ends of the text.
- [Ghost](../ontology/glossary.md#concept-ghost) — Retired text or material with source provenance and optional anchors.
- [Text splice](../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
- [IME composition](../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
