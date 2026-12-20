# Anamnesis I · Architectural critical edition of Chrysalis

**Accepted repository-first documentary recovery and reconciliation proposal, 20 December 2026 Brisbane.** Commission `ANAMNESIS-I-001`. Accepted executable `2bdbcba1e293aa9a0a1012a88b4c29e4ba5ebc85` (Scry Recovery II). Anamnesis recovers actual architectural knowledge, with the current source as evidence and independently approved meaning as the governing contract. This candidate is physically separate from adopted Semantica registers. It contains source observations and independently scoped prior witnesses. No production construction, canonical adoption, release or promotion is part of this review.

## Navigate the recovery

| Entry | Purpose |
| --- | --- |
| [Commission](commission.smp) and [checkpoint](checkpoint.md) | Exact bounded authority, baseline, preliminary coverage, method and work plan. |
| [Whole-Chrysalis survey](survey.md), [inventory](inventory.tsv), [exports](exports.tsv) | Every selected source-family path disposition and public package path, actual owners and representative callers, known gaps and future scope. |
| [Core and SDK](core-sdk.md), [Standoff and Cells](standoff-and-cells.md) | Thorough foundational recovery across 17 responsibility families, with real caller journeys, lifetimes, representation, algorithms, costs, refusal paths and discriminators. |
| [Observations and discriminating scenarios](recovery.xml), [Algorithmica](algorithmica.smp) | Provisional Semanticese in existing revision form and AS-IS constructive expressions with source correspondences. |
| [Evidence](evidence.xml), [correspondences](correspondences.tsv), [current sites](source-sites.tsv), [related adopted authority](coverage.tsv), [prior execution witnesses](witnesses.tsv) | Machine-addressable overlay from meaning to exact current and historical source, and from source to independently scoped meaning/evidence. Candidate correspondence roles use existing site-role terms; the existing locator relationship rows identify intersecting canonical source anchors. No new grammar or canonical site markers. |
| [Chronological lineage](lineage.md), [misunderstandings](misunderstandings.md), [misunderstanding mappings](misunderstanding-map.tsv) | Original meaning, historical alternatives and measured/adverse evidence; all seven existing MI entries with original witnesses, correction, actual scope and current source mapping. |
| [Conversation witness plan](conversation-witnesses.md) | Pending curated archive and concrete questions. |
| [Transfiguration-facing note](transfiguration-interface.md) | Relevant independent capabilities and outstanding ELW II A dispositions without obstructing ongoing authorial play. |
| [First independent source review](independent-source-review.md), [independent candidate review](independent-candidate-review.md), [correction disposition](review-disposition.md), [focused correction check](independent-correction-check.md), [Astra request](astra-review-request.smp) | Actual independent Codex inspection of original sources then candidate, correction record and original request for the subsequently supplied named Astra review. |
| [Structural validation and effort](validation.md), [Semanticate return](review.smp) | Actual check results and limits, review decision requested. |

## Documentary acceptance and subsequent reconciliation

The repository-first recovery was accepted at the reviewed return `06df91c5d488208ea9c2f0c2d8f4cf34ad8661a9`, with evidence `13cdf610caa16a5ea8a1a47f298bf94457b0ba6f`. [Human acceptance record](acceptance.md) was committed at `a7467cb3526d0fb3044a85f346b32ec60879eb7c`. Named Astra subsequently supplied the [independent review](astra-independent-review.md). [Astra review disposition](astra-review-disposition.md) records its bounded sample and A1 comparator clarification, and the [Human Architect's MI-006 clarification](mi-006-clarification.smp) confirms that neither Property nor Segment array position intrinsically carries authored meaning while retaining existing compatibility behaviour. The current candidate contains the documented clarification; prior immutable review and evidence remain available at their original revisions.

The [reconciliation proposal](reconciliation.md), [31 proposed source correspondences](reconciliation-correspondences.tsv) and [negative-knowledge discovery proposal](negative-knowledge-discovery.md) are ready for the applicable human disposition. [Reconciliation validation](reconciliation-validation.md) records actual checks. [Semanticate reconciliation return](reconciliation-return.smp) identifies the review decision. The confirmed MI-006 investigation is recorded against its existing identity with the exact reply. The Human Architect’s specifically authorised related MI-006 commentary is recorded on the review branch. Canonical adoption of proposed correspondences, disposition of Q2 and other proposals await review. Product source, adopted assertions and generated registers are unchanged; the existing register receives only the MI-006 documentary addition.

## Accepted documentary consolidation

After the reviewed reconciliation at `0473cdb5b46f44420fb185a962b62054235fa599`, the Human Architect approved the 31 partial source relationships with RC16 and RC21 corrections in [ANAMNESIS-I-003](reconciliation-consolidation.smp). The [consolidation record](consolidation.md), [actual correspondence dispositions](consolidation-correspondences.tsv) and [validation](consolidation-validation.md) identify the current marker-only and derived locator changes while preserving every earlier evidence/source revision. [DW-064](../../semantica/deferred.md#dw-064-document-mutation-failure-recovery) records the expressly deferred mutation failure/recovery investigation. The [negative-knowledge pilot direction](negative-knowledge-discovery.md#approved-pilot-direction--anamnesis-i-003) and [proposed Anamnesis II handoff](anamnesis-ii-handoff.md) retain their approved bounds. [Semanticate return](consolidation-return.smp) requested final Human Approval III. [Final consolidation acceptance](final-consolidation-acceptance.md) records the subsequent authorised merge and verification. No new runtime work follows.

## Source correspondence discovery

Start from `ANI.<family>` in `recovery.xml`. Read `coverage.tsv` for related adopted assertions and `witnesses.tsv` for applicable original evidence records. `correspondences.tsv` identifies each actual source decision site that contributes to or declares part of the observation, with `Evidence ID`, typed target, role, scope, full Git revision, path, symbol, exact line span, Git blob and SHA-256 fingerprints. `evidence.xml` gives procedure, actual inspected claim and limit, with `addresses` to the candidate. The sentinel `none` means the span contains no corresponding existing canonical annotation. Existing `anchor:` IDs identify actual embedded source sites in the mapped span; their already declared roles and typed targets are included separately. A broad source span can contribute to several independent meanings. Relationships are partial source correspondences, not scenario support or universal compliance. Historical records identify their own revision, symbol/decision and original file; the `sourceSha256` label for text/documentary witnesses uses the same annotation-stripped digest rule as `executableSourceSha256` on code. Exact span digest covers original bytes including any annotation. Earlier reported comparisons use their committed original raw data.

For reverse discovery, search by actual source path in `correspondences.tsv`, then use evidence ID and typed targets in the same row. The [misunderstanding map](misunderstanding-map.tsv) ties MI IDs to both original and current evidence and related original execution records. For example, a code reader at `core/graph.ts` can find `ANI.OwnerGraph` and `ANI.IndependentAdoption` plus their existing source annotations. A reviewer of `ANI.SparseAnchorage` can follow earlier experimental comparison witnesses separately from current Properties, end-point and interval source.

```sh
rg -n 'core/graph.ts|assertion:ANI.IndependentAdoption' metamorphosis/verification/anamnesis-i/correspondences.tsv
rg -n 'ANI.SparseAnchorage|ANI.I1DReported' metamorphosis/verification/anamnesis-i/evidence.xml
rg -n 'MI-006|MI-007' metamorphosis/verification/anamnesis-i/misunderstanding-map.tsv
```

A changed source revision requires renewed source correspondence inspection. File/symbol/span/digest pin location, and the observation identity pins a proposition; each can change independently. A missed locator is a gap, not permission to attach automatically to a nearby line. Canonical generator and validator operate only on adopted register sources; the additional scoped structural check validates the candidate separately without modifying that apparatus.

## Proposed disposition

Review and refine the physically separate recovery. Adopt only bounded meaning through the applicable Semantica authority and review decision; retain implementation particulars as source observations unless independently justified. Reuse existing MI identities, approved contracts and Deferred Work Register. Named Astra review has been received, and the supplied conversational corpus remains pending. Later increments, new executable witnesses, changed normative meaning, or product construction require their existing explicit scope and gates. The ongoing ELW and Inline authorial play and Transfiguration entry remain separately governed. The documentary recovery does not establish release readiness.

## Glossary

- [Architectural scenario](../../ontology/glossary.md#term-architectural-scenario) — Conditions, action and discriminating outcome at a stated scope.
- [Source anchor](../../ontology/glossary.md#term-source-anchor) — Addressable source decision site.
- [Witness](../../ontology/glossary.md#term-witness) — Independently scoped observation or reported execution.
