# Algorithmica I · Document Caching and Semantic Prefetch I

**Supplemental design review · ALGORITHMICA-I-001 · 17 December 2026.** Human Approval I stands for the confirmed caching requirements. This commission authorizes a documentary comparison and document checks. Human Approval II, runtime qualification and acceptance remain separate decisions. Source below is pinned to consolidated main `bfcbe46672d630c101e170a28563511725c6e689`. The prospective comparator is the resumed design at `0b5a9872db1a98f84678a5d0d7b41f182fd63040`, its direct documentary child. The original design and observations remain historical at `a3a2f6c935e5a162b9c242d6070523d6b12a5a8c`. [Confirmed interpretation](commission.smp) · [Resumption authority](../semantica-flow-consolidation-i/commission.smp#ResumeCachingDesign) · [Resumed design](resumed-design.md) · [Pending review](resumed-review.smp) · [Historical design](design.md) · [Historical observations](baseline.md)

Reuse serves independently admitted callers. The live writer supplies authorized leases. Closed saved wire supplies one exact generation under current binding proof and admission. Authored references, indexed saved membership and Graph-owned Entity fields or incidence have independent proofs. Workspace hints record actual use under one acknowledged Workspace. Manual Save preserves the captured authorized file outcome. Optional work uses spare capacity and may be skipped. [Qualified ownership](../../ontology/domain-foundations.md#owner-qualified-identity--15-december-2026) · [Two sovereign domains](../../ontology/domain-foundations.md#3-two-sovereign-domains) · [Local persistence](../../constitution/principles.md#primacy-of-local-persistence)

Step labels are local review anchors. Named procedures are semantic references. Source links identify actual operations. **Source-established** identifies baseline dependencies. **Observed** refers to existing witnesses at their tested revisions. **Proposed** names pending choreography. Inferences, uncertainties and illustrative counterexamples appear in the dispositions. A semantic prerequisite, current await, dispatch permission and physically independent execution each need their own evidence. [Representation Flow](../../ontology/representation-flow.md#operation-contract) · [Temporal Flow](../../ontology/temporal-flow.md#evidence-and-reliability) · [Semantic Delta Review](../../constitution/semantica.md#semantic-delta-review)

## A · Document acquisition and exact saved wire

**AS-IS · source-established, accepted.** A resource caller receives its own lease. The Resolver owns the pending slot and live writer.

```text
procedure AcquireDocument(route or filename offer, caller)
  [A1] Reserve the caller's route before I/O and enter the Resolver filename slot.
  [A2] Join an eligible pending acquisition. For a new offer to a live writer,
       a checked metadata match can establish residency eligibility against the
       current acknowledgement. Exact fallback checks owner, root and token.
       A known eligible route follows its own ordinary authority.
  [A3] On a cold native miss, Node reads one direct stable file and digests it.
       Recheck the route, admit the profile/providers, offer the same admitted
       image to the managed index, and return exact wire with binding proof.
  [A4] Browser admission checks the wire and competing owner, derives fidelity
       and reconstructs one fresh writer.
  [A5] Recheck caller, slot and any fresh-offer proof. Issue independent lease
       or release this caller's pin on failure.
  [A6] Save captures bytes/checkpoint and pins the queued conditional write.
       Confirmed receipt acknowledges the capture. Final pin release removes
       both slot addresses and disposes the runtime and wire.
```

**A1–A5** share acquisition and preserve the resident proof. A metadata match performs zero full native reads, body transfers, parses or reconstructions. A changed exact fallback preserves the existing writer and dirty work. **A3–A6** cross host/browser representation boundaries. Admitted records are State I and the fresh writer is State II. A Save receipt proves its capture and supplies no metadata observation. A last client can close while a Save or reader still holds a pin. [Shared acquisition](../../semantica/revisions/resident-gateways-symbiosis-i.xml#DocumentGatewaySharedAcquisition) · [Accepted Loading](../native-document-loading-i/acceptance.md) · [Representation Flow overlay](../../atlas/representation-flow/examples.md#accepted-native-loading-overlay) · [Reservation](../../chrysalis-i/mutable/resources.mts#L210) · [Resolver and Save capture](../../chrysalis-i/application/resolver.mts#L223) · [Offer and rechecks](../../chrysalis-i/application/resolver.mts#L333) · [Final pin](../../chrysalis-i/application/resolver.mts#L197) · [Host admission](../../chrysalis-i/mutable/cabinet-service.mjs#L112) · [Checked file](../../chrysalis-i/host/cabinet-files.mjs#L57)

**TO-BE · proposed addition.** One immutable wire string per entry comes from paid admission or acknowledged Save capture. The activation owns the map. Its native binding scope and qualified Document owner key retain expected root, verified relative binding, profile policy and capture generation.

```text
  [A1–A2] Preserve reservation, pending join and resident checks above.
  [A3] On an eligible miss after final writer pin retirement, offer the cached
       content token. Explicit fresh open bypasses the offer. Node still performs
       one checked full read/digest and current profile/provider admission.
       Exact match returns proof without body. Mismatch returns the current body
       in the same request; unsupported optimization uses ordinary acquisition.
       Preserve missing, protected, ambiguous and independently granted portable paths.
  [A4] With proof only, recheck activation, binding, owner/root, policy, token
       and entry capture generation. If the string or its eligibility vanished,
       use one ordinary checked fetch under the same still-current pending slot.
       Retired authority cancels delivery. A full reply or eligible exact string
       goes through the ordinary independent browser admission.
  [A5] Recheck after fallback, reconstruct once with a fresh epoch and issue leases.
  [A6] Offer only the exact confirmed capture in write order. Receipt for A
       may offer A while dirty B remains dirty. Discarded B supplies no entry.
       Conflict/uncertainty suppresses the entry until exact reopen or accepted
       reconciliation. Retirement revokes eligibility; charge borrows until settlement.
```

**A3–A6 · proposed costs and accepted persistence.** Proposed limits are 16 entries, 16 MiB estimated total, 2 MiB per entry, charging three times UTF-16 code-unit length plus fixed charge. Under pressure skip or evict the least recently demanded unborrowed entry. A hit avoids wire transfer and its envelope. The exact host work and fresh browser work remain. A vanished proof-only entry may cost the proof read plus one checked full fetch. Decline Save As or Adoption offers that require extra I/O or transfer. [Resumed A](resumed-design.md#slice-a--recent-clean-wire-after-final-close) · [Representation costs](../../ontology/representation-flow.md#cost-order-and-review-prompts) · [Index independence](../../semantica/revisions/native-index-persistence-i.xml#NativeFileOperationsIndependentOfIndex) · [Richer representations DW-040](../../semantica/deferred.md#dw-040-cached-representations) · [Derivation reuse DW-043](../../semantica/deferred.md#dw-043-derivation-representation)

## B · Graph acquisition and eligible Entity fields

**AS-IS · source-established.** Browser Graph Gateway owns transient cohorts and SQLite owns canonical records.

```text
procedure ReadGraph(request, role and caller interest)
  [B1] Pin the caller role, activation and lifetime. The ordinary retrieval path
       obtains the role's host ticket lazily. Qualify references with the Graph
       Cabinet and collect distinct local IDs.
  [B2] Join unsettled work under root/interval/role and exact resolve arguments,
       or by local identity within the reference cohort.
  [B3] Dispatch bounded misses through loopback to Node under current root/ticket.
       SQLite synchronously reads Entity rows and aliases for present rows.
  [B4] A current accepted increasing commit notice invalidates matching reads
       and assemblies before downstream observers. Cancellation releases one
       interest, and last interest retires work. Stream loss ends the capability.
  [B5] Detach results for live callers. Assemble references in input order with
       resolved, missing, retired, unqualified or unavailable outcomes.
       Settled shared work is released.
```

**B1–B5 · accepted coalescence and coherence.** Physical reference batches cap at 100. Exact composite inspections use their own reads and their affected pending results can retire before delivery. [Read coalescence and cache coherence](../../semantica/revisions/resident-gateways-symbiosis-i.xml#GatewayKnowledgeReadCoalescence) · [Graph generation coherence](../../semantica/revisions/emergence-iii-b.xml#GraphGenerationScopedReadCoherence) · [Cohort and invalidation](../../chrysalis-i/mutable/graph-gateway.mjs#L53) · [Shared interest and assembly](../../chrysalis-i/mutable/shared-knowledge-reads.mjs#L6) · [Notice then observers](../../chrysalis-i/mutable/persistent-knowledge.mjs#L25) · [Host references](../../chrysalis-i/mutable/cabinet-service.mjs#L345) · [Entity and alias SQL](../../../src/knowledge-sqlite/entities.mjs#L18) · [Stream loss](../../chrysalis-i/mutable/transport.mjs#L27)

**TO-BE · proposed choreography.** The map belongs to one uninterrupted Knowledge activation. Each key uses Graph Cabinet GUID, Entity family and normalized Entity GUID. Field coverage preserves the difference between a field that is present and a field that was never observed. Each detached entry records observed fields, admissible policy, row revision and observation time. The parameters below also serve C1. This is a semantic procedure and leaves production code ownership open.

```text
procedure AcquireEntityFields(targets and fields, caller interest, read policy)
  [B1] Require current role/reader interest, activation, ticket eligibility
       and qualified targets. Recheck after admission waits.
  [B2] Take only eligible settled fields whose coverage, policy, revision and
       age meet this demand. For gaps join compatible role-scoped work or use B3.
  [B3] Retrieve missing fields via existing bounded authoritative reads. Exact
       composite reads still prove their own incidence, direction and completeness.
       An endpoint field can contribute only with the same observation's actual
       Entity row revision, if that enrichment is approved.
  [B4] Evict affected fields and invalidate matching joins/assemblies before
       downstream commit observers. Drop the map on connection or activation loss.
       After any wait, recheck role, request, activation, notices and field revision,
       including fields accepted before waiting for another field.
  [B5] Merge present compatible equal-revision fields. Same-field disagreement
       goes to authoritative demand. A newer revision replaces the old mask and
       older observations cannot overwrite it. Return ordered eligible fields or
       honest partial/typed outcomes. Retain only bounded eligible positives.
```

**B1–B5 · proposed retention under accepted coherence.** Canonical Entity resolve supplies the row revision. Exact Claim/Relationship endpoint projections supply target and incidence plus composite consistency, with no per-Entity row revision. Initial proposal is 1,024 values or 2 MiB estimated charge and up to 60 seconds from eligible observation for display. Authorized oversize demand may be delivered without retention. Speculation uses spare room or displaces lower-priority speculative entries. Negative and initially retired results stay transient. [Cache coherence](../../semantica/revisions/resident-gateways-symbiosis-i.xml#GatewayKnowledgeCacheCoherence) · [Qualified Graph identity](../../ontology/glossary.md#term-qualified-identity) · [Semantic Non-Entailment](../../constitution/principles.md#semantic-non-entailment) · [Canonical Entity wire](../../chrysalis-i/host/cabinet-knowledge.mjs#L27) · [Exact composite transaction](../../chrysalis-i/host/cabinet-semantic-read.mjs#L135) · [Resumed B](resumed-design.md#slice-b--one-graph-gateway-entity-metadata-map) · [Other Graph families DW-042](../../semantica/deferred.md#dw-042-graph-family-caches)

## C1 · SDK association and bounded offers

**AS-IS · source-established.** The Edition projection serves LER and resonance. Native saved reads supply their own coverage and generation.

```text
procedure ReadDemandedMentions(Edition lease, LER interest)
  [C1] Establish Cabinet-qualified demand and borrow Edition groups.
  [C2] Seed from applicable type headers; maintain from affected headers and
       logical structure while demanded.
  [C3] LER batches newly needed keys and calls ReadGraph. Range rebase alone
       does not enqueue a new key. Resolve current ranges for navigation.
  [C4] After waiting, recheck LER lifetime, row identity and request version.
       Final demand releases the projection unless resonance still needs it.
```

**C1–C4 · actual authority and cost.** The existing typed header accessor walks the collection and sorts active headers. Taking a prefix afterward pays that cost. Native reverse Entity discovery and exact Block/range reads demonstrate coverage gates. The native owner/property key supplies identity for a prospective page. [Projection](../../chrysalis-i/extensions/edition-mentions.mjs#L145) · [LER](../../chrysalis-i/mutable/ler.mjs#L91) · [Lease SDK](../../chrysalis-i/application/lease.mts#L198) · [Header enumeration](../../chrysalis-i/core/standoff.ts#L291) · [Existing saved reads](../../chrysalis-i/host/native-corpus.mjs#L443) · [Native property key](../../../src/knowledge-sqlite/migrations/mutable/0017-native-standoff-source.sql#L16) · [Verified Native Saved Edition](../../semantica/revisions/identity-realignment-ii.xml#VerifiedNativeSavedEdition) · [Accepted Native Index Persistence](../native-index-persistence-i/acceptance.md)

**TO-BE · proposed SDK-first choreography.**

```text
procedure ReadAssociatedEntities(qualified Document, source and page, caller)
  [C1] Admit Document route/source and Graph reader independently.
  [C2] Live: reuse matching demanded groups or admitted typed headers; tie
       observation/cursor to writer epoch and membership observation. A live
       miss stays live-unavailable. Saved: read an addressed owner partition
       at an eligible indexed generation, enforce gaps and requested token,
       interpret at most 100 properties using a property-key cursor.
  [C3] Qualify and deduplicate within the page. Distinguish complete empty,
       partial, continuation, stale and unavailable. Per-page distinct IDs
       do not sum to whole-Document coverage. Call AcquireEntityFields.
  [C4] After any yield or Graph wait and on continuation, fence route/grants,
       activation, interest and source observation/generation. Withhold the
       obsolete page and use the agreed mismatch outcome. Eligible Entity
       metadata may still serve other independently admitted demand.
  [C5] Optional: take already bounded groups or a truly bounded iterator,
       only with actual scoped interest, authoring-ready active route, completed
       foreground restore and sufficient scoped browser/host opportunity.
       Recheck before dispatch and after waits. Skip unknown readiness, empty/
       foreign-only groups, neutral edits, foreground work or pressure.
  [C6] True demand adds its own interest to compatible issued work through
       AcquireEntityFields. Promote eligible queued work or run ordinary demand
       immediately. Withdraw stale/speculative interest on source, priority or
       activation change. Running synchronous SQL can finish; fence delivery.
```

**C2–C6 · proposed bounds under accepted resource constraints.** Explicit demand pays any whole typed-collection cost. The proposed disposable live summary caps 512 targets, 16 summaries and 256 KiB estimated charge. Offers cap 64 IDs, 32 per batch, with one running and one waiting per activation. Yield between optional tasks on an existing suitable turn, or skip. Browser main-thread work competes with rendering/input. Native requests share Node and filesystem resources. Synchronous SQLite can delay other Node turns even if the browser awaits nothing. The serialized Cabinet writer and native-index preparation Worker have distinct roles. That Worker admits one running and one waiting job for native index preparation. Proposed cache operations have no measured critical path or slack. [Resumed C and Temporal Contract](resumed-design.md#slice-c--document-associated-entity-demand-and-optional-offers) · [Earned Generality](../../constitution/extension-first-directive.md#earned-generality) · [Temporal Economy](../../ontology/temporal-flow.md#principle-of-temporal-economy) · [Actual restore waits](../semantica-temporal-flow-i/workspace-restore.md#timeline-and-causal-model) · [Actual Save outcomes](../semantica-temporal-flow-i/save-to-cardex.md#outcomes-and-identity) · [Worker admission](../../chrysalis-i/host/native-index-scheduler.mjs#L34) · [Worker trigger DW-041](../../semantica/deferred.md#dw-041-prefetch-worker)

## C2 and D · Independent choices

- **C2 · proposed Core alternative.** [C7] With a subscriber, observe installed before/after contributions of affected semantic headers at coherent commit or replay. Update local counts on Undo, Redo and structural membership changes. Offer newly qualifying keys through C5. Rebases and membership-neutral replay generate zero Entity requests. Fence final subscriber/owner retirement, activation and late delivery. With zero subscribers the proposal charges zero extra allocation or processing. SDK-only C1 works as explicit demand and guarded eligible offers. Warming edits without a consumer remains reserved. [Resumed C](resumed-design.md#slice-c--document-associated-entity-demand-and-optional-offers) · [Earned Generality](../../constitution/extension-first-directive.md#earned-generality)
- **D · proposed later hint.** [D1] After a verified Workspace receipt and ordinary persistence, optionally offer capped recent identity-only use under acknowledged Workspace owner/root/token and slot. Preserve Workspace-before-Desktop order. Recheck latest receipt, activation and foreground opportunity before an optional keyed writer turn. [D2] After authoring readiness and foreground restore, read at most one matching private hint. The resumed estimate caps the hint at 64 Document IDs, 128 Entity IDs and 32 KiB encoded, with one coalesced publication handoff. Check each addressed route/Entity under current authority. A wire candidate requires exact targeted proof and spare capacity, with one optional read active and one waiting and no writer lease. A later open still verifies through A. [D3] Skip obsolete or unavailable hints and withdraw on supersession. Receipts, ordinary restoration and real demand remain independently available. Exact private storage stays deferred. Carrying qualified owner and generation preserves later reuse without guessing by filename. [Resumed D and storage alternatives](resumed-design.md#slice-d--later-optional-workspace-hint-manifest) · [Arrangement order](../../chrysalis-i/mutable/cabinet-persistence.mts#L94) · [Primacy of Local Persistence](../../constitution/principles.md#primacy-of-local-persistence) · [Time Travelling Feature](../../constitution/conservation-and-temporal-opportunity.md#b21-time-travelling-feature)

## Semantic delta and dispositions

| Step and disposition | Comparison, discriminating case and question |
| --- | --- |
| A1–A2, A5–A6 · already-satisfied (accepted baseline) | The accepted cold and resident paths already deliver loading reuse. The historical executable paid for a duplicate inspection path. If one pending peer retires, the other keeps its own interest. Save A and dirty B keep their respective meanings. [Accepted Loading](../native-document-loading-i/acceptance.md) |
| A3–A6 · investigate (design concern grounded in source) | The resumed text names a checked binding and fallback. Save acknowledges content and clears the metadata observation. **Alternative A:** explicitly admit the acknowledged capture as a proof-pending candidate at the same relative locator. Exact reopen proof is required before reuse. Ask whether that reading is intended or whether to omit Save-populated entries without an existing binding observation. Neither needs new Save I/O. A proof-only result can require the proposed single full fallback if the entry vanished. An ordinary mismatch has the body already. [Save capture](../../chrysalis-i/application/resolver.mts#L281) · [Resumed A](resumed-design.md#slice-a--recent-clean-wire-after-final-close) |
| B1, B4–B5 · investigate (design concern grounded in source) | A live port may precede successful lazy host ticket acquisition. The browser admits increasing notices, and the host separates the committed result from notification delivery failure. These facts establish invalidation before observers of an admitted notice. A commit can precede browser notice delivery while the stream is live. **Alternative B:** require ordinary ticket admission and approve an explicit observed-notice freshness boundary for display hits. Keep authoritative demand where the caller requires current canonical evidence or continuity is unproved. A field chosen before a second field's wait must pass the final fence too. Decide role equivalence, continuity and field eligibility at Human Approval II. [Lazy admission](../../chrysalis-i/mutable/persistent-knowledge.mjs#L41) · [Notice order](../../chrysalis-i/mutable/persistent-knowledge.mjs#L25) · [Publication boundary](../../chrysalis-i/mutable/cabinet-service.mjs#L420) · [Resumed B](resumed-design.md#slice-b--one-graph-gateway-entity-metadata-map) |
| C2, C5 · change-needed (source locator in a future design edit) and investigate (SDK guard) | The saved-coverage citation points to reverse Entity discovery. Use it for known-gap evidence and the adjacent exact Block path for pinned generation. The owner/property page is proposed. The current whole-type SDK accessor materializes and sorts even if a caller wants a small prefix. **Alternative C1:** use already available bounded groups for offers, else keep demand-only while readiness or scoped opportunity is unproved. A large collection with small output distinguishes bounded output from bounded processing. If live X relinks to Y during a Graph wait, withhold the obsolete live page while an independently eligible saved generation can still report X. Ask which current readiness/host signal and cursor mismatch outcome the review adopts. [Saved paths](../../chrysalis-i/host/native-corpus.mjs#L443) · [SDK collection](../../chrysalis-i/core/standoff.ts#L291) · [Resumed C](resumed-design.md#slice-c--document-associated-entity-demand-and-optional-offers) |
| C7, D1–D3 · deferred | C2 requires a separate Core decision. D waits for useful next-use evidence and private storage authority. The existing generic Cache setter evicts across keys, so direct reuse would charge unrelated work. Same filename and different acknowledged Workspace owner must miss. [Generic Cache work](../../../src/knowledge-sqlite/cache.mjs#L11) · [Resumed decisions](resumed-design.md#human-approval-ii-decisions) |

The discriminating cases are manual documentary walkthroughs and illustrative races. Existing Loading observations reported two browser parses instead of four across matched restores and medians of 444 and 445 ms with inconsistent paired differences. DW-048–050 cover Explorer independence, saved-active authoring readiness and native Save acknowledgement independently. Current Flint Saved notice awaits arrangement. Pivot Recovery Assessment I remains a later waypoint. The existing qualification proposal retains three separately authorized families covering closed wire/preservation, shared metadata/membership/interference and later Workspace receipt/rehydration. [Restore observations](../native-document-loading-i/restore-recheck.md) · [Future outcomes](../../semantica/deferred.md#dw-048-restore-explorer-independence) · [Flint Save](../../chrysalis-i/mutable/providers/flint-files.mts#L25) · [Qualification proposal](resumed-qualification.md)

## Method assessment

The resumed prose already names ownership, bounds, most refusals and the separate approvals. Its Temporal Contract is the clearest view of outcome-relative readiness and resources. The added steps connect receipt to binding observation (A6→A3), ticket and notice authority to a settled hit (B1→B5), and membership to the fence after the metadata wait (C2→C4). Reusing B for demand and offers exposes independent caller interest without entailing a shared implementation. Plain prose serves policy values, economic caveats and D's storage reservation with less duplication.

Keep local step anchors, meaningful parameters and calls, guarded outcomes at authority or lifetime boundaries, and scoped source/Semantica links with evidence status. The procedures repeat some prose and add anchor checking. A similarly scoped comparison with existing traces would likely take one focused reading pass and one writing/checking pass, on the order of an hour as a planning estimate. The pilot supports selective use at consequential waits and proof substitutions. Runtime performance and broader adoption remain open.

## Documentary checks

The existing Semantica inventory validator checked 3,124 typed references and its generated registers agreed. The pilot's 84 link occurrences were checked against pinned blobs, including the source lines and semantic anchors. The incoming commission and two referenced exchange records parsed as XML. The six historical comparison artifacts match their original revisions and the three resumed artifacts match the pending review. Manual walkthroughs covered cold/resident and proof-only reopen, a vanished entry, dirty B after Save A, a role change or commit during a mixed-field request, live relink versus saved coverage, queued promotion and Workspace supersession. These checks support the trace and review. Runtime behavior of the proposed slices remains unqualified.

## Glossary

- [Model status](../../ontology/glossary.md#term-model-status) — AS-IS traces pinned behaviour and TO-BE describes prospective behaviour.
- [Binding](../../ontology/glossary.md#term-binding) — Filename association and acknowledged token used to compare a stored generation.
- [Epoch](../../ontology/glossary.md#term-epoch) — Identity of one live reconstruction lifetime.
- [Continuous Cabinet activation](../../ontology/glossary.md#concept-continuous-cabinet-activation) — One uninterrupted Cabinet selection.
- [Representation Contract](../../ontology/glossary.md#term-representation-contract) — What a consumer is entitled to use a representation to establish.
- [Standoff property](../../ontology/glossary.md#concept-standoff-property) — An authored mark. Saved paging here counts persistent property keys within one Document generation. The unit is a property, independent of its text extents.
