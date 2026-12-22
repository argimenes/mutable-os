# Entity linking · Algorithmica

Candidate design for IMP-I-004. [Intent](intent.md), [governing contract](contract.md), [presentation](presentation.stx) and [scenarios](scenarios.md). These pseudo-TypeScript structures and named operations describe responsibilities and state transitions; they do not add an SDK or runtime. Current API correspondence and costs follow the algorithms.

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
  order: "name" | "type"
  after?: Cursor
}
type LiveExtent = {
  source: SourceAtRevision
  property: AuthoredHeader["id"]
  segment: AuthoredSegment["id"]
  start: NativeAnchor["gap"]
  end: NativeAnchor["gap"]
  entity: KnowledgeAddress
  wording: string
  normalized: string
}
type LiveCoverage = {
  typesRequested: number
  headerRowsReturned: number
  headersVisited: number
  propertyReads: number
  segmentRowsReturned: number
  requestedScalars: number
  retainedNormalizedUnits: number
  eligibleExtents: number
  unsupported: number
  foreignOrUnqualified: number
  readFailures: number
  truncated: boolean
}
type Observation = {
  sourceRevision: OwnerRevision
  epoch: ResidentEpoch
  cabinet: CabinetIdentity
  activation: CabinetActivation
  lifetime: WindowLifetime
  extents: readonly LiveExtent[]
  coverage: LiveCoverage
}
type MatchGroup = {
  entity: KnowledgeAddress
  count: number                            // actual observed matching extents, not mounted rows
  examples: readonly LiveExtent[]           // first two distinct exact wordings with provenance
}
type Page = {
  observation?: Observation
  request: QueryIntent
  groups?: ReadonlyMap<QualifiedEntityKey, MatchGroup>
  canonical?: KnowledgeObservation
  unresolved: number
  total: number                            // active eligible canonical records in observed membership
  previous?: Cursor
  next?: Cursor
}
type Result =
    { kind: "idle" | "unavailable-mode" | "loading" | "retired"; reason: string }
  | { kind: "refused" | "unavailable"; reason: string }
  | { kind: "settled"; page: Page; coverage: "complete" | "partial" }
~~~

The existing `ScryPassage` carries anchor/head and sorted scalar [start,end) and exact wording. Flint captures the qualified owner/Block, epoch, revision, occurrence and actual source grant in closures. `KnowledgeAddress` is the existing concrete `KnowledgeTarget` (Cabinet UUID, namespace mutable/cabinet-knowledge@1, family entities, Entity GUID). Use the existing qualified key operation, including its existing transitional spelling behavior. Property/Segment live numeric handles are exact within this owner/epoch/revision; they need no persisted-ID conversion for a detached live observation. `LiveCoverage` is local to one acquisition, a cumulative count of actual requested/returned work, not persistent telemetry. `Page.total` is distinct canonical keys, not extents. Omission of a native observation means no linked-wording matching; a canonical page size is 20.

## Observation and filtering

~~~algorithmica
operation observeLiveLinkedText(target: CapturedTarget, interest: KnowledgeReadInterest): Observation | "refused"
  requireSource(target); qualify exact current Cabinet binding, activation and interest
  initialize detached observation and zero counters
  for each existing registered readable Entity-reference type:
    stop with truncated coverage before another type acquisition if header, scalar or normalized budget exhausted and types remain
    requireSource and current interest
    charge type request
    headers = lease.semantics.headers(type)       // entire type-indexed sorted array
    charge returned header rows
    for header in authored order:
      stop with truncated coverage before visiting beyond 2000 total headers
      charge visited header; require header.document equals invoking owner
      qualify header.value using existing qualifyEntityReference with actual legacy binding only
      if foreign/unqualified/nil: charge omission; continue
      charge property request before calling lease.semantics.property(header.id)
      on property read failure: charge read failure; continue if authority still eligible
      property = successfully returned snapshot
      charge all returned segment rows
      if property missing or inconsistent: charge read failure; continue
      if owner variant unsupported, or segment count != 1: charge unsupported; continue
      segment = only segment
      if block-owned and segment.block differs from owner.block: charge read failure; continue
      if point or empty range: charge unsupported; continue
      resolve exact eligible native Text Block via same invoking lease.editor
      if unsupported Block or failed lookup/range validation: charge read failure; continue
      if proposed scalar length plus previous requested scalars exceeds 100000:
        mark truncated; stop observation
      charge requested scalar length before read (including failed attempts)
      wording = editor.readRange(start, end)
      if failed, wrong scalar length, empty or ill-formed: charge read failure; continue
      normalized = wording.normalize("NFKC").toLowerCase()
      if normalized UTF-16 length plus previous retained normalized units exceeds 200000:
        mark truncated; stop observation
      retain exact source, identities, scalar range, qualified Entity, wording and normalized value
      charge retained units and eligible extent; release complete Property snapshot
    release header array before obtaining next type
  requireSource and current activation/interest again
  return detached observation valid only for exact owner, epoch, revision and live demand

operation matchObservedLinkedText(observation: Observation, query: QueryIntent): Map<QualifiedEntityKey, MatchGroup>
  require exact current live observation
  require nonblank well-formed query with no NUL
  key = query.wording.normalize("NFKC").toLowerCase()
  for retained extent in observation:
    test literal includes(key) for Contains, equality for Exact
    on match group by existing entityReferenceKey(extent.entity)
    increment count once per authored Property/Segment
    retain up to two first distinct original wording examples, using references to detached extents
  return groups
~~~

Only distinct registered readable types are traversed; if the same header handle can reappear, the per-observation visited handles deduplicate before counts and extraction. Native document-owned and valid block-owned reference marks are eligible. A receiving Placement's independently owned semantics do not enter this lease. Existing allowed transitional bare IDs require `legacyCabinetBound()` to establish their Cabinet; qualified foreign target, nil/malformed/lexical values and unsupported anchors are omissions. A deleted/missing canonical Entity with valid native reference is counted separately by canonical resolution. An error while obtaining a whole type header inventory gives unavailable/partial with explicit reason if earlier evidence remains; a failed authority/revision check discards the entire observation. Do not guess an extent or read unrelated Block text to fill omissions.

Match uses the same literal NFKC/lowercase key as current `canonicalEntityPage` (SQL LIKE escapes %, _ and backslash; Exact equality). Linked Text uses string inclusion and equality on validated Unicode wording; no trim, word stemming, regex or alias synthesis. Empty string is the only blank mode, including when follow captures no query only if explicitly cleared; whitespace can be actual linked wording. Stock canonical term limit is 1000 UTF-16 units; apply this and reject NUL or malformed query in Linked Text mode. A native range containing NUL can be retained as literal wording and matched by admissible queries, since it is never passed to SQL. Case folding and compatibility normalization follow existing key generation, not locale collation. The proposed 200,000 UTF-16 normalized retention limit additionally bounds case/compatibility expansion after normalizing one range; transient result can exceed it and is discarded.

## Query and effect timeline

~~~algorithmica
operation beginQuery(query: QueryIntent)
  retire previous async request and its delivery
  on a new filter, or Linked Text page navigation/refresh: retire selection/detail/replacement intent
  on change of scope away from live: release live membership and linked observation
  require captured source and actual current instrument lifetime
  if cabinet + linked-text: publish unavailable-mode; return without Knowledge search
  if cabinet + empty: publish idle; return without Knowledge search
  qualify current scoped Knowledge read via existing referenceCabinet
  if live + linked-text + nonempty:
    acquire observeLiveLinkedText once on first explicit demand at this revision
    groups = matchObservedLinkedText(observation, query)
    members = distinct keys in groups
    canonicalTerm = ""; canonicalField = "name"    // existing membership-only page predicate
  else if live:
    acquire existing source.liveMembership once per live scope
    members = existing exact qualified membership; canonicalTerm = query.wording
    if query.wording is empty and members.length > 2000:
      report explicit membership browse limit refusal; no Graph page request; return
    canonicalField = supported field or "name" for blank browse
  else:
    members absent; canonicalTerm = query.wording; canonicalField = query.field
  if members is empty: settle local zero with actual observation coverage, no Graph search
  else:
    result = readScopedKnowledge(interest, canonical Entity page(
      canonicalTerm, canonicalField, query.match, query.order, 20, members, query.after))
    check current query, request identity, source, activation and lifetime before delivery
    join Linked Text evidence to returned exact qualified record keys only
    settle with canonical total and unresolved and actual native coverage
    complete only if no truncation, native omission/read failure or unresolved member
    otherwise report observed total, page and separate omission reasons as partial
  on changed cursor: clear affected nomination and restart first page for current intent
  on current failure: report unavailable or refused, disable nomination/effect
  on retired/superseded work: discard delivery and release detached references

operation nominateCandidate(currentRow)
  require current settled page, current query and eligible captured source
  store explicit qualified selection, distinct from keyboard highlight
  clear older detail or completion intent

operation inspectCandidate(purpose: "details" | "completion")
  exact currently admitted Graph read for nominated key
  require current intent, source, nomination and lifetime at delivery
  show exact canonical identity/details or explicit old wording and canonical replacement preview

operation linkCapturedTarget(action: "link" | "complete", explicitCurrentConsent)
  require current eligible nomination, invocation and exact source
  resolve current canonical Entity through existing exact read
  recheck original target, current consent, query/nomination and scope
  if complete and canonical wording differs from reviewed wording:
    display updated preview; require new consent; return
  request: NativeOperation = existing admitted native qualified reference operation
  submitNativeOperation(captured owner, captured revision, captured origin, request)
  direct preserves exact wording; complete replaces and annotates atomically
  on changed receipt acknowledge native effect and lawful restorable focus; retire window
  on refusal retain truthful outcome; no silent target refresh

operation createAndLink(explicitDraft)
  use current stock narrow creator and immutable operation request
  preserve confirmed, unconfirmed, refused and recovered original outcome independently
  if created and eligible current captured target: link via existing exact target path
  if created and link refused or source retired: retain created-only outcome
  recover only original attributed operation using existing recovery path
~~~

Page navigation and retry reuse the same observation and matched keys for the same filter. Existing Entity commit observations may refresh the current eligible page only; idle or unavailable modes return locally, and Linked Text refresh clears its nomination. Existing independently scoped creator binding and recovery may still obtain the Cabinet identity, without an enumeration request. A query or mode change clears nomination, selection-dependent detail and completion review. Proposed stricter rule for Linked Text pagination/retry clears nomination before the page is superseded, requiring an explicit row nomination in the delivered page. Existing Name/Alias cross-page explicit selection may be kept under its existing exact effect checks and only while current eligible. If a known changed cursor/Graph eligibility invalidates the selection, clear it; a lost/retired result is never actionable. Existing exact Graph read admits canonical active record immediately before native Link; the actual native writer separately rechecks source and lifetime.

Invocation begins with Flint source offer, existing registered contextual open, existing temporary SVG preview and source-aware window fit. Query initially follows captured wording. Explicit input stops follow, and explicit boundary motion moves only the selected target within the same current revision, updates preview, adjusts followed query if enabled. Resume Follow is explicit. Cursor/query focus elsewhere is independent; an owner revision change (even unrelated native edit within that Document), lease/occurrence withdrawal, tab/Cabinet close or source expiry follows current refusal/close/reacquire policy. Actual source admission permits one native history unit and advances only lawful focus bookmark; a fresh invocation sees unsaved changes. Undo/redo or unlink changes owned native references; a fresh observation is needed and canonical record persists. Explicit Save has its own verified generation and independently incomplete saved index outcome. No live observation supplies evidence that a saved generation has been indexed.

## Current correspondence and proposed implementation sites

| Current baseline location | Proposed change and owner |
| --- | --- |
| `mutable/providers/flint-context-menu.mts` selected offer and `requireSource`, `scry-source.mts` | Add one extension-local live-wording observation closure on existing ScrySource, with existing lease, binding, `requireSource` and current lifetime checks. Keep write/preview/restore paths. Rename visible Link to Entity… where existing contextual command is exposed, preserve registered keys. |
| `mutable/providers/scry-context.mts` contextual activation | Existing discovery, permission/activation, window lifetime and withdrawal. No additional registration or broader grant. |
| `mutable/providers/scry-link-text.mts` (proposed extension-local file, historical counterpart at 2b96bd6) | Acquire and filter exact live extents, return detached coverage and groups. Use `entityTypes` and current qualification helpers, independently of `document-gateway.mts:observeLiveEntityMembership`. |
| `mutable/providers/scry-workstation.mts` `mountScryPassagePanel`, `search`, `nominate`, `inspectSelection`, `linkTarget`, draft/recovery | Own field and scope controls, one live demand, current async requests, group join, coverage, explicit actions. Preserve current Name/Alias and creator ports. `mutable/style.css` only where existing constrained layout needs local sizing. |
| `host/cabinet-knowledge.mjs` search and `src/knowledge-sqlite/cardex-query.mjs:canonicalEntityPage` | Reuse existing canonical constrained membership, empty term, strict target qualification, Name/Kind and cursor. Host permits 1–100 rows and consumes explicit member array (no separate member cap in this method); SQL consumes the host-de-duplicated keys, checks active rows, counts unresolved and uses one read transaction. No SQL/schema change expected. |
| `application/lease.mts` and `core/document.ts`, `core/standoff.ts` | Existing grant-checked `headers`, `property`, leased editor `readRange`. Core `listHeadersOfType` visits the indexed type set, filters active owners and sorts all returned headers; `property` materializes/sorts every sibling. No new SDK or Core requested. |
| Native writer and saved-source paths | Existing `writeInkRange` / `lease.semantics.replaceAndAnnotate`, native history, manual Save and saved CARDex path. No new writer, persistent index, or change to independent LER listing. |

All paths except the explicitly qualified SQLite path are under `metamorphosis/chrysalis-i/`. Existing stock `observeLiveEntityMembership` visits headers without extent reads, including previously admitted membership for unsupported ranges. Blank Opened Document is that membership browse, independent of Linked Text matching. The existing path has no consumer header cap or key cap. Proposed transport safeguard for explicit blank live browse: if the detached membership exceeds 2,000 distinct keys, refuse the page with “Opened Document membership exceeds this browse limit” and honest coverage. Preserve stock nonblank Name/Alias/combined membership search without a new cap; its existing unpaged distinct-key transport remains an inherited relevant-source cost. No arbitrarily ordered sampling or broad search. The blank-browse restriction requires approval since stock behavior accepted larger sets.

## Work, residency and review limits

For each acquired type with H indexed headers, initial traversal/filtering is O(H), returned array O(H active), sort O(H log H); the 2,000 visit cap cannot bound either. Each property read for a qualified header materializes S sibling extents and sorts them O(S log S) with O(S) temporary residency before the single-range test. One enormous multi-segment property can therefore exceed the consumer's intended work budget. Already immutable header values are referenced, not JSON-cloned by this SDK path. Track total returned rows and maximum single array/segment count separately from visited work. The proposed explicit-demand limited design accepts the known relevant-owner acquisition cost to avoid broad SDK work. A future measured unacceptable acquisition would require a separately approved scoped paged/type cursor and bounded single-extent inspection; no present API is asserted to provide those limits.

Raw retained wording consumes at most 200,000 UTF-16 units for 100,000 valid scalars; normalized retained text at most 200,000 UTF-16 units. One normalization temporary may exceed the latter, charged separately in later measurement. Iteration and grouping per Instrument query keystroke cost up to the retained extent count and total normalized string length plus literal comparison algorithm cost; no repeat native read, DOM scan, full Document serialization or saved corpus query. Groups and retained examples reference existing detached objects. Linked Text matched unique keys and admitted blank browse keys are at most 2,000. Each qualified key is four fixed fields with two UUIDs, approximately 153 JSON bytes including delimiters, less than 350 KB for 2,000 keys plus request envelope; measure actual UTF-8 bytes and transport behavior later, including each page request. Host sorts and de-duplicates keys and SQLite resolves membership and orders active rows; page delivery 20 rows, counts and unresolved. The existing SQL predicate can perform real Graph query/order work, and the design does not claim a database plan or latency bound. Page cursors are tied to exact query/keys/order/SQL revision; carry no authority beyond that observation.

Only one detached observation per current live scope, one stock membership set if demanded, one current request and one delivered page/group set; release on live scope/source/instrument retirement. Canceled async transport may still finish at authority, but cannot enter or deliver a retired callback. Source read and matching are synchronous, so check pre/post and before each new acquisition; cancellation cannot preempt a synchronous SDK array materialisation. Existing native and Graph state, geometry, Save and unrelated typing remain under their original owners. No new background work, persistent cache, or editor keypress listener. Retire old page and query group references on supersession. Work counters, bound values and UI behavior are proposed, unmeasured in current stock.

## Glossary

- [Text gap](../../../ontology/glossary.md#term-text-gap) — zero-based scalar gap in the exact Block revision, half-open range.
- [Entity](../../../ontology/glossary.md#concept-entity) — qualified Cabinet Knowledge record.
- [Standoff Property](../../../ontology/glossary.md#concept-standoff-property) — native independently authored semantic identity and its segments.
- [Revision](../../../ontology/glossary.md#term-revision) — exact owner image or independent canonical observation.
- [Bounded work](../../../ontology/glossary.md#term-bounded-work) — distinguish consumer budgets from unpaged owning SDK work.
