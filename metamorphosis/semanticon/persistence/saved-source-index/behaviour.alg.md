# Saved-source index · Algorithmica

Existing approved architecture and selected current realisation. See [intent](intent.md), [contract](contract.xml), [cases](scenarios.md).

## Projection, current coverage and recovery

Let K denote verified Cabinet scope and qualified native binding, D the intended Document owner, T the exact saved generation token. Head(D) describes one complete published edition with applicable source profile. Derived rows for that edition preserve qualified Block/property identifiers and complete relevant source wire values. An eligible currently acknowledged T is independently established by native file authority. Known pending or installing attempt P is scoped to K/D/T and actual current Cabinet lifetime. Preparation data has candidate status until the owning publication authority establishes a coherent edition.

~~~algorithmica
On verified acknowledged native generation K,D,T
  account for exact generation and pending/known work under owning Cabinet
  record economical intent where available
    failure leaves independent coverage incomplete; native receipt stands
  offer admitted image and attempt metadata to eligible managed preparation

Prepare candidate for current binding/generation
  reuse eligible admitted image; when recovery needs source, verify named file/owner/token
  pin affected owner's persisted head and relevant existing inputs
  derive descriptors, addressed text pages, exact eligible scalar extents, complete wire property
  preserve unmarked Block addressability and independent authored reference/enrichment identities
  compare fingerprints or equivalent qualified values to plan changed derived records
  retain candidate with exact predecessor head, binding, generation and projection profile

At publication by actual Cabinet derived authority
  under the same coherent commitment, recheck eligible attempt and current binding/generation
  verify the actual predecessor head and persisted baseline against the exact preparation baseline
    including predecessor generation, projection profile and binding identity (or equivalent baseline identity / admitted absence)
  if superseded or mismatched => reject or discard plan; retain truthful coverage and follow existing eligible known-work recovery
  otherwise establish complete new head and corresponding changed derived rows in one coherent commitment
    preserve unchanged rows and independent authored Knowledge, provenance and required outcomes
  handle matched pending bookkeeping independently
  if unavailable, superseded or pending cleanup leaves gap => truthful coverage

On eligible read of addressed saved source or Entity membership
  pin matching persistent head and addressed rows in one coherent read transaction
  if known newer/ambiguous/pending work affects exact currency:
    withhold old exact result; report partial/unavailable even if no postings
  return exact eligible data and separate coverage to current caller
  independently qualify delivery and interest according to the governing read contract

For retained known eligible work deferred by transient outage
  preserve shared future retry wake on ordinary cadence
  after outage clears offer each still-eligible attempt once deadline passed
  recheck cancellation, actual binding and supersession, preserve existing queue bounds
  if all tracking lost, deliberate targeted re-observation may be required
~~~

A native file can be confirmed before any derived projection exists. Install A, then acknowledge newer B and remove mark M. A delayed candidate for A must be fenced at current generation check; if B publication fails, old A postings cannot be represented as current, including on a no-results page. A separately established surviving Graph relation or enrichment linked to M remains independently authored. Restoration of eligible indexing allows B's exact verified generation to become current. Actual current observations depend on managed publication, known gaps and applicable explicit checks; there is no inference from unobserved external edits.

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

## Glossary

- [Position / Range](../../../ontology/glossary.md#concept-position) — scalar gaps in saved TextBlock; half-open ranges, point at equal gaps.
- [Bounded work](../../../ontology/glossary.md#term-bounded-work) — work assessed against affected data and independent unrelated growth.
- [Binding](../../../ontology/glossary.md#term-binding) — pinned source name and acknowledged storage token.
- [Commit](../../../ontology/glossary.md#term-commit) — authoritative installation under actual owner.
