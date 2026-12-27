# Author a Gloss and find it again

**Conditional Algorithmica for review.** [Observed contracts](contracts.md) · [interaction states](presentation.stx) · [unresolved decisions](decisions.md). Operation names describe outcomes. None denotes a new installed SDK entry point. The branches below assume the owned definition candidate for costing. They preserve manual Save and one-way conversion.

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
operation readDraft(raw, explicitChoice, localTypes) -> display and optional interpretation
  keep raw unchanged including whitespace, empty body, later colons and line breaks
  if no literal colon -> bare text, even when exactly equal to a starter
  else -> offer first-colon prefix and remainder with reversible raw boundaries
    historical branch -> derive trimmed prefix for a nonempty label
    proposed exception -> if author chooses plain prose keep that explicit distinction
  compare nonempty labels using a display lookup key, retain each exact spelling
  present starter and current owner matches with provenance, never require a match
  if entity label and attaching -> separately offer explicit existing definitions
  ordinary typing changes only draft and displayed matches
  IME composition owns its keys until completion
  Shift-Enter inserts newline, Escape cancels outside composition
  Enter accepts a deliberately selected suggestion, otherwise submits raw
  choosing reuse names the existing object and shows its consequences before effect
~~~

**Delta needing disposition.** Historical automatic first match can consume Enter on bare `evidence` or attach an existing `entity:` value. Prefer requiring deliberate candidate selection, with an explicit Commit action always available. A plain-prose exception must survive reopen if adopted. A transient parser override would lose intent. See [type evidence](https://github.com/argimenes/mutable-os/blob/0638e3e20d3d0059bd2e7da9347b388e75ccf68d/src/features/gloss/controller.ts#L189-L222). Suggesting `motif` does not rewrite `Motif`. Starter order is presentation. Avoid preselecting a classification or applying one to unprefixed prose.

~~~algorithmica
purpose Change exactly the intended thought, use or link in one history step.
operation submitGloss(draft, choice) -> receipt or unchanged owner
  require current issuer, load, expected revision, occurrence when required and signal
  verify addressed IDs, owner, observed data and current target boundaries
  prepare exactly one plan
    create with passage -> stage new definition with raw descriptor and first attachment
      missing effect in N4 -> refuse before either is published until separately approved
    edit meaning -> show shared reach, change that definition only
    use existing -> add a new Document-owned Property naming the chosen definition
    redirect this use -> update its target value, preserving its parts
    retarget a part -> setAnchor on that exact Segment after both targets qualify
    detach use -> remove only its Property, including its parts
    delete definition -> follow the decided policy, never infer from text removal
    change link -> editLocalRelation below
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

**Proposed deletion policy.** Show uses and incident counts before deletion. Require explicit detachment of remaining uses as separate named actions. On confirmed deletion of the now unattached definition, preserve directed edges as unresolved records only if departed IDs cannot be rebound to a different thought. Otherwise refuse while links remain. This diverges from historical tombstones. Resolve its implications at I. No cascade, synthetic anchor, silent fork, automatic cleanup or audit store. Whole-passage replacement is a separate question from deletion.

~~~algorithmica
purpose Preserve the exact editor checkpoint across an independent reopen.
operation saveCurrentDocument(activeClient)
  invoke existing manual Save against its opened binding and owner
  capture committed native members, descriptors, associations and links at one revision
  if native write refused or uncertain -> keep recoverable edits and existing recovery path
  if installed -> acknowledge that image only, leave later edits dirty
  if secondary coverage fails -> report incomplete independently of successful Save
  on independent Open -> admit the last installed image under a new lease and history
    rebind authored identities, never send edits to a sibling or overwrite stale bytes
~~~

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
~~~

## Work and failure boundaries to price before II

- Draft work follows changed input, prefix lookup and visible choices. Cold character qualification may read the target Block. Normal typing follows affected text, intersecting annotations and reflow. No added SQL, network, Cabinet scan, repository snapshot, definition pass or unrelated row publication.
- Demand-built membership costs local definitions, distinct labels, associations, parts and requested edges. Count retained strings, subscriptions and first-open time. [targets](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/resource-contracts.mts#L154-L159) can materialise a whole role. [Structural staging](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/structure.ts#L137-L179) can copy a touched sibling sequence. Count both against large local inventories. A time-sliced loop alone cannot bound that initial allocation. If unacceptable, return a measured narrower traversal or membership proposal before adoption.
- Logical subscriptions can scale with all text Blocks, including unmounted ones. Verify completeness, retained bytes and idle release. Fixed-revision traversal can starve under edits. Never claim complete coverage on failure. If local delivery cannot cover cold changes economically, return a scoped SDK question. No polling or generic global event bus.
- A definition edit charges its record and actual readers. Reversal charges old and new incident neighbourhoods. Link graph work follows visible demand and stated limits. No Thread or connector pass when closed. Manual Save still serialises one whole native Document including new records. Existing transport, storage acknowledgement and fallback diagnostics stand. No new persistent projection.

## Glossary

[Occurrence](../../ontology/glossary.md#term-occurrence) means one mount. [Property](../../ontology/glossary.md#term-property) here identifies one proposed association. [Segment](../../ontology/glossary.md#term-segment) identifies its part. [Gap](../../ontology/glossary.md#term-text-gap) counts preceding Unicode scalars within a Block. A [capability](../../ontology/glossary.md#term-capability) permits a named operation within its stated lifetime.
