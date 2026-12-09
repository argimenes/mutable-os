---
id: DEVELOPMENT-THROUGH-ARCHITECTURAL-LEVERAGE
model: TO-BE
status: authorised
---
# Development Through Architectural Leverage

**TO-BE · authorised development policy · 8 December 2026.** Choose the next feature by the reusable capability it forces Mutable to supply. A Grid makes directional navigation testable. A second list arranged vertically may add a useful product feature while teaching little about navigation. Once a capability has passed its public contract tests with a representative consumer, schedule the next unresolved capability. Product recovery has its own acceptance decision. [Chrysalis roadmap](../specifications/chrysalis-i/roadmap.md)

## Bilateral Contract Qualification

**Mock the implementation, not the contract.** A mock may control domain data, timing and faults. Both first-party and independent providers register through the actual public boundary, receive actual scoped context, and exercise the real admission, publication and teardown paths. Name the capability, its qualifying consumer and the eventual production application separately in the ledger. Use a real implementation for invariants a fixture cannot establish, such as durable file replacement across restart. [Capability Ledger](../atlas/capability-ledger.md)

| Question for review | SDK obligation | Provider obligation |
|---|---|---|
| What may this provider do here? | Expose target identity, supported operations, authority, current revision and a scoped lease. State which context is absent in a headless call. | Declare requirements. Return unsupported, decline or request a permitted operation when context is insufficient. |
| Who owns the result? | Give the provider read-only inputs and one route for an authorised mutation. Publish the accepted owner Delta and expose current versus revision-specific reads. | Return candidates or typed intent. Keep provisional UI local. Use the public command and its receipt for a durable edit. |
| What survives suspension or close? | Identify request, owner revision and mount generation where applicable. Signal cancellation and reject stale installation, including after reuse of the same address. | Release subscriptions, active work and surfaces. Handle cancellation even when the underlying operation finishes later. |
| What happens on failure? | Define refusal, retry, uncertain completion and recovery at the owner. Isolate a failed subscriber. Let other consumers continue. | Distinguish empty, unsupported, cancelled and failed outcomes. Retry only from valid context and report partial or uncertain effects. |
| Can another implementation replace this one? | Provide the same discovery, binding, permission and lifecycle mechanisms to each provider. Document dependencies visible at the boundary. | Satisfy the same externally observable outcomes with different internal data or algorithms. |

**Worked qualification for I4.** A fixture supplies a short list of names. A second implementation returns the same choices from a different source and can delay a reply. Give a shared conformance suite only a provider factory and the public SDK host. Register each provider, enter mention mode through the gateway and capture the occurrence, selection, owner revision and request identity. Issue two lookups and complete the older one last. Repeat after Escape, blur, provider withdrawal and remount. Assert zero stale suggestions, commits and retained leases. Select a current result through a discoverable typed command and observe one admitted edit in the peer. Exercise empty results, refusal and provider failure, then restore focus and retry. The harness may control completion order and inspect public receipts, counters and the visible result. The same suite can later accept a graph-backed provider. A persisted entity reference and its provenance have a separate I8 oracle.

**When a test exposes a gap**, record the failing scenario, provider expectation, missing SDK guarantee and owning increment. Correct the public contract at its owner, then rerun the same test against both providers. A second implementation that needs a core switch or a private handle leaves substitution unqualified. Preserve the fixture if it remains a useful regression test. At phase review record the tested revision, import and mutation paths, work through drained callbacks, failures discovered and their disposition. [Extensibility Boundary Integrity](principles.md#extensibility-boundary-integrity)

## Glossary

- [Owner revision](../ontology/glossary.md#term-revision) — In Chrysalis the number of an accepted owner publication.
- [Capability](../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
- [Correctness oracle](../ontology/glossary.md#term-oracle) — An independent way to compute an expected result, such as applying scalar edits to a plain array.
- [Qualification](../ontology/glossary.md#term-qualification) — Checks and evidence used to judge whether the stated requirements were met.
- [Command](../ontology/glossary.md#term-command) — A request to perform an operation.
- [Entity / Mention](../ontology/glossary.md#concept-entity) — An Entity is an identified referent. A Mention is source evidence that particular wording or an authored range refers to it.
- [Model status](../ontology/glossary.md#term-model-status) — AS-IS identifies traced behaviour at a stated baseline, TO-BE describes a proposed design, and TRANSITION relates an existing mechanism to the outcome under review.
