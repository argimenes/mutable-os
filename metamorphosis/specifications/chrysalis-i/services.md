---
id: CHR-I-C
model: TO-BE
status: proposed-for-review
---
# C · Service Atlas

The filesystem-backed desktop composition root installs the three SDK registries, command descriptors and filesystem adapter, then calls restore. The symbols below are callable boundaries. Several belong on one owner object. A local keystroke on an active lease needs one synchronous admission call.

```mermaid
flowchart TD
  SHELL["SHELL · restore / launch"] --> R["Resolver + instance registry"]
  R --> STORE["STORE · owner repository"]
  STORE --> Folder["StoragePort · local folder"]
  R --> EXT["EXT · type registries"]
  R --> DOC["DOC · resident owner"]
  SHELL --> APP["APPSESSION · headless or hosted"]
  APP --> R
  INPUT["INPUT · gateway"] --> CMD["CMD · dispatch"]
  APP --> CMD
  CMD --> R
  CMD --> DOC
  DOC --> EXT
  DOC --> DS04["DS04 · accepted transaction"]
  DS04 --> OCC["OCC · interested clients"]
  OCC --> GEOM["GEOM · local cadence and SVG"]
```

| Public surface | Caller, dependencies and lifetime | Failure or cleanup |
|---|---|---|
| TypeRegistry<T>.register(def), get(key), list() | First-party and external modules install typed definitions at startup. Separate Block, Block Property and Standoff registries. Immutable registration snapshot bound to each admitted operation. | Duplicate key rejects the whole registration batch. A registration lease withdraws only its own generation. Notify affected bindings on withdrawal. |
| Instances.peek(ref), acquire(ref), release(lease) | Resolver privately owns authoritative entity map keyed by owner + Block ID, owner-load promises keyed by OwnerId, and lease counts. Headless and mounted consumers use Resolver.resolve. | Idempotent per-lease release. Dirty, history-bearing or saving owners stay pinned until explicitly closed, saved or discarded. |
| Resolver.resolve(ref), openFile(path), createOwner(kind, destination), createBlock(type, args, owner) | Callers provide identity or an explicitly chosen filename. Resolver uses Repository and Block SDK to reconstruct a detached owner. New child construction is staged by a registered command in the parent owner. | Typed missing, ambiguous binding, unavailable type, stale lease or invalid file. Newly created Block IDs enter the resident map only at commit. |
| Repository.locate(owner), read(binding), replace(binding, bytes, expectedFile), bindVerified(owner, path) | Session-scoped filesystem adapter, locator table, safe writer. A verified file binding belongs to the owner independently of any host. | Missing or mismatched identity returns a repairable failure. Binding collisions never select the most recently read copy. [Filesystem protocol](persistence.md) |
| Owner.read(ref), subscribe(ref, callback), observe(ref), admit(plan), undo(), redo(), save() | Holds Block entities, graph adjacency, affected-record validators, owner revision, history and dirty baseline. observe returns a consistent initial image and subscription cursor in one turn. Session history pins the owner. Save alone reaches the writer. | Single writer per owner. An exception during notification marks only that subscriber stale. Disposal detaches subscribers, cancels captured work or waits for a pending write. |
| Commands.describe(context), dispatch(request), query(request) | Gateway, headless adapter and optional context menu share a registry and target binding. Dispatch uses a pinned target directly or asynchronously resolves it first. Capabilities, schemas, policy, trace sink and owner admission are its dependencies. | Return a typed result. Discovery is advisory. Recheck target, revision and caller when executing. Read operations use read-only ports. |
| Gateway.bind(client, mode), release(binding) | The focused host surface and its active input context install keyboard, beforeinput, pointer, clipboard and composition bindings on the editable surface. History targets the eligible owner. Save requires a host with a storage binding. | One owner consumes an event. Cancel duplicate input, reject stale async clipboard results, release on unmount. No command catalogue scan per key. |
| Application.start(config, mode), mount(target, host), unmount(client) | Registered APP definition acquires the Document. Window provides a surface when present. Mount uses the Block renderer, observe and a client-scoped disposer. | Failure releases acquired leases. Unmount is idempotent and does not release a peer's lease. |
| Geometry.invalidate(damage), fragments(range, generation), dispose() | Each mounted editable surface batches reads and exposes valid local fragments to native navigation, hit testing, SVG underlines and temporary decorations. | Pending/unavailable on stale or unsupported coordinates. Disposal cancels callbacks and clears caches. [Cadence](algorithms.md) |
| Trace.measure(stage, scope, counters) | Optional sink attached at meaningful operation boundaries. Includes owner/Block/client IDs, transaction ID, elapsed time and counts only when enabled. | Bounded local buffer, separately enabled detail, no synchronous filesystem logging per key. Observer failure cannot change semantic success. |

## Transient Document and direct editor host

For CI-F33, the host can create a private resident Document with the registered Document and Text constructors, giving it one owned Text Block and an exclusive lifetime lease. Both persistent and transient owners expose the same read, observe, admit and history operations. The transient factory takes registrations and an initial field value. It has no destination, storage adapter, repository entry or Document manager listing. A pinned target goes straight to the shared command gate. The host supplies MountPort and a local gateway binding directly to the registered Text renderer. Unmount releases its surface resources. Destruction revokes the private owner epoch and releases its history regardless of edit state. The resolver's file-open and close rules below apply to repository-managed owners. [Component, service and disposal contracts](semantic-input.md)

## Resolver and lifecycle contracts

```ts
type Failure = { code: "missing" | "ambiguous" | "invalid" | "stale" |
  "unsupported" | "denied" | "inapplicable" | "io" | "cancelled"; detail: string }
type Result<T> = { ok: true; value: T } | { ok: false; error: Failure }
interface Entity { readonly ref: BlockRef; readonly version: Version }
interface Resolver {
  resolve(ref: BlockRef, signal?: AbortSignal): Promise<Result<Lease<Entity>>>
  openFile(key: StorageKey): Promise<Result<Lease<Entity>>>
}
interface Repository {
  locate(owner: OwnerId): Result<FileBinding>
  read(binding: FileBinding): Promise<Result<FileImage>>
  replace(binding: FileBinding, bytes: Uint8Array, expected: FileToken):
    Promise<Result<FileToken>>
}
type StorageKey = string  // opaque outside the adapter and binding UI
interface FileBinding { owner: OwnerId; key: StorageKey; generation: number }
interface FileImage { bytes: Uint8Array; token: FileToken }
type FileToken = string  // opaque conditional-write proof, includes absent-file case
```

**Resident hit.** Validate namespace, locate the owner in the session and acquire the requested member by ID. A missing child in a resident owner is a definite miss. A mounted owner never reloads because an external file changed behind it.

**Cold hit.** Install an owner-keyed pending entry *before* the first await. All waiters including sibling Block requests join that entry. Read and parse one file, validate its entire owned graph, reconstruct entities and indexes privately, then publish all identities together. Resolve external reference edges lazily. Never recursively await their owners during registration. Each successful waiter gets a distinct lease on the same object. Release a cancelled waiter's claim without cancelling work needed by another. Clear only the matching pending generation on success or failure. A cancelled sole load cannot publish into a closed namespace. For an already bound path, openFile goes directly through the owner entry. For an unbound path, coalesce reads by canonical filesystem path, inspect its embedded owner ID, then synchronously claim or join the owner entry before publishing. Pass the already-read bytes to reconstruction. This covers two openFile calls before either knows the owner ID, as well as two paths claiming the same ID. Return an ambiguity diagnostic on conflicting bindings.

**Release.** A committed entity may have no clients. Dispose a clean, unpinned owner as a unit. Explicit close offers Save, discard, or cancel for dirty work. Invalidate epoch before releasing history, geometry leases and lookup entries. Revocation prevents a stale handle editing a reconstructed entity with the same numeric revision. Deletion inside an open owner is an authored mutation and remains reversible. Discovering registered Block *types* uses TypeRegistry.list. Listing known files is a user-initiated filesystem operation with declared coverage. Neither is an identity resolver.

## Coupling review

The owner publishes inert deltas to a scoped subscription collection. It knows neither Window nor client implementations. Client echo delivery cannot recursively submit edits inside publication. Queue a subsequent intent after commit. The command handler receives a read-only view and a bounded planning port, never an arbitrary mutable repository. Schema validation and range transformation are ordinary functions inside the owner. The filesystem reader yields records without resolving their references. These boundaries break the owner↔client, repository↔resolver and registry↔dispatcher cycles. Geometry belongs to the mount. There is no global event bus, plugin scheduler or per-Cell subscription requirement.

An unknown ordinary Block type may still have a resident, identifiable **opaque** Entity. Resolution returns its safe read capability. Asking to edit its unqualified data returns unsupported. The resource owner decides whether other operations are independent. This distinction allows missing extension code to be restored without rebinding references.

## Ports supplied to extensions

Illustrative signatures narrow the values a registered handler can obtain. A capability query and schema lookup depend on the target type and registry generation. They require no enumeration of all Blocks. Query and command completion carry typed Result values; actual dispatch exposes a synchronous resident path and an asynchronous resolver-backed path with the same admission checks.

```ts
type Schema = Readonly<ObjectValue>    // JSON Schema for wire arguments or values
interface ReadPort {
  readonly target: BlockRef
  readonly version: Version
  supports(capability: string): boolean
  property(id: PropertyId): PropertyValue | undefined
  segment(id: SegmentId): SegmentHit | undefined
  slice(range: Range): string
}
interface Observation {
  initial: BlockImage
  at: Version
  listen(receive: (delta: BlockDelta) => void): Lease<void>
  release(): void
}
interface MountPort {
  readonly client: ClientId
  readonly generation: number
  readonly target: ReadPort
  readonly observation: Observation
  readonly host: HostSurface
  submit(intent: Request): Result<CommandReceipt>
  onDispose(release: () => void): void
}
interface HostSurface { readonly element: Element; readonly mode: "edit" | "read" }
interface PresentationEffect {
  semantic?: { role: string; level?: number }
  style?: Readonly<Record<string, string>>
}
```

MountPort is supplied only for a DOM host in this slice. Text and Property constructors, command planners and codecs receive data-only ports. Registering a non-DOM projection later requires a compatible surface adapter. observe installs a buffering cursor before returning Observation; listen drains that cursor in order. Disposing an observation without attaching a listener releases the buffer. Access to Block-specific fields, such as a note caption, is through the validated initial record and subsequent SetDataField deltas. A presentation strategy binds to a client, takes validated descriptor values and corresponding scope-limited fragments, updates only its installed effects, and releases them with its binding.

## Shared engine and range queries

```ts
interface SegmentHit { property: PropertyId; type: TypeKey; segment: Readonly<Segment> }
interface BlockImage {
  record: BlockRecord; headers: readonly StandoffHeader[]; segments: readonly SegmentHit[]
}
interface SegmentQueries {
  at(block: BlockId, gap: number): readonly SegmentHit[]
  intersecting(block: BlockId, interval: Range): readonly SegmentHit[]
  contained(block: BlockId, interval: Range): readonly SegmentHit[]
  byProperty(id: PropertyId): readonly Segment[]
  byBlock(id: BlockId): readonly SegmentHit[]
  byType(type: TypeKey): readonly StandoffHeader[]
}
interface VersionedMatches {
  owner: OwnerId; blocks: readonly { target: BlockRef; at: Version; matches: readonly Range[] }[]
}
interface BatchRequest {
  owner: OwnerId; blocks: readonly { target: BlockRef; at: Version; splices: readonly Splice[] }[]
}
interface TextEngine {
  find(blocks: readonly BlockRef[], literal: string): Result<VersionedMatches>
  replaceBatch(plan: BatchRequest): Result<CommandReceipt>
}
```

Queries read one coherent owner revision. At gap g a range matches start ≤ g < end, a point matches at = g. For nonempty query [a,b), intersect intervals when start < b and end > a; contain when a ≤ start and end ≤ b. Include points with a ≤ at < b in both; at(EOF) retrieves an end point. For coincident items preserve authored Property/segment order and deduplicate Properties by ID on request. I1-D uses a Block-local interval tree for nonempty range intersection and an endpoint directory for boundary queries. A requested byType query may scan Document headers; cache only if measured. byProperty looks up the canonical list. A virtual client uses intersection, including a covering range whose two endpoints are both offscreen. Reads never instantiate Cells. An exact geometry query additionally needs a qualified layout context.

**One local writer.** In a running workspace a single local owner host arbitrates acquisition, including backend jobs and frontend sessions. The browser or Node can run the same headless engine in that host. A second process submits a versioned batch to that host or refuses when it cannot reach the active authority. For a closed file, a backend job must first acquire exclusive local ownership through the same binding authority, reread the verified file generation, then admit its batch. An independent offline tool must obtain the local writer lease or decline. A short synchronous admission lock serialises validation/install; the ownership lease covers the longer resident/edit/save lifetime. A stale token or binding returns conflict. A resident edit becomes dirty and reaches storage only through explicit Save. No write-behind from a background worker. [Batch semantics](transactions.md) · [Storage guarantees](persistence.md)

## Storage and presentation demand

```ts
interface StoragePort {
  readonly guarantees: { atomicReplace: boolean; conditionalReplace: boolean; durableFlush: boolean }
  read(key: StorageKey): Promise<Result<FileImage>>
  stat(key: StorageKey): Promise<Result<FileToken>>
  replace(key: StorageKey, bytes: Uint8Array, expected: FileToken): Promise<Result<FileToken>>
  list?(folder: StorageKey): Promise<Result<readonly StorageKey[]>>
}
interface ViewportDemand {
  client: ClientId; generation: number; visible: LocalBox; overscanPx: number
  pins: readonly { block: BlockId; anchor: Anchor }[]
}
interface VisualLine {
  block: BlockId; range: { start: number; end: number }   // equal gaps for an empty line
  bounds: LocalBox; baseline?: number; generation: number
}
```

The repository owns profile encoding and identity resolution. Only the local-folder adapter interprets keys, handles file selection, verified relative locators, temp names, flush and rename. It cleans its own temporary files. A public remove/write-in-place API has no required caller; optional listing serves an explicit file chooser. The recommended in-memory test adapter can simulate failures and weaker guarantees. Future remote adapters must declare their own guarantees. No provider-specific API reaches the frontend editor.

ViewportDemand expresses need, including active input pins. Each participating Block client chooses what to raise and reports measured extents to its enclosing presentation. One presentation owns hierarchy, extent estimates and retained local geometry. The gateway uses logical selection and can request the target line before projecting focus. The geometry port returns exact, provisional, invalid or pending results keyed by context; exact hit-testing accepts only valid measurements. [Virtualisation and geometry](algorithms.md)

## I1-C host experiment

A renderer registers its Standoff style independently of semantic type registration. A native Text occurrence snapshots available styles at mount and owns its DOM, selection and highlight handles. SolidJS can own a containing component, subscribe to committed owner metadata, dispatch through the SDK and release the mount through component cleanup. [Experiment and proposed lifecycle contract](../../chrysalis-i/CONSOLIDATION.md)

## Temporal Coherence through Deferred Reactions

The HTML view registry owns one Frame Coordinator per browser Window, acquired on the first scheduling request. Live roots, their children and independently mounted saved results in that environment share its cadence. Each mount owns a private scheduling scope. Consumers can acquire child scopes with separate cancellation and failure handling. A Window in another registry has its own cadence. A headless Document has neither a clock nor a geometry service.

```mermaid
flowchart TD
    Writer["Document writer · CC01"] -->|committed Block delta| Occ["Text occurrence · accumulate affected extents"]
    Context["Visual parent / placement / registered effects"] -->|changed effective metrics| Occ
    Browser["Width / relevant fonts / mount coverage"] -->|local layout damage| Occ
    Writer -->|revision channel| Readout["Independent source readout"]
    Occ -->|private layout key| Layout["Shared frame · Layout"]
    Layout -->|reconcile native runs and gutter| Measure["Measure · demanded local rectangles"]
    Measure --> Cache["Per-occurrence cache and lanes · install generation"]
    Cache -->|changed Segment IDs| Mini["Independent Minimap"]
    Cache -->|eligible drawing bindings| Render["Underline and bracket providers"]
    Mini --> Paint["Shared frame · Paint"]
    Readout --> Paint
    Render --> Paint
    Close["Close mount / withdraw binding"] -->|revoke scopes, subscriptions and owned drawings| Occ
```

The source observer owns the union of damage. The frame service orders callbacks without interpreting that damage. The Geometry service owns the cache, browser observations, lane assignments and validity checks. A mounted observer can borrow the same cadence directly to update a readout. The next independent uses can include a Spotlight or a Portal connector when their owning phases acquire those capabilities. [Frame Coordinator](../../chrysalis-i/html/frame-coordinator.ts) · [Geometry service](../../chrysalis-i/html/occurrence-geometry.ts) · [Measured browser witnesses](../../verification/i5c/qualification.md)

## Final Chrysalis · implemented presentation cadence

A host can inject its rendering environment into independent registries. Phase inspection and scope acquisition must use that same capability. Idle synchronous Layout reconciliation remains confined to one identified pending key. Scheduled callbacks and forced Layout complete synchronously. Rejection, throw or a returned thenable retires the relevant component and reports a diagnostic. A component enrolls owned resources with its scope. The whole retiring subtree loses reaction eligibility before external releases can reenter. Mutable input, source validation and history keep their authoritative cadence. [Public examples](../../chrysalis-i/SDK-GUIDE.md#coordinate-independent-deferred-reactions) · [Geometry and observation](../../atlas/computational-coherence.md)

## Glossary

- [Owner revision](../../ontology/glossary.md#term-revision) — In Chrysalis the number of an accepted owner publication.
- [Registration](../../ontology/glossary.md#term-registration) — A particular listener or extension entry installed with an owner.
- [Surface / Face](../../ontology/glossary.md#concept-surface) — A surface presents material. A face is a selectable side of a reversible presentation; a managed runtime surface can instead be a dialog or tool.
- [Augmented interval tree](../../ontology/glossary.md#term-interval-tree) — An ordered tree of endpoint pairs and their Property IDs. A cached maximum end lets an intersection query skip subtrees outside its scalar range.
- [Block](../../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Command](../../ontology/glossary.md#term-command) — A request to perform an operation.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
