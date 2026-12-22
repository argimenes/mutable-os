# Knowledge inquiry · Algorithmica

[Intent](intent.md) · [Formal contract](contract.xml) · [Scenarios](scenarios.md). Express architecturally consequential work and current scope with independent read, delivery and canonical-owner responsibilities.

## Owner and qualification

A researcher asks an eligible scoped question, obtains identified statements and can inspect their actual roles and attribution. The reader owns its coherent canonical observation; the Instrument owns current intent, local page/selection/status and observation lifetime. The following conceptual expressions reuse existing domain and read contracts.

~~~algorithmica
import { KnowledgeAddress, KnowledgeReadInterest, KnowledgeObservation,
         readScopedKnowledge } from "../../persistence/knowledge/behaviour.alg.md"
import { RoleIncidence, FactumRecord } from "../facta-and-roles/behaviour.alg.md"
import { SavedSourceCoverage } from "../../persistence/saved-source-index/behaviour.alg.md"

opaque type IntentIdentity
opaque type PageScope
opaque type Continuation

type RolePredicate = {
  kind: RoleIncidence["kind"]
  role: RoleIncidence["role"]
  entity: KnowledgeAddress
}

type InquiryRequest =
    { kind: "lexical"; literal: LiteralFilter; scope: DeclaredRecordScope }
  | { kind: "roles"; all: Collection<RolePredicate>; scope: DeclaredRecordScope }
  | { kind: "inspect"; target: KnowledgeAddress }

type InquiryIntent = {
  identity: IntentIdentity
  borrower: KnowledgeReadInterest
  request: InquiryRequest
  page: PageScope
  continuation?: Continuation
}

type InquiryPage = {
  observation: KnowledgeObservation
  scope: PageScope
  continuation?: Continuation
  status: "complete" | "incomplete" | "unavailable" | "stale" | "expired"
  // exact record addresses and applicable detached values within declared coverage
}
~~~

LiteralFilter and DeclaredRecordScope denote the actual requested lexical filter and supported record scope. Each RolePredicate uses the same participant/qualifier kind and role vocabulary as the actual incidence, and an exact qualified Entity. For a conjunction, each predicate must match an eligible incidence with both required role and target; distinct predicates may match distinct incidences, including an Entity in more than one role. Repeated identical existential conditions do not establish distinct-incidence cardinality. PageScope and Continuation qualify actual order, scope and read consistency. IntentIdentity tracks the caller's current selection/request independently of the canonical revision. Persisted Query and retained historical results carry independent execution basis and freshness.

~~~algorithmica
operation readInquiry(intent: InquiryIntent): InquiryPage
  qualify actual current intent, Cabinet, record scope and independent borrower
  select named supported lexical, role or exact inspection operation
  use readScopedKnowledge(intent.borrower, exact requested domain operation)
  inside ordinary current query:
    apply intended literal filter or conjunctive same-incidence role/Entity conditions
    withhold paths requiring a retired record; preserve legitimate current paths
    return bounded ordered page with applicable continuation and consistency
  inside separately eligible exact inspection:
    obtain exact qualified record and relevant incidences, dependency/role identities,
      revisions, values, direction, associated evidence and available attribution
    for FactumRecord preserve original statement and RoleIncidence identities
    report retired/missing/unavailable/ambiguous/unqualified dependency as applicable
    preserve independent surviving records with exact available status
  distinguish complete empty, incomplete, unavailable and stale/expired results
  publish current results only for still-current eligible intent and borrower
~~~

Current F07 lexical discovery performs actual literal text/type/GUID filtering, while role inquiry validates current Cabinet and named role/Entity shape. F04 uses per-incidence EXISTS/IN predicates over separate participant/qualifier tables and combines them conjunctively. Indexes on actual incidence fields support bounded pages; lexical filters and later OFFSET may scan. F05 exact child page uses bounded lookahead and current consistency marker; F08 joins exact record/endpoint/role with separately qualified attribution, historical import conventions and status. Their current GUID and ordinal cursors, page/probe limits and SQLite read-snapshot token are realisation choices. Explicit named role and target in same incidence preserves proper constraints; a repeated identical predicate does not prove two distinct incidences. Explicit authored cardinality/sequence needs an independently established intended query/profile. A complete query result reports declared coverage, not objective truth. Incomplete result cannot establish absence.

**K5a unqualified source observation.** F04 role query can return a surviving Claim through an explicitly predicated retired Entity because the incidence predicate omits deletedUtc and F07 predicate admission verifies Cabinet/family/role but not current Entity status. F08 separately eligible exact inspection can report the retired target. The intended traversal obligation above is existing Q3 and the conditional gap remains under KC6; no blanket exclusion of other surviving Claim paths. [I-016 K5a disposition](../../../verification/exegesis-i/facta-and-knowledge/acceptance.md#k5a-retirement-query-disposition) and [I-006 Q3](../../../verification/exegesis-i/persistence-recovery/acceptance.md#q3-ordinary-retirement) govern future relevant retirement/query design. No repair or behavioural qualification is part of placement.

## Current delivery, saved results and retirement

~~~algorithmica
On changed query intent, known supersession or source scope retirement
  cease presentation of superseded data as current
  cancel or release the affected dependent interest and observation
  retain independently owned durable canonical data and eligible peers
  no late delivery grants new capability or effects under old scope

When using a stored Query or recorded membership
  choose actual eligible independent read or explicit evaluation/recording intent
  preserve exact Query identity and execution's own basis and freshness
  read stored page without implicit new evaluation
  admit and attribute explicit authorised recording or refresh separately
  represent latest/historical/current/possibly stale/unknown basis according to supported scope
~~~

The [Persistent Inquiry I family](../../../semantica/revisions/persistent-inquiry-i.xml) governs this separately owned stored query and result capability. The ordinary ephemeral read need not create persisted knowledge. An independently scoped saved-source occurrence page uses SavedSourceCoverage for exact verified saved generation, current binding and complete eligible coverage (or truthful incomplete scope); the Graph statement and current unsaved native writer remain independently owned. Existing [Saved-source index](../../persistence/saved-source-index/behaviour.alg.md) and [Canonical Knowledge](../../persistence/knowledge/behaviour.alg.md) govern their respective data and current admissible observations. Use actual scope and current eligible delivery, independent committed owner outcomes and no implicit mutation on observation or retirement.

Work charges applicable indexed predicates, actual matched incidences, requested page/record coverage, exact targeted reads and eligible current observers; explicit evaluation may scale with actual search/matched membership. Current literal filter or page offset can scan instead of indexed direct role query. Do not infer constant latency merely from an index. Ordinary unrelated typing does not trigger Knowledge enumeration, full Document scan or automatic Query refresh. Knowledge commits should keep existing bounded Query revision accounting, with no full persisted Query sweep. Historic RealignmentCompletionClaimGrowth measures only fixed-match indexed plans across unrelated growth, with its original scope. [I-015 evidence table](../../../verification/exegesis-i/facta-and-knowledge/selected-evidence-references.tsv) provides actual tested/archived limitations.

## Glossary

- [Claim](../../../ontology/glossary.md#concept-claim) — Identified factum and independently meaningful attributions.
- [Role](../../../ontology/glossary.md#term-role) — Named participation or qualifier relation.
- [Revision](../../../ontology/glossary.md#term-revision) — Identified state of actual governed record or scope.
- [Witness](../../../ontology/glossary.md#term-witness) — Scoped observation at stated provenance.
