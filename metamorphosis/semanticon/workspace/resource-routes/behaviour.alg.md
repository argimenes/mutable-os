# Workspace resource routes · Algorithmica

Approved existing architecture, including I-008 authority clarification. [Intent](intent.md), [contract](contract.xml), [cases](scenarios.md).

## Admission and handoff

Let C be the prepared/admitted Cabinet scope, R one canonical route, A the recorded Application definition/instance, G the actual live grant, Q the captured exclusive reservation, D intended qualified native identity and binding, N the negotiation and L an independently delivered native lease. Workspace membership and storage acknowledgement are separate states. Actual occupation holds its own generation Q. One native owner can have independent eligible clients. Delivery begins its own applicable observation interval.

~~~algorithmica
Restore/admit existing route R in C
  authenticate G and check admitted A, recorded canonical R, intended D and applicable binding
  reserve current exclusive Q before async model resolution or native session opening
  await actual native resolution and session acquisition
  after asynchronous boundaries recheck grant cancellation and current Cabinet
  at actual admission reauthenticate, compare current Q and captured canonical route fields
  verify actual native lease root/owner identity against D's admitted saved pair
  if eligible:
    admit actual live client L and applicable route witness
    register client and install live owner-abort and lease-close cleanup
    detach pending abort cleanup at handoff
    deliver current L
  else:
    release own pending claim with RetainMembership
    handle staged session through its owner
    report refusal/uncertain or unavailable acquisition according to contract

New eligible native non-draft client
  actual native source admission may yield live L with no canonical R yet
  direct native lease Save can establish native file independently
  service Save or explicit arrangement publication attempts actual eligible stored-binding admission
  establish canonical R once at owning Workspace and finish pending bookkeeping
  schedule applicable admission observation for the exact client and activation
  Workspace storage acknowledgement follows its own publication
~~~

Existing delivered native lease, grant and negotiation are different lifetimes. Continuous observation eligibility begins at lawful live delivery under actual admission policy; prior registrations cannot revive after withdrawal and same-object reuse. HC-Q4 retains specific fresh filename/restore distinctions. No generated route for session-only draft or Window solely to participate. A remembered route or old grant cannot substitute current authority.

Actual route-admission event contains only the route identifier. Schedule one logical transition after successful bookkeeping and removal of pending entry. Delivery occurs asynchronously after originating synchronous turn, without guarantees about settlement of Save/publication. Independently captured registrations before finalisation can each receive once if still eligible, with idempotent cancellation. Already assigned client registrations are inert; no replay, no retained listener. Retired/old scopes stop callback entry; already-entered arbitrary work follows its own contract. No event from direct lease Save alone, failed admission, normal restored stored route initial snapshot, repeated publication, membership removal or session-only draft. No observer failure can reverse canonical admission, and no notification work on ordinary editing. [AdmissionDeliveryIsolation](../../../semantica/assertions.xml#AdmissionDeliveryIsolation) retains its independent binding and source.

## Current release and independently authorised abandonment

~~~algorithmica
Release Q associated with captured C,R,A and live client
  detach own pending/owned cleanup as applicable
  compare Q to actual current occupation of R
  if stale: no successor occupation or membership effect
  if current and eligible:
    choose disposition under existing ReleasePolarity contract
      explicit/default live client release removes unless retention requested
      pending failure/abort and ordinary owner/lease closure outside explicit close retain
    for RemoveMembership, attempt Workspace writer removal while Q is current
      match recorded owner and actual authority
      successful removal forgets matching admitted membership
    on exit relinquish own Q even if Workspace writer throws
    close own live client/session under existing service contract

Participant abandonment
  authenticate live grant and match owner + admitted route
  require vacancy before independently authorised removal

Trusted host abandonment
  actual host closure/retirement approval and explicitly admitted restoration membership
  match owner; include current authenticated grant admissions where applicable
  remove eligible canonical Workspace membership under owner authority
  no required per-route vacancy for this independent path
~~~

This is the I-008 authority-based [WorkspaceRemovalOrder](contract.xml#WorkspaceRemovalOrder) requirement and existing exact related clauses. It does not extend private token guard globally, require a temporal relinquish-before-remove rule, or guarantee rollback of multiple routes. Current writer error still relinquishes actual occupation; success of removal or file rollback cannot be inferred. Repeated client release does not repeat effects. Authored files are independent; own lease/occurrence retirement does not delete native content or an eligible peer. Dirty and unavailable consent govern legitimate close in their own Application contract.

## Economic and lifecycle units

| Unit | Work and owned state |
| --- | --- |
| Named route R | Actual one-route identity/owner, reservation token, revalidation of captured record and applicable native binding. Release own occupation/current cleanup only. Reuse canonical route and existing current grant/admission structures. |
| Native owner D / lease L | Existing resolver checks eligible resident before construction, shares authored writer and holds applicable client/pin. Actual retrieval and parsing only where required by governing acquisition, no unrelated route/file scan. |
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
