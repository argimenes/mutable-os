---
id: CHR-I-E
model: TO-BE
status: proposed-for-review
---
# E · Commands, mutations, history and client synchronisation

The shared headless engine plans text and segment changes. The Document admits them together, journals their preimages and publishes authoritative outcomes to affected subscribers. Undo remains available while the Document runtime retains history, even when the originating client and all its Cells have been destroyed.

## External gate

```ts
interface CommandSpec {
  key: TypeKey
  arguments: Schema
  result: Schema
  targetCapabilities: readonly string[]
  applicable(target: ReadPort, args: Json): boolean
  plan(target: ReadPort, args: Json): Result<Plan>
}
interface Request {
  command: TypeKey
  target: BlockRef
  expected: Version
  args: Json
  requestId: string
}
interface Caller { actor: string; origin?: { client: ClientId; generation: number } }
interface CommandReceipt {
  at: Version
  transaction?: string           // absent for a no-op
  blockVersions: { id: BlockId; rev: Rev }[]
  result: Json                   // checked against CommandSpec.result
}
interface BlockDelta { block: BlockId; from: Rev; to: Rev; mutations: Mutation[] }
interface Committed {
  id: string; requestId: string; owner: OwnerId; epoch: string
  from: Rev; to: Rev; actor: string; cause: "edit" | "undo" | "redo"
  deltas: BlockDelta[]; ordered: Mutation[]
}
```

Describe returns keys, target kind, argument/result JSON schemas, required capabilities, applicability and refusal reasons appropriate to the caller. Example: core/replace@1 accepts an object with scalar start/end integers and string text; start may equal end for insertion. Success carries transaction ID, final owner/Block revisions and logical caret gap. A no-op returns the current version without creating history. A local AI adapter receives the same machine-readable descriptor and target-bound expected version. Caller identity/rights come from the trusted session binding, never the arguments. Queries such as readText, readRange, listRoles and describe are pure. An event such as Committed is a postcondition. A Plan is still fallible.

Dispatch binds a target, validates the argument schema, capability and contextual applicability, checks caller authority via a replaceable local policy, then submits a plan under the owner writer. Revalidate expected epoch/touched revisions, permission, preimage and invariants after any await. Use a trusted local session grant as the initial policy. A history request targets the owner history head. Instrument resolve, gate, plan, commit and delivery separately. A key already bound to an active editor uses synchronous direct dispatch on the acquired lease. Low-level gap mapping, Cell rewiring and box lookup stay direct calls. Persisting traces is optional and off the input path.

## Reversible vocabulary

All coordinates below are in the preimage of **that operation**. Sequential mutations see earlier staged results. Within one TextBatch, every splice uses the same pre-edit revision. Record lists retain order using a stable neighbour or slot recorded in the preimage. A change carries only affected data. DS04 is the forward projection and DS07 retains the inverse and local history metadata.

| Mutation, payload | Exact effect and inverse |
|---|---|
| TextBatch(block, splices) | One or more disjoint scalar edits in that Block's base coordinates. Each has matching removed and inserted strings. The inverse uses postimage coordinates and interchanges the strings. A simple replace has one splice. |
| SetStandoff(owner, id, before?, after?, slot) | Create, update or remove the semantic header (type, value, metadata, order) once. Fan out changed semantics to the distinct Blocks with segments in the before or after state. |
| SetSegment(owner, property, before?, after?, slot) | Add, move, rebind or remove an identified anchored segment. Publish the explicit old/new Block, anchor and authored order. Inversion swaps them. |
| SetProperty(block, before?, after?, slot) | Create, update, remove or exchange an entity Block Property, including same-group replacement. Restore the before value/identity and order. Multiple changes to enforce a group stay in the same batch. |
| SetRelation(owner, before?, after?) | Insert, reorder, rebind or remove an edge. Preserve role, ID, subject, target and order on inversion. Reordering neighbours can carry their own edge updates. |
| SetBlock(owner, before?, after?) | Introduce a newly constructed entity or remove a retired entity with its complete owned record as preimage. Incident owned edges are separate staged operations. Retain the ID on Undo. Ordinary typing never uses whole-Block replacement. |
| SetPlacement(workspace, before?, after?) | Mutate a saved occurrence, bounds, parent, order or overrides under its Workspace owner. Drag commit and setting a durable override are invertible. Temporary pointer updates have no mutation. |

The declarations below give the planning and patch interfaces used by the examples. A descriptor pair stores both slot positions when a neighbouring record is also removed. Apply a collection's retired entries by ID, then install its postimage entries in final slot order. A null Property value remains a valid value independent of the presence of its descriptor.

```ts
interface SlotValue<T> { record: T; slot: number }
interface Change<T> { before?: T; after?: T }
type StandoffHeader = Omit<Standoff, "segments">
interface Splice { at: number; removed: string; inserted: string }
type Mutation =
  | { kind: "TextBatch"; block: BlockId; splices: Splice[] }
  | { kind: "SetStandoff"; owner: OwnerId; id: PropertyId; change: Change<SlotValue<StandoffHeader>> }
  | { kind: "SetSegment"; owner: OwnerId; property: PropertyId; change: Change<SlotValue<Segment>> }
  | { kind: "SetProperty"; block: BlockId; change: Change<SlotValue<PropertyValue>> }
  | { kind: "SetRelation"; owner: OwnerId; change: Change<Relation> }
  | { kind: "SetBlock"; owner: OwnerId; change: Change<BlockRecord> }
  | { kind: "SetPlacement"; owner: OwnerId; change: Change<Placement> }
  | { kind: "SetDataField"; block: BlockId; key: string; change: Change<Json> }
interface Plan {
  owner: OwnerId
  reads: readonly { target: BlockRef; expected: Version }[]
  ordered: readonly Mutation[]
}
interface HistoryEntry {
  forward: readonly Mutation[]
  inverse: readonly Mutation[]
  beforeState: string
  afterState: string
  actor: string
  origin?: { client: ClientId; generation: number }
  selection?: { before: SelectionState; after: SelectionState }
}
```

At least one of before/after must exist. SetBlock is restricted to create/delete. Preimages for a deleted subtree include just that subtree and affected edges/placements. Standalone edits to extensible non-text data use **SetDataField(block, key, before?, after?)** for a schema-declared durable field, with explicit presence bits distinguishing absent from JSON null. Text and range collections require their typed mutations. A validated Plan is an ordered list of mutations on one owner and an expected-version set for all read dependencies. A field edit invokes its registered component invariants.

### Splice and range policy

Let the old cut be [a,b), the replacement have k scalars and delta d = k − (b−a). Preserve original scalar spelling. The owner computes the following outcomes once.

| Preimage | Committed result |
|---|---|
| Disjoint before / disjoint after | Remain in place / translate both gaps by d. For a strict interior cut with two surviving sides, retain a continuous range across the insertion. |
| Pure insert on range start / end | At start, include keeps start at a, exclude moves start to a+k. At end, include extends end to a+k, exclude leaves end at a. |
| Replacement with just left previously covered text surviving | End immediately after the last left survivor at a. Replacement text stays outside. |
| Replacement with just right previously covered text surviving | Start at the first right survivor, a+k. Replace strictly before an extent and its identity stays on the same content. |
| Fully consumed range, nonempty replacement | Default for formatting and semantic Properties: retain both IDs and bind the segment to [a,a+k). The semantic value and review status survive. Consumed text-boundary referents can change. A registered type can explicitly choose retirement. |
| Fully consumed range, pure deletion | Default removes that segment. Preserve any siblings. Only an explicit type policy can convert it to a tagged point. |
| Intentional point | At an insertion exactly at its gap, before stays at a and after moves to a+k. At replacement/deletion a point in the closed cut maps to a or a+k according to affinity. Outside the closed cut translate only positions after b. An intentional point remains a point. |

**Compact publication.** Publish the accepted splice and explicit lifecycle or referent exceptions. The same splice translates surviving boundaries on forward and inverse replay. Deleting a final segment retires its Property in the same transaction. A t-only splice leaves other Blocks’ segments and subscriptions alone. The published images contain scalar gaps and identities. The owner keeps its mutable indexes private. [I1-D SDK](sdk.md#i1-d-committed-delta)

**Worked transaction.** At Document revision 12, t reads `abcde`. R has r1 on t [1,3) and r2 on u [0,2). B has b1 on t [2,4), and I has i1 on t [0,5). With exclusive endpoints, replacing “bc” with “Z” publishes one splice and two rebindings. Both of r1’s referents were consumed. Only b1’s start was consumed. The resulting extents on t are [1,2), [2,3) and [0,4). I’s endpoints travel with surviving text. Its membership changes. Undo swaps the two explicit images and reverses the splice to recover all three extents. Pure deletion retires r1 while the proposed multi-segment R survives through r2. The current I1 executable admits one nonempty segment per Property.

### Headless lexical replacement and batch admission

Use the same TypeScript module for browser and Node planning, segment transforms and inverse construction. `find(scope, literal, expected)` returns nonoverlapping scalar ranges and captured Block versions (literal, case-sensitive, logical-order baseline; empty needle refuses). A selected scope can include any resident or explicitly acquired Blocks in one Document. Match original text once. Insertions are never recursively searched. `replaceBatch(owner, expectedVersions, editsByBlock)` accepts sorted, nonoverlapping edits per Block; reject ambiguous same-gap edits, overlapping cuts, invalid scalar ranges, mismatched preimages and stale versions before install. No matches produce no history or dirty change.

For future batches, the oracle applies splices in descending base-offset order with stable touching-edge rules. Record the ordered compact splices and the explicit preimages needed at each irreversible boundary change. Compute inverse positions in the appropriate postimage and reverse operation order on Undo. Keep one owner commit and history entry. Count text construction, affected index work, explicit exceptions and notifications. I1-D implements a single splice per command.

Example: replace both “cat”s in `cat/cat` with “ox” at old [0,3),[4,7). The new text is `ox/ox`; a segment covering the second word is now [3,5). Undo addresses [0,2),[3,5) and restores [4,7). Force staleness in the last Block of a multi-Block plan and check that no earlier Block changed.

**Future symbolic rename.** A mention's semantic ID can identify a source independently of its displayed spelling. An explicit binding would distinguish literal transcription (preserve text), canonical-name-generated text and registered-alias-generated text (refresh only when that binding's input changes). A future reverse index could produce candidate owner/Block IDs. Verify binding and revision at each owner before any batch. Lexical matching supplies no evidence of identity. Corpus rewriting is deferred.

**Worked structure and Property transaction.** In a one-Text Document, stage SetBlock(t2, absent→empty text), SetRelation(content2, absent→root owns t2 at order 1), SetProperty(t2, absent→h2 at slot 0). Validate final minimum cardinality, target capability and single ownership once. Invert in reverse order to remove the heading, edge and t2. Undoing a font size update from 16 to 20 restores 16 everywhere while each mount schedules only its own changed geometry. An invalid H3 in that plan refuses all three operations.

## Publication, failure and history

1. Capture epoch, read dependencies, cheap root token and local selection bookmarks. Resolve I/O and extension planning outside the synchronous writer. Record preimages of affected fields only.
2. Under the owner writer check preconditions, prepare next versions in private touched-record storage, compute explicit segment changes and inverse in reverse operation order. Validate the final graph and family invariants over affected dependencies. Enforce atomic visibility through a no-fail install of prepared records, indexes, history, revision and dirty token. If install can fail, retain an unpublished rollback journal until all changes install. No observer may run inside this step.
3. Advance the owner's revision once and each affected Block's revision once. Changed edge subjects and changed membership endpoints **in this owner** receive deltas. Removed Blocks have a final removal version. Keep a last-used revision per retired ID for this epoch, so restoration cannot reuse an old version. The ordered envelope is authoritative for cross-Block views. Per-Block deltas are filtered projections carrying enough information for affected subscribers. Do not serialize the duplicated views.
4. Deliver once to scoped subscribers after publication. A multi-Block subscriber receives one filtered envelope, applies it as a unit, then can present it. Reconcile text and selection in the input turn, defer geometry. If a view throws, mark that view stale for a scoped reread. Caller receives success for the committed state. A request retried with the same ID, actor and fingerprint can retrieve the cached result within the documented session window. A mismatched reuse refuses. After eviction require a fresh read and decision before retrying an uncertain write.
5. History entry = ordered forward/inverse, actor, original client generation, before/after directed selection, before/after history tokens and coalescence key. One owner is one undo stack shared by its clients. Undo the latest eligible entry, Redo its next inverse traversal. Both call the same validator/install/publish path as ordinary edits with cause undo/redo, preserving fresh monotonic revisions. Build a fresh Plan against the current head for traversal. Byte/field preimages describe authored values; old revision numbers in a removed Block record never reset its version clock. Move the cursor only on success. Refuse an unavailable required codec or changed preimage without popping history.
6. Coalesce adjacent insert-only typing by the same actor/client generation, Block and typing style, with contiguous gaps, within a provisional 750 ms idle window. Merge history entries only; each key still publishes immediately. End grouping on navigation, selection change, composition, paste, explicit command, Save capture, another writer or history traversal. Keep exact inverse ordering. A new edit on an undone branch discards redo. Set the dirty indicator from current history token ≠ saved token in O(1), including exact Undo to the saved state. Pin the saved token identity across entry eviction. Clear/release unreachable preimages under a declared session history memory limit and report the oldest undoable action.
7. Map every client's own anchor/head through the splice with affinity; collapse a deleted interior gap to the replacement end by default. Restore the recorded selection on Undo/Redo only for its original live generation in the appropriate view, and set browser selection only if it owns focus. Another initiating client keeps its own mapped selection and focus. Provisional composition cancels with recoverable candidate text if a peer edit invalidates its base. Missing bookmark after scoped recovery clamps to a verified gap or reports selection lost.

New owners start with an explicit baseline. Save, reconstruction, mount, queries, focus, mode changes and previews are administrative and create no undo entry. Migration requiring an authored data change needs a separate explicit operation. History for authored Workspace placement is separate from Document history. Reject cross-owner atomic batches before any participant installs. A future local AI proposal can capture expected revisions, plan asynchronously and submit through the same serialized owner. Stale proposals return current revision for human re-evaluation. No lock spans an await or a user decision.

**Delivery cursor.** observe captures the image and registers the subscriber at the same version, buffering later deltas while mount builds. On same epoch and from=appliedRev, apply once. If to≤appliedRev ignore old delivery. A gap, unsupported mutation or lost generation requests a fresh *Block* image plus required local dependencies and installs a fresh observe cursor. Pause/replace the prior subscription atomically and discard stale callbacks. A client subscribed to only one Block checks its Block revisions, so unrelated owner commits do not trigger recovery. A Window merely changing its width receives no semantic revision.

**Managed text participation (contract only).** Promotion, demotion, canonical reanchoring and edits to participating text use this admission path, with binding preimages and a checked presentation handoff. Pure display updates use a layer generation. Undo restores semantic outcomes even after the originating layer closes. [State transitions and two-client example](text-layers.md)

## I1 publication and derived generations

An accepted transaction installs the target text, Property consequences and history before delivering the immutable delta to the target Block. Owner revision subscribers observe every accepted change across siblings. Dirty subscribers observe transitions. The owner stays live throughout publication. A runtime disposal request while any writer is busy rejects atomically and can be retried after dispatch. A throwing observer is detached and reported, and remaining eligible observers continue. An affected mounted occurrence releases its leases and exposes a stale status until dismissal or remount. Synchronous derived projections may consult the target’s publishing delta for read-after-commit consistency. The Cell materialisation remembers the owner revision of the last accepted target Delta it applied. A read during publication catches up before raising a page. Its later callback skips that same revision. Sibling edits do not advance the local text representation. [Cell implementation](../../chrysalis-i/core/cells.ts) · [I1-D qualification](../../chrysalis-i/DELTA-AND-ANCHORAGE.md)

### Implemented local protocol · 9 December 2026

The trial implements one active owner guard for replacement, annotation, assembly, movement and replay. It offers `documentAuthority(ref)` to headless callers and keeps editor dispatch for Block-targeted work and occurrence-specific replay. All touched metadata is readable during the first callback. A receipt follows synchronous notification. Owner or listener closure has its own terminal semantics. The broader command, identity and multi-owner models above retain their stated roadmap status. [Protocol and failure boundaries](../../verification/foundational-design-consolidation/architecture.md)

### Final foundational candidate · AS-IS

The graph checks provider configuration at detached Block creation and restoration. Editable text and ranges remain under writer admission. A captured application operation checks its platform lifetime after the final executable authorization and before writer installation. Structural assembly repeats that boundary after staging its new Blocks. The prospective passage-move trace identifies the changes to Block detail, replay and persistence that I5 and I7 will require. [Validation](../../verification/final-foundational-acceptance/validation.md) · [Captured invocation](../../verification/final-foundational-acceptance/invocation.md) · [Multi-Block design](../../verification/final-foundational-acceptance/multi-block.md)

## Glossary

- [Text splice](../../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
- [Unicode scalar](../../ontology/glossary.md#term-unicode-scalar) — A Unicode code point other than a surrogate (U+D800–U+DFFF).
- [Owner revision](../../ontology/glossary.md#term-revision) — In Chrysalis the number of an accepted owner publication.
- [Transaction](../../ontology/glossary.md#concept-transaction) — A set of validated changes with an atomic publication boundary.
- [Publication](../../ontology/glossary.md#term-publication) — The point at which consumers can observe an installed change.
- [Block](../../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
