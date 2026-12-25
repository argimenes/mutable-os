# Canonical Knowledge · Algorithmica

Existing approved architecture and current scoped realisation. See [intent](intent.md), [contract](contract.xml) and [cases](scenarios.md).

## Identity, state and operation flow

Independently authored Knowledge remains available through scoped eligible domain operations. Durable records and required original outcomes belong to the canonical owner; independent caller interests, cached observations and delivery lifetimes belong to their own scopes. The pseudo-TypeScript expresses existing domain meaning and does not add a generic storage or command interface.

~~~algorithmica
import { CabinetIdentity, CabinetActivation } from "../cabinet-storage/behaviour.alg.md"

opaque type RecordFamily
opaque type SourceNamespace
opaque type LogicalRecordId
export opaque type KnowledgeRevision
opaque type ReadConsistency
opaque type DetachedDomainResult
opaque type ActorIdentity
opaque type ActualParticipation
opaque type ScopedInterest
opaque type OperationIdentity

export type KnowledgeAddress = {
  cabinet: CabinetIdentity
  family: RecordFamily
  namespace: SourceNamespace
  record: LogicalRecordId
}

export type KnowledgeReadInterest = {
  activation: CabinetActivation
  participation: ActualParticipation
  scope: ScopedInterest
}

export type KnowledgeObservation = {
  consistency: ReadConsistency
  result: DetachedDomainResult
  // declared request scope, exact record identities/revisions, resolution and coverage
}

export type KnowledgeMutationIntent = {
  operation: OperationIdentity
  target: KnowledgeAddress
  expected?: KnowledgeRevision | AdmittedAbsence
  participant: ActualParticipation
  actor: ActorIdentity
  // exact originally submitted family-specific meaning and source
}
~~~

KnowledgeAddress preserves durable qualified identity across supported relocation/reopen, including relevant family and namespace; name or equal local ID elsewhere cannot substitute it. ActualParticipation denotes independently admitted role and caller/source conditions, not a caller-asserted Actor. The domain record revision and connection/read consistency record different boundaries. DetachedDomainResult is the existing scoped domain response, with actual values, identities, resolution and coverage. Scope includes independent interest identity, expiry and requested observation; each delivery uses its own actual eligibility. The applicable expected revision or admitted absence has meaning at actual canonical effect admission; omitting an expectation provides no evidence of absence. Intent retains original participant/Actor and exact request, not a new grant; existing recovery contract controls equivalent intent admission.

~~~algorithmica
export operation readScopedKnowledge(interest: KnowledgeReadInterest,
                                      named domain request): KnowledgeObservation
  Graph Gateway qualifies current activation, actual role, request and interest
  share physical retrieval only for equivalent eligible interests
  executing authority verifies exact Cabinet/family/record and supported operation scope
  obtain detached result in coherent domain read scope
  for each interest independently, qualify current eligibility and observed supersession
  deliver applicable current result or truthful unavailable/retired/missing/changed status

export operation commitKnowledgeMutation(intent: KnowledgeMutationIntent,
                                         actual current caller and domain request)
  receive otherwise admissible explicit submission
  qualify current caller role, Cabinet activation and applicable access
  where independently required original-outcome recovery applies:
    eligible equivalent original operation => return established original result/Actor
    substituted request with same operation identity => refuse
    if absence cannot be established => retain unconfirmed outcome under contract
  for fresh effect only:
    validate intended record, original participation/source/Actor and expected revision/absence
    apply actual owner/domain effect admission before installation
    definitive refusal or rolled-back admission => no installed effect or successful notice
    commit authoritative changed aggregate and any applicable required receipt coherently
      match original operation, result, attribution and applicable durability
    publish committed-domain notice after commitment
  qualify acknowledgement and observer delivery independently
  if outcome unconfirmed:
    retain meaningful scoped original intent/identity under applicable recovery contract
    allow eligible confirmation/recovery, explicit abandonment or retirement as governed
~~~

If an original operation has committed, withdrawal of delivery eligibility governs that delivery. It does not itself undo the effect, confer fresh permission or prove refusal. Later legitimate mutations may advance current state. In a recovery contract where operation absence cannot be established, do not manufacture fresh admission from missing evidence. The explicitly attributed vertical path distinguishes recovery of original attribution from execution of a new mutation with current participation. The existing [Asynchronous Outcome Management](../../../semantica/patterns/asynchronous-outcome-management.md) and scoped [UncertainMutationContinuity](../../../semantica/revisions/semanticon-i-knowledge-lifetimes-i-013-residual.xml#UncertainMutationContinuity) govern applicable recovery and retirement. No mandatory caller-side preflight, automatic retry, generalized persistent receipt or cross-restart guarantee follows.

Ordinary Graph views exclude retired records and withhold paths requiring them under approved soft retirement, preserving recoverable identity/content according to the owner. If a related independently authored object survives, separately eligible contextual inspection may report its retired referent. Retirement follows each object's domain contract. An authored native reference remains valid, with its own identity and saved-source coverage. Independent Claims, qualifications, enrichments and native marks survive without automatic cascade. Actual related-record policy beyond the approved traversal/inspection distinction awaits authorised design.

## Economic units and residency

Canonical mutation work follows the actual admitted record/aggregate, affected dependencies and applicable outcome record; the authoritative store retains authored records and required receipt/provenance per contract. Validation and original attribution occur at the writer. Detached reads follow addressed record, bounded page or traversal scope; sharing eligible interests avoids redundant physical retrieval. Gateway retains only applicable cache/interest state, releases retired borrowers, and fences observed supersession. No global fresh read, duplicate canonical store, implicit full corpus/Document rewrite, or expensive mandatory comprehensive before/after history is implied. Execution, notice and independent delivery are separate work units. Live Audit publication follows the existing mechanism and its limits until separately changed.

## Selected current materialisation (AS-IS)

See [IV Knowledge reconciliation](../../../verification/anamnesis-iv/knowledge-commitment-reconciliation.md), [IV acceptance](../../../verification/anamnesis-iv/knowledge-acceptance.md) and [I-005 selected source locators](../../../verification/exegesis-i/persistence-recovery/selected-source-references.tsv). Relevant source bytes match the post-I-002 baseline.

| Selected path / source locators | Actual materialisation observation |
| --- | --- |
| G12/G16, R05/R07/R08/R09 | Graph Gateway exact Entity inspection, pinned activation/role ticket and Cabinet service admission. Cabinet Knowledge validates current store and exact family/ID namespace; Foundation returns resolved/retired/missing Entity and consistency context. Optional saved-source page is independently scoped. |
| G21/G25/G26/G17 | Current Entity authoring validates expected revision/absence, fields, current participation, exact original operation outcome (if present) and equivalent request. SQLite canonical ledger installs row and exact pending receipt together or rolls back, with original Actor and outcome. Host publishes authoritative change and attempts independent Audit drain. |
| G27/G29, KX16 | Current separate Audit transaction and matching pending cleanup preserve actual current receipt/historical payload contract. Missing/invalid Audit can leave an uncertain operation absence; default bounded publication can fail to progress an oversized receipt (K-A1 established reachability, repair and qualification withdrawn). |
| G05/KX02 | Current CARDex retains request for ordinary uncertain rejection and eligible retry; guarded settlement can turn transport-only expiry into AbortError while still-live panel discards initial request (KC5 controlled witness). Correct eligibility guard stands; KC5 remains unresolved within the controlled witness, with full browser ordering and fresh recovery unqualified. |
| KX12/KX13/KX14 | Current Entity current/deleted filters and exact status support selected reads. Relationship lookup does not uniformly exclude retired endpoints. The approved ordinary retirement/traversal semantics exceed qualified stock ordinary retirement scope. |

These are current provider, Gateway and CARDex bindings, with original scoped evidence preserved. Independently justified durable operation outcomes remain essential, while MI-008 supersedes comprehensive Audit history as a future duty. The live receipt/Audit pair remains governed while in force; database-specific ledger shape and provider adaptation remain separately governed. Q01 direct mechanism remains pending and P01 held. Current Graph/Knowledge actual mechanisms use Node/TypeScript and SQLite; the architecture specifies owner and domain guarantees.

## Demand-scoped collective membership and projection (LER I-004 candidate)

[Bounded Retrieval by Default](../../../constitution/principles.md#bounded-retrieval-by-default) and [Scoped Cache Coherence](../../../constitution/principles.md#scoped-cache-coherence) clarify the existing eligible read and shared observation contracts. The Graph Gateway already coalesces equivalent reads by activation/role/request, resolves explicit qualified Entity sets through 100-ID physical requests, retains a disposable per-activation field cache (1,024 entries and 2 MiB estimated retained charge), guards demanded revisions and invalidates affected keys. LER's existing `resolveReferences` caller and Document Gateway's associated Entity read already borrow that contract. Source authoring's exact `resolveAuthoringEntity` retains its current evidence and eligibility policy. Do not universally enrich Documents on open or prefetch assets.

~~~algorithmica
type CanonicalMemberRank = { address: KnowledgeAddress; nameKey: string; kind: string | null }
type MemberPartition = { members: readonly KnowledgeAddress[]; canonicalFilter; order; consistency? }
type CanonicalRankRead = { ranks: readonly CanonicalMemberRank[]; unresolved: number; consistency }

operation readCanonicalMemberRanks(interest: KnowledgeReadInterest, partition: MemberPartition): CanonicalRankRead
  qualify actual reader and Cabinet, at most local physical batch of explicit keys
  reuse existing canonical active/name/alias predicate and SQL key ordering
  obtain exact stored sort keys and qualified IDs only, with connection SQL revision stamp
  require expected consistency when supplied; deliver current rank observations

operation readCanonicalMemberPage(interest: KnowledgeReadInterest, pageKeys, filter, consistency)
  read existing canonical summary/matching forms for explicit current page of <=20 ordered keys
  require same admitted consistency and qualified identities
  deliver only current eligible interest
~~~

The new Instrument needs global canonical order/count across an explicitly complete, finite matched set; its physical partitions need only ordering keys and active/unresolved coverage. Approved and implemented optional `canonical.rankOnly` and `canonical.consistency` on current `KnowledgeQuery`; result adds optional `ranks` and `consistency`. Rank-only is an explicit complete partition operation (max 100 raw member entries and limit 100; validate input length before cloning/mapping/deduplication at the owning read, require explicit members). Existing detail read with expected consistency is bounded to one physical member partition as well; normal Cabinet page and existing legitimate collective canonical read behavior are unchanged. A current page reads only its 20 keys with the same canonical lexical predicate or empty term for native membership matching. Use actual persisted `nameKey` and nullable `typename`, with SQLite BINARY UTF-8 lexicographic comparison and GUID tie; no locale comparator. On first partition stamp the current connection and the persisted Entity-search revision within the canonical read transaction, require exact stamp on later partitions and detail pages. [Semantic Invalidation I](../../../verification/semantic-invalidation-i/design.md) replaces the earlier database-wide `sqlRevision` for these pages. Changed stamp retires assembled ranks; reattempt only as current demand, preserving native observation. No long-lived SQL transaction or remote session table. Actual e796a696189790eb8207e6e6c5869f29501920e7 correspondence and empirical scope are recorded in the [implementation review](../../../verification/ler-recovery-i/implementation-review.md).

Graph Gateway may restrict invalidation of this bounded exact-member read to its admitted member keys, preserving its existing grant and independent delivery fences; broad Cabinet queries retain family invalidation. The Entity-search counter advances only on effective changes to its Entity and eligible Alias projection dependencies. Unrelated native index publication, Claim and Audit writes retain the canonical page basis. A relevant domain change can retire a strict ordered continuation. IEL singleton consent can reassess the actual selection and observed zero is admitted under the same creation transaction. These specific read/creation paths preserve independent native wording, saved-source observation and Graph field entries; other consumers retain their own applicable policies. Rank summaries and matching forms have different projection and consistency than full reference resolve. Reuse existing equal physical in-flight search and qualified field cache where actually compatible; no new global cache or duplicate general Entity store. The assembled ranks belong solely to the current Instrument demand; reuse if exact member/filter/order and scope still agree; retire on change or withdrawal. Existing exact authoring read uses the Gateway's existing current-evidence policy, never an assembled rank as effect authority.

## Refinement A Integration I · canonical date ordering and consent observation

[Human Approval II](../../../verification/elw-refinement-a-integration-i/approval-ii.smp) authorises the narrow canonical query extension. Effective nested orderBy name/created and direction asc/desc belong to cursor and rank demand identity; existing outer name/type/id family remains compatible. In date mode only project canonical local insertion UTC ISO milliseconds or null unknown on rank and summary, with unknown last in either direction and ascending GUID ties. SQL orders the full matched set before LIMIT, exact-member ranks join at most 100 supplied keys before sorting. Existing date values remain intact. Cabinet canonical page now returns its actual SQL observation stamp.

An explicit row Link or complete reviewed replacement checks a fresh singleton rank-only owner observation at the settled stamp after current exact resolution. A direct complete-zero creation checks an empty-member stamp after creator identification, with the original source and explicit intention rechecked. The narrow canonical consent marker is valid only for rank-only zero/one exact member, and Graph Gateway gives each such physical request a unique identity within its lifetime while preserving ordinary delivery/cancellation and affected-key invalidation. This prevents joining earlier in-flight work; it does not guarantee transactional uniqueness or cross-owner atomicity. Coarse SQL stamp can conservatively refuse after unrelated store writes (including derived indexing). Retry is explicit, and normal rank pages retain existing shared demand.

## Shared Cabinet Entity search

At [openCabinetKnowledge.search](../../../chrysalis-i/host/cabinet-knowledge.mjs) (anchor `persistence.search-cabinet-entities`), validate CARDex list controls before reading canonical order. A canonical request rejects outer status, orderBy, non-default direction, eligibleKind, deleted selection or a nonzero offset. Its own nested orderBy and direction select the [canonical SQL order](../../../../src/knowledge-sqlite/cardex-query.mjs) independently. The existing sort fallback still applies. Name and Alias request summaries. Linked Text can request rank keys for up to 100 qualified members per partition, then summaries for the visible keys. A refusal cannot establish a zero count. [ELW caller and evidence](../../instruments/entity-linking/behaviour.alg.md#cabinet-linked-text-i--approved-saved-observation).

## Cabinet Linked Text I · saved evidence and canonical rank

The pinned reader's optional `savedLinkedText` capability issues saved native search, example and current-observation checks to the admitted Cabinet native corpus, and scoped native observation invalidation uses the existing session stream separately from Graph commit notices. Use existing `assembleScryRanks` with observed qualified keys at the canonical stamp, including explicit empty rank stamp on complete zero. Read only visible summaries; the saved read furnishes bounded original source evidence independently. Consent independently checks both owner observations before invoking the exact native source effect. [Approved design](../../../verification/cabinet-linked-text-i/design-review.md).

## Glossary

- [Commit](../../../ontology/glossary.md#term-commit) — owner installs an admitted authoritative change.
- [Capability](../../../ontology/glossary.md#term-capability) — scoped operation under independent permission.
- [Revision](../../../ontology/glossary.md#term-revision) — identified state, distinct from observation/connection lifetime.
