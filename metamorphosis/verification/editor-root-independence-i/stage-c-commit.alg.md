# C3 · Commit one Gloss with its first use

**Installed conflict.** [extensions/gloss.mts 235–307](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/extensions/gloss.mts#L235-L307) creates a root and one Text, uses an empty authored Standoff array to admit initial descriptors, then supplies a protected first placement. [core/local-references.ts 180–235](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/local-references.ts#L180-L235) requires two creations, two placements and no child seeds in that first-use shape. [core/graph.ts 613–678](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/graph.ts#L613-L678) chooses a reference patch **or** seeded Standoff. [core/standoff.ts 600–644](https://github.com/argimenes/mutable-os/blob/b52991359d0a2384638551818082d178e25c0737/metamorphosis/chrysalis-i/core/standoff.ts#L600-L644) makes a different SemanticPlan for each. Simply removing the length checks could silently drop Bold. Submitting a second edit can leave an orphan or make Undo reverse only the use.

## Proposed timeline and authority

~~~algorithmica
T0 invoke from Flint in D
  require exact live tab, lease, Open epoch, eligible Text T and selected range or word
  capture T address, nonempty half-open scalar gaps, exact wording, D revision d
  preview only this source, T never joins the independent composition
  open same native G under C1, propose one empty Text as convenience, allow empty G
  keep draft lifetime separate from modal, lease, preview, history and file
T1 edit privately
  draft Text, marks, placement, Type and replay -> B writer only
  D edit or replay -> D only, mark source stale, do not retarget or scan drafts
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
  record journal and revision before first observer, publish coherent affected channels
  return the existing changed receipt and correlate with the prepared G′
  release authoring pause, resolve outcome below, no Save or indexing
~~~

### Real callers and proposed changes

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
| D changed, source lost or Open retired | Strict captured revision, even after unrelated edits. Refuse. Retain G. Offer explicit reselection of a newly eligible range in the same live Open with new preview and confirmation. A different Open needs a new separately authorised intention. Never migrate automatically. |
| Confirmed success | Require correlated changed receipt for the prepared ID at d+1 in that Open. Verify membership, new first use and mapped closure against the bounded plan while available. Release G after definite success. Mount G′ through existing resident editor. Failure to mount or notify leaves D committed. Show “Gloss created” and a reopen action, never Commit again. |
| Missing receipt or ambiguous exception | Keep one volatile pending record with issuer, d, g, map, expected G′, source and detached comparison data. In the same live issuer only, check exact fresh G′ absent before, revision d+1, complete placed image and unique matching new first use. A matching correlated effect proves success. Revision alone, last list slot, label, later absence or another Open proves nothing. |
| Prior effect cannot be proved or excluded | Preserve draft and pending state, block retry, release and discard, expose inspection and seek explicit resolution. No reliable durable outcome proof exists in this design. No automatic negative inference after Undo, closure or restart. A definite preinstall failure alone releases for retry. |
| Unexpected installer fault | Honour sealed writer fault. No ordinary rejection, rollback or Save claim. Preserve recoverable independent state and unresolved disposition. |
| Cancel, Escape or close before submission | No D effect. Explicit discard confirmation for authored or provisional work, otherwise retain until chosen. Closing a view unregisters only its own resources. Terminal Window loss cannot promise persistence. |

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

## Glossary

[Assembly](../../ontology/glossary.md#term-assembly) is a proposed compound edit. [Revision](../../ontology/glossary.md#term-revision) counts writer publications. [Segment](../../ontology/glossary.md#term-segment) is one anchored extent. [Occurrence](../../ontology/glossary.md#term-occurrence) is one mounted view.
