# Concertina · Document scope · Design Revision I

[Human decisions](document-scope-revision-i.smp) · [Interaction](document-scope.stx#ConcertinaDocumentScope) · [Approved qualification](qualification.md) · [Earlier investigation](https://github.com/argimenes/mutable-os/blob/9af14ea1d28d98bbeb688a61920dfd33c791eb11/metamorphosis/verification/concertina-recovery-i/document-scope.alg.md) · [Construction I evidence](evidence.md)

**[Human Approval II and C1](document-scope-construction.smp).** All twenty requirements, P1–P6, V1 and focused Q1–Q3 are approved for construction. [Human Approval III](acceptance.md#accepted-scope) includes the [Page Tabs refinement](page-tabs.alg.md) and scroll corrections below. This file and [Semantex](document-scope.stx#ConcertinaDocumentScope) supersede the [older Page-only rules](recovery.alg.md), [informational folds](presentation.stx#ConcertinaI) and departure withdrawal. Retain D5–D7 as refined here.

## Why focus and scrolling failed

Source inspection at [c75d54ce](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-concertina.mjs) explains both [the focus report](document-scope.smp#AuthorialPlay) and [the subsequent scroll report](document-scope-revision-i.smp). No new reproduction was run.

1. **A caret never supplied access.** [Shared membership](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-mentions.mjs#L102-L144) reads live nominated references. A [Segment](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/sdk/standoff.ts#L227-L232) supplies the current Text and anchor. [Parent and targets](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/sdk/runtime.ts#L15-L22) give the path. The earlier design used [last Text focus](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition.mts#L463-L470) to [pick one mounted Page](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-concertina.mjs#L37-L56). No Page meant zero reported locations and [hidden navigation](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/mutable/entity-list.mjs#L75-L96), even with valid rows. [Q2 clicked first](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/qualification/concertina/browser.mjs#L218-L252). [MI-011](../../semantica/misunderstandings.xml#MI-011) records this error.
2. **Visibility ended the presentation.** [Intersection loss](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/concertina-page.mjs#L537-L546), [focus in a different row](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/concertina-page.mjs#L494-L505), [host departure](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-concertina.mjs#L159-L167) or [loss of the temporary row](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/concertina-page.mjs#L264-L269) can call `withdraw`. It drops presentation and invocation and closes the Page, but [only Full view clears all choices](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-concertina.mjs#L92-L116). The observer supplies no successor. Thus an active button and ordinary flow can coexist. Which callback ran first in authorial play is unknown. The [old remount check](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/qualification/concertina/browser.mjs#L401-L420) expected precisely that result. Keep its geometry evidence and replace its product expectation.
3. **Correction.** A Page can leave the viewport while its references and the Window remain live. [N4–N5](document-scope-revision-i.smp#M2) separate the reader from presentation. Retirement releases a mount. Only I4–I5, withdrawal of authority or loss of contributions can end the corresponding logical demand.

## Requirements and replacements

| Authority | Governing outcome | Replaces |
| --- | --- | --- |
| [S1–S4](document-scope-revision-i.smp#M1) | S1 one internally compressed matching Page. S2 hide unmatched Pages by default, configurable. S3 one excerpt per long Text. S4 about two context lines either side. | Ordinary visibility for every unmatched Page. Omission is independent of internal compression. |
| [S5–S6](document-scope-revision-i.smp#M1) | S5 compress the whole Document without Pages. S6 include specialised Blocks through their native roles. | Page-only scope and categorical exclusions. |
| [N1–N3](document-scope-revision-i.smp#M2) | N1 first eligible hit on activation without prior focus. N2 wrap both ways. N3 Previous and Next are primary. | Focus-derived invocation and endpoint stops. |
| [N4–N6](document-scope-revision-i.smp#M2) | N4 independent reading cursor. N5 automatic transfer on scroll. N6 switch Tabs normally unless unavoidable disruption of live input requires deferral. | Scroll withdrawal, cursor-following scroll and bookmark vetoes. |
| [I1–I3](document-scope-revision-i.smp#M3) | I1 open editing Text as needed. I2 recompact after safe exit. I3 independently expand folded regions. | Informational-only cues and treating voluntary reveal as input. |
| [I4–I5](document-scope-revision-i.smp#M3) | I4 closing the Window ends Concertina. I5 Full view restores ordinary presentation and clears choices while the Window stays open. | Implicit ending on scroll, edit or remount. |
| [L1–L3](document-scope-revision-i.smp#M4) | L1 loss of last reference drops that key even across Undo. L2 newly unmatched passage folds after protection. L3 new references to still-selected keys join immediately. | Stale checks, delayed admission and rebuild on every revision. |

## A · Establish the reading sequence

[Edition](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition.mts#L208-L223) owns this state for one publication, owner, epoch, pane and borrower. The transient [Entity List Window](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/mutable/entity-list.mjs) receives opaque row handles and detached status. No writer, copied Text or second reference inventory. Keep Frequency by distinct nominated Property IDs, Name and exact-key ties, independent hover, unresolved rows and every live toggle. LER keeps its own count.

**Approved Edition contract.** Retain the optional [MentionSource borrow](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-ports.mts#L60-L84) and its row, toggle, step and full operations. Change ordinal and locations to Document units, zero ordinal until a location is reached. Add optional §setHideUnmatchedPages(boolean)§ and §retry()§ with status for availability, preference, displayed region and pending or failed ordinal. Edition revalidates the pending identity on retry. Keep the controls local to the supporting producer. No DOM, lease or raw input position crosses this port.

~~~algorithmica
open → bind one Window to occurrence O, reuse its existing borrow on relaunch
  K = selected keys, U = ordered live locations, R = committed reading identity
  P = presented matching Page or none, T = pending navigation, X = voluntary reveals
  keep native input paths separately, never initialise from the caret
  no selection → ordinary flow, no projection or extra lookup

toggle → validate uninterrupted row and borrower
  add or subtract only its live contribution from MentionSource.groups
  resolve (owner, Property, Segment) at the installed state
    require nominated header, exact current key, membership and native anchor
    trace approved owned path, keep unmounted targets, count unresolved roles separately
  U order → approved role path and sibling ranks, scalar start, end, Property ID, Segment ID
    point uses the same gap twice, coincident identities keep distinct positions
  empty K → Full view
  empty U → release effects and X, clear R and T, keep valid checks, report no locations
  activation by user from no eligible demand → request U.first immediately
  otherwise preserve surviving R and P independently, update affected portions only
~~~

**P1 · Mixed content and order.** Determine Page presence from logical owned principal structure, including unmounted Tabs. Approved order is authored principal sequence, expanding Tab rows in Tab order. In a mixed Document retain direct Text and Containers in place, admit their matches at native positions and apply the same contextual bands to matching Text there. Keep unrelated direct roots natural, so S2 never silently hides non-Page content. Extending omission to those roots would need a separate decision. When there are no Pages, reduce **all** owned principal roots together without synthesising a Page. Specialised paths follow P2.

## B · Resolve roles without flattening ownership

**P2 · Approved role order and provider responsibilities.** A rendered order or ownership edge alone cannot decide scholarly reading order. The order below is approved. A satellite reference belongs to its own Text. A use, link or anchor never manufactures a second reference.

| Existing contract and limitation | Approved placement, compression and reveal |
| --- | --- |
| [Ink Page, Tab, grid and cell roles](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/ink-repertoire.mts#L135-L185) and [selected Tab mount](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/ink-repertoire-html.mts#L20-L75). The [current walk](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/concertina-page.mjs#L48-L87) only recurses simple Containers. | Traverse grid and [table](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/ink-rich-views.mts#L176-L190) rows then cells in owned sibling order. Preserve cell widths, columns, labels and table semantics. Fold a whole unmatched row with a provider-owned cue. Within surviving rows fold cell contents while retaining cell shells. Lists retain item sequence and markers. Compress only exact native Text surfaces. |
| [Notes](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/ink-repertoire.mts#L57-L64) are distinct Page-owned edges with [independent native hosts](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/ink-rich-views.mts#L245-L256). | After each Page body, visit head, foot, left and right edges in that used order, then each edge’s owned sequence. A Note-only hit keeps its Page, label, edge, ancestry and native editing. Reduce unmatched groups in place. Leave explicit anchor relationships intact. No duplicate hits from note links. |
| [Gloss](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/gloss.mts#L32-L62) has an independent content root. [Logical traversal](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition.mts#L208-L223) skips [local reference subject roles](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/core/local-references.ts#L59-L88). [Flint](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/mutable/providers/flint-gloss.mts#L542-L552) opens a [separate occurrence](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/mutable/providers/flint-tabs.mts#L603-L610). | Propose a labelled Gloss section after principal traversal, in Document Gloss membership order, once per owned root regardless of uses. Include unused resident Glosses. Extend existing logical subscriptions privately for admitted Gloss children and membership, deduplicated by owner and Text. Never walk relationship endpoints. Borrow a scoped native Gloss host from the invoking Flint provider, with that same lease and existing [ordered view](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition.mts#L701-L704). Reduce its children locally, release only this borrow. No commandeering another open Gloss, independent draft or pane. |
| [Surface, media and retained roles](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/ink-repertoire.mts#L135-L189) have different native presentations. Borrowed mounts can repeat an identity. | Preserve media controls, live interactions, active face and ownership. Provider supplies exact child route, reversible reveal and admissible fold unit. For [faces](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/ink-rich-views.mts#L18-L42) use authored face order and native change without focus. Retired material, opaque providers and ambiguous peers supply no fabricated live Text. Report missing support, keep affected branch accessible and count unresolved placements. |

A Gloss-only union with all Pages omitted must still expose the Gloss in its own host. Alternative placement at the first use would make unreferenced Glosses unreachable and moves order when uses change. Extend only the existing Edition composition and local providers for exact mount association, authorised paths, protected input, reversible cues and release. No generic SDK adapter registry. Existing membership alone does not prove delta delivery for Gloss children, reversible face selection, or safe editing across independent mounts. These are **construction obligations**, not demonstrated capabilities. If a provider cannot supply them, return the exact missing boundary before adoption. Preserve [satellite meaning](../satellite-block-reconsideration-i/ontology.alg.md), [Gloss authoring](../../semantica/implementation-register.xml#IMP-I-034) and [contextual Notes](../../semantica/implementation-register.xml#IMP-I-036).

**P2 binding.** The invoking Edition retains its exact lease, owner, epoch, publication and occurrence at borrow. Check all of them and current Gloss membership on admission, reveal and input. Mount the ordered provider in an independently labelled host through that Edition. Never resolve through the active file. Revoke this mount alone on loss, even if no principal Page survives. A repeated Gloss use contributes no extra hit.

## C · Reduce the Document and transfer the one Page

**P3 · Approved current Page rule.** Use the top reading edge of the invoking scrollport, in pane-local CSS pixels, independent of R. Prefer the matching Page crossing that edge. Otherwise use the first visible matching Page below it. Break overlaps by closest leading edge then authored order. This keeps a partly read Page until its trailing edge leaves, unlike greatest-area selection which can oscillate as the winner shrinks. An explicit navigation target wins until the next actual manual movement. A Tab row contributes only its displayed Page. Never switch Tabs merely because a hidden child matches.

~~~algorithmica
derive after admission or affected change
  protect actual native input paths and X before any omission
  no eligible location → ordinary view throughout, including empty or unsupported union
  no Pages → reduce all root branches, materialise only demanded survivors and cues
  Pages present → independently derive which Pages lack any eligible selected hit
    hide unmatched unless preference says show, explicitly revealed, protected or unresolved
    folded Page → actionable cue at its position, never delete a logical child
    Tab row → retain Tab controls, fold only unmatched Page bodies in their own slots
    matching Pages other than P → ordinary internals
    P → preserve shells, reduce branches bottom up in their provider
  retain ancestors of matches, protected input and explicit expansions
  fold maximal unmatched subtrees, expose one control per independently addressable region
  for each surviving matching Text → one native representative
    prefer R if in this Text, else first local hit in authored order
    natural short Text, otherwise one band with about two computed lines on each side
    use native requestFragments, existing preview, current wrap and scale
    above and below → independent native buttons keyed by placement, representative and side
    upper open → start at zero, lower open → end at current natural height
    recompute the single continuous interval from live geometry on each change
    missing box → whole Text, report actual point gap or geometry pending

on actual pane scroll, including thumb, wheel, touch and ordinary keyboard movement
  supersede pending directed scroll, never write K or R
  Measure → reuse viewport reading and current mounted Page edges
    for nested Pages measure only invalidated visible candidates in this pane
    missing geometry → keep last still-valid P, request next valid layout sample
    unmatched or expanded region alone visible → P absent, keep omissions and session
    else choose matching Page by P3, ignoring offscreen input pins
  Layout → if P changes revalidate the same user movement and candidate
    capture surviving native landmark, release old internal bands before acquiring new
    apply new Page reduction and independent omissions in one ordered pass
    never follow R or call reference navigation during a scroll handoff
  remeasure after writes → compensate only the measured displacement of the landmark
  remount → read latest logical modes before first presentation, reattach eligible P
~~~

**Approved landmark rule.** Reuse [Measure and Layout](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/html/block-viewport.ts#L323-L417). Prefer the leading visible surviving Block edge or visible native line gap in the new Page. When the actual line is about to disappear, preserve the corresponding fold cue or clipping boundary, else nearest surviving sibling edge. Convert the measured change to scroll units once. The viewport alone writes `scrollTop += newEdge − oldEdge` within real bounds. Never add the ordinary row correction to this compensation. If movement, mount identity, scale, width, input or order changed meanwhile, discard the correction and measure again from the real position. No saved-offset replay. End-of-content clamping or a vanished landmark can prevent exact continuity. Report that case in evidence.

Latch the winner for this movement through reflow. Consume only a matching self-write at the actual clamped position in its frame generation. A fresh user gesture or differing observed offset always wins. Geometry changes alone refresh bands and demand, without electing a competing visible Page. If the winner actually retires, choose again from settled visible candidates once, without a return jump. Keep no offscreen Page compressed merely because it contains R. A manually opened unmatched Page remains ordinary and can occupy the entire pane.

<a id="scroll-correction"></a>
### P3 · Preserve progress across changed heights

[Footnotes](footnotes-review.md) · [Rome](rome-review.md) · [sustained return](scroll-loop-review.md)

~~~text
On a real scroll elect among displayed Pages. Keep R and Entity choices.
Before changing a fold record the surviving reading edge in the invoking pane.
  Leaving the last match → preserve the visible successor if possible.
  Returning → prefer a surviving visible sibling where applicable.
  If clipping would lift the entire long excerpt out of sight,
    retain its own trailing edge even with the successor offscreen.
Capture current movement, target, pane dimensions, top and effective CSS zoom.
At the first participating resize consume this witness once before paint.
  Reject changed ownership, movement, size, zoom or invalid geometry.
  Reject changed top except native shrink from beyond the new end
    to a lower top within one local CSS pixel of that rounded end.
  Apply (new edge − recorded edge) / zoom in pane scroll units.
Wheel or touch input supersedes pending correction. A later crop needs
its own current witness. Never accumulate corrections from stale layout.
~~~

The one-pixel tolerance accounts for rounded height readings against fractional scroll positions. It does not authorise reversing movement away from the end. Use existing mounted geometry and observer delivery. No input polling, Document capture or persistence.

### V1 · Approved shared HTML

[BlockViewport](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/html/block-viewport.ts#L17-L35) admits [one mounted transient row](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/html/block-viewport.ts#L466-L489). [Ordinals and prefixes](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/html/block-viewport.ts#L87-L128), [spacers and mount demand](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/html/block-viewport.ts#L220-L305) and [remount](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/html/block-viewport.ts#L511-L540) remain authoritative offscreen. Page A, omitted B and compressed C can need different simultaneous contributions. Hiding B in CSS leaves its offscreen spacer. Deleting B from `setChildren` corrupts authored order and reveal. Keeping everything mounted defeats virtualisation.

The [overview port](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-ports.mts#L230-L246) reports mounted Text and scroll fractions. It cannot own absent row geometry or apply reversible substitutions. Retain the viewport’s existing frame and measurement owner.

**Approved minimum extension** in `html/block-viewport.ts`, wired through the existing [role mount](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/html/views.ts#L903-L924). Generalise the private implementation of R1 under one exclusive, revocable occurrence claim. Retain `beginTransientExtent` as a compatible one-row entry. Refuse competing claims. No SDK, Core, general observer service or extra input pin.

~~~algorithmica
viewport.beginTransientRows(owner) → refused | scoped handle
  owner.mode(rootRef) → ordinary | temporary | cue, pure lookup from Edition state
  owner.mountCue(rootRef, host, lifetime) → provider control and scoped cleanup
  owner.onReading(sample) → read-only mounted edges and movement generation
  owner.onLoss() → revoke only this viewport binding
handle.change(changedRootRefs, landmark?) → queue one existing frame reconciliation
handle.invalidateOrdinary(rootRef) → forget damaged ordinary estimate even offscreen
handle.release() → clear projected contributions, registrations and pending work
~~~

The viewport owns the samples, measure phases and scroll correction. A landmark is a short-lived request for the owning view to measure the same native edge before and after layout, never a caller-supplied extent or scroll destination. Send only current pane rows and generation. Edition supplies semantic decisions, cue rendering and mount-local cleanup. For an already resident native row retain its wrapper when expanding or protecting input. For an absent cue row materialise only its control when demanded. Replace the control with the registered native child on reveal. Existing `reveal(ref)` and input pins take precedence over cue-only demand. The Edition gate exposes the path before hit testing. An unsupported or unsafe substitution stays native with truthful status.

~~~algorithmica
entry or structural change → align temporary modes by owner-qualified root identity
  initialise existing extent directory using current mode for each root
mode change → update affected prefixes only, keep ordinary estimates separate
  cue → positive control footprint, provisional viewport estimate until measured
  temporary → real in-flow compressed extent or provisional estimate before measurement
  ordinary → valid ordinary estimate or viewport default pending natural measurement
each phase change, invalidation, retirement or handback
  discard pending sample and prior registration before changing presentation
  bind observer to exact wrapper, mode and fresh registration at observation time
  check again at delivery, Measure and Layout against live order and generation
  cue or temporary sample → projected prefix only, never ordinary heights
  retiring modified root → retain logical mode, discard transient geometry on loss
  restore → use uncontaminated estimate, accept fresh positive ordinary H′ only
    re-register ordinary stream, reject pre-isolation normal and stale temporary callbacks
~~~

Keep [D7 generation isolation](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/html/block-viewport.ts#L423-L465) across every touched row. Width, fonts and scale invalidate affected estimates by epoch, including absent roots. Hidden edits invalidate only the owning root and dependants. Never let a stale normal delivery overwrite H′ on the same wrapper. The [approved Q1](qualification.md) must distinguish multiple simultaneous modes, two different restored heights and an untouched neighbour.

## D · Navigate, expand and edit

**P4 · Cursor decisions.** Retain the approved successor at the old position, falling back to the final predecessor if R disappears. Preserve surviving identity over insertions and changes to its ordinal. For activation without a prior cursor, display ordinal zero until the first destination commits. If U had become empty and an edit introduces the first match, show the union locally without scrolling or inventing R. Next starts first, Previous starts last. Report a pending destination separately from the committed ordinal.

~~~algorithmica
activate or step(direction)
  refresh live identity and order, empty → ordinary status
  next index = (index(R) + direction + size(U)) mod size(U)
  one hit → either direction returns to that hit, including after manual scroll
  T = identity, request generation and destination, re-resolve before each effect
  fast repeated step → advance from latest in-flight target and supersede its callbacks
  ask provider whether switching would actually disrupt composition, drag or native input
    preservable interaction or dormant caret/bookmark → proceed
    unavoidable conflict → keep R and P, show requested ordinal and Retry, no delayed jump
  Gloss target → use the scoped provider route from B, no principal root substitution
  principal target → demand exact root via viewport.reveal within its mount window
    activate Tab/face through provider without enter, focus, restore or synthetic input
    preserve dormant native bookmark and ordinary editing destination in original occurrence
    if offscreen, align owning row in this pane before reveal demand expires at Paint
  expose exact path, transfer P if Page target, use native fragments for fine movement
  successful presentation → commit R = T, clear T
  genuinely unavailable → report failed identity, leave committed R unchanged
    next step scans from failed position, bounded by one circuit with no automatic loop
  real input, manual movement, new request or loss → cancel stale work and pending retry
~~~

Use [Tab show without focus](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/ink-repertoire-html.mts#L20-L75), [face activation](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/ink-rich-views.mts#L18-L42) and [pane-local reveal](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/concertina-bands.mjs#L86-L133). Expose these locally to this Edition only. [Mention navigation](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-context.mts#L213-L225) restores a selection and cannot serve unchanged. Preserve a dormant position by native identity and rebased gap through unmount. Never treat a prior focus or ordinary selection as a conflict. Do not replay the bookmark on the destination. A missing safe native preservation path needs separate review.

**P5 · Voluntary reveal.** Provide a labelled button at each folded unit, including each omitted Page. Use owner, parent, role and child identity within this borrow. Adjacent units remain independent. One activation opens the whole region in place, another requests collapse. This costs more cue space than one combined count but keeps independent targets stable across insertions. Replace the [generated cue](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/concertina-page.mjs#L154-L174) with a provider-owned control outside editable Text.

~~~algorithmica
expand(region) → verify live identity, add to X, demand native branch without focusing Text
  expose original children and ancestors, wait for actual mount and layout before hit readiness
  retain button focus on the equivalent collapse control, never replay a gesture
  expanded unmatched Page remains ordinary, no second internal Page projection
collapse(region) → remove only this intent, recompute with current U and input protection
  live input inside → delay actual folding until safe, never hide active input
edge action → toggle only that side, preserve the other edge and reading landmark
  temporary input expansion or natural Page handoff suspends clipping only
  retire inapplicable edges on representative, placement or actual clipping change
X survives handoff, remount and union changes while the same unit stays foldable
  new match in region → consume redundant reveal, show it under normal matching rules
  deletion, changed parent/role, empty U, Full view or close → discard affected intents
native first press → protect actual Text and path, open full Text if needed
  keep the real click, caret, drag, directed selection, IME, Undo/Redo and manual Save
  reveal folded destinations through native gates before input reaches them
safe exit → remove only input protection, recompute against latest U and X
~~~

**P6 · Preference and restoration.** Put “Hide unmatched Pages” in Entity List, initially checked. Keep it only for this Window, including through Full view. Closing resets it. Showing all temporarily masks Page omissions without discarding valid reveals. No preference write. Hide the control in a pageless Document. On Full view or close preserve the current surviving reading or editing landmark after real movement. Reuse the old ordinary offset only if there was no subsequent movement, input or layout damage and it is still valid. While active expose the last ordinary value to [Workspace capture](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/mutable/providers/flint-tabs.mts#L468-L474). No new field or automatic write.

## E · Maintain the live union

~~~algorithmica
installed membership delta → read affected groups once after publication settles
  last nominated Property for key gone → revoke handle and check, even across Undo
    returning row starts unchecked, other live keys and R survive where applicable
  passage loses last selected location → fold when unprotected under current policy
  new reference to still-selected key → insert into U and update its ancestor counts now
    remove obsolete omission or reveal, update represented branch without moving R or scroll
  preserve native identity on moves, update both source and destination even with same header
anchor rebase → repair ordered slice of affected Text and current preview only
structural change → reconcile affected paths, installed ranks and Page presence
  first or last Page → switch derivation, retain valid K, R and X by identity
layout only → invalidate affected geometry and root estimate, never rebuild membership
Full view → discard edge intentions, cancel T and frames, clear K R P X, release projection and restore, retain Window
close or actual source/owner/epoch/publication loss → also abort borrow and release subscriptions
~~~

Use [existing logical demand](https://github.com/argimenes/mutable-os/blob/c75d54ce243fe42f66ef77c8dfd58378ac77ce22/metamorphosis/chrysalis-i/extensions/edition-mentions.mjs#L65-L143) and private Edition placement delivery. Attach order to existing logical subscriptions during their traversal, including structural reorder with unchanged keys. The current walk omits satellite roles, so extend the demanded reader set only for admitted native roots. First demand can inspect the logical tree and headers once. Keep only per-subscription ranks, selected identities and paths, per-root mode differences, current reveals and mounted geometry. Initial ordering costs O(H log H) for H selected locations. Omission setup and release may touch all affected roots. Bulk initialisation can use the existing linear directory build. A single measured row updates a logarithmic prefix. Structural changes may rerank the tree. Membership changes can shift the ordered array. Ordinary typing costs follow affected Text, annotations and dependent layout only. No per-keystroke tree walk, whole-Document snapshot, unrelated label request, persistence, indexing or new transport.

The [qualification plan](qualification.md) covers these changes together. [DW-054](../../semantica/deferred.md#dw-054-pivot-historical-authoring), [DW-078](../../semantica/deferred.md#dw-078-satellite-follow-on) and [DW-080](../../semantica/deferred.md#dw-080-gloss-interface) retain their dispositions. No new implementation acceptance or deferral.

## Glossary

A [Document](../../ontology/glossary.md#concept-document) supplies logical ownership. An [occurrence](../../ontology/glossary.md#term-occurrence) is a single presentation. A [Segment](../../ontology/glossary.md#term-segment) identifies one placement. A [gap](../../ontology/glossary.md#term-text-gap) counts scalars from the start of the current Text. A [viewport](../../ontology/glossary.md#term-viewport) is the visible region in one pane.
