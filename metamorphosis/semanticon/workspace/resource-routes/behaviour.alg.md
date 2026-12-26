# Workspace resource routes · Algorithmica

Approved existing architecture, including I-008 authority clarification. [Intent](intent.md), [contract](contract.xml), [cases](scenarios.md).

## Admission and handoff

A Workspace's canonical resource membership supports independently eligible Applications and native writers. The following types make the enduring record, live occupation and native delivery distinct. They express existing domain responsibilities without selecting a new capability or representation.

~~~algorithmica
import { ApplicationIdentity, LiveApplication } from "../../applications/application-lifecycle/behaviour.alg.md"
import { CabinetIdentity, CabinetActivation } from "../../persistence/cabinet-storage/behaviour.alg.md"
import { QualifiedBlockIdentity } from "../../shared/identity.alg.md"
import { NativeFileBinding } from "../../persistence/native-save/behaviour.alg.md"

opaque type RouteIdentity
opaque type RecordedNativeAddress
opaque type PreparedCabinetScope
opaque type ReservationGeneration
opaque type ResourceNegotiation
opaque type NativeLease
opaque type ClientIdentity
opaque type AdmissionObservationInterval

type ReleaseDisposition = "RemoveMembership" | "RetainMembership"

export type CanonicalRoute = {
  cabinet: CabinetIdentity
  id: RouteIdentity
  owner: ApplicationIdentity
  intendedRoot: QualifiedBlockIdentity
  recordedAddress: RecordedNativeAddress
}

type RouteReservation = {
  prepared: PreparedCabinetScope
  route?: CanonicalRoute
  generation: ReservationGeneration
  origin: LiveApplication
  negotiation: ResourceNegotiation
}

export type LiveNativeClient = {
  identity: ClientIdentity
  lease: NativeLease
  root: QualifiedBlockIdentity
  binding?: NativeFileBinding
  route?: RouteIdentity
  observation: AdmissionObservationInterval
  // actual service-issued client and applicable owner/cleanup scope
}
~~~

CanonicalRoute qualifies the durable route within Cabinet identity, admitted definition/instance, intended native owner/root pair and recorded storage key/address. The owner is the actual admitted participant, including existing eligible historical owner claim; a historical record lacking an instance uses actual admitted host restoration and the legacy claim under the existing contract. A remembered ID supplies no claim. Supported divergent native owner/root identities retain their transitional meaning (DW-065). RecordedNativeAddress describes the intended binding, while independently admitted NativeFileBinding identifies the actual file target; no token or permission is inferred from the record. PreparedCabinetScope denotes the actual applicable prepared Cabinet object and its storage/Workspace scope, including same-object distinction from a continuous activation. ReservationGeneration identifies exclusive occupation of the named route under that coordinator. A new pending claim may have no named route until admission; cleanup acts only on its own applicable claim. Negotiation has its own lifetime, distinct from delivered native lease and separately owned observation. A client may be live without a route or stored file. The actual lease remains independent of the originating grant/negotiation according to its own contract.

~~~algorithmica
// IMP-I-027. After reservation, choose by caller intent.
operation resolveWorkingInstance(intent, admitted binding K)
  IndependentOpen or cold route restoration → verify current saved bytes at K
    preserve owner and constituent identities, reject competing owner or filename
    reconstruct fresh editor, epoch, history and opened checkpoint
  Explicit additional client of a selected editor → require exact live issuing client, attach a new admitted lease to its editor
  Select tab or resume delivered route → keep that exact client
  live observation → require exact route delivery or unambiguous eligible source
    reject retired or ambiguous source, never silently substitute a sibling
  close → count only surviving editing clients on the same instance
    apply dirty last-client disposition, retain outstanding Save pins
    release the binding only after final obligations across instances

export operation restoreNativeRoute(R: CanonicalRoute, A: LiveApplication,
                                    C: CabinetActivation, N: ResourceNegotiation): LiveNativeClient
  authenticate actual A.grant in current C; match admitted owner, exact canonical R, intended root and address
  install exclusive reservation Q under actual prepared scope before async resolution/open
  await actual native resolution and session acquisition
  after asynchronous boundaries recheck grant cancellation and current Cabinet
  at actual admission reauthenticate and compare current Q and captured canonical route fields
  verify actual native lease root owner/local pair against R.intendedRoot and eligible binding
  if eligible:
    admit actual live client and applicable route witness
    register client, install live owner-abort and lease-close cleanup
    detach pending cleanup at handoff; deliver current L with lawful observation interval
  else:
    release own pending reservation with RetainMembership
    handle staged session/lease through its actual owner
    report refusal, uncertainty or unavailable acquisition according to contract

On new eligible native non-draft client
  actual native source admission may deliver L before storage and canonical route exist
  an eligible already stored binding may be admitted before live delivery
  direct native lease Save can acknowledge native file independently
  service Save subsequently applies the same stored-pending admission nexus to its eligible binding

export operation admitStoredPendingRoutes(actual eligible stored pending scope)
  for still-eligible addressed pending stored clients:
    admit canonical route once through actual Workspace authority for exact eligible stored binding
    establish owning grant admission and own occupation as applicable
    finish pending bookkeeping; remove matching pending-admission entry
    for previously route-less live client apply the admission observation finalisation below
  Workspace storage acknowledgement follows independently
~~~

Existing delivered native lease, grant and negotiation are different lifetimes. Continuous observation eligibility begins at lawful live delivery under actual admission policy; prior registrations cannot revive after withdrawal and same-object reuse. HC-Q4 retains specific fresh filename/restore distinctions. No generated route for session-only draft or Window solely to participate. A remembered route or old grant cannot substitute current authority.

Actual route-admission event contains only the route identifier. This observation is scoped to the exact live client and captured continuous activation.

~~~algorithmica
On eligible admission subscription(L: LiveNativeClient, observer)
  retired client => refuse
  already assigned route => inert cancellation, no replay or retained registration
  live route-less client => independent registration with idempotent cancellation

On successful deferred admission finalisation of previously route-less L
  after bookkeeping and removal of pending entry capture eligible registrations
  schedule one logical transition containing only route identifier
  after originating synchronous turn, for each captured registration:
    recheck cancellation, actual current client, grant, lease and captured activation
    if eligible invoke once; isolate observer failure from canonical admission
  release completed/obsolete registrations and retained callback references
~~~

Delivery promises no Save/publication settlement. Client release, owner retirement, lease closure or Cabinet withdrawal stops subsequent callback entry; entered work follows its own contract. Successor registrations are independent. No event from direct lease Save alone, failed admission, normal restored stored route initial snapshot, repeated publication, membership removal or session-only draft. No notification work on ordinary editing. [AdmissionDeliveryIsolation](../../../semantica/assertions.xml#AdmissionDeliveryIsolation) retains its independent binding and source.

## Current release and independently authorised abandonment

~~~algorithmica
operation releaseLiveClient(L: LiveNativeClient, keepRoute = false)
  if already retired => no repeated effects
  retire own client/subscriptions and detach applicable cleanup
  select RetainMembership if keepRoute, otherwise RemoveMembership
  release own claim under actual disposition; close own live session even on writer error

On owner abort or lease closure
  owner abort with close selects removal; other owner abort or lease closure selects retention
  use own live retirement and the applicable cleanup under existing contract

operation releaseReservation(Q: RouteReservation, disposition: ReleaseDisposition)
  detach own pending/owned cleanup as applicable
  if Q has no named claim or is stale under actual current occupation => no successor/membership effect
  if current and eligible:
    pending failure/abort retains membership
    for RemoveMembership, attempt actual Workspace writer removal while Q is current
      match recorded owner and actual caller authority
      successful removal forgets matching admitted membership
    on exit relinquish own Q even if Workspace writer throws

operation abandonParticipantRoute(R: CanonicalRoute, A: LiveApplication)
  authenticate actual live grant and match owner + admitted canonical route
  require vacancy before independently authorised removal

export operation abandonHostMemberships(owner: ApplicationIdentity, actual approved close,
                                         admitted restoration memberships, applicable live grant)
  require actual host closure/retirement approval and matching admitted owner
  combine explicitly admitted restoration memberships with authenticated grant admissions where supplied
  remove only eligible matching canonical Workspace memberships under owner authority
  this independent host path has no per-route vacancy requirement
~~~

This is the I-008 authority-based [WorkspaceRemovalOrder](contract.xml#WorkspaceRemovalOrder) requirement and existing exact related clauses. It does not extend private token guard globally, require a temporal relinquish-before-remove rule, or guarantee rollback of multiple routes. Current writer error still relinquishes actual occupation; success of removal or file rollback cannot be inferred. Repeated client release does not repeat effects. Authored files are independent; own lease/occurrence retirement does not delete native content or an eligible peer. Dirty and unavailable consent govern legitimate close in their own Application contract.

## Economic and lifecycle units

| Unit | Work and owned state |
| --- | --- |
| Named route R | Actual one-route identity/owner, reservation token, revalidation of captured record and applicable native binding. Release own occupation/current cleanup only. Reuse canonical route and existing current grant/admission structures. |
| Native owner D / lease L | Independent Open admits one working image per requested editor. Reuse the writer only for actual shared participation. Actual retrieval and parsing only where required by governing acquisition, no unrelated route/file scan. |
| Live admission subscription | Independent registration inside exact client lifetime, no ordinary text-edit churn, polling or file writes. Deliver only applicable route ID. |
| Explicit host close/group | Actual admitted memberships/clients and applicable dirty/unavailable decision; no general Cabinet-wide sweep or global rollback. |

Source/path reservations and current-generation checks remain as existing architecture. No required additional acquisition, replay, preflight or generalized store/Window machinery.

## Current materialisation (AS-IS)

W06/W07 and W09 host grant/Gateway negotiation; W14/W16 resource/route actual source admission and synchronous generation reserve before async; W17/W19 Workspace writer and route-owner Block/edge projection; W25 current client lifetime and failed-acquisition cleanup; W68 resolver shared native residency/lease count. W26/W27 actual current token guard, removal and finally plus participant/host abandonment; W28 legitimate group close approval; W63 stale SDK comment remains. W21/W31/W50 distinguish native lease receipt, service Save admission and later explicit arrangement. Current activation observations are distinct from legal live lease in accepted HC-Q4. [I-007 source locators](../../../verification/exegesis-i/application-workspace-presentation/selected-source-references.tsv), [I-008 acceptance](../../../verification/exegesis-i/application-workspace-presentation/acceptance.md) and [WM1–WM4](../../../verification/anamnesis-ii/workspace-authority-recovery.md) pin the actual source/witness scope.

Current route shape uses Workspace route-owner ApplicationBlock and qualified native reference edge, with concrete owner/instance/definition fields, actual generation tokens and cleanup callbacks. These are implementation choices preserving the present meaningful contract. A prospective design can use equivalent qualified representations. Legacy root identity, general ApplicationBlock materialisation and new SDK comment maintenance have separate dispositions; no engineering work here.

## Glossary

- [Lease](../../../ontology/glossary.md#term-lease) — live resource authority.
- [Binding](../../../ontology/glossary.md#term-binding) — pinned native target and token.
- [Capability](../../../ontology/glossary.md#term-capability) — scoped operation independent of remembered IDs.
- [Witness](../../../ontology/glossary.md#term-witness) — attributable scoped observation.
