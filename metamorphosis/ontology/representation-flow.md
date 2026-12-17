# Representation Flow and Acquisition Semantics

**Accepted documentary ontology · 16 December 2026.** The Human Architect adopted the Representation Contract and its use in design and implementation walkthroughs. [Acceptance](../verification/semantica-representation-flow-i/acceptance.md) It extends the existing [resource passports](resource-model.md#representation-contract) and [identity and lifecycle matrix](identity-lifecycle.md). Current Chrysalis realizations are in the [Atlas assessment](../atlas/representation-flow/README.md). A formal relation syntax or automated checker is a separate decision. [Commission](../verification/semantica-representation-flow-i/commission.smp#ExperimentalVocabulary)

## Operation contract

An acquisition begins with what a consumer needs to observe, do or commit under its authority. Name that intention, then state the needed and delivered forms. Record outputs including effects, a receipt and any qualifying absence. A language parameter may merely be a locator. A `void` drawing response may still install an occurrence effect. A Save can produce an acknowledged native image and checkpoint, plus optional pending derived work. These outputs have different consumers and coherence points.

| Field | Record the distinctions that matter |
| --- | --- |
| Representation Contract | Qualified referent and form, generation or observation revision, resident owner/execution environment, authority, fidelity and completeness, admission evidence, eligibility and lifetime. For coordinate data include unit, origin and applicable revision or occurrence. |
| Required input and actual output | Which consumer needs which guarantee and why. Identify actual effects and their coherence points, including an eligible refusal, missing result, stale/partial finding, no effective mutation, or intentionally absent output. |
| Operation scope and ordering | Existing source symbol/site, producer and receiver, required grants, binding, patch or snapshot eligibility, mandatory ordering and separately deferred work. Indicate what retires the work and who can still receive its result. |
| Work and evidence | Requested extent and scaling unit. Distinguish file/SQL/network retrieval, decoding/verification, transformation, traversal, allocation/copy, publication, mount and retention/release. Classify claims as source-traced, witnessed, estimated or proposed at an exact revision. |

Review admissible paths in this order of reasoning: check authority and the appropriate qualified referent, identify suitable resident or in-flight work, then reuse, transform or retrieve whatever fulfills the need at the lowest justified total cost. Actual operation order can differ. A legitimate host must validate an untrusted wire value it receives. A consumer's prior admission can suffice only if it proves the actual representation/version and safety obligations the next boundary relies on. A file token, checkout hash, runtime epoch, native owner revision, commit notice sequence and frame damage version each prove different things. A successful lookup carries no extra grant.

## Detached values and live capabilities

**Architectural clarification · 17 December 2026.** Use an existing detached JSON-compatible value, or an economical local projection of it, where it satisfies the consumer's demand. Its narrow shape makes the needed identity, provenance, revision, coverage or display properties inspectable. An observed value describes the particular eligible observation. Obtain current actionable capability through the applicable owner or Gateway when the operation requires it. Recheck its admission after a wait under that owner's contract. A live bound action or registration is a scoped executable capability and retains its owner and lifetime.

Pass suitable in-process values directly. JSON compatibility does not require stringify/parse, cloning or a new transport shape on each handoff. Justify transformation, isolation, copying, validation and encoding by an actual boundary such as untrusted wire admission, fidelity, owner isolation, transport, persistence, exact-image verification or evidenced need. Keep transient layout, filter, navigation and draft cues as plain purpose-appropriate state when retention is approved. Avoid retaining an editor, writer or hidden presentation just to remember them. Existing mutation, persistence and grant contracts still govern their own boundaries. [Decision and authority](../decisions/register.md#detached-values-and-live-capabilities--clarified-17-december-2026) · [Semantic Non-Entailment](../constitution/principles.md#semantic-non-entailment)

## Provisional relations

These words are documentation extensions. Existing code-site `consumes` and canonical `consumes` express contract or capability use. Keep those meanings and use them where they apply. A representation use can be described in the linked walkthrough with its qualifying conditions. The Atlas rows identify actual paths and separately mark candidates. [Semantica vocabulary](../semantica/vocabulary.xml) · [Existing relationships](../semantica/relationships.xml)

| Relation | Domain and range, scope | Discriminating counterexample |
| --- | --- | --- |
| consumes | Operation → representation needed for this actual execution. Record the authority and current version. A possible input is a requirement or alternative. | A filename in an API call identifies a binding candidate. It supplies no admitted Document content. |
| produces | Operation → representation, scoped effect or explicit outcome at the declared coherence point. Include the actual producer. | Returning a Save promise before file installation has produced no acknowledged file. |
| derivedFrom | Representation → source representation or observation. Include the concrete generation and the transformation's material fidelity. Keep this evidence distinct from the typed authored Document Save As provenance relation. | Matching contents or Entity names alone supply no provenance. |
| satisfies | Eligible representation → stated consumer requirement, under its real authority, lifetime and completeness conditions. | A saved Block snapshot cannot fulfill a live editor demand that includes unsaved state. |
| requires | Operation → capability or guarantee it depends on, independently of how that guarantee is obtained. | The index publisher requires an acknowledged generation. A filesystem reread is a possible recovery path. |
| reuses | Operation → available representation it actually consumes, with an explicit validity and eligibility basis. A proposed candidate has no observed reuse edge. | Two readers fetching identical bytes independently are not reusing the first result. |
| retires | Operation → representation, delivery interest or effect whose availability or eligibility ends in the declared scope. | Closing a split pane retires its occurrence. Another live pane can retain the writer. |

**State, causality and policy.** A stored revision is state. Committing and publishing it are events. A callback on an ordered stream is scoped observation of that event. A requirement such as “validate current grant before delivery” can be mapped even where the observed implementation delivers no result. Put proposed improvements next to their AS-IS witness explicitly. A relationship in Markdown implies no runtime object or new canonical graph edge.

## Cost, order and review prompts

When a representation change can materially affect readiness, join the producer and consumer already in the walkthrough to the named outcome and its actual eligibility point. Use the [Temporal Contract](temporal-flow.md#temporal-contract) for consequential dependencies and waits. Compare avoided work separately from elapsed time, using equivalent generations and outcomes. [Workspace restore](../verification/semantica-temporal-flow-i/workspace-restore.md) · [Save-to-CARDex](../verification/semantica-temporal-flow-i/save-to-cardex.md)

Computational work conservation preserves useful completed work when validity, lifetime, maintenance and total cost justify the retention. It applies [NonRediscovery](../semantica/entities.xml#NonRediscovery) to results and uses [Conservation of Semantic Granularity](../semantica/entities.xml#ConservationOfSemanticGranularity) for coherent exact changes. [Demand Proportional Computation](../semantica/entities.xml#DemandProportionalComputation) governs optional work. [Computational Coherence](../semantica/entities.xml#ComputationalCoherence) governs observations at the right cadence. The constitution states [Representation Reuse](../constitution/principles.md#representation-reuse) and [Residency Before Reconstruction](../constitution/principles.md#residency-before-reconstruction).

Use authority before delivery, current residency before unnecessary reconstruction, actual file acknowledgement before publishing that saved generation, and the correct coherence point before observer delivery. Separate necessary prerequisites, independent opportunities and incidental sequence. A Promise on one event loop does not establish thread independence. Enqueued Layout, Read and Paint work depends on its actual host-frame cadence. Independent work may overlap only when the actual environment and cancellation model allow it. [Frame contracts](../constitution/coherence-cadences.md) · [Rendering Atlas](../atlas/representation-flow/presentation.md)

| Review prompt | Ask what evidence would discriminate |
| --- | --- |
| Redundant Reconstruction | Could a compatible admitted object or still-live instance satisfy the same consumer? The first verification runtime and the final writer can be different obligations. Compare their actual work. |
| Representation Discard | Is a completed useful image or checked delta thrown away before a later stage recreates it? A detached result may need to be retired when its grant ends. |
| Late Residency Resolution | Does a verified existing binding or in-flight operation become visible only after a full read? Eligibility checks can still be necessary before borrowing it. |
| Unnecessary Materialisation | Can a requested fragment, descriptor or currently visible occurrence be served without creating a whole native/presentation runtime? A caller requiring an editable live owner can need the wider unit. |
| Authority Reverification | Does the second check prove a new guarantee, trust boundary or current generation? A host integrity check after browser validation or an exact recovery check can be required. |
| Excessive Acquisition | Does actual work scale with unrelated Documents, Blocks or views? A genuinely corpus-wide discovery or establishment may justify its declared extent. |

Report both green flags and evidenced red flags. Include frequency or impact where known, the admitted reusable candidate, preservation obligations, a plausible counterexample and the narrowest authorized next decision. In the absence of a representation with sufficient proof, mark the reuse question unresolved. Keep actual and proposed work estimates separate. [Economic review](../atlas/representation-flow/review.md)

## Glossary

- [Representation Contract](glossary.md#term-representation-contract) — Consumer-facing guarantee given the form, identity, version and authority of a representation.
- [Semantic input or output](glossary.md#term-semantic-input-output) — What significant work consumes, supplies or observably changes at its coherence point.
- [Witness](glossary.md#term-witness) — A scoped observation tied to source, exact executable and workload.
