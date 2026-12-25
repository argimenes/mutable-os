# Folio C · proposed Algorithmica for A1–A4

**TO-BE review overlay, IMP-I-026.** Read against [the exact A design](https://github.com/argimenes/mutable-os/blob/49d9d6d7b3c4566022eb32aabac62093b7f5c28c/metamorphosis/semanticon/applications/folio/native-spatial.alg.md#L5-L54) and [assessment and open choices](review.md#folio-c). These operations re-express the pending proposal. A named precondition describes a duty, never evidence of a new capability. A failed guard stops that action before its effect. Where an outcome may already have occurred, report uncertainty and never retry automatically.

## A1 · Capture before focus moves

[Stored reader](../../chrysalis-i/mutable/providers/folio.mjs#L226-L255) supplies the actual client. [F2 selection](../../chrysalis-i/mutable/providers/folio-spread.mjs#L16-L53) supplies prefix conversion. F2 orders endpoints and can merge touching frames. A command needs direction and both original endpoint owners before that merge. Keep F2 copy and Flint reselection available independently.

~~~algorithmica
import { LiveNativeClient } from "../../semanticon/workspace/resource-routes/behaviour.alg.md"
import { DirectedScalarSelection } from "../../semanticon/editor/text-and-coordinates/behaviour.alg.md"
import { KnowledgeAddress } from "../../semanticon/persistence/knowledge/behaviour.alg.md"

type Capture = {
  client: LiveNativeClient             // issuing Folio client with current stored binding
  epoch: resident load identity        // a reopen can share owner and wording
  occurrence: page, frame, generation // one visible reconstruction mount and its current slice
  original: DirectedScalarSelection   // qualified Block and owner revision, anchor then head
  wording: exact native substring     // independent of query, never persisted by this interaction
}

operation captureSpatialPassage(client, selection, occurrence): Capture | Refusal
  require active stored Folio client with writer eligibility, safe current occurrence, one nonempty DOM range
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

[Desktop admission](../../chrysalis-i/desktop/host.mts#L288-L300) checks required publications. [Contextual Scry](../../chrysalis-i/mutable/providers/scry-context.mts#L51-L100) already consumes an offer but requires Edition passages. The private publisher and presenter below are proposed adaptations. A cue, source ID or typed address alone cannot supply them.

~~~algorithmica
operation takeSpatialOffer(invocation, offer): restricted session | Refusal
  require proposed Desktop admission for actual live Folio publisher and receiving instance
  require invocation.sourceId == issuing instance and offer belongs to that publisher
  require offer unused and capture current
  consume once before lending access                  // no asynchronous gap or reuse
  bind lifetime to source, receiver, installation, binding and local cancellation
  borrow scoped Knowledge reader only, retain writer at issuing Document
  place beside visible source or dock below with quote, else release and refuse
  initialise adjusted := original, query := wording, following := true
  focus Find Entity and begin lookup

current(capture) requires same live client, binding, epoch, owner, revision,
  visible generation, Block, safe slice and exact text at captured and adjusted ranges

on page turn, remount, hidden source, lost authority, foreign revision or close
  revoke unused offer and dependent session, abort reads and pending consent
  release own previews, listeners and reader, discard late results
  return eligible focus or reader heading without restoring obsolete selection
on zoom or reflow retaining current capture
  refresh demanded geometry only
on Escape or Cancel
  dismiss active layer, release its temporary work, restore eligible focus
~~~

The [source port](../../chrysalis-i/mutable/providers/scry-source.mts#L70-L97) also needs live demand, preview, review and restoration. The [Graph reader](../../chrysalis-i/mutable/graph-gateway.mjs#L198-L205) supplies none of those. Keep the [creator restrictions](../../chrysalis-i/mutable/app.mjs#L87-L99) and exclude creation, completion and replacement on every input route.

## A3 · Separate the lifetimes

Reuse the [lookup and ranking rules](../../semanticon/instruments/entity-linking/behaviour.alg.md#L285-L301), [field defaults and Reset](../../chrysalis-i/mutable/providers/scry-workstation.mts#L218-L253) and [edge motion](../../chrysalis-i/mutable/providers/scry-source.mts#L23-L68). Every suspension checks lifetime, source and the relevant request or intent before and after it. Obsolete work cannot publish or clear a successor's state.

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
  accept only this request's page, observation and coverage while current
  distinguish partial, empty, unavailable and retryable results
on eligible row nomination
  replace intent, retain qualified Entity and current observation, never write
  if qualified nominee changes or disappears then clear review checks and reclassify
~~~

[Search](../../chrysalis-i/mutable/providers/scry-workstation.mts#L442-L524) can reuse live membership across requests. A nomination cannot outlive its supporting observation. [Double-click](../../chrysalis-i/mutable/providers/scry-workstation.mts#L618-L641) requires the same mounted row, record, click intent, qualified nominee and enabled action. In review it can only nominate. See [keyboard decision](review.md#open-choices).

### Reviewed selection

Reuse [owned traversal](../../chrysalis-i/extensions/edition.mts#L194-L210), [literal discovery and generation membership](../../chrysalis-i/mutable/providers/flint-reviewed-mentions.mts#L114-L216) and [check management](../../chrysalis-i/mutable/providers/scry-reviewed-mentions.mts#L157-L193). A frame page has no authority to define a search subtree.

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
  render excerpts on demand, preview only eligible mounted intersections
on explicit bulk selection across all result pages
  require current target and generation, no unreadable portion
  candidates := eligible additions plus eligible original only if still checked
  require no pair overlaps and unchanged nomination for pending bulk request
  replace checks with candidates
on individual check change
  invalidate consent, allow verified eligible nonoverlapping members even under partial coverage
on Clear
  invalidate consent and clear all checks including original
on Back
  retire review generation, checks and preview, return to single Link
~~~

[bulkChoices](../../chrysalis-i/mutable/providers/scry-reviewed-mentions.mts#L13-L23) filters excluded rows before testing overlap. [Nominee changes](../../chrysalis-i/mutable/providers/scry-reviewed-mentions.mts#L276-L289) cancel inherited checks. The original is a separate pinned object. Even an original-only reviewed submission requires a completed Find under [current submit rules](../../chrysalis-i/mutable/providers/scry-reviewed-mentions.mts#L108-L118).

### One consent boundary

[confirmScryMention](../../chrysalis-i/mutable/providers/scry-operations.mts#L45-L68) resolves the Entity. The caller must supply [observation checks](../../chrysalis-i/mutable/providers/scry-workstation.mts#L780-L814) and [current intent and write callbacks](../../chrysalis-i/mutable/providers/scry-workstation.mts#L849-L880). The writer cannot infer consent from an address.

~~~algorithmica
operation confirmSpatialLink(gesture, session, target: KnowledgeAddress)
  require current eligible Entity nominee, idle, live binding and explicit action outside composition
  Direct := Link or guarded double-click outside review
  Reviewed := displayed count and Entity confirmed for nonempty checks in current generation
  require matching mode and gesture, freeze intent, adjusted range, target and observation
  if Reviewed then freeze exact checked members and generation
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
  order a copy by Block then start, reject overlapping neighbours, allow touching boundaries
  recheck each against current typed Entity references
  reject unresolved, foreign, conflicting or already linked intersections as a group
  preserve unrelated emphasis
  require live lease and final edit grant for every participant inside the writer guard
  during own guarded call distinguish its synchronous revision notification
    Direct   → writeInkRange with entityReference and qualified target
    Reviewed → one lease.semantics.createRangeProperties for all placements
  always end own-call guard, never exempt another revision
  on refusal publish no placements
  on success invalidate old capture, announce count, release interaction, hand back focus
~~~

The [conflict policy](../../chrysalis-i/mutable/providers/flint-reviewed-mentions.mts#L81-L110) on direct Link remains a Folio proposal. [writeInkRange](../../chrysalis-i/mutable/providers/flint-context-menu.mts#L38-L46) does not supply it. [Flint's batch call and own-write guard](../../chrysalis-i/mutable/providers/flint-context-menu.mts#L220-L266), [lease admission](../../chrysalis-i/application/lease.mts#L253-L266) and [SDK contract](../../chrysalis-i/sdk/standoff.ts#L208-L217) support one action with independent Properties. Validate touched Blocks only at commit. No second Document search.

## A4 · Follow the owner

~~~algorithmica
on committed text or relevant Property delta, including history replay
  for affected mounted Block slices only
    resolve affected cuts on text change, reuse current cuts for Property changes
    clip emphasis and Entity ranges to slice, discard empty intersections
    partition at distinct clipped boundaries, paint each text interval once with all marks
    retain authored identities across fragments, withdraw stale captures and previews
  reflect owner dirty checkpoint in both views
on explicit Undo or Redo outside input and drafts
  require admitted current Document client and eligible command target
  dispatch registered history command at current epoch and revision or report refusal
on manual Save of active stored Document
  use current client's established file binding and native Save path
  respect actual receipt and dirty checkpoint, keep secondary coverage independent
on cold Open
  resolve fresh handles, compare authored Property, qualified Entity and Segment extents
~~~

[F2](../../chrysalis-i/mutable/providers/folio-spread.mjs#L269-L300) currently filters for emphasis. Entity-only invalidation needs explicit adaptation. Highlight stays staged. For history follow [Flint's dispatch](../../chrysalis-i/mutable/providers/flint.mts#L107-L118), [registered history](../../chrysalis-i/application/commands.mts#L592-L600) and [Document replay](../../chrysalis-i/application/lease.mts#L315-L321). [Folio Save](../../chrysalis-i/mutable/providers/folio.mjs#L266-L277) already delegates to [resource Save](../../chrysalis-i/mutable/resources.mts#L378-L390) under [Native Save](../../semanticon/persistence/native-save/behaviour.alg.md#L57-L102). No selection state, checks, Graph mutation or automatic Save accompanies Link.

## Glossary

[Text gaps](../../ontology/glossary.md#term-text-gap) count from Block start at the pinned revision unless explicitly frame-local. A [frame](../../ontology/glossary.md#term-layout-frame) places a slice on a page. A [Mention](../../ontology/glossary.md#concept-entity) here is an authored reference to a qualified Entity. A [Property](../../ontology/glossary.md#term-property) retains its authored identity across displays.
