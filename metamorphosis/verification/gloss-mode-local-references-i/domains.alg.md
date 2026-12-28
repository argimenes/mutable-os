# Point labels and reactive annotation domains

[Point authority](authorial-agency.smp#ZeroWidthLabels) · [Domain authority](authorial-agency.smp#ReactiveDomains). Proposed addition to [editor Standoff](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/semanticon/editor/standoff/behaviour.alg.md) using [native authoring](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/semanticon/editor/authoring-and-history/behaviour.alg.md#L59-L130) and [registration](https://github.com/argimenes/mutable-os/blob/f2700039c2488bc857170316647d97ec886b97ee/metamorphosis/semanticon/extensions/registration-and-discovery/behaviour.alg.md). Separate review from the first Gloss slice. The capabilities are settled. All carriers, policies, observation shapes and example functions are candidates.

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
    evaluate against immutable inputs, validate result and evidence before publication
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

~~~algorithmica
purpose Observe a single annotation or an authorised population in one Open.
observeAnnotation(client, Property, fields) -> observe(client, individual(Property), fields)
observeDomain(client, series, fields) -> observe(client, population(series), fields)

operation observe(client, selector, fields)
  check live lease, owner, scope, permitted fields and provider lifetime
  share only within one Open and equivalent permitted dependency image
    include series, function version, parameters, scope and policy generation in compatibility
    an individual ordinal can require population reads, never disclose extra members
    if dependency access is insufficient -> withhold result, no inferred counts
  attach cancellable listener and withdrawal hooks before reading, capture revision
  for first compatible demand subscribe once to relevant logical sources and parents
    observe owner revision and required policy inputs, include future eligible arrivals
    read requested identity or traverse eligible population in bounded steps
    retain part-to-series and Block-to-parts mappings, order and demanded output evidence
    if interrupted -> merge only proved deltas or discard expired traversal, expose partial
  initialise subscriber at a coherent boundary, queue later changes behind that boundary
  return current permitted image with coverage and cancellation

purpose Publish one interpretation of the entire edit, including Undo and Redo.
on local delivery
  collect by epoch and committed revision, resolve transient detail before callback returns
  capture both ordered splices in successive coordinates when supplied
  hold public delivery until owner revision barrier, invalidate previous currentness on change
  between callbacks a read for a newer revision reports pending until reconciled

on owner revision barrier
  if no relevant damage and continuous coverage -> retain valid image, no population work
    if older pending work exists -> expire stale job, rebind unchanged inputs for current demand
  else reconcile final state of affected roles, touched headers and changed parts once
    include previous memberships for removals, new memberships for arrivals and both for moves
    on splice test affected points, tie boundaries and declared position dependencies
      relative order unchanged -> retain order-only results
      absolute inputs requested -> invalidate affected translated positions too
      resolve precise gaps only for changed dependencies or demanded anchor observations
    for each affected compatible population with demand
      update membership and applicable order, compare actual declared inputs
      retain outputs for unchanged inputs, including unchanged ties
      else derive once for dependent members, compare by exact part identity
      stage coherent image, or pending, partial or unavailable with explicit coverage
  if reader continuity lost -> invalidate affected coverage, rebuild only on eligible demand
  install staged projection before callbacks, then filter by selector, interest and grant
    include Open, revision, applicable series and binding generation, coverage and identity
    individual -> existence, anchor, meaning, specification, participation changes as requested
    domain -> entries, exits, order, policy and relevant inputs as requested
    both -> only changed resolved values or coverage/currentness transitions
    a removed member loses its previous result, never assign the next member its identity
    one revision alone does not count as a label change

on asynchronous completion
  require same owner, epoch, revision, binding, dependency evidence, demand and grants
  mismatch -> discard, request fresh outstanding work only for still eligible demand
  match -> install one coherent result, deliver changed outputs and currentness
  evaluation failure -> explain unavailable, retain recoverable meaning

on scope, policy or provider change without a native edit
  expire affected binding generation immediately, cancel invalid work
  if still entitled -> resolve affected fields anew at current revision
  if provider missing -> withdraw derived outputs, keep accessible authorised authored meaning

on cancellation, consumer close, source expiry or revocation
  disconnect that subscriber, drop queued deliveries and release its local view
  recheck lifetime before each callback, isolate observer failure
  on last compatible demand -> cancel work, close cursors, release maps and subscriptions
  never revive expired permissions or listeners on Undo or fresh Open
  reopen -> restore native identities, anchors, values and specifications only
    recompute from current eligible facts on demand
~~~

An annotation removed while its Document is live can deliver a terminal absence under a still-valid read grant. A revoked client receives no further content. A continuing domain can observe a restored member after Undo. Loss of a mounted occurrence withdraws that consumer alone. Preview, scroll and remount change neither membership nor authored history.

## Proposed witnesses C–E and cost

~~~algorithmica
example sequential ordinal in authorised series A only
  cold A = [a,b,c], B = [d,e] of same type in another series
  subscribe domain A, individual b through two views and control B
  insert x before b -> A = [a,x,b,c]
  one A calculation from first changed rank -> x=2, b=3, c=4
  retain a=1, deliver b once per subscribed view, B evaluations and deliveries = 0
  remove x or Undo -> drop x and update b,c, Redo -> same IDs
  move Block containing c before a -> recompute affected order interval
  translate all gaps equally -> no ordinal update, contrast absolute-gap function
~~~

Alongside those series keep an unlabelled end gap and a fixed †. Verify identical text, scalar count, selection, caret, independent targets and accessible IDs across relabelling. Change policy, replay and reopen. Revoke one reader during pending work, close the other, withdraw provider, then complete stale work. Require candid coverage, no leak and no revived grant.

Count cold eligible headers visited, parts read, parent and logical Block subscriptions, retained keys and output bytes, one ordering pass per series (comparison sort up to O(m log m) for m members). Count changed-role list reads and index maintenance separately from the three affected outputs. A flat order vector can move a suffix. Earlier insertion can renumber the entire series. Wider dependencies require a declared bound or separate review. Measure actual re-evaluations, callback counts, stale discards and last-release residency later. No per-member Document walk, SQL, network, Cabinet scan or new scheduler. No runtime measurements here.

## Glossary

[Property](../../ontology/glossary.md#term-property) is annotation identity. [Segment](../../ontology/glossary.md#term-segment) is one identified extent. [Gap](../../ontology/glossary.md#term-text-gap) counts preceding scalars in a source Block at a revision. [Affinity](../../ontology/glossary.md#term-affinity) determines the insertion side. A [delta](../../ontology/glossary.md#term-delta) describes committed change. [Occurrence](../../ontology/glossary.md#term-occurrence) means one mounted presentation. [ZWA](../../ontology/glossary.md#term-zwa), [label specification](../../ontology/glossary.md#term-label-specification) and [domain](../../ontology/glossary.md#term-annotation-domain) are proposed vocabulary defined above.
