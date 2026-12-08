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
  family: "record" | "text" | "composite"
  capabilities: readonly string[]
  roles: readonly RoleRule[]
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
  invalidates: readonly Damage[]
}
interface BoundaryPolicy {
  atStart: "include" | "exclude"
  atEnd: "include" | "exclude"
  partial: "retainSurvivors"
  consumed: "retire" | "coverReplacement"
}
interface StandoffType extends Definition {
  target: "standoff.text"
  boundary: BoundaryPolicy
  presentation: { strategy: TypeKey; parameters: ObjectValue }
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

A scope-specific schema is checked on create, set, decode and migration. Each definition declares the permitted data and metadata, including defaults; a deterministic factory supplies initial values. Constructed records receive their IDs from the owner. Child role checks, identity uniqueness, range checks and affected cross-record invariants still run at owner admission. encode/decode are pure over JSON, independent of DOM. Plugins cannot replace core shape checking with a renderer. The intrinsic mount port provides read/subscribe, occurrence context, supported presentation strategies and a scoped command submitter. A headless reader can use the same definition. A named presentation strategy is an ordinary rendering contribution resolved at mount, with update and dispose lifecycle. Conformance includes withdrawing it independently of authoring.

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
| core/text@1 | text family with standoff.text, document.content and text.layout capabilities. Uses the base family editor and canonical splice handler. |

The privileged operations are owner creation, validation/install of a transaction, filesystem replacement and live host resource allocation. Choosing a colour, a new semantic record or a Block's view requires none of those privileges. Introducing a new persistence family or changing the canonical text grammar is a separate core review under EXT-REV-01. [Extension review](../../decisions/register.md#ext-rev-01)

| Standoff key | Value, strategy and damage |
|---|---|
| core/bold@1 | JSON true, font weight on covered runs, style + geometry + overlay |
| core/italic@1 | JSON true, italic face on covered runs, style + geometry + overlay |
| core/underline-red@1 | JSON true, core/svg-underline@1 with red stroke, overlay |
| core/underline-blue@1 | JSON true, same strategy with blue stroke, overlay |

All four use exclude/exclude, retainSurvivors and retire. A run is bold or italic if at least one applicable descriptor enables that style. Removing one of two overlapping bold descriptors preserves the other effect. Underline IDs remain separately inspectable even when ranges coincide. Bind from a validated snapshot, patch only affected coverage and release bindings when a descriptor or client is removed. A style renderer can use run spans without nesting an arbitrary graph of authored ranges.

| Block Property key and schema | Applicability, scope, group and effects |
|---|---|
| core/heading@1, integer 1 or 2 | standoff.text, entity only, heading group. Render accessible heading level with corresponding default metrics. Setting H2 on H1 updates the same descriptor ID. |
| core/background@1, #RRGGBB | visual surface, entity or occurrence, background group. Paint the surface, no inherited background and zero character remeasurement. |
| core/text-colour@1, #RRGGBB | text.layout or text-bearing composite, either scope, foreground group. Inheritable, paint only. |
| core/font-size@1, finite positive CSS px | text.layout or text-bearing composite, either scope, size group. Inheritable, style + geometry + overlay. |
| core/align@1, start / center / end / justify | text.layout, either scope, alignment group. Inheritable when the parent supplies it. Invalidate line fragments and dependent overlays. |

Each built-in uses onePerGroup. Here `appliesTo` lists alternatives, an empty list declines all. Visual surfaces advertise the applicable capabilities explicitly. A valid set in the same group replaces the prior effective member in that scope as one transaction. Unknown or ambiguous compatibility refuses the edit. Additional types using many must define a deterministic composition order, or register a distinct group. The owner checks group conflicts before install.

**Effective presentation.** Resolve each slot from host defaults, inherited effective presentation of the visual parent (only for inheritable slots), intrinsic defaults including the entity heading style, explicit entity slot value, then permitted occurrence override. Highest present layer wins. A heading's accessibility role/level travels with the entity through every host. Selecting another font size changes its metrics only. No visual-parent traversal across an unmounted external reference. A parent change propagates only to mounted descendants that inherited the affected slot. Keep both cascade sources to detect a change in provenance without measuring an unchanged effective value. Behavioural effects such as accessible heading semantics must be deterministic and installed/disposed with the binding. A future Property requiring an authored side effect must express it in a planned transaction, never a mount callback.

**Range commands.** For length L and scalar gaps [s,e), create requires 0 ≤ s < e ≤ L. Move by signed d gives [s+d,e+d). Expand(start,k) subtracts k from s, expand(end,k) adds k to e. Contract does the converse. Require positive integer k, both bounds in range and nonempty result. Refuse an overrun or collapse without clamping. setRange replaces either/both bounds atomically and retains the ID. delete removes the identified descriptor. Duplicate author actions on equal bounds have separate IDs. The [mutation rules](transactions.md) govern text-induced boundary movement.

**Independent construction exercise.** Install acme/note@1 as a record Block with plain JSON caption and a document.content role, acme/measure@1 as a positive integer entity Property on that Block, and acme/proof@1 as a text range using the existing SVG strategy with a green stroke. Its Block mount reads caption and measure through MountPort. The module declares the three schemas and registrations together. Create and edit all three from the command port, save, uninstall, reopen, edit an unrelated sibling, save again, reinstall and reopen. Compare IDs, ordering, payloads and raw metadata throughout. A duplicate type, invalid measure or attempted edit of the opaque note must refuse without partial installation or content loss. A feature that needs a new case in the core decoder or dispatch switch fails the experiment.
