# Standoff · Algorithmica — Gestalt specimen

**Status:** Experimental re-expression of the accepted [intent](intent.md), [StandoffPluralityAndDomainSovereignty](contract.xml#StandoffPluralityAndDomainSovereignty), [shared authorities](intent.md#shared-governing-contracts) and [scenarios](scenarios.md). Not an adopted revision or construction commission. Based on the [original behaviour](https://github.com/argimenes/mutable-os/blob/ff49f9b1c602bf444789064b0641177206815ad4/metamorphosis/semanticon/editor/standoff/behaviour.alg.md), blob `04d47eb55670a5f86494817bfa12cd85189e5f72`.

This specimen uses **pseudo-TypeScript**: conceptual types, functions and local contracts. They express responsibilities and data relationships, not actual SDK names, storage layouts, APIs or executable code. `requires`, `ensures` and `invariant` are illustrative notation. A marked **current materialisation** is a concrete existing computational strategy, not an enduring platform requirement. Relative links assume the proposed home `metamorphosis/semanticon/editor/standoff/behaviour.alg.md`.

## 1. Whole: independent meaning anchored to native text

Standoff allows independently authored interpretations to coexist on the same text. A mark is external to the textual hierarchy; neither semantic importance, shared geometry, nor presentation precedence gives it inherent structural privilege. The Document sanctions its authored marks. Presentation and Knowledge may express or enrich that meaning within their own authority.

~~~algorithmica
module Standoff {
  governs {
    PropertyHeader
    Segment
    AuthoredMembership
    RegisteredAnchorPolicy
  }

  composesWith {
    TextAndCoordinates       // exact source-space coordinates
    NativeWriterAndHistory   // coherent authoring and replay
    OccurrencePresentation   // independent projection and lifetime
    NativeSave               // exact explicit authored capture
    SavedSourceIndex         // verified derived membership and coverage
    CanonicalKnowledge       // independently authorised enrichment
  }

  invariant {
    source authorship != presentation != derived membership
    coincident geometry != shared authored identity
    independent interpretations may coexist and disagree
  }
}
~~~

These are semantic relationships rather than runtime imports or mandatory submodules. Their governing homes are [text and coordinates](../text-and-coordinates/intent.md), [authoring and history](../authoring-and-history/contract.md), [occurrences and projection](../../presentation/occurrences-and-projection/intent.md), [Native Save](../../persistence/native-save/intent.md), [Saved-source index](../../persistence/saved-source-index/intent.md) and [Canonical Knowledge](../../persistence/knowledge/intent.md).

## 2. Parts: header, Segment and working anchor

A Standoff Property carries its meaning at the header level. Its extent is constituted by independently identified Segments. A Segment identifies a qualified target TextBlock, not a presentation of that Block. Header, Segment, target and Document identities survive eligible transformations.

~~~algorithmica
type Owner =
    BlockOwned(QualifiedBlockIdentity)
  | PlacementOwned(QualifiedPlacementIdentity)

type Affinity = "left" | "right"

type NativeAnchor = {
  gap: NativeScalarGap
  affinity: Affinity
}

type Extent =
    Point { at: NativeAnchor }
  | Range { start: NativeAnchor, end: NativeAnchor }

type PropertyHeader = {
  id: QualifiedPropertyIdentity
  owner: Owner
  type: RegisteredStandoffType
  value: ImmutableCapturedSemanticValue
  metadata: ImmutableCapturedMetadata
  segments: Membership<QualifiedSegmentIdentity>
}

type Segment = {
  id: QualifiedSegmentIdentity
  header: QualifiedPropertyIdentity
  target: QualifiedTextBlockIdentity
  extent: Extent
  policies: CapturedRegisteredAnchorPolicies
}

invariant NativeStandoff {
  // Within the admitted Document writer D:
  each Segment belongs to its admitted header
  each extent refers to its qualified native source
  Point is intentional, not a nonempty Range
  Range denotes [start.gap, end.gap) with start.gap < end.gap
  owner, value, extent and policy satisfy the registered type
  qualified surviving D/B/P/S identities are preserved
}
~~~

`Membership` expresses an authored relationship, not a prescribed array, set or serialized field. The types express existing conceptual distinctions; they do not grant every type both owner variants. The actual Document writer governs membership, including multi-Block changes.

[CellCoordinateContinuity](../text-and-coordinates/contract.xml#CellCoordinateContinuity) governs the interpretation of gaps. Ordinary character destinations translate to native scalar anchors at the exact source revision. Existing exceptional scalar anchors can lack an ordinary character image; retain them exactly when no deliberate retarget is requested. Reading a mark cannot silently snap it to a different boundary.

### Current representation: compatibility without inferred meaning

~~~algorithmica
type AdmittedRepresentation = {
  headerRanks: ExistingRepresentationRanks
  segmentRanks: ApplicableRepresentationRanks
  wireIdentity: AdmittedOpaqueIdentityCorrespondence
  opaqueFields: AdmittedOpaqueWireFields
}

// Current orderFormat 3 retrieval comparator, where applicable:
function retrievalKey(item) {
  return [
    item.propertyRank, item.persistentPropertyKey,
    item.segmentRank, item.savedSegmentOrdinal,
    item.persistentSegmentKey
  ]
}
// Compare these keys lexicographically.
~~~

The current explicit ranks and equal-rank saved-array compatibility survive mutation, replay, capture and reconstruction. Saved Segment ordinal is the Segment's saved array position. Within a Property, that ordinal precedes the persistent Segment key for equal rank. Neither array position, persistent key nor renderer precedence is inherent authored sequence; a particular registered type must establish and explicitly represent intentional sequence independently. No comparator change is proposed. [MI-006](../../../verification/anamnesis-i/mi-006-clarification.smp) · [Ordinal scenario](scenarios.md#ordinal-and-registered-meaning).

### Current working representation: shared handles, independent meaning

~~~algorithmica
type LocalAnchorage<B> = {
  endpointDirectory: SparseEndpointDirectory
  intervalIndex: LocalIntervalIndex
  borrowers: LocalMembershipOfQualifiedSegmentIdentities
}

invariant {
  multiple Segments may borrow one endpoint handle
  a handle is not a Property or Segment identity
  local handles and interval links are working state
  unused handles need not outlive their borrowers
}
~~~

The current native catalogue retains authored identities separately from Block-local memberships. Older one-record “Property” prototypes do not establish the present structure.

**Test of meaning.** Two Entity interpretations may share a gap and affinity and overlap a Bold mark. They remain independent marks. Renderer precedence may mask a value without making that value or its update insignificant. [Independently authored marks](scenarios.md#independently-authored-marks).

## 3. Native authoring: from intention to coherent effect

The type and object structures above have a purpose: they give the writer precise identities, scopes and policies for an authorial change. Derived presentation, Graph membership and a shared local handle do not give mutation authority.

~~~algorithmica
operation submitStandoff(
  D: NativeDocumentWriter,
  R: ExpectedSourceRevision,
  origin: QualifiedCurrentParticipant,
  request: IntendedNativeSemanticOperation
): NativeWriterOutcome {

  qualifyCurrentParticipantSourceOwnerTargetAndOperation(D, R, origin, request)
  validateRegisteredTypeValueOwnerAndExtentPolicy(request)

  translateDeliberateOrdinaryDestinationsAtExactRevision(request, R)
  retainExceptionalScalarAnchorsUnlessDeliberatelyRetargeted(request)

  const change = prepareHeaderAndSegmentMembership(
    request, exactAffectedParticipantImages
  )

  if (request.createsOrReassignsSemanticReference) {
    requireIndependentReferenceAdmission(request)
  }

  return within D.coherentWriterBoundary {
    applyActualFinalAdmissionUnderGoverningAuthority(change)
    installPreparedStateAndHistory(change)
    publishScopedNativeDelta(change)
    yield ActualNativeWriterOutcome
  }
}

ensures {
  ordinary preinstallation refusal preserves eligible native source state
  admitted change follows the actual native writer and retained history
  publication describes coherent scoped native effect
}
~~~

The operation names stand for existing responsibilities, not a new API or actual callback order. [FaithfulReferenceAuthorship](../../../semantica/revisions/emergence-iib-final.xml#FaithfulReferenceAuthorship) governs independent reference admission; [authoring and history](../authoring-and-history/behaviour.alg.md#authorial-effect-timeline) governs the native writer's final admission, no-op distinction, installation and publication. Pending Q01 mechanism and DW-064 recovery remain open. An unexpected installation failure is distinct from normal refusal: the current writer reports failure, seals the affected owner and withholds incoherent partial publication; do not assume rollback.

~~~algorithmica
operation updateValue(header, value) {
  changeIntendedRegisteredHeaderValue(header, value)
}

operation retireSegment(segment) {
  applyRegisteredRetirementAndHeaderMembershipPolicy(segment)
}

operation replay(retainedEntry, eligibleWriter) {
  installExactRetainedAffectedImagesThroughWriter(retainedEntry)
}
~~~

These suboperations all belong to the same native admission and history boundary. An admitted value change changes its **header**, even with multiple extents or a masked visual result. Retirement follows the actual registered policy and membership. Replay respects exact retained before-images and the actual source writer's retention lifetime. Rendering or mounting a highlight is not any of these native operations.

**Cost follows the authorial unit:** the affected header, Segments and actual participants. Do not replace or examine unrelated authored objects merely because a view changes. The [Annotation Drawer contracts](intent.md#shared-governing-contracts) retain their own field and occurrence authority.

## 4. Local rebasing: continuity made computational

An admitted native splice in TextBlock B can shift the extents of many marks without changing their meaning. The architectural obligation is exact surviving identity, correct registered policy effects, a sufficient retained inverse and scoped eligible observation. The current sparse algorithm realises that obligation without rewriting every surviving numerically shifted header.

### 4.1 The information required

~~~algorithmica
type NativeSplice = {
  source: QualifiedTextBlockIdentity
  revision: ExpectedSourceRevision
  start: NativeScalarGap
  end: NativeScalarGap
  insertedScalarCount: ScalarCount
}

type RebaseException =
    Retired { before: ExactSegmentImage }
  | Reanchored { before: ExactSegmentImage, after: ExactSegmentImage }

type RebasePlan = {
  splice: NativeSplice
  exceptions: Collection<RebaseException>
  membership: RequiredAffectedHeaderImages
}
~~~

These types show the relevant information, not a complete actual transport payload. The native splice and its inverse retain exact text payload under the writer, not merely counts. Preserve surviving non-exception qualified Segment and Property identities. A local numeric shift is not by itself a new authored value or header image.

### 4.2 Current sparse implementation: endpoint keys

The existing strategy recovered from ANI.SparseAnchorage and accepted in E3 represents the two sides of each scalar gap.

~~~algorithmica
function endpointKey(g: NativeScalarGap, side: Affinity) {
  return 2*g + (side == "right" ? 1 : 0)
}

// Replace native scalar [s,e) by n scalars:
function rebaseRegions(s, e, n) {
  return {
    consumed: closedInterval(2*s + 1, 2*e),
    suffixStart: 2*e + 1,
    suffixShift: 2*(n - (e - s))
  }
}
~~~

For pure insertion, `s == e`: the consumed endpoint interval is empty, and the right-affinity side at the insertion gap is in the translated suffix. For nonempty removal or replacement, the consumed endpoint interval is inclusive. Cut-edge exceptions and actual retirements remain governed by registered policy, not by this arithmetic alone.

### 4.3 Prepare against old coordinates

~~~algorithmica
function prepareRebase(B, splice: NativeSplice): RebasePlan {
  const { start: s, end: e, insertedScalarCount: n } = splice
  const plan = prepareNativeSplice(splice)

  if (s == e) {
    // Pure insertion: no explicit local rebase exception images.
    return plan
  }

  const consumed = B.endpoints.inclusiveRange(2*s + 1, 2*e)
  const cutEdges = applicableCutEdgeExceptions(B, splice)
  // Includes the exact outward cut pair for deletion.

  const affected = distinctActualLocalSegmentBorrowers(consumed, cutEdges)

  for (const S of affected) {
    const effect = applyCapturedRegisteredAnchorPolicy(S, splice)
    // Interprets kind, affinity, deletion and replacement policy.
    if (effect.requiresRetirementImage) {
      plan.recordRetiredImage(effect)
    } else if (effect.requiresExplicitReanchor) {
      plan.recordExactBeforeAndAfter(effect)
    }
  }

  plan.prepareRequiredHeaderMembershipAndRetirement()
  return plan
}
~~~

Borrower deduplication is by actual Segment identity, not by matching value or geometry. No new registered policy algorithm is implied by the abstract policy call. Pure insertion's lack of exception images concerns this local rebasing strategy, not an exemption from native operation admission.

### 4.4 Install within the same native writer

~~~algorithmica
operation installRebase(B, plan: RebasePlan)
  within admittedNativeWriterTransaction {

  const { start: s, end: e, insertedScalarCount: n } = plan.splice

  detachChangedIntervalMembershipsAndConsumedHandlesInOldCoordinates(B, plan)

  B.endpoints.translateSurvivingSuffix(
    from: 2*e + 1,
    by: 2*(n - (e - s))
  )

  attachChangedEndpointsInPostEditCoordinates(B, plan)
  releaseUnusedLocalHandles(B)
  restoreAffectedIntervalMembership(B, plan)
  installCoherentAffectedSemanticCatalogueImages(plan)

  retainExactInverseSpliceAndRequiredExplicitBeforeImages(plan)
}

ensures {
  surviving non-exception Segment and Property identities are preserved
  actual policy-governed extents, retirements and membership are coherent
  required exact inverse information follows native writer retention
}
~~~

This is part of the same coherent native text and semantic installation, not a separate commit or transaction facility. The writer installs all affected state and history before outward publication and governs exceptional failure; no rollback is asserted.

**Why the representation matters:** the current sparse endpoint directory translates suffix page bases and at most one straddling page's local offsets. Ordered shared handles let interval subtree maxima survive shifts. Actual changed attachments, wide edits, mass retirement, all-hit queries and demanded detail cost real work; no universal constant-time claim follows. A large numeric shift does not require each surviving mark to become a new authored header record.

**Test of meaning:** in `abcdef`, let P:[1,4) and Q:[2,5). Inserting at scalar gap 3 can extend both over the inserted text without changing either header. Opposite-affinity anchors can diverge at an insertion gap. A cut consuming all text of a retire-on-deletion range retires it under registered policy with the required precise retained inverse. [Sparse shift, policy retirement and retained inverse](scenarios.md#sparse-shift-policy-retirement-and-retained-inverse).

### 4.5 Publication and queries

~~~algorithmica
operation observeNativePublication(eligibleConsumer, currentPublication) {
  deliverQualifiedSpliceExceptionImagesAndAffectedMembershipValueChanges()

  if (eligibleSynchronousDetailIsDemandedDuringCurrentPublication) {
    permitExactPriorImageDerivation()
  }

  updateDemandScopedReferenceMembershipFromActualHeaderChanges()
}

operation queryExtent(eligibleReader, currentBoundary, requestedExtent) {
  qualifyCurrentReadAndRequestedExtent()
  visitOnlyRequestedExtentIndexRegionOrActualResultSet()
  exposeQualifiedTypedMeaningAndExactNativeExtent()
}
~~~

The native Delta supplies relationship information for unexceptional surviving endpoint movements; these need not publish new header images. Current eligible synchronous detail can reconstruct the exact prior image, but retained notifications confer neither continuing eligibility nor mutation authority.

**Local economy follows meaning:** reference membership demand follows actual header membership or value changes, not numeric rebase or pointer movement. Ordinary unrelated typing requires neither a complete reference-header rebuild nor independent Knowledge refresh. [MentionProjectionConsumerIndependence](../../../semantica/revisions/resident-gateways-symbiosis-i.xml#MentionProjectionConsumerIndependence) · [QualifiedChangeGranularity](../../../semantica/revisions/conservation-and-temporal-opportunity.xml#QualifiedChangeGranularity).

## 5. Whole again: persistence and independent domains

~~~algorithmica
operation captureStandoffForExplicitSave(D, exactCapture) {
  captureExactPropertyIdentityOwnerTypeValueMetadata()
  captureExactSegmentIdentityTargetNativeScalarAnchorsAndOpaqueFields()
  preserveAdmittedWireIdentityRankAndEqualRankCompatibility()
}

// Current codec:
maintainCorrespondence(sessionNumbers, savedOpaqueIds)

// Independent responsibilities; not sequential calls:
authority NativeSave        { acknowledges ActualNativeFileCapture }
authority SavedSourceIndex  { derives from VerifiedExactSavedGeneration }
authority CanonicalKnowledge { admits IndependentGraphEnrichment }
~~~

The three authority expressions indicate independent responsibilities, **not** one sequential function, compulsory operations for every Save, or a claim about execution order between domains. Native file acknowledgement is separate from complete derived generation. The saved-source index establishes eligible saved occurrence and query coverage, which may be narrower than all native multi-extent Standoff. Graph enrichment has separately governed authority.

~~~algorithmica
invariant DomainSovereignty {
  new or reassigned references require independent admission
  later unavailability of a referent does not invalidate committed authored meaning
  eligible native editing and ordinary Save remain possible
  independent Graph enrichment need not mutate the Document
  native mark retirement or derived index rebuilding does not
    imply universal retirement of independently authored Graph knowledge
}
~~~

**Test of composition:** an explicitly selected Entity becomes unavailable after native linking. The mark remains meaningful and eligible edits and Save preserve its authored reference. Verified saved-source discovery uses the actual captured generation; independently admitted Graph enrichment can survive native mark retirement or index rebuilding. A saved-source row cannot author the mark or confer Graph write authority. No compulsory comprehensive Audit or round-trip synchronisation follows. [DocumentReferentialIndependence](../../../semantica/revisions/emergence-iib-final.xml#DocumentReferentialIndependence) · [Saved-source index](../../persistence/saved-source-index/behaviour.alg.md) · [Canonical Knowledge](../../persistence/knowledge/behaviour.alg.md) · [Independent referent scenario](scenarios.md#independent-referent-and-retained-enrichment) · [Editor → Save → CARDex](../authoring-and-history/scenarios.md#j1--editor-to-save-to-cardex).

## 6. Composition index: work and residence

| Unit / owner | Work and lifetime |
| --- | --- |
| Authored header, membership and command / D | Actual affected headers, immutable values and registered policies, Segments and participants. Multi-Block effects follow actual membership. |
| Endpoint index / B | Suffix translation, affected index pages, actual explicit policy exceptions. Broad cuts, retirements and all-hit output require corresponding work. |
| History / writer | Exact inverse splice and needed local exception/header or structural before-images, under actual retention. Unused handles need not survive borrower lifetime. |
| Reference-membership / eligible consumers | Actual header membership/value and scoped demand; separate from numeric rebase or pointer movement. No unrelated whole-header or Knowledge refresh. |
| Native capture / explicit Save | Complete authored wire data under the exact capture owner. Derived generation and Graph consequences have independent work and eligibility. |

The [I-009 source table](../../../verification/exegesis-i/editor-architecture/selected-source-references.tsv) pins ANI.Site033–040, ANI.Site021, ANI.RC16 and E05–E07. Historical I1-C/I1-D comparisons in the [evidence table](../../../verification/exegesis-i/editor-architecture/selected-evidence-references.tsv) explain why representation and delta delivery must be assessed together: avoiding local record rewrites does not establish economy if notification then enumerates all numerical movements. Conversely, genuine mass retirement or all-hit queries owe real work. Numeric thresholds and timings are historical; no new empirical qualification or latency guarantee follows. The [adopted scenarios](scenarios.md) retain their authoritative home; the local discriminators above link them, not create new scenario requirements.

## Glossary

- [Anchor handle](../../../ontology/glossary.md#term-anchor-handle) — Working reference to the scalar gap and affinity at the local TextBlock, held by live borrowers.
- [Segment](../../../ontology/glossary.md#term-segment) — Identified native point/range in a target Block.
- [Standoff Property](../../../ontology/glossary.md#concept-standoff-property) — Authored header with typed meaning and independently identified extents.
- [Affinity](../../../ontology/glossary.md#term-affinity) — Side followed by a coincident endpoint at insertion.

---

### Specimen review (not part of the proposed module)

The main change is organisational: begin with the architectural whole, descend into named data relationships and exact operations, then reconnect the local algorithm to its higher-order obligations. Place ownership, invariants, cost and a discriminating case beside the relevant behaviour rather than treating them as a separate commentary on implementation. Retain the formal contract and authoritative intent/scenario homes. Current materialisation (key encoding, orderFormat 3, sparse pages, codec) is explicit and replaceable, not silently promoted into universal requirement.

The original document is already strong and the precise sparse mathematics should not change. This experiment introduces conceptual type names, illustrative syntax and module-level relationships for readability, not actual API or schema changes. Some explanatory detail is borrowed from the existing intent, scenarios, writer and coordinate documents; the source contracts remain governing. The typed expression is not machine-verified or executable, and the rewrite has not been independently reviewed or validated against runtime source. It is a semantic presentation experiment, not a new formalisation or programme of work.
