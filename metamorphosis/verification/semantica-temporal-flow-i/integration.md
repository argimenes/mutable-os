# Temporal Flow I · proposed review guidance

**Proposed adoption text.** These three insertions use the same short contract in existing walkthroughs. Review the [ontology](../../ontology/temporal-flow.md), both worked examples and the qualification limits before adopting them. This overlay can be reviewed against accepted standing guidance and the independent Representation Flow text at its pinned revision.

| Existing home | Proposed insertion |
| --- | --- |
| [Human Legibility, architectural timelines](../../constitution/human-legibility.md#architectural-timelines) | When a significant design would change blocking, concurrency, cadence or readiness, name the outcome, dependency milestones and shared resources in the existing walkthrough. Mark which edges follow authority, which follow current control/data flow and which are witnessed. Keep actual and proposed readiness gates separate. At review, associate the evidence with the tested executable and report unallocated waits. A numerical critical-path or latency claim requires sufficient comparable interval evidence. |
| [Representation Flow, order and review prompts](https://github.com/argimenes/mutable-os/blob/9321121cd5df5b89f0ad06164734792308bd2aae/metamorphosis/ontology/representation-flow.md#cost-order-and-review-prompts) | When a representation change is expected to change readiness, attach a Temporal Contract to that producer/consumer walkthrough. Link the qualified result, its actual eligibility point and the specific downstream outcome. Compare work and the time/ordering evidence separately, with exact generation and outcome preserved. If the Atlas text is approved independently, link the same two walkthroughs rather than restating their chains. |
| [Coherence Cadences, architectural analysis](../../constitution/coherence-cadences.md#architectural-analysis) | For a batch, Frame, scheduled recovery or publication whose scheduling matters to a named outcome, include the prerequisite, allowed deferral or overlap, enclosing resource and retirement/late-delivery rule. Preserve the coherence guarantee and earliest reader at the relevant cadence. Refer to the existing cadence passport and add only the timing distinctions required by the outcome. |

Require this level of analysis for a material readiness or responsiveness claim, moving work across a receipt or authority boundary, changing frame-phase or queue ownership, and changes to cancellation or foreground/background scheduling. A short source-established chain is sufficient when it resolves the decision. Reserve interval correlation and a full critical-path claim for cases that demand measured attribution. Existing architectural walkthrough, semantic review and qualification gates carry the record.

A local edit with the same boundaries and ordering, or a helper whose dependencies are obvious from the owning walkthrough, generally needs its explanation at the source only. Long timelines for an already documented cadence, an instrument-level profile for an isolated cosmetic change, and universal per-function contracts would consume review effort without deciding an architectural question. If material evidence is missing, a report can stop at the supported chain and name the observation that would close the gap. It does not need to commission an automatic tracing or scheduling mechanism.

## Glossary

- [Coherence Cadences](../../constitution/coherence-cadences.md#coherence-cadences-and-complexity-compaction) — Occasions that govern when derived results must be coherent.
- [Witness](../../ontology/glossary.md#term-witness) — A bounded observation attached to the reviewed claim.
- [Qualification](../../ontology/glossary.md#term-qualification) — Evidence against a scoped obligation.
