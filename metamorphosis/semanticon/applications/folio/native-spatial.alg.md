# Folio C · caller journeys

**[Spatial Scry I](../../../verification/folio-c-native-spatial-semantics/spatial-scry-i.smp) approves direct A1–A4, IMP-I-026. The [II commission](../../../verification/folio-c-native-spatial-semantics/spatial-scry-ii.smp#Construct-Spatial-Scry-II) authorises adjustment and review under IMP-I-028. Later approvals cover A1–A4, B1–B3 and [IMP-I-033 C1–C2](#imp-i-033--c1-and-c2) within their respective scopes. Earlier baseline descriptions remain historical.** [Decision ledger](../../../verification/folio-c-native-spatial-semantics/README.md) · [Candidate Semantica](native-spatial.proposal.xml) · [Canonical presentation](presentation.stx) · [Historical caller](../../../verification/folio-c-native-spatial-semantics/history.alg.md). The amended proposal uses the accepted tree `963bc6a6c3ebd7c6bf0f43474ba6cd55077d8762`. Current boundary below describes the baseline. No changes to F1 extraction or F2 break policy.

[Accepted direct timeline and source correspondence](../../../verification/folio-c-native-spatial-semantics/spatial-scry-review.md) cover I. [II caller timeline and costs](../../../verification/folio-c-native-spatial-semantics/spatial-scry-ii-review.md) trace the adjusted passage, current Find and exact-set admission from published integration 712604b4.

## A · Link the text the reader actually selected

**Current boundary.** [Folio open](../../../chrysalis-i/mutable/providers/folio.mjs#L226-L255) obtains a Cabinet client and lease after proof, with a distinct read-only preview path. [F2](../../../chrysalis-i/mutable/providers/folio-spread.mjs) maps a single DOM selection through a current occurrence and exposes a cue. That JSON is feedback. It lacks a revocable command, original direction and a grant. Preserve the actual occurrence privately. Never grant through a DOM attribute.

[Flint](../../../chrysalis-i/mutable/providers/flint-context-menu.mts#L148-L271) has a TextSurface, context host, Edition walk and inspection. [Contextual Scry](../../../chrysalis-i/mutable/providers/scry-context.mts#L51-L166) needs both a single-use source offer and editionPorts.passages. [Desktop admission](../../../chrysalis-i/desktop/host.mts#L290-L300) tests availability first. Folio publishes neither. [PassageCapture](../../../chrysalis-i/extensions/edition-ports.mts#L134-L204) also requires find, label, preview and restore. The [Scry source](../../../chrysalis-i/mutable/providers/scry-source.mts#L70-L97) and [window placement](../../../chrysalis-i/mutable/providers/scry-window.mts#L79-L190) depend on [PresentationInspection](../../../chrysalis-i/html/text-view.ts#L41-L75). A plain reading DIV has no such implementation.

**Approved narrow adaptation.** Keep existing Flint admission intact. Compose a private, nonpersistent contextual Scry entry for Folio with a dedicated scoped selection capability through existing Desktop publication and source lifetime mechanisms. Require the actual Folio publisher, active bound client, live application instance and a one-use offer from this selection. Consume it once with sourceId and abort on loss of either participant. Share the [workstation](../../../chrysalis-i/mutable/providers/scry-workstation.mts), input, queries, confirmation and review logic. Factor only the private source placement and enabled actions from the existing host-specific shape. The Folio presenter supplies clipped selection rectangles, focus handback and a docked narrow fallback. No fabricated TextSurface, global loosening of requires, generic passage publication, duplicated search or hidden Flint mount.

The [handback](../../../verification/document-instantiation-ii/approval-and-handback.smp#Folio-C-Handback) revises the [balance overlay](../../../verification/algorithmica-balance-gate-i/folio-a.alg.md). Use A1, A2, direct A3 with all existing fields and A4. II now adds adjustment and review. [Composition](../../../chrysalis-i/mutable/app.mjs#L87-L99) currently authorises only contextual Scry for Entity creation. No expansion follows from investigation.

## A1 · Capture before focus moves

[Stored reader](../../../chrysalis-i/mutable/providers/folio.mjs#L226-L255) supplies the actual client. [F2 selection](../../../chrysalis-i/mutable/providers/folio-spread.mjs#L16-L53) supplies prefix conversion. F2 orders endpoints and can merge touching frames. A command needs direction and both original endpoint owners before that merge. Keep F2 copy and Flint reselection available independently.

~~~algorithmica
import { LiveNativeClient } from "../../workspace/resource-routes/behaviour.alg.md"
import { DirectedScalarSelection } from "../../editor/text-and-coordinates/behaviour.alg.md"
import { KnowledgeAddress } from "../../persistence/knowledge/behaviour.alg.md"

type Capture = {
  client: LiveNativeClient             // issuing Folio client with current stored binding
  epoch: resident load identity        // a reopen can share owner and wording
  occurrence: page, frame, generation // one visible reconstruction mount and its current slice
  original: DirectedScalarSelection   // qualified Block and owner revision, anchor then head
  wording: exact native substring     // independent of query, never persisted by this interaction
}

operation captureSpatialPassage(client, selection, occurrence): Capture | Refusal
  require active stored Folio client with reading admission, safe current occurrence, one nonempty DOM range
  retain exact Cabinet activation, binding, qualified owner, Leaf, page and frame generation
  reject import preview, original PDF, unsafe placements and cross-frame selection before F2 merges
  require anchor and focus inside this occurrence's native text, excluding chrome
  [lo, hi) := current frame slice in its Block editor
  require painted text == editor.readRange(lo, hi)
  for endpoint in [selection.anchor, selection.focus] in that order
    u := UTF-16 length of text from frame start to endpoint through nested runs
    v := editor.unitAt(lo) + u
    gap := editor.scalarAt(v) where defined
    require lo <= gap <= hi and editor.unitAt(gap) == v and complete Character boundary
  [a, b) := sorted gaps for reading only
  require a < b and editor.readRange(a, b) == selected text
  return private Capture at current epoch, occurrence and revision with both directed gaps
on explicit Scry invocation with unchanged Capture
  issue one private unused offer bound to this publishing instance and selection
~~~

## A2 · Consume once and withdraw

[Desktop admission](../../../chrysalis-i/desktop/host.mts#L288-L300) checks required publications. [Contextual Scry](../../../chrysalis-i/mutable/providers/scry-context.mts#L51-L100) already consumes an offer but requires Edition passages. The private publisher and presenter below are local adaptations for direct Link. A cue, source ID or typed address alone cannot supply them.

~~~algorithmica
on invoking Scry with an eligible current selection
  require the stored mount’s private spatial selection port published by Folio via ctx.publish
  launch a private nonpersistent presenter requiring that port, sourceId = Folio instance
  on failed launch revoke only this offer and return focus
operation takeSpatialOffer(invocation, offer): restricted session | Refusal
  require Desktop admission for actual live Folio publisher and receiving instance
  require invocation.sourceId == issuing instance and offer belongs to that publisher
  require offer unused and capture current
  consume once before lending access                  // no asynchronous gap or reuse
  bind lifetime to source, receiver, installation, binding and local cancellation
  borrow scoped Knowledge reader for investigation, keep editor and all mutations at Folio
  enable Link and review submission only with separate current authoring admission
  on loss of edit eligibility withdraw pending write intent, leave eligible investigation available
  place beside visible source or dock below with quote, else release and refuse
  initialise adjusted := original, query := wording, following := true
  first slice → Cabinet Linked Text initially, fixed passage, no review or creation routes
  II → expose adjustment and explicit review under their own guards
  focus Find Entity and begin lookup

current(capture) requires same Cabinet activation, live client, binding, epoch, owner, revision,
  visible generation, Block, safe slice and exact text at captured and adjusted ranges

on authoring, Undo or Redo changing this exact editor revision
  if synchronous notification of this guarded Link then retire the capture and settle that call alone
  otherwise withdraw immediately even if wording later returns
on unrelated independent Flint edits or Save → no source transition
on page turn, remount, hidden source, lost reading admission, withdrawal or close
  revoke unused offer and dependent session, abort reads and pending consent
  release own previews, listeners and reader, discard late results
  return eligible focus or reader heading without restoring obsolete selection
on zoom or reflow retaining current capture
  refresh demanded geometry only
on Escape or Cancel
  dismiss active layer, release its temporary work, restore eligible focus
~~~

The [source port](../../../chrysalis-i/mutable/providers/scry-source.mts#L70-L97) also needs live demand, preview, review and restoration. The [Graph reader](../../../chrysalis-i/mutable/graph-gateway.mjs#L198-L205) supplies none of those. In the existing-Entity slice keep the [creator restrictions](../../../chrysalis-i/mutable/app.mjs#L87-L99) and exclude creation, completion and replacement on every input route.

**Direct binding.** The [Folio owner](../../../chrysalis-i/mutable/providers/folio.mjs#L211-L255) installs the private selection publication only on a verified stored mount. The selection offer lives inside that publication until consumed or withdrawn. The [spread presenter](../../../chrysalis-i/mutable/providers/folio-spread.mjs) owns clipping, selection and release. The private contextual presenter borrows a scoped reader and supplies the workstation with source-specific positioning, focus return and the restricted actions. Before releasing the spread or client, withdraw that generation and abort its consumers. A late completion cannot displace a new publication. When no safe preview path exists, preserve the quote and explain the limitation. No public SDK, generic Edition or Core change is proposed.

## A3 · Separate the lifetimes

Reuse the [lookup and ranking rules](../../instruments/entity-linking/behaviour.alg.md#L285-L301), [field defaults and Reset](../../../chrysalis-i/mutable/providers/scry-workstation.mts#L218-L253) and [edge motion](../../../chrysalis-i/mutable/providers/scry-source.mts#L23-L68). Every suspension checks lifetime, source and the relevant request or intent before and after it. Obsolete work cannot publish or clear a successor's state.

~~~algorithmica
on explicit edge motion outside review
  candidate := adjustScryPassage(editor, adjusted, Character or Word motion)
  if absent or outside slice then announce limit and keep prior state
  else replace adjusted preserving direction, invalidate pending consent and preview
       if following then update query from adjusted wording and search on change
on query composition start
  invalidate results and consent, leave provisional typing to IME
on committed query edit
  following := false, search new query without changing either passage
on Reset
  following := true, search adjusted wording if changed

on lookup, filter change, paging or Retry
  retire prior page request, settlement and nomination, invalidate pending consent
  use Cabinet saved Linked Text or Opened Document live membership as selected
  use canonical Name or Alias with applicable scope, explain unavailable field fallback
  preserve existing match, sort, order, eligible scope, paging and cancellation
  never infer nomination, uniqueness or a provisional association from any page
  accept only this request's page, observation and coverage while current
  distinguish partial, empty, unavailable and retryable results
on eligible row nomination
  replace intent, retain qualified Entity and current observation, never write
  if qualified nominee changes or disappears then clear review checks and reclassify
~~~

[Search](../../../chrysalis-i/mutable/providers/scry-workstation.mts#L442-L524) can reuse live membership across requests. A nomination cannot outlive its supporting observation. [Double-click](../../../chrysalis-i/mutable/providers/scry-workstation.mts#L618-L641) requires the same mounted row, record, click intent, qualified nominee and enabled action. In review it can only nominate. Direct keyboard routing follows [the actual commands](../../../chrysalis-i/mutable/providers/scry-workstation.mts#L1149-L1176).

~~~algorithmica
IME composition or repeating confirmation → no command
Enter on unselected result → nominate only
outside review with current nominee and enabled Link
  Enter in query or on nominated result → direct confirmation
  Enter on command pad → confirm only if Link explicitly designated
in review → result gestures only nominate, Space toggles the focused eligible check
  Enter on Find → search only
  activate focused Link count button by keyboard or pointer → reviewed confirmation
no enabled action → no implicit creation or replacement
~~~

### Duplicate choice shared with Scry

Apply the [operation policy](../../instruments/entity-linking/behaviour.alg.md#shared-duplicate-policy) to direct and reviewed Link. Preserve [Standoff plurality](../../../chrysalis-i/core/standoff.ts#L581-L598). A checkbox governs this invocation. No schema or native uniqueness rule follows.

~~~algorithmica
on invocation → Do not duplicate Links := checked
classify(candidate, target, policy)
  require eligible local target and ordinarily valid, current native extent
  if policy is unchecked → eligible, omit duplicate lookup
  inspect relevant typed native Entity references at this editor revision
  compare qualified target and WHOLE native extent, including every Segment
    for this one-range candidate require a single matching range, same qualified Block and [start,end)
    never compare excerpt, clipped fragment or one Segment inside a larger Property
  proven different target OR proven different whole extent → disregard even if the other comparison is unknown
  exact match → skip candidate and disclose existing Link
  indeterminate relevant comparison with no proven match → disclose and withhold this candidate
  otherwise → eligible, including intersections and different Entities at equal extent
on policy change → invalidate consent, clear all review checks and reclassify, never silently add a checked member
  disclose exclusions and revised count, require fresh confirmation
~~~

Classify by qualified native Property on touched Blocks, resolving full extents even outside the visible slice. Identical ranges in repeated views of one Property count once. The default skips a duplicate before consent. A target with unresolved authority always fails native admission, regardless of the checkbox.

### Reviewed selection

Reuse [owned traversal](../../../chrysalis-i/extensions/edition.mts#L194-L210), [literal discovery and generation membership](../../../chrysalis-i/mutable/providers/flint-reviewed-mentions.mts#L114-L216) and [check management](../../../chrysalis-i/mutable/providers/scry-reviewed-mentions.mts#L157-L193). A frame page has no authority to define a search subtree.

~~~algorithmica
on Review other mentions with current local nominee
  freeze adjusted as pinned original, check it only if eligible
  initialise Document, whole words on, case insensitive, additions unchecked
on review term, scope or match change
  cancel Find, discard generation and additions, preserve original's explicit check state
  invalidate consent
on explicit Find
  traverse registered owned text in scope once, recheck source across yields
  retain literal hits by Block and scalar interval, excluding rediscovered original
  apply whole-word and case options per Block, never join Blocks or search PDF text
  preserve each exact case variant, report skipped and unreadable content
  publish only latest completed generation, failed walk attests none
  classify by current target and policy, never exclude solely for overlap
  render excerpts on demand, preview only eligible mounted intersections
  off-page → show excerpt and page when known, keep original pinned and visible
    no Leaf turn, focus substitution, automatic check or hidden mount
on explicit bulk selection across all result pages
  require current target and generation, no unreadable portion
  candidates := eligible additions plus eligible original only if still checked
  require unchanged nomination and policy for pending bulk request
  replace checks with candidates
on individual check change
  invalidate consent, allow verified eligible members even under partial coverage
on Clear
  invalidate consent and clear all checks including original
on Back
  retire review generation, checks and preview, return to single Link
~~~

[bulkChoices](../../../chrysalis-i/mutable/providers/scry-reviewed-mentions.mts#L13-L23) keeps the Flint overlap rule. The Folio path uses whole-reference classification in the [row exclusions](../../../chrysalis-i/mutable/providers/flint-reviewed-mentions.mts#L81-L110) and permits overlapping choices. Unreadable coverage blocks a claim of complete selection. A known exclusion alone need not block other eligible choices. [Nominee changes](../../../chrysalis-i/mutable/providers/scry-reviewed-mentions.mts#L276-L289) cancel inherited checks. The original is a separate pinned object. Even an original-only reviewed submission requires a completed Find under [current submit rules](../../../chrysalis-i/mutable/providers/scry-reviewed-mentions.mts#L108-L118).

### One consent boundary

[confirmScryMention](../../../chrysalis-i/mutable/providers/scry-operations.mts#L45-L68) resolves the Entity. The caller must supply [observation checks](../../../chrysalis-i/mutable/providers/scry-workstation.mts#L780-L814) and [current intent and write callbacks](../../../chrysalis-i/mutable/providers/scry-workstation.mts#L849-L880). The writer cannot infer consent from an address.

~~~algorithmica
operation confirmSpatialLink(gesture, session, target: KnowledgeAddress)
  require current eligible Entity nominee, idle, live binding and explicit action outside composition
  Direct := explicit Link, admitted keyboard confirmation or guarded double-click outside review
  Reviewed := displayed count and Entity confirmed for nonempty checks in current generation
  require matching mode and gesture, freeze intent, adjusted range, target and observation
  freeze duplicate policy, exact instance, epoch, revision and frame generation
  if Reviewed then freeze completed Find generation, count and each checked member
    include the pinned original in the submission only if checked, retain its presentation regardless
    freeze actual hit identities, Block, directed gaps and wording
    across pages, never infer membership from matching text or cardinality
  mark busy
  await confirmScryMention with
    current := same live session, intent, source, mode and frozen choices
    checkObservation := validate canonical consistency and exact target membership
                        then applicable saved observation, reject stale evidence
    write := synchronously admit below after last current check
  on changed observation retire only matching results and offer Retry
  on refusal explain, release busy state for this attempt without automatic retry

synchronous admission under current owner, expected revision and combined lifetime
  require same qualified target in issuing Cabinet and current exact source
  Direct   → one adjusted passage
  Reviewed → only pinned original or actual members of this completed Find
  require current owned eligible Blocks, exact wording, positive whole Character ranges
  compare current intent, target, policy and exact checked identities with frozen submission
  recheck ordinary eligibility and classify each submitted extent at this same revision
  any mismatch, refusal or new exclusion → cancel entire submission and explain
    never silently shrink, swap or reselect even if count is unchanged
  require same completed Find object and exact checked members even at equal count
  preserve unrelated emphasis
  require live lease and final edit grant for every participant inside the writer guard
  during own guarded call distinguish its synchronous revision notification
    Direct   → writeInkRange with entityReference and qualified target
    Reviewed → one lease.semantics.createRangeProperties for all placements
  always end own-call guard, never exempt another revision
  on pre-effect refusal publish no placements
  on uncertain effect preserve the diagnostic and existing recovery, never repeat automatically
  on success invalidate old capture, announce count, release interaction, hand back focus
~~~

[Scry authoring](../../instruments/entity-linking/behaviour.alg.md#shared-duplicate-policy) owns the duplicate choice applied here. [writeInkRange](../../../chrysalis-i/mutable/providers/flint-context-menu.mts#L38-L46) does not supply it. [Flint's batch call and own-write guard](../../../chrysalis-i/mutable/providers/flint-context-menu.mts#L220-L266), [lease admission](../../../chrysalis-i/application/lease.mts#L253-L266) and [SDK contract](../../../chrysalis-i/sdk/standoff.ts#L208-L217) support one action with independent Properties. Validate touched Blocks only at commit. No second Document search.

## A4 · Follow the owner

~~~algorithmica
on committed text or relevant Property delta, including history replay
  for affected mounted Block slices only
    resolve affected cuts on text change, reuse current cuts for Property changes
    clip emphasis and Entity ranges to slice, discard empty intersections
    partition at distinct clipped boundaries, paint each text interval once with all marks
    retain authored identities across fragments, withdraw stale captures and previews
  reflect the checkpoint in eligible views of this editor only
on explicit Undo or Redo outside input and drafts
  require admitted current Document client and eligible command target
  dispatch registered history command at current epoch and revision or report refusal
on manual Save of active stored Document
  use current client's established file binding and native Save path
  respect actual receipt and dirty checkpoint, keep secondary coverage independent
on subsequent independent Open after Save, including Flint
  resolve fresh handles, compare authored Property, qualified Entity and Segment extents
~~~

[F2](../../../chrysalis-i/mutable/providers/folio-spread.mjs#L269-L300) currently filters for emphasis. Entity-only invalidation needs explicit adaptation. Highlight stays staged. For history follow [Flint's dispatch](../../../chrysalis-i/mutable/providers/flint.mts#L107-L118), [registered history](../../../chrysalis-i/application/commands.mts#L592-L600) and [Document replay](../../../chrysalis-i/application/lease.mts#L315-L321). [Folio Save](../../../chrysalis-i/mutable/providers/folio.mjs#L266-L277) already delegates to [resource Save](../../../chrysalis-i/mutable/resources.mts#L384-L398) under [Native Save](../../persistence/native-save/behaviour.alg.md#L57-L102). No selection state, checks, Graph mutation or automatic Save accompanies Link.

### Required subsequent recovery · spatial Entity creation

[Current creator restriction](../../../chrysalis-i/mutable/app.mjs#L87-L99) and [Scry recovery](../../../chrysalis-i/mutable/providers/scry-operations.mts#L68-L134) separate a Graph effect from native Link. Propose extending the already admitted contextual Scry participant through a separately reviewed explicit spatial source path. Its current Edition prerequisite remains binding until resolved. No creator grant to Folio or to the investigation presenter. If proper participant admission cannot be achieved, return the boundary for disposition. Flint reselection alone cannot complete spatial Scry.

~~~algorithmica
explicit Create in an admitted spatial creation session
  validate creation input and current Cabinet, reserve the exact existing Scry request
  refused before effect → explain, no Link
  uncertain → retain that request for explicit recovery under current admission
    never allocate a replacement request as a retry or auto-link an unknown result
  confirmed → retain exact qualified Entity even if original selection expired
  if capture and separate Link consent remain current → apply ordinary Link admission
  else show creation outcome, require fresh eligible selection and consent for Link
  failed Link or Document Undo never deletes a separately committed Entity
  release recovery only under its own confirmed link or deliberate dismissal rules
~~~

## B · References in this publication

**Who owns the answer?** A reader working before Save needs the current Document, including edits made through another eligible view of this exact editor. [Edition's existing projection](../../../chrysalis-i/extensions/edition-mentions.mjs#L16-L141) indexes header membership and Segment handles. [Demand and release](../../../chrysalis-i/extensions/edition-mentions.mjs#L143-L216) share the index across interested consumers of an occurrence. Folio does not receive a running Flint occurrence. Adapt this existing module to the Folio lifetime and a logical directory using [walkOwnedEditionBlocks](../../../chrysalis-i/extensions/edition.mts#L198-L212) and the [text and parent pattern](../../../chrysalis-i/extensions/edition.mts#L250-L265). Borrow the current reader and Cabinet identity independently. Resolve visible names in batches with existing delivery checks as in [associated Entity reading](../../../chrysalis-i/mutable/document-gateway.mts#L198-L246). Do not project saved membership into this live inventory. Qualify legacy values only under the actual bound Cabinet. Keep unresolved members visibly separate and ineligible for authored actions.

~~~algorithmica
on first disclosure or explicit focus
  subscribe to native membership once for the current reconstruction
  group active Entity reference headers by fully qualified target
  count unique Property identities per target in the Document
  on membership change patch affected rows, invalidate affected distribution
on demand for one Entity
  resolve each chosen Property to current Segments, retaining logical order
  for each visible or requested Block obtain its actual placements and current cuts
  intersect [a,b) with [start,end) only when max(a,start) < min(b,end)
  page membership := distinct Property IDs with any positive intersection there
  reveal candidates := ordered (Property, Segment, Block, page, frame, intersection)
~~~

No authoritative location for a point, missing frame, ambiguous target or invalid membership. Explain unavailable locations and retain independent Document access. Count live text-reference headers once including unplaced text, exposing unavailable locations separately. Keep whole-Block associations out of these text totals. One Mention spanning two pages counts once in the Document and once on each touched page. Two Segments of it on one page still count once there. Never sum page counts to find the Document total.

**Navigate.** Entity selection focuses its visible ranges, without choosing or removing a particular reference. Cycle previous/next by logical native order, wrapping with position announced. Use Block order, earliest current start, then authored ID as tie breaker. For a multi-Segment Property expose every part and choose one explicitly before reveal. If one Segment spans frames, offer its current pieces and choose the first logical intersection on initial reveal. On each request verify client, target, authored ID, live Segment and Block. Read the current range again, then use the existing frame index to reveal the right reconstruction page. Preserve independent Original unless Link pages is active. After mount recheck generation, epoch, revision and interval before centring the actual fragment and painting an active cue. A stale continuation aborts the pending jump. Never substitute a nearby word. Ordinary edits retain focus identity, invalidate touched positions and refresh on demand.

**Remove.** Initially permit one unambiguous single-range Entity Property only. Preview exact text, Entity and location. Require a separate confirmation. Recheck epoch, revision, owner, header, type, full target, Segment and range just before [removeProperty](../../../chrysalis-i/sdk/standoff.ts#L103-L122) under the same leased writer. Deleting the entire header has implications beyond one occurrence. Refuse shared or ambiguous extents in this proposal. Never remove the Entity, a Claim, another Mention or a coincident style. Undo restores the native action. Clear active preview on removal, preserve remaining focus if possible.

**Cooperation.** [CARDex](../../../verification/cardex-source-navigation-i/review.md) retains its saved discovery, explicit Open document versus Locate mention and [current admission](../../../chrysalis-i/mutable/providers/source-navigation.mts#L61-L85). Do not redirect saved rows to Folio, force Save or let a saved observation replace current membership. [Pivot](../../../chrysalis-i/mutable/providers/pivot-context.mts#L37-L125) currently requires Flint's private offer, scoped reader and exact source. Use Edit in Flint and reselection for its Entity, Relation and Trait perspectives. A later direct route needs independent admission and a location contract. No cross-application DOM handles, filename-only authority or silent fallback. Folio's local References is a reader for the open publication, not another record editor.

## C · Distribution and Threads

Use the focused native Entity row as origin and each visible positive Segment intersection as a destination. Require an actual typed reference to that same qualified Entity. No name-based curve, page-number join, source inference, Claim or synthetic retrieval. The appearance is a review choice. Movement changes geometry, never meaning.

1. With Threads off, no connector observers, fragment requests, frame callbacks, measurements, paths or Graph demand. Focus preview may have its own demand. Turning on requires visible References and active focus. Acquire the row and exact mounted fragment occurrences, each scoped by owner, epoch, publication generation, page, frame, Property and Segment. A different instance of the same Document cannot lend its rectangles.
2. Share the selection, decoration and hit-test fragment source. Existing [TextSurface preview](../../../chrysalis-i/html/text-view.ts#L145-L154) and its [implementation](../../../chrysalis-i/html/text-view.ts#L498-L519) are for a mounted text view. F2 has selectable styled runs. It lacks that surface. Adapt existing temporary range ownership and shared geometry within the Folio provider. Use its actual clipped runs and a retained scalar-to-DOM mapping. Never instantiate an editable surface solely for geometry. Reuse eligible temporary SVG range facilities, with no parallel highlight renderer or viewport-fixed DIVs. If existing range facilities cannot project here, require separate presentation disposition before implementing the affected preview. A connector-only SVG belongs to the local comparison stage.
3. Observe only demanded visible occurrences. Invalidate affected fragments on wording, endpoints, cuts, run changes, wraps, font readiness, width, scale or remount. Track stage, scrollport, clipping ancestors, transforms and occurrence generation. Read once per distinct invalid interval in a coordinated frame before writing. Retain valid frame-local rectangles and prior positions. Scroll projects them with fresh common origins and clip bounds. No per-scroll text measurement. Reuse or skip unchanged paths. Unsupported transforms withdraw paths.
4. Clip each endpoint to its actual scrollport, visible uncluttered area and stage. Choose a surviving fragment in reading order. Translate facing edge centres into stage-local CSS pixels using the recorded scale once. Emit a noninteractive curve for each eligible occurrence pair. Hide on clipping to zero, ambiguity, stale revision, folded regions, focus loss, missing row, zero-size endpoint or pending layout. Never draw to a guessed edge. Withdraw immediately on invalidation, release demands and cancel obsolete scheduled work on disable or close. Retain textual navigation without colour or motion.
5. The spine, filtered gallery and minimap consume the same page sets. A frame diagram is approximate and cannot supply an authored address. Spotlight may dim unrelated frames without hiding text, changing order or altering semantics. Neither focus nor geometry justifies loading a different publication, re-reading all Entity details or saving layout state.

## D · Gloss needs a decision

[Historical H5](../../../verification/folio-c-native-spatial-semantics/history.alg.md#h5--gloss) used a definition separate from its reference. The [registered Ink marks](../../../chrysalis-i/extensions/ink-repertoire.mts#L204-L218) offer range presentation and a point note anchor. [Note authoring](../../../chrysalis-i/mutable/providers/flint-ink-authoring.mts#L247-L282) needs eligible note Blocks. Neither supplies an explanatory definition and Gloss target. No current matching registered Gloss type or spatial controller was identified. The generic [Standoff API](../../../chrysalis-i/sdk/standoff.ts#L103-L148) can address and mutate registered extents but cannot decide Gloss identity or lifecycle.

**Propose a later extension decision only.** For a deliberately reduced single-target Gloss consider a registered extension Property with a positive range Segment, explicit raw explanation, optional kind and stable identity. First decide last-anchor deletion, retention of unattached definitions, reuse across targets, edit conflicts, both-host reading, compatibility and unknown-provider admission. This small model loses independent unanchored definition lifetime. If that matters, prefer a separately designed owned definition and explicit targeting contract. It costs additional topology, authoring, validation, projection and persistence work, including compatibility with the current Folio child profile. No new provider, file interpretation or Core addition is authorised. Conservative fallback is to leave Gloss unavailable and preserve the historical semantics.

After a separate decision, a draft would pin one native interval and wording, retain unsaved local input without changing dirty state, expose explanation and target together, and validate on accept. Enter accepts a suggestion first or submits, Shift-Enter adds a newline and Escape cancels outside composition. A stale target or competing edit leaves copyable draft text with no commit. Reading resolves current identity before showing its explanation. Editing retains identity. Separate explicit removal must name the effect on the definition and other targets before confirmation. Verify one reversible native action and cold reopening before any recovery claim. [PR1–PR3, columns](native-spatial-semantics.md) and [M](../../blocks/typology-and-composition/marginality.md) remain distinct.

## Work, failure boundaries and future transitions

| Trigger | Proposed upper unit of work and residency | Release or failure |
| --- | --- | --- |
| Capture, query and change of intent | Mounted selection and affected Block for exact graphemes. Existing paged search and scoped continuations. Keep the live linked-text demand only while needed. | Revoke generation, outstanding reads and owned previews. Late results cannot renew consent. |
| Explicit Find | One traversal of eligible owned text plus matches and relevant duplicate candidates. Existing cooperative yields. Result membership lives for this review. | Incomplete results disclose coverage and withhold bulk. No background rescan on typing. |
| Confirm | Existing current target and observation reads, touched Blocks and ranges, one Document action. | Reject stale group before effects. No page clones, extraction archive or persistent receipts. |
| Inventory | Initial typed headers, Segments and logical directory while demanded. Topology reconciliation can revisit the directory. Membership changes update affected groups. | Release at last demand. Ordinary rebasing updates demanded locations only, without rebuilding inventory, fetching labels or scanning the Cabinet. |
| Focus and geometry | Current target's extents and demanded placements. Recompute affected Block cuts only, keep page counts lazy. Per frame, dirty visible intervals and current endpoints. | Discard on generation or clip change. No whole-publication geometry pass. Never cache pixels as semantic identity. |
| History, Save and return | Normal native delta, existing manual file write and subsequent derived discovery. | No persistence of checks, focus, routes as grants, cached geometry, cuts resolved for display or Threads. |

Keep the exact target, Property and Segment identities independent of frame layout. This lets later reflow, Gloss semantics or verified correspondence change presentation without rewriting earlier references. An empty gutter cannot be recovered as an intended editorial relation from the boxes alone.

## Stage A supplementary members

[Admission contract](../../../verification/satellite-block-reconsideration-i/construction.smp#NativeRepresentation) · [Profile](../../../chrysalis-i/extensions/folio-profile.mjs) · [Stored dependencies](../../../chrysalis-i/host/folio-source.mjs) · [Live provider](../../../chrysalis-i/mutable/providers/folio.mjs).

~~~algorithmica
stored extended image -> admit native ownership and references with this host registry
  permit only a declared supplementary role on the actual root outside core/content
  release detached runtime, retain only last dependency projection per live Cabinet
  reuse only on identical binding key, interpreter and saved content token
  still check Cabinet binding, requested owner, saved generation and asset domain
live -> use admitted lease and actual ancestry
both -> retain principal Spread, Leaves, source, frame and reconstruction checks
  reject frame targeting a supplementary receiver or its descendant
  omit supplementary branches from principal reading, keep full native Save
  unknown role, wrong receiver, unavailable interpretation -> no silent substitution
~~~

Folio remains a reader of this composition. Spatial authoring is held.

## Glossary

A [Property](../../../ontology/glossary.md#term-property) has an authored identity and one or more identified Segments. [Scalar gaps](../../../ontology/glossary.md#term-text-gap) are Block-local and half-open here. [Threads](../../../ontology/glossary.md#term-thread) are transient stage connections. A [lease](../../../ontology/glossary.md#term-lease) is revocable.

## IMP-I-029 · Spatial Scry III

Purpose — create once and never bind a later quote by accident. Desktop pins the publication using an inert Scry availability description. This signals eligibility to try. Before borrowing Knowledge, consume either the original Flint offer with actual Edition passages, or the exact private spatial argument, matching issuer and scoped single-use ticket from the stored client. No fabricated Edition, public creator, PDF or generic investigation route. Mutable app authenticates the existing contextual definition at Graph Gateway. Writer participation stays in persistent Knowledge.

1. Mount with the one contextual recovery owner. A draft makes no absence claim. For the shortcut require complete current field, term, scope, Cabinet and zero, then repeat the existing consent fence including saved coverage before submission. As in the selected-passage workstation this proves an observation, no durable name exclusivity. Inline has a distinct predicate proof.
2. On explicit consent capture the original fields, origin, allocated ID and operation with expected absence. Reserve one slot per durable Cabinet before dispatch. Borrow with the real receiver lifetime and check source interest up to handoff. Drop the presentation on withdrawal. Hold the receiver through settlement only.
3. Refusal clears a new reservation. Uncertainty retains it across panels until explicit identical retry under current participation or informed abandonment. Confirm only the exact qualified result. Retry cannot Link. A current initial gesture may separately resolve and Link under its original adjusted capture, policy and native writer. Success consumes the receipt. Otherwise offer fresh selection and explicit Link or dismissal. Undo and Save concern only the Document.
4. Cost follows one launch, existing inquiry fences and one write per explicit attempt. No retained editor in the recovery slot, scan, additional persistence or keystroke I/O. One same-name result could fool a visual test. Compare operation and native target after a committed lost reply and retirement.

## IMP-I-030 · Independent Entity judgements

See [the source inventory](../../../verification/probability-semantics-i/README.md) and [bounded decision](../../../verification/probability-semantics-ii/README.md). Purpose — retain rival readings of Lorenzo without converting possibility into five Links.

1. Classify an Entity header before forming any ordinary Mention, rank input, row target or ink. Omitted qualification yields NOMINATED without certainty. Explicit invalid data stays inspectable and excluded. Discovery groups only for this demand. No owned collection, winner, score, inferred judgement or target rewrite.
2. Elect one present search candidate and recheck the same observation and local Entity. Apply current duplicate policy against all authored qualifications, then dispatch one native creation with UNDECIDED. An ordinary Link has no added metadata. Suppression offers explicit inspection and revision. Only deliberate opt-out permits another exact Property.
3. For inspection take intersecting headers in the current editor. Deduplicate by actual Property handle. Resolve all constituent placements only for live hits. Compare sorted copies of Block and anchor tuples retaining multiplicity. Compare selected identity separately with Segment IDs, status, target, metadata, observed wording and the owner, epoch, passage and revision. Array order carries no identity.
4. Freeze one decision, renew current target only for new nomination, then recheck the exact observation, action, authority and view. Replace only the qualification in full detached metadata, or remove the elected Property even if the target is gone. Undo and Redo use the same owner. Refuse stale evidence before dispatch. No Graph edits.
5. After manual Save read the same interval at its acknowledged token only on demand, classify the returned headers before filtering and count distinct Property IDs. Expose incomplete coverage. The saved search projection derives ordinary eligibility before Linked Text, CARDex or paging. Independent editors never subscribe to this edit.

## IMP-I-031 · Deliberate retention and adjudication

Scry → current page election → freeze target keys, observation, original passage, suppression and intent → renew eligible members and consent fence → repeat source and whole-extent checks → one independent UNDECIDED Property per elected target. Disclose duplicates before consent. Changing policy or search clears election. Individual results never imply complete coverage.

Inspect → current interval or explicit typed opened-Document demand → deduplicate IDs and filter detached witnesses → explicit per-row changes → bind actual decision list to this reveal and owner revision → resolve only new nominations → recheck each witness including constituent IDs and wording → one native set. Inspection cost follows scope and constituent text. New scope or changed election revokes pending admission. Saved observations remain view-only. Compare an equal-count substitution during suspension. No exclusive group, persistent election or automatic promotion. [Writer timeline](../../editor/standoff/behaviour.alg.md#imp-i-031--one-exact-set-in-one-live-document).

## IMP-I-032 · References I, B1–B3

Refinement under [the commission](../../../verification/folio-references-i/commission.smp#Construct-Folio-References-I). The earlier prohibition on unavailable-target actions yields to explicit native removal under IMP-I-030. A lookup never confers writing authority. No power to redirect saved navigation.

1. Open a demand for the exact stored publication. Reuse the Edition typed membership observer and owned Block directory. Keep a transient qualified key and Property handles, never copies of all wording. Patch affected groups on creation, retirement and changed header. Resolve current local names in bounded pages. Sort by name then qualified key, or Mentions then name and key. Reveal unavailable and alternate information separately. Closing releases readers and subscriptions.
2. A row focuses current visible pieces without writing. Resolve the chosen target's Properties only on demand. Cycle by Block order, start and authored ID. Choose a Segment explicitly when plural. Derive pieces from current native cuts. Recheck session and identities after page mount before measuring the one actual Range and scrolling its Leaf. Changing page or reflow retires old geometry. No persistent location guesses.
3. Freeze an exact single-range witness with full wording and qualification. Recheck native authority and all identities on confirmation. Remove only that Property even if Knowledge is unavailable. For Highlight use the existing range-background mark with a visible swatch and exact selection, admitting removal only for an unambiguous whole range. Each is a separate reversible command through this lease. No source-highlight reinterpretation.
4. Explicit membership demand costs one directory walk and typed inventory. Changes visit affected headers and targets. Navigation reads the requested group and mounted slices. A correct total could mask summed clipping or stale geometry. Discriminate with split frames, separate identical text, multi-part refusal and a qualification-only update before Save.

## Six dispositions

[Authorial source](../../../verification/folio-distribution-and-threads-i/commission.smp#Record-Normative-Dispositions) · [Decisions](../../../decisions/register.md#folio-norms)

~~~algorithmica
N1 independent Property → zero or more co-nominations per extent
   preserve duplicate policy separately, no winner or weight sum
N2 qualify before ranking, paging, counting or projecting
   NOMINATED + POSSIBLE → ordinary    UNDECIDED + PROBABLE → alternate
   absent assessment ≠ UNKNOWN. No threshold. Keep local certainty filter.
N3 Document Editor owns adjudication → spatial Scry invokes current lease
   read each native Segment once for witness and display
   show exact address and wording, expand long ranges, distinguish points
   consent binds identities, never excerpt equality
N4 relevant dependencies govern validity
   current conservative electionBasis → retire on any Entity commit
N5 Apply → default yellow. Remove → actual Ink paint or disclose unavailable
   exact whole background only. Preserve legacy-source-highlight and typography.
N6 Reject → remove chosen assertion → reversible absence
   no negative proposition, inference about prior consideration or audit record
~~~

Wider inquiry and independent entry await DW-074. Dependency-sensitive preservation awaits DW-075. Scholarly highlighting and negative assertions need distinct dispositions under DW-076. The current yellow and conservative invalidation are materialisation choices.

## IMP-I-033 · C1 and C2

[Accepted 27 December 2026](../../../verification/folio-distribution-and-threads-i/acceptance.md). A point and a range can anchor the same kind of Entity Reference. A point can contribute to the nominated Document set without a positive page intersection. Adjacency can carry context. Rebasing affinity describes editing behaviour alone. First visible fragment selection and conservative renewal on lease revision describe this implementation.

[Authority and lifetime](../../../verification/folio-distribution-and-threads-i/commission.smp#C1-C2-Projection-And-Lifetime) · [Semantex](presentation.stx)

~~~algorithmica
Focus in stored editor → qualified row, scoped native handles
first explicit demand → nominated Properties regardless of certainty
  intersect actual parts with current cuts once per affected Block
  document set ∪ Property, each touched page set ∪ Property
  keep physical intersections separately, report incomplete coverage
  Spine | Minimap | Gallery → page steps only. With mentions filters choices.
  Spotlight dims unrelated frames. Exact travel remains B2.
Threads on → row and mounted intersections for that same target
  bind owner, epoch, revision, slice generation and exact interval
  frame read → origins and clips, measure invalid distinct intervals
  valid scroll → project local fragments with fresh origins only
  first visible native fragment → clip and verify both facing edges
  stage-local write → only changed noninteractive paths
invalidation → revoke paths and obsolete work before rebinding
off → release connector observation. Last consumer → drop page projection.
~~~

The current client owns presentation alone. No extra Knowledge requests, editor, grant, native change or publication. Alternate inspection stays independent. An equal label could conceal an unrelated reference. A split range and two parts on one page discriminate counts. Clipping and scroll with a Range-read counter discriminate exact geometry and lifetime. Work follows the focused group and required cuts, then the mounted intersections and clipping ancestors. Placement changes may renew the whole focused group. No per-scroll native walk. Keep stage styling local. No distribution or connector cache outlives demand.
