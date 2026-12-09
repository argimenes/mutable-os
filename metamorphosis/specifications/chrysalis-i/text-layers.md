---
id: CHR-I-TEXT-LAYERS
model: TO-BE
status: contract-for-review
---
# Managed Text Ranges and Text Layers

An autocomplete closer can appear at a caret, move when the author types, and later become authored punctuation. Throughout those changes it is the same **managed Text Range**. A **Text Layer** groups ranges that a feature manages together. A passage can contain text from several layers on the same visual line. Layer membership gives the feature a management boundary; the text client lays out the combined sequence.

**CI-F30 · contract now; implementation deferred.** This contract extends the Text Editor SDK. The existing autocomplete experiment supplies a useful witness: at revision `06394fe`, ProvisionalCells.sequence presents delimiters alongside editable Cells and keeps separate source and presented positions. SessionDecorations.createCollection demonstrates owner-scoped collection updates. Their existing storage and rebuilding algorithms are implementation evidence. [Autocomplete witness](../../../src/features/autocomplete/provisional-cells.ts) · [Collection witness](../../../src/runtime/session-decorations.ts)

## Identity, placement and ownership

| Fact | Owner and guarantee |
|---|---|
| Range identity | A Document-scoped TextRangeId identifies a contribution across edits, moves, layer reassignment, visibility changes, promotion, demotion and rematerialisation. Equal strings and coincident ranges can have different IDs. Removed IDs cannot be reused for a different contribution. Undo can restore the same ID. |
| Text and placement | A presentation-only range supplies a string at a scalar gap with affinity, or supplies a projection over an explicit source extent. Its text may be empty. A participating range binds to an exact scalar extent of authoritative Block text; its value reads from that extent. The binding prevents a second writable copy of authored text. |
| Membership and scope | A range has one managing layer at a time. A layer belongs to a registered feature and targets one Document session or one client of that Document. Session scope shares a contribution with eligible clients. Client scope confines its presentation to that occurrence. Participating **text** is always visible to canonical reads and synchronises to ordinary clients regardless of who manages it. |
| Presentation | Style, visibility and registered interaction binding can change independently of text, placement and participation. Effective visibility combines layer and range settings per participating view. Other clients can still render plain authored text. An unmounted, hidden or empty range retains its identity for its owner's lifetime. |
| Lifetime | A live handle includes an owner/lease generation. Evicting Cells or scrolling a range out of view releases only display resources. Ending a session or disposing a layer revokes its handles. Canonical text survives feature withdrawal and normal saves. Durable identity for a *managed binding* across restart is a separate persistence decision below. |

Source coordinates are owner-qualified Block references and Unicode scalar gaps/half-open extents. A contributed string has its own local scalar offsets. A run in a particular presentation records whether its characters came from source or from (range ID, local interval). A hit or caret can therefore carry source gap and affinity, an interior range offset, or an ambiguous/unmapped result. Only a verified source mapping can drive a canonical edit. Resolve the mapping at the relevant content revision and presentation generation. Keep active IME/preedit and native focus with their existing gateway owner.

## Public surface

Illustrative TypeScript declarations show caller obligations. BlockRef, Anchor, Version, TypeKey, Result and CommandReceipt have their existing Chrysalis meanings. Read snapshots are immutable.

```ts
type TextRangeId = string
type TextLayerId = string
type Participation = "presentation" | "canonical"
interface PlacementInText {
  block: BlockRef
  anchor: Anchor                   // point with affinity, or source extent
  order: number                    // stable ordering at the same source gap
}
interface TextRangeSpec {
  type: TypeKey
  text: string
  placement: PlacementInText
  style: Readonly<ObjectValue>
  visible: boolean
  interaction?: TypeKey
  participation: Participation
}
interface ManagedRange extends TextRangeSpec {
  id: TextRangeId
  layer: TextLayerId
  generation: number
}
type TextChange =
  | { op: "create"; spec: TextRangeSpec }
  | { op: "update"; id: TextRangeId; fields: Partial<Omit<TextRangeSpec, "type" | "participation">> }
  | { op: "participate"; id: TextRangeId; as: Participation }
  | { op: "transfer"; id: TextRangeId; to: TextLayerId; expectedTargetGeneration: number }
  | { op: "remove"; id: TextRangeId }
interface TextLayerPort {
  get(id: TextRangeId): Readonly<ManagedRange> | undefined
  query(filter: { block?: BlockRef; intersects?: Anchor; type?: TypeKey; visible?: boolean }):
    readonly Readonly<ManagedRange>[]
  apply(changes: readonly TextChange[], base: TextLayerBase): Result<TextLayerReceipt>
  setVisible(show: boolean): void
  subscribe(receive: (change: LayerChange) => void): Lease<void>
  dispose(): void
}
interface TextLayerBase {
  generation: number               // expected layer version
  blocks: readonly { block: BlockRef; expected: Version }[]
}
interface TextLayerReceipt {
  created: readonly TextRangeId[]   // in request order
  generation: number
  commit?: CommandReceipt
}
```

The feature opens a scoped layer through the editor's registered extension host. Its versioned range type declares accepted placement forms, default style, permitted source mapping, input actions and layout invalidations. The gateway checks mode, focus and applicability before admitting an interaction; an extension can submit a registered command or update its presentation lease. It receives neither unrestricted input listeners nor a mutable text buffer. LayerChange identifies the layer generation, affected IDs or compact groups, removed IDs and damaged old/new Block intervals. Queries use logical anchors, including points at EOF and ranges covering the query interval. Visibility defaults to no filter.

A single apply supports bulk creation, mutation or removal. The caller can query the resulting state by returned ID or logical interval. Create in presentation scope materialises a contribution; create with canonical participation uses the promotion rules in the same transaction as ID allocation. An update can change any subset of the allowed fields and preserves omitted fields. When a patch changes text and placement together, validate the final state as one operation. Validate scoped ownership, generations, source revisions and target permissions together. Transfer requires both layer leases in the same Document and expected target-layer generation as well as source generation. Preserve the ID and re-evaluate visibility for both audiences. Batch membership can be stored as flat records or compact runs. The receipt returns new IDs without making the caller reconstruct identities from offsets. Clear a collection of presentation contributions with a bulk removal or dispose its lease. Explicitly removing a participating contribution is an authored deletion. Disposing the feature detaches its management and presentation; it never deletes authored text as cleanup.

## Admission and reversible participation

| Requested change | Required effect |
|---|---|
| Edit, move, restyle, hide or remove presentation-only text | Validate against the presentation base, invalidate old/new display intervals and publish a single layer change. No Document commit, dirty update, authored history, Standoff offset changes or save. |
| Restyle, hide or change input binding on participating text | Update the affected presentation. Canonical text, offsets and Standoff identity remain available to a headless reader. An extension wishing to *author* formatting submits the existing Block or Standoff Property command separately. |
| Promote at a gap | Resolve the current source placement; insert the managed string through TextBatch and bind its ID to the accepted interval. Replace its private display run with the canonical run exactly once in the originating presentation. Peers receive the committed text delta. |
| Demote | Verify the bound interval/preimage, capture its text, remove it through TextBatch and retain a presentation contribution with the same ID at the resulting gap in its managing scope. Peers outside the scope see the deletion. |
| Edit, move or remove canonical text through the handle | Replace, move or delete the verified extent by ordinary Document admission. A move is a coherent remove/insert on validated base coordinates. Moving a range across Blocks within its Document validates both Blocks. Apply ordinary Standoff policies and return the resulting anchor changes. |
| Promote a replacement projection | The explicit source extent and exact preimage define a replacement. It can consume authored text, so require a registered replace intent and current permission. Refuse ambiguous or hidden mappings. An empty contribution at a point must never erase adjacent text. |

Canonical participation is explicit even for empty text: a zero-length participating binding denotes a checked source gap. A change of binding with identical authoritative text can still require an owner metadata outcome and inverse, with no fabricated character splice. In a mixed batch stage authored mutations, binding pre/postimages and the scoped presentation handoff before publishing. An invalid, stale, unsupported or denied item leaves both planes untouched. Order edits against one base, refuse conflicting overlapping source writes, and emit at most one Document transaction and one coalesced change per affected layer. A purely presentational batch never opens a Document transaction.

Record exact authored splices, Standoff outcomes and the binding transition in Document history. Undo/Redo replays those outcomes independently of the originating client; apply the presentation handoff only to its still-valid lease. Never resurrect a disposed layer. Preserve subsequent independent styling/visibility changes; a changed draft generation prevents overwriting newer draft text on replay. Report the skipped handoff while still restoring the authorised semantic state. An ordinary source edit maps managed anchors at the same commit: disjoint anchors shift, an interior edit changes the value read through the binding, and exact replacement retains the ID on the new extent. For a cut crossing several claimed ranges, preserve only independently identifiable surviving extents; collapse a fully deleted binding to an affiliated gap or report a lost binding. Propose refusing ambiguous exclusive ownership before allowing a later semantic write through such a handle. Capture the admitted binding outcomes for reversal. A semantic Standoff Property follows its own registered policy independently.

## One materialised sequence

Interleave canonical slices and visible contributions by logical source position. At a common gap compare affinity, declared order and finally stable range ID. At promotion split a same-gap group around the promoted member: keep preceding contributions at its start and following contributions at its end. Demotion restores that relative order. Use stable ordering across layers for this handoff, including hidden members, so showing one later does not move it to the opposite side. Layer creation order, DOM order and asynchronous completion cannot decide which character comes first. Proposed rule: permit arbitrarily many inserts at a gap; refuse competing substitutions over overlapping source extents in the same view until a projection type supplies an unambiguous composition rule. Independent layers may appear in the order A, B, A within one shaped run. The editor can split runs for styling or input addressability without creating a container or plane per layer.

Rebase local anchors from accepted deltas. Invalidate only interested mounted slices, including old/new positions, shaping neighbours and dependent wraps. Paint-only colour changes reuse existing boxes. Text length, visibility or font metrics can change line breaks and move annotation fragments with **no** change of Document revision. Include the presentation generation in geometry validity. Reuse the editor's geometry cache and occurrence-local SVG decoration pipeline, with frame-batched reads before overlay writes. Virtual windows raise only intersecting contributions; a gap marker can enter a viewport independently of nearby authored spans. Navigation or editing into a hidden/ambiguous region requires an exact mapping or explicit refusal. Canonical copy, find, export and Save read authoritative text. A registered “copy as displayed” operation can separately choose a qualified projection.

| Registered use | Placement, update and observable result |
|---|---|
| Autocomplete delimiters | Two client-scoped ranges surround a draft. Editing or repositioning them leaves source text untouched. Cancel disposes the pair; accepting literal punctuation promotes the selected ranges in one transaction. |
| Generated note label | A label anchored to a note retains its ID when renumbered from “9” to “10”. Only interested occurrences reflow. The default label stays outside authored copy/save. |
| Zero-width annotation marker | A range follows an identified Standoff point. It may display “†” at that scalar gap while the underlying Segment remains a point. Removing the marker leaves the annotation intact. |
| Future transcription projection | A registered projection displays “Doctor” over source “Dr”. An interior displayed offset may have no exact source gap. Read-only display and explicit replacement have distinct admission rules. |

**What the two layer APIs can share.** Feature leases, scope, identity lookup, bulk validation, subscriptions, visibility, generation checks and disposal have callers in both Text Layers and Standoff Property Layers. Share these small operations where their invariants match. A Text Range contributes characters and a position map. A Standoff segment describes a point or extent and supplies semantic/presentation effects. A note-marker extension may use both by ID. Keep their payloads, query result types, canonical mutations and history contracts separate. No shared superclass or universal layer service is required.

## Worked acceptance trace

Start with canonical `ab`, a red Standoff covering just `b` at [1,2) with excluded insertion edges, and two clients. In client A place label `1` and delimiter `]` at gap 1 with before affinity and order 0 and 1 respectively. A shows `a1]b`; B and the headless reader see `ab`. Rename the label to `10`, then hide its layer. A now shows `a]b` with the same two range IDs. Verify zero semantic commits so far, including all deferred work.

Promote the delimiter. A still shows `a]b` once, B now shows `a]b`, and red moves to [2,3). The Document becomes dirty once. Demote it: A still sees the delimiter, B and canonical text return to `ab`, red returns to [1,2). Undo demotion from B and check that the same delimiter ID again binds the authored `]`. Close A, then Undo promotion from B: canonical text and red return to their originals, and A's closed layer stays closed. Repeat promotion with a stale base and check that both the draft and source retain their preimages. Compare revision/history separately from logical content.

For qualification, repeat with unrelated Documents and layers growing independently. Count source reads, history entries, dirty signals, unrelated subscriber calls, layout reads and path writes. A hidden/disposed layer causes no ongoing typing-time scan. Require one notification per affected layer per batch, no repository scans or snapshots during typing, and zero duplicate measurements for unchanged local fragments. Save/reopen restores participating characters once and excludes non-canonical strings, handles and layer caches. The current v1 schema can persist the resulting plain text. **Open decision:** should authored management identities, types and bindings also survive restart? A versioned optional record would preserve future addressability; runtime bindings alone keep the file smaller and end addressability at session close. Do not infer a wire extension from this contract.

## Glossary

- [Managed Text Range / Text Layer](../../ontology/glossary.md#concept-text-layer) — A managed range can contribute characters at a mutable placement. A Text Layer groups those ranges for bulk changes to their text or presentation.
- [Text gap](../../ontology/glossary.md#term-text-gap) — A boundary between scalars, including the two ends of the text.
- [Standoff property](../../ontology/glossary.md#concept-standoff-property) — Typed meaning, value and metadata attached to an extent or point.
- [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [Position / Range](../../ontology/glossary.md#concept-position) — A boundary or extent whose unit, origin and endpoint rules must be specified.
- [Endpoint affinity](../../ontology/glossary.md#term-affinity) — The side of a gap an endpoint follows when text is inserted exactly there.
- [IME composition](../../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
- [Ephemeral Property layer](../../ontology/glossary.md#term-property-layer) — A proposed SDK lease groups temporary highlights, tokens or other annotation effects for a client or Document session.
