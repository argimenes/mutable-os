# C3 · Commit one Gloss with its first use

**Conflict observed at B.** [extensions/gloss.mts 235–307](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/extensions/gloss.mts#L235-L307) creates a root and one Text, uses an empty authored Standoff array to admit initial descriptors, then supplies a protected first placement. [core/local-references.ts 180–235](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/local-references.ts#L180-L235) requires two creations, two placements and no child seeds in that first-use shape. [core/graph.ts 613–678](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/graph.ts#L613-L678) chooses a reference patch **or** seeded Standoff. [core/standoff.ts 600–644](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/standoff.ts#L600-L644) makes a different SemanticPlan for each. Simply removing the length checks could silently drop Bold. Submitting a second edit can leave an orphan or make Undo reverse only the use.

## Approved timeline and authority

~~~algorithmica
T0 invoke from Flint in D
  require exact live tab, lease, Open epoch, eligible Text T and selected range or word
  capture T address, nonempty half-open scalar gaps, exact wording, D revision d
  preview only this source, T never joins the independent composition
  open same native G under C1, propose one empty Text as convenience, allow empty G
  keep draft lifetime separate from modal, lease, preview, history and file
T1 edit privately
  draft Text, marks, placement, Type and replay -> B writer only
  D edit or replay -> D only, expire old submission, distinguish continuity under R1
  manual Save D -> only already committed D data
  mount failure -> release partial view, preserve existing draft and show recovery
T2 Commit explicitly
  deny second submit or provisional composition, require resolved Type input
  bind one pending invocation to G issuer, active root, revision g and source at d
  briefly pause authoring through this host, reject reentrant submit or discard
  capture complete C2 image at g, recheck after capture, no asynchronous auto-retry
  reserve G′ locally in proposed ID map, no live receiving registration yet
  revalidate T preimage, selected source, d, epoch and current authorized lease
  prepare detached create, place, standoff and trusted first intent
T3 D guarded admission
  check current registration and structure action, target T, expected epoch and d
  stage private detached nodes and final memberships in the actual D overlay
  validate all cold/hot receiving obligations, projected references and C2 inventory
  prepare joint semantic plan below, retain exact inverse
  recheck current source edit grant and D root authored-seed edit, structure and command
  after last provider or grant callback require the actual submission still current
    same draft issuer, g, borrow, unresolved invocation and unchanged Type state
    same D lease, active T and range preimage, epoch and d, eligible origin
    reject withdrawn lifetime, changed graph, foreign tab or altered source
  no callback, await, IO or other writer transition between final proof and install
T4 install and publish
  one structural edit with participants and semantic patch, one inverse, revision d+1
  activate translated graph, install local ranges and catalogue, stamp relationships
  record journal and revision before first observer, acknowledge internally, publish coherent affected channels
  correlate the invocation witness with d+1 and the exact prepared G′ before presentation
  check the new memberships, ordered contents, Type and writer-issued handles in this Open
  on lost public return trust the definitive installation, never offer a second Commit
  on discrepancy retain G, disclose the problem and keep resubmission blocked
  release authoring pause, resolve outcome below, no Save or indexing
~~~

### Real callers and approved changes

1. Keep the invocation, native word/range validation, current lease and preview in [mutable/providers/flint-gloss.mts 144–212](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/mutable/providers/flint-gloss.mts#L144-L212) and [mutable/providers/flint-gloss.mts 486–552](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/mutable/providers/flint-gloss.mts#L486-L552). Replace the initial wording path in later construction only. Separate ownership of draft and preview so source withdrawal releases the preview without destroying G. Add an explicit return to the same draft while its Window lives. No protection claimed after process loss.
2. Reuse [mutable/providers/flint-gloss-type.mts 12–91](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/mutable/providers/flint-gloss-type.mts#L12-L91) as optional free input. The current graph exposes descriptor reads only. Propose a scoped native descriptor edit and observation on the graph borrow via [core/graph.ts 547–567](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/graph.ts#L547-L567), [core/block-properties.ts 131–190](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/block-properties.ts#L131-L190) and [core/document.ts 713–751](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/document.ts#L713-L751). Restrict the draft controller to the registered G Type. Apply a completed input on change, blur or explicit Commit before capturing g. Cancel provisional input restores current value. Empty removes the descriptor. Reject blank-only or ill-formed strings. A real change is one draft history step. Refresh that field on replay, preserve exact line breaks from the authored value unless deliberately edited. Do not rebuild G or maintain a shadow authorial field.
3. Keep the contextual Gloss provider and registered structure command. Extend its argument policy with a bounded native alternative excluding raw, choice and named. Pass detached data only, checked against the captured admission. Validate the exact schema including unknown fields before narrowing. Use the existing invocation freshness callback for the live draft, as in [extensions/block-copy.mts 156–171](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/extensions/block-copy.mts#L156-L171). The provider alone attaches the protected native intent. Bind the native alternative to one active capture inside the invoking extension, scoped to this lease and source. Reuse the existing preview/confirmation pattern for short-lived private association. A public payload alone cannot assert a complete read. Expire the association on supersession or resolution, without erasing unresolved evidence. No general untrusted Assembly gains first-use privileges. [application/commands.mts 377–454](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/application/commands.mts#L377-L454) clones the plan, transfers intent and rechecks the registration after authority callbacks. [core/local-references.ts 121–168](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/local-references.ts#L121-L168) binds the trusted operation once at the receiving epoch. A string token never supplies authority.
4. [application/lease.mts 171–185](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/application/lease.mts#L171-L185) and [application/lease.mts 361–400](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/application/lease.mts#L361-L400) already distinguish changed source edit authority, authored seed authority on the receiving root and final command checks. Preserve these, including an explicit empty seed list for unmarked drafts. No speculative grant on unchanged neighbours, draft IDs, other uses or every read peer. All callbacks are outside installation. Hold no long lock over authoring, provider work, modal life or Save.

### Minimum new receiving operation

~~~algorithmica
prepareProtectedFirstWithSeeds(verified stage, detached plan, D)
  allow only provider opt-in to firstRange and this bounded composition
  identify G′ by translated first target, never by create array position
  require exactly one new protected member, attached exactly once under D in its own role
  all other new members reachable once through legal owned content of G′
  every placement either that membership or internal to the new closure
  reject unrelated placements, old children, retirement, truncate, split or second member
  require first.owner = document, exact registered use, value = G′.id, empty metadata
  require exactly one nonempty range in active T of D matching validated source
  construct one SemanticPlan under existing writer allocation guard
    stage ordinary translated headers in authored order with new-Text-only resolver
      require owner and Segment in new closure, one Block-owned range each
      no seeded local use, foreign owner or reference-policy bypass
    stage first using active-Text-only resolver and proved staged target G′
      never expose staged-target exception to arbitrary seeds
    allocate disjoint handles per namespace and monotone safe ranks from D.nextOrder
    union actual affected participants once, record T in changed sources
    return one prepareOwnerEdit result to commitStructuralEdit
  ordinary failure -> release temporary inactive editors and candidate allocations
    unchanged D image, history, dirty state, publication and revision
~~~

Reuse [core/standoff.ts 649–715](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/standoff.ts#L649-L715) with two resolvers inside **one** plan. Keep the ordinary seed-only, retirement and existing simple first-use cases intact. No merging of two completed patches with competing ordinals or stale inverses. [core/document.ts 761–805](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/document.ts#L761-L805) accepts one prepared semantic result. [core/document.ts 1046–1149](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/document.ts#L1046-L1149) owns installation, history, fault sealing and delivery. Require construction evidence for joint participant replay and final references. If the single plan cannot represent both classes, stop this increment at that specific contract. No second writer.

## Outcomes and recovery

| Observable outcome | Required response |
|---|---|
| Ordinary known preinstall refusal | Show precise field, source or permission failure. Release pending guard. Retain G, Type, edits, history and available views. Only explicit correction and new submission. |
| D changed, source lost or Open retired | Reject the old submission. Retain G. For proved unchanged T allow explicit reconfirmation with current context and fresh d without physical reselection. Otherwise require an explicitly nominated eligible range in the same live Open. A different Open needs a new separately authorised intention. Never migrate automatically. |
| Confirmed success | Prefer the invocation-scoped installation acknowledgement at d+1 for that Open and G′. A lost public return cannot negate it. Verify membership, new first use and mapped closure against the bounded plan while available. Release G after definite success. Mount G′ through existing resident editor. Failure to mount or notify leaves D committed. Show “Gloss created” and a reopen action, never Commit again. |
| Missing acknowledgement and ambiguous result | Keep one volatile pending record with issuer, d, g, map, expected G′, source and detached comparison data. In the same live issuer only, check exact fresh G′ absent before, revision d+1, complete placed image and unique matching new first use. A matching correlated effect proves success. Revision alone, last list slot, label, later absence or another Open proves nothing. |
| Prior effect cannot be proved or excluded | Preserve draft and pending state, block retry, release and discard, expose inspection and seek explicit resolution. No reliable durable outcome proof exists in this design. No automatic negative inference after Undo, closure or restart. A definite preinstall failure alone releases for retry. |
| Unexpected installer fault | Honour sealed writer fault. No ordinary rejection, rollback or Save claim. Preserve recoverable independent state and unresolved disposition. |
| Cancel, Escape or close before submission | No D effect. Explicit discard confirmation for authored or provisional work, otherwise retain until chosen. Hiding the panel unregisters only occurrence resources. Resume reuses G. Confirm terminal Window loss. Terminal Window loss cannot promise persistence. |

Guard the interval through synchronous delivery so callbacks cannot discard or silently omit newer draft work. An external draft change before install refuses. Any unexpected newer draft observed after definite D success must be preserved separately and disclosed, never re-submitted as the same Commit. Only this invocation retains comparison data until resolved. No durable submission log.

## After Commit

~~~algorithmica
Undo D -> remove first use, every new mark, placement and member in one inverse
Redo D -> restore exact receiving individuals, marks, sequences and targets
  no re-read of G, fresh occurrence capabilities only, other Opens unchanged
manual Save -> existing codec and independent index coverage, no automatic Save
replace source -> current coverReplacement retains same use and Segment
delete source extent or remove use -> apply ordinary loss policies, retain G′
explicit Delete Gloss -> preview, confirm, reprove full closure, separate history entry
~~~

Adoption cannot solve the staged parent or draft recovery problem. Serialising a pretend Document cannot prove lawful receiver membership, translate references or make two edits atomic. The [fidelity proof](stage-c-fidelity.alg.md) is required even when wording and IDs appear to match.

## R1 · approved refinement

~~~algorithmica
SourceIntention = exact receiving live Open/epoch, active issued T,
                  chosen native scalar extent and exact preimage,
                  actual available continuity evidence, explicitly confirmed basis
Submission      = SourceIntention + freshly confirmed receiving revision d,
                  exact G issuer + captured g, one invocation
  SourceIntention is neither a global text ID nor a live binding
  Submission validity ≠ semantic continuity of SourceIntention

on D revision change
  obsolete any submission for old d; no implicit resubmit or edit D
  preserve G and its independent history
  if same live Open/epoch, same actual active T,
     and native available evidence establishes same source extent and preimage unchanged
    present exact original source excerpt and current context for explicit reconfirmation
    allow author to reconfirm without physically selecting the same words again
    reconfirm -> bind fresh d after reproof; no effect until explicit Commit
  else if same live Open, possible eligible source
    retain G; review source and explicitly nominate/confirm current eligible range
    no automatic retarget from same-looking words, same bare ID, old offsets or approximation
  else if T lost
    source unavailable; retain G; require expressly nominated new eligible source
    in same live Open when possible
  else if Open/epoch changed or retired
    original intention/submission cannot be authorised there
    preserve draft while its owning lifetime survives
    new Open requires a new separately authorised source intention, not silent migration

proof of unchanged source
  use existing precise native source identity/revision/freshness witness where sufficient
  verify exact native extent, preimage and eligible source at reconfirmation
  equal spelling and old offsets alone cannot prove continuity (delete/reinsert or replacement)
  if continuity cannot be established cheaply and reliably -> explicit current-source review
  never build a new rebase/anchor-tracking system to satisfy the conservative first slice

submit after explicit confirmation
  require expected current receiving d and draft g, actual source proof, current leases/authority
  any intervening change before final install -> refuse stale invocation, preserve work
  no privilege from reconfirmation alone
~~~

## R2 · approved refinement

~~~algorithmica
draft lifetime
  graph holder owns actual volatile G, revision and one shared local journal
  mounted Editor occurrence borrows G with scoped focus, input hooks and assets
  panel is presentation; source preview/calling lease are distinct from holder
  releasing one occurrence -> release just its terminal borrows and resources
  hide/close panel -> withdraw presentation, retain G and native journal
  Resume draft while holder Window lives -> fresh authorised occurrence, same G + history
  source withdrawal -> release source preview/invalid grants, retain G + Type + history
  manual Save D -> committed D only, no G persistence or new file

intentional discard before or after ordinary definite refusal
  when authored/provisional work would be lost -> confirm exact destructive scope
  Cancel or Escape first defers to IME/suggestion input, then existing cancel flow
  Keep editing -> same actual G and history
  confirmed discard, no pending unknown outcome -> dispose that G only
  opening another Create Gloss action cannot silently replace an existing authored draft

normal deliberate close of owning Window
  if live G with authored/provisional uncommitted work
    explain volatile loss; offer keep working / explicitly confirm discard and close
    do not conflate hiding panel with deliberate terminal disposal
  if pending outcome cannot be established -> prevent ordinary discard/retry;
    preserve holder and expose inspection/resolution (R3), not false reassurance
  existing legitimate close path without work -> release resources ordinarily
  unpreventable host/process termination -> no guarantee of recovery; disclose limitation
~~~

## R3 · approved refinement

~~~algorithmica
single pending Commit invocation
  carries exact issuer, G/g, D epoch/d, translated G′, expected closure, source and comparison proof
  prepare -> ordinary known refusal before install may release pending and allow deliberate retry
  install success boundary under current native writer
    complete native membership + semantic install, journal and coherent revision d+1
    if existing architecture admits narrow invocation-scoped acknowledgement here
      retain definitive result correlated to this invocation + actual G′ + D + revision
      no external callbacks in installation; acknowledgement itself must not create writer effects
    publish coherently through existing channels
  public command return / view / observer may subsequently fail
    use definitive correlated ack when available; do not reinterpret as preinstall failure
    verify established native effect under actual same issuer, not bare revision/spelling
    one resident result; mount/reopen it, no duplicate Commit
    release captured data and eligible G when outcome established, not newer authored work

if no acknowledgement can be safely obtained within bounded writer contract
  use approved existing changed receipt and exact same-live-issuer outcome proof
  no generic receipt service or invasive global writer/command changes

if missing result and genuinely ambiguous
  preserve the one volatile pending proof + G, block duplicate submission/retry/discard
  check exact prepared fresh receiving identity, coherent placed image and first use in same issuer
  require a correlated definitive success or known preinstall refusal to resolve
  later revision alone, old location, label, later absence after Undo/closure/reopen -> inconclusive
  present inspection/resolution and actual reason, not another Commit button

if unexpected partial installer failure
  respect sealed writer and native fault law
  no claimed rollback, normal refusal, automatic retry or Save
  preserve independently authored G and uncertain disposition

if unforeseen newer G edits observed after success
  preserve and disclose newer work; never silently release or resubmit it as this invocation

on definitive disposition
  remove invocation-scoped proof/capture/map when no longer needed
  no durable outcome log, audit trail, retained mutation receipts or recoverable persisted draft
~~~

## Q2 · Keep editing restores native authoring focus

[Approved correction](stage-c-correction.smp#Q2)

~~~algorithmica
Cancel / request discard of authored G
  remember actual eligible draft authoring focus/occurrence before prompt where available
  retain G, its writer and journal; no effect on D
Keep editing
  dismiss warning WITHOUT discard
  if remembered native Text occurrence is still current and eligible
    restore its authoring focus and lawful local caret/selection using existing facilities
  else if a live eligible native Text occurrence exists in this mounted draft
    focus a suitable existing native entry point (do not revive stale addresses)
  else
    focus a meaningful existing draft authoring control (e.g. Insert Text for empty G)
  no focus to withdrawn DOM, expired occurrence or receiving Document as fallback
  next eligible ordinary typing acts on intended G Text, not source D
  preserve history, Type, topology, focus locality and lifetime
~~~

## Glossary

[Assembly](../../ontology/glossary.md#term-assembly) is a proposed compound edit. [Revision](../../ontology/glossary.md#term-revision) counts writer publications. [Segment](../../ontology/glossary.md#term-segment) is one anchored extent. [Occurrence](../../ontology/glossary.md#term-occurrence) is one mounted view.
