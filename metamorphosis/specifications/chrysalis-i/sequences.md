---
id: CHR-I-H
model: TO-BE
status: proposed-for-review
---
# H · Interaction sequences

Each sequence names a caller, admission point and observable result. Method names refer to the [service ports](services.md), [registered types](sdk.md) and [mutation vocabulary](transactions.md). Blocks labelled pseudocode specify ordering and failure behaviour. F, N and R numbers refer to the [CI requirements](requirements.md).

## S01 · Restore a Workspace

F01, F19.

```mermaid
sequenceDiagram
  participant p0 as Local session
  participant p1 as Repository
  participant p2 as Resolver
  participant p3 as Workspace
  participant p4 as Application
  p0->>p2: openFile(selected Workspace path)
  p2->>p1: read and verify Workspace image
  p2->>p3: publish validated owner and placements
  p3->>p4: start(config, windowed) for reachable placements
  p4->>p2: resolve(document ref)
  p4->>p3: mount ready clients or retain unresolved placement
```

Pseudocode

```text
for each root placement ordered by z: follow verified via edges with a path-local visited set
if a target is missing: show repair action for that occurrence and continue other Windows
if reopening a file directly: bind its identity, then start an editor host for that target
```

## S02 · Resolve the same entity from memory or disk

F03, N04.

```mermaid
sequenceDiagram
  participant p0 as Caller A
  participant p1 as Caller B
  participant p2 as Resolver
  participant p3 as Repository
  p0->>p2: resolve(D,t)
  p1->>p2: resolve(D,t)
  p2->>p2: peek or join pending owner D
  p2->>p3: read verified D only on cold miss
  p2->>p2: stage all owned members then publish once
  p2->>p0: lease on t
  p2->>p1: independent lease on identical t
```

Pseudocode

```text
on resident hit: acquire the member directly
on first miss: install pending[D] before asynchronous I/O
on failure: unregister this pending generation and resolve all waiters with the diagnostic
retry after locator repair: use a new generation; never publish a partial owner
```

## S03 · Construct a Document and mount its first editor

F02–F05.

```mermaid
sequenceDiagram
  participant p0 as Application
  participant p1 as Owner
  participant p2 as Registry
  participant p3 as Client
  p0->>p1: createOwner(document, destination)
  p1->>p2: create document and text family records
  p1->>p1: stage first text and content edge then validate
  p0->>p1: observe(t)
  p1->>p3: snapshot plus version and buffered subscription
  p3->>p2: bind editor and Property presentations
  p3->>p3: build demanded Cells and DOM then drain buffered deltas
```

Pseudocode

```text
on reconstruction: decode registered type, retain supplied IDs, validate graph, initialise empty history
on fresh creation: allocate new IDs and establish unsaved baseline
on headless start: resolve and dispatch the same commands with zero calls to mount
on partial mount failure: release observation, constructed handles and entity lease
```

## S04 · Type a character

F06, F09, N01.

```mermaid
sequenceDiagram
  participant p0 as Gateway
  participant p1 as Commands
  participant p2 as Owner
  participant p3 as Client
  participant p4 as Geometry
  p0->>p1: dispatch core/replace at caret with expected version
  p1->>p2: admit one-splice TextBatch
  p2->>p2: validate and install text plus range outcome and inverse
  p2->>p3: reconcile accepted delta
  p3->>p3: splice local Cells and update display and caret
  p3->>p4: invalidate affected lines
```

Pseudocode

```text
keydown may resolve a shortcut; printable text comes from beforeinput or composition commit
if input is cancellable and handled: prevent native insertion and dispatch once
if native input is noncancellable: reconcile the bounded changed run against captured base on input
if preimage mismatches: restore from owner and report stale; suppress any duplicate echo
```

## S05 · Replace selected annotated text

F06, F11, F16.

```mermaid
sequenceDiagram
  participant p0 as Gateway
  participant p1 as Commands
  participant p2 as Owner
  participant p3 as Client
  p0->>p1: replace [1,3) of abcde with Z
  p1->>p2: admit against t at 7
  p2->>p2: stage bc to Z and explicit segment postimages
  p2->>p3: deliver owner 12 to 13 and t 7 to 8
  p3->>p3: retain R on Z and bind B to d and I to the full text
  p3->>p0: active caret at gap 2
```

Pseudocode

```text
before = {text: abcde, R: [1,3), B: [2,4), I: [0,5)}
after  = {text: aZde, R: [1,2), B: [2,3), I: [0,4)}
if validation of any exception fails: keep before, history cursor, dirty token and client untouched
otherwise record one inverse carrying bc and all three segment preimages
```

## S06 · Create and move a Standoff Property

F10, F11.

```mermaid
sequenceDiagram
  participant p0 as Client
  participant p1 as Commands
  participant p2 as Owner
  participant p3 as Geometry
  p0->>p1: create red underline on [1,3)
  p1->>p2: validate schema and stage SetStandoff and first SetSegment
  p2->>p0: publish descriptor R and assigned ID
  p0->>p1: move segment r1 right by one scalar
  p1->>p2: admit SetSegment r1 from [1,3) to [2,4)
  p2->>p0: reconcile R with same ID
  p0->>p3: invalidate union of old and new underline fragments
```

Pseudocode

```text
create gets its ID and authored slot once at admission
move left by one from [2,4) returns [1,3); setRange and expand/contract use same primitive
if the new end exceeds text length: return invalid and keep the old descriptor
```

## S07 · Apply a heading Block Property

F12, F14.

```mermaid
sequenceDiagram
  participant p0 as Client
  participant p1 as Commands
  participant p2 as Owner
  participant p3 as Renderer
  p0->>p1: set entity heading H2
  p1->>p2: check target applicability and onePerGroup
  p2->>p2: replace value in heading descriptor and record inverse
  p2->>p3: SetProperty with before and after
  p3->>p3: update accessible role and effective metrics
```

Pseudocode

```text
if heading h already has value 1: update h to 2 in the same history entry
if plain text has no heading: allocate a new Property ID
if the request specifies occurrence scope: decline semantic heading override
if effective inherited metrics changed: enqueue affected reflow
```

## S08 · Change font size and remeasure

F12, F13, F17, N02.

```mermaid
sequenceDiagram
  participant p0 as Commands
  participant p1 as Owner
  participant p2 as Client A
  participant p3 as Client B
  participant p4 as Geometry
  p0->>p1: set core/font-size on t
  p1->>p2: SetProperty 16 to 20
  p1->>p3: same accepted SetProperty
  p2->>p4: effective 20 invalidates own layout generation
  p3->>p3: saved override 18 still wins
  p4->>p4: batch new line boxes then update changed SVG paths
```

Pseudocode

```text
compare prior and current effective slot for each mounted occurrence
A writes style, marks reflow and reads all requested boxes in the scheduled read phase
B records the new underlying value; retain valid boxes when the effective style remains 18
repeat with background colour: require paint change and zero character reads
```

## S09 · Synchronise two editors incrementally

F05, F11, F15.

```mermaid
sequenceDiagram
  participant p0 as Client A
  participant p1 as Owner
  participant p2 as Client B
  p0->>p1: replace at expected t version
  p1->>p0: accepted BlockDelta
  p1->>p2: same BlockDelta
  p2->>p2: check generation and apply map to own selection
  p2->>p1: observe(t) anew only on gap or unsupported delta
  p1->>p2: scoped image and fresh cursor
```

Pseudocode

```text
if old or duplicate revision: ignore
if epoch matches and from equals applied: patch local sequence, descriptors and bindings once
if gap: invalidate pending visual work, rebuild one Block and qualify the old bookmark
assert distinct Cell objects, DOM nodes, caret and geometry at widths 320 and 720
```

## S10 · Undo and redo from either client

F15, F16.

```mermaid
sequenceDiagram
  participant p0 as Client B
  participant p1 as Commands
  participant p2 as Owner
  participant p3 as Client A
  p0->>p1: undo current Document head
  p1->>p2: admit inverse under current epoch and revisions
  p2->>p3: reverse splice and restored descriptors
  p2->>p0: same accepted inverse
  p0->>p1: redo current Document head
  p1->>p2: admit original forward under fresh versions
  p2->>p3: publish forward delta again
  p2->>p0: publish forward delta again
```

Pseudocode

```text
advance history cursor only after successful publication
restore origin bookmark only to matching live generation; map peer selection independently
if another edit branches after Undo: drop redo and release obsolete preimages
check exact content/Property IDs at each stop and strictly increasing revisions
```

## S11 · Drag and resize a Window

F01, F17, R03.

```mermaid
sequenceDiagram
  participant p0 as Gateway
  participant p1 as Window
  participant p2 as Workspace
  participant p3 as Geometry
  p0->>p1: acquire pointer lease on chrome
  p1->>p1: update transient bounds on pointer movement
  p1->>p3: translation changes transform or width invalidates reflow
  p0->>p2: dispatch final SetPlacement on release
  p2->>p1: publish new bounds and stacking order
```

Pseudocode

```text
pointercancel or Escape: restore committed bounds and release capture
translation only: update transform used by pointer mapping; reuse text-local boxes
resizing preview: coalesce width/style writes and geometry invalidations per frame
pointerup: commit one Workspace history entry; Document dirty token stays at its prior value
```

## S12 · Save and reopen a Document

F18, F19.

```mermaid
sequenceDiagram
  participant p0 as Gateway
  participant p1 as Owner
  participant p2 as Repository
  participant p3 as Resolver
  participant p4 as Application
  p0->>p1: manual save active Document
  p1->>p1: end typing group and capture generation plus binding
  p1->>p2: replace opened file with encoded owned graph
  p2->>p1: confirm replacement file token
  p4->>p3: openFile on next application run
  p3->>p2: read binding and verify embedded identity
  p3->>p4: reconstructed lease at saved revision
```

Pseudocode

```text
if captured token differs from current token after write: tab remains dirty
if replacement fails: preserve saved baseline, original destination and dirty edits
after restart compare text, Property IDs, edges and config; expect fresh Cells and empty Undo
repeat via Workspace load and show both hosts resolve the same resident owner
```

## S13 · Unmount one client

F03, F05, F09.

```mermaid
sequenceDiagram
  participant p0 as Application
  participant p1 as Client
  participant p2 as Geometry
  participant p3 as Owner
  p0->>p1: unmount(client generation)
  p1->>p1: invalidate generation and end input ownership
  p1->>p2: cancel pending frame and release local paths
  p1->>p3: unsubscribe and release lease
  p3->>p3: retain dirty or otherwise pinned state
```

Pseudocode

```text
cancel provisional input; release pointer capture, DOM mapping, observers and endpoint buckets
repeat release or deliver an old frame: no visible effect
if clean and last lease/pin released: eviction may proceed; future resolve reconstructs a fresh epoch
if another client exists: verify its caret, text and ability to Undo
```

## S14 · Install and withdraw an independent module

F04, F20, N06.

```mermaid
sequenceDiagram
  participant p0 as Module
  participant p1 as Registry
  participant p2 as Commands
  participant p3 as Owner
  participant p4 as Client
  p0->>p1: install note plus inspection caption plus bracket definitions
  p1->>p1: validate batch keys schemas strategies and roles
  p2->>p3: create note and apply both Property categories
  p3->>p4: reconcile new entity and descriptors
  p0->>p1: release registration lease
  p4->>p4: detach missing strategies and show recovery view
  p0->>p1: reinstall compatible definitions
```

Pseudocode

```text
new note offers document.content; Document already accepts that capability
save, disable, cold reopen, edit a qualified sibling and save again
reinstall, revalidate and compare note caption, caption effect, bracket bounds and IDs
duplicate key or unsupported major: reject the new binding; preserve existing records
```

## Input outcomes across the same ports

| Gesture | Binding and state transition |
|---|---|
| Left/right, Shift-left/right | Use qualified visual caret traversal across grapheme boundaries. A non-extended selection collapses to its directional edge. Shift keeps the original anchor and moves head, including reversal. |
| Up/down, Home/End | Use the native visual line or current GEOM fragments, retaining desired x across vertical moves. Home/End go to start/end of the visual line, with affinity at shared wrap gaps. On an empty Block both resolve gap zero. |
| Mouse click/drag | Convert viewport point to current occurrence and logical gap, capture anchor on pointer down, update head on move, release on up/cancel. Only the focused mount publishes native Selection. |
| Backspace/Delete; selected typing | Delete the selected range or one previous/next grapheme. Typing over selection dispatches one replacement. Empty insertion and deleting past an edge produce no history. |
| Enter and wrapping | In the single-Block editor Enter inserts LF in one transaction. Width-induced line breaks are purely visual. A future paragraph split is a separate structural command under the Container/navigation experiment. |
| Copy/cut/paste | Copy the selected plain text preserving logical order. Cut captures range, revision and focus, writes clipboard, then revalidates before deleting. A failed clipboard write or stale selection leaves content intact. Paste revalidates the destination after reading plain text and commits one replacement. |
| Select all, Save and Undo | Select all covers the active Text Block in this slice. Command-S/Control-S targets the active Document binding, independent of Window identity. Undo/Redo resolve that Document's history. Native modal text fields retain their own input ownership. |
| IME and assistive input | Record preimage and mount generation on compositionstart. Show candidate updates locally. Cancel restores the view. compositionend or the matching final input commits exactly once. A stale base returns recoverable candidate text. Check a real OS IME, keyboard-only command route and accessibility heading announcements. |

## S15 · Edit one Block of a shared Property

F21.

```mermaid
sequenceDiagram
  participant p0 as Gateway
  participant p1 as Document
  participant p2 as Client t
  p0->>p1: replace t:[1,3) with Z
  p1->>p1: query cut boundaries and stage referent exceptions
  p1->>p2: commit TextBatch and SetSegment outcomes
  p2->>p2: reconcile visible t and schedule local paint
```

R.r2 on u keeps its anchor and u keeps its revision. No u range scan or renderer notification.

## S16 · Change the shared assertion

F21.

```mermaid
sequenceDiagram
  participant p0 as Inspector
  participant p1 as Document
  participant p2 as Client t
  participant p3 as Client u
  p0->>p1: UpdateProperty(R,value,meta)
  p1->>p1: read R.segments and deduplicate target Blocks
  p1->>p2: deliver R header for t
  p1->>p3: deliver same header for u
```

One semantic preimage and one history entry. Each client redraws only its raised segments. Undo updates both.

## S17 · Correct a completely annotated word

F11, F21.

```mermaid
sequenceDiagram
  participant p0 as Input
  participant p1 as Engine
  participant p2 as Document
  participant p3 as Client
  p0->>p1: replace bc with Z
  p1->>p2: stage R.r1 at [1,2) and retain value
  p2->>p3: publish splice and consumed-boundary exceptions
  p3->>p3: draw surviving red segment on Z
```

The left-over blue segment covers d. Pure deletion removes r1 and keeps R via r2. RemoveProperty(R) instead leaves text and blue coverage unchanged.

## S18 · Create and release a search layer

F25.

```mermaid
sequenceDiagram
  participant p0 as Search
  participant p1 as Layer
  participant p2 as Editor
  p0->>p1: open client layer and replace result groups
  p1->>p2: publish one changed window set
  p2->>p2: raise visible temporary ranges
  p0->>p1: dispose lease
  p1->>p2: remove only this layer's handles
```

Authoritative revision, saved bytes, history and dirty token are unchanged after bulk replace, hide/show and disposal.

## S19 · Highlight durable identities

F23, F25.

```mermaid
sequenceDiagram
  participant p0 as Inspector
  participant p1 as Layer
  participant p2 as Document
  participant p3 as Editor
  p0->>p1: replace with group of Property and Segment IDs
  p1->>p2: resolve named targets and current segments
  p1->>p3: invalidate visible referenced anchors
  p2->>p1: publish later SetSegment change
  p1->>p3: refresh affected visible reference
```

Use a session layer for both clients. A removed target disappears from this effect; another feature's layer survives.

## S20 · Discard late search results

F25.

```mermaid
sequenceDiagram
  participant p0 as Search
  participant p1 as Document
  participant p2 as Layer
  p0->>p1: capture epoch and relevant Block revisions
  p0->>p0: start query generation 8
  p1->>p1: commit edit to search source
  p0->>p2: replace results from generation 8
  p2->>p0: reject stale stamp
```

Invalidate or schedule the current query on a changed source. Completion after disposal also drops the result before allocating paths.

## S21 · Find and replace without a view

F26, F29.

```mermaid
sequenceDiagram
  participant p0 as Node caller
  participant p1 as Owner host
  participant p2 as Engine
  participant p3 as Client
  p0->>p1: resolve owner and submit literal query
  p1->>p2: find named Blocks against captured revisions
  p2->>p1: replaceBatch with matching preimages
  p1->>p3: publish one filtered envelope
```

A resident dirty Document stays authoritative. Run the same operation without any clients and count zero Cells, DOM or geometry. Save is explicit.

## S22 · Apply a collective text batch

F15, F26.

```mermaid
sequenceDiagram
  participant p0 as Commands
  participant p1 as Engine
  participant p2 as Document
  participant p3 as Views
  p0->>p1: two matches in cat/cat at base revision
  p1->>p1: build ox/ox once and compute final segment moves
  p1->>p2: validate complete multi-Block plan
  p2->>p3: publish one transaction with per-Block deltas
```

One ordinary Undo restores both occurrences of “cat”. A stale final Block, overlapping edits or a failing validator publishes nothing.

## S23 · Raise a new viewport interval

F27.

```mermaid
sequenceDiagram
  participant p0 as Viewport
  participant p1 as Block client
  participant p2 as Geometry
  participant p3 as Renderer
  p0->>p1: request visible interval plus overscan and pins
  p1->>p1: retain overlap and raise newly demanded chunks
  p1->>p2: request missing line measurements
  p2->>p0: publish extents and compensate scroll anchor
  p2->>p3: publish clipped line fragments
```

A covering segment with both endpoints offscreen can still cross the new interval. Release departing handles; the Document revision is unchanged.

## S24 · Evict a Block and retain its footprint

F27, F28.

```mermaid
sequenceDiagram
  participant p0 as Viewport
  participant p1 as Block client
  participant p2 as Geometry
  p0->>p1: release departed unpinned region
  p1->>p1: unmount DOM and dispose render handles
  p1->>p2: retain coordinate-only measured footprint
  p0->>p2: ask extent on return
```

Use measured height if compatible; if width changed, return a provisional extent and schedule a new measurement when demanded.

## S25 · Edit and undo offscreen

F26, F27.

```mermaid
sequenceDiagram
  participant p0 as Caller
  participant p1 as Document
  participant p2 as Viewport
  participant p3 as Client
  p0->>p1: replace logical interval in unmounted chunk
  p1->>p2: mark offscreen extent provisional
  p1->>p3: publish delta to subscribed occurrence
  p0->>p1: undo against Document history
```

Map logical selection without raising every Cell. Navigating to the edited gap requests just its window, then restores native caret on exact geometry.

## S26 · Resize a live Window

R03, F28.

```mermaid
sequenceDiagram
  participant p0 as Window
  participant p1 as Viewport
  participant p2 as Geometry
  participant p3 as Renderer
  p0->>p1: request new width and preserve anchor
  p1->>p2: invalidate incompatible lines and extents
  p2->>p1: publish measured visible heights
  p2->>p3: update affected underline lanes
```

Keep pinned IME region. Provisional offscreen estimates guide layout until revisited. Commit final Workspace bounds once; Document history is unchanged.

## S27 · Regenerate a visual-line effect

F28.

```mermaid
sequenceDiagram
  participant p0 as Layout
  participant p1 as Line extension
  participant p2 as Layer
  p0->>p1: publish new VisualLine bounds and generation
  p1->>p2: replace current-line tint for this client
  p2->>p2: dispose superseded drawing
```

The extension consumes cached bounds after layout reads. A stale callback is ignored. No durable line Property or additional character measurement.

## S28 · Register an independent bracket renderer

F20, F24.

```mermaid
sequenceDiagram
  participant p0 as Module
  participant p1 as Registry
  participant p2 as Editor
  participant p3 as Bracket
  p0->>p1: install proof type and renderer factory
  p2->>p1: resolve visible type binding
  p2->>p3: update semantic anchors and clipped fragments
  p3->>p2: emit keyed bracket path through overlay port
```

A segment entering midway through a line gets an open continuation edge. On withdrawal release bracket paths and keyboard bindings; preserve authored meaning.

## S29 · Route overlapping Standoff handlers

F14, F24.

```mermaid
sequenceDiagram
  participant p0 as Gateway
  participant p1 as Queries
  participant p2 as Handler
  participant p3 as Document
  p0->>p1: query at caret only for active interests
  p0->>p2: notify observers and select eligible active mode
  p2->>p0: consume registered inspection key
  p0->>p3: dispatch chosen semantic command if required
```

Bare typing follows the editor; reservations protect IME. Escape/deletion/unmount revokes the mode. Two overlapping segments of one Property cause one enter/exit.

## S30 · Resolve and manually save through the port

F18, F29.

```mermaid
sequenceDiagram
  participant p0 as Application
  participant p1 as Repository
  participant p2 as StoragePort
  participant p3 as Folder
  p0->>p1: resolve verified owner binding
  p1->>p2: read opaque key
  p2->>p3: read local file image and token
  p0->>p1: save captured owner generation
  p1->>p2: replace with expected file token
  p2->>p3: flush and replace within declared guarantees
```

Confirm captured state token only after replacement. A stale token, busy writer or uncertain result leaves later work dirty and has an explicit recovery path.

## Glossary

- [Content token](../../ontology/glossary.md#term-content-token) — The writer’s identity for a content state.
- [Viewport](../../ontology/glossary.md#term-viewport) — The visible area of a mounted presentation.
- [Text splice](../../ontology/glossary.md#term-splice) — One replacement described by its starting gap, the removed text and the inserted text.
- [Edge / Layer](../../ontology/glossary.md#concept-edge) — A material edge is a side available for attachment.
- [Command](../../ontology/glossary.md#term-command) — A request to perform an operation.
- [Document](../../ontology/glossary.md#concept-document) — Identifiable authored content with a live revision, bindings and views.
- [IME composition](../../ontology/glossary.md#term-ime) — During input method editor composition, the browser or platform maintains a provisional sequence while the user chooses the intended text.
- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
- [Ephemeral Property layer](../../ontology/glossary.md#term-property-layer) — A proposed SDK lease groups temporary highlights, tokens or other annotation effects for a client or Document session.
