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
| EI01 · BLOCK / TEXT | The Block supplies ordered logical content, revision and local standoff occurrences. The owning resource admits changes and records inverses. A logical inline object occupies one slot and requires its own admission policy. A paragraph break changes structure. A soft line break is content. A visual wrap is layout. |
| EI02 · MATERIAL / CELL | An editable materialisation at revision r may allocate one resident Cell per Unicode scalar in a text run. Only the Cell's live object identity distinguishes two equal letters in that materialisation. Ordered neighbours are the predecessor and successor within the run, or an edge gap. Keep either direct links or indexed adjacency when supported by measured workloads. Insertion preserves surviving identities. Removal retires a Cell after all local bindings detach. Allocate fresh identity on reinsertion or remount. Sharing a sequence requires compatible revisions and separate mount addresses. |
| EI03 · SPAN / GEOM | A DOM node belongs to one mount. Character-addressable rendering may bind one SPAN directly to a Cell or use an occurrence-local forward/reverse table. One text node can cover several Cells. A decorated character can have several display fragments. Store a text subrange or display role when mapping is not one-to-one. A single candidate input address per boundary and affinity prevents decorative duplicates receiving input. Read-only HTML, SVG or a proxy can instantiate zero Cells. |
| EI04 · PROP / RANGE | A property occurrence has a scoped ID, type, value, attributes and optional definition, target, provenance and segment group. Each nonempty segment stores a recoverable extent in a named Block. Its resident binding points to first and last covered Cells. Inverse endpoint buckets belong to the materialisation and are updated with the binding. Coincident properties have different IDs. Authoring order and IDs survive layout changes. A point has a gap and affinity. |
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

**Locality of semantic review.** Inverse buckets answer “which endpoint was removed?” They cannot answer “whose wording spans this gap?” Query a Block-local overlap index or the relevant registered dependencies when a consumer requires that answer. Wording edits intersecting an interior, joins at a token boundary, and secondary dependency arcs can all matter. Record the affected interval and revision synchronously; verify proof lazily or mark applicable projections pending. A text shift before a surviving range can leave the spelling and attribution intact. Save, passage reconciliation, MutaQL evaluation, Dossier instruments and Dialectic context assembly each have their own triggers. [Workload controls](../verification/core-editor-workloads.md)

### Algorithm at one accepted splice

```text
resolve writable Block, expected revision and typed gap boundaries
prepare removed slice, inserted units, property policies and inverse
collect endpoint owners at deleted cells and opt-in growth at insertion edges
collect intersecting semantic dependencies or retain the affected revision interval
plan surviving endpoints, new ranges, retired bindings and selection mapping
validate affected records and structural dependencies against the same revision
publish text, accepted property changes, inverse and next revision together
for each interested mount, reconcile by local coordinates and schedule dirty layout
```

No endpoint refers to a retired Cell after publication. A retained endpoint can still need textual review, fresh interior geometry or both. Admit only after validation succeeds. Undo restores the previous authored state and applicability at its recorded version, subject to the authority and intervening-history rules. [Operations](core-editor-operations.md) · [Decisions awaiting review](../decisions/register.md#adr-008)
