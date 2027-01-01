# Standoff · Algorithmica

Candidate structural expression of [intent](intent.md), [StandoffPluralityAndDomainSovereignty](contract.xml#StandoffPluralityAndDomainSovereignty), shared contracts and [scenarios](scenarios.md). Standoff permits independent meanings external to textual hierarchy and locates their extents in the precise authored source. The pseudo-TypeScript describes conceptual relationships and existing computational strategies; imports refer to named architectural expressions with their existing authority and scope. Abstract types and operations do not establish concrete API or schema.

## Authoritative state and admission

~~~algorithmica
import { OwnerGuid, QualifiedBlockIdentity } from "../../shared/identity.alg.md"
import { SourceAtRevision, NativeAnchor, NativeDestination, NativeSplice,
         translateOrdinaryDestination } from "../text-and-coordinates/behaviour.alg.md"
import { OwnerRevision, QualifiedEligibleOrigin, NativeOperation, submitNativeOperation } from "../authoring-and-history/behaviour.alg.md"

opaque type PropertyIdentity
opaque type SegmentIdentity
opaque type RegisteredStandoffType
opaque type AdmittedOwnerVariant
opaque type ImmutableSemanticValue
opaque type ImmutableMetadata
opaque type CapturedAnchorPolicy
opaque type RepresentationRank

type NativeExtent =
    { kind: "point"; at: NativeAnchor }
  | { kind: "range"; start: NativeAnchor; end: NativeAnchor }

export type AuthoredHeader = {
  id: PropertyIdentity
  owner: AdmittedOwnerVariant
  type: RegisteredStandoffType
  value: ImmutableSemanticValue
  metadata: ImmutableMetadata
  segments: Membership<SegmentIdentity>
  rank?: RepresentationRank
}

export type AuthoredSegment = {
  id: SegmentIdentity
  header: PropertyIdentity
  target: QualifiedBlockIdentity
  extent: NativeExtent
  policy: CapturedAnchorPolicy
  rank?: RepresentationRank
}
~~~

Membership is notation for an authored relationship independent of container choice; Collection below is notation for the required exception payload without prescribing a collection representation. Header and Segment identities are qualified inside the admitted Document writer D. Equal local ID spelling in separate owners does not establish equality; a shared local handle cannot unite independent marks. NativeExtent is interpreted at its target Block and exact owner revision: Range covers nonempty half-open scalar [start,end), Point is intentional and has registered affinity. Registered policy determines valid kind, inclusion, deletion, replacement, target, owner and value. Header and Segment rank describe admitted representation compatibility. Qualified surviving D/B/P/S identities persist through eligible transformations; a working anchor handle and an interval link can be shared or retired independently.

Block-owned and Placement-owned properties express different contributions within their respective contexts. The native Standoff owner variant is governed by the admitted type and writer. The current native SDK [PropertyOwner](../../../chrysalis-i/sdk/standoff.ts) has document and block variants; a block owner confines all extents to that block. A Placement-owned contribution has separate receiving authority and does not confer source editing rights through that fact. Giving an illustrative union of all owner kinds would wrongly imply native admission. A header may carry independent interpretations with overlapping geometry, including conflicting references and Bold. Presentation and graph membership convey no native mutation authority.

~~~algorithmica
operation submitStandoff(owner: OwnerGuid, revision: OwnerRevision,
                         origin: QualifiedEligibleOrigin, request: NativeOperation)
  qualify actual current participant, source, owner/target and operation
  validate registered type, value, applicable owner and extent policies
  derive NativeDestination via translateOrdinaryDestination at exact SourceAtRevision for deliberate ordinary placement
  retain exceptional existing scalar anchors unless deliberately and eligibly retargeted
  prepare actual header and Segment membership with exact affected participant images
  independently admit exact reference target when creating or reassigning a reference
  delegate effect admission, installation, retained inverse and publication to submitNativeOperation
~~~

The NativeOperation here denotes the actual semantic operation in its admitted scope. This local expression elaborates the Standoff responsibilities of the same submitted native operation; the actual writer holds its guard across preparation and installation. No separate Standoff transaction or second source command follows. The owner and authority checks remain obligations of actual effect admission and the native writer. Ordinary preinstallation refusal preserves the eligible native source state; it does not restore or extend source eligibility. No new callback order, preflight mechanism or policy is prescribed. [FaithfulReferenceAuthorship](../../../semantica/revisions/emergence-iib-final.xml#FaithfulReferenceAuthorship) governs intended exact reference. A typed value edit changes its header, even with several Segments or masked visual outcome. Segment retirement follows actual registered policy and membership; replay uses retained precise affected before-images and actual writer lifetime. Eligible read exposes exact qualified typed extent; rendering a highlight supplies no native mark.

**Current order compatibility.** [MI-006](../../../verification/anamnesis-i/mi-006-clarification.smp) establishes that Property and Segment array positions carry no inherent authored semantic meaning. An intentional sequence must have its own independently established explicit representation. Current ranks and equal-rank admitted-array compatibility survive mutation, replay, capture and reconstruction. The orderFormat 3 comparator uses the following lexicographic sequence.

~~~algorithmica
current materialisation orderFormat3Key(item):
  [item.propertyRank,
   item.persistentPropertyKey,
   item.segmentRank,
   item.savedSegmentOrdinal,
   item.persistentSegmentKey]
~~~

The saved Segment ordinal is its saved array position. Within the same Property and equal Segment rank, it precedes the persistent Segment key. This is observed compatibility, not a general authored sequence, global order/queue or new representation. [Ordinal and registered meaning scenario](scenarios.md#ordinal-and-registered-meaning).

## Local rebasing, current sparse materialisation

For an admitted NativeSplice in B replacing pre-edit scalar [s,e) with n inserted scalars, the current local anchorage strategy realises admitted policy, surviving identity and retained inverse without rewriting every numerically shifted header. The source correspondence is [ANI.SparseAnchorage](../../../verification/anamnesis-i/standoff-and-cells.md#discriminating-algorithms-asi) and [Exegesis E3](../../../verification/exegesis-i/editor-architecture/authorial-review.md). Endpoint encoding, sparse page and interval representation are current materialisation.

~~~algorithmica
opaque type ExactSegmentImage
opaque type AffectedHeaderImages

type RebaseException =
    { kind: "retired"; before: ExactSegmentImage }
  | { kind: "reanchored"; before: ExactSegmentImage; after: ExactSegmentImage }

export type RebasePlan = {
  splice: NativeSplice
  exceptions: Collection<RebaseException>
  membership: AffectedHeaderImages
}

// Current materialisation, not scalar-domain types:
endpointKey(g, side) = 2*g + (side == "right" ? 1 : 0)
consumedKeys(s, e) = inclusiveInterval(2*s + 1, 2*e)
suffixStart(e) = 2*e + 1
suffixShift(s, e, n) = 2*(n - (e - s))
~~~

The inclusiveInterval notation denotes a closed key interval including both endpoints. The catalogue and local index keep exact qualified authored Segment IDs separately from endpoint handles. A pure insertion has an empty consumed interval; the right-affinity side at the insertion gap participates in translated suffix. The named prepare operation describes the accepted local planner with registered policy application delegated to its actual owning rule. The concrete cut-edge cases below follow [planPropertyChangesForReplacement](../../../chrysalis-i/core/properties.ts), which distinguishes replacement from deletion.

~~~algorithmica
export operation prepareRebase(splice: NativeSplice): RebasePlan
  in old source splice.before:
    s = splice.start; e = splice.end; n = splice.insertedScalarCount
    if s == e:
      retain native splice, no explicit local rebase exception images
    else:
      affected = actual Segment borrowers of consumedKeys(s,e)
      if n > 0:
        include starts at left outside key 2*s
        include ends at right outside key 2*e+1
      else:
        include exact outward endpoint pair (2*s, 2*e+1)
      deduplicate actual affected Segment identities
      for each affected Segment:
        apply captured registered kind, affinity, deletion and replacement policy
        record retired before-image or exact before/after reanchor only as required
      prepare corresponding header membership and retirement obligations
  return conceptual plan with exact native splice and required affected images

export operation installRebase(plan: RebasePlan)
  within coherent admitted native writer installation:
    s = plan.splice.start; e = plan.splice.end; n = plan.splice.insertedScalarCount
    detach changed interval memberships and consumed handles in old coordinates
    translate surviving suffix from suffixStart(e) by suffixShift(s,e,n)
    attach changed endpoints in post-edit coordinates; release unused local handles
    restore affected interval membership and install coherent semantic catalogue images
    preserve non-exception surviving Segment and Property identities
    retain exact inverse splice and required explicit before-images for writer history
~~~

These are aspects of the same native transaction; the writer owns final admission, installation failure, revision/history and outward publication. Rebase exceptions represent actual required policy effects and exact before-images, not every numeric movement. A consumed referent disappears even if its gap happens to survive numerically; reattach when policy result or anchor kind/affinity requires it. The shared endpoint directory shifts suffix page bases and at most one straddling page's offsets. Ordered shared handles allow interval subtree maxima to survive shifts. Real retirement, changed attachments, wide edit, all-hit query, demanded detail and installation failure consume corresponding work.

**Discriminator.** In abcdef two independent marks P:[1,4) and Q:[2,5) may cross an insertion at scalar gap 3 without a new header image for either. Coincident affined handles may be shared, with each mark and Segment/borrower identity independent. Treating the shared handle as one authored identity, or enumerating all unexceptional shifts as new header updates, could yield correct offsets while corrupting meaning or downstream work. [Independently authored marks](scenarios.md#independently-authored-marks) and [sparse shift, policy retirement and retained inverse](scenarios.md#sparse-shift-policy-retirement-and-retained-inverse) are the adopted discriminators.

~~~algorithmica
operation observeAdmittedNativePublication(source: SourceAtRevision)
  deliver qualified splice, explicit exception images and affected membership/value change
  permit exact preimage derivation for a currently eligible synchronous detail demand
  eligible query visits requested extent/index region or actual result set
  update demand-scoped reference membership from actual header membership/value change
~~~

The Delta supplies relationship information for unexceptional surviving numeric movements. Current eligible synchronous detail can reconstruct exact preimages only during that publication; a retained notification supplies no continuing eligibility. Current native catalogue and separate local memberships supersede older one-record “Property” projections. [MentionProjectionConsumerIndependence](../../../semantica/revisions/resident-gateways-symbiosis-i.xml#MentionProjectionConsumerIndependence) and [QualifiedChangeGranularity](../../../semantica/revisions/conservation-and-temporal-opportunity.xml#QualifiedChangeGranularity) tie this economy to actual meaning.

## Human Approval II · source retirement and point observation

[Authority](../../../verification/gloss-mode-local-references-i/approval-ii.smp#ApprovalLedger) settles these semantic obligations. Use [source admission](../../../verification/gloss-mode-local-references-i/source.alg.md) and [domain evaluation](../../../verification/gloss-mode-local-references-i/domains.alg.md#demand-and-causal-order) for exact branches and witnesses. Concrete admission and delivery APIs remain open.

~~~algorithmica
on authorised Gloss source edit
  scalar replacement -> prepareRebase with coverReplacement and pure-loss retirement
  deliberate Block retirement -> prove owned closure, remove only parts in that closure
  retain surviving use identities, retire empty uses, preserve independent Glosses and links
  check mutations and unchanged validation peers separately before single reversible installation

on demanded point observation
  use observeAdmittedNativePublication and final owner barrier
  Unchanged with proof -> carry generation and outstanding job through new revision
  Changed or Unknown -> invalidate affected generation, require fresh complete evidence
  completion -> admit at first coherent opportunity only with continuing proof and grants
  merge derived values into current observation, never rewrite authored numbers or source
~~~

## Native capture and other domains

During explicit native Save, capture exact P identity, owner, type, value, metadata, S identities/targets, scalar anchors and opaque fields under the admitted wire contract. Current codec maps session numbers to saved opaque IDs and preserves admitted explicit ranks and equal-rank compatibility. The [writer's checkpoint](../authoring-and-history/behaviour.alg.md#replay-and-checkpoint) acknowledges actual native file capture; the [saved-source index](../../persistence/saved-source-index/behaviour.alg.md) derives eligible membership/coverage from verified exact saved generation; [Canonical Knowledge](../../persistence/knowledge/behaviour.alg.md) admits independent Graph enrichment. They are independent responsibilities. Native editing and ordinary Save remain eligible when an independently unavailable Entity cannot resolve. Independent enrichment, native retirement and rebuild have separately governed scope; no compulsory Audit or round-trip requirement follows. [DocumentReferentialIndependence](../../../semantica/revisions/emergence-iib-final.xml#DocumentReferentialIndependence) · [independent referent scenario](scenarios.md#independent-referent-and-retained-enrichment).

## Work and residency

| Unit / owner | Purpose and actual limits |
| --- | --- |
| Authored header, membership and command / D | Captured values and registered policies, affected Segments and participants; multi-Block semantic changes follow actual membership and policy. |
| Endpoint index / B | Surviving suffix translation, affected index pages and explicit policy exception images; large cuts/mass retirement can be broad work, and full queries pay for actual output. |
| History / writer | Retained exact inverse splice and local exception/header or structural before-images. Retaining a local handle beyond borrower lifetime is unnecessary. |
| Mention membership / actual eligible consumers | Reuse demand-scoped header identity/value projection, separate from numeric rebase or pointer movement. Unrelated typing requires no whole-header or Knowledge refresh. |
| Saved P/S extent / explicit native capture | Complete authored wire data under exact owner; downstream derivation and queries have independent cost and eligibility. |

Actual source is pinned in the [I-009 source table](../../../verification/exegesis-i/editor-architecture/selected-source-references.tsv), notably ANI.Site033–040, ANI.Site021, ANI.RC16 and E05–E07. Historical I1-C/I1-D [evidence](../../../verification/exegesis-i/editor-architecture/selected-evidence-references.tsv) demonstrates why representation and Delta delivery must be evaluated together. Numeric thresholds and measurements remain historical and current semantic scope is richer.

## Bounded type traversal and extent inspection (LER I-004 candidate)

The approved [retrieval principle](../../../constitution/principles.md#bounded-retrieval-by-default) applies to the native catalogue. The present bulk `headers(type)` calls `listHeadersOfType`, iterates the full indexed set and sorts returned immutable headers. `property(id)` materialises and sorts all siblings. Preserve these existing complete-read contracts and their callers.

~~~algorithmica
type HeaderStep = {
  rows: readonly AuthoredHeader[]
  visited: number
  done: boolean
}
type HeaderTraversal = {
  next(visitBudget?: number): HeaderStep
  close(): void
}
type ExtentInspection =
  | { kind: "absent" }
  | { kind: "multiple"; count: number }
  | { kind: "single"; segment: AuthoredSegment }
  | { kind: "empty" }

operation openHeaderTraversal(type, actual owner revision and scope): HeaderTraversal
  acquire iterator of existing type-indexed handle Set
  capture owner revision and leased scope
  next: verify actual current read authority and exact revision
    visit at most visitBudget indexed handles, including inactive blocks
    append active headers by actual returned traversal order
    yield done only on exhaustion; empty rows with more work is lawful
    recheck current scope, return detached immutable header references without materialising their segment membership
  close: drop iterator; no further reads

operation inspectPropertyExtents(id, actual owner revision and scope): ExtentInspection
  verify current eligible header and owner
  inspect existing membership Set.size
  if count != 1 return absence/empty/multiple with count, no extent array
  resolve only sole Segment handle and exact active Block mark
  return exact identified Segment or absent
~~~

Approved and implemented concrete additive SDK methods `StandoffAuthority.openHeaderTraversal(type, expectedRevision)` and `inspectPropertyExtents(id, expectedRevision)`, exposed via `LeasedStandoff`. The owner retains the iterator over `StandoffCatalogue.#byType`, checks active Block ownership per visited row and retires it on revision change using the existing owner revision channel only while the cursor is active; the lease wraps every call under current grant, lease/epoch and exact capture revision; use existing leaseCleanups to close and remove the cursor on lease retirement. Exhaustion or explicit close withdraws the revision subscription and cleanup registration. `#members.size` and first iterator handle suffice for single-extent eligibility. No new index, persistent cursor, sibling sort, authorial ordering claim or mutation upkeep. Default 128 indexed visits per step, validated positive integer with local proposed maximum 1,024 per call; tune from evidence. Bulk APIs retain their existing explicit historical names, whole read economics, ordering compatibility and actual caller contracts. Traverse in existing Set iteration order at one revision; MI-006 prohibits inferring inherent authored sequence. A header may carry large immutable value/metadata references already resident in the same writer; this path returns existing references with no deep-copy or serialization. The recipient retains only required fields. Failure and retirement release cursors; no continuation resumes across a different revision, owner or lease.

[Final design and qualification](../../../verification/ler-recovery-i/final-design-review.md) establishes the exact proposed construction boundary. This additive API was approved at Human Approval II and implemented in the current owner and lease. Implementation acceptance remains separately pending.

## Stage A local associations

[Commission](../../../verification/satellite-block-reconsideration-i/construction.smp#GuardedEffects) · [Writer](../../../chrysalis-i/core/standoff.ts) · [Membership](../../../chrysalis-i/core/graph.ts) · [Last grant](../../../chrysalis-i/application/lease.mts).

~~~algorithmica
on installed local reference admission or revision
  require Document owner, actual eligible root and anchors allowed by the installed type
  for an ordinary provider permit valid native changes, including multiple parts
  retarget -> prove old and new local type and current changed-source grants
  no required initial use or mutation restriction by reference eligibility alone

on explicitly protected Gloss authoring
  require nonempty native range parts
  active first placement -> only jointly staged G and current source
  reuse -> distinct Property on the same G, detach -> remove entire chosen Property
  disallow generic target rewrite or single-part redirection

on insertion of n scalars into [s,e) at p for this registered type
  p <= s -> [s+n,e+n)
  s < p < e -> [s,e+n)
  p >= e -> [s,e)
  full replacement -> cover nonempty replacement or retire consumed part
  split -> existing native transfer and identities, no point inference

on deliberate Ink retirement
  collect actual retiring subtree, including its active Document-owned parts
  no such change -> ordinary structure edit, no seed and no new grants
  otherwise group departing Segment IDs once per Property
    validate remaining peers internally, require edit only for changed sources
    preserve remaining part IDs and header, retire final Gloss use
    explicit conflicting registered protection -> refuse pending disposition
  last sole ordinary root Text and required principal slot -> new independent empty Text
  keep independent target and links, install native inverse in same history entry
  explicit confirmed target retirement additionally closes every incident link and use
  replay via current history authority, never rediscover or ask for a second decision
~~~

These rules apply to the Stage A provider. Join, redirect, linked Note retirement and other conflicting type policies remain held.

## Ink contextual first point · IMP-I-036 · accepted scope

[Protected proof and R1](../../../verification/satellite-block-contextual-note-creation-i/recovery.alg.md#first-only-admission) · [Receiving history](../authoring-and-history/behaviour.alg.md)

~~~algorithmica
only within this registered joint action
  active source Text owns one point at its captured scalar gap and insertion affinity
  require an exact character boundary, same nearest Page and eligible principal source
  Property value → new Text child of the chosen edge group
  detached new Text resolves its local Bold and Italic extents separately
  disabled semantic authoring → refuse even a first point alone
  install both sets in the same semantic patch
~~~

Independent creation and Link existing retain their own eligibility. The group is placement context. No new restriction on unlinked Notes follows.

## Editor Root Independence I · approved scope

[Confirmed retirement](../../../verification/editor-root-independence-i/corrective.alg.md) must preserve all required surviving references including targets that are relationships. Charge only changed source participants. Independent Text uses its existing Block-owned Standoff.

D3 · [Independent composition](../../../verification/editor-root-independence-i/stage-b-construction-i.md)

~~~algorithmica
native Text mark -> actual Block owner and local scalar gaps
  preserve identity, Segment and extent in the shared reversible entry
  inactive target -> no active projection
  no Document, multipart cross-child owner or new mark family
~~~

[Stage C authority](../../../verification/editor-root-independence-i/stage-c-decisions.md) · R4 preserves two distinct overlapping local annotations and one receiving use through one joint semantic plan.

[Stage C Correction I](../../../verification/editor-root-independence-i/stage-c-correction.smp)

~~~algorithmica
on restricted native annotation
  check all original own fields including non-enumerable fields before projection
  reject unsupported command or extent fields without editing either graph
  detach only admitted intent and preserve final authority checks
~~~

[IMP-I-034 · scoped acceptance](../../../verification/editor-root-independence-i/acceptance.md) — Q1 checks original annotation fields before projection. R4 preserves supported overlapping local Bold and Italic.

## Glossary

- [Anchor handle](../../../ontology/glossary.md#term-anchor-handle) — Working reference to a scalar gap and affinity held by live local borrowers.
- [Segment](../../../ontology/glossary.md#term-segment) — Identified native point/range in a target Block.
- [Standoff Property](../../../ontology/glossary.md#concept-standoff-property) — Authored header with typed meaning and independently identified extents.
- [Affinity](../../../ontology/glossary.md#term-affinity) — Side followed on insertion.

## IMP-I-031 · One exact set in one live Document

[Authority](../../../verification/folio-references-i/commission.smp#Construct-Probability-Semantics-III-Native-Atomicity). One typed applyPropertySet operation accepts either independent native specifications at one nonempty Block-local range, or distinct existing handles with full replacement metadata or removal. No value retargeting or arbitrary command list.

1. The current lease checks owner, epoch and lifetime, detaches input, and enters the existing revision guard. The catalogue accumulates one SemanticPlan. Share single creation policy, metadata capture, removal preparation and per-Block participants. Reject an empty set, duplicate existing handle, invalid placement or inadmissible member. Reserved numeric handles may have gaps.
2. Admit every participant and recheck lifetime before a single install. Until then the plan is private. Record one existing inverse with the original identities. Publish affected headers together, including several on one Block. Undo and Redo replay history without repeating any external read. Never retry uncertain delivery.
3. Preparation follows elected headers, JSON and touched placements, with a temporary set of elected handles. The plan's per-Block map deduplicates grant and publication work. No unrelated traversal, new durable object or separate checkpoint. A correct final view could conceal partial installation. Deny the last Block and inspect history, membership, notifications and dirty state.

## DW-007 · Ghost Text · authorised construction

[Accepted scope · IMP-I-037](../../../verification/ghost-text-recovery-i/acceptance.md#accepted-scope) · [Replay selection deferred](../../../semantica/deferred.md#dw-080-gloss-interface)

[Approved effects A–E with R1/R2](../../../verification/ghost-text-recovery-i/recovery.alg.md)

~~~algorithmica
Unwrite → transfer exact local styles and place one source-owned before point
Restore → copy retained material with independent receiver-owned ink/restored-from@1 range
  value = historical fragment ID, survives retirement and wording edits under ordinary range rules
  unavailable origin → retain attribution through Save and Open without a target requirement
Remove → retire fragment plus its current point if present, keep independent copies
  zero points → structure only, never recreate a historical source
  one eligible point → edit its actual owner, preserve original affinity on inverse
  unsupported attachments → refuse before installation
~~~
