# Semantica Temporal Flow I · documentary design review

The submitted proposal names an outcome before qualifying its time. It gives a reviewer a way to separate necessary input, current control and data dependencies, measured resource contention and scheduling alternatives. The two worked examples establish real dependency chains. Neither supports a complete measured critical path. The [ontology and small graph](../../ontology/temporal-flow.md), [Workspace restore](workspace-restore.md), [Save-to-CARDex](save-to-cardex.md) and [proposed standing guidance](integration.md) form the review package.

## Source and authority

| Record | Exact revision and role |
| --- | --- |
| Accepted main and branch base | `2f1a458cdfa19d577324365b9f96beb16e81399d`, matching local main, tracking main and the remote at assessment. |
| Representation Flow documentary review | `9321121cd5df5b89f0ad06164734792308bd2aae`, matched to its separate remote branch. This proposal cites the pinned Atlas rather than incorporating that review branch. [Atlas](https://github.com/argimenes/mutable-os/blob/9321121cd5df5b89f0ad06164734792308bd2aae/metamorphosis/atlas/representation-flow/README.md) |
| Native Document Loading candidate and evidence | `48f82f27c5016e001f9880a93f71d0c71907b907` and `69b1f19f0fccaf4b5c6743d9817ea45d5e09f00a`. The latter matched the separate remote review head. [Restore evidence](https://github.com/argimenes/mutable-os/blob/69b1f19f0fccaf4b5c6743d9817ea45d5e09f00a/metamorphosis/verification/native-document-loading-i/restore-recheck.md) |
| Accepted Save lineage | Standoff correction `3ceb2c3e6b2f0e41272a2f1a1de5e7807d972c97`. Native Index final tested executable `0951b19be55ee14a484f8ed2b6402c9b40837203` and consolidated merge `d0cdcc1a77a9f3f8cb85d62eb78ed9f2c2f5a8b3`. The earlier full-transaction timing correction was `f2df9cea9d3c212ba804c9936b578235f85e00d4`. [Standoff acceptance](../standoff-persistence-i/acceptance.md) · [Native Index acceptance](../native-index-persistence-i/acceptance.md) |

Human Approval I covers the documentary proposal and retrospective analysis. The approved cadence doctrine and local persistence boundary are prior authority. The candidate scheduling alternatives in these examples remain proposals. [Temporal Flow commission](commission.smp) · [Temporal Leverage](../../constitution/coherence-cadences.md#the-principle-of-temporal-leverage) · [Primacy of Local Persistence](../../constitution/principles.md#primacy-of-local-persistence)

## Discriminating checks for independent review

| Inspect | Check against a second premise or counterexample |
| --- | --- |
| First native route in Workspace restore | Compare Flint's explicit await of Explorer population with what the route reservation actually consumes. A saved route already has its binding, even if Explorer has not listed it. The listing is a proven control dependency in the current path. The same evidence supplies no semantic dependency of the saved route on listing rows. The serial tab await and final selection must be assessed separately. [Restore causal model](workspace-restore.md#timeline-and-causal-model) |
| Reduction in browser representation work | Compare the raw three pairs and per-route DOM marks against the proxy and clock origins. The largest later sample had substantial delay before native reservation, and the native requests themselves were also longer. This disproves attributing the whole gap to the changed source path. It does not assign the time between system reads to a single cause. First visible content, input readiness and full restoration have different completion conditions. [Restore timing and limits](workspace-restore.md#timing-and-limits) |
| Intent attempt versus native publication | Inspect the awaited preparation callback and the installer offer in `finally` alongside the intentional failure/held-publication controls. The intent attempt lies on the file path. Its failure can preserve eligible Save. The Worker and SQL commit have no join before the native receipt. The production Flint notice has another await, for arrangement Save. [Save dependency model](save-to-cardex.md#what-waits-for-what) |
| Commit versus eligibility to read A | Inspect the SQL transaction timer through return and the pending/attempt cleanup and exact-read guards. A held pending gap can inhibit observation even with a committed head. The simulated retry wake demonstrates a resource/cadence constraint at its own clock and scope. The small host witness's final stamp additionally waits for the pending-intent directory to clear. [Recovery](save-to-cardex.md#interruption-and-retry) · [Measured boundaries](save-to-cardex.md#what-the-measurements-establish) |
| Graph and vocabulary | Verify that the illustrative branch join uses the slower prerequisite and that the serial resource order changes the result from 7 to 10 ms. Check that a result on a continuing session stream satisfies a consumer without requiring stream completion. An offered async plan, observed sequence or broad confidence statement is insufficient for a measured critical path. [Reliability and graph](../../ontology/temporal-flow.md#evidence-and-reliability) |

## Disposition

Review and approve the ontology and proposed integration before treating them as standing guidance. The current evidence does not justify a restore rewrite or a scheduler change. Newly identified questions worth reconsidering under a separate commission are deferring Explorer population relative to the first saved tab, and the economics and interruption consequences of the awaited index-intent attempt. The present traces identify the control edges and the limits of the timing claim. The examples state the minimal observations that would discriminate those hypotheses if a recurrent outcome or an architectural decision warrants a new measurement. Native Loading Human Approval III remains a separate review. [Proposed guidance](integration.md) · [Checks and independent cross-read record](checks.md) · [Semanticate review](review.smp)

## Glossary

- [Witness](../../ontology/glossary.md#term-witness) — A scoped observation at a named source and execution boundary.
- [Qualification](../../ontology/glossary.md#term-qualification) — Evidence for a stated scope and claim.
- [Coherence Cadences](../../constitution/coherence-cadences.md#coherence-cadences-and-complexity-compaction) — Established scheduling occasions and their guarantees.
