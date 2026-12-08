---
id: CHR-I-D
model: TO-BE
status: proposed-for-review
---
# D · Three extension contracts

A heading is an authored Property on a Text Block. A red underline is an authored Property on an identified text range. A local image has a Block type of its own. All three can be installed by the same module entry point and reconstructed by the same owner. Their mutation and presentation contracts differ.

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
  render?(port: RenderPort): RenderBinding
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
  invalidate(damage: Damage): void
}
type RenderBatch =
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
  | { kind: "ranges"; block: BlockRef; anchors: readonly Anchor[] }
  | { kind: "references"; properties: readonly PropertyId[]; segments: readonly SegmentId[] })
type Stamp = { document: OwnerId; epoch: string; revisions: ReadonlyMap<BlockId, Rev>;
               queryGeneration: number; layoutGeneration?: number }
interface Layer {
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
