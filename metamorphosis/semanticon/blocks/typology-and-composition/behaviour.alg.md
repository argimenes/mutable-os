# Block typology and composition · Algorithmica

[Intent](intent.md) · [Contract](contract.xml) · [Scenarios](scenarios.md). Registered vocation and endpoint constraints permit actual admitted native individuals to participate in authored composition. The owning writer governs real membership and order, while an eligible view interprets it independently. This pseudo-TypeScript expresses conceptual relationships and existing operations, without defining an additional SDK or graph schema.

## Owner and units

~~~algorithmica
import { QualifiedBlockIdentity, OwnerGuid } from "../../shared/identity.alg.md"
import { OwnerRevision, NativeOperation, QualifiedEligibleOrigin,
         submitNativeOperation } from "../../editor/authoring-and-history/behaviour.alg.md"
import { AuthoredHeader, AuthoredSegment } from "../../editor/standoff/behaviour.alg.md"
import { ExactTypeKey, RoleEndpoint, InstalledBlockDefinition,
         lookupInstalledBlockType } from "../../extensions/registration-and-discovery/behaviour.alg.md"

type NativeBlock = {
  identity: QualifiedBlockIdentity
  definition: InstalledBlockDefinition
}

export type ReceivingRoleTarget = {
  parent: QualifiedBlockIdentity
  role: RoleEndpoint["name"]
}

opaque type DetachedSeed    // provider-prepared text/settings only
opaque type RealisedImage   // captured native data and stored relationships/marks
opaque type NativeOwner     // actual qualified admitted native writer scope
~~~

[OwnerQualifiedIdentity](../../../semantica/entities.xml#OwnerQualifiedIdentity) qualifies active and reserved identities by actual owning identity (null for an independent Block) and local identity. The native writer admits its rooted owned fragment with actual active, reserved and replay-retained identities; a null-owner independent individual has an admitted independent writer with no synthetic Document or presentation. Actual relationships require compatible named roles and opposite ends/kind, compatible peer capabilities and minima/maxima at both endpoints. Owned edges additionally require same owner, sole parent and rooted acyclic membership. Independent reference constraints do not establish owned parentage or source access. In ordered native roles the sequence is authored relationship order; a move index is zero-based in the destination sequence after detachment. Stored ranks encode that order; role declaration order and Standoff array/compatibility ordinals have their separately governed meaning ([MI-006](../../../verification/anamnesis-i/mi-006-clarification.smp)).

~~~algorithmica
operation freshNativeCreation(requestedType: ExactTypeKey, detached: DetachedSeed)
  lookupInstalledBlockType through eligible vocabulary
  for independent creation capture text/settings and optional installed creator result
  Loom supplies fresh singleton GUID and delegates native admission
  for independent individual use null owner; admit exact applicable mandatory peer/settings policy
  for fresh Document native starter supplies canonical root identity and coherent selected starter
  invalid seed, missing mandatory peers or admission refusal -> no issued live writer
  success -> scoped actual admitted writer and disposal duty

operation reconstituteNativeImage(captured: RealisedImage)
  check profile and exact stored qualified identities, relationships and saved revision
  resolve exact installed types; prepare private candidate nodes, data and authored marks
  establish actual owner/root authority and eligible endpoints within private admission
  for each relationship:
    require name, opposite end, kind and compatible peers
    charge both endpoint counts; enforce maxima
    if owned: same owner and sole parent
  after complete image: enforce minima and rooted acyclic membership
  restore authored Standoff and saved revision
  publish only admitted native runtime; file residency requires separate admission
~~~

[LoomFreshCreation](contract.xml#LoomFreshCreation), [LoomNativeReconstitution](contract.xml#LoomNativeReconstitution) and [IndependentBlockNativeSemantics](contract.xml#IndependentBlockNativeSemantics) supply the actual scope. Detached seed prepares text/settings before successful individual/owner admission; it carries no live editor or membership. A fresh/derived Document's identity is its root DocumentBlock. An empty or memory-only Document remains conceptually possible; current Foundation profile's eligible content minimum of one and chosen fresh Text child are particular registered realisation, with eligible non-Text content possible. Restore actual stored identities without running seed callbacks or creating fresh authored identity; current supported divergent owner/root handling is a transitional observation ([NativeCanonicalRootCompatibility](../../../semantica/revisions/semanticon-i-native-identity.xml#NativeCanonicalRootCompatibility)), not enduring policy. Approved canonical migrate-or-flag transition remains DW-065. Current source T10/T11/T15/T16/T17/T19/E25/E26.

## Affected structural mutation

~~~algorithmica
export abstract operation prepareAffectedComposition(owner: NativeOwner,
                                                      destination: ReceivingRoleTarget,
                                                      intended: NativeOperation)
  capture actual compatible named role and qualified affected participants
  stage affected endpoint relationships, ordered role sequences and membership
  if ordered move: logically detach before resolving zero-based destination index
  check actual peer, end/kind agreement, net both-endpoint minima/maxima
  check parent and ancestry of completed candidate; preserve independent reference constraints
  retain actual reversible membership/role images under existing writer authority

operation admitStructuralEffect(owner: OwnerGuid, expected: OwnerRevision,
                                target: ReceivingRoleTarget, origin: QualifiedEligibleOrigin,
                                intended: NativeOperation)
  submitNativeOperation with actual owner, revision and origin
    prepareAffectedComposition as part of that writer's coherent candidate
    actual operation-specific permission and identity at effect admission
    invalid/refused: preserve eligible prior graph/history without renewing authority
    same-slot move: no change
    admitted: install coherent membership/order/content and retained inverse
    publish affected role/native notices; keep independently eligible viewers
~~~

The exported preparation names owner/role validation inside the actual native writer. Current T28–T35 checks complete post-plan counts and ancestry before publication and moves retained departure/arrival sequences only on installation. Protected membership with Document-owned mark anchors can refuse retirement. Authorial deletion and movement differ from unmounting. Replay uses exact retained inverse/identity; a retired address can be reserved for history while ordinary active lookup refuses. T38 Save captures actual order and surviving IDs.

## Independent adoption

~~~algorithmica
operation admitIndependentAdoption(individual: NativeBlock, sourceRevision: OwnerRevision,
                                   receiving: ReceivingRoleTarget, receiverRevision: OwnerRevision)
  verify actual live independent source and receiving Document under compatible installed vocabulary
  prepare same individual/Block ID with new receiving qualified address
  retain exact authored text and AuthoredHeader / AuthoredSegment meaning
  prepare receiving membership and explicit old/new working handle correspondence
  validate receiving role/structure and both live authorities/revisions
  ordinary refusal preserves eligible prior writers without renewal
  on success, expire independent writer before receiving publication
  install receiving authored content and native history, release former subscription scope

operation receivingReplay
  use exact retained receiving membership/inverse and qualified identity
  never revive the former independent writer or its permissions
~~~

[OneWayIndependentBlockAdoption](contract.xml#OneWayIndependentBlockAdoption) and ANI OwnerAdmission govern transfer. Current [graph adoption](../../../chrysalis-i/core/graph.ts) uses compatible installed vocabulary (same Registry), stages the receiving address and retained text/mark transfer under both revisions, returns explicit Property/Segment handle correspondence and seals the independent writer before receiving membership publication. Old subscriptions are released after receiving publication. Receiving history retains the adopted membership, not the prior independent undo journal or acquisition. This precision interprets transfer of authored content/history in the approved scope; no migration of prior undo history follows. Native refusal leaves actual eligible writers intact; unexpected installation failure remains the existing separate writer boundary. T21–T25 preserve that source/evidence distinction.

Adoption preserves the individual ID with receiving qualification. Move changes actual placement/sequence; copy/derivation admits independent content with fresh identities and applicable provenance; reconstitution retains stored identities; presentation only projects existing meaning. Current graph maps, per-role arrays and ancestry memoisation are materialisation. Cold admission costs supplied nodes, endpoints, data and relationships; local mutation costs affected role sequences, ancestry and history; Save costs captured image. No native/Graph cascade or universal move permission follows.

## Satellite membership review

[Independence I](../../../verification/satellite-block-reconsideration-i/refinement.smp#Independence) · [Materialisation](../../../verification/satellite-block-reconsideration-i/native.alg.md#independence-refinement-i)

~~~algorithmica
given a native supplementary contribution
  require actual bilateral ends, exact owner, cardinality and eligible composition
  optional reference declaration -> validate only references actually present
  permit ordinary creation without uses unless a provider explicitly protects creation
  no inference of a Text child, first-use shape or whole-use editing from eligibility
  ordinary retirement -> refuse surviving references to the departing identity
  confirmed closure -> only with the explicit provider policy and proof
  independent writer -> existing one-way adoption only, no assumed staged-parent transfer
~~~

## Editor Root Independence I · approved scope

[O and R dispositions](../../../verification/editor-root-independence-i/stage-b-decisions.md) cover qualified ordering and confirmed deletion only. [Neutral graph admission](../../../verification/editor-root-independence-i/stage-b-admission.alg.md) implements D1 and D3 for review. D5 distinguishes typology from contextual participation. All resident minima remain binding.

~~~algorithmica
independent composition -> explicit admitted root, one live issuer, null domain owner
  privately admit actual seeds and ordered content endpoints
  cold and hot -> parentless iff designated root, prove counts and ancestry
  owned Document path retains owner.root and resident membership obligations
  changing presentation root never changes participation
  no singleton adoption authority follows from a graph address
~~~

Contextual admission and [future composition](../../../verification/editor-root-independence-i/future.alg.md) distinguish required resident endpoints from valid independent participation. Keep ordered relationships independent of Block enumeration. Apply [entry and complete retirement](../../../verification/editor-root-independence-i/corrective.alg.md) before publication.

[Stage C authority](../../../verification/editor-root-independence-i/stage-c-decisions.md) · D5 authorises only the opted-in independent designated root. All resident pairs stay mandatory.

[IMP-I-034 · scoped acceptance](../../../verification/editor-root-independence-i/acceptance.md) — D5 proves mandatory membership in the actual context of the same Gloss type.

## Author a local relationship between Glosses

~~~algorithmica
register one production pair in the stock Document vocabulary
  gloss/relations@1 owns non-reading leaf gloss/relation@1, distinct from the incident fixture
  require a single direct gloss/triple@1 descriptor with source, predicate and target
  prove both endpoint IDs against this owner's active gloss/container@1 members
  admit free single-line spelling by A, including deliberate parallel records and loops
  preserve leaf, descriptor and ordered membership IDs through Save and Open
  detach last source → leave thought and all relationships intact
  confirmed Gloss retirement → existing R closure, each incident leaf once
~~~

[Scoped A–C and R1](../../../verification/conceptual-relationship-and-graph-structure-recovery-i/recovery.alg.md) govern only this extension. Other dependent providers retain their own policies.

## Glossary

- [Owner-qualified identity](../../../ontology/glossary.md#concept-owner-qualified-identity) — Actual owning/local native address.
- [Role](../../../ontology/glossary.md#term-role) — Constrained named endpoint; sequence index qualified to role.
- [Loom](../../../ontology/glossary.md#term-loom) — Scoped native creation/reconstitution Gateway.
