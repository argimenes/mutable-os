# Temporal Flow and Critical Path Semantics

**Accepted documentary ontology · 16 December 2026.** [Acceptance](../verification/semantica-temporal-flow-i/acceptance.md). Temporal Flow describes when an outcome becomes possible and which dependencies or shared resources determine its completion. It adds a timing view to the Representation Contract's account of what an eligible consumer receives. A Coherence Cadence supplies occasions and guarantees for coordinated work. Frame phase order, authority and lifetime retain their existing force. [Commission](../verification/semantica-temporal-flow-i/commission.smp) · [Pinned Representation Contract](https://github.com/argimenes/mutable-os/blob/9321121cd5df5b89f0ad06164734792308bd2aae/metamorphosis/ontology/resource-model.md#representation-contract) · [Coherence Cadences](../constitution/coherence-cadences.md)

## Principle of Temporal Economy

> Keep work off the critical path to an outcome when that outcome needs neither its result nor its completion and the work can safely be placed elsewhere.

Treat deferral or overlap as a proposal until integrity, authority, ordering, cancellation, responsiveness and resource demand have been checked. Include prerequisite checks and the retention, invalidation and contention costs of moving work. An attempt to record an index intent can return failure without vetoing an eligible Save, yet awaiting the attempt still delays Save in the current implementation. Moving it requires accounting for interruption and pending coverage. Temporal Leverage asks where coordinated work earns its cost. Temporal Economy asks which outcome should pay that cost before it can complete. [Temporal Leverage and approved derived work](../constitution/coherence-cadences.md#the-principle-of-temporal-leverage) · [Local persistence](../constitution/principles.md#primacy-of-local-persistence) · [Save example](../verification/semantica-temporal-flow-i/save-to-cardex.md)

## Name the outcome before tracing time

Record the initiating event, the clock boundary chosen for the analysis and the observable completion condition. One event can start several outcomes, or a later consumer can supply its own trigger.

| Outcome | Example start and completion |
| --- | --- |
| First visible content | Start at navigation or an explicit open. Complete at a declared presentation observation. A selected tab with mounted Text is a DOM proxy for visible content. |
| Editing readiness | Start with a request to resume authoring. Complete when a focused occurrence can accept an authorized edit against the intended live Document and revision. A mounted Text node alone supplies no readiness witness. |
| Active Instrument readiness | Start with opening or activating the Instrument. Complete when its required service or context is live and its declared action is eligible. Record whether completion means usable interaction, a specific query result, or readiness with a disclosed degraded state. |
| Durable file acknowledgement | Start at the Save invocation or an explicitly narrower host boundary. Complete when the actual installed generation has the required storage acknowledgement and the caller can acknowledge its captured checkpoint. A reply with verified content after uncertainty has its own durability wording. |
| Saved discovery readiness | Start at the read request, or at an upstream Save when assessing elapsed time until discovery. Complete at the eligible result for the named saved generation and requested coverage. A prompt partial or unavailable reply is a separate outcome. |
| Complete Workspace restoration | Start at launch or a scope-switch request. Complete when the named routes and saved arrangement have been restored and the declared focus, source and depth conditions hold, or report which entries could not restore. A two-tab and notice proxy has a narrower completion condition. |

**Elapsed time** spans the declared start and completion, including waits. **Service time** is elapsed at a named service boundary and may include its own waits. **Work** measures activity or extent, such as CPU time, bytes or admitted images. Declare the unit and scope. A shorter service call, a reduced count and an earlier outcome each require their own evidence.

## Temporal Contract

In an operation's existing walkthrough, add only the fields that change a review decision. Link the governing assertion, producer and consumer symbols and their Representation Contracts. Reuse a cadence passport when it already owns the guarantees.

| Field | Record |
| --- | --- |
| Trigger and outcomes | Invocation, lifetime, start and completion of each pertinent outcome, including refusal or degraded completion where material. |
| Milestones and dependencies | Required result or completion and its producer, affected consumer, version and authority. Cite the reason for ordering and which outcome waits. |
| Resource and cadence | Execution environment, queue, binding lock, writer, Frame phase or other shared resource with known capacity and priority. State unknowns rather than supplying a default scheduler model. |
| Scheduling latitude | Eligible overlap or deferral under integrity, fairness, readiness and resource limits. Name who cancels, invalidates or retires the work, who may observe a late result, and the latest safe coherence point. |
| Evidence and cost | Exact revision, fixture and outcome, source or trace locator, units and clocks, inclusive or exclusive spans, unknowns and confidence. Indicate which facts a proposed change would need to preserve and how it could fail. |

### Provisional vocabulary

Use these phrases as documentation, with the named milestones and scope. Existing Semantica `requires` continues to describe a capability or guarantee. A path in a walkthrough does not add a typed relation to the canonical register. [Existing vocabulary](../semantica/vocabulary.xml) · [Pinned Representation Flow use](https://github.com/argimenes/mutable-os/blob/9321121cd5df5b89f0ad06164734792308bd2aae/metamorphosis/ontology/representation-flow.md#provisional-relations)

| Phrase | Meaning and discriminating case |
| --- | --- |
| `requiresCompletionOf` | A consumer milestone must wait for another operation's named completion, including whether it must succeed or merely settle. Flint currently awaits its Explorer population before reserving a saved tab. This is an implementation wait. |
| `requiresResultOf` | A milestone needs a specified output at its proper authority and coherence point. A Desktop session uses the credential delivered on its stream while the stream remains live. Full producer completion is a separate assertion. |
| `mustPrecede` | Two named milestones have a justified order. For an ordinary Save, the file provider's verified receipt precedes publication of that newly saved generation. Targeted recovery establishes the actual generation through its own binding proof. Record whether the constraint is semantic, implemented or imposed by a resource. |
| `mayOverlapWith` | Overlap is permissible under stated admission, delivery, cancellation and resource conditions. A separate Worker permits preparation off the writer thread. This licenses no conclusion about actual simultaneous progress or savings. |
| `mayDeferUntil` | A named outcome can complete before work is performed and obligations allow deferral to a specified later trigger or deadline. Saved publication can follow file receipt while pending coverage is reported accurately. |
| `blocksOutcome` | The named outcome requires a condition or result that has yet to become eligible. Pending publication can block a successful exact read of that token while a stale or unavailable reply can complete. |
| `sharesExecutionResource` | The named work uses a particular resource, with capacity and arbitration qualified where known. The native delta runs synchronously on the host writer thread. Sharing an API or a Promise does not establish resource ownership or actual contention. |

## Evidence and reliability

Classify consequential claims separately. **Source-established** means the pinned implementation or authority contract establishes the edge under stated preconditions. Say which of those premises applies. **Observed** means the pinned witness establishes an actual event, order, counter or timing within its measured scope. **Inferred** joins independent premises and states what could contradict the inference. **Proposed** introduces a possible policy or scheduling alternative. **Unresolved** names missing evidence. A semantic prerequisite, a control or data dependency in this executable, an observed order and an enforced resource order may agree. Each needs its own evidence. An observed order alone cannot show that changing the order is unsafe or beneficial. [Semantic Triangulation](../constitution/semantic-triangulation.md#1-principle-of-semantic-triangulation) · [Semantic Non-Entailment](../constitution/principles.md#semantic-non-entailment)

A critical path is an outcome-relative chain of dependent work and waits that determines completion under specified execution conditions. A **source-established dependency path** says what currently gates an outcome. A **measured critical path** establishes which realized chain determined its completion in a particular run. A **hypothetical path** relies on declared scheduling, workload or resource changes. Use these rules to distinguish them.

1. Bound the actual execution between named milestones. Trace semantic prerequisites and actual producer/consumer and wait edges. At a join keep the competing prerequisites, including a queue, scheduler, synchronization or transport wait if evidence shows it delays eligibility. Track shared-resource order where it was enforced. Unroll only the observed bounded retries and identify which attempt or cancellation belongs to that outcome.
2. Use a common monotonic origin within an environment. Join different environments by request, generation or occurrence identity and a proven timing relationship. Put nested or overlapping spans on separate rows and count elapsed time only once. An HTTP request span may contain a host turn and its waits. Browser, Node, Worker and automation origins cannot be subtracted directly. Service wall time may still hide blocked or descheduled intervals.
3. Claim a measured critical path only when interval evidence establishes which prerequisite finished last at relevant joins and accounts for blocking waits and resources on the proposed chain. Identify equally determining paths where warranted. In a documented fixed model, slack is the allowable delay at a milestone before the named outcome moves, given those dependencies and resource assumptions. Calculate it only when weights and competing paths are supported. Use actual workload and outcome equivalence when comparing. A timed span is neither a CPU profile nor a counterfactual speedup.
4. When the evidence is incomplete, report supported chains and the earliest unresolved boundary. Name the smallest observation that would discriminate between plausible alternatives and what would falsify the proposed attribution. A confidence label cannot replace a missing edge or timestamp. [Workspace example](../verification/semantica-temporal-flow-i/workspace-restore.md) · [Save example](../verification/semantica-temporal-flow-i/save-to-cardex.md)

### Tiny illustrative dependency graph

Assume fixed durations in milliseconds, a join that needs both results, and negligible coordination. The right-hand resource adds measured or otherwise established serialization in this example's stated model. These are illustrative weights.

```mermaid
flowchart LR
  subgraph Sep["Two eligible execution resources"]
    A["Admission · 2"] --> B["Check binding · 4"]
    A --> C["Prepare view · 3"]
    B --> D["Deliver · 1"]
    C --> D
  end
  subgraph One["One resource with enforced binding-first order"]
    E["Admission · 2"] --> F["Check binding · 4"]
    F -->|resource order| G["Prepare view · 3"]
    F --> H["Deliver · 1"]
    G --> H
  end
```

With separate resources the binding branch determines delivery at `2 + max(4, 3) + 1 = 7 ms`. The view branch can slip by 1 ms. Under binding-first serialization delivery occurs at `2 + 4 + 3 + 1 = 10 ms` and both steps have zero slack for that execution order. The view's semantic inputs did not change. If “one resource” were only a guess, the 10 ms result would remain hypothetical.

## Glossary

- [Coherence cadence](glossary.md#term-coherence) — The stage or frequency at which a result must agree with its authority.
- [Witness](glossary.md#term-witness) — A scoped observation tied to source, executable and workload.
- [Publication](glossary.md#term-publication) — The point at which a result is made available to an eligible consumer.
- [Representation Contract at its source](https://github.com/argimenes/mutable-os/blob/9321121cd5df5b89f0ad06164734792308bd2aae/metamorphosis/ontology/resource-model.md#representation-contract) — The guarantee a particular form supplies to a consumer.
