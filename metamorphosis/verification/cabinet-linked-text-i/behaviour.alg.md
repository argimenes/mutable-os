# Cabinet Linked Text I · candidate Algorithmica

[CLT-I-001](commission.smp) · [Economic refinement](economic-refinement.smp) · [design review](design-review.md) · [Semantex](presentation.stx). Purpose-first proposal for HII. Structure names are candidate operations, not shipped APIs. Preserve the accepted [ELW Algorithmica](../../semanticon/instruments/entity-linking/behaviour.alg.md) and [saved-source Algorithmica](../../semanticon/persistence/saved-source-index/behaviour.alg.md).

## Owner contracts and residency

~~~algorithmica
opaque type SavedObservation            // active native owner + admission epoch + SQL observation guard
opaque type GraphObservation            // independently admitted canonical connection and revision
opaque type CandidateCursor             // exclusive physical key; bound to observation, key and match mode
opaque type SavedGeneration             // actual file receipt token of one source binding

type SavedExtentAddress = {
  scope: NativeCabinetBindingScope      // native persisted binding qualifier, distinct from Knowledge Cabinet ID
  owner: DocumentIdentity               // persistent envelope owner
  root: BlockIdentity                   // recorded root, may have distinct historical ID
  binding: CabinetRelativeName           // exact verified physical source name
  generation: SavedGeneration
  title?: string                        // current saved source title, display bound on delivery
  block: BlockIdentity                  // within owner
  property: PropertyIdentity            // within owner
  segment: SegmentIdentity              // from exact original native Property
  start: ScalarGap                      // from saved Block beginning, inclusive
  end: ScalarGap                        // from same Block beginning, exclusive, strictly greater
}
type SavedMatchAddress = {
  owner: DocumentIdentity               // exact native owner within observation scope
  property: PropertyIdentity            // within owner, one admitted extent
  generation: SavedGeneration           // matching head token at observed discovery
}
type SavedEvidence = {
  extent: SavedExtentAddress
  target: QualifiedEntityKey            // exact canonical family and Cabinet identity
  wordingPreview: string                // original scalar slice, up to 160
  clipped: boolean                      // extent longer than displayed slice
}
type SavedCoverage = {
  state: "complete" | "partial" | "unavailable" | "changed"
  nativeEstablished: boolean           // existing managed Cabinet establishment
  observedHeads: number                // heads examined in the current finite coverage pass
  withheldHeads: number                // known gap/profile unavailable heads, not complete corpus count
  omittedReferences: number            // exact classified unsupported native reference Properties in admitted heads
  unknownLocations: number             // existing owner-reported known unknown pending locations, may be lower bound
  moreUnknown: boolean                 // global uncertainty or incomplete establishment
}
type SavedGroup = {
  target: QualifiedEntityKey
  observedCount: number                 // actual matching admitted authored extents for this target
  examples: readonly SavedMatchAddress[] // two deterministic deferred exact reads before visible evidence
}
type SavedWindow = {
  observation: SavedObservation
  coverage: SavedCoverage
  groups: readonly SavedGroup[]         // at most 128 distinct keys in a physical response
  visited: number                      // candidate entries physically processed, at most 2048 per call
  next?: CandidateCursor
}
type SavedSettlement = {
  native: SavedObservation
  graph: GraphObservation
  intent: QueryIdentity
  coverage: SavedCoverage
  groups: Map<QualifiedEntityKey,SavedGroup> // current Instrument demand, not a corpus index
  ranks: ScryRankAssembly
  activeExtentCount: number            // counts only active qualified canonical target's matched extents
  activeEntityCount: number            // canonical active keys, independent of extent count
  unresolved: number                   // qualified candidate targets absent or retired in Graph
}
~~~

| State | Owner, lifetime and bound |
| --- | --- |
| Native bytes and exact binding/generation | Folder provider and acknowledged native checkpoint. Persistent authored authority. The saved discovery projection has no write authority. |
| Native head, Property, Block and Text pages | Existing Cabinet foundation, persistent derived source; exact head and rows coherently published in one transaction. Existing aliases, independent Graph enrichment and Audit stay under Graph authority. |
| Linked key and coverage | One row per eligible Property, exact normalized full wording, inherited head generation. Versioned per-owner coverage fields. Growth follows admitted extent lengths; FK cascade retirement, rebuildable. No persistent historical edition or extra original wording. |
| Pending state | Existing native owner maps and accounting (32 retained pending plus installs, private intents and existing retry). Admission version and a single coverage summary per current native observation, discarded on change/close. |
| Read-only preparation | Existing scheduler one running and one waiting job. A derivative-only job borrows existing read-only worker with one owner identity and exact expected head, no captured native image. Release result when refused/superseded. Save jobs get precedence on next offer. No separate persisted queue. |
| Transient query | Instrument instance and current intent, grouped counters and 2 exact descriptors per target, primitive canonical ranks. One saved observation retained for current same-query paging/order, released when incompatible scope/field/query/stamp or window retires. No retained all-extent address array. |
| Physical page / example | Native owner processes 128 candidate rows, up to 2048 entries/128 distinct grouped keys per response. One bounded preview slice of at most 160 scalars per example (two per visible Entity, 20 summaries). Long full wording is requested in explicit bounded exact intervals; independent cancellation. |
| Observation invalidation | Owner's volatile monotone counter within continuous activation. Stamp incorporates current SQL consistency guard, even if coarse due to physical shared store. Current delivered native stamp and canonical Graph stamp remain semantically independent. Saved notice sends only current root/version through existing transport, scoped interest and no background result regeneration. |

## Generation-qualified derivative publication

~~~algorithmica
operation prepareLinkedKeysForAcceptedNativeDelta(image, previousOwner, basePlan)
  // Worker is already comparing this owner. Reuse verified Block scalar lengths,
  // text fingerprints and exact projected Property headers from preparation.
  require admitted verified native image and exact owner/binding/token
  for each current Entity-reference Property in this owner:
    classify as admitted iff exact local qualified Entity value, supported native
      scalar TextBlock, exactly one nonempty range and valid gaps, source identity
    classify every other such Property as an omission (once per Property)
    if admitted and (new key or normalization profile missing or range changed or TextBlock text changed):
      collect exact source scalars from image within [start,end)
      key = fullWording.normalize("NFKC").toLowerCase()
      compare against previous stored key for this owner/Property
      emit insert or update only if changed; emit removal for prior ineligible/absent key
    otherwise reuse previous key for same admitted range and unchanged text
  return bounded-to-owner plan, linked profile and omission count

operation commitNativeAndLinkedDelta(plan, currentAttempt)
  enter existing foundation owner transaction and current attempt check
  compare current head to prepared previous head and verify source binding
  upsert native head and base delta; retire deleted Property keys by cascade
  apply planned linked key changes, set complete linked profile and omissions
  guard current attempt and commit all rows at one boundary
  // Existing pending/installation fence continues until matching cleanup succeeds.
  // If preparation or transaction fails, file acknowledgement survives.

operation prepareMissingLinkedOwner(expectedHead)
  admit same verified owner generation, no known pending/global fence
  read-only worker uses existing pinned persisted NativeStandoffProperty/NativeBlock
    and scalar intervals from NativeTextPage (no source file acquisition)
  compute complete eligible keys and omission count for this one owner
  release on cancelled, superseded or unknown generation
  return exact expected head and derivative-only delta

operation commitMissingLinkedOwner(plan)
  // Existing base commit returns early for same generation/profile. Add narrow
  // derivative-only private commit path through the SAME foundation reservation.
  verify actual active scope, expected head and native admission again
  if head already has complete current linked profile, no-op
  atomically apply this owner's only missing/obsolete keys and coverage, head token unchanged
  notify native observation version; release preparation

operation offerBackfillOnSavedLinkedDemand()
  on first eligible demand after migration, schedule next owner lacking linked profile
  keyset over current heads, bounded pages, one admitted owner job at a time
  do not displace an available native Save/recovery job from existing scheduler
  on failure leave separate linked profile incomplete; ordinary existing base readers continue
  stop when complete, current demand retired, or unavailable; explicit Retry resumes
~~~

Owner comparison includes obsolete/admitted transitions, including changed target without wording change, removed marked content and same gaps with changed text. A native owner head at current base profile with null linked profile supplies no saved linked match; its existing addressed Block/CARDex reads remain eligible. The derivative-only backfill's private read-only worker request carries only expected owner/head/binding and no SQL strings. The internal client/worker `prepareNativeDelta` protocol gains a narrowly typed sibling for this operation and the shared scheduler borrows and releases the same worker. Commit uses the private Cabinet adapter and foundation writer/backup guard. Do not modify the existing head token or introduce a second writer. Keep the native image/normalizer work in the worker. The probe performs extraction from persisted pages and measures this path conservatively; live publication can avoid those copies by using the worker's captured image and its scalar data.

## Native read and scope admission

~~~algorithmica
operation observeSavedLinkedScope(reader, interest)
  require pinned existing Application reader grant, active Cabinet/root, saved source scope
  require current native admission; derive native blockBindingScope from pinned route and validate Graph Cabinet independently; if unknown global pending or unavailable intent, withhold all
  capture owner activation, current admission epoch and SQL consistency guard
  if current observation coverage summary missing:
    enumerate finite current NativeStandoffSource heads in 128-head keyset pages
    check observation/interest before and after each page; yield between pages
    account explicitly for missing linked/native profile, known pending owners, omissions,
      native corpus establishment and unknown coverage (including no matches)
    settle summary only when finite scan reached end at same stamp
  return stamp and measured summary

operation readSavedLinkedWindow(intent, observation, cursor?, interest)
  require exact valid Cabinet Linked Text intent (nonblank, well-formed, within stock query limit)
  verify observation and cursor scope/mode/key/signature; query key = NFKC then lowercase
  start after exact physical (document, property) cursor, group map empty
  until 2048 physically processed entries or next new group would exceed 128 groups:
    fetch next 128 physical candidate rows (bounded also by remaining window entries)
    if exact: equality predicate on BINARY index, address keyset after cursor
    if contains: address keyset on primary key with instr(key,query) AS matched
    in same read snapshot join current head and Property; verify base and linked profile,
      current head ownership/binding/generation, absence of owner-known gap, exact local target
    for each consumed row, advance cursor after processing (including withheld/no-match rows)
    if admitted and matched: increment group count; retain first two distinct deterministic
       native addresses (owner,Property,generation) with full source provenance resolved before visible evidence
    if cap would be exceeded, stop before consuming that row; next window resumes it
    verify observation/interest, yield before next physical read
    if no further candidates: finish
  return bounded groups and continuation iff finite physical traversal not exhausted
  if any changed observation, return changed with no incoming old group settlement

operation readSavedLinkedExample(observation, intent, target, matchingAddress, interval, interest)
  current grant, scope and observation required
  verify supplied matching address and generation via current head + Property + exact derived key predicate + qualified target
  verify exact Segment identity and native scalar bounds, source title/binding
  fetch persisted scalar pages needed for preview or explicitly requested bounded interval within extent
  return original text with full SavedExtentAddress, clipping, and next exact interval if requested
  failure to verify extent or text withdraws result as unavailable/changed, not a settled complete claim

operation checkSavedLinkedObservation(observation, interest)
  require actual current grant and owner, current activation and epoch
  check current SQL guard under same store reservation
  return same observation and summary state if current; else changed/unavailable
~~~

Use exact Property access to preserve original Segment identity (wire-schema projector already exists); no assumption that `startGap` or array ordinal supplies identity. Missing/ambiguous binding, unsupported range, profile-17 head, foreign target, unknown generation or known untracked global gap provide counted/qualified partial or unavailable coverage as owner knowledge allows. Unresolved canonical entities are counted separately. Coverage is determined independently of candidate matches; `(wordingKey, document, property)` physical ordering is an index arrangement only. For opaque cursor format reuse current request-bound cursor discipline; it is a continuation, not a capability grant. Cursor expiry must never authorize a skipped prefix as a complete new result. Client settles only its own continuous chain from first page through exhaustion at one stamp. No materialized SQL-wide read transaction over multiple async yields. The native binding scope, root activation ticket, Document root identity and canonical Graph Cabinet identifier are distinct; resolve the first from the admitted server route. The transient group address is a deferred exact lookup and never presented as evidence until the full SavedExtentAddress and original wording have been admitted. The subsequent exact disclosure carries all source identity fields.

The owner check/epoch transition is synchronous with known admission state changes (install start/finish, pending or unknown flag, establishment publication, cleanup, withdrawal). Native SQL publication changes the existing connection guard. Distinct saved-observation notices are best-effort presentation invalidations, conveyed on existing stream with current root and version and restricted to active read interest. The Graph notice consumer continues handling canonical commits only. No refresh or broad scan on event; verify current stamp at later action even if notice lost. Version changes invalidate cached coverage and current groups. When a distinct Graph mutation changes a coarse shared SQL guard, conservatively reject later native read and Retry. Coverage complete can only be asserted for existing established eligible scope, current linked profile and zero omitted/unavailable/unknown heads; this does not imply global name uniqueness. The [total loss of tracking disposition](design-review.md#material-issue-for-human-approval-ii--total-loss-of-tracking) remains a specific design decision.

## Instrument journey and consent

~~~algorithmica
operation beginCabinetLinkedQuery(intent)
  immediately clear prior incompatible result, nomination, detail and pending action
  cancel old acquisition; preserve independent captured Selected Text
  coalesce committed free-text query input for initial proposed 120ms; explicit modes and Retry immediate
  admit invoking source and Cabinet reader, observeSavedLinkedScope
  if unavailable: expose reason and Retry, no settled result or shortcut
  loop complete current intent's cursor chain:
    readSavedLinkedWindow and check current source, scope, intent and observation
    merge groups by exact qualified target; sum occurrence counts,
      deterministically retain two addresses (no whole match inventory)
  establish complete scan at unchanged observation; partial scope can still settle positive
  assemble existing canonical rank partitions (100 keys), empty lexical canonical predicate
  if no member keys, explicitly obtain empty rank-only canonical stamp at settlement
  resolve active ranks and independent unresolved count
  compute active extent count from active groups, active distinct Entity count from ranks
  request visible canonical summary page (at most 20) at same Graph stamp
  for visible keys read up to two exact preview addresses at same saved observation
  check native and Graph/current intent delivery before settle
  present truthful complete/partial counts with saved scope and current source labels

operation changeOrderOrPage(intent, settled)
  require same saved search predicate, exact native stamp and current source
  reuse grouped current evidence; if order changed reassemble canonical ranks
  check Graph consistency and saved observation on page/visible evidence
  retire nomination as existing paging/order semantics require

operation onSavedObservationChanged(root, version)
  if affected current saved-read interest: abort acquisition, withdraw settlement, details, nomination
  expose “Saved Linked Text changed · Retry search”; preserve captured destination if still eligible

operation consentToLinkOrComplete(settled, chosen, explicitGesture)
  use existing exact resolve/preview/current source admission
  independently verify canonical singleton rank stamp and chosen identity via existing consent path
  perform fresh native check of same saved observation (complete or valid partial)
  recheck gesture, captured native source and nomination after each await
  submit actual native operation only at existing exact source writer boundary

operation consentToScopedZeroCreate(settled, explicitGesture)
  require eligible current complete native observation, traversal exhausted, no unresolved canonical keys,
    active Entity count zero, existing valid trimmed unchanged raw proposed name
  after creator identification check empty canonical rank stamp and current native observation anew
  recheck source, intent, creator and independent receipt state
  use existing explicit creation and same-operation recovery

operation retireSavedLinkedDemand()
  cancel query, rank, details, preview, notice interest and coalescence timer
  release current saved group/rank state; do not cancel unrelated authorised native Save publication
~~~

The known positive is nominatable with partial coverage if its exact source and target remain current. The dual stamps are fresh independently; they confer no write permission. In the interval between independent checks and the exact writer, retain existing live-source/effect guards and respond to known invalidation. There is no cross-owner atomic transaction, and no guarantee of global preferred-name uniqueness. Explicit independent details creation remains its own consent operation. Discriminating cases and expected refusals are specified in [qualification-plan.md](qualification-plan.md).

## Glossary

- [Text gap](../../ontology/glossary.md#term-text-gap) — Block-local scalar origin for saved half-open interval, independent of source's live graphemes or UI offsets.
- [Identity qualification](../../ontology/glossary.md#term-identity-qualification) — a target or constituent within its exact owner/scope.
- [Token](../../ontology/glossary.md#term-token) — saved file generation; current admission observation is a separate temporary guard.
- [Bounded work](../../ontology/glossary.md#term-bounded-work) — entries, bytes, allocations and delivery demand; finite total may exceed physical page limits.
