# Author a Gloss and find it again

[Approved outcomes](approval-i.smp#L60-L248) govern these operations. [Contracts](contracts.md) · [Liminal comparison](liminal.md) · [interaction states](presentation.stx) · [ledger](decisions.md). All new identifiers, representation choices and controls are conditional II candidates. The source Document owns the Gloss independently of its uses.

## Caller timeline and residency

| Time | AS-IS caller and owner | TO-BE responsibility and release |
|---|---|---|
| Open | Resource service acquires an independent writer and epoch. Registry admits native data before a view mounts. | Shared extension validates local membership and values during admission. Unknown or ambiguous data needs explicit unavailability or recovery. No display-built truth. |
| Select and invoke | Flint Edition publishes an occurrence. Folio owns its reconstruction frame. | Calling host proves source before focus moves. Retain one directed capture, expected version and wording in the invoking session. Abort grants with occurrence. |
| Type and decide | No Gloss effect installed. | Draft, candidates and preview stay outside the writer. Explicit commit enters one registered command. Success releases draft. Refusal preserves copyable input in the still-live host. |
| Publish and revisit | One admitted writer effect advances history. An Edition can observe local deltas. | Markers observe attachment changes. Register and type consumers share one derived inventory per live owner instance on demand. Each view keeps its own focus, expansion, geometry and scroll. |
| Save and close | Active Document command captures current native image. Installation acknowledges only that checkpoint. | No extra file or background save. End pending work on close. Cancel drafts explicitly before voluntary close or warn of loss. Never carry a grant into a reopened owner. |

**Identity in these algorithms.** A meaning key is (Document ID, definition Block ID). An attachment is one authored Property ID within that Document whose value names a meaning. A part is one identified Segment of that Property. An edge has its own local identity. An operation also binds the issuing client, epoch and expected writer revision. Neither two independent Opens of one file nor two views of one resident are two new meanings.

## A · Capture, revise, detach and recover

~~~algorithmica
purpose Let the writer begin before classifying the thought.
operation startGloss(host, intent) -> local draft or explained refusal
  require registered provider, eligible live source and actual edit intent
  if editing a definition from the Register
    pin current local identity and observed value, even with no placements
  else
    Flint -> read actual directed selection on the owned Text surface before blur
      if caret and Create -> prove a complete word at that gap or ask for selection
      if selection absent, composing, borrowed without ownership or ambiguous -> stop
    Folio -> captureSpatialGloss below
    require supported extent and exact character boundaries in the captured revision
    keep scalar gaps, direction, source text, occurrence and authority lifetime
    if inspecting -> query current hits, resolve all matching attachment identities
      choose exact definition and association when hits overlap
      never use equal text, colour or a display row as identity
  take focus in a small textbox, preview via the source, request suggestions lazily
  on source expiry withdraw preview and ability to submit
  on manual Save pass through for committed state and explain draft exclusion
  on cancel release local state, restore only to the surviving current occurrence

purpose Admit unfamiliar language and preserve the author's actual spelling.
operation readDraft(raw, deliberateChoice, permittedVocabulary)
  preserve exact raw, including whitespace, later colons, line breaks and empty body
  offer starter, local and eligible formal vocabulary shortcuts without requiring selection
  if bare -> plain, including a word exactly equal to a suggestion
  if first literal colon has a nonempty prefix
    expose an inline reversible choice between that label and plain wording
    retain current explicit interpretation while valid, reset if prefix is removed
    propose typed for an immediately adjacent single word prefix and colon
    otherwise propose plain, including “At noon: rain”
    display the proposed reading before commit, allow either without rewriting raw
  on deliberate label pick -> insert chosen spelling at prefix only, preserve body
  fold case for lookup only, never merge authored spellings or bind an ontology
  on submit -> retain raw and displayed choice, even when plain contains a colon
  on successful publication -> update local counts for authored labels only
  draft typing changes only input, proposal and displayed matches
  IME composition owns its keys until completion
  Shift-Enter inserts newline, Escape cancels outside composition
  Enter accepts a deliberately selected suggestion, otherwise submits current draft
  Use existing Gloss is independently available for any eligible source, regardless of label
    require explicit choice of exact local ID, never match by wording or create a clone
    show shared reach and preserve existing content, type and links
    do not silently discard unsent draft text or redirect a prior use
~~~

**II control proposal.** Historical automatic first match can consume Enter on bare `evidence` or attach an existing `entity:` value. Prefer requiring deliberate candidate selection, with an explicit Commit action always available. Plain-prose intent must survive reopen. For ambiguous one-word prose such as `When: tomorrow`, the proposed visible choice needs authorial review. A transient parser override would lose intent. See [type evidence](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/src/features/gloss/controller.ts#L189-L222). Suggesting `motif` does not rewrite `Motif`. Starter order is presentation. Avoid preselecting a classification or applying one to unprefixed prose.

~~~algorithmica
purpose Change exactly the intended thought, use or link in one history step.
operation submitGloss(draft, choice) -> receipt or unchanged owner
  require current issuer, load, expected revision, occurrence when required and signal
  verify addressed IDs, owner, observed data and current target boundaries
  prepare exactly one plan
    create with passage -> associateNewMember in A2, require both staged effects
    edit meaning -> disclose all uses, revise same ID, refresh all views of this Open only
    use existing -> add a new Document-owned Property naming the chosen definition
    redirect or move just one part -> unavailable pending disposition
    detach use -> remove only its Property, including its parts
    Delete Gloss -> previewDelete in A2, no prior detachments
    change link -> editLocalRelation below
  for the single effect selected above, never dispatch a second command
  under owner guard check executable generation, permissions on every participant,
    current revision, source and destination membership, signal and dependencies
  if any fail -> discard staged state, publish nothing, retain draft where possible
  otherwise install once with inverse and one receipt, then deliver coherent deltas
  on observer failure withdraw damaged projection and refresh from committed state
  never retry a committed command because its view failed
  restore directed selection only against the accepted post-effect receipt

purpose Preserve meaning while source text moves.
on native text or topology change
  use registered boundary and replacement policies, no quote-based relocation
  split crossing -> maintain one Property with new part, never create a second use
  deletion of final part -> retire this attachment, leave definition and links addressable
  move within owner -> retain IDs, invalidate affected ordering and visible placements
  unsupported annotated Block retirement or join -> refuse intact, offer precise resolution
  Undo or Redo -> replay native transaction and project the resulting memberships
~~~

## A2 · One guarded membership and association change

**II proposal, unavailable today.** [L1–L3](liminal.md) specify exact participants. [Current Assembly](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/sdk/records.ts#L134-L166) seeds new text only. [Graph staging](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/graph.ts#L597-L631) supplies detached editors to the [new-text check](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L714-L725). [PropertySet](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L745-L773) can remove Properties, without retiring Blocks. Putting two successful commands behind one button exposes an intermediate revision to observers, Save and Undo.

Propose a narrowly discriminated Assembly alternative called `associateNewMember` or `retireAssociatedMember` in the existing structural plan, through the installed provider only. Neither is a public sequence of operations. Accept one typed root and its verified ownership closure with **either** the first association to active text **or** exactly the affected association removals and approved local link disposition. Reject arbitrary pairs, mixed families, split/truncate, source splices, caller callbacks or unrelated descriptors. Keep normal new-text seeds restricted. Creation supplies the new member's required descriptor through authored member admission, without seeking an editor for that non-text member.

~~~algorithmica
purpose Create the thought and its first use together.
operation associateNewMember(currentCapture, raw, interpretation)
  preserve draft and directed source evidence outside history
  allocate provisional owner-local definition and descriptor identities
  plan one membership under gloss/definitions@1 with the required articulation
  resolve staged definition by exact ID and type in this owner
  stage one gloss/attachment@1 on the still active captured source
    allocate independent Property and Segment IDs in native order
    target this exact provisional definition, leave source bytes untouched
  require both halves and no other changes
  admitAndPublish(plan, capture)
  return committed identities only after success

purpose Show every consequence before a single destructive decision.
operation previewDelete(client, chosenGloss)
  bind current owner, epoch, revision, command generation and issuing lifetime
  read exact root and owned descendants, including any nonvisible members
  enumerate gloss/attachment@1 headers by type, collect exact matching uses and parts
  enumerate local edge members incident in either direction, deduplicate by edge ID
  verify endpoint state and distinguish two uses from two parts of one use
  use a reverse projection only with proved complete membership at that revision
  if permission, dependency or coverage is missing -> disable confirmation and explain
  show wording, use and part counts, affected locations and incident links by direction
  identify retained neighbours, unchanged principal text and selected policy's effect
  cancel -> no mutation
  confirmation -> retireAssociatedMember(exact plan, explicit confirmation)

purpose Prevent a stale preview from deleting a different graph.
operation retireAssociatedMember(plan, confirmation)
  require an approved incident policy when any link would be affected
  under guard recheck issuer, revision, complete closure and confirmation against that plan
  if membership, source, dependencies or authority changed -> refuse, request fresh preview
  stage removal of every whole association naming this root, including all its parts
  stage only the approved incident disposition once per distinct edge
  retire owned descendants before parents and retire this exact root
  preserve unrelated uses, links, neighbouring Glosses, principal Blocks and text
  admitAndPublish(plan, confirmation)

purpose Make both effects observable at one owner revision.
operation admitAndPublish(plan, intent)
  inside the existing owner revision guard
    verify same epoch, same provider, actor, expected images and plan kind
    stage ownership before and after images, complete typed header and binding changes
    derive every source participant from actual placements, never from UI counts
    verify peer ends, required descriptors, local targets and exact closure against final image
    prepare inverse including IDs, payloads, metadata, ranks, placements and sibling slots
    require structure grant on actual parent and affected membership, root edit grant,
      edit permission on each source and applicable authority for each changed target or edge
    after the last grant revalidate lease, command registration, lifetime and source proof
    on any pre-install failure -> release detached plans, no edit, history, dirty or publication
    install membership, mark images and catalogue changes without provider callbacks
    record one native history entry and revision, publish only coherent installed state
  after delivery release transient state, resolve focus only against a surviving occurrence
  Undo -> restore exact previous owner membership, descriptors, links and associations
  Redo -> replay the original accepted effect and IDs, never repeat discovery or confirmation
~~~

The operations describe preparation, then one guarded admission. No nested write or modal wait runs inside the guard. A complete read may be paged before confirmation. If no revision-stable completeness proof exists, refuse. The UI never supplies authority. [Lease assembly](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/lease.mts#L357-L385) presently checks structure through the command path, truncation and receiving-root grants. Extend it with the actual [participant guard](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/lease.mts#L165-L191). Reuse [SemanticPlan](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/standoff.ts#L161-L199) and the create or removal staging logic with existing active editor resolution only for this distinguished plan. The old [writer join](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L733-L784) already combines ownership and authored changes. Preserve [callback-free installation](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L1017-L1108), including sealing on an internal installation failure. A sealed owner is a fatal recovery case, not a retryable admission refusal. [Replay](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L885-L901) uses journal images and current replay authority. Capture no new permanent audit.

**Incident links require disposition.** Either branch removes all source associations on confirmed deletion. Neither applies to detachment or source-text loss.

| Branch | Effect disclosed before confirmation | Inverse and implementation cost |
|---|---|---|
| R · remove | Remove only incident relation Blocks in the same ownership change. A surviving neighbour loses each displayed assertion. | Restore exact relation roots, descriptors, directions and order with the Gloss. The [existing inverse](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document-edit.ts#L134-L180) can pair relationship and semantic images. Handle the unanchored case as membership-only. No detached link record survives. |
| U · preserve as unresolved | Keep edge identity, direction, predicate and endpoint ID. Show the unavailable end separately, exclude from active traversal and never heal by equal spelling. | If non-reuse of the retired ID is guaranteed across reopen and copy, absence can derive unresolved status. That guarantee has not been established. Otherwise require explicit persistent unresolved endpoint evidence and deliberate later repair. The current component inverse returns separately before membership inversion. A coupled descriptor change therefore needs an additional scoped inverse and installation design, including zero-source cases, before II. |

No default between R and U. No persistent deleted-Gloss stub. The first variant needs the smaller writer change. The second preserves more historical relationship evidence. With no incoming references and no incident links, deletion still requires confirmation and ordinary membership history. With multiple source uses, the actor performs **one** deletion regardless of their number.

**Source policy for discussion.** Use Document-owned positive extents initially, exclude boundary insertions and follow [native partial rebasing](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/ranges.ts#L39-L82). Preserve every remaining valid part. For pure consumption propose `deleted = removeSegment` and `finalSegment = retireProperty`. Never refuse ordinary text loss to save an attachment. For a fully replaced extent propose `replaced = retireSegment` because the replacement may change subject. The default `coverReplacement` instead keeps the use on a corrected sentence. This trade-off needs disposition. A split within a surviving use preserves one header. Deliberately redirecting an existing use, moving only a part and creating another use remain different actions. Hold the first two until decided. A caret in a word captures the word. A genuine gap would need explicit activation and an admitted point kind. Keep it distinct from a missing range. Affinity governs inserted text only. No implicit side, new contextual extent or Note conversion.

~~~algorithmica
purpose Preserve the exact editor checkpoint across an independent reopen.
operation saveCurrentDocument(activeClient)
  invoke existing manual Save against its opened binding and owner
  capture committed native members, descriptors, associations and links at one revision
  if native write refused or uncertain -> keep recoverable edits and existing recovery path
  if installed -> acknowledge that image only, leave later edits dirty
  if secondary coverage fails -> report incomplete independently of successful Save
  on independent Open -> admit the last installed image under a new lease and history
    rebind authored IDs with fresh handles, no revived grants or sibling synchronisation
  last successful managed installation at the eligible binding determines the saved image
    intervening managed Save alone does not veto a sibling Save
    do not infer order from local revisions, capture time or response delivery
~~~

[Independent Open and single-author Save policy](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/verification/document-instantiation-ii/commission.smp#L13-L17) remains in force. Actual binding and authority failures still matter.

## B · See the writing and its local vocabulary together

~~~algorithmica
purpose Derive a live Register without treating all text edits as knowledge changes.
operation demandLocalReferences(client, interest) -> cancellable partial or complete view
  share only within this writer lifetime and allowed read scope
  subscribe before initial reads, record starting revision and pending damage
  inspect only declared local definition and edge members needed by interest
  when attachments needed -> traverse registered header type in bounded steps
    resolve actual parts for touched uses, keyed also by logical Block and live Segment
  if scan expires -> discard incompatible partials, report partial and resume fresh on demand
    never restart a full scan on every keystroke or publish mixed revisions
  index ID to current membership, spelling counts, optional alias and incident edge IDs
  offer Document-position order and optional grouping by type including unlabelled entries
  preserve alias display and filtering without introducing alias editing
  keep unanchored entries selectable in either view, with explicit definition access
  expose completeness and unavailable entries, page rows and suggestions
  on definition change or replay -> decrement old label, increment new, prune zero counts
    refresh this row, dependent cards, matching choices and visible incident labels
  on header or explicit membership delta -> compare old and new IDs and affected Blocks
    update reverse membership, anchored state and relevant ordering only
  on ordinary offset translation -> retain identities, resolve offsets on actual demand
  on last withdrawal -> cancel traversal and release subscriptions and retained maps

purpose Place readable cards without taking ownership of the prose.
operation presentGlosses(occurrence, mode)
  Normal -> keep subtle registered markers and inspection, no lane work
  Gloss -> keep editor mounted, bind independent Register scroller
    for visible and damaged placements in this occurrence
      request valid local range fragments once from existing geometry
      read card heights and origins before any writes
      order by reading position then stable identity within a tie
      stack from anchor or previous bottom plus measured spacing, whichever is later
      propagate changed bottoms only until the next unaffected position
      write changed positions, preserve scroll and selection
    if narrow or constrained container -> flow below the safe containing unit
    if crowded or geometry unavailable -> retain complete Register access and explain
  on scroll reuse valid local fragments, admit newly visible bands only
  on edit, wrap, font, resize, zoom, transform or remount invalidate affected dependencies
  on mode exit release cards, observers and pending frames, retain native state
~~~

Type-only demand needs definitions, never all text or layout. Share a prefix index of spelling keys and counts where justified. Include saved and unsaved live definitions, even unattached ones. Exclude drafts, deleted definitions and other Opens. Return initial starter choices immediately during partial coverage. Filtering a Register by text may examine all local Gloss text on explicit demand. Slice and cancel that work, retain references and snippets rather than a second Document. Refuse to treat partial absence as proof for deleting, disambiguating or checking duplicate links.

## F · Carry the same operation into Folio

~~~algorithmica
purpose Keep the spatial gesture tied to its real source.
operation captureSpatialGloss(reading, selection)
  require writable stored reconstruction, live page and each original endpoint
  map directed frame-local UTF-16 endpoints through current cuts to Block scalar gaps
  prove exact boundaries and selected wording against current native text
  one continuous interval in one validated frame -> admit to A
  if extending to multiple frames -> prove same Block and continuous ordered coverage
    preserve original endpoint direction before coalescing and recheck all generations
  otherwise refuse intact, explain whether to narrow or use Flint

purpose Reveal the requested use without guessing another.
operation revealGloss(entry, use, part, view)
  select by identity only, distinguish unanchored definition from missing record
  if multiple uses or parts -> offer explicit choice before movement
  bind the current owner generation, placement version and reveal intent
  Flint -> materialise eligible Block, re-resolve part, restore exact extent
  Folio -> intersect ranges with current cuts, show only genuine pieces
    identify incomplete coverage even if a piece exists
    turn to chosen piece, await actual mount, recheck before emphasis
    exact point -> display known gap, omit unsupported spatial destination
  cancel stale turn, missing placement or superseded selection without fallback matching
~~~

## C · Link, inspect structure and return to a thought

~~~algorithmica
purpose Preserve the identity and direction of each authored relationship.
operation editLocalRelation(intent, currentEvidence)
  require complete relevant endpoint proof and expected local edge image for change
  offer reusable predicates and arbitrary author wording without automatic inference
  choose source, predicate and target without typing IDs, preview direction
  admit live unique local endpoints, reject new self and exact duplicate triples
  create -> one independently addressed local link with explicit endpoints
  edit type or retarget -> change only that field, retain identity
  reverse -> confirm swapped endpoints, recheck duplicates, preserve identity
  unlink -> confirm exact link, retire it alone, keep both thoughts
  distinguish missing, deleted when evidenced, outside-copy, ambiguous and unsupported
  never promote unresolved data to active membership by matching a label
  use A guard and replay, update only changed incident sets

purpose Expose alternative paths to the same thought without claiming a tree.
operation projectLocalStructure(root, direction, predicate, demand)
  read only requested local adjacency, preserve authored arrows on incoming expansion
  key row by root and ordered edge IDs, directions and endpoint IDs
  if next ID already on this path -> show terminal cycle reference
  else allow the same evidence on a different path, expand one level on request
  graph -> bound visited nodes, edges and label bytes, disclose truncation
    render inert escaped labels, map render tokens to exact IDs for this generation
    reject stale, duplicate or unknown tokens and retain accessible text navigation
  share selected ID within the view, preserve distinct path expansion and keyboard focus
  select without scrolling, reveal only via explicit action
  release projection on withdrawal, never compute a diagram for ordinary typing

purpose Support conceptual work even after the final source disappears.
operation observeForAuthor(participant, interest)
  require an existing scoped read grant for that participant, owner, Open and purpose
  allow identity selection and incident traversal without any live passage
  return only permitted wording, identity, predicate, direction and available evidence
  distinguish tentative articulation from canonical Knowledge
  infer no execution, transmission, authoring or publication authority from navigation
  absent grant -> withhold, including for an AI participant or a for-ai label
~~~

## Work and failure boundaries to price before II

- Draft work follows changed input, prefix lookup and visible choices. Cold character qualification may read the target Block. Normal typing follows affected text, intersecting annotations and reflow. No added SQL, network, Cabinet scan, repository snapshot, definition pass or unrelated row publication.
- Demand-built membership costs local definitions, distinct labels, associations, parts and requested edges. Count retained strings, subscriptions and first-open time. [targets](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/resource-contracts.mts#L154-L159) can materialise a whole role. [Structural staging](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/structure.ts#L137-L179) can copy a touched sibling sequence. Count both against large local inventories. A time-sliced loop alone cannot bound that initial allocation. If unacceptable, return a measured narrower traversal or membership proposal before adoption.
- Logical subscriptions can scale with all text Blocks, including unmounted ones. Verify completeness, retained bytes and idle release. Fixed-revision traversal can starve under edits. Never claim complete coverage on failure. If local delivery cannot cover cold changes economically, return a scoped SDK question. No polling or generic global event bus.
- A definition edit charges its record and actual readers. Reversal charges old and new incident neighbourhoods. Link graph work follows visible demand and stated limits. No Thread or connector pass when closed. Manual Save still serialises one whole native Document including new records. Existing transport, storage acknowledgement and fallback diagnostics stand. No new persistent projection.

## Glossary

[Occurrence](../../ontology/glossary.md#term-occurrence) means one mount. [Property](../../ontology/glossary.md#term-property) here identifies one proposed association. [Segment](../../ontology/glossary.md#term-segment) identifies its part. [Gap](../../ontology/glossary.md#term-text-gap) counts preceding Unicode scalars within a Block. A [capability](../../ontology/glossary.md#term-capability) permits a named operation within its stated lifetime.
