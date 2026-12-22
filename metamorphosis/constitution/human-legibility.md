# Human Legibility and Design Assurance

Mutable source communicates a working theory to the next developer. A qualified implementation preserves the mechanism, the reason for choosing it, the assumptions that make it correct and the guarantees its callers depend on. A developer with the repository and a debugger must be able to understand, maintain and extend it independently. Prefer clarity to brevity subject to demonstrated runtime requirements. This standard applies from Chrysalis through Mutable, including experimental hosts and qualification code.

## Design Inspectability

A competent developer must be able to evaluate the suitability of a design from the repository. Start with the caller's problem and the component's responsibilities. Distinguish complexity inherent in the domain, work required to meet a measured bound, and complexity introduced by the organisation of the implementation. Remove the last where behaviour, identity and cost can be preserved. Record redesigns that would change an established contract for an architectural decision.

Define a concept by what it represents and why a caller needs it. Its definition should remain meaningful if the representation changes. Then identify the admission record, live handle, cached index, numeric snapshot, wire value or mounted view used at a particular boundary. Introduce the caller’s purpose before explaining encoding, data structure or optimisation.

Qualify nine dimensions together. Lexical and terminological review covers names and shared vocabulary. Semantic review checks what each concept and contract promises. Algorithmic and structural review tests the reasoning and placement of each responsibility. State, dependency and data-flow review traces who owns, borrows, changes and observes each representation. Design review judges whether these choices fit the caller and the workload.

### State topology and coherence

For each foundational component, keep a concise table or diagram in its Architectural Atlas passport. Identify authoritative and derived values, borrowed and cached references, history and preparation-only data. Trace the readers, writers, invalidation and release of each group. At the declaration or maintenance site describe which invariants hold continuously and which hold at a named coherence cadence. Show permitted intermediate states and the boundary that hides them. Explain why an inverse index, cached total or duplicate address earns its maintenance cost. Include a small example when index origin, identity or replay direction changes. For each substantial collection, cache, index or projection, disclose its truth source, resident environment, construction trigger, growth or bound, eviction or release, restart behaviour and existing storage alternatives. [Persistent Corpus Index Principle](principles.md#persistent-corpus-index-principle)

### Dependency and parameter review

Review every constructor, function, method and substantial callback with more than six parameters. Follow the caller and count dependencies hidden in closures, object fields and pass-through services even for short signatures. Ask which arguments describe one domain value, which grant authority and which exist only for one transition. Narrow a dependency at its consumer or extract the responsibility that actually owns it. Retain a larger signature when independent, necessary inputs are clearest there and record that judgment. Test a change with real callers, including extension authors.

### Flow, failure and debugging

Follow a successful operation from admission through installation, index maintenance, history and first observation. Trace refusal, replay and release separately. Place breakpoints at the earliest decision that can distinguish invalid input, stale state and an inconsistent projection. Preserve meaningful error and publication contracts. Keep optimisations with their workload, units and evidence, identifying uncalibrated thresholds. For SDKs give a representative extension and distinguish a provider's obligations from a consumer's lifetime and revision requirements.

### Qualification evidence

Reopen the inventory at the actual source revision. For each substantive file record applicable design axes, parameter and capture decisions, references and outstanding defects. Justify exceptions separately. Preserve generated evidence. Establish a control before reform, compare oracles and deterministic work, and report timing variability and incomplete checks. Independent readers inspect both selected and reproducibly sampled files using only repository material, identify a caller, failure breakpoint and extension boundary, then revisit deficiencies after reform. Distinguish examination, verification, independent review and human acceptance in the ledger.

## Writing a change

- Give each substantial module an owner and a caller. Identify which state is authoritative, which identities survive an edit and who releases subscriptions, caches and acquired resources.
- Name positions in the units used at their boundary. A scalar gap, a UTF-16 DOM selection and a page-local array index can all be numbers in the same operation. Explain where conversion rejects an invalid position.
- Make preparation, installation and first external observation visible in the source. Explain why intermediate state is safe and where failure is still reversible. Put meaningful transitions on separate debugger lines.
- Document expensive reads. Say what a cold read allocates, what a hit reuses, what invalidates it and what the worst case traverses. Use workload evidence for performance claims.
- For a surprising threshold, name its unit and classification. Record evidence for the choice or acknowledge the missing calibration. Share a policy only when both callers must preserve the same decision.
- For an extension, explain registration, authority, success and refusal, withdrawal and the lifetime of supplied handles. For a test, name the scenario and the failure its oracle distinguishes. Keep historical oracles independent.
- Scale the explanation to the decision. A clear accessor may need only its type. A comment describing a loop line by line provides little help in diagnosing a broken invariant.

## Review exercise

“Copy left and right” leaves a maintainer guessing which objects can be recreated. “Transfer materialised Cells from the surviving prefix and suffix so references held by a reader stay valid. Leave inserted slots empty until requested” supplies a falsifiable guarantee. A test can hold a Cell on either side, splice between them, compare references and count allocations.

“Use 1024 for performance” mixes two decisions. Text leaf capacity counts UTF-16 units and limits local coordinate work. The directory spread cutoff counts entries passed as arguments and bounds a JavaScript call. A reviewer should be able to change one policy without changing the other.

At qualification, ask a fresh reader to trace an ordinary edit, an exceptional path and a release using repository evidence. Record their breakpoint, observed guarantee and remaining questions. Run the affected oracle and bounded-work checks, and compare like-for-like workloads when changing performance-sensitive code. Approval requires both the trace and the evidence.

## Cumulative Engineering Intelligence

Every implementation should improve the conditions under which subsequent implementations are developed. Preserve the purpose, constraints and rationale of each significant decision in source so successive human and artificial developers inherit a working understanding. When an invariant changes, update the explanation and its executable witness together.

## Architectural walkthroughs

Write or update a concise, purpose-first walkthrough when an operation crosses a significant architectural boundary. Trace one actual caller’s intention through the authority that admits it, the transformations it performs, the durable and derived representations it produces, and the result the caller can observe. Follow a material refusal or failure through recovery. Include lifetime and freshness when they affect the result, and link the actual entry points and owning code.

Identify what was observed in the baseline, what the architect approved, what the candidate implements, and what the focused witness demonstrated. Use the walkthrough to check whether the journey is coherent across layers. Keep procedure-level pseudocode alongside the implementation it explains.

Use the Standoff Persistence I Save-to-CARDex walkthrough as the reference exemplar. Match its clarity about the observed baseline, approved outcome, responsibilities along the caller's journey, and failure and recovery. Link the implementation and evidence directly, and choose a form suited to the operation. [Save-to-CARDex walkthrough](../verification/standoff-persistence-i/walkthrough.md)

### Architectural timelines

When a significant design changes blocking, ordering, cadence or readiness, identify the outcome, dependency milestones and shared resources in the existing walkthrough. Use the [Temporal Contract](../ontology/temporal-flow.md#temporal-contract) to distinguish required results, implemented waits, observed ordering, enforced resource constraints and proposed schedules. Mark unallocated waits. A numerical critical path or latency claim needs comparable interval and dependency evidence. Keep routine local helpers within their owning explanation.

Show when each stage of a significant process becomes eligible and what the caller can observe. For Save, load, discovery, transclusion, Undo/Redo, adoption, activation, viewport and agent actions as applicable, identify intention, caller, runtime, authority and boundary. State representations, reads and writes, blocking or deferred work, freshness, failure and outcome. Trace a Gateway’s semantic contract through the actual browser, transport, host and storage entry points. Attribute measured durations to their stage and environment. Keep an unmeasured stage explicitly unmeasured. The [Save-to-CARDex exemplar](../verification/standoff-persistence-i/walkthrough.md) illustrates reader legibility. The [retrospective timelines](../verification/native-index-persistence-i/as-is.md) examine the economic behaviour of that executable.

At each read, decode, admission, projection or instantiation step name the incoming and outgoing representation, owner, environment, generation and consumer. Identify which earlier representation can be reused, when a resident hit or in-flight join is checked, what state survives delivery, and why any equivalent repeated operation is needed. Attribute full and partial reads, transfer, validation, copies, runtime construction and first visible presentation separately. Use a cold or affected-generation control and an eligible resident control where one discriminates the cost. [Representation Reuse](principles.md#representation-reuse) · [Residency Before Reconstruction](principles.md#residency-before-reconstruction)

## Pre-implementation algorithm disclosure

A walkthrough follows the caller. A timeline orders observable moments. An architectural algorithm states the selection, comparison, invalidation and mutation strategy. Local pseudocode explains the implementation in its source. A Semantica obligation states what a caller or owner can rely on.

Submit purpose-first pseudocode for significant operations before construction. Name inputs, outputs, boundaries, principal steps, unit of work, reads, writes and deletions, data residency, scaling dependencies and failure. Identify existing mechanisms considered, explain necessary broad work and state economic obligations with a discriminating witness. After construction link the approved design to the actual source and disclose deviations. Scale detail to the decision. [Human Approval II](../semanticate/README.md#human-approval-gates)

For every architecturally significant operation, state the caller's semantic need, its required input representations and authority, and the observable outputs, effects or meaningful absences at the governing coherence point. Record eligibility, provenance, lifetime, the scaling unit of work and the reason for any repeated material operation. Include these obligations in the existing contract, algorithm or walkthrough. When a significant path changes, update the affected source anchors and adjacent producer/consumer links. Use the accepted documentary convention in existing documentation and source stand-off. [Representation-flow convention](../ontology/representation-flow.md#operation-contract) · [Chrysalis Atlas](../atlas/representation-flow/README.md)

### Collection retrieval and cache design review

Apply [Bounded Retrieval by Default](principles.md#bounded-retrieval-by-default) and [Scoped Cache Coherence](principles.md#scoped-cache-coherence) in the existing design and qualification review for new or materially revised collection queries. Record these decisions in the owning contract, algorithm or walkthrough.

- Identify the caller's actual eligible demand, expected cardinality and growth, owning default visit/page budget when omitted, real work and allocation before a returned page, response bytes, total required discovery, retained state, concurrency and cancellation. Show continuation across sparse or empty steps and how exact identity, order, authority, consistency and completeness survive. Distinguish a step budget from a total discovery limit.
- For an explicit bulk or collective acquisition, establish why the complete requested dataset or projection is independently required and why bounded retrieval or incremental acquisition is inadequate or less economical for that demand. Identify actual growth, worst relevant allocation, filtering/sorting, transport, retained bytes, concurrency, reuse, invalidation and exceptional-large-input behavior. Supply discriminating evidence where consequential and record the applicable human approval or deferred disposition in the existing design record. Justified singleton and complete authorial reads retain their contracts. Existing compatibility bulk methods retain their applicable contracts. A new or revised caller needs its own demand justification.
- For retained representations, identify the owner, exact query/identity and scope, source revision or observed generation, actual dependencies, snapshot/current meaning, acquisition and eligible reuse checks, residency and eviction, affected invalidation or incremental update, independent valid representations, retirement and release. Distinguish eviction from loss of authority. Describe a real coarse validity boundary where finer knowledge is unavailable. A cache hit supplies no remedy for unjustified cold work or an expired grant.
- Derive proportionate qualification for actual underlying work and bytes, default/continuation and complete versus partial results, cold/warm reuse, relevant and irrelevant changes, mutation upkeep, stale or retired delivery, and release. Compare the underlying work as relevant and unrelated data grow. A page facade that acquires the full collection and a cache returning apparently successful retired observations are discriminating failures.

Use the existing Human Approval II and qualification process for these decisions. [LER I-004 approved design and exceptions](../verification/ler-recovery-i/final-design-review.md#normative-delta-and-review-control) and [qualified materialisation](../verification/ler-recovery-i/implementation-review.md) illustrate the demand-specific application. The linked [Semantica composition](../semantica/coherence/demand-scoped-retrieval.sexp) is an inspectable documentary expression.

## Source and acceptance requirements

Begin each substantive module with its architectural role, collaborators and ownership. Describe the lifetime, representation and invariants of nontrivial structures before presenting their maintenance algorithms. Give significant functions, including local callbacks, a contract visible before their bodies. State what the inputs measure, what the result means, what may change or fail, who may observe the change and what work it can require. Use an example where coordinate conversion, branching semantics or ownership would otherwise require mental simulation.

Express a substantial algorithm in inspectable stages. Name both sides of a conversion or transfer. Separate intermediate computation from authoritative writes when they need different breakpoints. Document policy units, evidence and uncertainty at the decision site. Preserve independent test oracles and proportion the explanation to the engineering decision.

For qualification, give a fresh reader the name, signature, documentation and immediate context before showing the body. Ask them to predict purpose, inputs, result, effects, assumptions and guarantees. Compare their prediction with the body and an executable example. Record affected functions and source references, including a random inspection. Return a failed file for revision, then repeat the reading. A trivial-file exception requires a specific reason and independent agreement.

Include a Glossary in each human-maintained file. Explain specialised terms briefly in their local context and link their stable identifiers in the [project glossary](../ontology/glossary.md). Explain the coordinate unit, origin and lifetime wherever a term has several meanings. Keep schema-valid documentation in configuration files and preserve generated artifacts as evidence. Check glossary references alongside function contracts.

A significant function’s name must identify its action and the object or unit it acts on. Test the name and signature before reading the comment. For example, getOrMaterialiseCell signals a possible allocation, and reconcileCellsAfterTextReplacement identifies a projection update after a committed edit. Keep established SDK entry points compatible and give their internal implementations descriptive names.

Check real callers as well as definitions. Start significant function documentation with what the operation does for its caller. Follow with conditional work, units, effects, lifetime and rationale. Document each nontrivial data member at its declaration, including private state, union branches, SDK descriptors, event and persistence fields. A counter must identify the event and unit it charges, its exclusions, and whether it is cumulative or a current quantity. Verify these statements against the writer of the field.

## Semantic Transparency of Identifiers

Read a representative caller with the callee's body and comment hidden. The receiver, operation name, arguments and use of the result should reveal what is being requested, who owns the state and whether a significant allocation, mutation, publication or release can occur. Select terms from the [implementation verbs](../ontology/glossary.md#verb-get). Keep compatibility names at public boundaries and explain their specific semantics there. Follow the call through the implementation to verify the prediction.

## Terminological Coherence

Prefer one name for one concept within a subsystem. Investigate apparently interchangeable terms against the representation and its callers. Record a historical alias when it explains existing evidence. Distinguish names used differently by adjacent domains, such as a Cell page, a text leaf and a PDF source run. Give new definitions stable identifiers and check links and duplicate IDs during qualification.

## Local Comprehension, Central Elaboration

Each local Glossary supplies a short, concrete meaning at the point of use and a link to the central definition. The central entry records shared vocabulary, related concepts and distinctions. The function contract explains what this operation does with those concepts and why. For example, the glossary defines scalar indices while the Cell lookup explains when it reads a whole page and returns the exact existing object.

## Interface and data member legibility

Inspect significant fields individually in interfaces, type aliases, union variants, classes and private structures, as well as config, input, output, event, mutation and persistence records. Explain units and coordinate frame, authority and mutability, valid ranges, sentinels and relations to neighbouring fields where applicable. Identify when the producer sets or releases the value and which consumer relies on it. Prefer declaration-site documentation visible in IDE tooltips. A type-level narrative establishes the shared invariant; a member comment must explain what its type alone leaves ambiguous.

Test counter names against a real increment and a case that contributes zero. Record whether the number measures operations, elements, references, comparisons, bytes or live resources and when it decreases or resets. For a compatibility key whose name is less precise, keep the wire or SDK name and document its exact charge. Include member-level evidence with the call-site and behavioural checks.

## Glossary

- [State topology](../ontology/glossary.md#term-state-topology) — the relationships among a component’s authoritative, derived, historical and transient values, including who maintains them and when they must agree.
- [Design Inspectability](../ontology/glossary.md#term-design-inspectability) — the ability to evaluate a design from its source, evidence and associated architectural records.

- [Correctness oracle](../ontology/glossary.md#term-oracle) — An independent way to compute an expected result, such as applying scalar edits to a plain array.
- [Text leaf](../ontology/glossary.md#term-leaf) — One bounded string in the TextBuffer directory, with its own index of supplementary scalar positions.
- [Qualification](../ontology/glossary.md#term-qualification) — Checks and evidence used to judge whether the stated requirements were met.
- [UTF-16 code unit](../ontology/glossary.md#term-utf16-unit) — The 16-bit unit used by JavaScript strings and DOM text offsets.
- [Mutable](../ontology/glossary.md#term-mutable) — The authoring environment and SDK investigated by Project Metamorphosis.
- [Text gap](../ontology/glossary.md#term-text-gap) — A boundary between scalars, including the two ends of the text.
- [Astra Assembly](../ontology/glossary.md#term-astra-assembly) — The project’s name for source whose compressed form conceals a significant operation’s purpose, units, decisions or effects.
- [Cumulative Engineering Intelligence](../ontology/glossary.md#term-cumulative-engineering-intelligence) — The principle that source should preserve the engineering knowledge needed by subsequent developers.

- [Bounded work](../ontology/glossary.md#term-bounded-work) — actual work, allocation, transport and retained state in relation to eligible demand.
