# Entity linking · Algorithmica

I-004 Human Approval II design and submitted materialisation correspondence for IMP-I-004, superseding the I-002 observation/transport ceilings. [Intent](intent.md), [governing contract](contract.md), [presentation](presentation.stx) and [scenarios](scenarios.md). These pseudo-TypeScript structures and named operations describe responsibilities and state transitions; the concrete SDK and runtime correspondence follows the algorithms. Current API correspondence and costs follow the algorithms.

## Captured target, independent query and observed evidence

~~~algorithmica
import { SourceAtRevision, DirectedScalarSelection, NativeAnchor } from "../../editor/text-and-coordinates/behaviour.alg.md"
import { AuthoredHeader, AuthoredSegment } from "../../editor/standoff/behaviour.alg.md"
import { OwnerRevision, QualifiedEligibleOrigin, NativeOperation, submitNativeOperation } from "../../editor/authoring-and-history/behaviour.alg.md"
import { OccurrenceScope } from "../../presentation/occurrences-and-projection/behaviour.alg.md"
import { CabinetIdentity, CabinetActivation } from "../../persistence/cabinet-storage/behaviour.alg.md"
import { KnowledgeAddress, KnowledgeReadInterest, KnowledgeObservation, readScopedKnowledge } from "../../persistence/knowledge/behaviour.alg.md"

opaque type ResidentEpoch
opaque type WindowLifetime
opaque type QueryIdentity
opaque type Cursor
opaque type QualifiedEntityKey

type CapturedTarget = {
  selection: DirectedScalarSelection       // qualified Document/Block and exact revision, direction
  wording: string                         // exact native selection, changes only by explicit edge motion
  epoch: ResidentEpoch
  occurrence: OccurrenceScope
  origin: QualifiedEligibleOrigin
  lifetime: WindowLifetime
}
type QueryIntent = {
  id: QueryIdentity
  wording: string
  following: boolean
  scope: "cabinet" | "live"
  field: "name" | "linked-text" | "alias" | "name-or-alias"
  match: "contains" | "exact"
  sort: "name" | "created" | "type"  // type remains an independently compatible provider capability
  direction: "asc" | "desc"
  after?: Cursor
}
type ExtentExample = {
  descriptor: ExtentDescriptor
  wordingPreview: string
  clipped: boolean
}
type LiveCoverage = {
  typesRequested: number
  headerRowsReturned: number
  headersVisited: number
  propertyReads: number
  segmentRowsReturned: number
  requestedScalars: number
  retainedNormalizedUnits: number
  continuationSteps: number
  extentInspectionCalls: number
  cacheHits: number
  cacheMisses: number
  eligibleExtents: number
  unsupported: number
  foreignOrUnqualified: number
  readFailures: number
  traversalComplete: boolean
  interrupted: boolean
}
type MatchGroup = {
  entity: KnowledgeAddress
  count: number                            // actual observed matching extents, not mounted rows
  examples: readonly ExtentExample[]        // up to two bounded previews with exact provenance
}
type Page = {
  membership?: NativeMembership
  request: QueryIntent
  groups?: ReadonlyMap<QualifiedEntityKey, MatchGroup>
  canonical?: KnowledgeObservation
  unresolved: number
  total: number                            // active eligible canonical records in observed membership
  previous?: Cursor
  next?: Cursor
}
type Result =
    { kind: "idle" | "unavailable-mode" | "retired"; reason: string }
  | { kind: "loading"; phase: "membership" | "wording" | "rank" | "page"; observedProgress: number }
  | { kind: "refused" | "unavailable"; reason: string }
  | { kind: "settled"; page: Page; coverage: "complete" | "partial" }
~~~

The existing `ScryPassage` carries anchor/head and sorted scalar [start,end) and exact wording. Flint captures the qualified owner/Block, epoch, revision, occurrence and actual source grant in closures. `KnowledgeAddress` is the existing concrete `KnowledgeTarget` (Cabinet UUID, namespace mutable/cabinet-knowledge@1, family entities, Entity GUID). Use the existing qualified key operation, including its existing transitional spelling behavior. Property/Segment live numeric handles are exact within this owner/epoch/revision; they need no persisted-ID conversion for a detached live observation. `LiveCoverage` is local to one acquisition, a cumulative count of actual requested/returned work, not persistent telemetry. `Page.total` is distinct canonical keys, not extents. Omission of matched evidence means no linked-wording matching; canonical display page size is 20.

## Demand-scoped acquisition and literal matching

~~~algorithmica
type NativeMembership = {
  sourceRevision: OwnerRevision
  epoch: ResidentEpoch
  cabinet: CabinetIdentity
  activation: CabinetActivation
  // minimal admitted header identity and qualified target per actual reference
  headers: readonly { property: AuthoredHeader["id"]; entity: KnowledgeAddress }[]
  targets: ReadonlyMap<QualifiedEntityKey, KnowledgeAddress>
  coverage: LiveCoverage
}
type ExtentDescriptor = {
  source: SourceAtRevision
  property: AuthoredHeader["id"]
  segment: AuthoredSegment["id"]
  start: NativeAnchor["gap"]
  end: NativeAnchor["gap"]
  entity: KnowledgeAddress
}
opaque type DemandRecencyCache // per-Instrument bounded wording entries; no authority
type LiveDemand = {
  membership?: NativeMembership
  extents?: readonly ExtentDescriptor[]
  // Disposable exact-range wording cache charged in UTF-16 units.
  wordingCache: DemandRecencyCache
  lifetime: WindowLifetime
}

operation acquireMembership(target: CapturedTarget, actual live demand)
  requireSource and current Cabinet activation/interest
  for each distinct registered readable Entity-reference type:
    traversal = lease.semantics.openHeaderTraversal(type, captured revision)
    while not done:
      require current source and live demand
      step = traversal.next()   // default 128 visited handles; actual returned traversal order
      charge visited, returned, acquisition and continuation count
      for returned header:
        verify invoking native owner and exact qualified Entity target
        use admitted legacyCabinetBound() only for transitional bare GUID
        charge foreign, malformed, unsupported owner omissions
        retain minimal exact header handle and qualified target; deduplicate identities
      yield to cancellable UI task before another step
    close traversal on exhaustion, exceptional exit or retirement
    on actual eligible native read failure report partial coverage and known progress
  require current source and activation again
  return complete observed membership or partial omissions (no total cap)

operation acquireExtentDescriptors(membership: NativeMembership)
  on explicit nonempty Opened Document Linked Text demand only:
    for membership headers in bounded steps:
      require source and demand; inspectPropertyExtents(header.property, membership.sourceRevision)
      charge cardinality and actual extent lookup
      if sole active segment with nonempty scalar range and valid owner/Block:
        retain exact Property/Segment and qualified extent descriptor
      else charge unsupported or read failure
      yield and recheck before next step
  return all observed eligible descriptors, with omissions and actual completion

operation matchObservedLinkedText(demand: LiveDemand, query: QueryIntent)
  require complete traversal or explicitly known omission outcome and exact source
  require nonempty well-formed query, <=1000 UTF-16 units and no NUL; do not trim
  normalize query using NFKC and lowercase
  for each descriptor in cancellable work steps:
    acquire exact native wording at scalar [start,end) through admitted lease.editor
      reuse wording image of exact coincident Block/scalar range if current and retained; preserve each authored identity
      cache miss: read ranges in scalar chunks <=4096, validate exact length/well-formedness
      assemble full wording for exact NFKC/lowercase (see complete-range exception)
      cache only if within recency retention allowance, evict old entries as needed
    test literal includes or equality, charge attempted ranges/units and matching work
    group by existing entityReferenceKey; increment count once per Property/Segment
    retain up to two bounded original wording example previews and exact extent provenance
    yield and check current query/demand; discard superseded groups
  return complete observed groups and honest omissions
~~~

Native membership is acquired once per actual live scope at exact captured revision, independently of query intent. A pending acquisition is shared by subsequent eligible queries in that same scope; a retired query cannot deliver rows. Name/Alias/blank membership browse does not require extent acquisition. If Linked Text is requested later, inspect the retained eligible header handles rather than repeat type traversal. If Linked Text is first, its minimal membership remains available for Name/Alias/browse. Membership/extent metadata is retained only for this eligible finite Document demand, O(relevant reference count); it is not a second native Standoff catalogue. No new common cache between the LER live incremental projection and this exact revision observation: LER's projection tracks Segment membership across revisions and its qualification covers a different scope. They share current native type/index operations and existing qualified Graph resolve where compatible.

Header iteration uses actual Set traversal order, which is stable while the exact owner revision survives. MI-006: order is a deterministic observation, not an authored sequence. Do not derive semantics from numeric handles, serialised array order or mounted occurrence. Header immutable payload is already in resident owner; retain only qualified address and handle, not value or metadata. The proposed owner API is defined in [Standoff Algorithmica](../../editor/standoff/behaviour.alg.md#bounded-type-traversal-and-extent-inspection-ler-i-004-candidate). A returned empty chunk with more work is not absence. No permanent total header, attempted scalar, normalized string, or distinct member ceiling. Genuine malformed, point/multiple, foreign/unqualified/nil, missing active Block or failed range reads report omissions. Authority or source revision loss discards the observation.

Whole-extent normalization is the justified complete-range exception. NFKC composition and Unicode lowercasing across chunk boundaries can differ from independently normalized chunks; concatenating chunk-normalized strings is incorrect. Read exact scalar slices (4,096 is a provisional work unit, not a total limit), yield/check between chunks, then assemble and normalize one full eligible extent. The single JS join/normalize/lowercase and literal match allocate and take time relative to that extent and can be large. It is independently required for exact comparison and no safe existing streaming Unicode normalizer is available. At most one uncached full-range operation is outstanding per Instrument, with one temporary original and normalized image and corresponding chunk assembly. No fabricated partial normalization, arbitrary length refusal or universal latency claim. Actual allocation/read failure is partial/unavailable; cancellation is cooperative between synchronous steps. Test long combining sequences and raw scalar length growth; if cost proves unacceptable, seek approval for a separately scoped streaming normalization design. Display previews up to 160 original scalars per example with explicit clipping; exact range and source identities retained and full wording may be read on explicit Details demand. Examples are display evidence from distinct extents; prefer distinct original wording when known without retaining redundant long strings. Count every matching authored extent, regardless of example clipping.

Reuse raw/normalized images only within this exact owner revision and live demand, 1 MiB estimated UTF-16 bytes plus per-entry charge (an accounting limit, not a measured JavaScript heap bound) as a local recency policy (eviction only, not coverage). Charge original wording when cached, normalized wording, entry overhead separately; no cache entry if too large, retry exact read on later explicit demand. Bulk native descriptors plus matched keys/group counts are proportional to explicitly demanded relevant references; no whole source text or permanent index. On cold query inspect each necessary range; on repeated query reuse warm entries and descriptors, with honest potential rereads after eviction, bounded retained text and no reacquisition of header inventory. Exact source withdrawal retires this Instrument and all its observations even for unrelated native edit in same owner, consistent with stock capture. Graph changes do not discard current native membership/wording. Unrelated Documents, views, edits and ordinary typing cause no new query work.

## Canonical global order and physical pages

~~~algorithmica
type CanonicalRank = { entity: KnowledgeAddress; nameKey: string; kind: string | null }
type RankAssembly = {
  intent: QueryIntent
  members: readonly KnowledgeAddress[]
  consistency: string
  ranks: readonly CanonicalRank[]
  unresolved: number
}

operation assembleCanonicalRanks(members, query, interest)
  deduplicate exact qualified members; if empty settle local observed zero
  use canonical term for Name/Alias; empty canonical term for Linked Text or membership browse
  split explicit member keys into physical batches <=100
  for batch in independent cancellable sequential requests:
    readScopedKnowledge(interest, canonical rankOnly members=batch, limit=100,
                        existing field/match/order, expected consistency after first)
    require same Cabinet, exact intent and stamp; accumulate rank keys and unresolved
    yield between requests
  globally merge bounded sorted runs incrementally using exact SQLite BINARY ordering
    by nameKey/GUID or nullable kind/nameKey/GUID
  return ranks only when every observed member batch settles at same consistency
  on refused/changed batch: discard incomplete rank assembly; state withheld total/order

operation readRankedPage(assembly: RankAssembly, position, current interest)
  take next/previous 20 qualified keys from complete ordered rank sequence
  readScopedKnowledge(interest, existing canonical summary page constrained to those keys,
                       same field/match/term/order, expected consistency)
  require exact current ranked ids, stamp, source, grant, request and intent
  join detached linked match group evidence by qualified key
  deliver observed canonical total, unresolved, native omissions, page and actual coverage
~~~

User sees “Reading Opened Document references…”, then “Matching linked wording…” (where applicable), then “Ordering observed Entities…” with observed progress only. No complete result/total/global order until native traversal and partition assembly are settled. With actual native omissions, final rank sequence and count are complete only over observed eligible keys and clearly partial in scope. An unavailable Graph partition or changed stamp cannot establish a global order; show unavailable/changed with Retry rather than nominal complete partial page. Exact local zero is complete only for a complete eligible native observation. Cabinet nonblank Name/Alias use existing canonical paging. Cabinet Linked Text uses the separate saved observation described below when the reader supports it. Blank Cabinet remains idle. Blank Opened Document browses all admitted membership with no 2,000-key refusal, and no claim of linked-text matches. All live canonical fields use finite explicit collective membership demand with bounded physical transport, preserving canonical predicate/order including name/date, independent direction and next/previous. User can cancel/dismiss during acquisition.

Canonical rank projection and consistency are the small additive changes proposed in [Knowledge Algorithmica](../../persistence/knowledge/behaviour.alg.md#demand-scoped-collective-membership-and-projection-ler-i-004-candidate). Every partition has at most 100 explicit IDs: use existing membership query and bound work via key-addressed join/index lookup before sort, no Cabinet-wide scan. Qualification checks actual plan and visited rows. Request bytes scale with at most 100 four-field qualified UUID keys (~15 KB plus envelope); responses rank exact type, nameKey and target of at most 100, plus canonical UTC or unknown in date mode only, variable key lengths charged. Page summary projection at most 20; existing canonical matching form behavior preserved. No full Graph records per member, no N separate single-ID calls. One rank per observed active matching Entity is required to establish global count/order; retain only keys and rank fields until current demand retires, discard partition temporary arrays after merge. Incremental merge of disjoint sorted runs (bounded steps, O(N log batches) comparisons, O(N) current rank state, allow measured temporary arrays). Compare UTF-8 SQLite BINARY bytes including supplementary characters, nullable kind according to legacy direction, known dates before unknown in either direction, stable ascending GUID tie, not JavaScript locale order. Existing canonical query bound to connection and SQL revision for consistency across batches/page actual reads. Changes may cause retry (including independent SQL writes under coarse stamp); native cache remains valid. No automatic infinite retry loop on churn.

Reuse rank assembly if exact matched key set, canonical filter and order agree and current eligibility remains, e.g. Linked Text query changes wording but matches identical Entities. Native matched counts/examples still recompute independently. New query/change cancels its prior request, retains only current assembly; Graph known affected Entity change invalidates membership result, including previously unresolved keys, and clears Linked Text nomination before refresh. Only relevant keys of explicit membership affect current rank notice handling; broad Cabinet searches retain stock family behavior. Coarse SQL consistency can still reject next requested page even after irrelevant change, transparently re-rank on current Retry; no refresh of native observation or independent field cache. Graph Gateway's existing shared coalescing and resolved-field cache serve independently eligible exact resolution consumers, including LER and current authoring confirmation; summary/rank projection has different truth and fields and does not create a general competing field cache.

## Explicit effect and lifecycle

~~~algorithmica
operation beginQuery(query: QueryIntent)
  retire superseded delivery, clear nomination on filter changes
  guard Cabinet blank idle and unavailable saved-reader capability locally
  require exact captured source and actual scoped Graph binding
  for live: acquire or share live membership and optional descriptors/matching
  assemble rank result for explicit current live membership or matches
  deliver only current eligible page after request/source/grant checks
  clear result nomination on all incompatible page, refresh or Retry transitions
  known changed eligibility clears affected nomination

operation nominateCandidate(currentRow)
  require eligible current page and original capture; store exact qualified key
  distinct from navigation highlight; clear older review

operation inspectCandidate(purpose: "details" | "completion")
  use existing exact Graph read with current evidence; check current source/intent at delivery
  show canonical detail and original extent evidence or explicit replacement review

operation linkCapturedTarget(action: "link" | "complete", explicitCurrentConsent)
  require current eligible nominated Entity and original captured native target
  resolve current canonical Entity through existing resolveAuthoringEntity
  recheck source, grant, nomination and intent
  if complete and preferred wording changed: preview again and require fresh consent
  for a search-row nominee: read new singleton rank-only observation at settled SQL stamp
  require same current result, key, source and intent before native effect
  submitNativeOperation(captured owner, captured revision, captured origin, NativeOperation)
  direct preserves original wording; complete is one replaceAndAnnotate receipt
  acknowledge actual changed receipt and eligible focus; retire window
  refusal preserves truthful outcome

operation createAndLink(explicitDraftOrCompleteScopedZero)
  for direct scoped zero: capture settled valid query, source and intent; identify creator
    require same Cabinet; read new empty rank-only observation at settled stamp if present
    require same settlement, eligible source and intention before submission
  use existing scoped creator and immutable operation identity/recovery
  actual canonical creation independently committed, refused or unconfirmed
  link only if current eligible captured target, else created-only outcome
  recover original attributed operation, no duplicate
~~~

Invocation, source adjustment, following and independent query preserve I-002 target semantics and native preview. Stock Scry source `requireSource` captures lease/epoch/revision/pane; owner revision withdrawal, Cabinet/lease/instrument close and lost grant cancel all work, close native cursor and release retained observations. Keyboard IME, command mode/nomination, explicit Link versus Complete and Link, Create and Link, honest unknown outcome and lawful focus remain as specified. Native history and unlink operate only on the owned reference; Save stays explicit. Fresh invocation observes unsaved changes, while CARDex saved discovery depends on actual verified saved generation and independent derived coverage.

<a id="source-scope-for-proposed-construction"></a>
## Source scope for approved construction

All local paths are in `metamorphosis/chrysalis-i/` unless explicitly qualified. Scope is additive and exact under Human Approval II at 93ea9d541ed3bb01cca0e946cc9dbf77c4de97bf. Actual source correspondence and qualification at the tested revision are documented in the implementation review.

| Owner / current source | Proposed responsibility |
| --- | --- |
| `sdk/standoff.ts`, `core/standoff.ts`, `core/document.ts`, `application/resource-contracts.mts`, `application/lease.mts` | Two additive bounded read methods, exact iterator/lease/revision guard, cardinality inspection. Existing bulk contracts and mutation upkeep preserved. |
| `mutable/providers/flint-context-menu.mts`, `scry-source.mts`, proposed `scry-link-text.mts`, `scry-workstation.mts`, `mutable/style.css` if needed | Demand ownership, scoped caches, explicit linked-wording groups, continuation status, current query/nomination and existing effect/focus paths. `scry-context.mts` only if existing lifecycle needs narrow integration. |
| `mutable/document-gateway.mts` | Reuse existing qualified-header rules in live demand; retain existing membership bulk caller contract for other callers. |
| `mutable/knowledge-contracts.mts`, `mutable/graph-gateway.mjs`, `host/cabinet-knowledge.mjs`, `src/knowledge-sqlite/cardex-query.mjs` | Add optional exact partition rank projection and expected consistency for current canonical read; scope coalesced exact member invalidation; retain other current Graph requests. No schema, provider or persistent store addition. |
| Existing LER `mutable/ler.mjs`, `extensions/edition-mentions.mjs`, `mutable/entity-observations.mjs`, `mutable/persistent-knowledge.mjs` | Existing collective resolve and shared field cache already satisfy that demand. Keep existing independent projection contract and exact authoring resolution. No new global cache or broad retrospective rewrite. |
| Existing focused/native/Graph/browser tests per amended plan | Later explicit qualification scope only. |

Actual exact wording retention is keyed by qualified Block/scalar range within one owner revision; independent coincident Property/Segment counts remain intact. Whole-range temporaries are serialized across query supersession and detail reads.

No new per-author-keystroke acquisition, layout recalculation, serialisation, file scan, implicit Save or Graph mutation. Work counters and source correspondence in the [final review](../../../verification/ler-recovery-i/final-design-review.md) and [amended plan](../../../verification/ler-recovery-i/final-qualification-plan.md).

## Refinement A Integration I · approved and materialised Algorithmica delta

See the [source-grounded algorithms and timeline](../../../verification/elw-refinement-a-integration-i/design-review.md#algorithmica-and-ownership-walkthrough) for the approved pathways, materialised in the accepted implementation. Extend QueryIntent with effective sort (name, created, existing type capability) and independent direction, carry SQL stamp to settled observation, bind reuse/continuation to both options and clear nomination on changed intent. Date rank projects only canonical insertion UTC or unknown; merge ordered exact-member runs using unknown-last in both directions and ascending GUID ties. Summary acquisition follows exact global visible keys. On explicit effect, exact canonical identity read then one bounded singleton rank check at captured stamp, followed by synchronous native source/intent recheck. Complete zero direct creation checks an empty exact member observation at the settled stamp, or obtains a stamp if native empty membership required no Graph read, and uses the existing immutable recovery operation. Preserve native demand/cancellation, normalization and receipt owners.

Keyboard routing uses the active focus owner within the ELW. From query focus, arrow navigation retains query focus; from a candidate button, arrows advance focus and nominate the adjacent eligible row in the current page. Enter in the query or on the nominated row invokes the explicit ordinary Link; another focused row receives nomination only. Pointer filter selection or radio Enter hands focus back to the query, while native radio arrows remain within the filter. Navigation touches at most the current displayed page and issues no additional Knowledge read.

## Cabinet Linked Text I · approved saved observation

See [approved candidate Algorithmica](../../../verification/cabinet-linked-text-i/behaviour.alg.md) with [Human Approval II and recovery disposition](../../../verification/cabinet-linked-text-i/approval-ii.smp). Current `SavedLinkedDemand` owns the predicate, independent saved stamp, finite grouped addresses and compatible `ScryRankAssembly`. It releases the scope interest on retirement. A native notice invalidates the current observation, nomination and active acquisition while retaining the eligible scope interest for background derivative establishment. For a committed edited saved query, immediately retire old settlement, coalesce valid input and start a new demand. An explicit filter or Retry starts immediately. Query during composition remains idle. Canonical membership is constrained to the matching qualified targets. An empty membership acquires an explicit empty rank stamp at settlement. For visible canonical members materialise bounded original saved examples at the same native stamp. Reuse group membership on compatible order/page while the exact saved stamp is current. Before effects, after canonical singleton/empty observation check, perform the current saved stamp check and independently reverify the invoking source and gesture. Changed or unavailable evidence retires settlement and requires Retry. Do not confer creation authority on partial, unresolved or unknown zero. For long saved examples, exact scalar continuation is available in Details.

The actual implementation entry is `scry-workstation.mts`, `scry-saved-linked-text.mts`, and the optional reader capability in `knowledge-contracts.mts` and `persistent-knowledge.mjs`. Saved result counts distinguish active Entity count and matching active extent count. Current implementation values (128 physical candidate rows, 2048 entries/window, 128 groups/window, 160 scalar preview, 4096 scalar explicit disclosure and 120 ms committed query coalescence) are tuning parameters within bounded-work contracts.

[Find Entity](../../../chrysalis-i/mutable/providers/scry-workstation.mts) sends Name and Alias through [canonicalScryQuery](../../../chrysalis-i/mutable/providers/scry-link-text.mts). For Cabinet Linked Text, [SavedLinkedDemand.match](../../../chrysalis-i/mutable/providers/scry-saved-linked-text.mts) first gathers qualified targets from saved wording. Both reach the [same Cabinet reader](../../persistence/knowledge/behaviour.alg.md#shared-cabinet-entity-search). A successful wording match can still fail at canonical admission. Surface that failure as unavailable and withhold zero-result actions. See the [focused regression](../../../verification/elw-cabinet-search-fix/review.md).

## Refinement B · constructed presentation and pointer consent

[Workstation](../../../chrysalis-i/mutable/providers/scry-workstation.mts) reconciles field availability before initial or scope-change query. The search and consent algorithms above remain the actual owner routes. The Word/Character radio value directly supplies the existing source.adjust motion: end next/previous, start previous/next. Reset restores following and searches only on changed wording. The unit switch has no query effect.

For each delivered qualified record, render name, nonempty description and one compact line of distinct displayed bounded example wording. Keep the example records and counts untouched. Details uses the current page record's matched forms and date alongside the existing checked exact record and linked extent evidence. CSS caps each row child to one visual line at normal and compact fits. On an eligible row click, verify mounted row identity against the current settled page position, then nominate and remember the resulting local intent. On native double-click, verify that row still belongs to the same page and current intent, that chosen identity matches and Link is eligible. Invoke the existing Link control, which reserves busy before current exact/canonical and saved observation checks. Refusal and successful native receipt use existing handling. A detached row, superseded intent or repeated busy gesture does not authorise another effect. A different current row can still withdraw pending consent by changing nomination. Row event handlers expire with the row; they need no session-owned listener retention. No additional retrieval or persistence. See [purpose-first design](../../../verification/elw-refinement-b/design-review.md).

## Scry IV · Reviewed Mentions I · IMP-I-019

Follow the [approved caller timeline](../../../verification/scry-phase-iv-reviewed-mentions/design.md) and [source reconciliation](../../../verification/scry-phase-iv-reviewed-mentions/qualification.md). Flint borrows Edition’s ordered ownership walk and reads exact TextBlocks on demand. Each capture pins identity, revision, scope and scalar intervals. Search exclusions are application policy. One active preview borrows existing geometry. An unmounted result gets an excerpt without hoisting.

Scry retains compact keys across pages, with 20 additional rows per page and no fixed result ceiling. Confirmation checks the chosen Entity and current observation through confirmScryMention, then Flint checks selected ranges by Block. The leased createRangeProperties guards one prepared semantic plan, all participant grants and request lifetime. Handle order conveys placement correspondence only. The writer has no nominee or search policy.

<a id="shared-duplicate-policy--documentary-handback-only"></a>
## Shared duplicate policy

[Spatial Scry I](../../../verification/folio-c-native-spatial-semantics/spatial-scry-review.md) implements this policy for direct Folio Link in [requireDirectLink](../../../chrysalis-i/mutable/providers/folio-link.mjs). [II](../../../verification/folio-c-native-spatial-semantics/spatial-scry-ii-review.md) applies the same whole-extent comparison to reviewed Folio hits. Flint reviewed exclusions remain unchanged. The shared workstation exposes the choice for this spatial entry only.

[Human direction](../../../verification/document-instantiation-ii/commission.smp#Folio-Handback) governs this staged Scry authoring policy. Current reviewed Link exclusions above remain an implementation observation. This policy imposes no model uniqueness constraint.

~~~algorithmica
on direct or reviewed Link in the designated editor
  require ordinary native eligibility and current nominee, extent and consent
  if Do not duplicate Links is enabled                // candidate, initially checked per invocation
    compare qualified Entity and entire native extent at current revision
    unresolved comparison → disclose uncertainty and withhold this candidate
    identical Entity and identical whole extent → skip and explain
  otherwise omit duplicate classification, permit intentional duplicates
  partial intersection or different Entity at identical extent → no overlap veto
  show exact eligible checked count and separate exclusions before confirmation
  freeze checked member identities, nominee, revision and policy
  recheck at admission, refuse any changed set even at the same count
  submit one native action for the confirmed nonempty set, independent Properties
~~~

An identical Segment inside a larger Property is insufficient. Apply the same policy across the [staged Folio route](../../../verification/document-instantiation-ii/folio.md).

## Glossary

- [Text gap](../../../ontology/glossary.md#term-text-gap) — scalar boundary from exact Block start in half-open range.
- [Entity](../../../ontology/glossary.md#concept-entity) — qualified canonical Knowledge record.
- [Revision](../../../ontology/glossary.md#term-revision) — exact native owner state or separately admitted Graph consistency.
- [Bounded work](../../../ontology/glossary.md#term-bounded-work) — actual work beneath response, charged by demand and tested with growing scope.
