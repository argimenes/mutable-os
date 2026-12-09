---
id: CHR-I-D
model: TO-BE
status: proposed-for-review
---
# D · Three extension contracts

A heading is an authored Property on a Text Block. A red underline is an authored Property on an identified text range. A local image has a Block type of its own. All three can be installed by the same module entry point and reconstructed by the same owner. Their mutation and presentation contracts differ.

## I1-D committed Delta

The trial Editor binds one Block of one Document. An accepted command publishes an immutable Delta with the target, owner baseRevision and revision, dirty status, an optional splice and a properties array. The splice gives its pre-edit scalar and UTF-16 gap, removed and inserted strings, and both scalar lengths. Its post-edit cut starts at the same gap. The following rules govern native and external clients. [Public types](../../chrysalis-i/sdk.ts) · [Range policy](transactions.md#splice-and-range-policy)

| Consumer interest | Contract |
|---|---|
| Text and numerical translation | Apply the splice once. A scalar gap strictly after the cut moves by insertedScalars − removedScalars. At a pure insertion, a left-affine gap stays before the insertion and a right-affine gap follows it. Use the owner’s query for current bounds. |
| Identity and referents | The properties array identifies creation, retirement and rebinding of the start, end or both referents. Each explicit change carries its applicable frozen numerical preimage or postimage. A rebound can keep the same numerical gap. Both owner-scoped IDs survive a rebind. Array order carries no priority. |
| Semantic payload | I1 has an immutable registered type and segment identity. A splice preserves them. The later SetStandoff operation carries authored header edits separately. |
| Textual membership | Removed scalars intersecting the old extent and inserted scalars intersecting the new extent change the covered text. A strict interior insertion can therefore change membership across many ranges with an empty properties array. A membership reader can query the inserted interval and consult removals or its subscriptions of interest. |
| Revision-specific detail | During target delivery, editor.detail(delta, id) returns frozen before/after values and membershipChanged for that splice. Creation and retirement without a splice are lifecycle-only. An unknown ID has absent values. Capture the result with its revision for delayed use. Passing a different target’s Delta or a Delta outside publication raises an error. The exception lookup is built once per publication on first demand. |
| Live coordinates | editor.mark(id) resolves current bounds. Passing an expected owner revision rejects a stale read. marks() explicitly enumerates ordered snapshots. intersect(a,b) returns ID-ordered hits for a nonempty half-open interval. boundaries(g) returns IDs with an endpoint at g, in unspecified order. |
| Geometry and derived representations | Each occurrence patches its text synchronously. Text or a local width/font change can invalidate shaping and wrapping regardless of Property events. The browser owns layout in this trial. A native editor queries endpoints needing affinity repair. An inspector resolves its visible IDs at display time. Neither layout nor presentation advances owner history. |

**Migration from I1-C.** Replace reads of Delta.marks and Delta.touched according to the interest above. A service following semantic identity consumes explicit Property events. A caption, membership analyser or exporter can request the amount of detail it needs. Existing text-only and owner metadata subscribers retain their delivery paths. A Block subscriber can see gaps in owner revisions due to sibling edits. Delayed consumers needing the historical text beyond the splice must retain their own preimage or scoped snapshot. [Working extension and revision tests](../../chrysalis-i/test/delta.test.mjs)

## Registration and admission

Illustrative SDK signatures. Schema denotes a versioned JSON value schema with deterministic validation. Defs are immutable after registration. Names ending in Port or Binding denote scoped interfaces supplied by the host. Extension code can propose authored edits only via Commands.dispatch. Installation validates references and conflicting keys across the whole batch before making it discoverable.

```ts
interface Definition {
  key: TypeKey
  label: string
  schema: Schema
}
interface RoleRule {
  role: TypeKey
  end: "subject" | "object"
  kind: Relation["kind"]
  peer: { type: TypeKey } | { capability: string }
  min: number
  max: number | "many"
}
interface BlockType extends Definition {
  // Optional reusable text, composition and asset components can be combined.
  capabilities: readonly string[]
  relationshipRules: readonly RoleRule[]
  create(args: Json): Result<ObjectValue>
  decode(data: ObjectValue): Result<ObjectValue>
  encode(data: Readonly<ObjectValue>): ObjectValue
  mount?(port: MountPort): Result<Client>
}
type Damage = "content" | "style" | "geometry" | "overlay"
interface BlockPropertyType extends Definition {
  appliesTo: readonly string[]            // target must offer at least one
  scopes: readonly ("entity" | "occurrence")[]
  group: string
  multiplicity: "onePerGroup" | "many"
  inherits: boolean
  effect(value: Json): PresentationEffect
  bind?(effect: BlockEffectPort): Lease<void>  // scoped behaviours and commands
  invalidates: readonly Damage[]
}
interface BoundaryPolicy {
  atStart: "include" | "exclude"
  atEnd: "include" | "exclude"
  partial: "retainSurvivors"
  replaced: "coverReplacement" | "retireSegment"
  deleted: "removeSegment" | "pointBefore" | "pointAfter"
  finalSegment: "retireProperty" | "refuseRemoval"
}
interface StandoffType extends Definition {
  target: "standoff.text"
  boundary: BoundaryPolicy
  render?(port: RenderPort): RenderBinding     // augmentative effects
  substitute?(context: GlyphContext): GlyphOffer
  substitutionUnit?: "scalar" | "grapheme" | { kind: "segmentRun"; maxScalars: number }
  interaction?: InteractionContribution
  anchorKinds: readonly ("range" | "point")[]
  invalidates: readonly Damage[]
}
interface RegistrationBatch {
  blocks?: BlockType[]
  blockProperties?: BlockPropertyType[]
  standoff?: StandoffType[]
  commands?: CommandSpec[]
}
interface ExtensionHost { install(batch: RegistrationBatch): Result<Lease<void>> }
```

A scope-specific schema is checked on create, set, decode and migration. Each definition declares the permitted data and metadata, including defaults; a deterministic factory supplies initial values. Constructed records receive their IDs from the owner. Child role checks, identity uniqueness, range checks and affected cross-record invariants still run at owner admission. encode/decode are pure over JSON, independent of DOM. Plugins cannot replace core shape checking with a renderer. The intrinsic mount port provides read/subscribe, occurrence context, supported presentation strategies and a scoped command submitter. A headless reader can use the same definition. A type supplies its own rendering function or imports an underline, style or wrapped-path helper. Conformance includes withdrawing it independently of authoring.

**Relationships.** An authored edge has a role key, subject and object. Both Block types declare compatible ends, form and counterpart. Role multiplicity is checked per declared end and role in the final staged graph. For cross-owner references the writer can enforce subject-side cardinality and verify the other end's type and role on new admission. The profile admits only unlimited incoming cross-owner reference roles. A stronger object-side restriction would require coordination at its owner. Permit unresolved existing references on reload with their original identities.

| Role key (all core keys at @1) | Subject accepts → object offers | Form, cardinality |
|---|---|---|
| window | Workspace → Window | owned, 0..many per Workspace, exactly one owning parent for Window |
| application | Workspace → Application config | owned, 0..many, exactly one owning parent |
| presents | Window → Application config | reference, one per ready Window, many Windows may present one Application |
| opens | Application config → Document | reference, one for this editor application, many incoming references |
| content | Document or admitted Container → any Block offering document.content | owned, ordered, 1..many for ready editor Document, 0..many for Container, exactly one owner for each nonroot entity |

New Document construction stages the root, first empty Text Block and content edge together before publication. Workspace construction can begin empty. Workspace insertion of a ready Window stages required targets and edges together. Validate ordering within the affected role. Test both ends, the global single-owner rule and ancestor chain for cycles. A reference edge can point to an ancestor where the specific role permits it. Deleting a subject removes its outgoing edges. Deleting an owned target requires an explicit subtree operation and local reference disposition. Reject a dangling owned edge. Other files may keep an unresolved external reference. Cross-owner reparenting is outside the slice.

## Foundational registrations

| Block type | Public contract exercised |
|---|---|
| core/workspace@1 | composite with spatial host, ordered Window/Application configuration relationships, fullscreen mount |
| core/window@1 | composite with window-chrome mount, presents role, move command on Workspace placement |
| core/application@1 | record with app-definition key and opens role, start in requested mode via APPSESSION |
| core/document@1 | composite with document.content slot and persistence-boundary capability. Core supplies the owner service for this admitted boundary family. |
| core/text@1 | optional text component with standoff.text, document.content and text.layout capabilities. Uses the reusable text editor and canonical splice handler. |

The privileged operations are owner creation, validation/install of a transaction, filesystem replacement and live host resource allocation. Choosing a colour, a new semantic record or a Block's view requires none of those privileges. Changing a shared persistence guarantee or changing the canonical text grammar is a separate core review under EXT-REV-01. [Extension review](../../decisions/register.md#ext-rev-01)

| Standoff key | Value, strategy and damage |
|---|---|
| core/bold@1 | JSON true, font weight on covered runs, style + geometry + overlay |
| core/italic@1 | JSON true, italic face on covered runs, style + geometry + overlay |
| core/underline-red@1 | JSON true, core/svg-underline@1 with red stroke, overlay |
| core/underline-blue@1 | JSON true, same strategy with blue stroke, overlay |

All four exclude pure insertions at the edges, retain surviving coverage, preserve fully replaced segments and remove wholly deleted range segments. A run is bold or italic if at least one applicable descriptor enables that style. Removing one of two overlapping bold descriptors preserves the other effect. Underline IDs remain separately inspectable even when ranges coincide. Bind from a validated snapshot, patch only affected coverage and release bindings when a descriptor or client is removed. A style renderer can use run spans without nesting an arbitrary graph of authored ranges.

| Block Property key and schema | Applicability, scope, group and effects |
|---|---|
| core/heading@1, integer 1 or 2 | standoff.text, entity only, heading group. Render accessible heading level with corresponding default metrics. Setting H2 on H1 updates the same descriptor ID. |
| core/background@1, #RRGGBB | visual surface, entity or occurrence, background group. Paint the surface, no inherited background and zero character remeasurement. |
| core/text-colour@1, #RRGGBB | text.layout or text-bearing composite, either scope, foreground group. Inheritable, paint only. |
| core/font-size@1, finite positive CSS px | text.layout or text-bearing composite, either scope, size group. Inheritable, style + geometry + overlay. |
| core/align@1, start / center / end / justify | text.layout, either scope, alignment group. Inheritable when the parent supplies it. Invalidate line fragments and dependent overlays. |

Each built-in uses onePerGroup. Here `appliesTo` lists alternatives, an empty list declines all. Visual surfaces advertise the applicable capabilities explicitly. The optional Block Property binding receives its installed Property ID and validated value plus an update on value change or a rebind; withdrawal disposes the effect and its commands. A valid set in the same group replaces the prior effective member in that scope as one transaction. Unknown or ambiguous compatibility refuses the edit. Additional types using many must define a deterministic composition order, or register a distinct group. The owner checks group conflicts before install.

**Effective presentation.** Resolve each slot from host defaults, inherited effective presentation of the visual parent (only for inheritable slots), intrinsic defaults including the entity heading style, explicit entity slot value, then permitted occurrence override. Highest present layer wins. A heading's accessibility role/level travels with the entity through every host. Selecting another font size changes its metrics only. No visual-parent traversal across an unmounted external reference. A parent change propagates only to mounted descendants that inherited the affected slot. Keep both cascade sources to detect a change in provenance without measuring an unchanged effective value. Behavioural effects such as accessible heading semantics must be deterministic and installed/disposed with the binding. A future Property requiring an authored side effect must express it in a planned transaction, never a mount callback.

**I5-B implementation.** One registered group accepts a single authored member in each scope. A set preserves that member's descriptor identity and array position, including when changing to another type in the group. A remove followed by a new set creates a new identity. Additional groups can contribute independently. The resolver returns the winning registered type, value, layer and available source identities for each group in deterministic group order. Font size uses positive CSS pixels within the existing Mutable JSON numeric profile. The profile admits finite numbers and requires integer literals to be safe integers. The qualified consumer can inspect provenance without mounting. Direct descriptors and derived parent contributions from a saved edition remain separate fields. [Public contracts](../../chrysalis-i/sdk/block-properties.ts) · [Consumer](../../chrysalis-i/qualification/i5b/reading-status.mjs)

**Type identity and behaviour.** A versioned TypeKey identifies authored semantics. Capabilities describe operations an instance supports; relationshipRules independently admit reciprocal subject/object roles, forms, cardinality and peer type/capability. Record, text and composite are useful implementation recipes. An extension can combine text, child composition, assets and spatial behaviour using its own codec and public components. Reject incompatible schemas or conflicting claims for one field at install. Adding such a type requires no enum or core dispatch change.

## Durable Property and Segment commands

Use Document-scoped CreateProperty(type,value,meta,segments), UpdateProperty(id,value,meta), RemoveProperty(id), AddSegment(property,block,anchor), RemoveSegment(property,segment), and SetAnchor(property,segment,block,anchor). Move/expand/contract resolve the selected Segment ID and produce a SetAnchor. A range moves by adding a signed scalar distance to both gaps; expansion/contraction moves the chosen edge only. Bounds must be valid for that Block. A point can move or be deliberately reassigned; contracting a range to zero refuses unless an explicit point conversion is admitted. Reassignment may move a segment between Blocks of the same Document. The indexed queries in C expose both directions. One contextual **Remove annotation** command deletes the selected Property without editing the text. An optional discoverable shortcut can invoke it when inspection has an identified target; offer a chooser for overlap. Backspace in ordinary text keeps its editing meaning. [Policy and inverses](transactions.md)

## Rendering, effects and registered interactions

```ts
interface RenderSlice {
  property: Readonly<StandoffHeader>; segment: Readonly<Segment>
  visible: Anchor; layout: number; client: ClientId
}
interface RenderPort {
  fragments(slice: RenderSlice): readonly LocalBox[] | "pending"
  boxes(block: BlockRef, visible: Anchor, layout: number): readonly LocalBox[] | "pending"
  lines(): readonly VisualLine[]
  lane(slice: RenderSlice): number | "pending"
  overlay(layer: "annotation" | "supplement"): OwnedDrawing
  styleRuns(batch: TokenBatch, visibleRows: readonly number[], styles: ReadonlyMap<string, PresentationEffect>): void
  invalidate(damage: Damage): void
}
type RenderBatch =
  | { kind: "tokens"; block: BlockRef; batch: TokenBatch; indices: readonly number[]; clip: Range; layout: number }
  | { kind: "segments"; visible: readonly RenderSlice[] }
  | { kind: "bulk"; type: TypeKey; block: BlockRef; anchors: readonly Anchor[];
      indices: readonly number[]; clip: Range; layout: number }
interface RenderBinding { update(batch: RenderBatch): void; dispose(): void }
interface OwnedDrawing {
  path(key: string, localPath: string, stroke: string): void
  label(key: string, at: LocalBox, text: string): void
  remove(key: string): void
  dispose(): void
}
interface InteractionContext {
  client: ClientId; activeMode?: TypeKey; property: PropertyId
  segments: readonly SegmentId[]; gap?: number; key?: string
  event: "enter" | "exit" | "hover" | "click" | "key"
  submit(request: Request): Result<CommandReceipt>
}
interface InteractionContribution {
  priority: number
  events: readonly ("enter" | "exit" | "hover" | "click" | "key")[]
  applicable(context: InteractionContext): boolean
  commands: readonly TypeKey[]
  mode?: TypeKey
  handle(context: InteractionContext): "observe" | "consume" | "pass"
}
interface BlockEffectPort {
  readonly property: Readonly<PropertyValue>
  readonly target: ReadPort
  setPresentation(effect: PresentationEffect): void
  contextualCommands(keys: readonly TypeKey[]): Lease<void>
  request(damage: Damage): void
}
```

RenderSlice.segment carries the complete logical anchorage, including both offscreen ends. visible is the intersection with the raised text. A semantic header or geometry generation change updates only affected live bindings. Bulk input borrows the layer’s range array and supplies only intersecting indices; the bracket and underline helpers may call boxes for clipped anchors without allocating Property objects. The editor supplies local transformed fragments and lanes after its read phase; pending schedules a future update. OwnedDrawing accepts keyed SVG path/fill or supplementary labels and removes this binding's contributions on release. Supplementary labels use text content and all coordinates are local. The stroke path may express arbitrary wrapped geometry. A new bracket renderer constructs end hooks only at visible **true** endpoints and draws clipped continuation strokes on wrapped lines. It uses no live layout reads. Optional run-style, underline and split-path helpers use this same port. Unmount, property retirement, layer disposal or module withdrawal releases bindings, handles, listeners and generation-bound work. Render effects have no direct mutation authority.

InteractionContext supplies event kind, active client/mode, target Property, matching Segment IDs, checked logical caret or hit, modifiers and scoped submit/preview facilities. The gateway intersects actual registered interests with local queried hits; no interest means no annotation lookup on ordinary typing. Deduplicate by Property across overlapping segments and send enter/exit when membership crosses zero. Pure observers may show a supplemental label but cannot cancel input. Explicit mode activation binds to one selected Property/occurrence. Precedence is composition/native reserved handling, explicit active mode for declared keys, then an eligible targeted click or registered contextual shortcut, then ordinary editor handling. Break simultaneous priority ties by declared priority then stable type, Property and Segment IDs; an ambiguous destructive shortcut requests target selection. Notify observers separately; dispatch at most one consumer. A non-mode handler cannot consume printable text. Escape, lost focus, removal, generation change and provider release exit the mode and release its contributions. No competing DOM listeners.

**Three-SDK qualification.** An external module registers a captioned note Block combining editable text with ordered child support. Its own command toggles a schema-defined caption field via SetDataField. An inspection Block Property adds an accessible supplementary caption and contextual action through BlockEffectPort. A proof Standoff draws the custom bracket through RenderPort; clicking it enters a bounded inspection mode. Register a command for removing the selected annotation, a bulk search layer, and a current-line tint that reads cached lines. Compare first-party and external privileges. Create all three, cold reopen without the module, edit a qualified sibling, restore the module, and inspect IDs, order, values, custom effects and commands. Reject a duplicate key or invalid value as a unit. Verify one consumption under overlap, zero duplicate geometry reads, no global input listeners and complete disposal.

## Ephemeral Property layers

```ts
type LayerSource = { key: string } & (
  | { kind: "managed"; block: BlockRef; id: TextRangeId; generation: number; anchors: readonly Anchor[] }
  | { kind: "ranges"; block: BlockRef; anchors: readonly Anchor[] }
  | { kind: "tokens"; block: BlockRef; batch: TokenBatch }
  | { kind: "references"; properties: readonly PropertyId[]; segments: readonly SegmentId[] })
type Stamp = { document: OwnerId; epoch: string; revisions: ReadonlyMap<BlockId, Rev>;
               queryGeneration: number; layoutGeneration?: number }
interface Layer {
  readonly version: number
  patch(groups: { remove: readonly string[]; put: readonly LayerSource[] },
        expectedLayerVersion: number, stamp: Stamp): Result<void>
  replace(sources: readonly LayerSource[], stamp: Stamp): Result<void>
  add(sources: readonly LayerSource[], stamp: Stamp): Result<void>
  remove(keys: readonly string[]): void
  clear(): void
  visible(show: boolean): void
  dispose(): void
}
```

The runtime creates an opaque feature-owned lease for a registered type, a Document-session or client scope, and an invalidation policy. Each source group has a caller-provided stable group key (the remove keys). Bulk add/replace validates the stamp and atomically swaps only that layer's groups. Publish one invalidation per affected subscribed presentation; allocate drawing handles only where visible. Separate features cannot clear each other's layers. A session layer is shared by clients of the same resident Document and expires at session close. Client scope expires on client destruction. Hide releases visible handles and can retain range data. Release cancels tasks, source subscriptions and pending frame requests. Clearing an empty layer is a no-op.

Policies: track a committed splice map; invalidate on source edit; rerun the originating query with cancellation; follow durable Property/Segment IDs by resolving current anchors; or regenerate from layout on a fresh generation. A deleted target drops its effect without deleting unrelated groups. A delayed producer must prove current scope, epoch, source revisions, query generation and (for layout) live layout generation before publication. Compact arrays and ID groups are sufficient. A feature may lazily materialise only visible decorations through editor.decorations / editor.temporaryRanges. Layer operations never emit a durable mutation, dirty transition, authored Undo entry or saved record. A line extension may use the same surface and cached lines directly without creating one Property per line.

**Managed Text Ranges.** Text-producing extensions use a scoped Text Layer. A registered range can change its text, placement, style, visibility, interaction and canonical participation while keeping its ID. Layer leases and bulk notifications can reuse the collection machinery above. [Typed contracts, extension cases and semantic handoff](text-layers.md)

<a id="glyph-substitution"></a>
## Opt-in character substitution

The default path emits native shaped text. The existing render hook can contribute styles, brackets or underlines to the resulting run. An optional **substitute** function lives on the registered StandoffType implementation. The default offer unit is a grapheme. A type can request an independently shapeable scalar or its whole anchored text segment up to a declared finite bound. Reject an overlong or unmappable unit before calling the hook. A managed layer source addresses scalar gaps inside the named Text Range. Check its generation and client/session visibility at admission and delivery. Disposing or revising the range invalidates that source; promoting it requires a verified mapping before the effect may bind to canonical coordinates. A durable Standoff segment continues to target Document text only. The type author owns asset selection and generation; the editor owns the inline host, input addressing, measurements and cleanup. A Standoff type can implement both hooks. [Rendering-unit types](types.md#glyph-units)

```ts
interface GlyphContext {
  unit: Readonly<GlyphUnit>
  property: Readonly<StandoffHeader>
  segment: { id: SegmentId | string; address: GlyphAddress } // full matching segment
  client: ClientId
  presentation: { fontKey: string; emPx: number; scale: number; theme: string }
  providerGeneration: number
}
type GlyphOffer = { kind: "decline" } | {
  kind: "offer"
  key: string                         // all generator-specific input dependencies
  estimate: GlyphMetrics
  obtain(signal: AbortSignal): GlyphProduct | Promise<GlyphProduct>
}
```

**First in, best dressed.** For the same unit, traverse eligible Properties in their established logical application order. Disabled, hidden, non-covering or withdrawn contributions are ineligible. The cheap substitute hook may decline. The first offer reserves the unit; only then obtain or reuse its product. Display native text while a reserved offer is pending. An unavailable asset, failed generation, invalid mapping or unusable product counts as a decline for that input key; continue to the next candidate. With no usable offer, retain native text. Ignore late completions for revoked reservations. Removing the winner re-evaluates the affected unit. All applicable augmentative effects remain eligible. The gateway's **input** priority never enters this visual decision.

Use the Document's authored Property order across Blocks/segments and its restored slots on Undo/reopen. A Property covering a unit by two segments gets one turn, with the first matching segment in its authored order. For ephemeral substitutions, preserve an application slot when the scoped contribution is applied. Proposed mixed-scope convention: seed the session with the saved authored order; interleave subsequent applications in accepted application order, filtering by visibility in each client. Reserve a bulk producer's slot when its request is admitted and preserve declared item order within the batch; refresh of an existing binding keeps its slot. A newly restored client reads this order from logical state. It never assigns slots from mount, viewport, DOM traversal, provider readiness or animation-frame callbacks. Undo restores the original relative slot. This is ordering metadata for active substitution claims; it imposes no new durable renderer priority setting.

**Bounded run conflicts.** Resolve intersecting offers in application order over the logical shaping neighbourhood, including candidates that start before the viewport. An accepted offer claims its whole unit. A later offer may claim an uncovered, independently shapeable unit or decline. Never split an accepted grapheme or slice an SVG to manufacture interior caret stops. Limit eligibility and preparation to the demanded units and their bounded shaping dependencies. Native text continues across a run boundary where splitting would change Arabic joining, a ligature or grapheme segmentation and the renderer cannot preserve the mapping. [Cadence and host obligations](algorithms.md#glyph-damage)

**Historical witness · AS-IS.** At Mutable revision `1eceb09fd8c93b817ae28ac11cc27e5bdf9d1555`, InitialisController registers a character-surface callback, acquires an InitialisService lease and disposes it on abort. Its apply command checks for one supported uppercase Latin character and rejects overlapping or adjacent character surfaces. InitialisService shares work and releases cached bitmaps/URLs. The character-surface tests exercise failed and late results. Chrysalis can reuse these behavioural lessons while permitting competing registered substitutions. The brief calls the example generator *Initialo*; the witness in this checkout is named *Initialis*. [Controller](../../../src/features/initialis/controller.ts) · [Generator and cache](../../../src/features/initialis/service.ts) · [Surface tests](../../../src/rendering/character-surface.test.tsx)

<a id="syntax-layers"></a>
## Language highlighting through an ephemeral layer

A registered language extension acquires a read-only, revision-qualified Text Block and subscribes to its committed text deltas. It can analyse in Node or a worker with zero Cells, DOM nodes or geometry. Its tokeniser/parser owns checkpoints, grammar versions, embedded-language dispatch and class/style mapping. A separately leased diagnostic layer can draw a wave or mark a point. Neither needs a new editing command or a language branch in the editor.

For example, a group with base zero can supply `starts=[0,4], ends=[3,5], classes=[0,1], classTable=["keyword","identifier"]` for “let x”. Strings, numeric literals, comments, operators, type and function names, embedded regions and error categories are additional extension-defined classes. RenderBinding receives the admitted columns and indices of intersecting visible rows. styleRuns applies the registered effects to shaped runs; overlay decorations use the existing geometry and layers. No object, subscription or SVG path per token is required. Distinct scopes can hide the lexical or diagnostic layer while durable annotations and other ephemeral layers continue to render.

**Patch contract.** Full analysis supplies a single layer.replace. Incremental analysis submits one layer.patch containing just retired and replacement group keys, at one expected layer version and source Stamp. Replacing a key swaps its complete group; an empty replacement can retire the final tokens in a region. Reject duplicate or contradictory keys and invalid rows before publishing. Groups may cover stable parser chunks or another partition chosen by the extension. Include old groups whose tokens straddle the changed region and their full new extents. Range filtering uses base plus local gaps. Rows can be retained by sharing their buffers under a new verified base. One validated swap produces one coalesced notification per affected subscribed presentation. This avoids a full layer rebuild and transiently doubled or missing tokens. Check the source epoch, Block revision, query/grammar generation, layer version and lease at installation; superseded work is cancelled or discarded. Disposal releases batch buffers, parser subscriptions and outstanding jobs.

The analyser subscribes to text deltas for its enabled target Blocks. Selection changes, painting and layout-only revisions do not trigger parsing. Schedule full parses outside the synchronous input turn, coalesce superseded jobs and leave immediate caret feedback to the editor. After a splice, the host supplies before/after coordinates and a logical position map. Unchanged groups may share compact storage with a translated base when the extension proves their parser state remains valid. Mark uncertain coverage stale immediately and suppress it from current results. A whole-Block parser can invalidate all its groups by generation, then replace them in one publication. An incremental parser can restart at an earlier safe checkpoint, reanalyse until both parser state and mapped boundaries converge, and retain verified suffix groups. If a newly opened multiline comment never closes, reanalysis can extend to the end of the Block. An async result for an intervening older edit cannot certify any newer coverage. The editor never decides where a language is lexically stable. Publishing or hiding either layer changes no text, durable Property, saved generation, dirty indicator or authored history.

## I5-A · supported semantic and independent read ports

Use `DocumentAuthority.semantics` for headless authoring or the revocable `Resource.semantics` through an application lease. Both Property owner scopes use `createProperty`, `updateProperty`, `removeProperty`, `addSegment`, `removeSegment` and `setAnchor`. Header-only type lookup, identified segment lookup and Block-local queries have separate costs. Live hits carry numeric handles. Saved Block and fragment hits use the same header and segment fields with persistent string identities. Independent presentation uses the registered view for the source Block type. [Implemented contract](../../chrysalis-i/sdk/standoff.ts) · [Independent example](../../verification/i5/independent-retrieval.md)

## Implemented I5-C presentation contracts

A host registers a versioned semantic type with `registerStandoffRenderer`. A provider supplies either a native run style or a `render(slice, drawing)` callback. At Paint the callback receives the authored header, the complete Segment anchor in source scalar gaps, its visible intersection and immutable occurrence-local fragments. Fragments carry stable drawing keys within the Segment, assigned lanes, overflow and optional physical X coordinates for its true endpoints. A point has its own anchor kind. A renderer can update or remove its keyed paths or plain-text labels synchronously. Omitted keys expire at callback return. Failure clears partial drawings for that binding.

This callable profile implements the earlier RenderPort proposal with one immutable slice and a synchronous owned drawing capability. The host performs the batch, joint measurement, subscription routing and binding release. An independent bracket needs one callback for both live and saved text. The bulk layer and substitution proposals retain their later allocations. [Public contracts](../../chrysalis-i/html/standoff-rendering.ts) · [Independent bracket](../../chrysalis-i/qualification/i5c/proof-bracket.mjs)

A registered view acquires a scheduling scope through `port.frame`. A consumer obtains an independent lifetime through `frame.reactions(onFailure)`. Scheduling identity is the triple of scope, phase and object key. Re-offering that triple replaces the callback. The consumer keeps the damage that callback must drain. Disposal cancels its scope tree, and a failed reaction expires its own scope tree before the diagnostic runs. The HTML text inspection port also exposes committed geometry identity changes, a read-only slice lookup and cumulative work. A reader can subscribe before the first measurement, release its subscription and cancel its child scope separately. [SDK examples and lifecycle](../../chrysalis-i/SDK-GUIDE.md#coordinate-independent-deferred-reactions)

## Implemented HTML extension boundary · Final Chrysalis

A registered renderer declares native run styling or drawing, optionally choosing raw placement. The drawing handle expires on callback exit. A component may pass its reaction scope to the occurrence’s observation and raw-demand APIs. Row identity and source scalar coverage belong to the mounted source. Physical fragments use local SVG CSS pixels. Source revision, mount identity, physical generation and publication sequence answer different validity questions. [SDK guide](../../chrysalis-i/SDK-GUIDE.md#coordinate-independent-deferred-reactions) · [Executable consumer](../../chrysalis-i/test/final-coherence.test.mjs)

## Glossary

- [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [Text splice](../../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
- [Edge / Layer](../../ontology/glossary.md#concept-edge) — A material edge is a side available for attachment.
- [Owner revision](../../ontology/glossary.md#term-revision) — In Chrysalis the number of an accepted owner publication.
- [Committed delta](../../ontology/glossary.md#term-delta) — The change published for one accepted revision.
- [Text gap](../../ontology/glossary.md#term-text-gap) — A boundary between scalars, including the two ends of the text.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
- [Ephemeral Property layer](../../ontology/glossary.md#term-property-layer) — A proposed SDK lease groups temporary highlights, tokens or other annotation effects for a client or Document session.
