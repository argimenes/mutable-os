# Concertina I · Proposed Editor algorithms

[Design decisions D1–D4](design.md) · [Non-mutation and ownership](commission.smp#M3) · [ConcertinaI](presentation.stx#ConcertinaI) · [Witnesses](qualification.md)

The [Document Editor](../../semanticon/editor/presentation.stx#DocumentEditor) owns one temporary presentation per Edition occurrence. Scry owns its query. M1–M3 govern the outcome. Names below describe proposed extension operations unless linked to existing code.

## A · Borrow one exact result

[Capture](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-context.mts#L284-L305) retains the invoking Text surface, revision and directed selection even when the query receives focus. [Lookup](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/application/input.ts#L267-L313) publishes a structured clone and the provider's cancellation signal. Object identity across that clone would fail. [Source evidence](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-context.mts#L319-L331) may be absent at a caret.

~~~algorithmica
Edition → publish existing passage-selection@1 through editionCapabilities
  propose optional PassageCapture.concertina = { captureKey, open(batch, report) }
  attach only when the private Edition presenter can own the invoking pane
  participating Edition with an unsupported layout → explain scope on invocation
  captureKey = fresh opaque identity local to this capture, including a caret
  open → refusal or { step(−1 | +1), close(), signal }
  report → phase, current ordinal, eligible total, excluded count, reason
  private closure holds Edition occurrence O, source Text S, Document owner and epoch,
    revision r, surface lifetime and capture lifetime. Never export a lease, DOM or writer.
  absent on non-participating publishers → retain existing instrument unchanged

Scry → on each new search first clear the prior Concertina offer and release its session
  keep existing lookup, choices, selected passages and linking independent
  on successful current literal publication only, outside candidate mode
    bind delivered tuples to this captureKey and this live result signal Q
    keep one reference to the published data in this mount, no second search
    batch = (captureKey, Q, read-only Block-local intervals from that publication)
    pair the key before lookup and Q on delivery. Never retag an old result.
    the ordinal is display only. Keep no result or callback across capture renewal.
  pending, empty, failed, replaced, @, / or candidate lookup → no usable offer
  explicit Concertina press → call open once for that exact offer
  never derive a batch from selected wording, result labels, saved rows or ordinal

open → check captureKey by identity, Q, borrower, installation, current source publication,
       live lease, epoch, r, O, connected invoking S and continued pane selection
  require supported principal source, no composition or ongoing native drag,
    no cross-Block selection or competing reading session
  input focus may be in Scry. Never require a still-focused editable DOM selection.
  attach lifetime and revision guards before deferred work. Repeat on each continuation.
  stale or unavailable → withdraw, report and leave full reading intact
  ready → claim only O's slot. On refusal or failure release only this attempt.
    A late close checks session identity before clearing that slot.
~~~

The producer establishes literal truth. The Editor admits bounded presentation of current ranges only. This carries no power to prove a quotation or perform an edit. The optional method extends [the existing Edition port](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-ports.mts#L134-L160) under [its scoped borrow](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-context.mts#L578-L630). Its state must live outside the per-borrow copy. No new global service.

## B · Derive the surviving Page

[Ownership and membership](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/ink-repertoire.mts#L128-L179) · [selected Tab and Page](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/ink-repertoire-html.mts#L20-L98) · [Container](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/container-html.ts#L35-L57) · [root residency](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/views.ts#L908-L932)

~~~algorithmica
scope(O,S) → ascend lease.parent on content edges from core/text through simple Containers
  require nearest ink/page, itself a Document content child or under the selected
    Tab of a root Tab row. Verify every live owner and actual mounted path.
  direct Document Text, no Page, hidden Tab, secondary role, peer ambiguity → unavailable
  never select the first search hit as scope or infer a Page from screen coordinates

derive(Page,batch) → one ordered walk from Page.content, never from Document root
  retain Page shell, ancestors and other Page roles unchanged
  enter only simple Container.content in authored order and ordinary core/text leaves
  other shapes → opaque visible boundary, keep enclosing path, do not descend
  pair eligible refs to unique live hosts in this occurrence. Missing or ambiguous
    supported host → full view. Never remount by a naked Block ID.
  group candidate intervals by Block, discard and count outside or opaque results
  for each participating leaf in authored order
    require current owner, exact Text and path, integer 0 ≤ start < end ≤ editor.length
    malformed in-scope interval or stale batch → reject whole request
    key = (O, epoch, r, Q, Block, start, end)
    coalesce identical keys only, sort by start then end, preserve distinct equal wording
    keep the leaf and its ancestors when any key survives
  no eligible keys → report empty scope, install nothing
  reduce bottom up, mark a subtree foldable only if all its contents are eligible
    ordinary reading material and no target or protected boundary occurs within it
  emit maximal unmatched child roots. Coalesce adjacent folded siblings under
    the same parent into one cue. Never fold the root, Tab controls or Page itself.
  return ordered keys, per-Text representative initially first, fold groups and leases
~~~

Use [registered wrapper creation and release](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/views.ts#L618-L627) with the existing [Edition view composition](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition.mts#L405-L413). The currently unused mountedBlock callback can associate an eligible host weakly with its ref and occurrence, deleting on release. Start from the invoking surface's own host chain, then pair direct role wrappers to their native children within this Page only. Require the exact [surface peer and inspection](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition.mts#L431-L462). Ignore nested borrowed mounts. Never use a document-wide selector. No second logical tree maintained during editing.

## C · Show the real passage

[Shared fragments](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/text-view.ts#L61-L86) · [demand lifecycle](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/segment-presentation.ts#L590-L644) · [coordinate cache](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/occurrence-geometry.ts#L27-L41) · [frame order](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/frame-coordinator.ts#L12-L14)

~~~algorithmica
prepare → preserve original ordinary scroll position and invocation for E
  for each matching Text requestFragments on its inspection.frame for one representative
  request only the active interval within that Text, even when there are many matches
  read exact results in Measure after installation, never use a pending or stale image
  pending → leave natural Text visible and Full view enabled. On the existing
    installation callback enqueue Measure again, bound to this representative.
  unavailable or no usable boxes → keep whole Text and report unplaced excerpt
  vertical writing or incompatible geometry → full native Text, no inferred crop

measure → union all physical fragments of this exact interval, including bidi runs
  use projectViewportBoxes in this Measure to map local SVG boxes to viewport CSS pixels
  express top and bottom in the full passage's local scroll coordinates, accounting
    for the clip host's content origin, current scroll and scale. Never mix units.
  H = natural laid-out content extent at unchanged inline width
  c = proposed two computed line heights on each side, local CSS pixels
  h = min(H, bottom − top + 2c)
  y = clamp(top − c, 0, H − h)
  H ≤ h or no meaningful saving of at least one line → natural Block, no crop
  otherwise → show [y,y+h), always including the complete matched band

paint → recheck live generation, commit only changed folds, clips, cues and active preview
  hide emitted child wrappers from layout and keyboard traversal with an owned
    presentation attribute. Do not remove, reparent or overwrite authored visibility.
  mark the run boundary on its surviving neighbour or parent, outside editable text
  add edge ellipses only where y > 0 or y+h < H. Keep cues out of the clip measurement.
  in stock Flint constrain the existing outer Text section around the intact passage
    with hidden overflow and local scrollTop y. Preserve inline width and full inner height.
    flow and SVG scroll together. Never constrain the measurement container itself.
  leave natural layout when outside tools, sizing or width cannot be isolated
  invalidate on native font, wrap, resize, scale or projection changes
    release stale crop, coalesce changed demands in the shared frame, compare geometry
    ignore self-produced height-only notifications that leave inner layout unchanged
  allow ordinary viewport row measurement. Never change virtual children or gap spacers.
~~~

Two lines adapt the historical visual target to the reader's typography. This is a provisional choice. The [native section](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/text-view.ts#L272-L287) and [annotation container](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/text-view.ts#L403-L424) are different elements. A fold cue must occupy its own non-editable presentation space without impersonating a registered child or changing reconciliation order. Prefer a generated label on the surviving presentation boundary with the count also announced in Scry. Hidden wrappers leave focus and accessibility traversal together.

## D · Navigate without changing the selection

~~~algorithmica
enter → start at first eligible key, retain keyboard focus on instrument controls
step(direction) → require current session, choose predecessor or successor in B
  no wrap or implicit move across Pages. Disable endpoints.
  movement is explicit. A failed placement must leave Full view operable.
  update only destination Text's demand when its representative changes
  keep other representatives. Reject callbacks for superseded requests.
  replace only this session's temporary preview for the active interval
  after paint, measure current exact projected band again in the next eligible frame
    if outside the invoking pane's visible area, scroll that pane minimally to reveal it
    if larger than available space, align its beginning and allow ordinary reading
    pending or unavailable → no guessed coordinate, show full Text and report limitation
  publish ordinal and total only for the current key. Never focus a hidden source.
reveal → Full view releases all folds and crops in one action
~~~

Use [TextSurface.preview](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/text-view.ts#L502-L527) with its own cleanup, the native facility used by [Scry](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-context.mts#L421-L445). No parallel highlight renderer. Retain Scry's ordinary selected set, suppress only its own competing preview while active, then resume it only if still valid. Navigation does not issue a saved-source request, select passages for Link or change the caret.

## E · Restore and withdraw

~~~algorithmica
explicit Full view or toggle off → release, preserve Scry focus and unchanged query
  restore the ordinary reading offset, subject to live layout bounds
first Escape in Concertina outside IME → same release. Subsequent Escape → stock Scry
  restore directed selection only through the surviving original capture at r
press on a compressed passage → consume this reading gesture, restore Full view
  before any caret placement, announce readiness. Next gesture uses native hit testing.
keyboard return to source, edit command, selection action or external navigation
  release before native targeting. Never deliver an edit to a hidden old selection.
  guard entry at the owning pane and ordinary Flint invocation routes. A change
    of Scry control focus alone is not departure. Preserve normal composition starts.
  if a target cannot be proved after release, require fresh targeting
  leave ordinary Save, Undo/Redo, unrelated commands and peer authority intact
new query or Scry action, source or instrument withdrawal, Tab switch, Page departure,
  occurrence loss, owner revision, mount loss or lost visibility → release immediately
  preserve incoming focus and navigation. No stale selection or scroll replay.
  ordinary independent edit → no recomputation. New results require fresh capture.
release once → mark ended before callbacks, cancel queued work and listeners, remove
  owned preview, demands and cue contributions, restore owned style and scroll changes
  only on surviving original hosts, leave other owners untouched. Clear pane slot.
  same path on partial failure, no delayed reopening after Undo or remount
  cancel any queued offset or focus return on intervening input, withdrawal or revision
~~~

Flint must withdraw before ordinary selection/input routing, including programmatic reveal and [pane selection](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/mutable/providers/flint-panes.mts#L44-L55). Offer a keyboard **Return to text** that releases then uses [capture.restore](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-context.mts#L446-L456) only while eligible. Keep composition undisturbed. Avoid global input interception or changing Document edit permissions. Use the existing pane scroller and visibility of the mounted Page. Partial scroll overlap keeps the session. Complete departure or explicit navigation out of scope ends it without choosing a successor. [Workspace capture](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/mutable/providers/flint-tabs.mts#L468-L475) must use the ordinary pre-compression offset during the session, including deferred restoration. No Concertina field, automatic Save, index request, dirty transition or history unit.

## Work and residency

~~~algorithmica
existing literal lookup → one logical Document traversal per normal Scry literal request
  including full participating Text reads. Do not invoke find again on toggle or step.
activation → O(results + eligible Page branches + Σ local hit sorts), one Page walk
  one demand per matched Text, one current preview. Store paths by parent, not copies.
  use a weak host association at eligible mount or release only. No resident match index.
step → constant neighbour lookup, one destination demand and affected layout only
scroll → native movement, no match derivation. Layout → invalidated measurements only
idle → no Concertina query, geometry, revision subscription or typing work
live edit → one invalidation, release proportional to installed effects once
  no repeated Page derivation, whole-Document snapshot or Cabinet walk
transport, durable projection, writer effects → zero additional
~~~

The [existing literal search](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-context.mts#L391-L409) can already be expensive. This proposal adds no search pass and makes no performance claim about that existing work. Full comparisons belong to qualification boundaries only.

## Glossary

[Occurrence](../../ontology/glossary.md#term-occurrence) means a single mounted Edition or Text. [Revision](../../ontology/glossary.md#term-revision) is the captured owner's version. [Gaps](../../ontology/glossary.md#term-text-gap) are Unicode scalar boundaries from that Block's start, end exclusive. A [fragment](../../ontology/glossary.md#term-fragment) is one measured physical range box. [IME](../../ontology/glossary.md#term-ime) owns provisional composition until commitment or cancellation.
