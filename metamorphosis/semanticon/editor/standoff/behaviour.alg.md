# Standoff · Algorithmica

Candidate structural expression of [intent](intent.md), [StandoffPluralityAndDomainSovereignty](contract.xml#StandoffPluralityAndDomainSovereignty), shared contracts and [scenarios](scenarios.md). The procedures describe ownership, temporal ordering and existing materialisation details.

## Authoritative state and admission

Let D be the admitted Document writer. P identifies an authored header under D, with explicit registered type, owner variant, immutable captured semantic value and metadata, and the admitted representation's rank. S identifies one of P's Segment extents with qualified target TextBlock B, point/range, exact native scalar gaps/affinity and applicable captured anchor policies, plus any admitted representation rank. Qualification and identity of D/B/P/S survive eligible transformations. Native anchors are external to the text stream; derived presentation and Graph membership do not grant mutation authority. Local endpoint handles and interval links are maintained working state.

~~~algorithmica
Submit native semantic operation for admitted D at expected revision R
  qualify current participant, source, exact owner/target and operation eligibility
  validate registered type, value, owner and point/range extent policy
  translate deliberate ordinary character destinations at the exact source revision
  retain exceptional pre-existing scalar anchors when no deliberate retarget is requested
  prepare header and Segment membership change with exact affected participant images
  independently admit reference target when the operation creates or reassigns semantic reference
  install through D's coherent writer and history; publish scoped native Delta
~~~

Normal refusal preserves eligible source state. A typed value update changes the intended header even if it has several Segments or its effective visual outcome is masked. A Segment retirement follows the registered policy and header membership rules within D; replay respects retained precise before-images and the actual source writer's retention lifetime. Queries expose the qualified and typed meaning with exact extent at the requested eligible read boundary. An occurrence rendering a result cannot create a native Property merely by mounting a highlight.

## Local rebasing, current sparse materialisation

The following is the existing local anchor strategy, recovered from ANI.SparseAnchorage and accepted in E3. Input is an admitted splice in B replacing native scalar [s,e) with n scalars. Current endpoint keys encode two sides of each scalar gap; key 2g and 2g+1 distinguish left/right affinity. The catalogue and working interval index retain exact qualified Segment IDs independently of these handles.

~~~algorithmica
Prepare rebase against pre-edit B
  on pure insertion:
    retain native splice and no local explicit rebase exception images
  on removal or replacement:
    consult consumed endpoint-key interval [2s+1, 2e]
    consult applicable cut-edge exceptions (including exact outward cut pair for deletion)
    deduplicate actual affected local Segment borrowers
    for each actual affected Segment:
      apply captured registered anchor kind, affinity, deletion and replacement policy
      record retired image or exact before/after reanchor only when required
    prepare any corresponding header membership and retirement obligations

Install within native writer transaction
  detach changed interval memberships and consumed handles under old coordinates
  translate surviving suffix starting at key 2e+1 by 2(n-(e-s))
  attach changed endpoints in post-edit coordinates; release unused local handles
  restore interval membership and install coherent semantic catalogue images
  preserve non-exception surviving Segment and Property identities
  retain exact inverse splice and required explicit before-images for history

Observe admitted native publication
  deliver qualified splice, exception images and affected membership/value change
  permit eligible consumer to derive exact prior image during current publication
  eligible query visits only its requested extent/index region or actual result set
  update demand-scoped reference membership from actual header membership/value change
~~~

Current sparse endpoint directory translates suffix page bases and at most one straddling page's local offsets. Ordered shared handles allow interval subtree maxima to survive shifts. Actual retirement, changed handle attach/detach, wide edit, all-hit query, demanded detail and installation failure must receive correct work and treatment. Two marks can refer to the same handle while their borrower sets, semantics, header and Segment identities are independently tracked. A local inferred numeric movement of an unexceptional surviving endpoint need not publish a new authored header image; the native Delta supplies relationship information. A current eligible synchronous detail read can reconstruct exact preimages, but an arbitrary retained notification cannot confer continuing eligibility. The current implementation has a native catalogue with separate local memberships; older one-record “Property” prototypes predate the present distinction.

## Native capture and other domains

During explicit native Save capture exact P identity, owner, type, value, metadata, S identities/targets, native scalar anchors and opaque fields under the admitted wire contract. Current codec maintains mapping between session numbers and saved opaque IDs and preserves admitted equal-rank compatibility. Saved source publication consumes the verified exact image, with native file acknowledgement and complete derived generation separate. The [saved-source index](../../persistence/saved-source-index/behaviour.alg.md) establishes eligible saved occurrence and query coverage; [Canonical Knowledge](../../persistence/knowledge/behaviour.alg.md) establishes independent Graph enrichment. Native editing and ordinary Save cannot be made conditional on resolution of an independently unavailable Entity.

## Work and residency

| Unit / owner | Purpose and actual limits |
| --- | --- |
| Authored header, membership and command / D | Captured values and registered policies, affected Segments and participants; multi-Block semantic changes follow actual membership and policy. |
| Endpoint index / B | Surviving suffix translation, affected index pages and explicit policy exception images; large cuts/mass retirement can be broad work, and full queries pay for actual output. |
| History / writer | Retained exact inverse splice and local exception/header or structural before-images. Retaining a local handle beyond borrower lifetime is unnecessary. |
| Mention membership / actual eligible consumers | Reuse demand-scoped header identity/value projection, separate from numeric rebase or pointer movement. Unrelated typing requires no whole-header or Knowledge refresh. |
| Saved P/S extent / explicit native capture | Complete authored wire data under exact owner; downstream derivation and queries have independent cost and eligibility. |

Actual source is pinned in the [I-009 source table](../../../verification/exegesis-i/editor-architecture/selected-source-references.tsv), notably ANI.Site033–040, ANI.Site021, ANI.RC16 and E05–E07. Historical I1-C/I1-D comparisons in the [evidence table](../../../verification/exegesis-i/editor-architecture/selected-evidence-references.tsv) illustrate why the delta and representation must be evaluated together. Their numeric thresholds and measurements are historical, and current policy/semantic scope is richer.

## Glossary

- [Anchor handle](../../../ontology/glossary.md#term-anchor-handle) — Working reference to the scalar gap and affinity at the local TextBlock, held by live borrowers.
- [Segment](../../../ontology/glossary.md#term-segment) — Identified native point/range in a target Block.
- [Standoff Property](../../../ontology/glossary.md#concept-standoff-property) — Authored header with typed meaning and independently identified extents.
