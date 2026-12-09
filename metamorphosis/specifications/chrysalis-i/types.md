---
id: CHR-I-B
model: TO-BE
status: proposed-for-review
---
# B · Type Atlas

A Document is the persistence and transaction boundary. Its Text Block holds the authoritative text. The Document owns Standoff meaning and coordinates all anchorage changes. Each Window or headless caller holds a lease on that same authority. A new Window gets a new occurrence, even when it points to an already resident entity.

## Identity and lifetime

| Identifier | Allocator, scope and equality | Survives |
|---|---|---|
| OwnerId | Created once for a Document or Workspace, unique in the bound filesystem namespace for stored owners. A private transient Document receives a fresh runtime identity disjoint from other live owners. Two files claiming one owner require explicit resolution. | Rename, move with verified rebind, save and restart |
| BlockId / BlockRef | Owner allocates an opaque ID. Entity equality is the pair (owner, id). A root has its own BlockId too. Copy as a new Document mints an owner and rewrites local references deliberately. | Unmount, residency changes and order changes within that owner |
| RelationId | Edge owner allocates an ID. Two reference edges with equal endpoints can have different roles or order. An owned move within one owner retains the edge ID. | Reorder and reopen, including a temporarily unresolved reference |
| PropertyId / SegmentId | A Document allocates Standoff Property and Segment IDs. A Block Property ID is scoped to its Block. A Segment has one owning Property and one target Text Block in that Document. | Reanchoring, remount, Undo and restart |
| ClientId | Identifies one occurrence in its host context. A Workspace can retain the key and presentation settings across restarts. A transient host allocates its own disposable key. | A saved placement can restore the key. Live identity always includes mount generation. |
| Generation, revision, state token | Fresh mount generation per binding, fresh authority epoch per acquisition after eviction. Revisions increase on every actual commit including Undo. A history state token identifies one logical history position. | Only saved revision numbers are durable. Leases, epochs, state tokens and history are session values. |

## Wire values

Illustrative TypeScript declarations use strings for human-readable examples. Implementations should brand ID types at decode boundaries. Revisions and offsets are nonnegative safe integers. Offsets address gaps in the named Block's Unicode scalar sequence. A TypeKey includes publisher, name and major version such as `core/text@1`. A provider supplies a new key or a validated migration for incompatible semantics.

```ts
type OwnerId = string
type BlockId = string
type RelationId = string
type PropertyId = string
type ClientId = string
type TypeKey = string
type Rev = number
type Json = null | boolean | number | string | Json[] | { [key: string]: Json }
type ObjectValue = { [key: string]: Json }
interface BlockRef { owner: OwnerId; id: BlockId }
interface Range { start: number; end: number }  // nonempty, half-open
interface PropertyValue {
  id: PropertyId
  type: TypeKey
  value: Json
  meta: ObjectValue
}
type SegmentId = string
type Anchor = { kind: "range"; start: number; end: number }
            | { kind: "point"; at: number; affinity: "before" | "after" }
interface Segment { id: SegmentId; block: BlockId; anchor: Anchor }
interface Standoff extends PropertyValue { segments: Segment[] } // at least one
interface DocumentFile extends OwnerFile { kind: "document"; standoff: Standoff[] }
interface TextData { text: string }
interface BlockRecord {
  id: BlockId
  type: TypeKey
  rev: Rev
  data: ObjectValue
  properties: PropertyValue[]
}
interface Relation {
  id: RelationId
  kind: "owned" | "reference"
  role: TypeKey
  subject: BlockId                  // local to edge owner
  object: BlockRef
  order: number                     // unique among siblings in this role
}
interface Placement {
  client: ClientId
  target: BlockRef
  parent: ClientId | null
  via: RelationId                   // resolved in the parent target's owner
  bounds?: { x: number; y: number; width: number; height: number; z: number }
  overrides: PropertyValue[]
}
interface OwnerFile {
  format: "mutable.chrysalis"
  schema: 1
  kind: "document" | "workspace"
  owner: OwnerId
  root: BlockId
  rev: Rev
  blocks: BlockRecord[]
  relations: Relation[]
}
interface WorkspaceFile extends OwnerFile {
  kind: "workspace"
  locations: { owner: OwnerId; path: string }[]
  placements: Placement[]
}
```

The registered text component decodes TextData. DocumentFile.standoff stores each semantic record once, with its ordered segments. IDs distinguish coincident segments. Different Properties can interpret the same passage. Entity Block Properties remain in BlockRecord.properties. Authored segment order survives independent of visual order. Preserve unqualified input under the [file admission policy](persistence.md).

## Authority, clients and views

```ts
interface Version { epoch: string; rev: Rev }
interface TextEntity {                  // read-only view of DS03
  readonly ref: BlockRef
  readonly version: Version
  readonly text: string                 // coherent when the revision is published
  localSegments(): readonly SegmentHit[]
  readProperty(id: PropertyId): PropertyValue | undefined
}
interface Lease<T> { readonly value: T; release(): void }
interface SelectionState {
  anchor: number; head: number; affinity: "upstream" | "downstream"
  block: BlockRef; at: Version
}
interface Cell { readonly scalar: string } // reference valid only in its sequence
interface CellSequence {
  at(index: number): Cell | undefined
  position(cell: Cell): number | undefined
  adjacent(cell: Cell, direction: -1 | 1): Cell | undefined
  splice(at: number, count: number, insert: string): void
}
interface LocalBox { x: number; y: number; width: number; height: number }
interface Client {
  readonly id: ClientId
  readonly generation: number
  readonly target: BlockRef
  reconcile(change: BlockDelta): void
  rebuild(snapshot: BlockImage, at: Version): void
  unmount(): void
}
```

DS03 maintains the text field and Document-owned segments. Each I1-D Block has ID lookup, sparse affinity-aware gap handles and an overlap index. The public Mark is a frozen numeric projection. The owner stages exceptional changes and installs the splice, affected memberships, history and revision before delivery. A header edit in the multi-segment design reaches that Property’s affected Blocks. [Queries](services.md) · [Accepted outcomes](transactions.md)

**Demand-driven materialisation.** Residency means that an authority is present. Materialisation means that a client has raised some working representation. Mounting attaches a representation to a surface. A resident headless Document edits with zero Cells; an editable occurrence can retain all logical Cells and mount a window of DOM runs, or raise only a subset of Cells. A renderer may own handles for just the visible part of one segment. Releasing runs or a Block mount can retain a measured footprint in the enclosing presentation. Destroying the presentation releases its cache. These states have independent lifetimes.

## The five foundational Blocks

| Registered type | Durable facts, relationships and owner | Runtime materialisation |
|---|---|---|
| core/workspace@1 (SHELL composition) | Root of Workspace file. Owns Window and Application configuration Blocks. File keeps root spatial placements and known file locators. | Full-screen surface, current viewport transform and focus |
| core/window@1 (WIN) | Workspace-owned Block. A reference selects an Application. Its spatial occurrence stores outer bounds and z-order. | Draggable chrome, pointer capture, resize preview and live registration generation |
| core/application@1 (APP instance configuration) | Workspace-owned instance referring to an independently registered application definition and to the Document it opens. | APPSESSION supports windowed, supplied unwindowed surface, or headless mode. Session may outlive its last Window. |
| core/document@1 (DOC) | Document file root, owns ordered content. Holds no placement state for Windows showing it. | Authority, revisions and history. A persistent host adds a dirty baseline and manual save destination. A [transient host](semantic-input.md) holds a private lifetime lease. |
| core/text@1 (TEXT) | Document-owned text and entity Block Properties; indexed access to locally anchored segments. | Zero or more independently mounted editors, run projections or passive readers |

A Window **presents** an Application, an Application **opens** a Document, and a Document **owns and composes** Text. A Workspace **owns** its Window and Application configuration independently. The saved occurrence tree determines visual containment, including a second view of the same target. Reference cycles are legal. Recursive presentation stops on a target already on that occurrence's path. A root placement is implicitly under the Workspace's root occurrence. Its `via` resolves in the Workspace. Descendant `via` edges resolve from the parent target. Thus a Window's visual child can be an Application that has another structural parent.

| State category | Examples | Effective-value or expiry rule |
|---|---|---|
| Entity | Heading semantics, default font, text, annotated ranges | Document owner admits changes. All clients receive the committed outcome. |
| Occurrence presentation | Width, local text size, colour override | Workspace owner persists explicit overrides for a saved occurrence. Temporary hosts hold them for the session. Apply [per-type precedence](sdk.md). |
| Transient | Caret, hover, composition, request generation, frame cache, SVG | Private to an occurrence. Unmount detaches handles. A parent presentation may retain valid detached geometry. |

Visual containment confers neither write permission nor deletion rights. Closing a Window releases its client tree. Deleting an authored Window removes its Workspace-owned definition and dependent placement records in one Workspace edit. The referenced Application and Document have independent lifetimes.

## Identity through structural changes

| Operation | Outcome for identity, segments and references |
|---|---|
| Move within a Document | Retain (owner,id), Property and Segment IDs. Only composition edges and their order change. |
| Future move between Documents | Ownership is authored. Old owner-qualified references become unresolved and retain their original target. The destination uses a new qualified identity even if its local ID is retained. Decide retain versus mint at transfer design. Offer an explicit repair action for prior references. |
| Copy | Allocate a new Block identity, leave source and its references untouched. Proposed default for a same-Document copy is independent copied Properties with new IDs for the included segments, preserving source grouping among copied segments. Adding the copy as another segment of the original assertion requires explicit intent. |
| Transclude | A non-owning live relationship targets the original qualified Block. It can become unresolved. Repeated traversal has a cycle guard. |
| Project | A client presents the same authoritative target. Creating a view creates no authored relationship unless the user separately saves a placement. |

**Structural segment policy for review.** A split in one Document leaves intact segments on their side and rebases right offsets. For a crossing range retain the left Segment ID and allocate a right Segment ID under the same Property. A point on the split goes left for before affinity and right for after. Merge translates right anchors by the previous left length and keeps distinct IDs. Deleting a Block removes only its segments and applies the final-segment rule in E. Undo restores all IDs and order. For a future transfer of one Block in a multi-Block assertion, require an explicit disposition: detach moved segments, or create a separately identified destination assertion with provenance for the transferred subset. Prevent a single Document-owned Property from spanning two owners. Decide atomicity and cross-file recovery before offering that operation.

**Alternative displayed text.** In this slice editable clients share scalar source coordinates. A future normalised, redacted or expanded projection needs a revision-qualified source↔display map that returns exact, ambiguous or unmappable positions, including many-to-one and hidden spans. Resolve edits against verified source intervals or offer read-only display. A display Cell ordinal or a visible glyph alone cannot identify authored text. No general projection engine is required.

<a id="glyph-units"></a>
## Character rendering units and token batches

**CI-F31/F32 · contract only.** A Text Layer supplies characters; a Standoff layer supplies effects on anchored characters or gaps. A substitutive Standoff effect supplies the visible glyph for an existing rendering unit. For example, an illuminated “A” still contributes exactly the same scalar to Document.text. None of these roles requires a separate rendering surface per layer.

```ts
type GlyphAddress =
  | { kind: "source"; block: BlockRef; revision: Version; range: Range }
  | { kind: "contribution"; block: BlockRef; id: TextRangeId; generation: number;
      range: Range } // local scalar offsets in this Managed Text Range

interface GlyphUnit {
  address: GlyphAddress
  text: string                         // exact logical slice
  kind: "scalar" | "grapheme" | "run"
  caretGaps: readonly number[]         // permitted local scalar gaps, including both ends
  direction: "ltr" | "rtl"
}
interface GlyphMetrics { advance: number; ascent: number; descent: number }
type GlyphGraphic =
  | { kind: "asset"; key: string }     // editor-resolvable image or existing SVG asset
  | { kind: "svg"; markup: string }    // inert visual fragment accepted by the host
interface GlyphProduct {
  graphic: GlyphGraphic
  metrics: GlyphMetrics
  caretAdvances?: readonly number[]    // inline-axis offsets paired with caretGaps
}
interface TokenBatch {
  base: number                         // Block-local scalar gap of this group
  starts: Uint32Array                  // inclusive scalar gaps relative to base
  ends: Uint32Array                    // exclusive gaps relative to base
  classes: Uint16Array                 // indices into the extension's class table
  classTable: readonly string[]
}
```

A renderer can bind an image or SVG in the mounted Cell or run while retaining the logical address in the editor's occurrence-local map. A unit stays within one exact source or contribution address. A multi-character run requires a verified hit/caret map and shaping-safe edges; otherwise keep native shaping. A source property can follow its verified displayed fragments. A contribution-local effect binds to its range ID and generation. No guessed mapping from a generated label to adjacent authored text is permitted. A zero-width marker may paint an annotation at a gap; substituting a glyph requires a nonempty unit.

TokenBatch is a compact illustrative transport at the sizes qualified by the slice. A producer may lend equivalent read-only buffers, with explicit ownership until replacement/disposal. Validate equal column lengths, class bounds, sorted starts and checked scalar extents once on admission. A UTF-16 or byte-based parser converts against the analysed text revision before publication. Diagnostic ranges can overlap lexical ranges. Use the existing point form for gap-only diagnostics. Token classes, parser trees, SVG products and glyph caches are derived state, outside the native file schema.

## Glossary

- [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [Text gap](../../ontology/glossary.md#term-text-gap) — A boundary between scalars, including the two ends of the text.
- [Endpoint affinity](../../ontology/glossary.md#term-affinity) — The side of a gap an endpoint follows when text is inserted exactly there.
- [Standoff](../../ontology/glossary.md#term-standoff) — Storing an annotation separately from its source text and tying it to a range or point.
- [Placement / occurrence](../../ontology/glossary.md#concept-placement) — A placement records participation in an authored arrangement. An occurrence is one appearance of content in a presentation and has its own mounting lifetime.
- [Document](../../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
