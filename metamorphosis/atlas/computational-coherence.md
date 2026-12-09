# Computational coherence across a mounted passage

**IMPLEMENTED · Final Chrysalis candidate, 9 December 2026.** Each participating registry can receive the same `createRenderingEnvironments()` instance. That capability owns Window-to-clock identity. Separate registries retain providers and mount lifetimes. A FrameScope owns cleanup and synchronous work. Live/saved Text occurrences publish their mounted inventory and current geometry through the public HTML entry. [Implementation report](../verification/final-chrysalis/report.md) · [Qualification](../verification/final-chrysalis/qualification.md)

| Caller’s operation | Current contract |
|---|---|
| Join a mounted passage | `observeCurrent(scope, receive)` installs withdrawal before delivering a reset. Subsequent deltas carry their predecessor. Reset replaces the inventory, including removals. A remount has a new identity. |
| Read or repaint later | `slice(id)` checks the installed source header and physical demand image. `snapshot()` enumerates mounted rows on explicit inspection. A captured notice retains its historical meaning. Pending peeks schedule zero work. `requestCurrent(id)` asks for recovery of an existing pending row even for identical boxes. |
| Inspect a separate physical interval | `requestFragments(scope, interval, changed?)` issues a private raw demand pinned to source scalar gaps and revision. The component can update, read or release it. Installation can notify the component in Paint. The range directory shares a physical image by projected UTF-16 endpoints within this occurrence. |
| Place a stroke | A registered drawing defaults to stroke placement. A provider declaring `placement: 'none'` receives raw boxes without consuming lanes or gutter. Saved clipping still suppresses false logical endpoint caps. |
| Retire a component | `scope.dispose()` revokes the subtree first. Owned resources then release. A failing reaction uses the same lifetime boundary. The writer, history and independent roots keep their respective owners. |

### Reading the earlier design

The remaining diagrams and sketches below are the **9 December pre-implementation proposal**. They preserve the alternatives and vocabulary considered at review. The table above names the delivered API. General precision negotiation, representation changes, spatial indexing and background scheduling remain proposals. The investigation records the old AS-IS observations against its pinned source. [Baseline investigation](../verification/computational-coherence/report.md)

## Responsibilities and dependency direction

Arrows show requests or delivered facts. APP A and APP B have independent view registries and provider configuration. Both can use this host. DOC, including Undo and manual save state, also runs headlessly. DS02 denotes occurrence geometry in the existing [structure passports](data-structure-passports.md).

```mermaid
flowchart TB
  DOC["DOC · Document writer and history"] -->|committed Block delta at CC01| TEXT["TEXT · mounted native projection"]
  DOC -->|header, anchor, source revision| JOIN["Segment binding and joined slice"]
  SAVED["Pinned saved edition"] -->|clipped source and anchor| JOIN
  TEXT -->|projected UTF-16 gaps and layout damage| DS02["DS02 · occurrence geometry"]
  DS02 -->|raw boxes, coverage, validity| JOIN
  DS02 -->|raw boxes for opting-in bindings| PLACE["Stroke placement for this occurrence"]
  PLACE -->|lanes and spacing request| JOIN
  PLACE -->|gutter change in next Layout| TEXT
  A["APP A · Minimap"] -->|observe installed slices| JOIN
  B["APP B · semantic inspector"] -->|lease exact coverage| DS02
  JOIN -->|scoped initial image then changes| A
  JOIN -->|current stamped slice| B
  HOST["Host rendering environment"] -->|private frame scope| A
  HOST -->|private frame scope| B
  HOST -->|ordered Layout, Measure, Paint| DS02
```

A passive observer can stop at JOIN. An explicit demand enters DS02. A source revision readout can subscribe directly to DOC and skip geometry. DS10, the separate occurrence reconciliation state, handles revision progress and recovery in the wider atlas. A retrieved fragment uses its own text projection and the same join and draw contracts. No dependency points from DOC to the host.

## State and lifetime

```mermaid
flowchart TD
  HOST["Host rendering environment"] -->|owns queues and clock| CLOCK["Coordinator for this rendering environment"]
  A["APP A registry"] -->|borrows clock| CLOCK
  B["APP B registry"] -->|borrows clock| CLOCK
  A -->|mount lifetime| OA["Occurrence A at width A"]
  B -->|mount lifetime| OB["Occurrence B at width B"]
  OA -->|owns| DS02["DS02 · demand directory and physical cache"]
  OA -->|owns child| MINI["Minimap scope"]
  OA -->|owns child| INSP["Inspector scope"]
  MINI -->|withdraw on failure or disposal| OBS["Geometry subscription and keyed paint"]
  INSP -->|release on failure or disposal| LEASE["Demand, preview and outstanding fetch"]
  LEASE -->|one of several users| DS02
  OB -->|owns independent state| OTHER["Occurrence B projection and physical cache"]
```

| Datum and writer | Validity / release boundary | Earliest diagnostic breakpoint |
|---|---|---|
| Semantic hit from DOC or saved source | Source-qualified Block/Segment, live epoch or saved edition, source revision at join. Historical images are immutable. A new live epoch can start again at the same number. | Source read under `currentHit`, or edition check on retrieval. |
| Occupied projected interval and raw boxes, DS02 | Clipped Block scalar gaps converted to half-open projected UTF-16 gaps. Rectangles are in unscaled CSS pixels relative to the mounted overlay origin. Different mounts, even of one Block, have different physical state. | Before installing native read, verify projection identity and damage serial. |
| Placement owned by optional stroke policy | Valid only for its raw fragments and current overlapping lane claims in that occurrence. Gutter changes feed back as layout damage. | Before claim assignment and again before applying line-height in Layout. |
| Joined slice and subscription cursor, owned by binding/occurrence | Pair the installed semantic and physical versions. Each observable change batch advances the occurrence feed sequence once. A new mount has a distinct feed identity. | Before notifying, before invoking each renderer in Paint, and on passive lookup. |
| Subscriber state and cleanup, owned by APP child | Includes only its own demands, registrations, private pending keys, SVG and abort signal. Closing the child invalidates callbacks before user cleanup can reenter. Parent/sibling and shared cached data have separate owners. | At transition to closed, before error reporting or invocation of any cleanup. |

## Host cadence and synchronous reactions

A host can supply the same environment resolver to multiple registries. The resolver follows the actual mounted Window and can be injected in a test. A second rendering environment gets another clock and its own queues. For compatibility, an independently created registry can retain the existing private fallback. A host choosing shared operation injects at application construction, including into late-layout phase checks. Expose a scope factory and current phase. Keep permission to close an environment at the host.

```ts
// Candidate HTML host composition. The factory returns a coordinator per environment.
const environments = createBrowserRenderingEnvironments()
const scholar = createViews(undefined, undefined, { environments, semanticPresentation: true })
const overview = createViews(undefined, undefined, { environments, semanticPresentation: false })
// Each registered view obtains port.frame from the environment for its mounted surface.
scholar.register(textType, port => port.frame.enqueue('layout', styleKey, applyRunStyle))
overview.register(outlineType, port => port.frame.enqueue('paint', labelKey, paintOutline))
```

Today the registry’s Window map is private. Passing the same Window into two separately configured registries cannot establish cross-registry phase ordering. Passing just the same native clock still permits two drains. The host capability removes those private clocks where sharing is intended. A host-level per-Window map and an injection point are the new state/cost. Two independent roots in the same environment must share one request for simultaneous work, and closing either must preserve the other.

**Reaction contract.** One callback enters and exits in its declared synchronous phase. A TS candidate is `enqueue(phase: FramePhase, key: object, run: () => undefined): void`. Inline block functions are convenient on TS 5.1+, but previously typed void callbacks and expression bodies returning counts need migration. Compile the existing consumers and declaration fixtures before changing the public signature. Existing JS must still run. At the common execution site inspect the returned value. A promise or callable thenable is a contract violation even if already fulfilled. Retrieve a thenable’s `then` under the fault boundary, handle a throwing getter and observe eventual rejection without creating an unhandled rejection or invoking an untrusted getter twice. Retire the owning scope immediately, contain diagnostic throws and observe a later rejection as a correlated detail. Test native, cross-realm and user-defined thenables. Never await a reaction inside the phase loop. [TypeScript callback return semantics](https://www.typescriptlang.org/docs/handbook/2/functions.html#return-type-void) · [TypeScript 5.1 return inference](https://devblogs.microsoft.com/typescript/announcing-typescript-5-1/)

The coordinator cannot roll back synchronous side effects, stop an async continuation from calling arbitrary DOM APIs, or detect a queued microtask whose parent returns undefined. An SDK drawing handle must expire at callback exit. Async acquisition happens outside the coordinator. On completion check the captured source/epoch and lifetime, then enqueue a small synchronous application which checks them again. Source mutations still go through authoritative admission.

## One component lifetime

The existing frame child already knows how to withdraw captured and deferred keys. Mount cleanup already owns reverse-order release. Consolidate these mechanisms at their common owner. The candidate operations below extend the scoped presentation port. A headless observer may use the cleanup subset without importing a Window or starting a frame. A component can be closed by owner disposal, receiver failure or a failing frame reaction.

```ts
interface OwnedScope {
  readonly signal: AbortSignal           // terminal state and async cancellation
  own(release: () => void): () => void    // returned function releases early and unlinks
  dispose(): void                        // idempotent, including during cleanup
}

// Candidate extension code. A frame child also implements OwnedScope.
const tool = presentation.frame.reactions(reportToolFailure)
tool.own(removeMinimapPaths)
presentation.observeCurrent(tool, updateMinimapRows)
tool.enqueue('paint', paintKey, paintMinimapRows)

// Another child can disappear while the Minimap remains open.
const inspector = presentation.frame.reactions(reportInspectorFailure)
inspector.own(clearTemporaryPreview)
presentation.geometry.request(inspector, inspectedDemand)
loadComment(inspector.signal).then(comment => {
  if (inspector.signal.aborted || !source.matches(comment.stamp)) return
  inspector.enqueue('paint', inspectorKey, () => {
    if (source.matches(comment.stamp)) displayComment(comment)
  })
}).catch(reason => { if (!inspector.signal.aborted) reportInspectorFailure(reason) })
```

The scope must register each resource before exposing it or calling external code. Late adoption into a closed scope releases immediately, and registering the same release function twice creates two ownership entries. Early release unlinks its entry. Mark closed, revoke queued/current eligibility, abort async interest and drain remaining cleanup in reverse acquisition order with failure aggregation. Disposing a child unlinks it from the parent. Test failure during acquisition, early release during another cleanup, and a cleanup registering another release. Leave a shared producer active for its other users. Today Minimap and readout each coordinate multiple independent releases, and their frame failure path bypasses them. A Minimap-specific catch would leave the readout and future inspector exposed.

<a id="observation"></a>
## Observe the current image and subsequent changes

```ts
// Candidate shapes. Rows are immutable images scoped to this occurrence and coverage.
type Cursor = { readonly occurrence: MountIdentity, readonly sequence: number }
type GeometryNotice =
  | { kind: 'reset', at: Cursor, rows: readonly GeometryRow[] }
  | { kind: 'delta', from: Cursor, to: Cursor, changed: readonly GeometryRow[],
      removed: readonly SegmentId[] }

interface Inspection {
  observeCurrent(owner: OwnedScope, receive: (image: GeometryNotice) => undefined): () => void
  peek(id: SegmentId): GeometryRow | undefined
}
```

A late Minimap builds its keyed silhouettes from the reset and reconciles changed/deleted IDs thereafter. An inspector can instead peek one known ID without subscribing. A future headless outline can apply the same reset/delta semantics to ordered heading rows. Linked Entity References can observe mention membership and resolve a range on navigation through its own source port. None needs to pull a full Document, guess missing IDs or replay old editor events. Current Minimap must subscribe before first measurement, maintain a damaged-ID set, schedule Paint and then look up every changed ID. A readout must manually marry two subscriptions. Explicit initial delivery and immutable changed rows remove the discovery race and deferred mark-detail lookup. Frame coalescing still needs to union owed IDs across deliveries.

**Publisher algorithm and failure boundary.**

1. Capture the current installed *scoped* image and cursor, and install the subscription in one synchronous owner operation with no external calls between capture and registration. Attach it to the child before the initial callback. A closed child receives nothing. The initial reset is delivered even for an empty image. Initial inventory costs O(installed rows in requested scope). Take immutable row references, or a pinned version for paged initialization. An initial read performs zero layout or source-wide reconstruction.
2. Install every row, removal and pending-status transition for a batch before notifying *any* observer of that batch. Stage removals from coverage loss alongside replacements. Keep separate eligibility for cached historical images and a passive `peek` of the current eligible result. During a damage interval expose pending/unavailable according to the contract, even when old rectangles are retained privately. Producer-owned invalidation must owe a recovery publication even if the repaired boxes compare equal. Reading must have zero effects on queues, counters of invalidation, placement and measurement.
3. A receiver can synchronously withdraw, subscribe or cause another publication. Serialize publication delivery per publisher in installation order, including while a new receiver is processing its initial reset. Buffer immutable notifications or coalesce to a reset at a known cursor. Skip pre-registration batches already covered by the initial cursor. Bound pending history and define overflow as a reset to the newest coherent scoped image. Recheck eligibility before each call. A throwing receiver retires its own scope. The Document writer retains its existing stricter reentry guard and publication-only detail window.
4. Detect a duplicate or old sequence within the same mount, a predecessor mismatch, and replacement of the mount. Ignore an already applied duplicate. A gap or different owner requires a fresh scoped reset and retirement of the old rows. On terminal close release subscription and presentation rows through the owning scope. Explicit withdrawal is silent. This is local observation with no durable log. A filtered feed’s predecessor is its prior observable cursor, independent of skipped source revisions.

```mermaid
sequenceDiagram
  participant DOC as DOC · writer
  participant DS02 as DS02 · occurrence geometry
  participant JOIN as Segment publisher
  participant MINI as Late Minimap
  participant HOST as Host frame coordination
  MINI->>JOIN: Attach child, capture installed image
  JOIN-->>MINI: Reset at cursor 4
  DOC-->>JOIN: CC01 header edit, source revision 18
  JOIN->>DS02: Reuse valid boxes, mark semantic join owed
  HOST->>DS02: CC02 Layout then Measure
  DS02-->>JOIN: Physical image still valid at generation 6
  JOIN-->>MINI: Delta 4 to 5, semantic 18 and geometry 6
  DOC-->>JOIN: Another relevant edit before Paint
  HOST->>MINI: Paint keyed changes
  MINI->>JOIN: Peek current eligible row
  JOIN-->>MINI: Pending until the new join is eligible
```

A current-state image can lag the latest Document revision. Label its captured provenance. A geometry-only or semantic-only batch may advance the feed sequence without advancing both dimensions. Gaps between *Document* revisions on a filtered Block feed are normal. A Delta’s owner base/revision is insufficient as a per-view predecessor. The source remains authoritative for committed meaning throughout.

## Semantic validity and physical demand

```ts
type SourceStamp =
  | { kind: 'live', block: BlockRef, epoch: LoadIdentity, revision: number }
  | { kind: 'saved', block: BlockRef, edition: EditionIdentity, revision: number }

type GeometryRow = {
  readonly segment: SegmentId
  readonly source: SourceStamp            // when this semantic hit was joined
  readonly mount: MountIdentity           // origin and lifetime of local coordinates
  readonly generation: number             // installed geometry image in this mount
  readonly coverage: SourceInterval       // half-open source Block scalar gaps
  readonly result: GeometryResult
}
type GeometryResult =
  | { kind: 'exact', fragments: readonly LocalBox[] }
  | { kind: 'estimated', footprint: LocalBox }
  | { kind: 'pending' } | { kind: 'unavailable' }

type GeometryDemand = {
  coverage: SourceInterval                // within the bound source Block
  fidelity: 'exact' | 'estimate-acceptable'
  purpose: 'visible' | 'navigation' | 'prefetch'
}
interface GeometryPort {
  request(owner: OwnedScope, demand: GeometryDemand): {
    update(demand: GeometryDemand): void
    release(): void
  }
}
```

These sketches show the validity fields of a joined row. The renderer still receives the full header, Segment and clipped endpoint visibility. For an explicit caret demand, targetGap is the interval with both ends at that gap. The semantic anchor still distinguishes a point from an empty range. A provider consuming a shared boundary must follow the owning window’s point-inclusion rule. Validate interval bounds, mark a pending exact request until its native result arrives, and refuse unsupported transforms or unavailable coverage. A cached exact box is still exact if its dependencies remain valid. Keep cache-hit and dirty flags private. Expose fidelity, coverage and availability because a consumer can make a wrong interaction decision without them. An estimate may inform a thumbnail or reveal operation; a caret, hit or committed selection endpoint requires validated exact positioning or an explicit pending outcome.

**Worked join.** A red proof mark at live revision 17 has local geometry generation 6. Changing only its stroke to blue produces a new semantic image at revision 18 with generation 6. Changing width can then produce generation 7 with semantic revision 18. A saved revision 17 retains its own mount and edition throughout. Keep a binding-local eligibility token for the header/anchor/registration and a geometry-dependency stamp for coverage, shaping, width and mount. Increment the relevant token at the earliest invalidation. At Paint recheck both, including changes a previous renderer made in the same phase. Refuse an old pair until rejoined. An unrelated Document revision alone must not visit or restamp every slice. If observation can occur before this mount’s CC01 listener sees a commit, conservatively withhold a current answer on an unexplained source-stamp advance or validate the requested binding on demand against the writer. Charge that lookup to the reader and specify historical versus current reads. Never claim a cross-owner snapshot from matching integers.

**Raw boxes and stroke placement.** Existing `render(slice, drawing)` providers rely on lane coordinates. Keep that qualified default for existing registrations. Offer raw-only as an explicit registration choice. A raw consumer uses `x, y, width, height` in the occurrence overlay’s CSS-pixel space. Only opting-in stroke bindings acquire/release line-band claims. Optional stroke placement derives lane, laneY and overflow from the raw image, and asks for bounded gutter repair in the next Layout. The lab can retain its pitch and visible-lane limit. Keep retained raw cache, stroke claims and drawing namespaces separately keyed. A lane release must not evict raw boxes another consumer still requires.

```ts
// Candidate declaration at registry admission. The host derives demand from the bound Segment.
views.registerStandoffRenderer(boxType, { placement: 'none', render: drawBoundingBox })
views.registerStandoffRenderer(bracketType, { placement: 'stroke', render: drawProofBracket })

// A coarse overview requests just its visible source interval. The existing observation
// operation returns installed results. An independent navigation request can overlap it.
const overviewDemand = presentation.geometry.request(mapScope, {
  coverage: visibleSourceInterval, fidelity: 'estimate-acceptable', purpose: 'visible'
})
const caretDemand = presentation.geometry.request(navigationScope, {
  coverage: targetGap, fidelity: 'exact', purpose: 'navigation'
})
overviewDemand.update(nextVisibleDemand)
caretDemand.release()
```

The requester owns its lease. The occurrence owns the union of demands *per precision and region*, raw cache, browser observer and cancellation. A hidden requester can lower precision or withdraw. A passive reader adds no demand. The overview need not impersonate a stroke renderer or discover projected UTF-16 offsets. The price is tracking overlapping leases and their coverage. Start with coincident ranges and explicit release before general overlap indexing, retain proven fallback behavior for exact caret and control cache bytes. One API that forces all callers to acquire their own browser observer would duplicate both cost and invalidation policy.

## Two consumers outside the geometry path

These are design examples for later increments. Neither calls an occurrence scheduler during an authoritative transaction.

```ts
// Candidate read-model ports for two independent panels. Initialization and reset
// supply a coherent inventory. Each reducer owns its keys and ordering policy.
outline.observeCurrent(panel, notice => { headingRows.apply(notice) })
references.observeCurrent(panel, notice => { mentionCounts.apply(notice) })
function previewMention(id: MentionId) {
  const range = references.resolveCurrentRange(id)
  if (range) previews.show(range)
}
```

Today an entity panel already combines a watch, inventory signature, range revision, summary cache and cancellation. The sketch shares catch-up and release with an outline while preserving the mention reducer’s distinct dependencies. A heading move changes ordering. A renaming changes a displayed title. A pure mention rebase changes the location a preview resolves, with zero updates to counts or remote summaries. An implementation should compare the amount of consumer bookkeeping removed with the cost of maintaining these indexes.

```ts
// A background job builds a private candidate for one query and source edition.
// Each nextPage is bounded by postings and bytes. The scope withdraws stale jobs.
while (cursor.hasNext && !job.signal.aborted) {
  candidate.add(cursor.nextPage())
  await yieldIfBudgetSpent()
  if (!indexSource.matches(job.stamp)) return
}
if (!job.signal.aborted && indexSource.matches(job.stamp)) publishIndex(candidate)
```

An overview can instead publish partial coverage if its contract labels the extent that remains estimated. Repeat the stamp and lifetime checks when a later frame applies that result. A job that requires the DOM for measurement returns to the occurrence’s Measure phase with bounded demand. A worker cannot perform this native range operation.

## What the proposed boundaries replace

| Candidate / owner | Existing complexity removed | New cost, simpler alternative and test |
|---|---|---|
| Environment / host | Duplicated registry clocks and late-layout phase lookups for cooperating apps | One injected resolver. Sharing a native RAF function cannot order phases across drains. Test two registries, two environments and one closing mid-frame. |
| Owned scope / mount or child | Parallel cleanup lists for frame failure, listeners, demand, fetch and drawing | Cleanup entries and deterministic revocation. `AbortSignal` alone cannot release existing handles. Test failure from both notification and Paint, reentrant release, and peer survival. |
| Current image plus changes / publisher | Early-registration knowledge, discovery scans and subscriber-specific catch-up | A cursor, immutable rows and bounded pending delivery during reentry. Two independent snapshot/subscribe calls expose an observation gap. Test initial reentry, gap/reset, performance of steady-state writes and silent reads. |
| Valid joined slice / binding | Consumers trying to infer source revision from geometry or the latest readout | Track source provenance and local eligibility. One global revision falsely invalidates unrelated slices and misses physical-only damage. Test independent edits and saved/live ABA (same number after remount). |
| Explicit geometry demand and optional placement / occurrence | Implicit stroke spending for raw-only clients and duplicate measurement in independently built features | Demand entries, precision merge and separate claim ownership. One boolean “visible” cannot distinguish exact navigation from coarse overview. Test actual native reads, gutter writes, last-user release and covered/uncertain regions. |

## Glossary

- [Coherence](../ontology/glossary.md#term-coherence) — identifies the instant at which related values are safe to consume together.
- [Epoch](../ontology/glossary.md#term-epoch) — distinguishes a live load from another load of the same Document.
- [Occurrence](../ontology/glossary.md#term-occurrence) — is the mounted identity bounding the lifetime and origin of local CSS-pixel coordinates.
- [Lease](../ontology/glossary.md#term-lease) — is one revocable consumer interest in a resource.
- [Publication](../ontology/glossary.md#term-publication) — delivers an installed value to eligible observers. A cursor in this proposal is scoped to one publisher and mount.
- [Segment](../ontology/glossary.md#term-segment) — names a point or range within a source Block. [Fragments](../ontology/glossary.md#term-fragment) — are its measured pieces in one occurrence.
