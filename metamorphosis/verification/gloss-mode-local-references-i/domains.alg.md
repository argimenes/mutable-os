# Point labels and reactive annotation domains

[Point authority](authorial-agency.smp#ZeroWidthLabels) · [Domain authority](authorial-agency.smp#ReactiveDomains). [Approval II](approval-ii.smp#DependencySensitiveEvaluation) governs evaluation and publication in [editor Standoff](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/semanticon/editor/standoff/behaviour.alg.md) using [native authoring](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/semanticon/editor/authoring-and-history/behaviour.alg.md#L59-L130) and [registration](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/semanticon/extensions/registration-and-discovery/behaviour.alg.md). Separate review from the first Gloss slice. The capabilities are settled. Carriers, concrete provider policies, delivery APIs and example functions remain candidates.

## Five distinctions

~~~algorithmica
what is a zero-width annotation (ZWA)
  one Property with an intentional point Segment at (source Block, scalar gap, affinity)
  retain registered meaning, value and any independent referent
  at a point there is no positive extent, inserted scalar or new Text Matrix position

what is a label specification
  absent | authored(exact value) | derived(provider function, parameters, permitted inputs)
  controls presentation only, independent of Gloss type prefix and target title

what is a member
  a participating annotation identity
  candidate observation unit = (owner, Property, point Segment), even for repeated targets
  same label or target never merges uses, two mounts never add members

what is a domain
  owner-scoped series identity + eligible population + optional order and derivation
  may span relevant Blocks or Pages, even across eligible types
  type, physical lane, contiguity, equal names and equal numbers confer no membership

what is an observation
  permitted current image or change at a particular Open, revision and coverage
  no authored mark, permission, shared cross-Document state or durable receipt follows
~~~

**Proposed choices for disposition.** A multi-point Property would expose its point parts separately within an individual observation. Ranges in a mixed Property do not acquire point labels. A single specification per Property costs less but cannot express different daggers on two parts. A provider can group repeated references by qualified target for numbering, then fan out the result to the same participating parts. Distinct occurrences of a Note may instead count separately. Neither choice follows from Note identity.

| Domain source | Identity and life | Failure or cost |
|---|---|---|
| Authored | Explicit local series ID and chosen participants. Create, reassign or dissolve deliberately with history. | Needs persistence, duplicate/copy and orphan rules. Dissolution must explain affected bindings. |
| Derived | Provider key plus stable eligible scope ID and series discriminator. Reconstruct membership from admitted facts on demand. | Same-type series within one section need an additional discriminator. Ownership moves may change membership. |
| Combined candidate | Explicit authored series where chosen, derived eligibility and order. Keep separate IDs through moves. | Propose one effective label series per part, multiple compatible observation groups. Ambiguous effective bindings remain unavailable pending choice. No implicit reassignment on scope loss. |

Propose retaining explicit selections, parameters and overrides in admitted native extension data through manual Save. Distinguish an explicit absence from no local choice if a domain offers defaults. A default needs deliberate policy participation. No implicit numbering. A stored ID and version designate an installed bounded function. Each declares input fields, dependency radius, cost limit, deterministic evaluation and output limits. No executable payload, ambient time, AI, network, side effects or additional grant. Explicit specification edits are native edits. Recalculation is transient. A provider binding can disappear independently of native decoding.

~~~algorithmica
purpose Resolve a label without changing the anchor, target or authored value.
operation resolveLabel(part, context)
  verify current read scope and admitted point
  if explicit choice exists -> use it, including explicit absence
  else if agreed defaults conflict -> unavailable pending choice
  else select sole agreed default or absent
  absent -> no label
  authored -> present exact literal as inert text
  derived -> resolve matching enabled provider and version
    obtain only permitted declared dependencies including membership when required
    if missing, forbidden, ambiguous, incomplete or over budget -> unavailable with safe reason
    if calculation outstanding -> pending, previous number has no current standing
    use startDemand and the generation checks below for every derived result
    return label or explained unavailability, retain original specification either way
~~~

The [Liminal comparator](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/docs/development/LIMINAL_SPACES_INVESTIGATION.md#L48-L52) numbers Notes per owning space by anchor order, breaks ties by authored Note order and puts unanchored Notes last. It avoids ordinal history. [Navigation](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/docs/development/LIMINAL_SPACES_REFINEMENT_AND_QUALIFICATION_REPORT.md#L29) re-resolves identity. A point population excludes a Note with no point. There is no automatic migration. [MI-006](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/semantica/misunderstandings.xml#L76-L85) rules out inferring a tie policy from stored array positions. For the witness only, use explicit section order, Block order therein, scalar gap then declared unique tie rank. Missing required order evidence makes that numbering unavailable. No canonical global order.

## Reuse and missing evidence

| Native path at accepted revision | Correspondence and limit |
|---|---|
| [Snapshots](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/sdk/records.ts#L77-L92), [typed traversal and local query](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/sdk/standoff.ts#L202-L236), [lease](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/resource-contracts.mts#L79-L93) | Mark ID can differ from Property ID. Resolve through Segment, retain former mapping for removal. Traverse eligible types at one revision, then read actual point parts. A single-extent inspection cannot enumerate a mixed Property. |
| [Lease mapping](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/lease.mts#L195-L223), [decode](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/standoff-codec.mts#L83-L108) and [encode](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/standoff-codec.mts#L134-L169) | Use authored Property ID plus live Segment handle within this epoch. Numeric handles cannot key saved overrides. The public mapping shown covers Properties. If per-part data lives outside the Segment, require a stable authored Segment key at that boundary or co-locate it. No new mapping required for transient use alone. |
| [Editor change](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/sdk/editing.ts#L59-L82), [subscriptions](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/sdk/editing.ts#L232-L246), [detail](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/block-publication.ts#L29-L56) | Capture before/after exceptions, touched headers and splice(s) synchronously. Ordinary translation may have no exceptional record. Keep only necessary identities and dependency damage. |
| [Writer](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L1044-L1056), [participant delivery](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/block-publication.ts#L68-L114), [owner revision last](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L1116-L1129) | Block changes precede component, relationship and owner delivery. A structure-only edit may have no text delta. Additional inactive participants can be skipped. Revision alone supplies no membership evidence. |
| [Moves and role phases](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/sdk/records.ts#L92-L121), [logical readers](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/extensions/edition-mentions.mjs#L89-L132), [lease lifetime](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/application/resource-contracts.mts#L118-L141) | Observe logical eligible sources including unmounted ones. Reconcile changed role lists after mount, never publish the release half. The existing mention reader can revisit all typed headers after structure changes. Avoid copying that cost to unrelated domains. |

**Candidate gap boundary.** Reuse [native publication and sparse rebase](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/semanticon/editor/standoff/behaviour.alg.md#L77-L148). Use retained prior Block-to-part membership and final affected roles to recover removals. Reconcile newly reachable Blocks by local query, including replay. If an eligible population cannot be covered this way, return only the missing writer evidence for approval, for example scoped affected Property and Segment IDs with old/new Block membership at that revision for inactive participants. Require proof of coverage or publish partial. No global feed, persistent log or unconditional SDK addition. Provider binding, scope and grant withdrawal also need an observable lifetime independent of writer changes.

## Demand and causal order

[Human Approval II](approval-ii.smp#DependencySensitiveEvaluation) supersedes **both** my [expiry at an unchanged barrier](https://github.com/argimenes/mutable-os/blob/f0dc1ebcabd343c6b90cfa6a075a0d875dfb46f0/metamorphosis/verification/gloss-mode-local-references-i/domains.alg.md#L102-L104) and [same-revision completion test](https://github.com/argimenes/mutable-os/blob/f0dc1ebcabd343c6b90cfa6a075a0d875dfb46f0/metamorphosis/verification/gloss-mode-local-references-i/domains.alg.md#L125-L128). Either could starve a valid job. Reuse [Semantic Locality of Invalidation](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/semantica/revisions/semantic-invalidation-i.xml#L5-L10). [IMP-I-009](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/semantica/implementation-register.xml#L347-L364) rechecked the actual Entity predicate or identity rather than expiring it on unrelated database writes. Here the predicate is continuity of the function’s permitted inputs. The ledger token and its storage belong to that earlier owner.

| Five Whats | Owner revision | Generation | Continuous evidence |
|---|---|---|---|
| What is it? | One committed native image in one Open | Fresh transient identity of a compatible evaluation | Proof covering every required input since the witness |
| What does it do? | Orders observation and replay | Selects eligible work and result | Allows that generation to span commits |
| What determines it? | Writer installation | First complete demand or replacement after invalidation | Coherent initial read plus each relevant delta or proved exclusion |
| What does it depend on? | Owner lifetime and publication | Scope, immutable inputs, binding, authority and live demand | Complete observation including arrivals, exits and changes outside the writer |
| What is excluded? | Proof of relevance or permission | Durable ID, job start revision or output value | Mere silence, same count, equal digest or equal final wording |

~~~algorithmica
purpose Share a calculation only while its actual evidence stays valid.
scope S within (Open, epoch, demand lifetime)
  compatible key := individual or domain derivation, provider/version, specification,
                    parameters, effective policy, scope and permitted dependency image
  witness := immutable member and part identities, relevant order and tie evidence,
             declared fields including positions when used, binding and read authority
  G := never-reused generation for this continuously witnessed input
  reconciledRevision := latest coherent barrier covered by that proof
  retain permitted subscribers, current result or coverage state, at most one pending job per G

observeAnnotation(client, Property, fields) -> startDemand(client, individual(Property), fields)
observeDomain(client, series, fields) -> startDemand(client, population(series), fields)

operation startDemand(client, selector, fields)
  prove owner, entitlement, lifetime and installed binding for requested computation
  subscribe cancellably before initial read to relevant logical sources, future arrivals,
    parent roles, owner barrier and required policy, provider and grant changes
  join compatible S only within this Open, never widen a subscriber's visible fields
  if new -> collect typed headers, actual parts and dependencies at one coherent image
    traverse in bounded steps, close expired cursors, never combine incompatible partials
    reconcile buffered changes through current barrier or withhold incomplete fields
    retain only needed Block-to-part, part-to-series, ordering and dependency evidence
  if incomplete -> report pending, partial or unavailable safely, recover only on demand
  else establish G if absent and launchIfNeeded(S) for demanded derivations only
  initialise permitted projection at this boundary before subsequent deliveries
  return observation and cancellation, no extra calculation for another compatible view

operation launchIfNeeded(S)
  require live entitled demand and complete current proof
  if matching result, explained failure still current or pending job -> return
  reserve one unique job J before invocation
  J.token := (Open, epoch, demand lifetime, compatible key, G, witness, binding, job identity)
  J.startRevision := reconciledRevision for provenance only
  evaluate admitted function on immutable inputs within provider bounds, no effects
  route success, invalid output and failure through complete(J, outcome)

on local native delivery
  accumulate by Open, epoch and revision, capture synchronous detail before expiry
  include header changes, single splice or ordered pair in successive coordinates, old and new
    memberships, moves, role release and mount, retirement, creation and replay
  withhold current claims for unreconciled commits, retain job until impact is known
  on lost authority or lost continuity apply immediate withdrawal or Unknown below

operation classifyImpact(S, committed change)
  if missing required coverage, delivery gap or unverifiable continuity -> Unknown
  if actual declared inputs, effective binding, policy or protection invalidated -> Changed
  test actual old and new member IDs, order, ties, specification and permitted dependencies
    compare translated gaps only as required for ordering, declared inputs or demanded anchors
    a range shift can leave relative order intact while changing absolute positions
    equal revision, label, count or digest alone proves nothing
  if positive evidence of equivalence through this change -> Unchanged
  otherwise -> Unknown

on coherent owner barrier(R) in owner publication order
  reconcile final affected memberships, roles and declared inputs once
  use scoped evidence to identify affected or uncertain demand, including former members
  advance logical coverage through R for proved exclusions without enumerating all scopes
  for each affected or uncertain S with demand
    branch on classifyImpact(S, final coherent change)
    Unchanged -> advance proof through R, keep G, witness, job and valid result untouched
    Changed -> retire G and its currentness before requesting best-effort cancellation
      reconcile latest inputs, establish fresh G and launchIfNeeded only if complete and entitled
      otherwise expose actual coverage
    Unknown -> retire G and its currentness immediately, make old work ineligible
      cancel where possible, explain coverage, reconcile scoped evidence on live demand
      only after complete recovery establish fresh G and launchIfNeeded
    independently update demanded anchor, membership, order, meaning and specification fields
  stage coherent projection at R
  for each deferred completion ready for this barrier, even on a proved exclusion
    admitReady against staged current fields as part of this same installation
    hold callbacks until the whole projection is installed, no waiting for another edit
  install before public delivery, service ready work before yielding to later unrelated commits
  before each public callback recheck authority, demand and current projection
  filter individual changes by identity, existence, anchor, meaning and label specification
  filter domain changes by permitted membership, order, policy and requested inputs
  for both publish only actual differences including resolved labels or coverage transitions
  no label delivery, restart, rebind, population scan or rerun solely for R advancing

operation complete(J, outcome) through the same owner-serial admission as the barrier
  if Open, lifetime, binding, G or exact pending slot no longer matches
    discard without touching any current slot, output, coverage or callback
  if provider, demand or required authority expired -> apply withdrawal, discard
  if latest committed image still awaits reconciliation
    retain completion in J's slot for that barrier, no current publication, no polling
  else admitReady(J, outcome)

operation admitReady(J, outcome) at reconciled boundary
  resolve latest committed R including logically advanced coverage
  require same Open and epoch, demand lifetime, compatible key, live slot and G,
          immutable witness continuously proved through R, current binding,
          policy, read authority and compatible demand
  if superseded -> discard without touching successor
  if still matching but evidence fails -> reconcile Changed, Unknown or withdrawal as applicable
    discard and return, no stale output or blind relaunch
  if failure or invalid output -> stage explained unavailable for this G, preserve authored state
  else merge only computed values by exact identity into current permitted projection at R
    never relabel a snapshot from J.startRevision as current
  recheck all requirements and latest boundary at installation without intervening callbacks
    new unresolved barrier -> defer matching completion, repeat proof there
    lost eligibility -> discard under the same rules
  install projection and release only J's matching slot as one serial step
  before each callback recheck lifetime, grants, binding, generation and coherent observation
    suppress revoked or superseded delivery, compare with that reader's last permitted image
    publish actual demanded differences only, with Open, R, identity and coverage
    isolate observer failure, never expose ungranted fields, membership or counts

on policy, scope, provider or grant transition even at identical R
  on actual revocation immediately suppress queued content and disconnect expired readers
  reclassify surviving demand, invalidate changed binding even if visible value agrees
  preserve shared work only with independent complete permission and equivalent inputs
  apply Changed or Unknown as at a barrier for affected eligible scopes
    never wait for another native revision to repair coverage or launch eligible work
  missing provider -> withdraw derived output, explain availability to eligible readers
  never erase accessible authored specification or annotation

on subscriber cancellation or expiry
  release its callbacks and projection, preserve compatible authorised demand
  last withdrawal -> expire demand lifetime first, cancel where possible, release maps and listeners
  Undo and Redo -> reconcile native effects, never revive retired G or grants
  new demand or fresh Open -> fresh lifetime, reconstruct admitted authored facts on demand
~~~

**Causal boundary.** [Native publication](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L1044-L1056) ends with [owner revision delivery](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/document.ts#L1116-L1129). [Synchronous withdrawal](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/chrysalis-i/core/subscriptions.ts#L1-L18) protects listener eligibility. Neither supplies a domain witness or serialises external completions. Proposed extension integration uses one logical reader per compatible demand in the Open, staging through its revision callback. A completion arriving mid-publication joins that barrier. Otherwise admit immediately at the current reconciled image. An already-ready completion cannot be put behind another unrelated revision indefinitely. If observers cannot prove continuity for an inactive source or a provider cannot signal revocation, return the missing scoped membership or lifetime evidence for review. Until resolved expose incomplete coverage. No new global service.

**Liveness.** Given continuing entitled demand, a functioning provider, completed work, continuous proof and fair barrier service, every unrelated commit preserves the same eligible slot. The first reconciled opportunity admits it. No quiet interval is required. Changing relevant inputs continually makes no such promise.

## Documentary witnesses

[Authority](approval-ii.smp#ReactiveWitnesses). These sequences are future discriminators. Ordinal numbering illustrates one separately commissioned consumer.

~~~algorithmica
witness ContinuousUnrelatedTyping
  control -> run one job to completion between each pair of edits, all old ordinal tests pass
  counterexample -> let every unrelated edit arrive before completion
    old barrier expires J or old completion rejects its start revision, repeat forever
  corrected -> start J at R0 for G, reconcile R1..Rn proved unrelated
    same J and G, one launch, zero revision cancellations, series scans or label deliveries
    complete J while typing continues -> admit at current coherent Rk with current native fields
    no second launch, pause or reuse of stale observation

witness RelevantChangeAndABA
  start J0 for [a,b,c] at G0, insert x before b -> [a,x,b,c] at G1
  late J0 cannot clear J1 or publish, required ordinal suffix x=2 b=3 c=4
  Undo -> [a,b,c] at fresh G2, neither earlier job can fill G2 even with matching labels
  Redo -> fresh G3, surviving identities unchanged

witness DistinctDependencyFields
  translate gaps equally with order and ties intact -> retain order-only job
  update demanded anchors, renew absolute-gap derivation, no work or delivery for unrelated same-type B
  two compatible readers of A -> one calculation with separately filtered callbacks

witness BarrierAndCoverage
  complete between release and mount -> no current delivery before final owner barrier
  at barrier admit only on continuous proof, missing required delta -> Unknown
  recover complete scoped image under fresh G, reject old job even if same label

witness AuthorityWithoutRevision
  revoke one reader at fixed R -> no queued or late content for it
  retain J only if remaining demand independently proves the same permitted computation
  withdraw provider -> unavailable, reject late output, preserve authored meaning
  cancel last demand then reacquire or reopen -> new lifetime, old slot inaccessible

witness AuthoredMeaning
  unlabelled end gap, authored dagger and derived ordinal coexist
  insert earlier point -> renumber only dependent results, replay from restored inputs
  unchanged fixed label, target, scalar count, caret, selection and point identities
  no extra authored edit, history, Save or durable ordinal
~~~

Count dirty scopes, actual inputs rechecked, lost coverage and compatible jobs separately. Count cold eligible headers visited, parts read, parent and logical Block subscriptions, retained keys and output bytes, one ordering pass per series (comparison sort up to O(m log m) for m members). Count changed-role list reads and index maintenance separately from the three affected outputs. A flat order vector can move a suffix. Earlier insertion can renumber the entire series. Wider dependencies require a declared bound or separate review. Measure actual re-evaluations, callback counts, stale discards and last-release residency later. No per-member Document walk, SQL, network, Cabinet scan or new scheduler. No runtime measurements here.

## Glossary

[Property](../../ontology/glossary.md#term-property) is annotation identity. [Segment](../../ontology/glossary.md#term-segment) is one identified extent. [Gap](../../ontology/glossary.md#term-text-gap) counts preceding scalars in a source Block at a revision. [Affinity](../../ontology/glossary.md#term-affinity) determines the insertion side. A [delta](../../ontology/glossary.md#term-delta) describes committed change. [Occurrence](../../ontology/glossary.md#term-occurrence) means one mounted presentation. [ZWA](../../ontology/glossary.md#term-zwa), [label specification](../../ontology/glossary.md#term-label-specification) and [domain](../../ontology/glossary.md#term-annotation-domain) are defined above. [Owner revision](../../ontology/glossary.md#term-revision) and [evaluation generation](../../ontology/glossary.md#term-evaluation-generation) have different lifetimes.
