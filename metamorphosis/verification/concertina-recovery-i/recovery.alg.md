# Concertina I · Construction I algorithms

> **Construction I history.** [Document scope Revision I](document-scope.alg.md) and [current Semantex](document-scope.stx#ConcertinaDocumentScope) govern review. They supersede focus and Page prerequisites, stopping at endpoints, withdrawal on departure, ordinary visibility of unmatched Pages, blanket role exclusions and informational-only folds. Retain compatible D5–D7. [Original qualification](https://github.com/argimenes/mutable-os/blob/9af14ea1d28d98bbeb688a61920dfd33c791eb11/metamorphosis/verification/concertina-recovery-i/qualification.md) applies only to that earlier executable.

[Design decisions D1–D4](design.md) · [Non-mutation and ownership](commission.smp#M3) · [ConcertinaI](presentation.stx#ConcertinaI) · [Witnesses](https://github.com/argimenes/mutable-os/blob/9af14ea1d28d98bbeb688a61920dfd33c791eb11/metamorphosis/verification/concertina-recovery-i/qualification.md)

The [Document Editor](../../semanticon/editor/presentation.stx#DocumentEditor) owns one editable projection per Edition occurrence. [Revision II](design-revision-ii.smp#M1) governs input, selection and lifetime. [Construction I](construction.smp) approves D5–D7 and the provisional presentation defaults here.

## A · Select live rows

[Window lifetime](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/desktop/contracts.mts#L138-L170) · [Installed port](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-ports.mts#L26-L33) · [scoped borrow](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-context.mts#L577-L628) · [shared membership](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-mentions.mjs#L155-L229) · [identity](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/media/knowledge-reference.mjs#L30-L58) · [LER ordering](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/mutable/ler.mjs#L330-L365)

~~~algorithmica
Flint → launch transient Entity List for this publication. Require editionPorts.mentions.
  bind Window and sourceSignal. Read MentionSource once.
  use optional MentionSource.concertina(signal, report, raiseWindow)
    if a live Window already owns O, ask it to raise its own surface via context.window()
      and dismiss the redundant launch before starting another observation
    otherwise keep the callback only for this borrow. No global registry.
    Edition binds occurrence O, owner, epoch, publication and borrower
    capture invoking Page path from actual last focused native Text before async work
    no fallback first surface, screen inference or permanent Text/revision prerequisite
    return { row(key), toggle(row), step(±1), full(), signal }. Mint opaque handles
      for this borrow’s observed keys only. Report selected keys, scope, current ordinal,
      location totals, exclusions and layout status. Never transfer lease, DOM or writer.
    absent on another publisher → ordinary list, report unavailable presentation

Window → acquire graphRead when available. Ask for referenceCabinet.
  observe once with that Cabinet via MentionSource.observe. On conflict or failure
    observe in publisher scope without conflicting reader. Never reinterpret a key.
  initialise from groups. For each live key → Map<Property ID, Segment IDs>
    retain one row by exact key. Bind handle to borrower and uninterrupted row lifetime.
    display name when resolved, otherwise native identifier or lexical value and status
    batch new name reads, observe affected names only. Reject late reader, target,
      row or request. Label changes never rekey, join, deselect or query the Page.
    D5 · Mentions in Document = group.size. Frequency descending, then displayed
      name or identifier by locale, then exact key. Name omits the frequency comparison.
    use neighbour check and binary insertion only for a changed order key
    explicit sort choice → reorder existing rows, preserve focus and checked state
    hover or inspect → emphasise this group's Properties with a separate owner
      exit → clear only that request. No effect on toggles.
  every displayed row is selectable regardless of name, qualification or Page coverage

toggle(row) → validate O, epoch, publication, borrower and live row identity
  refuse a foreign, expired or replaced handle. No competing claim on O.
  off → add key to selected and admit that group's members
  on → subtract only its contributions and remove key from selected
  first selection → bind invoking Page if available. Keep one claim for the set.
  other occurrences keep independent choices and native editing.
  no selection → ordinary view, report none selected
  selection without supported locations → ordinary view, retain checks and explain scope
  otherwise → B. Full view clears the set and projection. Window remains open.
~~~

[Rows](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-context.mts#L145-L173) can walk the logical Document and omit anchors. Resolve handles directly. Reuse [name batches](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/mutable/ler.mjs#L115-L151), [Cabinet fallback](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/mutable/ler.mjs#L380-L399) and independent emphasis. No second membership index, literal matching or saved-source offsets.

## B · Derive the surviving Page

[Ownership and membership](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/ink-repertoire.mts#L128-L179) · [selected Tab and Page](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/ink-repertoire-html.mts#L20-L98) · [Container](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/container-html.ts#L35-L57) · [root residency](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/views.ts#L908-L932)

~~~algorithmica
scope(O) → trace actual invoking Text through simple Container.content to ink/page
  require mounted Document child or selected Tab of a root Tab row, current owner
  direct pageless Text, inactive Tab, secondary role or ambiguous path → ordinary scope
    with status. Never widen to another Page. Rebind on deliberate valid Page invocation.

admit selected key K → for each native (Property P, Segment H) in groups[K]
  hit = lease.semantics.segment(H) at installed state
  verify current group membership, header P, Segment H, ordinary nominated type
    and entityReferenceKey(header.value, projection.cabinet) = K, including lexical keys
  missing or inconsistent → discard stale result, reconcile affected membership
  identity = (O, owner epoch, K, P, H). Store Block and anchor as mutable placement.
  range → integer 0 ≤ start < end ≤ Text length. Point → start = end = anchor.at
    within [0,length]. Preserve native kind and affinity. Never select adjacent text.
  count each distinct member once. Same coordinates never merge identities.
  outside Page or unsupported role → count separately, retain row and selection

derive → when first needed, walk Page.content once in authored order
  enter simple Container.content and ordinary core/text. Retain Page shell, ancestors,
    other roles and Tab controls. Opaque branches remain visible and protect their path.
  pair refs to exact hosts in O. Uncertain host → keep affected branch natural and
    report limitation. Never pair by naked Block ID or descend into borrowed mounts.
  keep scoped parent links, sibling order and per-leaf selected contributions
  order renderable locations by authored leaf, start, end, P, H
    share geometry for equal intervals. Each distinct identity has its own ordinal.
  reduce bottom up → survive if selected contribution, protected branch or input hold
    survives within. Emit maximal unmatched roots. Combine adjacent folded siblings
    under one parent into one cue. Never fold the Page or Tab controls.
  subsequent toggles → diff that row's members, repair touched leaves, ancestor paths,
    adjacent fold runs and changed order only. Stop propagation at unchanged summaries.
  no renderable locations → remove all folds and clips even with checked rows
  return ordered locations, one representative per matching Text and fold boundaries
~~~

Use [registered wrapper creation and release](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/views.ts#L618-L627) with the existing [Edition view composition](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition.mts#L405-L413). The currently unused mountedBlock callback can associate an eligible host weakly with its ref and occurrence, deleting on release. Start from the invoking surface’s own host chain, then pair direct role wrappers to their native children within this Page only. Require the exact [surface peer and inspection](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition.mts#L431-L462). Ignore nested borrowed mounts. Never use a document-wide selector. Keep only projection state for the participating Page during demand.

## C · Show the real passage

[Shared fragments](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/text-view.ts#L61-L86) · [demand lifecycle](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/segment-presentation.ts#L590-L644) · [coordinate cache](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/occurrence-geometry.ts#L27-L41) · [frame order](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/frame-coordinator.ts#L12-L14)

~~~algorithmica
prepare → record ordinary scroll for conditional return in E. Acquire R1 before folding.
  for each matching Text requestFragments on its inspection.frame for one representative
  request only the active interval within that Text, even when there are many matches
  read exact results in Measure after installation, never use a pending or stale image
  pending → leave natural Text visible and Full view enabled. On the existing
    installation callback enqueue Measure again, bound to this representative.
  point → request [at,at] using native gap. No invented width, range or marker.
  unavailable or no usable boxes → keep whole Text. Report exact Block and gap for a
    point, reveal that Block and state placement unavailable. Never guess a line.
  vertical writing or incompatible geometry → full native Text, no inferred crop

measure → union all physical fragments of this exact interval, including bidi runs
  use projectViewportBoxes in this Measure to map local SVG boxes to viewport CSS pixels
  express top and bottom in the full passage's local scroll coordinates, accounting
    for the clip host's content origin, current scroll and scale. Never mix units.
  H = natural laid-out content extent at unchanged inline width
  c = about two computed line heights on each side, local CSS pixels
  h = min(H, bottom − top + 2c)
  y = clamp(top − c, 0, H − h)
  H ≤ h or no meaningful saving of at least one line → natural Block, no crop
  otherwise → show [y,y+h), always including the complete matched band

paint → recheck live generation, commit only changed folds, clips, cues and active preview
  collapse unmatched wrappers to zero outer extent with clipped overflow in place
    preserve native focus targets. Reveal on authorised entry as in D before painting.
    never detach, reparent, disable input or overwrite authored visibility.
  mark the run boundary on its surviving neighbour or parent, outside editable text
  add edge ellipses only where y > 0 or y+h < H. Keep cues out of the clip measurement.
  in stock Flint constrain the existing outer Text section around the intact passage
    with hidden overflow and local scrollTop y. Preserve inline width and full inner height.
    flow and SVG scroll together. Never constrain the measurement container itself.
  leave natural layout for D input holds or when tools, sizing or width cannot be isolated
  invalidate on native font, wrap, resize, scale or projection changes
    release stale crop, coalesce changed demands in the shared frame, compare geometry
    ignore self-produced height-only notifications that leave inner layout unchanged
  let the viewport measure under R1 below. Never edit virtual children or gap spacers.
~~~

Two lines adapt the historical visual target to the reader's typography. This is a provisional choice. The [native section](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/text-view.ts#L272-L287) and [annotation container](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/text-view.ts#L403-L424) are different elements. A fold cue must occupy its own non-editable presentation space without impersonating a registered child or changing reconciliation order. Prefer a generated label on the surviving presentation boundary with the count also announced in the Entity List. Expose fold counts and expansion via Full view. Keep native focus entry able to reveal its destination.

### R1 · Preserve one root row’s ordinary extent

[Current cache and measurements](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/block-viewport.ts#L137-L165) · [gaps](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/block-viewport.ts#L213-L272) · [retirement](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/block-viewport.ts#L280-L291) · [Measure and Layout](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/block-viewport.ts#L336-L400) · [topology and pin](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/block-viewport.ts#L419-L451)

**D7 · Approved shared HTML boundary.** `BlockViewport.beginTransientExtent(rootChild, onLoss)` returns refusal or one scoped handle with `invalidateOrdinary()` and `release()`. The viewport owns heights. No caller-supplied size, extra pin, durable state or second public entry point.

~~~algorithmica
begin before first fold → require current viewport, exact mounted root child K of O
  (Page or containing Tab row), wrapper W and free slot. Otherwise stay natural.
  keep heights[K] only as ordinary estimate. Preserve other rows and input demand.
  unobserve W on the normal observer before layout changes. Clear only K's pending
    sample. Route W exclusively through the following observation until handback.

observe phase (transient or restoring ordinary) → create a fresh ResizeObserver
  for W alone AFTER that phase's styles are installed. Closure captures immutable
    (viewport, K, W, phase, generation) at registration. Disconnected callbacks retain
    their old identity. Never stamp an incoming height with today's generation.
  require exact registration and mounted wrapper at delivery AND Measure
    ignore normal observer entries for isolated W. Queue positive native border-box
    sample with that identity. Use existing demand, prefix sums and frame phases.
  transition → revoke first, disconnect, clear K's queued value and stale reading,
    advance geometryRevision, reject previous Layout offers and schedule demand
  D7 invariant → even after fresh natural installation, no delayed normal or
    temporary observation from an earlier registration may replace it. Permanently
    exclude this wrapper from its old observer. Hand back to a fresh normal
    registration only after restoration. Retire all registrations with the wrapper.
  transient sample → update only extents.measure(index(K), height). Never heights[K].
  switches and edits → retain isolation. Superseded measurement work cannot paint.

invalidateOrdinary → on actual or possible natural change in K, including hidden
  descendant edits, structural/style changes, inline size, font or scale changes
  discard heights[K] once. Invalidate older restoration work. Keep temporary demand.
  Edition forwards local changes, viewport observes scrollport width. Include hidden
    content when layout impact is uncertain. Do not invalidate for projection writes,
    list sorting, pure scrolling or edits known to affect only other root children.
  apply invalidation before retiring or handing back K, including edits arriving
    before first ordinary delivery. For a new layout generation disconnect and
    discard old pending samples, observe the current phase again after its writes.
  restoring at a new activation → cancel unfinished handback before starting
    another transient phase. Carry only the surviving ordinary estimate, if any.

release or loss → revoke transient observation, clear owned styles and clip offsets
  before placing any gap for K or rebuilding children restore only K's contribution
    from still-valid heights[K] or the existing 44 CSS px estimate when absent
    neither is a measurement. Drop removed keys normally. Reconcile native demand.
  W survives → observe restoring ordinary flow afresh at current width after cleanup
    retain only K’s damage guards through this phase, independent of Window life
    first current positive sample → install heights[K] and prefix, then hand W back
    to normal observation. No compressed phase was ever observed by the normal stream.
    hidden or zero → retain provisional demand until measurable or retired
  W gone → no stale install. New wrapper uses normal observation on remount.
  before eviction, topology replacement or close → notify Edition on loss, revoke
    and settle contribution before placeGap or setChildren. No recursive reconciliation.
    closed viewport schedules nothing. Preserve the ordinary input bookmark.
    if topology retains K and O, reacquire only after reconciliation for the same
    live Page and choices. Never carry an old row token to a replacement wrapper.
~~~

[Existing sizing convention](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/block-viewport.ts#L26-L35) · [layout change sources](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/occurrence-geometry.ts#L234-L268). The slot covers only this root row, including its return to flow. A nonvirtual host needs ordinary reflow only. A surviving Page can grow or shrink through legitimate edits.

## D · Navigate the union and keep native input usable

[Native navigation](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/navigation.ts#L65-L105) · [view gates](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/views.ts#L774-L808) · [keyboard and history](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/gateway.ts#L493-L533) · [input pins](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/block-viewport.ts#L174-L204) · [preview](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/text-view.ts#L502-L527)

~~~algorithmica
membership or order change → keep current identity if still in scope
  otherwise use next surviving location at the prior reading boundary, then previous
  first activation → first location. Empty → no ordinal. No automatic caret movement.
Previous or Next → resolve current neighbour across selected keys in authored order
  stop at endpoints. Verify exact live hit, scope and placement again before use.
  update only changed representative and owned preview. Keep other bands in place.
  point → use native point geometry and status. No fictitious range preview.
  in next eligible Measure project exact current boxes, then scroll only O minimally
    for explicit navigation or initial activation. Cancel if newer input intervenes.
    never steal focus, interrupt composition or overwrite selection to step.
  publish ordinal across locations. Coincident identities advance separately.

first pointer press → leave native hit testing, default selection and typing intact
  freeze the targeted band through native placement. Record O, surface and pointer.
  on native focus/selection, hold this Text and ancestors visible. Preserve the exact
    hit through pointer targeting, then open to natural height without changing runs.
    compensate only the observed shift at the live input line in pane coordinates,
    accounting for clip scroll and native anchoring. No replay of pointer coordinates.
  before a pointer drag extends into a clipped edge, widen locally on the native
    placement side and preserve the observed line under the pointer
  during a drag keep origin, covered span and destination accessible. Allow native
    scrolling. Defer any reflow that would move a live pointer target.
  before editing, caret travel or composition needs space → release the local crop
    in place. Never wait on geometry to deliver input. No selection rewrite.
  focus, selected extent, drag or composition → guard every affected Text and path
    against folding or recropping, including a Text losing its last reference
    keep provisional input native. Defer conflicting projection writes through commit
    or cancel. Preserve live endpoints across split, join, history and native moves.
  end hold only when focus, actual selection, drag and composition have all left
    after native transfer settles. Reconcile only released paths with current union.
    a dormant bookmark alone does not hold the former editing passage open.

entry into a fold → use existing Page and Container navigation gates to expose
  the chosen child path before native focus or vertical placement. Preserve Tab gates.
  Edition reveal routes expose the same path first. On direct focus capture reveal
    synchronously. Never substitute a nearer match. Resume folding behind the user.
  if exact destination cannot be protected before layout, expose affected subtree
    or temporarily show natural Page, retain checks and follow native input.
  Page departure → withdraw that Page's effects, honour actual destination and scroll
    never transfer compression automatically across Pages. Keep live Window and
    checks with scope status while same source remains. Explicit row action on a
    supported new Page can bind there. Lost publication ends the old claim.
~~~

D6 approves this input hold. Wire the existing gate in [Page](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/ink-repertoire-html.mts#L87-L98) and [Container](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/container-html.ts#L36-L56) view composition locally to O. Keep [native caret restoration](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/text-view.ts#L131-L144), formatting, clipboard, manual Save and all authoring permissions. A reader’s active location and the author’s caret are independent.

## E · Reconcile installed changes and release

[Publication order](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/core/document.ts#L1108-L1159) · [delta](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/sdk/editing.ts#L58-L84) · [membership and placement](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-mentions.mjs#L31-L82) · [structure](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-mentions.mjs#L105-L136) · [owner barrier](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/sdk/editing.ts#L239-L248)

~~~algorithmica
while borrowed → join existing observation, retain affected keys and paths only
  installed revision r → Text deltas, component, relationship, then owner publication
    collect keys from observe, local damage via Edition's existing onPlacementDelta
    hook and affected parent changes from subscribeStructure. Capture IDs and damage
    synchronously. Never retain a publishing Delta for later detail reads.
  during native membership publication → reconcile changed groups at the shared
    projection callback. At subscribeOwner('revision') settle placement damage
    after all contributors publish. Coalesce paint across revisions, keep input immediate.
    initial observation and Cabinet rekey outside writer publication → settle directly
    using current groups. Never migrate a selection by matching display text.
  membership → compare only affected groups with live rows and selected contributions
    retain surviving keys and current location. Removed row → clear only its toggle,
    offers, requests and owned emphasis. Ignore old callbacks after a key returns.
    add/remove/reanchor changed members, refresh affected counts and order per A
    preserve unchanged labels. Do not resolve names for count or offset changes.
  topology → reconcile changed parent roles, departing and arriving paths, membership
    and reading order in B. Release dead hosts first. Reattach only verified peers.
    split/join/Undo → honour native successor and selection before folding.
    no change of Page identity → retain choices. Actual departure follows D.
  splice or explicit reanchor with stable membership → include implicit suffix shifts
    even if properties is empty. Mark affected Text placement dirty from splice damage,
    using both splices in application order. Resolve current Segment hits for changed
    representatives, explicit moves and requested neighbours. Resolve untouched
    offsets lazily. Reorder affected ties and local crossings before reporting ordinal.
    never rerender list rows for a pure rebase.
  layout only → invalidate only dependent geometry, including changed wrap, fonts
    or width. No membership work. Notify R1 of natural size risk independently.
  unrelated typing → no Page rebuild, list refresh, name request or navigation
  ordinary edit with no membership delta → leave all row DOM and sort state untouched
    deliberate edits alone own normal history, dirty, persistence and index effects

async work → guard by O, publication, borrower, row lifetime, selection generation,
  surface, live location and relevant layout generation. No revision-based teardown.
  requestFragments is pinned to owner revision. On stale or provisional read reject
    the result. Resolve current placement and update only a demanded affected interval
    after installation. Requeue still-needed pending work whose old callback may vanish.
  local invalidation sources → Text delta, mounted inner width or font change,
    native style/structure invalidation and active representative change
  keep unchanged installed crops until local damage. Revalidate before using cached
    geometry. Never repin every Text on a peer keystroke. Cancel superseded frames.

Full view, final deselection or Escape in list outside IME → clear selected set
  and owned projection. Keep list demand. Escape with no checks dismisses Window.
loss of Window, borrower, owner, epoch, publication or O → abort claim and its work
  close owned list demand on withdrawal. Never attach old effects to a new source.
clear projection once → apply D7 to queued ordinary and transient work, then revoke generation before callbacks. Cancel demands, frames,
  preview and cues. Restore surviving hosts under R1. Leave independent owners alone.
  use same cleanup on partial failure. No deferred refold after release.
  voluntary release without edits, layout changes or intervening user navigation
    → restore ordinary offset after current natural reflow within live bounds
  otherwise preserve current input and reading edge through normal viewport anchoring
    never restore invocation selection. Cancel queued returns on new input or loss.
~~~

[Editor revision](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/core/document.ts#L481-L484) spans the owner. [Geometry reads](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/segment-presentation.ts#L618-L669) can expire despite unchanged membership. Feed actual affected layout events into C independently of pending callbacks. [Workspace capture](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/mutable/providers/flint-tabs.mts#L468-L475) excludes transient offsets. Preserve the last ordinary value until current natural flow is available. No projection field or automatic write.

## Work and residency

~~~algorithmica
first shared observer → existing logical Text/parent walk and header demand
  last demand releases it. Existing structural subscription reconciliation may walk
    the Document and headers on topology changes. Add no second walk.
Window → live row per key, batched label reads. One explicit sort may reorder all rows.
projection → one scoped Page walk on entry, active member handles and paths only
  toggle → changed group, affected leaves, local ordering and ancestor/fold runs
  step → neighbour and destination geometry only. Scroll → ordinary viewport demand
  edits → affected Text and dependencies, changed memberships and input holds only
  R1 → one row observation, existing logarithmic prefix updates. No durable geometry.
withdrawal → proportional to installed effects. Idle → no Concertina work.
folding transport, authoring, persistence and indexing → zero additional
~~~

## Glossary

[Property](../../ontology/glossary.md#term-property) is the native annotation. A [Segment](../../ontology/glossary.md#term-segment) is one identified extent. [Occurrence](../../ontology/glossary.md#term-occurrence) means a single mounted Edition or Text. [Revision](../../ontology/glossary.md#term-revision) is the installed owner version. A [Delta](../../ontology/glossary.md#term-delta) describes an installed change. [Gaps](../../ontology/glossary.md#term-text-gap) are Unicode scalar boundaries from that Block's start, end exclusive. A [fragment](../../ontology/glossary.md#term-fragment) is one measured physical range box. [IME](../../ontology/glossary.md#term-ime) owns provisional composition until commitment or cancellation.
