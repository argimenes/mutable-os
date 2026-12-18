# Algorithmica · Ephemeral Text Stream

Status: proposed implementation design (SEMANTICON-I-002), paused before Human Approval II for Architectural Code refinement and the [Ephemeral Cells specimen](specimens/ephemeral-cells-i/brief.md). ET-01–03 and the human dispositions govern the outcome. The contracts below are proposed amendments to the named existing owners.

## Relational expression — membership

~~~algorithmica
Cell.isEphemeral: Boolean = false
MainCell(c)      ⇔ not c.isEphemeral
EphemeralCell(c) ⇔ c.isEphemeral
MainCell(c)      ⇒ belongsTo(c, native Text)
EphemeralCell(c) ⇒ belongsTo(c, presentation Effect)
EphemeralCell(c) ⇒ ¬MainCell(c)

MountedCellSequence = interleave(MainCells within mounted scope,
                                 eligible Ephemeral Runs at their anchors)
PlainText(existingMaterialisedRun) =
  concatenate(c.value for c in existingMaterialisedRun if !c.isEphemeral)
CanonicalText      = nativeOwner.Text
// the former reads an existing scoped run; it is not full Document serialization
CanonicalOffset(c) defined only for MainCell(c)
AuthoredExtent(r)  references native text boundaries, never EphemeralCell identity
~~~

A projected Cell sequence is not an authority for serialization. The owner publishes native Text; the expression indicates semantic exclusion rather than requiring projection traversal at Save.

ET-05/06 authorial amendment: keep the ordinary Cell abstraction with an explicit
ephemeral discriminator and no canonical index on ephemeral members. The shape
below is a proposed effect grouping and mounted implementation mechanism, not
a second conceptual species of Cell or a replacement for sparse SDK projection.
Share applicable local geometry/events. Presentation-owned CSS and SVG can style or
draw effects without authored Properties. Test the actual representation before
committing to ET-D1.

## Candidate shape and lifetime

~~~algorithmica
EphemeralEffect = {
  owner: admitted Occurrence,
  runs: ordered zero-or-more EphemeralRuns
}

EphemeralRun = {
  effect: EffectIdentity,
  anchor: NativeGap + visualPlacement,
  cells: zero-or-more EphemeralCells
}

procedure Retire(effect)
  remove only effect.runs from occurrence projection
  release effect-bound event/geometry interests
  preserve native Text, Properties, History, independent effects

procedure Materialise(effect, explicit native edit intent)
  result = await NativeOwner.AdmitAuthorialEdit(intent)
  if result.confirmed:
    Retire(effect)
  else:
    preserve eligible recovery; never install a partial native effect
~~~

QUESTION(Astra) [ET-Q4] Determine how the existing owner represents anchors, exact receipt, presentation retirement and transaction atomicity. The above syntax expresses ordering and authority; it does not establish any new API.

ANSWER(Astra) [ET-Q4] **Established owner boundary, proposed representation.** Native authored Text uses scalar gaps and Standoff endpoint affinities. `Receipt` reports the accepted owner revision and whether the edit changed content, with optional restored selection/focus. Typed authoring adds the Property identity. The private writer prepares and installs one admitted edit before publishing to Block/owner listeners, with fatal installation fault distinct from ordinary refusal. The occurrence may retire its independent preview and measured-fragment demand, and ordinary presentation cleanup leaves the native owner available. The mixed projection anchor and compound literal edit gaps identified in [ET-Q2/Q3](intent.md) still require design and owner authority. For a synchronous native confirmation, a successful receipt is the retire boundary. For future yielded work, recheck eligible owner, source and intent at admission and preserve any ordinary refusal/recovery. Scry's canonical read/create acknowledgement has its own lifetime, as inspected in [IS-Q5](../../instruments/inline-scry/intent.md). [Receipt](../../../chrysalis-i/sdk/editing.ts#L152) · [Native installation and notification](../../../chrysalis-i/core/document.ts#L929) · [Occurrence fragment demand](../../../chrysalis-i/html/text-view.ts#L61)

## Mounted representation and ownership

The [HTML projection](../../../chrysalis-i/html/text-projection.ts) and [weighted RunDirectory](../../../chrysalis-i/html/run-directory.ts) own the native UTF-16 sequence of one mounted Text surface. Keep its existing weighted native runs and sparse scalar Cell projection. Add a presentation-owned ordered directory of zero-native-width runs, keyed by effect and run identity, with individual marker Cell identities and direct noneditable, user-select-none inline DOM spans. Insertion splits native runs only at required seams. No layout read is required to install a marker. Preserve native style membership on both native pieces; use the directory's ordered successor/predecessor (add a narrow method) instead of assuming immediate DOM siblings are native. A native run cannot merge across an active marker barrier. A contiguous native span remains eligible for the existing fast path.

The mounted mixed sequence has native width and presentation order. The native directory's count plus the registered marker-child count is the expected DOM child count. Resolve a direct child via the existing native node map or the effect node map; foreign nodes and unregistered changes still trigger the existing native recovery policy. Do not convert a marker's own Text node into a native UTF-16 offset. Boundary lookup distinguishes a marker Cell hit and a native gap with visual placement. For a coincident pair, a real browser selection at the surface child boundary after the opening run and before the closing run in reading order is the caret slot at the shared native gap. No invisible character is authored. The standard native restore API retains its default canonical gap behaviour; an opt-in precise visual position can restore the between-markers slot. Native typing there inserts at that gap and translates the right anchor after inserted content. If the browser cannot represent the slot faithfully with the chosen inline nodes, report the design departure for review before adopting a different editor or text model.

Keep canonical selection, copy, cut, paste, deletion and IME through [native gateway](../../../chrysalis-i/html/gateway.ts). Marker pointer hits report effect/cell identity and the adjacent native position, with ordinary selection/clipboard semantics, no native editor dispatch from the marker. A click can restore the adjacent gap/side; selection crossing a marker maps to the native half-open range and clipboard reads only native run text. Left/right movement skips an entire Ephemeral Cell Run in a single eligible traversal (ET-08); it may enter or leave the between-pair caret slot. A marker has no native deletion address; offer a gesture targeting an effect boundary to its admitted contextual policy before deriving a native deletion range (ET-11). For authored highlights/geometry crossing a marker, split the existing DOM Range into native subranges at active barriers; measure with the existing frame/Range mechanism and union only native fragments. Do not include marker boxes in a Standoff range. Update [mark-highlight](../../../chrysalis-i/html/mark-highlight.ts), [segment presentation](../../../chrysalis-i/html/segment-presentation.ts) and existing geometry consumers at this seam. The same marker boxes measured once per invalidated frame can anchor the Drawer and serve Cell events. No second annotation renderer or viewport-fixed highlighting is introduced.

PROPOSE [ET-D1] A mounted TextSurface offers an effect borrow to its owning edition (through the publisher's checked lifetime, not to arbitrary graph or semantic borrowers):

~~~algorithmica
EffectRequest = {
  mount, expectedRevision, lifetime,
  runs: [{ id, nativeGap, placement, affinity, glyphs }]
}
EffectHandle = {
  replaceRuns(nextRequest), readCurrentMarkerBoxes(), retire()
}
VisualPosition = Native(gap, side) | Marker(effectId, runId, cellId, adjacentGap)
~~~

Native gaps are Block-local scalars at the captured owner revision; projection converts to Block-local UTF-16 gaps using the existing Editor. Placement orders runs at coincident gaps and chooses a visual caret side; affinity controls translation under insertion. Marker IDs are unique within that handle's lifetime. Boxes are occurrence-relative CSS pixels under the installed geometry generation, converted to viewport coordinates through the existing inspection transform. Callers get detached positions and measurements; the projection owns DOM nodes and maps. A borrow validates the live exact mount/revision and compatible text range. Replacement is presentation-only and synchronous. Revocation removes only the requested effect and its frame interests, releases event routing and removes seam barriers; any resulting native run merge repairs affected existing ranges. No external caller holds mutable DOM or canonical editor authority through this API.

~~~algorithmica
procedure RenewEffectAfterLocalReceipt(effect, exactReceipt, orderedSplices, localIntent)
  require occurrence alive and exact admitted local native edit or History replay receipt
  require old revision == delta.baseRevision and receipt.revision == delta.revision
  for run in effect.runs:
    translate scalar gap across each splice using admitted placement/affinity
    // see ET-15: inside/outside placement at a seam; replay provenance
  set effect revision and rebind changed seam positions
  schedule affected geometry once through occurrence frame

on AnyOtherOwnerRevision(effect): withdraw effect and its interests
on OccurrenceWithdrawal(effect): retire(effect)
~~~

The active Scry range is independently anchored. Apply left-start/right-end inclusion for inside-seam insertions; exterior-seam insertions translate or preserve the boundary to leave the new surrounding text outside. Eligible edits elsewhere in the same Block and eligible native History replay rebase the effect; caret or selection movement does not determine effect lifetime. ET-15 expresses the visual-side distinction, including coincident anchors. Other effects are separately admitted/released; no effect may renew its capture using a sibling's unproven revision. Reflow, viewport scrolling, font/scale changes and resize change geometry generation, not source capture. Native draft composition suspends marker mutation and marker geometry; restore the canonical projection with surviving eligible effect membership before admitting the one committed IME replacement, using the exact composition origin and revision. Withdrawal while composing follows the existing composition cancellation boundary, preserving pending physical punctuation separately as specified by Inline Scry.

PROPOSE [ET-D1-caret-slot] Ephemeral Cells I observed a real empty native DOM Text node at the common gap, between two runs of noneditable marker Cells. Browser-default insertion populated that slot without repair in the standalone surrogate. See [ETS-SPEC-1 and its bounded observations](specimens/ephemeral-cells-i/brief.md#exploratory-observations). Explore using an admitted zero-width native Text run for the caret slot when refining the production weighted directory. A plain DOM child-boundary selection and behavior across marker seams remain separate questions. The surrogate did not exercise the production projection, History, clipboard owner or IME. This proposal supersedes no accepted native contract.

## Interaction at the boundary · Algorithmica II

ET-08–11 refine ET-D1, without changing its proposed ownership or introducing a second input system. The model below is semantic; actual types and names require source correspondence. Reuse the normal native ingress and registered mode authority. In particular, do not create a global DOM listener per effect or scan all runs on ordinary keystrokes.

~~~algorithmica
NativeTextWidth(ephemeralRun) = 0
PhysicalGeometry(ephemeralRun) = measured occurrence geometry

CanonicalGap -> zero or more eligible visual caret positions
  // possibly distinct Before(run) and After(run) at one gap
  // an empty capture admits the slot between its opening and closing runs

LegalCaret(p) =
  AdmittedNativePosition(p)
  and not InteriorOfEphemeralRun(p)

on HorizontalNavigation(direction, current, modifiers):
  if !eligible effect-relevant native navigation:
    delegate to native editor or active admitted mode
  else if adjacent EphemeralCellRun in direction:
    destination = first legal caret position beyond that entire run
    preserve directed selection for admitted extension gestures
    restore destination through native selection mapping
    // one traversal, zero canonical units across that run
    // no extra advance over neighbouring native character
  else:
    delegate ordinary grapheme navigation

on MarkerPointer(marker, event):
  publish eligible local Cell/effect observation
  cursor = effect.declaredPointerAffordance ?? DefaultArrow
  // no interior caret; preserve native selection by default
  // optional intentional snap to legal boundary, never marker authorship

on NativeTextIntent(input, reportedPosition):
  position = checked legal native position + presentation side
  if reportedPosition is ephemeral interior:
    position = map to adjacent eligible native seam
  if !position.eligible:
    follow existing refusal/recovery
  else:
    dispatch once through original native owner

on DeleteIntent(direction, selection, inputContext):
  if selection.collapsed and target IsAdjacentEphemeralBoundary(direction):
    outcome = admit registered eligible effect policy for target and context
    if outcome == Handled:
      consume gesture once
      return // no canonical delete for this gesture
    if outcome == Refused:
      follow existing refusal; do not imply authorial permission
  // NotClaimed, or ordinary selection/native deletion:
  delegate normal native edit after checked canonical mapping
~~~

Distinguish physical direction from logical forwards/backwards under the actual
editor's writing-direction policy; the initial specimen can use left-to-right
text, with bidi behaviour untested. ET-12 applies the legal-position rule to
Shift-extended selections when the gesture retains native selection authority, pointer drag and other selection modalities alike. Under IS-13–15, eligible ACM claims Shift+horizontal for ACMS instead.
Do not turn a nonempty selection into an implicit mode-deletion gesture. Marker-only visual selection must not create a native
range. No requirement to invent one DOM Text node per canonical scalar. The
candidate empty Text slot is a possible admitted native run, not an authored
sentinel; do not rely on ordinary weighted lookup distinguishing zero-width
siblings without an explicit placement observation.

An effect responding to a boundary-directed deletion cannot mutate canonical
state merely because it possesses marker identity. It may settle/retire itself
under its eligible scope; any real edit is a separate checked native action.
The Inline Scry consumer's particular disposition resides in
[its Algorithmica](../../instruments/inline-scry/behaviour.alg.md#ephemeral-boundary-interaction).
The [next specimen](specimens/ephemeral-cells-ii/brief.md) explores this through
actual Chrysalis-backed projection and native owner, with limitations recorded.

## Independently living effects · Algorithmica III

ET-12–15 and IS-Q6's decided disposition refine the experimental visual side
proposal below. Scope this to one still-eligible mounted Text Block and its
native owner. A valid observation is not durable permission to edit. Resolve
cluster membership, canonical coordinates, occurrence and generation before
dispatch; retain only needed detached evidence.

~~~algorithmica
// One selection law: neither endpoint is inside an ephemeral run.
ResolveLegalPosition(raw, context):
  require raw maps to current admitted occurrence
  if raw lies inside EphemeralCellRun:
    return legal side chosen by traversal/drag direction or pointer hit
  return valid native position including applicable visual side

Move(direction, extendSelection):
  head = NextLegalPosition(direction) // entire run in one step
  InstallDirectedSelection(extendSelection ? current.anchor : head, head)

on PointerDrag(anchor, rawHead):
  head = ResolveLegalPosition(rawHead, dragContext)
  InstallDirectedSelection(ResolveLegalPosition(anchor, anchorContext), head)
  // preserve direction and canonical span; no per-glyph stop

CanonicalSelection(selection) =
  range(CanonicalGap(selection.anchor), CanonicalGap(selection.head))
// marker-only visual range may have equal native gaps

on EligibleLocalNativeEdit(input, occurrence):
  origin = resolve exact native write target + stable relation to live effect runs
  receipt = NativeOwner.Dispatch(input) // original writer only
  RenewFromExactReceipt(receipt, origin)

on AuthorialUndoOrRedo:
  receipt = NativeOwner.ReplayHistory() // do not dismiss before native replay
  RenewFromExactReceipt(receipt, proven replay correspondence)

procedure RenewFromExactReceipt(receipt, correspondence)
  for each affected live effect:
    if exact eligible receipt + anchor mapping preserves effect continuity:
      rebase affected anchors, reproject only affected seams
    else:
      retire only affected ineligible effect
  // no effect creation/retirement in native History; no resurrection
~~~

### Placement at one canonical gap

For a nonempty captured range [s,e), ordinary insertion of k native scalar units
with no deletion at its seams must distinguish inside and outside:

| Presentation placement | Expected range after insertion |
|---|---|
| Strictly before opening | [s+k,e+k) |
| Immediately before opening delimiter (exterior) | [s+k,e+k) |
| Immediately after opening delimiter (interior) | [s,e+k) |
| Strictly inside | [s,e+k) |
| Immediately before closing delimiter (interior) | [s,e+k) |
| Immediately after closing delimiter (exterior) or farther after | [s,e) |

For empty [g,g), there are three relevant positions:
exterior left yields [g+k,g+k), the between-delimiters slot yields
[g,g+k), exterior right yields [g,g). With coincident independent labels,
the relation is to the specific pair's admitted region identities, not a bare
global ordinal. Native Standoff retains its existing affinity policy. Effect
placement is an independent interpretation of the local authorial edit.

Use the ordinary native delta to rebase splices strictly before/after the captured
phrase; do not read its text simply to infer those relations. For overlapping
deletion/replacement, propose applying existing checked endpoint translation
with explicit effect-specific affinity and retain an empty capture if its
validity is proven; whether/how to treat ambiguous complete-overlap replacement
is a question for review, not authority to silently recreate the capture.

Native replay can coalesce edits, and a redo inserted at a seam may not carry
an originating live caret-side observation. Demonstrate how the exact original
inside/outside affiliation is recovered for relevant replay when possible.
Do not infer it from the current caret or from equal final wording.
Investigate the smallest lifetime-scoped correspondence, if necessary,
for still-live affected effects; no shadow native History or changes to
durable authorial entries merely to make an experiment pass. If the existing
receipt cannot prove a required replay mapping, report the specific case,
ambiguity and smallest gap. Unrelated/peer or stale publications are still not
authority for arbitrary capture renewal.

PROPOSE [ET-D1-visual-sides] The [native-backed Ephemeral Cells II observation](specimens/ephemeral-cells-ii/brief.md#native-backed-exploratory-observations) shows that an experimental cluster of indivisible region shells and mapped empty DOM Text slots external to RunDirectory can preserve native UTF-16 weights and expose real visual side ordinals at one gap in Chrome. The unchanged native owner and History accept ordinary edits; clustered child shape, marker-skipping native siblings, barrier-aware run merging, affected-anchor rebasing and split authored Range geometry were the adapted presentation seams. An actual registered input-mode offer consumed outward inner-seam deletion with zero native revision. This refines the proposed presentation correspondence, with current browser marker-interior normalization, native composition, bidi and stock edition/lease integration still requiring design/evidence. It grants no production construction or qualification. The A/B policies were historical experiments. Iteration III's explicit disposition supersedes both; never treat the old options as current intent.

PROPOSE [ET-D1-independent-replay-correspondence] The [Ephemeral Cells III native observations](specimens/ephemeral-cells-iii/brief.md#actual-observations) demonstrate the unified directed selection installer, real pointer hit adaptation, independently anchored pair through seven seam affinities and actual native grouped History replay. To obtain proof beyond the existing Receipt revision/selection, the isolated experiment reads the existing journal content identity, binds an exact gateway admission/publication/receipt and retains bounded live-effect-local anchor and side images. The native History entries and writer remain authoritative and unchanged. In the III observation a replay predating capture at a seam had no original effect-relative side evidence; the real replay completed and the capture was retired. ET-16 now authorises exterior placement when genuine pre-effect origin and preservation of wording establish a unique affinity. An actual owner/lease-scoped receipt and retention policy for this correspondence are still design questions. No production adoption follows from the fixture.

## Deliberate anchor relocation and historical affinity · IV

ET-16–18 refine the replay and placement law; consumer policy (such as word
navigation) stays separate from Ephemeral Text. Candidate API names describe
meaning, not established production methods.

~~~algorithmica
procedure RelocateRun(effect, run, destination, currentOccurrence):
  require Current(effect, run, occurrence) and Owns(effect, run)
  require destination is a legal native gap for that occurrence
  if destination == run.gap: return DN
  require destination preserves the consumer's valid range
  selection = CurrentDirectedNativeSelection()
  bind run to destination; preserve existing effect/run identity
  renew presentation range intent and applicable replay correspondence
  reproject affected seam clusters
  preserve selection.anchor.nativeGap, selection.head.nativeGap, direction
  retain eligible relative sides or resolve legal positions at those same gaps
  // no writer dispatch, no native revision, no History entry, no Standoff edit
  return Relocated

procedure RebaseOnExactHistoryReceipt(effect, receipt):
  require current effect and admitted exact native replay
  if applicable correspondence proves current range affiliation:
    use that correspondence // not merely equal content or old range image
  else if unambiguous exact native splice:
    rebase current anchors by that splice
  else if proven operation predates effect and is seam insertion:
    choose uniquely eligible exterior affiliation preserving captured wording
    // nonempty [s,e): at s shift both; at e keep both
  else:
    report unresolved affiliation; apply ordinary eligibility/retirement
  // the native replay itself has already remained authoritative
~~~

No need to expose the journal's private content tokens as a general writer
authority. The III map's bounded live-effect images are experiment evidence,
not a prescribed 128-entry production policy. Repositioning must not leave
earlier same-content images silently eligible for a *different* current range;
check adjustment and replay together. Where genuinely pre-capture origin is
proven, the approved exterior rule applies whether redone or undone, but it is
not a fallback for missing evidence of a subsequent interior/exterior gesture.
A pair that has been contracted deliberately to an empty range remains live.

The consumer decides what range and operation are valid. Neither the native
owner nor the generic renderer needs a Scry query or a word-navigation mode.

## Independent boundary correspondence · V

ET-19 applies the same RelocateRun operation to either admitted member of a
pair. ET-20 proposes refining the IV content-keyed anchor image into independently
qualifiable placement evidence. Per-run intent identities below are illustrative
candidate correspondence. Reuse the smallest actual experiment seam; there is
no requirement for a new History service, retention policy, or persistent schema.

~~~algorithmica
on Relocated(run, destination):
  renew current source/range intent
  renew placement intent of run
  withdraw only images incompatible with that run's current intent
  retain still-applicable other-run correspondence
  // source generation changes; native revision does not

procedure ResolveReplayPlacement(effect, receipt):
  require exact eligible native admission, publication and receipt
  for each live owned run in effect:
    if ApplicableImage(run.identity, run.currentIntent, receipt.actualContent):
      destination[run] = that proved placement
    else if ExactSpliceUnambiguouslyTranslates(run.currentGap):
      destination[run] = Translate(run.currentGap, receipt.actualSplice)
    else if ProvedPreEffectInsertion(receipt) and unique approved ET-16 affiliation:
      destination[run] = approved exterior placement
    else:
      return Unresolved(run, receipt) // native replay still completes
  require all destinations legal and consumer extent ordered
  install coherent current placements; retain only applicable live evidence
~~~

IV withdrew *all* earlier images at adjustment. In the known later-insertion
counterexample, restoring the original L at the opening requires evidence
of its prior inside affiliation. The opening did not move when the author
expanded the closing; preserve its valid image if the exact replay proves it,
and translate the current closing by that same native splice. Never restore
the old combined extent [[Leonardo]] and thereby undo the expansion to
[[Leonardo da]]. Check the mirrored closing-affiliation case after opening
adjustment, including native Redo. For a different legitimate ambiguous later
operation with no applicable evidence, retain the existing refusal diagnostic
and independent successful native replay. The overall source intent and
confirmation fence are distinct from individual presentation-anchor
correspondence; changing either anchor still withdraws old authorial commands.
Native History entries and existing Standoff endpoint policy remain unchanged.

## Native literalisation

PROPOSE [ET-D2-generalisation] Preserve the checked, bounded two-gap outcome
rather than special-casing Scry in the native owner. Candidate facade:
`surroundRange(capture, prefix, suffix)`. Caller declares and validates bracket
pair intention; owner validates authority, legal seams, two bounded nonempty
well-formed strings, ordinary affinity and one coherent reversible native edit.
Do not broaden to arbitrary transactions; determine appropriate input bounds
and whether this surface is justified after review. The detailed previous
ET-D2 design below is retained as the working technical proposal with a superseded
Scry-specific facade/name, not a construction instruction.

PROPOSE [ET-D2] Extend the native owner for one narrowly scoped two-gap operation, with the same check and installation boundary as the existing combined Standoff writer. The public facade is a source-qualified `insertLiteralDelimiters(capture, pair)` on the editing lease. The private command admits exactly square or round two-character opening and closing strings, one live Text Block, its captured epoch/revision and legal grapheme boundaries. This command carries no new Property or Graph authority. It requires the existing local text edit permission, including revalidation after any external grant callback. Expose no arbitrary batch, multiblock or semantic transaction. For coincident gaps use one ordinary splice with the concatenated opening/closing text and an explicit non-typing origin. For distinct gaps add the bounded pair, with reverse replay supported only as native History. Human Approval II, if later granted, must explicitly cover any Core/SDK change.

~~~algorithmica
procedure PrepareLiteralDelimiters(capture, pair)
  check current owner, target, epoch, revision, edit grant, scalar order
  validate old and proposed new grapheme seams
  if left == right:
    return one insertion at left of opening + closing
  forward = [ insert at right: closing, insert at left: opening ]
  // order is right to left; each at/unit denotes its own immediate preimage
  inverse = [ delete opening at left, delete closing at original right ]
  prepare paired buffer edit and exact splice payloads; retain no interior copy
  validate Property affinity translation and any required seam images
  stage one checked Edit and explicit History origin
  return prepared Edit

procedure InstallPreparedLiteralDelimiters(prepared)
  install admitted buffer leaf updates
  translate surviving Property endpoints in splice order, then install any staged exceptions
  stamp content revision, History and owner revision once
  publish one Block Delta and owner revision after all are coherent
  return normal Receipt; restore eligible visual/native selection
~~~

### State topology and replay

Use `BlockEdit.splice` for the existing single-edit path, and a mutually exclusive fixed-length `pairedSplices` for the new two-patch path, mirrored in public `Delta`. A shared SDK read helper yields the ordered zero, one or two splices without allocating a list on the ordinary single-splice hot path (iteration is conditional). Each splice retains the immediate preimage scalar gap, UTF-16 gap, removed/inserted strings and exact scalar counts. The forward pair is descending, so both coordinates come from the original preimage. The inverse is the reversed, inverted sequence: removal of the left opening restores the earlier coordinate of the right closing. Every consumer must treat the pair as one installed revision, never as two notifications. Existing zero/single-splice SDK behaviour remains compatible; the new public variant and migration of consumers need review. Consumers outside this repository must be informed of the new variant at adoption.

[TextBuffer](../../../chrysalis-i/core/text-buffer.ts) currently prepares a single leaf patch with an installer that captures the current directory; separately preparing two ordinary replacements could overwrite a shared leaf or invalidate positions. Add a private pair-specific preparation that queries the two touched leaf neighborhoods in the preimage. For nonoverlapping neighborhoods prepare independent new leaf spans (including any one eligible merge neighbour), preserve the untouched intervening leaves, and install spans in descending original directory index. For overlapping neighborhoods merge the preparation into a single affected leaf-group image, apply the two local patches in descending order, and index the changed leaves once. Use the existing packing and UTF-16/scalar coordinate construction. Do not replace the interior string. The cumulative end directory is repaired from the earliest changed leaf using the existing suffix cost. Reverse replay prepares the two known disjoint punctuation removals in the current buffer, mapping the second step back to the preimage before computing leaf neighborhoods. Validate exact retained payloads at both cuts before mutation. Two independent old-state installer closures cannot be used here. Whole-Block reads to establish legal grapheme seams are confined to explicit completion/replay if necessary for the existing grapheme oracle, with their cost disclosed below.

[Properties](../../../chrysalis-i/core/properties.ts) already plans zero exceptional images for pure insertions. Apply its encoded-anchor suffix translation twice in order. Preserve existing endpoints, including points and includeStart/includeEnd types. Inverse translation of the stored insertion sequence restores previous positions on replay; qualification must compare all seam affinities, including point types, against sequential ordinary insertions and their inverse. Where an endpoint actually needs an explicit reversible image, prepare only those seam exceptions before installation. For synchronous `describePublishedMark`, recover a surviving endpoint by reversing both translations; compare membership against the removed and inserted intervals, projecting the individual intervals into common pre/post frames. Exceptional images describe whole-edit before/after. Never enumerate all marks or publish intermediate membership. A containing mark can include punctuation under the approved policy.

[HistoryJournal](../../../chrysalis-i/core/history-journal.ts) records one explicit noncoalescible entry and charges sum of the two changed UTF-16 payloads, plus any exceptional images under its existing limits. Invert by reversing and inverting the pair in [invertEditForUndo](../../../chrysalis-i/core/document-edit.ts). Redo reuses that forward payload and admission invariants. Cell identifiers for the unaffected interior and suffix survive both edits; only newly inserted/deleted scalar slots change membership. The existing [installation fault boundary](../../../chrysalis-i/core/document.ts#L1010) seals the owner after an invariant failure during mutation and emits no retryable prefix. Ordinary refusal, invalid geometry or stale source leaves the native owner unchanged. Prepared edit, commit and receipt publication are synchronous.

### Consumer migration and empty-point completion

Audit and migrate text-damage readers in [block publication](../../../chrysalis-i/core/block-publication.ts), [Cells](../../../chrysalis-i/core/cells.ts), [edition capture](../../../chrysalis-i/extensions/edition-context.mts), [HTML gateway](../../../chrysalis-i/html/gateway.ts), [text view](../../../chrysalis-i/html/text-view.ts), [segment presentation](../../../chrysalis-i/html/segment-presentation.ts), [annotation drawer](../../../chrysalis-i/mutable/annotation-drawer/controller.mts) and [interaction lab](../../../chrysalis-i/host/interaction-lab.mjs), along with existing delta/semantic/qualification consumers. Native DOM applies both payloads in exact order under one selection/origin capture, without consulting final editor state for any intermediate step. Resolve mark IDs, boundary damage and current editor state only after both patches; project damage to final coordinates and publish range repairs once. Geometry begins at the earliest affected reflow dependency, shares the existing frame, and requests changed endpoints at both seams. Edition/Drawer invalidation classifies either splice as text damage, but membership updates remain driven by actual changed reference Properties. The Cell directory rebases both steps before answering lookups at the accepted revision, including eager synchronous publication reads. Admission and coherence cut across the owner and projection; a consumer handling only the first splice is a design failure.

PROPOSE [ET-D3] Extend the existing checked `replaceAndAnnotate` lease and [native planner](../../../chrysalis-i/core/document.ts#L870) to permit a collapsed source specifically for an explicitly requested nonempty inserted typed range. Use a separate opt-in source/command variant (e.g. `insertAndAnnotate`) so existing callers still refuse their unintended collapsed replacements. Reuse the current typed Property type/value validator, target grant, `prepareReplacementProperty`, grapheme validation in old and new images, and one prepared native Edit with the new Property in final scalar coordinates. A legal empty point plus nonempty preferred name creates one range over the inserted name, never a point Mention. If any seam, qualified target, type or admission fails, neither effect is installed. Ordinary insertions preserve prior endpoint affinities. No second writer, generic batch or relaxation of Standoff permissions is needed.

## Economic obligations and assurance

| Operation | State, cost and release |
| --- | --- |
| Ordinary typing outside any effect | Existing single splice, same native leaf/run path, no marker lookup beyond an empty optional branch; no source reads, Graph requests, Document snapshots, inventory or vault scans. |
| Effect install/renew/retire | O(affected marker/run seams and directory lookups + demanded reflow); marker storage proportional to displayed effect glyphs, not canonical text length. Inline Scry owns four marker Cells, plus at most one physically pending glyph. Native directory lookup is amortised; current reflow and geometry costs can grow with actually affected visible text. Release maps, subscriptions, ranges and demand on withdrawal. |
| Explicit literalisation/replay | Two small native payloads, touched leaf groups and existing cumulative suffix-coordinate maintenance; constant number of anchor suffix translations plus affected seam exceptions. Whole-Block grapheme check may read/segment one explicit target Block on completion, as existing replacement does. No full Document or unrelated Block traversal, no interior Cell recreation. History charges only changed payload and exceptional records. No storage write until manual Save. |
| Empty insertion and Mention | One explicit existing typed planning path plus one insertion, one new Property; affected Block grapheme validation and existing exact type admission. Save/index paths receive ordinary coherent native state. |

The [Human Legibility standard](../../../constitution/human-legibility.md) requires the construction to document the pair and its inverse at their field declarations, selection/geometry coordinate provenance, installer fault breakpoint and each affected consumer. The qualification proposal includes a fresh source trace for the ordinary typing fast path, paired commit/replay and marker retirement, and compares counters with unrelated Blocks/marks increased. There is no new foundational store or resident Cell array. Label/footnote consumers can use the effect borrow in future without knowing Scry. No tuning threshold is specified for a general effect beyond its own caller-owned lifetime; future effect cardinality budgets need their own evidence.

## Glossary

- [Projection](../../../ontology/glossary.md#term-projection) — occurrence-owned working representation with independent lifetime.
- [Publication](../../../ontology/glossary.md#term-publication) — owner-visible coherent change after installation.
