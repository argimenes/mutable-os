# TO-BE · Independent working state and shared file publication

[Authority](commission.smp#Human-Decisions) · [Source journey](correspondence.md) · [Choices for disposition](README.md#decisions). These conceptual operations propose amendments to existing homes. Names describe evidence and responsibility, without declaring APIs, stored fields or an extra service. Guards refuse before effect. Unresolved evidence cannot satisfy a guard.

## Which state belongs together

Extend the reading of [qualified identity](../../semanticon/shared/identity.alg.md#L8-L22) and [working owner](../../semanticon/editor/authoring-and-history/behaviour.alg.md#L23-L46) at their use sites. Keep the durable identity vocabulary intact.

~~~algorithmica
import { QualifiedBlockIdentity } from "../../semanticon/shared/identity.alg.md"
import { OwnerRevision } from "../../semanticon/editor/authoring-and-history/behaviour.alg.md"
import { NativeFileBinding } from "../../semanticon/persistence/native-save/behaviour.alg.md"
import { LiveNativeClient } from "../../semanticon/workspace/resource-routes/behaviour.alg.md"

type WorkingInstance = {
  root: QualifiedBlockIdentity    // admitted logical Document and root, unchanged by Open
  binding: NativeFileBinding      // stored case only, K includes Cabinet and storage namespace
  load: exact live residency      // proposed instance discriminator, epoch guards reuse
  editor: Document Editor         // owns this writer, journal, content and local checkpoint
}
type LiveTarget = {
  instance: WorkingInstance       // resolved by issued client, never supplied by assertion alone
  client: LiveNativeClient        // revocable lease and actual route participation where required
  block: QualifiedBlockIdentity   // must belong to this instance
  expected: OwnerRevision         // within this instance's epoch only
}
type SaveAttempt = {
  origin: WorkingInstance         // retains only necessary writer and settlement pins
  capture: immutable wire image   // includes exact checkpoint callback and local sequence
  base: observed binding state    // generation originally opened or last confirmed for origin
  permission: scoped evidence     // actual author, actor, applicable effect and lifetime
}
~~~

Two copies of the same address can denote different live text. Every local handle, gap, revision and delta is interpreted through the selected instance. An occurrence owns its own directed selection, provisional input, geometry, focus and subscriptions. The Application stages clients. The Document Editor owns authorial operations and calls the existing native writer for each admitted change. File authority orders installations. None of these roles establishes the identity of an author.

## Acquire and retire

Refine the resolution step inside [restoreNativeRoute](../../semanticon/workspace/resource-routes/behaviour.alg.md#L56-L77) and ordinary acquisition. R1–R3 are design recommendations.

~~~algorithmica
operation acquireWorkingClient(intent, authenticated participant, active Cabinet)
  authenticate request, reserve new or restored route participation before I/O if needed
  choose by explicit intent
    IndependentOpen(K) or cold restoration of one eligible route:
      read a verified saved generation at K, including recovery of ambiguous state
      check Cabinet, exact binding, root, owner and supported profile
      reject competing live location for same logical owner in this Cabinet
      admit another instance at the same K and owner with a fresh epoch
      initialise its own editor, empty local history and clean checkpoint from that image
    AdditionalView(existing):
      require eligible current participation in the exact existing instance
      mount through existing client or separately admit a client to that instance
      retain editor and history, allocate only local presentation state
    SelectTab or resume a still-delivered route:
      return focus to eligible existing client without a new reservation or writer
    NewDocument → use existing new identity and initial unsaved checkpoint
    SaveAs → return existing derivative publication under exclusive destination rules
    Adoption → return existing protected working-copy negotiation with identity checks
    ExplicitEcho → return dependent connection through separate resolution
  after waits recheck grant, Cabinet interval, cancellation, membership and binding
  deliver client only to intended participant, otherwise release this attempt's pins
  preserve established file effects and independently delivered clients

operation retireClient(client, closing group)
  count surviving writer clients of this exact instance outside the closing group
  if last and indispensable dirty work then obtain existing close disposition
    recheck version, survivors and outcome after any wait, preserve work on cancel or refusal
  remove only this participation and subscriptions under actual retirement disposition
  on final discard retire dependent reads of this working image
  preserve or abandon route membership according to existing explicit retirement intent
  release instance after acquisition, client, read and admitted Save obligations end
  remove owner-to-binding protection only after its last applicable claim
~~~

**R1.** Reuse current resident objects, indexed by actual load, and keep the owner-to-binding check many instances to one admitted location. Do not derive load identity from a caller-supplied epoch string. Coalescing can share verified immutable input for coincident eligible opens at the same generation. Each independent Open reconstructs its own mutable state. Cancel a departing waiter without aborting remaining eligible readers. A fresh request may share input only after satisfying its own freshness contract. A new Open after publication must bypass obsolete pending or closed-wire offers. A stale completion can retire only its own claim.

**R2.** Restore an eligible cold route from the saved image independently unless an existing explicit association proves common instance intent. No inference from matching route targets. Cold restoration of intentional multi-route sharing needs a separate decision if the association is absent. No new persisted session ID proposed. On Cabinet withdrawal cancel pending delivery and scoped observations, retire ineligible actions and preserve admitted work under its own lifecycle. Do not retarget a client to the next activation.

## Author and replay

[submitNativeOperation and replayNative](../../semanticon/editor/authoring-and-history/behaviour.alg.md#L46-L89) operate inside the selected editor. Keep all existing native validity, no-op, failure and publication rules.

~~~algorithmica
operation requestAgentParticipation(agent, human author, target, intended effects)
  show actual agent, Document, working instance, binding and requested scope
  request human decision separately for authoring and for Save as applicable
  one explicit commission may cover both, record only its actual grants
  missing, declined, expired or withdrawn authority permits no corresponding effect

operation admitAuthorialEffect(target: LiveTarget, operation, participation)
  require exact issued client, active instance, eligible source and registered action
  require target ownership, expected epoch and revision in this editor
  under actual writer guard require current permission for this actor and action
    for concurrent AI require matching human authoring permission
    recheck every affected participant and independently governed source
    Undo or Redo → dispatch registered history command to this editor
    ordinary change → submitNativeOperation within this writer
  on effective change publish coherent delta to this instance's eligible dependents
  update local journal and dirty state under existing checkpoint rules
  never advance a sibling editor from logical identity alone
~~~

**R3.** An authenticated participant exercising a capability and the author on whose behalf it acts must be established separately. Reuse trusted admission and revocable lifetimes where sufficient. The [Research review](../../chrysalis-i/mutable/providers/research-review-controller.mts#L88-L118) illustrates checking the original proposal, reviewer, source and lifetime after asynchronous work. It confers no general agent permission. Revoke a pending request on loss of a required scope. Closure after an admitted effect cannot erase it. Do not infer access to history, other people's edits, Echo receivers or a newer publication from an unrelated grant. Scope of replay by a delegated agent needs disposition. Keep [Q01](../exegesis-i/authority-capabilities/acceptance.md#q01-actual-effect-admission) open at the mechanism level.

## Save and acknowledge

Refine [conditionalReplacement and acknowledgeNativeCapture](../../semanticon/persistence/native-save/behaviour.alg.md#L63-L98). **R4** proposes binding-local coordination under the existing file authority. One current predecessor for K and one local checkpoint per editor answer different questions. Publication order is the actual order of successful native installations. A content token, request sequence or arrival order cannot supply that order.

~~~algorithmica
operation explicitNativeSave(origin, participant)
  require eligible active client and explicit Save for this bound native Document
  capture immutable bytes and their own writer checkpoint, pin matching settlement
  bind the request to the origin’s observed base and actual requesting participation
  enqueue SaveAttempt for exactly K, retaining originating participation evidence

operation publishAtBinding(attempt, K)
  serialise at existing binding authority, keep predecessor selection inside that scope
  resolve any earlier uncertain attempt before allowing a competing installation
    exact verified capture → settle that attempt under its existing read-back rules
    unchanged known predecessor → preserve predecessor, no new success inferred
    unknown or conflicting result → retain uncertainty or conflict and stop
  under the actual binding reservation verify predecessor, owner, root, namespace, Cabinet and storage safety
  choose conditional expectation
    unchanged verified base → ordinary existing conditional path
    knowingly same human author across all relevant intervening publications
      with trusted continuity from base through actual predecessor at K
        → use that verified predecessor for this explicit Save
    otherwise → no automatic substitution, preserve conflict safeguards
  prepare exact image through existing conditional replacement without releasing ordering
  preparation or queue waits never freeze permission
  at actual installation admission
    require binding and predecessor still eligible and actual Save authority current
    for concurrent AI require applicable human Save permission
    if an intervening conflict needs separate disposition require it before replacement
    on withdrawal or lost proof refuse without installing
  install atomically under existing managed file authority
  complete receipt → establish binding outcome in installation order before independent delivery
  uncertain outcome → seek exact read-back, never repeat installation on speculation
  definite failure → retain prior checkpoint, report refusal and preserve working edits
  release this pin only with settlement or safe handoff of unresolved evidence

operation settle(confirmed attempt, actual binding order)
  require complete receipt or verified-content outcome for this exact capture and binding
  acknowledge only the originating capture in its own local checkpoint sequence
    never displace a newer confirmed local capture
  dirty(origin) := current content identity differs from its confirmed checkpoint
  retain origin’s own confirmed generation separately from K’s current generation
  only a current winning installation can supply K’s head and closed-wire eligibility
  fence derived publication by K, verified generation, current attempt and preparation base
  return actual native outcome independently of secondary coverage and UI lifetime
~~~

**R4 candidate for proving continuity.** A bounded strategy for review, conditional on a human-approved way to identify the author and prove knowing participation. The interval below can be an ephemeral identity at the file authority. It does not require keeping a sequence of author records.

~~~algorithmica
on observing an admitted base
  retain its token and the current trusted interval if one exists
on actual managed installation by proven author H
  if actual predecessor differs from known head or proof was lost
    end prior continuity
  if interval absent or held by a different author
    begin distinct interval for H at this installation's verified predecessor
  extend only on proved outcome, never from client response order
on unknown intervening outcome
  suspend reliance on continuity until proved, otherwise break it
mayAdvance(attempt, head) requires
  same verified K and logical identity, current explicit permission and knowing use
  actual predecessor equals head and head belongs to this proven author
  origin base observed inside this interval or proved to be its exact starting predecessor
  no uncovered publication between that observation and head
~~~

An opening token equal by coincidence to an interval's starting predecessor cannot prove the observation relationship. If this distinction cannot be established through the existing authority, refuse substitution and return the missing evidence for review. Do not use selection of an Application as an author declaration.

**Evidence boundary.** A scoped local author identity plus a trusted continuous sequence of managed publications could permit the substitution. Retain evidence only while needed by open bases and pending attempts. A different author, unaccounted change, discontinuity, lost activation evidence or uncertainty breaks that proof. Compare actual contents under the existing reservation. A hash match alone cannot certify the actor, including a change away and back. An unchanged base uses ordinary conditional safeguards. Exact read-back can establish installed content without establishing who installed it. No external-writer surveillance or stronger filesystem guarantee is assumed. Across restart or uncoordinated authorities, missing proof cannot license stale-base overwrite.

**Order example.** A and B start at T0. A saves image A1. B knowingly saves B1 later under the same proven author. B1 supersedes A1 at K even if B's revision is smaller. A late A1 response may settle only A's original checkpoint. If A edited to A2 meanwhile, A stays dirty. Otherwise A can be clean but divergent from K. No instance silently reloads. An independent C reads B1. A derived A1 job returning late cannot advertise current coverage. A reader needing a saved location must verify current saved generation, then resolve the exact authored identity in its intended presentation.

**Failure boundary.** Reuse [attempt eligibility and recovery](../../chrysalis-i/host/native-corpus.mjs#L232-L299) against the verified file and SQLite head. Distinguish unavailable, stale and incomplete results. Intent or projection failure cannot veto an eligible native Save. Preserve independent Graph and Audit records. A missed intent may leave coverage incomplete until existing scoped reconciliation. An unresolved Save must remain recoverable without retaining a whole editor indefinitely. The last-client handoff and any stronger provenance across activation loss require review before construction.

## Echo and live demand

~~~algorithmica
operation resolveDependentSource(address, receiver, source offer)
  require admitted scoped authored address and eligible receiving participation
  resolve the intended source instance through actual binding and live participation
  if competing eligible instances and no established choice
    return unresolved pending human policy, never pick by list order
  verify exact Originator lease, target, route, receiver and binding
  follow only that editor's admitted initial state and subsequent eligible deltas
  for an allowed intention check both participants and source permission at effect
  commit only through that source writer and history
  on retirement withdraw that connection without switching to a sibling

operation observeMembership(request)
  saved → verify binding and saved token, use saved coverage independently of live clients
  live → resolve exact delivered route and client, pin its epoch and revision
         page through this instance only, recheck after Knowledge waits
         return stale or unavailable on changed or missing participation
~~~

**R5.** Ambiguity refusal is a proposed conservative selection rule. Preserve intra-instance references and already unambiguous source contracts. Explicit selection among candidates and subsequent reacquisition remain open. Keep the persisted address free of transient lease or epoch data. A reader, an Echo and a second viewport have distinct authority.

## Glossary

A [Document](../../ontology/glossary.md#concept-document) has logical identity. Here an instance is one open working state with its own [epoch](../../ontology/glossary.md#term-epoch). A [checkpoint](../../ontology/glossary.md#term-checkpoint) identifies acknowledged local content. A [token](../../ontology/glossary.md#term-token) identifies stored content under the provider's contract. A [grant](../../ontology/glossary.md#term-grant) admits only its scoped operations.
