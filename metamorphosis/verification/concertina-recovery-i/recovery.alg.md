# Concertina I · Proposed Editor algorithms

[Design decisions D1–D4](design.md) · [Non-mutation and ownership](commission.smp#M3) · [ConcertinaI](presentation.stx#ConcertinaI) · [Witnesses](qualification.md)

The [Document Editor](../../semanticon/editor/presentation.stx#DocumentEditor) owns one temporary presentation per Edition occurrence. The [amendment](design-revision-i.smp#M1) replaces Design I’s Scry producer. Operations below are proposed unless linked to existing code.

## A · Borrow one live Entity focus

[Installed port](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-ports.mts#L26-L33) · [scoped borrow](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-context.mts#L577-L628) · [projection](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-mentions.mjs#L155-L224) · [identity](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/media/knowledge-reference.mjs#L30-L58) · [owner subscription](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/sdk/editing.ts#L239-L248)

~~~algorithmica
Flint → discover Entity List, launch a nonpersistent Window for this publication
  require editionPorts.mentions, read it once. Tie work to Window and sourceSignal.
  immediately borrow optional MentionSource.concertina(signal, report) → reader or refusal
    Edition binds private occurrence O, owner, epoch, publishing generation, borrower
    pin the actual last focused native Text S and its directed scalar gaps before async work
    reject fallback first surface, borrowed placement, ambiguity, composition, drag,
      missing or cross-Block selection. Verify selected pane and mounted Page path in B.
    retain invocation revision r and surface lifetime. No lease, DOM or writer crosses.
    reader = { offer(key), activate(offer), step(−1 | +1), full(), returnToText(), signal }
    report = phase, active row token, ordinal, eligible and excluded counts, reason
    absent or refused → list remains usable. Explain why focus is unavailable.

Window → acquire existing graphRead when available, never request reconciliation
  ask the Knowledge reader for referenceCabinet. Use one MentionSource.observe demand
    pass its Cabinet on success. On conflict or unavailability observe in established
    publisher scope without the conflicting reader. Never reinterpret a lexical key.
  initialise from groups. Subsequently reconcile only changed keys, including rekey.
  for key → Map<Property ID, Segment IDs> in current groups
    show decoded identifier and Document Segment count = sum of array lengths
    batch name reads as in LER. Accept only exact target, current reader, row and request.
    refresh affected names on observed Entity changes. Late responses cannot change focus.
    unresolved, missing, retired or foreign record → identifier and status
    existing qualified Entity key → eligible even without a name
    unqualified, unknown or invalid target → inspection only. Never merge by label.
    hover or keyboard inspection → emphasise with this borrower's symbol, clear on exit
    bind each explicit button to activate(offer) with this row’s reader.offer(key)
  removal → revoke offer, clear own emphasis and discard pending label
  Window close or source withdrawal → abort reader, list demand and owned effects

Edition → mint opaque offer for present qualified group only, under this reader
  bind privately to O, borrower, key, current group and generation. In this borrow's
    observe wrapper revoke affected offers BEFORE forwarding changed keys to the list.
    End active focus if affected, even on in-place change or same-key replacement.
    No eager projection before Cabinet resolution, second index or per-row observer.
  observation loss → revoke its offers and release. Guard late claims and labels.
  subscribeOwner('revision') and lifetime guards → invalidate reader and release
    even if an offset rebase leaves membership identical. Keep ordinary live list demand
    while source survives. Require fresh invocation after revision or Page departure.
  activate(offer) → reject foreign, revoked or expired offer before touching O's active slot
    require live borrower, publisher, epoch and r, original S and bookmark,
      selected pane and current Page, no drag or composition. Permit Window focus.
    same active offer → Full view. Competing borrower on O → refuse.
    different valid offer of this reader → end old generation before new effects,
      carry forward original ordinary offset and invocation. Cancel old return work.
    read only this exact group from current projection
    for each (property P, segment H) in group
      hit = lease.semantics.segment(H)
      require hit.header.id = P, hit.segment.id = H, ordinary nominated Entity type,
        entityReferenceKey(current property value, projection.cabinet) = selected key
      missing, changed or inconsistent → reject activation and restore ordinary view
      point → count excluded. For range supply Block, start, end and identity (P,H)
    call private Editor B with identified intervals and fresh generation G
    recheck before claim, each deferred effect, step, report and partial cleanup
    only current G may clear its slot. Empty or failed replacement leaves Full view.
~~~

[Rows](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-context.mts#L145-L173) read excerpts and can walk the logical Document for ordering. They omit anchors. Use [native handles](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-mentions.mjs#L30-L82) directly. Never call rows, navigate, literal lookup or saved-source discovery to derive or step. [LER’s reader fallback](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/mutable/ler.mjs#L380-L399) and [independent emphasis](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/mutable/ler.mjs#L238-L248) remain separate. A owns referent policy. B–E require only current identified ranges and cancellation.

## B · Derive the surviving Page

[Ownership and membership](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/ink-repertoire.mts#L128-L179) · [selected Tab and Page](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/ink-repertoire-html.mts#L20-L98) · [Container](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/container-html.ts#L35-L57) · [root residency](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/views.ts#L908-L932)

~~~algorithmica
scope(O,S) → ascend lease.parent on content edges from core/text through simple Containers
  require nearest ink/page, itself a Document content child or under the selected
    Tab of a root Tab row. Verify every live owner and actual mounted path.
  direct Document Text, no Page, hidden Tab, secondary role, peer ambiguity → unavailable
  never select the first reference as scope or infer a Page from screen coordinates

derive(Page,identified intervals) → one ordered walk from Page.content, never from Document root
  retain Page shell, ancestors and other Page roles unchanged
  enter only simple Container.content in authored order and ordinary core/text leaves
  other shapes → opaque visible boundary, keep enclosing path, do not descend
  pair eligible refs to unique live hosts in this occurrence. Missing or ambiguous
    supported host → full view. Never remount by a naked Block ID.
  group candidate intervals by Block, discard and count outside or opaque results
  for each participating leaf in authored order
    require current owner, exact Text and path, integer 0 ≤ start < end ≤ editor.length
    malformed in-scope interval or stale generation → reject whole request
    key = (O, epoch, r, G, P, H). Retain (Block, start, end) as that key's anchor.
    collapse only a repeated identical identity with identical anchor, reject conflicts
    sort by start, end, then P and H as stable local ties at r
    distinct keys sharing one band, wording or exact range each get an ordinal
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
  let the viewport measure under R1 below. Never edit virtual children or gap spacers.
~~~

Two lines adapt the historical visual target to the reader's typography. This is a provisional choice. The [native section](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/text-view.ts#L272-L287) and [annotation container](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/text-view.ts#L403-L424) are different elements. A fold cue must occupy its own non-editable presentation space without impersonating a registered child or changing reconciliation order. Prefer a generated label on the surviving presentation boundary with the count also announced in the Entity List. Hidden wrappers leave focus and accessibility traversal together.

### R1 · Preserve one root row’s ordinary extent

[Current cache and measurements](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/block-viewport.ts#L137-L165) · [gaps](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/block-viewport.ts#L213-L272) · [retirement](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/block-viewport.ts#L280-L291) · [Measure and Layout](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/block-viewport.ts#L336-L400) · [topology and pin](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/block-viewport.ts#L419-L451)

**Proposed shared HTML change, separate approval required.** Add one scoped operation `BlockViewport.beginTransientExtent(rootChild, onLoss)` returning refusal or an idempotent release. The viewport owns the single temporary record. No API to supply heights, change children or claim input pins.

~~~algorithmica
before first fold → resolve exact mounted root child K of O (Page or containing Tab row)
  require active viewport, current wrapper W and free slot. Otherwise leave Full view.
  first obtain a positive ordinary measurement for W in current flow. If pending,
    keep Full view until normal Measure accepts it, rechecking the request before paint.
  retain (K,W,token,onLoss). Keep heights[K] as last ordinary estimate.
  invalidate prior reading, obsolete Layout offers and pending sample for K
  bump geometryRevision and schedule demand. Preserve unrelated samples and pins.
  on every transition invalidate queued Layout by token as well as geometryRevision
    so an earlier Layout cannot reinstate a superseded reading anchor.

during projection → normal ResizeObserver and Measure, same positive border-box units
  bind pending sample to W and token. Only current token and wrapper may apply.
  use temporary height for extents.measure(index(K), height) and current demand
  never publish it to heights. Keep row in normal flow, normal visibility and demand.
  switch Entity in place → retain this row claim across replacement, change G,
    discard superseded pending sample and remeasure. Failure releases the claim.

release → revoke token once, remove projection before next ordinary observation
  discard K's pending sample and temporary height. Invalidate old reading and Layout.
  if K still belongs to this role → restore just its prefix contribution from
    heights[K] or existing estimatedHeight. This is provisional, never proof of fit.
  W still mounted → restart observation of W after clearing styles, schedule demand
    accept only fresh positive in-flow border-box sample for this ordinary mount
    through normal Measure → heights and prefix correction, even if size repeats
    hidden or zero-sized → wait for ordinary observation. Never install zero.
  W gone → ordinary estimate until normal remount and fresh measurement

loss → before excluding K from wanted, revoke and notify Edition synchronously
  restore contribution before placeGap computes an absent run. Reconcile demand again.
  before setChildren rebuild, retirement or close → same invalidation, no re-entry
    drop removed keys normally. Closed viewport schedules nothing.
  reject late deliveries by wrapper and token. End observation at each boundary
    with unobserve, then observe surviving W afresh. Do not reuse queued samples.
  no callback may reapply a crop, overwrite a new mount or restore departed input
~~~

Ordinary scroll return uses current in-flow limits after cleanup in E. A cached height cannot certify those limits. The input bookmark may keep a departed Page resident, so visibility loss also ends the session independently of retirement. A nonvirtual host needs only ordinary reflow.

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

Use [TextSurface.preview](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/text-view.ts#L502-L527) with independent cleanup. Preserve ordinary hover emphasis. Movement changes only the active preview and reading position. Coincident anchors advance the ordinal even if the geometry stays unchanged.

## E · Restore and withdraw

~~~algorithmica
Full view, same-row toggle or first Escape outside IME → release to that row's button
  preserve Window inspection. Next Escape dismisses the Window.
fresh activation during pending return → cancel old return, inherit ordinary offset
Return to text → release, then restore original S via S.restore(anchor,head,true)
  only at unchanged owner, epoch, r, invocation, pane, mount and directed bookmark
  missing eligibility → remain in Full view and request a fresh target
Window close → release, honour host dismissal. Never force focus on withdrawal.

first primary press within compressed reading Text → intercept locally before selection
  cancel native targeting and consume that pointer sequence including its click
  clear the guard on completion, cancellation or a new independent press
  release to Full view and announce “Click again to place the caret”
  never replay coordinates, move a caret or send writer input from that gesture
  fresh click → normal hit testing against restored Text. Cancel deferred returns first.
  next keystroke and Undo → ordinary input and history for that exact Text

keyboard entry into source, edit command, external selection or navigation
  release before native targeting. Never deliver an edit to a hidden selection.
  preserve composition, Save, Undo/Redo, ordinary peer input and incoming focus
  invalidate original bookmark on new targeting. Require fresh invocation for focus.
  if the target cannot be proved require fresh targeting. No change to permissions.
Page leaves pane completely, Tab or pane change, loss of mount, owner revision,
  affected membership change, borrower or installation loss → immediate withdrawal
  partial scroll overlap retains scope. Never follow a new Page or rerun derivation.
  preserve destination scroll and focus on departure. Never revive via Undo or remount.

release once → mark G ended first, cancel its frames, demands, preview and listeners
  remove only owned cues and styles, restore clip offsets on original surviving hosts
  release R1 unless transferring same-row ownership. Clear only this session's slot.
  on voluntary return within surviving scope → after natural reflow measure live pane
    bounds in Measure, restore original ordinary scrollTop clamped in Layout
    require same release token, scope, r, live visible row and no intervening input
    cancel pending scroll and focus on replacement, withdrawal, navigation or new input
  use identical cleanup on partial installation failure. No automatic resumption.
~~~

Flint withdraws before [pane selection](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/mutable/providers/flint-panes.mts#L44-L55) or programmatic reveal. Use [the actual focused surface](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition.mts#L454-L460) and [directed selection](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/html/text-view.ts#L131-L144). [Workspace capture](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/mutable/providers/flint-tabs.mts#L468-L475) reads the ordinary pre-compression offset during projection and pending restoration. Respect subsequent deliberate navigation. No Concertina field, automatic Save, index request, dirty transition or history unit.

## Work and residency

~~~algorithmica
Window → share existing demand. First observer may enumerate logical Text, parents and
  reference headers. Last demand releases observers. Native topology changes retain
  their existing reconciliation. No additional index or Document copy.
  initialise rows from groups once, update counts for affected groups only
  existing Cabinet scope and batched name reads on demand. No per-step transport.
activation or switch → O(chosen Segments + eligible Page branches + Σ local hit sorts)
  one Page walk, one demand per matched Text, one active preview, paths by parent
  weak host association at mount and release. No resident match index.
step → constant neighbour lookup, one destination demand and affected layout only
scroll → native demand, no match derivation. Layout → invalidated measurements only
R1 → one extra temporary row record, logarithmic extent updates in existing directory
idle without reader → no Concertina geometry, revision subscription or typing work
live edit → one invalidation, release proportional to installed effects once
  no repeated Page derivation, whole-Document snapshot or Cabinet walk
  no name lookup or inventory refresh from offset rebasing or unrelated typing
transport for folding, durable projection, writer effects → zero additional
~~~

[Existing demand costs](https://github.com/argimenes/mutable-os/blob/842e69a0336e371a95e02b67ced0df6b494ee11d/metamorphosis/chrysalis-i/extensions/edition-mentions.mjs#L98-L183) include first observation and structural change. Full comparisons belong to qualification boundaries only.

## Glossary

[Property](../../ontology/glossary.md#term-property) is the native annotation. A [Segment](../../ontology/glossary.md#term-segment) is one identified extent. [Occurrence](../../ontology/glossary.md#term-occurrence) means a single mounted Edition or Text. [Revision](../../ontology/glossary.md#term-revision) is the captured owner's version. [Gaps](../../ontology/glossary.md#term-text-gap) are Unicode scalar boundaries from that Block's start, end exclusive. A [fragment](../../ontology/glossary.md#term-fragment) is one measured physical range box. [IME](../../ontology/glossary.md#term-ime) owns provisional composition until commitment or cancellation.
