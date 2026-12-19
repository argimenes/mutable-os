# Anamnesis I — Astra independent source review

Review returned 20 December 2026 Brisbane (19 December 2026 UTC). Reviewer: Astra, in the independently tasked session receiving this handoff. This is a new review; it does not rename or replace either earlier independent Codex review.

**Recommendation: retain the accepted documentary milestone and proceed to a separately reviewable canonical-reconciliation proposal. Do not treat this review as canonical adoption, implementation acceptance or runtime qualification.** The repaired recovery is faithful in the sampled architectural boundaries. I found no new material contradiction in that sample. I recommend one precise, non-blocking documentary clarification of MI-006's detached ordering comparator before its wording is reused in reconciliation.

## Mandate, pins and method

The mandate is the [exact Astra request at 13cdf610](https://github.com/argimenes/mutable-os/blob/13cdf610caa16a5ea8a1a47f298bf94457b0ba6f/metamorphosis/verification/anamnesis-i/astra-review-request.smp#L3-L14). The inspected roles are:

| Role | Exact revision |
| --- | --- |
| Accepted source, A | `2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85` |
| Request and documentary evidence | `13cdf610caa16a5ea8a1a47f298bf94457b0ba6f` |
| Reviewed documentary return, R | `06df91c5d488208ea9c2f0c2d8f4cf34ad8661a9` |
| Recorded documentary acceptance | `a7467cb3526d0fb3044a85f346b32ec60879eb7c` |

I used the GitHub connector to retrieve exact pinned files and original historical objects. The first substantive pass was on A's registry, graph, writer, replay/checkpoint, adverse tests and original historical witnesses; I read the candidate recovery and earlier candidate review afterwards. I then returned to source for targeted comparison, particularly the exact native ordering comparator and current sparse-anchor path. I did not execute the product, tests, benchmark harnesses, browser or builds. Local Python was used only to recompute documentary fingerprints from retrieved text.

The GitHub comparison from A to R returned six commits and 27 added files, all within `metamorphosis/verification/anamnesis-i/`; it returned no changed pre-existing product or canonical-register path. The acceptance at a7467cb3 explicitly reserves canonical adoption and records the preceding reviewers under their own identities. That documentary boundary is supported by the inspected delta. [Acceptance](https://github.com/argimenes/mutable-os/blob/a7467cb3526d0fb3044a85f346b32ec60879eb7c/metamorphosis/verification/anamnesis-i/acceptance.md#L3-L24).

## Finding A1 — clarify the exact MI-006 ordering rule

**Disposition: documentary clarification; not a product defect or a reason to undo documentary acceptance.**

The shorthand “stable Property/Segment keys for ties” is insufficiently exact in R's [MI-006 discussion, line 39](https://github.com/argimenes/mutable-os/blob/06df91c5d488208ea9c2f0c2d8f4cf34ad8661a9/metamorphosis/verification/anamnesis-i/misunderstandings.md#L35-L39) and [ANI.Site061, evidence.xml line 427](https://github.com/argimenes/mutable-os/blob/06df91c5d488208ea9c2f0c2d8f4cf34ad8661a9/metamorphosis/verification/anamnesis-i/evidence.xml#L424-L430). It can be read as replacing both Property and Segment ordinal ties with persistent-key order.

The current source is more specific:

- [native-index-projection.mjs, lines 33–60](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/host/native-index-projection.mjs#L33-L60) retains an explicit schema-2 header rank, uses zero for an absent/non-semantic header rank, and constructs posting order as `[header.order, 0, schema2SegmentOrderOrOrdinal, segmentOrdinal]`.
- [block-index.mts, lines 554–559](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/application/block-index.mts#L554-L559) sorts orderFormat 3 results by **header rank → persistent Property key → Segment rank → saved Segment ordinal → persistent Segment key**.
- [saved-standoff.mjs, lines 32–72](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/host/saved-standoff.mjs#L32-L72) separately sets the persisted native source-order projection to zero while retaining original Property JSON.

A discriminating source-derived counterexample: within one Property, equal-ranked segments saved as `z`, then `a`, retain that sequence because Segment ordinal is compared before Segment key. An interpretation that sorts both ties by key would return `a,z` and misdescribe this source. No fresh execution is claimed for that example.

**Proposed replacement wording:** “For descriptor orderFormat 3, results are ordered by header rank, persistent Property key, Segment rank, saved Segment ordinal, then persistent Segment key. The native projection neutralises the Document-wide Property source ordinal and absent header rank; it preserves explicit schema-2 rank and per-Property Segment ordering. This is distinct from the live/older detached compatibility profile and from the SQLite projection profile.”

Apply this clarification to the affected narrative and ANI.Site061 observation if the Architect accepts it. Preserve the existing exact locator and digest unless the source span changes. It should not create a new MI identity, mandate a runtime change or imply that all deterministic iteration is inherent authorial meaning.

## Source-grounded findings supporting the recovery

### Registry admission and nested registration

The source captures all three vocabulary families before its final collision checks. The default-value validator can run while capturing a Block Property definition; only afterwards do lines 308–310 reserve the captured keys against the live maps, followed by publication at 311–325. [registry.ts, lines 75–125 and 148–326](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/core/registry.ts#L75-L326).

For the requested nested-provider case, suppose that default validation installs an Annotation with the same key as an outer proposed Block. The nested installation can remain installed, while the outer final reservation rejects the collision before publishing any of its staged definitions. “Atomic batch” therefore does not mean rollback of independent provider side effects. This is a static walkthrough of the admitted callback path, not a newly run test.

R's [RegistryAdmission, lines 9–11](https://github.com/argimenes/mutable-os/blob/06df91c5d488208ea9c2f0c2d8f4cf34ad8661a9/metamorphosis/verification/anamnesis-i/core-sdk.md#L9-L11) states that boundary correctly. Runtime vocabulary admission supplies neither architectural approval to add foundational machinery nor authority to mutate a Document. The earlier review's correction of that conflation is retained.

### Owner, active and held identity; one-way adoption

At A, identity is encoded as the owner/local-ID pair. The active map, reserved admission IDs, writer map and membership holds are distinct. Removing active lookup does not erase a history-held node or make its old ID reusable; the last inactive hold releases its channels/editor. [graph.ts, lines 83–85 and 342–457](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/core/graph.ts#L342-L457); [structure.ts, lines 266–316](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/core/structure.ts#L266-L316).

The exact irreversible boundary is not “after the receiving commit.” `commitAdoption` seals the source writer and removes its independent acquisition at lines 308–312; the wrapper invokes it **before** the underlying membership installer at 321–330. Receiving installation then installs semantics, journal and revision before public observation. Old-source disposal/close notifications occur after receiving publication in the adoption method's finalisation. [graph.ts, lines 304–331](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/core/graph.ts#L304-L331); [adoption, lines 650–720](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/core/graph.ts#L650-L720).

The original source test distinguishes destination collision and receiving-grant refusal (source still usable), successful adoption (source unreadable at the receiving structural observer), transferred Standoff handles and receiving Undo/Redo (membership reverses, independent authority does not return). [independent-block.test.mjs, lines 67–143](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/test/independent-block.test.mjs#L67-L143). Reading the test is evidence of what it asserts, not evidence of a new passing execution.

R's [IndependentAdoption, lines 25–27](https://github.com/argimenes/mutable-os/blob/06df91c5d488208ea9c2f0c2d8f4cf34ad8661a9/metamorphosis/verification/anamnesis-i/core-sdk.md#L25-L27) and recovery assertion accurately distinguish these lifetimes. A structural owner with no text is also correctly distinguished from a null-owner independent Block.

### Multi-Block commit, installation fault and checkpoint/replay

The source installs prepared text/component/membership, local Property changes for primary and other participants, catalogue patch, relationship revisions, journal and owner revision before publishing. [document.ts, lines 943–1027](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/core/document.ts#L943-L1027). The multi-Block transfer test independently asks source, destination and owner observers to inspect both participant revisions and semantic membership, then checks detail expiry and replay. [semantic-authority.test.mjs, lines 49–136](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/test/semantic-authority.test.mjs#L49-L136).

An internal installer exception may follow an authoritative text write. The source then records a fatal installation fault rather than claiming ordinary rollback or publishing a prefix. Its adverse test injects an index failure after text installation, expects zero owner notifications, refused reads through the affected owner, an unaffected other owner, and clean disposal. [owner-transaction.test.mjs, lines 227–257](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/test/owner-transaction.test.mjs#L227-L257). This is correctly separated from preinstallation refusal in R.

Checkpoint capture stores a content token and issued sequence, ends typing coalescence, and later acknowledgment ignores an older confirmed sequence. Revision still increases through replay. Thus capture A, edit B, acknowledge A leaves B dirty; Undo to acknowledged A can be clean at a newer revision. [document.ts, lines 217–266](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/core/document.ts#L217-L266); [owner-transaction.test.mjs, lines 45–127](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/test/owner-transaction.test.mjs#L45-L127).

I also checked the changed-wording correction: lines 887–892 take the equal-wording semantic-only branch; lines 896–902 refuse retirement or any intersecting header not owned by this exact Block, including a Document-owned extent entirely within it. R's [PreparedCommit, lines 33–37](https://github.com/argimenes/mutable-os/blob/06df91c5d488208ea9c2f0c2d8f4cf34ad8661a9/metamorphosis/verification/anamnesis-i/core-sdk.md#L33-L37) now states both branches accurately.

### Initial Standoff/Cell specimen, I1-C/D and Cell Semantics II

The original I1 [cells.ts at d0badbfe, lines 1–30](https://github.com/argimenes/mutable-os/blob/d0badbfe725e9da813130b8d92e7ffeb5cb1a26c/metamorphosis/chrysalis-i/core/cells.ts#L1-L30) eagerly allocates frozen scalar objects from the whole string and splices its array on publication. Its [writer, lines 167–230](https://github.com/argimenes/mutable-os/blob/d0badbfe725e9da813130b8d92e7ffeb5cb1a26c/metamorphosis/chrysalis-i/core/document.ts#L167-L230) uses explicit numeric Mark changes and string replacement. I1-C's [cells.ts at 7475ace4](https://github.com/argimenes/mutable-os/blob/7475ace4b68bccbc8f0d8a7ac36a37a3a9c22211/metamorphosis/chrysalis-i/core/cells.ts#L1-L37) switches to demand-raised runs and catches up from the current publishing delta once per revision.

I inspected the original I1-C comparison JSON. For its 100,000-scalar/10,000-suffix-mark case, sparse anchorage records zero Property rewrites, 173 index operations and 0.00704 ms median mutation; the direct Cell model records 100,001 index operations, 200,001 moved slots and 0.59525 ms. **Both still owe 10,000 explicit numeric changes under that contract.** [Original I1-C raw witness](https://github.com/argimenes/mutable-os/blob/7475ace4b68bccbc8f0d8a7ac36a37a3a9c22211/metamorphosis/chrysalis-i/qualification/i1c/comparison.json).

I1-D's [original planner/installer/detail, lines 73–171](https://github.com/argimenes/mutable-os/blob/6bd0e45e60f567f8a3c8abdbe4ce8a411670d7eb/metamorphosis/chrysalis-i/core/properties.ts#L73-L171) explicitly changes that publication representation. The [raw suffix comparison, lines 8–124](https://github.com/argimenes/mutable-os/blob/6bd0e45e60f567f8a3c8abdbe4ce8a411670d7eb/metamorphosis/chrysalis-i/qualification/i1d/comparison.json#L8-L124) records 10,000→0 explicit changes, 242 anchor steps, median dispatch 4.081458→0.048709 ms, and a selective query reading one Property after 13 interval steps. R retains the adverse mass-retirement/partial-replacement timings, memory cost and distinction from the earlier contract. These historic measurements do not qualify A's later semantics or arbitrary data sizes.

The current [properties.ts, lines 149–331](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/core/properties.ts#L149-L331) supports the recovered consumed-endpoint, cut-edge, suffix translation and exception-detail account. That local Mark/index machinery remains distinct from the logical header/Segment catalogue and durable wire IDs.

Cell Semantics II adds a revision-bound grapheme view without rewriting the scalar writer or historical endpoints. The table is weakly keyed by editor and exact text, while every returned view checks its captured revision; equal text at a new revision can reuse segmentation. Interior scalar anchors are reported, not rounded. [character-standoff.ts, lines 64–180](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/sdk/character-standoff.ts#L64-L180). The source tests distinguish decomposed accents, supplementary scalars, joined emoji, insertion making an old endpoint interior, replay, persisted identity and cross-leaf clusters. [character-standoff.test.mjs, lines 28–161](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/test/character-standoff.test.mjs#L28-L161).

The original [Cell Semantics II review, lines 29–44](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/verification/cell-semantics-ii/review.md#L29-L44) exposes whole-Block cold segmentation cost, 37 affected Node checks, two mounted Chrome checks, environment caveats and a reproduced teardown exception. R preserves those qualifications. Scalar working objects, ordinary logical characters, DOM/occurrence state and durable Standoff identity must remain independently governed.

### MI-006 historical chain and compatibility

The original [I5 authored-order account, lines 3–9](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/verification/i5-consolidation/authored-order.md#L3-L9) and [failed control TAP](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/qualification/i5b/snapshot/order-witness.tap#L5-L118) establish an actual reconstruction-order defect: expected `beta,alpha,p2`, observed `beta,p2,alpha`. The [fixture, lines 639–735](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/test/standoff-persistence.test.mjs#L639-L735) supplies mixed IDs, explicit ranks, per-Property Segment ties and changed session handles over four captures. The retained passing TAP reports 18/18 in its original scope.

That compatibility rule does not prove inherent creation-order meaning. The original [94b6ce52 design, line 75](https://github.com/argimenes/mutable-os/blob/94b6ce522e73425d113c9189db3b05d885ce5044/metamorphosis/verification/native-index-persistence-i/design.md#L73-L81) does propose the Document-wide order projection. The [Human Architect refinement, lines 25–44](https://github.com/argimenes/mutable-os/blob/aae701e77ab8ba5d47e166377b560fbfd6c08b51/metamorphosis/verification/native-index-persistence-i/design-refinement.smp#L25-L44) explicitly rejects that inference while preserving opaque wire data, genuine structural/extent meaning and independently justified compatibility.

At A the [live codec, lines 74–108](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/application/standoff-codec.mts#L74-L108) still uses schema-aware explicit rank/fallback and the [live catalogue, lines 273–289](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/core/standoff.ts#L273-L289) retains source tie positions. R is right to distinguish these from native derived orderFormat 3. Finding A1 makes the retained Segment priority explicit rather than changing that conclusion.

### MI-007 supersession, adverse outage and correction

The original [approved design at aae701e7, line 70](https://github.com/argimenes/mutable-os/blob/aae701e77ab8ba5d47e166377b560fbfd6c08b51/metamorphosis/verification/native-index-persistence-i/design.md#L68-L70) expressly refuses Save before new bytes if intent durability fails. The [later amendment, lines 17–27](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/verification/native-index-persistence-i/local-persistence-amendment.smp#L17-L27) explicitly supersedes that refusal, preserves real file/binding authority and independently authored Graph/Audit data, and acknowledges the missing-trace recovery window. This is an authorised semantic change, not a claim that the earlier approved trade-off was never recorded.

The subsequent [outage control, lines 15–35](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/verification/native-index-persistence-i/focused-baseline.tap#L15-L35) reports native load and Save As rejecting with ENOENT at reviewed executable `6927b84e640fdda85b552cc69d80c427fef8f096`. The [focused correction review](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/verification/native-index-persistence-i/focused-correction-review.smp#L8-L28) pins tested executable `f2df9cea9d3c212ba804c9936b578235f85e00d4`; its [raw result, lines 269–285](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/verification/native-index-persistence-i/focused-qualification.tap#L269-L285) reports both operations fulfilled. The selected suite remains **50/51**, with the separate Claim-detail failure preserved.

At A, [native-corpus.mjs, lines 109–150](https://github.com/argimenes/mutable-os/blob/2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85/metamorphosis/chrysalis-i/host/native-corpus.mjs#L109-L150) catches optional intent failure, then rechecks active authority and folder resolution. It returns the file provider's actual receipt token while reporting derived readiness separately. R's MI-007 account correctly retains the adverse implementation witness rather than allowing the earlier intent-failure pass to stand for every outage.

The final staggered-retry record at `0951b19be55ee14a484f8ed2b6402c9b40837203` is linked by R with a two-binding/simulated-clock limit. I checked that description and attribution, but did not independently trace that retry implementation or reread its full raw TAP. No universal interruption/recovery guarantee follows.

## Locator and digest audit

I independently recalculated **38 distinct evidence sites across 25 revision/path pairs** using the retrieved original UTF-8 content, Git blob-object SHA-1, the documented annotation-stripped SHA-256 rule and inclusive exact-line-span SHA-256. Every checked blob and both digests matched R's correspondence entries. This was verification of addresses and bytes, not behavioral execution.

The checked IDs were:

`ANI.Site001,002,005,006,007,010,011,013,014,015,016,018,019,020,021,028,032,033,034,035,041,042,058,060,061,062,063,083,093,094;`
`ANI.HistoryI1, HistoryI1C, HistoryI1D, HistoryNativeOrder, HistoryIntent, HistoryOrderCorrection, I1CReported, I1DReported.`

The historical pins included d0badbfe, 7475ace4, 6bd0e45e, 94b6ce52 and aae701e7 as fully identified in the links above. The checked historical spans include the actual MI-006 order-projection proposal and MI-007 preinstall-refusal line, not merely nearby historical headings. The current sample includes the registry, graph, writer, replay, Cell/character, catalogue, codec and native projection/corpus families.

The initial attempt to read a historical `core/properties.ts` at d0badbfe returned 404: that path did not exist in that tree. I resolved the historical tree and read its actual `core/document.ts` and `core/ranges.ts` instead. This was a corrected exploratory path, not a broken candidate locator. One oversized local hashing command exceeded the process argument limit; rerunning by distinct file completed all 38 checks. Neither issue leaves an unresolved audit result.

I did **not** reproduce the candidate author's full 118-record/253-correspondence audit, 598-path inventory, public-export inventory, typed-reference checks, canonical generator or validator. Their reported results retain their original attribution. Exact addresses can coexist with semantic imprecision; A1 illustrates why digest agreement is insufficient for adoption.

## Proposed dispositions and limits

| Area | Proposed disposition |
| --- | --- |
| Accepted repository-first documentary milestone | Retain. The sampled source and historical chain substantiate it. |
| Registry, owner/active/held identity, one-way adoption, prepared commit/fault, publication and checkpoint/replay | Treat the inspected recovery as a faithful bounded source observation; reuse existing canonical identities when preparing reconciliation. |
| Standoff/header/Segment identity, sparse anchors, optional scalar Cells and ordinary character view | Retain their separate meanings and historical contracts. Keep implementation structures, thresholds, timing samples and cache policy observational. |
| MI-006 | Preserve the original compatibility witness and human correction; clarify the exact orderFormat 3 comparator as A1 before carrying its shorthand into canonical reconciliation. |
| MI-007 | Preserve former approval, explicit supersession, failed established-index control, focused correction and its 50/51 qualification limit. Do not collapse native-file, derived-index and independent Graph outcomes. |
| Prior independent Codex reviews | Preserve unchanged under their actual identities. This report adds another scoped witness and does not retroactively qualify their uninspected coverage. |
| Canonical reconciliation | Prepare a proposal only. Identify adequately represented obligations, strengthened source links, implementation observations, unresolved meaning and deferred investigation separately. |
| Conversation, attribution and unavailable historical archive | Remain pending. Do not infer missing original intention, speaker or authority from present code. |
| Production, further construction, universal fidelity or performance | Not established and not authorised by this review. |

The strongest independent coverage is the exact families named above. I did not comprehensively review all 26 Core and 12 SDK modules, every boundary consumer, application/host recovery, Graph Gateway receipt ownership, Scry recovery UI, full navigation/presentation contracts, all MI-001–005 original provenance, or later retry interleavings. I read the earlier reviewers' findings only after the first original-source pass; I do not convert their broader checks into my own.

There is no newly established material architectural blocker in the checked scope. Finding A1 is a precise documentary ambiguity to resolve proportionately. If reconciliation proposes stronger normative meaning than these scoped source observations, that meaning still needs its own independent premises and human disposition.

No repository changes, commits, source markers, registers, dependencies, product execution or Cabinet operations were performed. This standalone report is the review deliverable.

