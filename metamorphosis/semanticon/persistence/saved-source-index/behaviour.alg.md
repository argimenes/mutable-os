# Saved-source index · Algorithmica

Existing approved architecture and selected current realisation. See [intent](intent.md), [contract](contract.xml), [cases](scenarios.md).

## Projection, current coverage and recovery

A researcher discovers verified saved source even when the Document is closed. The Cabinet's derived owner accounts for the native file acknowledgement, complete coherent publication and independently eligible observations. These types express the existing relationships, independent of physical storage representation.

~~~algorithmica
import { QualifiedBlockIdentity } from "../../shared/identity.alg.md"
import { NativeAnchor } from "../../editor/text-and-coordinates/behaviour.alg.md"
import { AuthoredHeader, AuthoredSegment } from "../../editor/standoff/behaviour.alg.md"
import { NativeFileBinding, VerifiedSavedGeneration,
         AcknowledgedNativeCapture } from "../native-save/behaviour.alg.md"
import { CabinetActivation } from "../cabinet-storage/behaviour.alg.md"
import { KnowledgeAddress } from "../knowledge/behaviour.alg.md"

opaque type ProjectionProfile
opaque type AttemptIdentity
opaque type PersistedInputs
opaque type OwnerProjectionDelta

type CompleteHead = {
  source: VerifiedSavedGeneration
  profile: ProjectionProfile
}

type PublicationAttempt = {
  activation: CabinetActivation
  identity: AttemptIdentity
  source: VerifiedSavedGeneration
  profile: ProjectionProfile
}

type PreparedOwnerEdition = {
  attempt: PublicationAttempt
  predecessor: CompleteHead | AdmittedAbsence
  baseline: PersistedInputs
  delta: OwnerProjectionDelta
}

type SavedMark = {
  source: VerifiedSavedGeneration
  block: QualifiedBlockIdentity
  header: AuthoredHeader
  segments: Collection<AuthoredSegment>
  completeWireProperty: ExactWireProperty
  extent?: { start: NativeAnchor["gap"]; end: NativeAnchor["gap"] }
}

type AddressedSavedSourceScope =
    { kind: "addressed"; binding: NativeFileBinding; address: RequestedBlockOrFragment }
  | { kind: "membership"; entity: KnowledgeAddress; page: RequestedMembershipPage }

type SavedEditionRead = {
  head: CompleteHead
  addressedRows: AddressedProjectionRows
}

export type SavedSourceCoverage = {
  scope: AddressedSavedSourceScope
  status: "complete" | "partial" | "unavailable"
  nativeEditions: Collection<SavedEditionRead>
  // independently eligible retained historical results where applicable
}
~~~

The source must qualify the actual Cabinet/binding, Document, Block and generation. CompleteHead refers to a complete published edition, including applicable profile. AdmittedAbsence refers to actual absence of derived predecessor under the admitted owner/profile/binding, distinct from ignorance. PersistedInputs denotes exact affected-owner preparation baseline including matching inputs. A SavedMark describes a participating Block and source identity, authored header/Segment meaning and full wire Property independently of projection shape; it need not embed duplicate reconstructed copies. The optional extent describes an eligible single extent in zero-origin Unicode scalar gaps within its saved TextBlock, half-open range or intentional point (equal gaps); full wire preserves affinity and multisegment meaning, including eligible membership on participating Blocks and truthful omitted-range coverage when multiextent exact range is unsupported. The addressed read scope names the actual Block/fragment or qualified Entity and requested membership page, including eligible retained historical membership where applicable. A membership request may span relevant saved owners in its admitted Cabinet; an addressed read qualifies the particular binding. Each returned native edition identifies its coherent head and requested addressed projection rows. Coverage reports the actual scoped publication, including known gaps, even if it returns no rows. Collections express demanded page contents, without implying a whole corpus read or new stored copy.

~~~algorithmica
operation offerAcknowledgedEdition(A: AcknowledgedNativeCapture, attempt: PublicationAttempt)
  verify attempt.source equals A.generation under actual eligible Cabinet authority
  account for exact generation and known work, optionally retain economical intent
    bookkeeping failure leaves gap; native acknowledgement stands
  offer admitted image to eligible preparation while available

operation prepareOwnerEdition(attempt: PublicationAttempt): PreparedOwnerEdition
  reuse eligible admitted image; for required recovery verify named file/owner/token
  pin affected owner's complete predecessor head (or admitted absence) and applicable persisted inputs
  derive addressed descriptors, Text pages, eligible SavedMark postings and relevant rows
  retain unmarked Block addressability and independent authored enrichments
  compare fingerprints or equivalent qualified values; plan changed derived records
  retain exact preparation baseline, with predecessor generation/profile/binding

operation publishOwnerEdition(candidate: PreparedOwnerEdition)
  at coherent commitment under actual Cabinet derived authority:
    recheck current eligible attempt, binding, generation and profile
    require actual predecessor and persisted baseline still equal preparation baseline
      including generation, profile and binding or admitted absence
    mismatch => discard or refuse plan; preserve truthful gap and eligible known-work recovery
    otherwise establish complete head and changed rows together
      preserve equal rows, independent Knowledge, provenance and required outcomes
  clean up only matching pending bookkeeping; disclose any remaining known coverage gap

operation readSavedSource(activation: CabinetActivation, scope: AddressedSavedSourceScope): SavedSourceCoverage
  qualify actual read and requested Cabinet/owner/address or Entity membership
  pin persistent matching head and addressed rows in one coherent read boundary
  if known newer/ambiguous/pending affected generation prevents exact currency:
    withhold old exact-as-current results; report partial/unavailable even when empty
  return eligible data with separate coverage; qualify each delivery independently

For retained known eligible work deferred by transient outage
  preserve shared future retry wake on ordinary cadence
  after outage clears offer each still-eligible attempt once deadline passed
  recheck cancellation, actual binding and supersession, preserve existing queue bounds
  if all tracking lost, deliberate targeted re-observation may be required
~~~

A native file can be confirmed before any derived projection exists. Save A, then remove mark M in live content. Eligible saved membership still describes A until B is acknowledged, independently of the live edit. Acknowledge newer B containing the removal. A delayed candidate for A must be fenced at current generation check; if B publication fails, old A postings cannot be represented as current, including on a no-results page. A separately established surviving Graph relation or enrichment linked to M remains independently authored. Restoration of eligible indexing allows B's exact verified generation to become current. Actual current observations depend on managed publication, known gaps and applicable explicit checks; there is no inference from unobserved external edits.

A prepared delta applies to the predecessor derived head and matching persisted inputs observed during preparation. Target eligibility alone cannot establish that this predecessor still holds. The actual predecessor is checked at the coherent commitment boundary; a mismatched base cannot receive a stale delta or establish current mixed-generation coverage. All ordering concerns actual owning generation/head, source profile, applicable attempt identity and authority, independently of lexical token or array order. Coherent head/rows read and publication remain required independently of database technology. The native Save ordered capture/conditional predecessor contract remains at its [native module](../native-save/behaviour.alg.md).

## Affected units and residency

| Unit | Required computation and lifetime |
| --- | --- |
| Admitted source image | Native capture is reused where eligible. A verified recovery may read one named file and verify owner/token. Hold snapshot during eligible preparation; release retired/superseded work under owning policy. No ordinary whole-Cabinet scan or per-edit capture. |
| Prior derived owner state | Read only affected-owner inputs, compare descriptors, semantic source values, Text pages and posting buckets, applicable relations and marks. Commit changed rows and coherent complete head while preserving equal rows. Work follows saved affected owner, affected projections and actual changed material. |
| Persisted derived corpus | Ordinary reopen/query reads admitted persisted heads, requested pages and postings. Rebuildable from applicable native source and retained historical scope. Exact current coverage accounts for known gaps without requiring every source resident. |
| Pending/retry tracking | Existing managed bounds, shared scheduler, current attempt and applicable deadline; release/cancel obsolete work while retaining honest coverage for untracked or uncertain gaps. |
| Caller observation | Requested qualified address or Entity/page and actual read scope. Scoped coalescence and delivery eligibility stay with Graph/Document Gateway and consuming interests. |

The actual I-006 commitments are technology-independent. Domain and storage contracts specify coherence, ownership and affected work. No obligatory permanence of earlier saved editions or new provider/transaction abstraction is implied.

## Selected current materialisation (AS-IS)

[IV Native Save reconciliation](../../../verification/anamnesis-iv/native-save-reconciliation.md#f4--managed-saved-edition-preparation-commit-and-coverage) and [I-005 P3](../../../verification/exegesis-i/persistence-recovery/authorial-review.md#p3--derived-saved-source-coverage-bounded-work-and-storage-wording) preserve accepted source-derived flow and exact historical evidence. The existing Node managed Cabinet corpus and SQLite provider implement a concrete realization:

- N12/N13: host attempts optional private intent write before native installation (MI-007), takes actual receipt, remembers pending attempt and offers admitted image in finally; prepares/retries and guards matching cleanup. Existing bounded pending and scheduler policy, including one shared wake, are actual values/choices, not a latency guarantee.
- N18: compares affected-owner persisted parts, Text hashes and pages/postings, marks and relations; complete wire metadata retained, changed derived rows planned. Actual scalar projection includes exact single extent or point, with multiextent omission coverage. MI-006 historical Segment ordinal tie-break remains descriptive and preserves actual realisation. N23 read path uses managed exact Entity membership and known coverage fences. R08 separates canonical inspection and saved-source page.
- N21/N25 from the earlier [II source locator table](../../../verification/anamnesis-ii/knowledge-graph-locators.tsv) locate exact owner delta transaction and addressed membership query under current store authority. SQLite is the concrete storage facility for coherent publication and consistency; the formal guarantees apply at the existing domain boundary.

The selected source and evidence scopes are retained by the [integration review](../../../verification/semanticon-integration-i-003/integration-review.md). Format evolution, mapping of historical divergent identity, broader range discovery and provider choices remain separately governed. No new implementation or qualification here.

## Cabinet Linked Text I · generation coherence

[Approved design](../../../verification/cabinet-linked-text-i/behaviour.alg.md) and [recovery disposition](../../../verification/cabinet-linked-text-i/approval-ii.smp). `NativeLinkedExtent` derives one complete NFKC-lowercase wording key for each eligible local single nonempty saved TextBlock extent, keyed by native Document and Property, with generation inherited from the complete head. `linkedTextProfile` and `linkedTextOmissions` distinguish separately established linked coverage. Worker `prepareLinkedExtentDelta` compares the affected owner's old qualified range and text-change evidence, extracting changed keys only; `commitNativeDocumentDelta` publishes keys and base rows in the current guarded transaction. Existing acknowledgement is independent. `prepareLinkedExtentBackfill` reads persisted exact scalar pages of one missing-profile owner on the shared worker, followed by guarded `commitLinkedExtentBackfill`, with no native file reread. Native publication has scheduler precedence. A legacy mark-only head does not provide a verified linked extent.

`createNativeLinkedQuery` belongs to the Cabinet native corpus. Capture admission epoch and SQL guard; bounded coverage head pages account for all admitted profiles and exclusions, cached at the exact stamp. Exact BINARY key seek and physical Contains address keyset pages with literal predicate advance across candidates before result filtering. Check active scope, pending owner/path and global uncertainty, then return bounded counts and up to two deferred addresses per target. Example reads revalidate head, target, key, Segment and actual scalar extent; fetch only requested original wording. Native stamp and independent canonical stamp are required at later settlement and effect boundaries. On complete tracking loss, the previously established head may be observationally indistinguishable from its still-valid prior state, and ordinary reopening does not claim detection. Actual known gap, mismatching exact token and targeted authoritative recovery follow the existing admission contract.

## Glossary

- [Position / Range](../../../ontology/glossary.md#concept-position) — scalar gaps in saved TextBlock; half-open ranges, point at equal gaps.
- [Bounded work](../../../ontology/glossary.md#term-bounded-work) — work assessed against affected data and independent unrelated growth.
- [Binding](../../../ontology/glossary.md#term-binding) — pinned source name and acknowledged storage token.
- [Commit](../../../ontology/glossary.md#term-commit) — authoritative installation under actual owner.
