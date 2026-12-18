# Algorithmica · Inline Scry

Status: proposed implementation design, paused for exploration before Human Approval II (SEMANTICON-I-002), grounded in approved IS-01–08 and the decisions in [intent](intent.md). New symbol and signature names denote proposed contracts. ET-01–03 in the [Ephemeral Text Stream contract](../../editor/ephemeral-text-stream/contract.xml) govern marker effects.

## Entry and source nomination

~~~algorithmica
on FreshEligibleAuthorialOpener(pair, occurrence, directedSelection):
  kind = { "[[" → ReplaceAndLink, "((" → PreserveAndLink }[pair]
  source =
    directedSelection                       if nonempty
    word-like run from caret to word end    if caret at start or inside word
    empty range at caret                    otherwise

  session = AdmitInlineMode(occurrence, kind, source)
  if admitted:
    session.effect = EphemeralEffect(
      opening run(pair) at source.start, before source,
      closing run(matching(pair)) at source.end, after source)
    session.ACMSU = Word
    session.query = NativeText(source)
    set caret/selection within source under native selection contract
    show compact candidates as query becomes meaningful
~~~

Open-pair admission includes fresh local text ingress, not the mere presence of two characters. ET-Q1/2 and IS-Q1 address exact capture, pending first marker and geometry; the original directed selection must not be destructively replaced just to recognise the opener.

## Input and retrieval — relational expression

~~~algorithmica
Eligible(inputClaim, event) iff
    Registered(inputClaim, owning Gateway)
  ∧ Active(session.frame, actual channel context)
  ∧ Current(session.capture)
  ∧ Applies(inputClaim, event, current presentation selection)
  // declared ACM claims apply in eligible originating Block/main Drawer; see IS-13–18

Up / Down        → navigate and nominate the reached eligible candidate
Ctrl+1 .. Ctrl+9 → nominate corresponding current row
Ctrl+0           → nominate tenth row
Ctrl+Left / Right → previous / next eligible page
Ctrl+Shift+8     → toggle case-sensitive lookup; reset page
Enter            → COMPLETE_OR_CREATE (II; I/V historical selection-only)
Command+Enter    → CREATE_AND_LINK(query) (II; explicit even with matches)
Shift+Left / Right         → MOVE_RECB(Backward / Forward)
Command+Shift+Left / Right → MOVE_LECB(Backward / Forward)
Tab              → TOGGLE_ACMSU
Escape           → retire interaction; preserve Main Stream
Ongoing native typing → native edit; renew capture only on proven local receipt

Candidates(query, casePolicy, filters, cursor)
    = cabinet search owner's eligible page
    // evaluate match and case before count/order/page
    // deliver only latest eligible intent; nominate first row, or none
~~~

A matching closer takes its own native text-intent route below. Any key not admitted by an active claim follows ordinary input, including bare numbers. Focus/IME/selection precedence and the single-provider registration contract remain applicable. Physical shortcut policy is specified below. Existing [input arbitration](../../../semantica/revisions/contextual-claim-arbitration.xml) applies.

Reconciliation: the present edition adapter refuses modified keys before scoped dispatch. The requested chords therefore remain semantic input interests awaiting an admitted physical route. Its registered provider and scoped activation machinery can be reused. The documentary drawer highlights the nominated row; explicit Selection remains separate from nomination. `InlineCandidateRead` is a proposed correspondence to the existing canonical reader, whose page limit already permits ten rows; case-sensitive matching changes its owner predicate. The current catalogue has no `InlineDrawer`, `InlineCandidate` or other `Inline*` roles, and no root permission for the proposed Drawer. Its registered `FilterInput`, `StatusRegion` and `CommandButton` signatures and `KnowledgeCommitObservation` adapter are reused in the specimen. [Catalogue](../../../chrysalis-i/experiments/semantex-i/catalogue.json#L7) · [Drawer correspondence](presentation.stx) · [Source findings](intent.md)

## Completion — Iian's injection translated

~~~algorithmica
procedure INJECT-ENTITY-REFERENCE(e: EntityJson, session)
  require explicit authorial Selection of current eligible nomination (IS-19)
  entity = admitted detached nominee e // II: IS-25; I historical exact-read path below
  require current eligible Selection, qualified identity and admitted native source

  if session.kind == ReplaceAndLink and session.source.empty:
    result = NativeOwner.AtomicInsertAndAnnotate(
        session.source, entity.Name, EntityReference(entity.qualifiedIdentity))
  else if session.kind == ReplaceAndLink:
    result =
      NativeOwner.AtomicReplaceAndAnnotate(
        session.source, entity.Name, EntityReference(entity.qualifiedIdentity))
  else:
    require session.source.nonempty
    result =
      NativeOwner.Annotate(session.source, EntityReference(entity.qualifiedIdentity))

  if result.confirmed:
    Retire(session.effect, session.frame, session.presentation)
    return native authorial result
  else:
    retain eligible correction/recovery; never write a partial effect
~~~

The qualified Entity identity includes the governing Cabinet, not just an unscoped GUID. If preferred name equals source text, preserve existing Cells and ranges where the ordinary annotation-only path suffices. Use the displayed name Selected by the author (IS-25); no unconditional fresh referent retrieval in II. Empty square insertion uses the separately admitted insert-and-annotate variant in [ET-D3](../../editor/ephemeral-text-stream/behaviour.alg.md#consumer-migration-and-empty-point-completion).

~~~algorithmica
on TypedMatchingCloserAtBoundary(session, complete physical pair):
  // independent of Entity nomination
  result = NativeOwner.AtomicInsertDelimiters(
      leftGap(session.source), session.opening,
      rightGap(session.source), session.closing)
  if result.confirmed:
    Retire(session.effect, session.frame, session.presentation)
    return literal text, no Mention

on Escape(session):
  resolve physically pending punctuation under the eligible source policy
  Retire(session.effect, session.frame, session.presentation)
  return preserved authored phrase

on Save(Document):
  resolve physically pending input for this Document before capture, or retain recovery
  persist canonical native state by existing Save contract
  // no implicit link; generated markers are not serialized
~~~

AtomicInsertDelimiters denotes the desired native effect, **not** a known API. It must not replace the interior wording or incidentally discard annotations. Partial closer handling follows the admitted pending-input algorithm below. A refusal must not pretend to have committed.

The proposed name stands for the owner gap identified in ET-Q3. At coincident native gaps ordinary insertion suffices for literal punctuation. Distinct gaps use the proposed paired native admission and History representation in ET-D2. Existing marks apply their accepted endpoint policies, including punctuation at an inclusion seam. [ET-Q3](../../editor/ephemeral-text-stream/intent.md)

## Creation, temporal separation (approved compact affordance, IS-07)

~~~algorithmica
CreateRequested → AwaitGraphReceipt → ConfirmedEntity
ConfirmedEntity ∧ EligibleOriginalSource ∧ ExplicitLinkAuthority
  → ANNOTATE_ORIGINAL_SOURCE(receipt.qualifiedTarget) // II preserves wording; no reread
ConfirmedEntity ∧ SourceWithdrawn
  → independent receipt, fresh explicit Link only

RetireInlineMode ⇏ RetireDocumentEditor
HelperMayRetire ⇔ InteractionRetired ∧ AcceptedReceiptSettled
UndoDocumentLink ⇏ DeleteCreatedEntity
~~~

Use the pre-existing uncertain-mutation continuity/receipt ledger and narrow admitted caller grant. The shared helper design below specifies the publication and lifetime.

## Occurrence admission, pending input and freshness

PROPOSE [IS-D1] Deploy one Inline provider through the existing edition installation. Stock Flint lends a checked source through its actual mounted authoring edition; other Document Applications may opt into the same publisher contract. The generic gateway admits a single optional registered text-intent participant per source edition scope, invoked only for eligible fresh text ingress or a live claimed mode. Its installation attaches no per-Block instrument controller or global input listener. Use [beforeinput](../../../chrysalis-i/html/gateway.ts#L257) after target-range/selection conversion and before constructing the native replacement. Only trusted fresh authorial insertText with exactly one matching punctuation scalar, outside provisional composition and from the actual editing surface, may start or continue a pair. Paste, drop, replacement suggestions, programmatic mutation, composition commits, Undo and Redo never start recognition. Existing IME commits can renew an already admitted phrase through their exact local receipt. The participant returns delegate, reserve one physical symbol, or accept an exact explicit input intent. It cannot publish native text. The gateway performs any required ordinary native dispatch and returns its actual receipt to the participant; preserve the current synchronous selection restoration and refusal handling.

The publisher owns an inline session per admitted editing edition, pinned to one mount. At most one active session per edition; separate Documents and editions remain independent. No mode claims keyboard input for a different focus. A source-qualified offer contains the owner reference, load epoch, exact mount lifetime, capture generation, source extent and expected revision, with read/complete capabilities mediated by the publisher lease. Mutable session state contains only the current scalar endpoints, original directed selection for optional focus restoration, effect handle, phase, current query mode and generation, and native receipt identity. It does not retain an Editor port in a detached Graph receiver. Capture source at opener admission, not at delayed helper startup. On explicit opener, collapse caret at the captured ordered right boundary (the empty pair uses the between-markers slot); preserve selected words and retain initial direction as evidence. For an eligible collapsed caret, reuse `segmentLogicalWords` from [cell-runs](../../../chrysalis-i/html/cell-runs.ts) with existing bounded-context policy. If a word boundary cannot be proven from local context, read/segment that one affected Block at explicit invocation, never during ordinary typing. A punctuation or non-word gap wraps an empty source. A position within a word captures from the exact legal caret gap to the word end. No destructive replacement for recognition.

The first matching symbol is physically typed but held as a one-symbol pending intent before native admission, with visible presentation-local evidence at the captured target. This is the only suspended physical packet. A second identical opener at the same live capture consumes it into a generated opener run. A first closer is eligible only with a collapsed caret at the current inner closing seam, matching the active kind; it is likewise pending. A second matching closer at that boundary is the independent literal commit, even if a nomination exists.

~~~algorithmica
PendingSymbol = {
  glyph, kind: awaitingOpener | awaitingCloser,
  exactMount, ownerEpoch, expectedRevision, directedTarget, generation
}

on FreshInput(packet):
  if pending:
    if exact same context and packet completes recognised pair:
      if opener: admit source and effect; consume pending on success
      if closer: submit checked literal completion; consume pending on receipt
    else:
      ResolvePhysicalPending(pending)
      if confirmed: recompute the native target for the next ordinary packet
      if refused: preserve pending recovery; delegate remaining eligible input
  else if eligible fresh opener or eligible matching right-boundary closer:
    if reserveRecoverySlot(): hold one glyph and display pending
    else: delegate ordinary native packet
  else: dispatch ordinary native input

procedure ResolvePhysicalPending(pending)
  if exact source is still eligible:
    native receipt = dispatch ordinary replacement of saved directed target by glyph
    consume evidence only on confirmed native receipt
  else:
    move glyph to detached recovery, retire stale edit capability
~~~

For the first opener, ordinary fallback replaces the actual originally selected source only if still eligible, exactly as the single physically typed symbol would have under native input. For an incomplete closer the target is the recorded collapsed right boundary. The next nonmatching native packet uses the resulting selection/receipt; do not replay a browser target captured before the fallback. If an ordinary mismatch is text, delegate its physical value exactly once. Escape resolves a pending glyph before retiring the complete effect. Backspace first resolves the glyph, then acts as ordinary eligible Backspace so that deletion is explicit. History may coalesce ordinary typing according to native policy; literal pair completion and Mention completion are explicit separate entries. Blur, pointer selection change, tab switch, explicit Save/copy/cut/paste, Undo and composition start resolve pending before the target or composition baseline changes where possible. If the browser has already moved focus, use the still-eligible captured source and revision without stealing focus; if withdrawn, retain the glyph in recovery instead. A failed pair admission preserves both physically typed glyphs (currently pending plus the incoming matching packet) as ordinary literal input if still eligible, or as the exact detached pending string. On admitted opener, if later helper launch fails, retire marker authority and offer recovery of its physically typed opening pair; native phrase edits remain. If literalisation fails after two physical closers, retain both closer glyphs for explicit correction/recovery and keep the eligible opener effect until the user chooses. No silent retransmission or automatic invented punctuation.

Use a lightweight publisher-owned pre-capture hook for manual Save on the selected Document, with the stock [Flint file command](../../../chrysalis-i/mutable/providers/flint-files.mts) calling it before the existing resource save/adopt checkpoint. Other admitted editing Applications must invoke the same publisher hook at their explicit manual Save capture. Do not add a Core save callback or an asynchronous file-writing service. The hook resolves only already physically pending packets in that Document's active editing surfaces, indexed on reservation rather than enumerating Blocks or all tabs; if it cannot resolve a source, place the exact input in recovery and report that outcome. Actual file Save continues through the existing source authority. Full marker runs, candidate nominations and queries never cause Save to link or materialise generated punctuation. No automatic Save and no new durable format. Preserve explicit native Save of otherwise eligible bytes, even if recovery remains outstanding.

PROPOSE [IS-D2] Use a small Desktop-session recovery owner for physical input withdrawal, distinct from the existing Graph receipt ledger. Reserve at most one slot per editing edition before intercepting any first glyph, at most 32 simultaneous reserved/withdrawn slots per Desktop (a proposed safety limit to bound abandoned sessions, not measured tuning). Each slot holds only the at-most-two physically typed glyphs, displayable source label and detached origin identity; it holds no mutable lease, editor, mount or DOM after withdrawal. Successful pair admission transfers its reservation to the live interaction until helper startup settles, or releases the slot immediately after the effect is established when no unresolved physical packet remains. Later closer can reserve another slot. On source retirement with a pending packet, display it in the Desktop notice/recovery affordance with explicit Copy and Discard; a fresh eligible target and deliberate native insertion can also recover it. No silent eviction. If capacity is exhausted, route new punctuation as ordinary native input without invoking. Recovery is memory-resident for the Desktop session, as is the existing Graph recovery ledger; no crash/restart persistence is proposed. Approval of the capacity and session lifetime is requested below. Release reservations when resolved/discarded, and on Desktop shutdown following its ordinary session lifetime.

## Exact source renewal and native confirmation

~~~algorithmica
on BeforeNativeEdit(session, nativeIntent):
  if exact live occurrence, same native Text Block and eligible origin:
    record unique dispatch token, baseRevision, expected target and effect-side intent
    delegate native input // inside or outside captured phrase
  else:
    resolve pending packet; withdraw if actual source eligibility is lost
    delegate ordinary eligible native input

on BeforeNativeHistoryReplay(session, replayIntent):
  resolve separately pending physical packet under IS-P1
  pin actual admitted native History dispatch context, not current caret as old side
  delegate native Undo/Redo // never retire solely because command is replay

on SynchronousAcceptedPublication(session, delta):
  if attributable to that exact local admitted edit/replay and matching baseRevision:
    hold candidate renewal; adapt affected native projection/marker anchors
  else:
    withdraw if source continuity cannot be proven; preserve recovery

on NativeReceipt(session, token, receipt):
  require exact matching accepted publication, receipt revision, live scope
  if no native change: preserve effect and selection normally; return
  anchors = rebase using actual splice(s) and admitted side/replay correspondence
  if !anchors.valid: retire ineligible capture; return
  renew exact owner revision and capture generation
  invalidate previous authorial confirmation authority
  if captured wording changed:
    renew phrase observation
    if follow-source query changed: schedule current query using ordinary policy
    else: preserve independent query; withdraw obsolete source confirmation
  else:
    keep eligible query/page observations; issue no search just for position/revision
  update affected effect geometry
~~~

The local token exists only within the actual native dispatch/replay boundary
(the current `dispatchingHere` route); it is not a globally trusted Delta field
or new persistence. The ordinary user caret, including a selection elsewhere in
the same Text Block, is neither the captured source nor proof of its eligibility.
An accepted unchanged/no-op receipt preserves a valid capture. Withholding or
refusal does not create authorial permission. Establish the exact local History
replay provenance through the actual owner or disclose the gap; not every
received owner revision is an eligible renewal. Do not renew across an unrelated
peer edit, unproven property-only publication, load/mount rebind or A→B→A merely
because wording/gaps match. Independent Graph eligibility and source generations
remain separate. A matching query and still-eligible detached page can survive
a positional rebase, but an old exact authorial command cannot gain new capture
authority; require deliberate fresh confirmation if an outstanding action was
invalidated. Unchanged separate query stays independent of phrase editing and
does not cause redundant search. IS-Q6, IS-11 and IS-12 supersede the prior
caret-bound retirement and Undo/Redo withdrawal draft.

Preserve the existing owned Drawer and occurrence focus/lease boundary; this
decision is for free navigation and editing in the originating Block, not a
blanket claim over other editing surfaces. Link/replace commands remain the
publisher's narrowly checked native writer. See [ET-15–18](../../editor/ephemeral-text-stream/intent.md#iteration-iv--explicit-range-adjustment-and-historical-affinity) and [ET-19/20](../../editor/ephemeral-text-stream/intent.md#iteration-v--independently-adjustable-boundaries)
for replay/affinity, including proven pre-capture exterior placement, overall source intent and applicable per-run evidence.

The historical I and accepted Workstation path uses [confirmScryMention](../../../chrysalis-i/mutable/providers/scry-operations.mts#L43) and [exact semantic admission](../../../chrysalis-i/mutable/semantic-authoring.mjs) for the qualified Entity read; compare current preferred name with the explicitly displayed replacement name as in Phase II. Capture an immutable action containing source generation, nominated Entity identity, observed preferred name and confirmation token before awaiting. If a name changes, show the new value and require new confirmation. Square nonempty calls the existing native combined replacement/annotation, identical wording uses typed annotation-only, empty square calls ET-D3, round nonempty calls the typed Link. Round empty disables confirm. At final admission recheck mount, epoch, revision, source generation, reader lifetime and declared grants after external validators. Use the real native Receipt as the success boundary, then retire effects, query interests and frame. On refusal retain eligible correction; on revoked source or installation fault report meaningful refusal, never claim success. Undo/Redo and manual Save/reopen use existing native History/persistence. Receipt settlement never makes Save implicit. II uses the separately scoped IS-25 direct admitted observation and IS-26 creation receipt below; the checked native publisher and source admission still apply.

## Ephemeral boundary interaction

~~~algorithmica
EntityCompletionVariant =
  Square(open="[[", close="]]", confirmation=ReplaceAndLink)
  | Round(open="((", close="))", confirmation=PreserveAndLink)

// construction uses shared admitted source, effect, input and Entity capabilities
// neither the ephemeral renderer nor native owner needs a Graph repertoire

on EligibleBoundaryDelete(session, direction, caret, origin):
  require session.active and session.owns(origin.ephemeralRun)
  require current occurrence, mode and capture eligibility
  require caret.collapsed
  require (caret is inner opening side and direction == Backward)
       or (caret is inner closing side and direction == Forward)
  settle independently pending physical packet under IS-P1
      // if ineligible, retain for explicit recovery, not a stale write
  retire session.generatedRuns, query/mode/geometry interests
  restore eligible native caret at mapped seam if focus still owned
  return Handled // cancellation itself changes no authored text or History entry
~~~

The generic [Ephemeral Text Stream](../../editor/ephemeral-text-stream/behaviour.alg.md#interaction-at-the-boundary--algorithmica-ii)
supplies ordered region hit/selection mapping and contextual gesture admission.
No native delete is dispatched for the same handled gesture; normal native
phrase deletion and unclaimed outside gestures still use the existing
canonical owner. One traversal skips a full delimiter, not its glyphs.

DECISION(Iian) [IS-Q6] supersedes A and B: ordinary navigation and selection
can move freely in the originating Native Text Block. Retain the independently
anchored mode, and offer contextual gestures only when their target and input
scope are eligible. In particular outside native typing, Delete, Arrow and
selection actions remain ordinary native operations unless a specifically
eligible effect policy claims them. IS-13–17 claim Enter and Shift+horizontal
throughout the eligible originating Block or owned main Drawer, including outside ACMS. Escape and actual inner-seam outward
deletion retain explicit dismissal semantics. No automatic dismissal on
same-gap or strictly-outside movement. See IS-11–13 and the
[Ephemeral Cells III specimen](../../editor/ephemeral-text-stream/specimens/ephemeral-cells-iii/brief.md).

## Scoped physical input

PROPOSE [IS-D3] Extend the existing scoped [OccurrenceKey](../../../chrysalis-i/extensions/edition-ports.mts#L108) with a narrow opt-in physical chord packet (key, code, Ctrl, Meta, Shift, repeat) for advertised Inline gestures, preserving other borrowers. Verify active context, originating Text Block or owned main Drawer, mode/occurrence/capture grant, no defaultPrevented, composing/229/AltGraph/dead key or conflicting Alt/Control/Meta modifiers; nested contexts may own their own gestures. Physical Ctrl differs from Meta, not combined Mod. Recognise Ctrl+Left/Right (no Shift/Meta) for previous/next page, Ctrl+digit 1–9/0 for row nomination, Ctrl+Shift+Digit8 for case, Shift+Left/Right without Meta for RECB and Meta+Shift+Left/Right without Ctrl for LECB. Plain directions Up/Down navigate nomination, Enter Selects current eligible nomination or Create and Links on settled successful zero results (otherwise DN); Meta+Enter forces Create and Link under IS-24. Tab toggles units, Escape dismisses. All plus/equals/minus chord variants withdrawn, including prior Command zoom aliases, Control plus/minus and keypad alternatives; never claim them through ACM. Consume handled and DN exactly once before competing native/shell action. No Enter pass-through/split. Navigation may repeat at bounded cadence; unit/case toggle and Selection do not repeat (consume repeat within their claims). Unclaimed gestures delegate; physical gestures never delivered cannot be claimed. User observed Cmd+= intercepted and Ctrl+Arrow no visible response on Mac Chrome; verify actual delivered Ctrl+Arrow and Meta+Shift+Arrow with pointer equivalents, do not replace host keybindings. No global listener, duplicate registration or cross-context claims.

## Independent ACMS operations · IV

Historical IV mapping: right-only adjustment, Shift+Arrow or Command+=/-,
Control+=/- pagination, no automatic nomination. Superseded by V below.
[IV evidence](../../editor/ephemeral-text-stream/specimens/ephemeral-cells-iv/brief.md)
retains actual provenance.

## Independent ACMS operations · V

~~~algorithmica
ACMS = [LECB, RECB)
ACMSU = Word | Character  // initially Word per activation
DN = HandledWithoutChange

on eligible ACM.Input(chord):
  match chord:
    Shift+Left:            return MOVE_RECB(Backward)
    Shift+Right:           return MOVE_RECB(Forward)
    Command+Shift+Left:    return MOVE_LECB(Backward)
    Command+Shift+Right:   return MOVE_LECB(Forward)
    Control+Left:          return RESULTS_LIST.PreviousPage()
    Control+Right:         return RESULTS_LIST.NextPage()
    Up:                    return RESULTS_LIST.NominatePrevious()
    Down:                  return RESULTS_LIST.NominateNext()
    Control+Digit(1..9,0): return RESULTS_LIST.NominateRow(digit)
    Control+Shift+Digit8:  return TOGGLE_CASE()
    Tab:                   return TOGGLE_ACMSU()
    Enter:                 return SELECT_NOMINATED_ENTITY()
    Escape:                return CANCEL_ACM()
    otherwise:             use admitted claim or native/host authority

MOVE_LECB(direction) = MOVE_BOUNDARY(openingRun, direction)
MOVE_RECB(direction) = MOVE_BOUNDARY(closingRun, direction)

procedure MOVE_BOUNDARY(run, direction):
  contracting = (run == openingRun and direction == Forward)
             or (run == closingRun and direction == Backward)
  if contracting and LECB == RECB: return DN
  unitKind = ACMSU == Character ? LogicalCharacter
             : run == openingRun ? WordStart : WordEnd
  b = StrictNextOrPreviousNativeBoundary(run.gap, direction, unitKind)
  if contracting:
    b = run == openingRun ? min(RECB, b ?? RECB) : max(LECB, b ?? LECB)
  if b absent or b == run.gap or !EligibleNativeGap(b): return DN
  outcome = RelocateRun(effect, run, b, occurrence)
  if outcome != Relocated: return outcome // no native fallthrough
  renew exact ACMS/source intent; invalidate outstanding Selection
  renew only affected boundary intent/correspondence (ET-20)
  if followsSource:
    phrase = ReadNativeRange(LECB, RECB)
    if EffectiveQueryIntent(phrase, filters, casePolicy) differs:
      RESULTS_LIST.WithdrawPageAndNomination()
      request eligible first page
    else:
      recheck applicable current nomination without new query
  else:
    preserve independent query; recheck current page/nomination
  return Handled // native Text, History, caret and selection unchanged

procedure TOGGLE_ACMSU():
  ACMSU = (ACMSU == Word ? Character : Word)
  update unit indicator only; return Handled

procedure TOGGLE_CASE():
  if repeat: return DN
  casePolicy = (casePolicy == folded ? sensitive : folded)
  RESULTS_LIST.WithdrawPageAndNomination()
  request eligible first page // blank query remains no read
  update Aa indicator; return Handled

on RESULTS_LIST.Receive(page):
  if !CurrentEligible(page.intent, page.source, page.reader): discard
  else:
    publish page
    nomination = first eligible row or None
  // no Selection and no authorial write

procedure SELECT_NOMINATED_ENTITY():
  if repeat or !EligibleNomination(currentPage, ACMS): return DN
  action = SELECT(nomination, exact current source, page, variant, preferredName)
  // explicit authorial intent, not a settled success
  return DispatchSelection(action) // V: non-writing sink; Inline Scry I: admitted completion below
  // exact existing reader and native writer remain authoritative
~~~

Word boundaries are strict previous/next within the governing Text Block:
opening uses word starts, closing uses word ends. From an inner word gap
the proper direction can reach that word's start/end; from an exact word
start or end it advances to another eligible boundary. Between words the
captured span includes intervening whitespace. Contract clamps to the other
boundary even when it is not a word boundary. No further word start before
leading whitespace or word end after trailing whitespace means outward DN;
Character includes whitespace and respects native grapheme boundaries.
Use the existing [segmentLogicalWords](../../../chrysalis-i/html/cell-runs.ts)
and native logical position mapping as appropriate, without unnecessary
geometry measurement. No new general segmenter or canonical Cell store.

Both variants use the same operations. ACMS differs from directed native
selection; movement preserves canonical endpoints, direction and applicable
visual sides under [ET-17/19](../../editor/ephemeral-text-stream/intent.md).
Overall source intent fences Selection, while per-run ET-20 correspondence
may preserve an unmoved boundary's applicable historical affiliation.
Do not restore a superseded boundary image. Actual authorial Undo/Redo
remains native. At empty ACMS, continuation is valid; IS-08's square versus
round completion eligibility is unchanged.

Current nonempty page delivery nominates first exactly once. Later deliberate
nomination persists through render/unchanged query (if eligible). A page move
with no continuation is DN, not stale Selection. Withdraw old nomination when
a new page/query/case is pending; no stale delivery may nominate. Explicit
pointer actions and eligible keyboard actions share the operations; the Aa
toggle shows current case policy. V uses only disposable local candidates
and an observable non-writing Selection intent; real Graph search and
native Entity annotation/replace remain deferred.

## Inline Scry I · real existing-Entity Selection

Historical I correspondence, proved at its pinned source; the extra exact
Entity read and no-result DN are superseded for II by IS-24/25. Preserve
source admission, native writer and receipt correspondence.

IS-21–23 are a scoped exploratory application of already adopted Scry II
owner operations, not a second authoring system. Keep native projection
and input mechanics from V. The reader must be an independently admitted
current qualified KnowledgeReader, not a fixture array replacing Cabinet
authority. Use the same Name/Alias literal Contains clause and host-issued
continuations as accepted Scry II, with page size ten. The actual accepted
`KnowledgeQuery.canonical` has field, match, members, after, but no casePolicy;
show folded-only in this specimen unless an already supported owner contract
can be demonstrated. Never filter only the returned page for case-sensitive
matching. IS-D4 and V's fixture sensitivity witness remain intact; neither is
an adopted real Cabinet predicate. Use existing bounded query and exact
reader identity/continuity, not direct SQLite from the component.

~~~algorithmica
on CurrentFollowSourceIntent(query, cursor, frame):
  if blank or ineligible: WithdrawPageAndNomination(); return
  withdraw obsolete request/page/nomination
  page = await admittedReader.search("entities", {
    term: query, limit: 10, candidateDetails: true,
    canonical: {field: NameOrAlias, match: Contains, after: cursor}
  }, cancellableInterest)
  if current query/page generation AND current reader/occurrence:
    AdmitDetachedPage(page)
    NominateFirst() // only if eligible nonempty current page
  // no Graph mutation, no native authoring; use real owner coverage/cursors

on SELECT_NOMINATED_ENTITY():
  if repeat or selectionPending or !EligibleNomination(currentPage, ACMS)
     or ACMS.empty: return DN  // I only, collapsed authoring deferred
  action = CaptureExactSelection(
     lifetime, owner, lease, epoch, occurrence,
     ACMS.nativeScalarGaps, current bounded native wording, revision, sourceIntent,
     currentPage.generation, nomination.identity, nominationGeneration,
     displayedPreferredName, variant)
  reserve one pending action; preserve editor input
  // explicit Selection is not an outcome
  return CompleteExistingEntity(action)

async procedure CompleteExistingEntity(action):
  require stillCurrent(action) and admitted reader, live source
  record = await ResolveAuthoringEntity(
      admittedReader, action.qualifiedEntity, action.signal)
  require exact current qualified target and stillCurrent(action)
  if action.variant == ReplaceAndLink:
    require valid nonempty plain record.name
    if record.name != action.displayedPreferredName:
      update eligible displayed option; withdraw old action
      report "Preferred name changed. Select again."
      return
  require actual exact checked owner source
  // gap conversion comes from the SDK/native source; never DOM text or EC index
  spec = { type: editionProperties.entityReference, value: qualifiedTarget(record) }
  if action.variant == PreserveAndLink or action.wording == record.name:
    receipt = NativeWriteInkRange(action.source, spec) // annotation-only
  else:
    receipt = NativeReplaceAndAnnotate(action.source, record.name, spec)
  require accepted changed installation receipt for this action
  settle actual accepted outcome, even if presentation subsequently withdrew
  retire only action's still-live owned effect and input/presentation interests
  report actual native outcome; focus/selection follows ordinary accepted receipt policy
  // no auto-save, no Graph writer, no new History entry outside native owner
~~~

The operation names in this expression are correspondences, not new API
commands. In accepted source
[confirmScryMention](../../../chrysalis-i/mutable/providers/scry-operations.mts)
wraps a current exact referent read and checks current intent before its
write callback. It does not itself return a native installation receipt.
The publisher's receipt establishes authorial success. For replacement,
[Workstation commitReplacement](../../../chrysalis-i/mutable/providers/scry-workstation.mts)
calls the shared [resolveAuthoringEntity](../../../chrysalis-i/mutable/semantic-authoring.mjs)
once and compares the current name to the approved preview before write.
Do not call both exact-read paths redundantly. For annotation-only,
[writeInkRange](../../../chrysalis-i/mutable/providers/flint-context-menu.mts)
prepares a checked native range and returns the actual
`lease.semantics.dispatch(createProperty,...)` receipt. The same publisher
already uses [lease.semantics.replaceAndAnnotate](../../../chrysalis-i/application/lease.mts)
for one source-qualified replacement + property write. It requires owner
source, epoch, revision, directed scalar gaps and lifetime, and the actual
grant. Keep the exact native source lease/publisher as sole writer. A
qualified reference value is the detached target (Cabinet, family, id),
not a display name, bare GUID, Graph edge or fixture identity.

ACMS is a separately admitted ordered range even when native directed
selection is elsewhere. Capture actual source gaps at the Selection
gesture, not a later caret, not authorial marker text. Keep one exact
source/choice generation through asynchronous current read. Local edit,
actual ACMS relocation, new nomination/page/query, Escape, focus/source
retirement or authority withdrawal invalidates the affected pending action;
an eligible native change may still rebase the effect under IS-11/12.
An A→B→A transition does not restore action authority. Preserve ordinary
typing and native Undo/Redo while eligible. Use scope-specific actual
input/activation policy (eligible same Block/owned Drawer), not an
unrelated focus assumption. No second input consumer or second writer.

PROPOSE [IS-D7] An actual authorial completion publication differs from an
ordinary native splice rebase of a live effect. Pin the one selected
action and accepted local authoring dispatch; keep its completion
settlement distinct from ordinary projection/rebase and unrelated
publications. A matching accepted changed native receipt retires that
same interaction, generated runs, input claims and query interests;
never treat a Graph read, partial effect or unrelated owner revision as
success. A same-wording reference-only Property publication is still
one native authorial completion. Record actual receipt and public owner
effects; do not silently suppress ordinary eligibility withdrawal or
invent scope to accommodate the adapted V projection. If a checked
pre-install refusal leaves the exact source eligible, show refusal,
release pending action and retain effect for correction. Where
source is withdrawn or an installation/acknowledgement is uncertain,
use existing authority/refusal diagnostics, do not repeat a possible
successful command. No new general receipt ledger in this slice.
The native owner dictates annotation endpoint affinities and native
selection/focus outcome at successful authorial completion; the author
has not specified a new post-link caret policy. Preserve independent
effects. After retirement, ordinary History Undo removes the reference
and (square) reverses only its replacement; Redo replays native effects
without restoring ACM. Earlier native typed phrase History remains
ordinary. Test real explicit Save/reopen through existing file owner,
not a fixture serializer or an implicit save at Link. Actual source
mapping and production adoption of IS-D7 are open to Astra's review.

Source-led composition uses the existing [application host](../../../chrysalis-i/desktop/host.mts)
with [Document Gateway](../../../chrysalis-i/mutable/document-gateway.mts),
[resource service](../../../chrysalis-i/mutable/resources.mts) and
[Graph Gateway](../../../chrysalis-i/mutable/graph-gateway.mjs). The host
authenticates this independent experimental participant; the Document
Gateway delivers its stored native lease and the Graph Gateway admits its
reader role. The existing `Resource` lease preserves native edit and
Standoff checks and saves through its actual bound resource client.
The V local receipt observer already borrows the native journal's
experimental content token; the lease requires a narrow experimental
read-only forwarding view of that existing observation for this
composition. No new native writer or production SDK adoption follows.
In the I specimen an exact reference read used `resolveAuthoringEntity` once for both
variants; IS-25 supersedes that read for II. Actual native publication is attributed to the selected dispatch
and receipt before owned effect retirement.

The small experiment should use the real disposable native/Graph owners or
a stock-backed disposable worktree with V's local interaction composed into
a minimal admitted edition. The V standalone file's embedded local arrays
and non-writing intent list are historical evidence, not real authority.
A simple local launch recipe is acceptable; do not insist on standalone
HTML if it prevents actual Cabinet and file authorities. Existing stock
[Scry II browser fixture](../../../chrysalis-i/qualification/scry-recovery-ii/browser.mjs)
already seeds disposable Cabinet/Entity/alias data, native files and
actual host routes, including Save and reopen. Reuse the minimum relevant
seams; no requalification of the entire stock application.

## Inline Scry II · Create and Link with proportionate admission

~~~algorithmica
on ACM.Input(Enter):
  if !eligibleMode or repeat or actionPending or !nonblank(ACMS): return DN
  match currentSearch:
    settled eligible nonempty page with eligible nominee:
        SELECT_EXISTING(nomination)
    settled eligible successful zero total:
        CREATE_AND_LINK(effectiveQuery)
    otherwise: DN

on ACM.Input(Command+Enter):
  if !eligibleMode or repeat or actionPending or !nonblank(ACMS): return DN
  CREATE_AND_LINK(currentEffectiveQuery(ACMS)) // explicit; does not wait for search

procedure SELECT_EXISTING(e: EntityJson):
  action = CaptureExactSelection(e.qualifiedIdentity, e.displayedName,
                                 currentPageIntent, currentNativeSource, variant)
  require current(action), known eligible admitted nominee, exact native source
  // no extra Graph read: IS-25, not an assertion of latest durable Entity state
  if Square and action.wording != action.displayedName:
    receipt = NativeReplaceAndAnnotate(action.source, action.displayedName,
                                        EntityReference(action.qualifiedIdentity))
  else:
    receipt = NativeAnnotate(action.source, EntityReference(action.qualifiedIdentity))
  SETTLE_LINK(action, receipt)

async procedure CREATE_AND_LINK(name):
  require eligibleMode, nonblank native source and valid captured name
  action = ReserveExplicitCreation(currentNativeSource, extentIntent, name)
  creator = admitted creation-only capability for same durable Cabinet
  require current(action), creator admitted, no unresolved shared Cabinet attempt
  request = CaptureImmutableCreationRequest(creator, name, expected: absent)
  state = await ExistingRecoveryOwner.Submit(request, creator)
  match state:
    Confirmed(target):
      if current(action) and exact native source eligible:
        receipt = NativeAnnotate(action.source, EntityReference(target))
        SETTLE_LINK(action, receipt)
        if confirmed changed link: ExistingRecoveryOwner.DismissReceipt(state)
      else: retain confirmed receipt for fresh explicit Link
    Unconfirmed: retain exact operation for existing retry/abandon
    Refused: show brief refusal; retain eligible interaction
  release reserved action when settled; no duplicate logical creation

procedure SETTLE_LINK(action, receipt):
  attribute actual accepted changed native installation to action (IS-D7)
  if confirmed changed:
    retire only action's owned pair, ACM frame and interests
  else:
    preserve recoverable status/source if eligible; never imply link succeeded
~~~

Commands denote semantic effects, not newly mandated API signatures.
Authorities remain separate: ordinary search, creation-only
writer, native authorial lease, independent recovered receipt. Reuse
Scry II's [creation request and recovery](../../../chrysalis-i/mutable/providers/scry-operations.mts),
[creator lifetime](../../../chrysalis-i/mutable/providers/scry-context.mts),
[workstation submission](../../../chrysalis-i/mutable/providers/scry-workstation.mts)
and [Graph creation-only role](../../../chrysalis-i/mutable/graph-gateway.mjs).
No extra read after either an eligible page Selection or confirmed create.
Existing creation owner may require cabinet/participation admission; this
is not referent revalidation. Capture immutable request before possible
submission; if creator acquisition awaits, recheck original action before
dispatch. Once a request is submitted, record its outcome independently
of session withdrawal. Same-operation retry is explicit; no silent retry
or auto-link to a later source. No need to hold a new pending lifecycle
on the ordinary synchronous existing-Entity path solely for a deleted read.
Preserve actual native source and installation checks, and report any genuine
asynchronous admission that remains. No synthetic race framework.
Search coverage/settlement is distinct from proving global absence.
Neither creation nor Link saves automatically. Known target unavailability
may be reported through existing resolution; missing target does not
invalidate native persistence. No general owner policy change based on II
exploration alone.

## Canonical case policy and query cadence

PROPOSE [IS-D4] Add optional `casePolicy: 'folded' | 'sensitive'` to the existing `KnowledgeQuery.canonical` clause. Omission preserves Phase II's folded default. Validate enum and pass it through [Cabinet host](../../../chrysalis-i/host/cabinet-knowledge.mjs#L130) to [canonicalEntityPage](../../../../src/knowledge-sqlite/cardex-query.mjs#L49). For sensitive mode, use a connection-local deterministic scalar NFKC function (case preserving) applied to the original Name and curated/imported Alias values, with bound NFKC-normalised query. For exact use binary equality, for Contains use SQLite `instr(normalizedValue, boundPhrase) > 0` (literal, no LIKE wildcard/case folding). Register the function once on the existing opened Knowledge connection, or first sensitive read if the foundation wrapper owns the registration; no database schema change. Do not modify authored values or folded keys. The same predicate must determine matchingName, returned matching Alias, WHERE, count and later pages in the existing read snapshot. Preserve stable order by folded name key and GUID, which is independent of case eligibility. Include the case policy in cursor signature with the existing connection/revision, field/match/sort/page limit/constraint and phrase. Changing case resets offset/cursor and nomination. Existing folded SQL remains unchanged.

The read can scan candidate Name/Alias values in the Cabinet for case-sensitive Contains or Exact, because the folded index does not establish case-sensitive NFKC equivalence. This is a disclosed owner-side cost, not per-keystroke local work. No new sensitive index or copy of the corpus. Count/page and returned matching forms share the same predicate/snapshot; limit is 10, with existing 220-unit description and one matched Alias. Use existing bounded query validation (1000 UTF-16 units) and detached qualified record/continuation. An empty or blank source has no issued query (not an unfiltered Cabinet request). Following the source requires at most the bounded phrase read when query is eligible; if its UTF-16 extent exceeds the bound, show explicit independent-query entry, clear old results and avoid repeatedly reading a giant phrase. No substring truncation that changes search meaning. Explicit independent query remains editable and has equivalent limit. Native phrase editing or deliberate ACMS adjustment while independent query is active invalidates exact prior Selection and rechecks current page/nomination without a new search for unchanged query unless Graph or query intent actually changed (IS-18/19).

PROPOSE [IS-D5] The controller admits mode defaults Name-or-alias, Contains, folded, order by name, ten results. One latest-intent read per active session, using existing pinned Knowledge transport, cancellation and Graph commit observation. Coalesce changes to eligible query intent following a confirmed local receipt with a proposed 120 ms idle delay (unmeasured interaction choice); immediate page/toggle/explicit query confirmation clears pending delay. A new read aborts obsolete work where supported, older responses drop on generation mismatch, and data changes restart at first page. A slow synchronous SQL execution may not itself be interruptible, so defer any queued newest request until prior dispatch settles and keep at most one pending latest request, never a queue per character. Query work remains off the native event stack. Compare Cabinet growth and Graph read duration before/after; if sensitive-mode scan creates material contention, return evidence for an index or read-scheduling design decision rather than silently amplify work. Candidate rows and page tokens remain bounded; no resident corpus, new persistence, or unrelated editor snapshots.

## Compact helper and creation caller

PROPOSE [IS-D6] Extend the existing `contextualScryKey` definition's private one-use source offer with an inline variant, verified through the publishing Document Application, source publication and origin mount rather than through a context-menu host. Retain the existing definition key and stock Graph creator role admission in [app assembly](../../../chrysalis-i/mutable/app.mjs#L91). The inline source publisher uses the same `editionPorts.passages` capability boundary with a specific checked Inline source contract and exact current extent/receipt methods; no generic creator token is assigned to Flint. Initial marker/capture admission is synchronous in the publisher. Helper startup may be asynchronous; it receives a checked current source from the one-use offer and observes subsequent eligible renewals. Native typing continues immediately, including while the helper starts. Until the startup reservation is released, the same edition delegates a further potential pending symbol as ordinary input rather than accumulating a second unresolved packet. If startup becomes stale, fail it and withdraw/recover its input as above. The helper has no authority to renew native captures from phrase equality.

The new helper branch is presentation-optional, using the publisher's occurrence-anchored compact overlay rather than a separate Workstation Window. The helper owns candidate/controller state, detached Graph read and creation interaction; publisher owns focused text input, geometry, native capture and completion. Place the Drawer beside the closing or current source locus using the existing [placement and frame machinery](../../../chrysalis-i/mutable/providers/scry-window.mts) adapted to this occurrence's clipping pane, viewport CSS pixels and latest measured generation. Reposition only on changed anchor/viewport/drawer dimensions; no independently measured scalar range. If no current geometry, hide or mark unavailable while retaining eligible source; virtualisation withdrawal retires. Use the small [presentation declaration](presentation.stx); no new global popup subsystem. On opening, show source-following candidates without moving caret; keyboard source and Drawer controls share scoped actions. Edit search moves focus into independent query, Follow source returns native focus if eligible. Pointer nomination and creation control do not silently alter native source selection. Escape restores only an eligible held source focus, without stealing outside focus. Use the existing lightweight presentation/control vocabulary and adapt it locally.

The proposed Semantex correspondence is intentionally local and documentary. The stock Catalogue components retain their current props; no compiler change is requested. Construct the seven new role instances as local presentation elements following these typed binding contracts.

| Role | Bound values and events |
| --- | --- |
| InlineDrawer | Current source locus (detached measured CSS-pixel box and generation, or unavailable), scoped status. Root lifetime and focus boundary belong to the inline interaction. |
| InlineCandidates / InlineCandidate | Latest page state; each row has qualified identity, name/type/description summary, actual matching forms, number and nominated/highlighted state (same nominated row in Inline Scry). Nominate emits that row identity plus its current page generation, no Selection or authorial write. |
| InlinePageControls | Current page, continuation/previous availability, case flag; actions call the controller with current page eligibility. |
| InlineActions | Layout-only container for existing command controls; enablement depends on explicit current intent. |
| InlineCreation | One local Name/optional Description draft and busy status; edit event replaces only that draft. |
| InlineReceipt | Detached pending/unconfirmed/confirmed state; explicit Use Entity, Retry, Abandon and Dismiss actions enabled only for the matching receipt phase and identity. |

The proposed `InlineCandidateRead` adapter projects the existing canonical search into the latest-eligible page resource. The existing `KnowledgeCommitObservation` is reused. No unqualified catalogue role is described as already compiled or adopted.

Both contextual variants share one `createScryRecovery()` owner at the existing definition installation, as already provided in [scry-context](../../../chrysalis-i/mutable/providers/scry-context.mts). Both may observe the same Cabinet slot; one immutable creation attempt per Cabinet. Historically proposed richer creation affordance (not required for II, whose keyboard command creates immediately) opens compact Name (initially query) and optional Description inputs; submitted Name must be valid and nonblank. Explicit Create and Link captures source/choice token, allocated Entity UUID, operation ID, admitted original participation and qualified Cabinet using the existing creator. Disable duplicate in-flight submission; call the same [recovery submit and receipt matcher](../../../chrysalis-i/mutable/providers/scry-operations.mts) with creator scoped to the helper context, and admission signal scoped to the interaction. Accepted creation settles independently. If the original explicit Create and Link intent still holds after exact acknowledgement, the II inline action annotates the original wording directly from the confirmed qualified receipt (IS-26); the historical richer Workstation path remains independently governed. If source, query or action changed, offer the confirmed Entity through receipt UI with fresh deliberate nomination and Link; no automatic renewed authority. Uncertain result retains immutable request and retry/abandon path with existing confirmation, and no native Link. Definitive refusal leaves no canonical effect. Existing one-slot ledger contention disables Create and offers recovery; do not start a competing operation, even across the two presentations. Undo Document link never deletes created Entity.

On withdrawal abort query, source borrow, frame and overlay; independently keep accepted receiver alive until it records the outcome or ordinary uncertain recovery. Then the helper may close, including on later recovery from another presentation, without closing the Document or a peer. The [Graph Gateway](../../../chrysalis-i/mutable/graph-gateway.mjs#L287) still authenticates only the existing narrow role. No new privileged authority. Time-travelling extension: the source-qualified offer, query/confirmation fences and effect borrow can serve another Document Application or future inline instrument without special Flint or menu identity; future capabilities remain subject to admission.

## Architectural walkthrough and timelines

Baseline source observations are linked above. The following table is the proposed caller journey. Times are logical boundaries, unmeasured elapsed durations. Work on the native input stack ends before Cabinet retrieval. Every queued operation is scoped to its actual source and borrower.

| Milestone | Caller → owner, representation, observable result |
| --- | --- |
| T0 · Fresh key | Trusted browser `beforeinput` → HTML native gateway → installed edition provider, exact UTF-16 target converted to scalar gaps and revision. First reservation is local. No Document transaction, Graph request or file I/O. |
| T1 · Pair | Next eligible packet → publisher capture, native selection, effect run identities, exact source/epoch. Mounted projection installs the four noncanonical glyphs and schedules demand in shared Measure/Paint. Caret is usable immediately. Helper offer pins publication and starts through existing Application launcher. |
| T2 · Ordinary input | Gateway → native Editor dispatch using local token → Core prepares one splice and publishes installed owner revision → occurrence patches native runs and renews marker/capture only after exact receipt. Dirty and History update ordinarily. If the admitted native edit actually affects the captured wording, refresh the bounded phrase observation; queue a search only if the following query changes. Preserve eligible query/page observations through positional rebase or unchanged wording. Independent query updates controller text only. |
| T3 · Page | Helper → pinned KnowledgeReader → Graph Gateway transport → Cabinet host bound SQL read transaction → bounded detached page, coverage and qualified keys. Source/page generation fences delivery. Frame publishes compact anchored rows using measured geometry; current nonempty page nominates first, no Selection. |
| T4 · Nominate/confirm | First current page row is automatically nominated; Up/Down, Ctrl+number or pointer changes nomination. Explicit Enter/action Selects, capturing exact source, choice and preferred-name observation. I awaited an exact Graph read. II uses the admitted nominee or exact acknowledged creator receipt; during creation the source remains editable. Recheck publisher capture and native authoring grant, call existing or separately gated ET-D3 native writer. Both edits and failure are governed by the checked owner. |
| T5 · Literal alternative | Matching physical closer → publisher → ET-D2 checked compound prepare/install/publish → exact Receipt, one History entry and both canonical delimiter pairs, no new Mention. No Graph read required. Native projection consumes a single coherent publication and retires marker effects. |
| T6 · Create alternative | Explicit Create and Link → helper's authenticated creator → existing immutable Graph request/ledger → acknowledged qualified Entity or uncertain outcome → exact source-fenced T4 only when still eligible. Receipt survives withdrawal; helper retires after settlement. |
| T7 · Save/reopen | Explicit Save first resolves already physically pending input through the publisher, then existing native checkpoint/file write/index route; ordinary authored text, typed references or literal punctuation persist. Generated markers, query, choice and pending recovery are transient. Undo/Redo use existing owner token; reopened canonical punctuation never triggers mode scan. |

Failure paths: stale or unavailable source at T0–T2 retains physically pending input with recovery choices, aborts capture; stale page at T3 cannot update rows; revoked source or changed name at T4 refuses native admission and requires fresh confirmation; owner fault at T5 is fatal and cannot publish a prefix. Graph receipt at T6 survives the interaction and permits recovery using a fresh source only. Save at T7 proceeds under its existing authority despite pending diagnostic/recovery. Debugger breakpoints belong at gateway packet classification, local dispatch token/receipt, effect rebase, helper offer take, page delivery fence, exact confirmation, paired prepared install, and receipt settlement.

## Data residency and economic obligations

| Owner | Residency, work and release |
| --- | --- |
| Installed edition provider | One provider per edition, no per-Block idle subscriptions, no inactive Graph searches. One active interaction per edition. Unclaimed normal typing incurs constant eligibility check only; no full Document, snapshot, index, validation or Explorer scan. |
| Mounted occurrence | ET-D1 marker identities and exact local source, native run seams, frame demand. Marker geometry is measured once per relevant invalidation; no per-character DOM reconstruction. Initial word capture may read affected Block only when boundary cannot be proven. Ordinary capture renewal follows the local delta and current query bound, not Cabinet size. |
| Controller/helper | One page (10 detached summaries) and bounded query, nominated key, one in-flight exact Selection/action/request plus latest queued intent, existing subscriptions; query text maximum 1000 UTF-16 units. I confirmation awaited exact reads outside native stack. II direct existing Selection is synchronous; creation receipt receiver retains only independent action outcome until settlement. Clean up on retirement. |
| Cabinet | Existing stored Entities/Aliases and folded keys. Sensitive owner query may normalise/scan stored values; count and result selection within one snapshot, ten records transported. No new persisted copy/index. Creation only uses existing canonical ledger. |
| Desktop | Existing one creation outcome per Cabinet; proposed reserved physical recovery slots, at most 32 exact strings of at most two glyphs plus detached source context. No per-retired-occurrence DOM, leases or mutable source retained. |
| Native owner | ET-D2/3 local edit and History payload; canonical text plus Mention follows manual Save and index. No extra file write, sidecar or snapshot per keystroke. |

Qualification is proposed in [scenarios](scenarios.md#proposed-qualification-budget), including before/after actual Flint typing, independent semantic oracles, stock IME and chord mapping, and the shared helper witness. No runtime evidence has been gathered under this design commission. Human Approval II is requested for ET-D1–3 and IS-D1–6, including the Core/SDK pair variant, source ingress, recovery retention budget, physical chord mapping, owner normalization implementation and helper branch. Confirm the implementation design and separately authorise the qualification methods and exclusions. The main remaining design choices are the 32-slot Desktop-session physical recovery boundary, the 120 ms coalescing policy, and the browser selection and IME feasibility of the in-flow zero-width-native marker representation. If browser validation under the future approved construction/qualification shows that its caret slot cannot be represented faithfully, the affected design requires a focused review before material changes.

## Glossary

- [Receipt / publication](../../../ontology/glossary.md#term-publication) — accepted owner state at the coherent installed revision; local renewal requires the corresponding receipt.
- [Text gap](../../../ontology/glossary.md#term-text-gap) — Block-local scalar boundary at the captured revision.
- [Input frame](../../../ontology/glossary.md#term-input-frame) — scoped activation of an installed provider.
- [Entity / Mention](../../../ontology/glossary.md#concept-entity) — independent referent and its native authored reference.
