---
id: CHR-I-B
model: TO-BE
status: proposed-for-review
---
# B · Type Atlas

A Document is the persistence and transaction boundary. Its Text Block is the authority for text and range meaning. Each Window or headless caller holds a lease on that same authority. A new Window gets a new occurrence, even when it points to an already resident entity.

## Identity and lifetime

| Identifier | Allocator, scope and equality | Survives |
|---|---|---|
| OwnerId | Created once for a Document or Workspace, unique in the bound filesystem namespace. Two files claiming one owner require explicit resolution. | Rename, move with verified rebind, save and restart |
| BlockId / BlockRef | Owner allocates an opaque ID. Entity equality is the pair (owner, id). A root has its own BlockId too. Copy as a new Document mints an owner and rewrites local references deliberately. | Unmount, residency changes and order changes within that owner |
| RelationId | Edge owner allocates an ID. Two reference edges with equal endpoints can have different roles or order. An owned move within one owner retains the edge ID. | Reorder and reopen, including a temporarily unresolved reference |
| PropertyId | Unique within its Block across both Property categories. Assign on creation, restore on Undo, keep distinct coincident ranges. | Save/reopen, remount and renderer withdrawal |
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
interface Standoff extends PropertyValue { range: Range }
interface TextData { text: string; standoff: Standoff[] }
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

The text family decodes `data` into TextData. In the initial family each Standoff is a contiguous, nonempty Block-local range. Tagged points, disjoint segments and provenance extensions in the Atlas have no new authoring operations in this slice. Preserve unqualified input through the [file admission policy](persistence.md). A Property's metadata is opaque JSON within its type schema. Array order is stable for equal visual priority. Display sorting never rewrites authored order.

## Authority, clients and views

```ts
interface Version { epoch: string; rev: Rev }
interface TextEntity {                  // read-only view of DS03
  readonly ref: BlockRef
  readonly version: Version
  readonly text: string                 // coherent when the revision is published
  readRange(id: PropertyId): Standoff | undefined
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
  rebuild(snapshot: BlockRecord, at: Version): void
  unmount(): void
}
```

DS03 owns a maintained plain-text field and identified descriptor values. A canonical descriptor may internally address a gap through a compact position index. A headless read must return exact scalar bounds without opening a view. A native client owns its sequence, direct first/last covered Cell bindings and inverse boundary buckets, optional DOM run/SPAN mappings, direction of selection, composition buffer, local boxes and SVG handles. It may discard all of them. A thumbnail can implement Client with no Cells. A read-only BlockRecord snapshot is acquired only at an explicit materialisation, save or recovery boundary. [DS01–DS10](../../atlas/data-structure-passports.md) · [BlockDelta](transactions.md)

## The five foundational Blocks

| Registered type | Durable facts, relationships and owner | Runtime materialisation |
|---|---|---|
| core/workspace@1 (SHELL composition) | Root of Workspace file. Owns Window and Application configuration Blocks. File keeps root spatial placements and known file locators. | Full-screen surface, current viewport transform and focus |
| core/window@1 (WIN) | Workspace-owned Block. A reference selects an Application. Its spatial occurrence stores outer bounds and z-order. | Draggable chrome, pointer capture, resize preview and live registration generation |
| core/application@1 (APP instance configuration) | Workspace-owned instance referring to an independently registered application definition and to the Document it opens. | APPSESSION supports windowed, supplied unwindowed surface, or headless mode. Session may outlive its last Window. |
| core/document@1 (DOC) | Document file root, owns ordered content. Holds no placement state for Windows showing it. | Authority binding, history, revisions, dirty token and manual save destination |
| core/text@1 (TEXT) | Document-owned plain text, typed entity Block Properties and Standoff descriptors. | Zero or more independently mounted editors, run projections or passive readers |

A Window **presents** an Application, an Application **opens** a Document, and a Document **owns and composes** Text. A Workspace **owns** its Window and Application configuration independently. The saved occurrence tree determines visual containment, including a second view of the same target. Reference cycles are legal. Recursive presentation stops on a target already on that occurrence's path. A root placement is implicitly under the Workspace's root occurrence. Its `via` resolves in the Workspace. Descendant `via` edges resolve from the parent target. Thus a Window's visual child can be an Application that has another structural parent.

| State category | Examples | Effective-value or expiry rule |
|---|---|---|
| Entity | Heading semantics, default font, text, annotated ranges | Document owner admits changes. All clients receive the committed outcome. |
| Occurrence presentation | Width, local text size, colour override | Workspace owner persists explicit overrides for a saved occurrence. Temporary hosts hold them for the session. Apply [per-type precedence](sdk.md). |
| Transient | Caret, hover, composition, request generation, frame cache, SVG | Private to an occurrence. Unmount detaches pending work and data. |

Visual containment confers neither write permission nor deletion rights. Closing a Window releases its client tree. Deleting an authored Window removes its Workspace-owned definition and dependent placement records in one Workspace edit. The referenced Application and Document have independent lifetimes.
