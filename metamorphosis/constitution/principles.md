# Constitutional principles

**01 · Mutability. Same Thing. Many Forms.** A researcher may rename a person, rearrange a publication or reinterpret a passage while retaining what still identifies it. A quotation, an exchanged contribution or a preserved historical state can owe its meaning to being immutable. The choice of what survives each transformation belongs in the resource's passport. [Phase III directive](phase-iii-directive.md) · [Transformation witnesses](../atlas/mutability.md)

## Principle of Semantic Triangulation

**No single perspective upon a concept exhausts its meaning, and agreement upon terminology does not establish agreement upon understanding.**

Human and AI contributors must recognise that their interpretations are informed by prior experience, intellectual traditions, established practices, metaphors and often unexamined assumptions.

Where the interpretation of a fundamental concept has consequential architectural implications, contributors should explore that concept through multiple lines of inquiry, including its purpose, behaviour, relationships, boundaries, history, analogies and counterexamples.

AI contributors must actively seek to expose consequential differences between their understanding and that of the human architect, rather than treating apparent agreement or familiar terminology as sufficient evidence of conceptual alignment.

Questioning is reciprocal. The human architect should endeavour to communicate the rationale and historical experience underlying architectural decisions. AI contributors should question their own presuppositions, articulate alternative interpretations and seek clarification before formalising consequential assumptions.

Particular attention should be paid to familiar concepts whose meaning within Mutable may differ from their conventional meaning elsewhere.

The exercise must remain proportionate to the consequences of misunderstanding. It is an intellectual practice, not a compulsory bureaucratic procedure.

Where a significant misunderstanding is discovered, its nature and remedy should be preserved in the project's shared semantic knowledge so that subsequent contributors may benefit from that discovery.

Inspired by I. A. Richards' practice of Multiple Definition and his conception of rhetoric as the study of misunderstanding and its remedies.

The [practical directive](semantic-triangulation.md) connects this principle to the architect-confirmed domain meanings and to Architectural Mandate.

## Principle of Architectural Mandate

**The ability to justify an architectural mechanism does not, by itself, confer authority to introduce it.** Before undertaking substantial inferred machinery or making it a requirement, bring the concrete use, alternatives, cost and risk of deferral to the human architect. Ordinary engineering judgement and established security, correctness and integrity obligations continue to apply. [Scope and examples](semantic-triangulation.md#2-principle-of-architectural-mandate)

<a id="semantic-non-entailment"></a>

## Principle of Semantic Non-Entailment

Sharing a capability, representation, behaviour or structure does not by itself establish shared semantic identity, ownership, authority, lifetime or obligations. Establish each relationship on independent grounds. Internal encoding conventions establish the units of an implementation. The intended public meaning needs its own authority.

Semantic Triangulation tests the interpretation from independent perspectives. Architectural Mandate determines when human authority is needed. Explicit Instrument Awareness allows a participant to recognise a named Instrument through an explicit contract, within its own authority and lifetime. Apply Proportionate Rigour by spending effort in proportion to the consequences of the inference, using the existing requirements gate. [Semantic Triangulation](semantic-triangulation.md) · [Explicit Instrument Awareness](#explicit-instrument-awareness) · [Requirements gate](../semanticate/README.md#human-approval-gates) · [Shared ontology](../ontology/glossary.md#principle-semantic-non-entailment)

## Policy Before Constraint

Default to expressing an authoring choice as policy in the operation that offers it. Constrain the underlying model for that choice only as a carefully reviewed exception with specific domain justification. Preserve genuine identity, representational validity and authority obligations. [Human disposition](../verification/document-instantiation-ii/commission.smp#Policy-Before-Constraint)

## Authorial Agency over Semantic Infallibility

**Human Approval II · review branch.** Authors may make, revise and revoke commitments even when they appear mistaken, incomplete or contradictory. Admit the authorised act under actual permissions, ownership, valid representation, genuine reference obligations and coherent history. Explain genuine failures. Advice about meaning cannot veto an eligible act or silently replace it with a correction, classification or detachment. Structural integrity protects identities and relationships. Operational integrity protects permission, atomicity and replay. Intellectual correctness belongs to the author. No new access follows.

[Human authority](../verification/gloss-mode-local-references-i/authorial-agency.smp#Agency) · [Approved distinctions](../verification/gloss-mode-local-references-i/approval-ii.smp#AgencyAndSource) · [Admission and discriminators](../verification/gloss-mode-local-references-i/source.alg.md)

## Authority and coordination

**Identity, ownership, authority, presentation and activation must never be implicitly conflated.** A saved identifier names a participant across launches. Its current grant admits an operation for one lifetime. A Window, an active Application and a contextual publisher can have different owners. Record the relationships and test the refusal when only identity is shared.

**Permission and independently governed source eligibility must remain coherent until the actual effect is admitted, unless an explicitly authorised grant establishes a different lifetime.** Command submission is distinct from effect admission: the receiving authority may refuse a submitted command when its admission conditions are not met. This principle does not require separate caller-side preflight checks. [Original Q01 disposition](../verification/anamnesis-ii/command-authority-q01-disposition.md) · [EXEGESIS-I-004 acceptance](../verification/exegesis-i/authority-capabilities/acceptance.md#q01-actual-effect-admission)

**Document referential independence.** An authored reference records the intended referent and survives authorised changes to its containing Document. Referent availability belongs to the Knowledge reader. A missing, retired or unavailable target leaves the Document valid, mutable and saveable. Knowledge retirement leaves the authored reference intact. Canonical record constraints govern records within their own persistence authority. [Codex Semantic Ontology](../ontology/codex-semantic-ontology.md) · [Semantica obligations](../semantica/revisions/emergence-iib-final.xml)

**Centralise coordination. Distribute responsibility. Localise state.** The host orders group retirement and Cabinet transitions so a veto preserves coherent state. The route service owns reservations, the publisher owns its offers, and an Application owns its Components. The coordinator uses narrow contracts at the boundary where their decisions must agree. [Desktop specification](../specifications/desktop-authority.md) · [Resource specification](../specifications/resource-route-ownership.md)

Extension-first construction, Application and Block Sovereignty, platform independence and capability-based cooperation require independent providers to exercise the same entry points as bundled providers. Mutability, coherence guarantees and temporal leverage require decisions at the owning operation’s cadence. Human legibility and cumulative engineering intelligence require the callers, adverse controls and measured workloads to remain inspectable in the repository. [Qualification and responsibility map](../verification/authority-coherence/report.md)

| Order and principle | Consequence that a reviewer can inspect |
|---|---|
| **Philosophical** | |
| 01 · Mutability | State what changes, what survives, the effect on references and how a person can trace or reverse the change. |
| 02 · Semantic Independence | Hide a style or replace its renderer. The authored meaning and endpoints survive. |
| 03 · Resource Independence | A second host opens the same resource and declares its own available workflows. |
| 04 · Provenance | A reader can distinguish the source's author, the person making an assertion and the person accepting an import. Record consequential transformations. |
| [Semantic Triangulation](#principle-of-semantic-triangulation) | Explain consequential differences in how contributors understand a concept and preserve the remedy where a significant misunderstanding is found. |
| **Architectural** | |
| 05 · Block Sovereignty | A compatible host can use a Spread's intrinsic rendering and behaviour. Specialised editorial tools may belong to an application. |
| 06 · Representational Independence | Different occurrences may maintain different editing machinery and agree on resource identity and revision. |
| 07 · Composability | Rearrange constituent Leaves or Waypoints while preserving their meaningful targets. Share composition rules where the constituents have the same invariants. |
| 08 · Local Authority | The workspace validates and orders accepted local changes. Ordinary use works offline. People primarily collaborate by deliberately exchanging material. |
| 09 · Knowledge Graph Coherence | Follow an assertion to its source across storage boundaries. Identify the authority and freshness of each hop. |
| **Engineering** | |
| 10 · Locality | Hold the edit and its dependencies fixed, increase unrelated material and count the work. |
| 11 · Latent Complexity | An inactive capability must justify its ongoing cost. When active consumers need the same geometry, one coordinated upfront measurement can cost less than several independent reads. |
| 12 · Architectural Economy | Name the caller and invariant for each dependency. Compare the simplest design satisfying both with the proposed mechanism. |
| 13 · Human Legibility and Preservation of Rationale | Source must communicate why a mechanism exists, its assumptions and its guarantees. An unfamiliar developer must be able to debug, maintain and extend it independently. Clarity takes precedence over brevity subject to demonstrated runtime requirements. Human legibility is a condition of architectural qualification. [Engineering standard](human-legibility.md) |
| Design Inspectability | Structure and documentation must let a developer judge responsibilities, dependencies, state relationships, mutation flow and lifecycle. Record how the design can fail and what evidence supports retaining it. [Authoritative standard](human-legibility.md#design-inspectability) |
| 14 · Local-first Responsiveness | Compare matched everyday tasks with Obsidian on the same device and content. Measure the additional costs of invoked Mutable capabilities separately. |
| 15 · Capability Independence | Withdraw an optional provider, reopen the resource and inspect its identity, authored material, references and provenance. Record the operations still available and the condition for restoring the others. [Constitutional directive](capability-independence.md) · [Contraction evidence](../atlas/capability-independence.md#contraction) |
| 16 · Interaction Mutability | Enter a child interaction, keep its enclosing source and operation, then confirm or cancel. Check who interprets the input, which intentions coexist and which owner admits an authored change. [Directive](interaction-mutability.md) · [Interaction cases](../atlas/interaction-mutability.md) |

The original mandate, Phase II records and new review witnesses give the reasoning behind these commitments. Implementation choices and unresolved policies remain in the decision register. [Mandate](foundational-directive.md) · [Design Intent Records](design-intents.md) · [Decisions](../decisions/register.md)

### Cohesion and variability

**Semantic Cohesion.** Place responsibilities together when they share authority, mutable state, a lifetime, an invariant or a transition that must complete coherently. Identify which decisions a coordinator owns and which it delegates. When a module grows, or a function gains dependencies or broad captures, trace the independent clusters of state and behaviour before adding to it or splitting it. Lines of code can prompt that examination. The reason to extract is an independently explainable responsibility that can operate with narrower authority.

**Justified Variability.** Identify the product or architectural requirement and caller for every supported behavioural mode, including switches, alternative paths and extension points. A temporary mode needs a purpose and an observable retirement condition. An independently supplied SDK provider can legitimately offer a different capability. Each additional mode inside Mutable's own provider needs its own justification.

Translation III illustrates both duties alongside Nexus-Oriented Engineering. The Resource Service makes the canonical admission decision once. The observer owns cancellable registrations and deferred delivery and can ask whether a registration is still eligible. It needs no power to admit a Route. Flint can handle an older provider that lacks observation, while the native provider exposes the capability consistently. A reviewer can trace each decision to its owner and each variation to a real consumer. [Translation III](../semantica/RESOURCE_SERVICE_COHESION.md) · [Nexus-Oriented Engineering](nexus-oriented-engineering.md)

### Nexus-Oriented Engineering in the editor

Property containment is a nexus point. A caller can ask whether a Cell lies between two endpoints using three current indexes. The splice that changes Cell order owns the work of repairing endpoint references and updating displaced indexes. Once it publishes the revision, a reader can trust those values. [The architect’s coding praxis](nexus-oriented-engineering.md) · [Containment contract](../specifications/core-editor.md#containment)

Geometry has a different point of coherence. A text revision can be ready for reading while its new line boxes are still pending. The mount measures the affected lines and publishes a complete layout generation for the underline, preview and hit test to share. Phase VI specifies what a reader may trust at publication. Phase VIII compares the measurement saved against the work and memory spent maintaining the cache. [Publication boundary](../specifications/block-synchronisation.md#presentation-timing) · [Phase VIII comparison](../verification/core-editor-workloads.md#frame-cost)

<a id="speedy-strengths"></a>
### Four engineering strengths to preserve from Speedy

1. **Simplicity.** Start with the Block’s master Property collection, direct endpoint references and an understandable Cell index sweep. [Containment baseline](../specifications/core-editor.md#containment)
2. **Strategic timing.** Admit input and show edited text promptly. Schedule layout-dependent presentation work at a point where the DOM reflects the edit. [Phase VI publication boundary](../specifications/block-synchronisation.md#presentation-timing)
3. **Strategic measurement.** Measure necessary Cell, line and container geometry together for the active occurrence. The first visible underline and subsequent navigation can use the same layout result. [Frame contract](../specifications/core-editor-occurrences.md#frame-pass)
4. **Strategic metadata caching.** Retain direct addresses, current text positions, and previous/current geometry for their respective lifetimes. Give each cache an owner, validity rule and release point. [Historical evidence](../archaeology/core-editor-lineage.md#strategic-measurement)

Latent Complexity asks whether work has a justified consumer. Once several consumers need the same result, measure the total cost of preparing it once and reusing it across the interaction. [Phase VIII comparison](../verification/core-editor-workloads.md#frame-cost)

The architect establishes [foundational data structure design](foundational-data-structure-design.md) as the discipline that applies this praxis to resident and durable representations. [Operation-oriented passports](../atlas/data-structure-passports.md)

### The Principle of Temporal Leverage

At an edit boundary the old text, affected endpoints and owning revision are available together. Use that occasion to maintain structural integrity and prepare the accepted change. At the next usable layout, an occurrence can measure once for several readers. Choose each occasion by the earliest point its inputs are coherent, the deadline of its consumers and the amount of work they can actually share. [Architect’s doctrine](coherence-cadences.md) · [Cadence passports](../atlas/coherence-cadence-passports.md)

<a id="extension-first"></a>
### Extension-First Construction and expressive economy

[Earned Generality](extension-first-directive.md#earned-generality) governs admission of foundational capabilities. Investigate the existing SDK first. Record what the extension required, who owns the proposed capability and the cost borne by unrelated operations.

Astra is the first consumer of the prospective SDK. To review a foundational change, construct a real first-party feature using the same operations available to another compatible caller. Identify the new domain semantics, the work reused, any privilege required and the cost imposed on unrelated operations. A foundation change is warranted when an existing contract cannot express a necessary invariant, as with a genuinely specialised native text host. A generic hook that transfers codec, validation and recovery work to every feature hides its full cost. [Directive](extension-first-directive.md) · [Native type counterexample](../atlas/extension-first-exercises.md#e01)

**Conservation of Work** asks where each necessary traversal, conversion, measurement or validation is paid for and which consumers reuse its result. Pair the Nexus Point Principle with Structural Trust, Coherence Cadences and Complexity Compaction. Preserve correctness at admission and consolidate compatible work at the right scope and occasion. Locality and Latent Complexity constrain cost while a capability is dormant. **Extensibility by Contract** names what another implementation must preserve at a real substitution boundary. Block Sovereignty and Representational Independence identify what travels across hosts. Capability Independence and Interaction Mutability identify what can change while a resource retains its identity. **Expressive Economy** evaluates the whole construction and maintenance cost against the new workflows it supports. Human Legibility requires a developer to explain how a concrete edit reaches its owner and why a particular failure preserves or invalidates the result. These clarify existing commitments under Mutability. [Prior praxis](nexus-oriented-engineering.md) · [Construction audit](../atlas/extension-first-audit.md)

| Historical foundation | Documented contribution | Mutable-specific application in this review |
|---|---|---|
| David Parnas, 1979 | The uses relation exposes viable subsets and the extensions each can support. [Paper](https://ieeexplore.ieee.org/abstract/document/1702607) | Remove a specialist reader, then see whether the native source and its references can still be recovered and read. |
| Herbert Simon, 1962 | Hierarchy and near-decomposability explain how strong local interactions can coexist with weaker interactions between parts. [Paper](https://www.andrew.cmu.edu/course/15-440/assets/READINGS/simon-architecture-of-complexity-1962.pdf) | A nested instrument carries only the operations and evidence needed by its enclosing composition. |
| Butler Lampson, 1983 | Interface design and fast paths must account for actual implementations and the common case. [Paper](https://www.microsoft.com/en-us/research/wp-content/uploads/1983/10/Hints-for-Computer-System-Design-SOSP-version.pdf) | Resolve optional bindings on entry; preserve a short normal insertion path with measured costs. |
| C. A. R. Hoare, 1969 | Assertions and rules of inference give a basis for reasoning about program correctness. [Oxford record](https://www.cs.ox.ac.uk/publications/publication8205-abstract.html) | State the preimage and postcondition of admission and the occasion when a reader may trust them. |
| Frederick Brooks, 1987 | Essential and accidental difficulties place different limits on improvements in software construction. [Paper](https://doi.org/10.1109/MC.1987.1663532) | Competing interpretations and their provenance are essential. Repeating the same mutation rules in each shell is avoidable. |
| Edsger Dijkstra, 1968 | The THE system used successive levels of abstraction to make construction and verification tractable. [Paper](https://doi.org/10.1145/363095.363143) | Verify source ownership and revision before layering views, ranking or agent context over them. |
| Peter Naur, 1985 | Programming involves building an understanding that enables later explanation and modification. [Paper](https://www.sciencedirect.com/science/article/pii/0165607485900328) | Preserve the counterexample and rationale with a changed design. A declaration alone cannot teach the next developer why a join is unsafe. |
| David Harel, 1987 | Statecharts express hierarchy, concurrency and communication in behavioural models. [Paper](https://www.sciencedirect.com/science/article/pii/0167642387900359) | Model Scry’s nested chooser and independent style intentions without introducing a general statechart engine. |

The named Mutable disciplines and passport conventions are project formulations. The historical works supply narrower, attributable ideas and do not prescribe Mutable’s object model or implementation.

<a id="explicit-instrument-awareness"></a>

### Explicit Instrument Awareness

An extension may recognise a fundamental Instrument and provide specialised behaviour for it through a stable, explicit contract. The annotation type can supply an Annotation Drawer label or an action without knowing how the Drawer renders or routes input. The Instrument and extension retain their own lifetimes and authority. Core remains independent of particular Applications, Instruments and their implementation state. [Shared ontology](../ontology/glossary.md#principle-explicit-instrument-awareness) · [Extension-First Construction](extension-first-directive.md)

<a id="minimum-necessary-knowledge"></a>

### Minimum Necessary Knowledge

Give each component the knowledge needed for its own responsibilities. Place infrastructure details with the providers that negotiate access, coordinate eligible work and maintain coherence. Consumers depend on the capabilities they use and their admission, lifetime and failure contracts. An authority continues to admit operations and establish outcomes when a Gateway negotiates access on its behalf. Demonstrate this principle by removing concrete infrastructure dependencies from consuming components and substituting an independently registered provider.

<a id="extensibility-boundary-integrity"></a>
### Extensibility Boundary Integrity

Every built-in extension must use the same extensibility interfaces and contracts available to third-party extensions. Wherever an appropriate interface exists, every caller outside the owning subsystem must use it. This rules out private function calls and direct manipulation of the owner's internal data, including through an intermediary. If a built-in extension cannot complete an operation through the published contract, record the operation as evidence of a possible contract deficiency and review the contract. The gap confers no privileged access.

Within the owning subsystem, direct calls and data access remain legitimate. Keep performance-critical internal operations direct. Where practicable, enforce the boundary with static dependency analysis and automated tests. [I1 source code audit](../specifications/chrysalis-i/roadmap.md#i1-source-audit)

### Development Through Architectural Leverage

Sequence work by the reusable capability a representative feature establishes. Qualify both SDK and provider through the public boundary, then retain the test for independent replacements. [Managerial policy and worked mock](architectural-leverage.md)

### Declarative relationality

A composite declares what each participant must provide. A Block can also declare which roles, counterparts and forms of ownership it accepts for itself. The owner of the authored relationship checks both ends and the relationship’s own invariants when it admits a change. Capability-based roles allow a new type to join an established composition. Exact type identity remains appropriate when it carries an essential guarantee, as with a Spread’s two Leaves. [Contracts and witnesses](../specifications/relational-contracts.md#contracts)

### Demand-driven materialisation and geometric knowledge

An authoritative entity exists independently of its runtime and visual representations. Each client raises only the content and resources its current work requires. A representation may be partial, incremental, replaceable or disposable. Geometry has its own lifetime: a presentation may retain a measured footprint after releasing Cells and DOM nodes, qualify it as provisional on invalidation, and measure it again when exact placement is needed. These principles refine Representational Independence, Locality and Latent Complexity for Chrysalis I. [Refinement and qualification](../specifications/chrysalis-i/refinement.md)

The logical coverage of a Minimap should be independent of the physical mounting of the content it represents. Logical coverage follows the admitted source scope. Present estimates, unavailable details and measured geometry truthfully as distinct. [Approved logical coverage](../verification/anamnesis-iii/extension-instrument-acceptance.md#approved-minimap-logical-coverage)

### Conservation, independence and temporal opportunity

The architect adopted the conservation and independence corollaries, Temporal Opportunity, Contingent Debt and the restriction on Provisional Realisation on 12 December 2026. They clarify the existing principles and cadence doctrine. [Adopted supplement](conservation-and-temporal-opportunity.md)

Apply the [Time Travelling Feature principle](conservation-and-temporal-opportunity.md#b21-time-travelling-feature) to preserve inexpensive, verified paths from a simple feature to a more expressive one.

### Economic correctness and locality of change

Semantic correctness preserves intended meaning. Architectural correctness places decisions with their authorities and respects caller contracts and boundaries. Economic correctness makes the work commensurate with the operation. State the useful outcome, expected unit of work and consequential work to avoid. A functional witness establishes what happened. A bounded-work witness also shows how much the operation touched.

Keep processing, transfer and writes as local as practicable to the actual change. Preserve the nearest sensible abstraction and account for real dependencies. Examples of scope amplification include a Block lookup rebuilding a Document, one mark edit replacing all its Document’s marks and an Entity inspection traversing the Cabinet. Explain when dependency propagation, establishment or recovery warrants broader work.

### Cabinet Sovereignty

Mutable manages the consistency of native Documents, Graph data and derived indexes within its Cabinet. Bringing data in from another application and supplying data to another application use explicit import and export boundaries. Managed Save, import, Adoption and authorised lifecycle operations establish the generations that persistent discovery may use. Direct external authoring of native files or Graph stores, filesystem surveillance for such editing and automatic repair of its annotation effects are outside the ordinary managed contract. Any future shared authoring or interoperability design needs its own commission.

Preserve targeted file, path, identity and writer admission, conditional replacement, accidental damage handling and recovery of interrupted managed operations. Validate descendant Cabinet markers when establishing a Cabinet in an unmanaged location or deliberately investigating a topology problem. An established Cabinet reopens using its directly admitted root and stores. Ordinary indexed reads depend on managed publication and known gaps, with targeted validation when a file is actually opened. [Confirmed Cabinet policy](../verification/native-index-persistence-i/design-refinement.smp#ConfirmedDesignRefinements) · [Cabinet Sovereignty glossary](../ontology/glossary.md#principle-cabinet-sovereignty)

### Primacy of Local Persistence

An authorised native Save preserves recoverable authored work. Full validation, rendering, secondary representation and discoverability have their own outcomes. A diagnostic or failed index publication, including failure to record outstanding indexing work, cannot veto an otherwise safe file installation. Preserve the exact durable receipt and captured checkpoint. If the file cannot safely be installed because of writer authority, a binding conflict, storage failure or irrecoverable serialisation, retain live edits and the applicable refusal or uncertainty. Recovery and alternate destinations remain subject to the existing file authority.

Preserve recoverable authored data losslessly and keep findings actionable. A validation finding concerns authored data. An index outage concerns a secondary service. Neither warrants silently dropping content or rewriting an authored file to record an indexing fault. Wider admission of recoverable invalid content and durable diagnostic records need scoped designs. The derived Document index is reconstructable from its native source scope. Independently authored Claims, Traits, Relationships, qualifiers and meaningful provenance persist under their respective authorities. Ordinary retirement of authored Knowledge Graph records preserves recoverable identity and content under their applicable authority and ordinarily excludes retired records from searches, Graph traversals and other views of current Knowledge. Independently authored references and related records retain their respective identities and authority. Comprehensive preceding-state history is not required by ordinary retirement. An ordinary current Knowledge traversal withholds a path requiring a retired record. An independently authored surviving record may still be inspected under its own applicable authority, with the retired referent represented according to available evidence. They must not be discarded merely because a native source or derived index changes. Their retirement follows their own applicable domain contracts. Preserve independently needed operation/outcome recovery and attribution. The present Audit mechanism remains governed by its current contract; universal comprehensive history is not a governing future requirement. [Authorial refinement](../verification/exegesis-i/foundational-acceptance.md#independent-persistence-and-store-independence) · [EXEGESIS-I-006 acceptance](../verification/exegesis-i/persistence-recovery/acceptance.md) [Confirmed amendment](../verification/native-index-persistence-i/local-persistence-amendment.smp#PrimacyOfLocalPersistence) · [Deferred diagnostics and admission](../semantica/deferred.md#dw-032-technical-record-block)

### Block Universality

Represent each independently meaningful constituent of a Document as a registered Block, whether authored, structural, presentational, computational, semantic or technical. Use existing composition, identity and relationships. Fields, Cells, Value payloads and Standoff Properties retain their meanings and suitable containment. Ownership, membership, residency and a reference each leave access subject to the appropriate capability. Technical constituents can have a distinct role with separately authorised discovery, access, mutation and export. [Confirmed amendment](../verification/native-index-persistence-i/local-persistence-amendment.smp#PrimacyOfLocalPersistence)

### Persistent Corpus Index Principle

Keep corpus-wide discovery and addressed retrieval in a persistent queryable index. Native files govern authored Blocks and marks. Keep the rebuildable persistent index and independently authored Graph Knowledge distinct under their applicable authorities. SQLite currently realises these stores. Backend memory holds active work and bounded demand-driven caches. Frontend memory holds residents, and the DOM holds presentations. Account for the truth source, environment, trigger, bound, release and restart behaviour of substantial collections. Ordinary startup, Save and discovery must avoid work that grows silently with Cabinet size. Disclose cadence, failure and coverage for establishment, interrupted managed publication and explicit recovery.

### Persistent Store Independence

The persistent storage requirements of Mutable are expressed independently of any particular database technology. Applications and Gateways interact through domain-defined operations whose semantics remain independent of the underlying storage implementation. Storage providers realise these semantics using their respective technologies.

Document and Graph Gateways expose domain-appropriate graph-like operations. Native file authority, independently authored Graph authority and derived-index authority retain their respective contracts across implementation choices. [Approved direction](../verification/exegesis-i/foundational-acceptance.md#independent-persistence-and-store-independence)

### Reuse Before Reinvention

Inspect existing stores, reconciliation, scheduling, identity and revision machinery, Registries and capability contracts first. Explain the relevant alternatives and any deliberate departure. A shared purpose can warrant different implementations in different environments. Preserve contractual distinctions when reusing an old representation.

Surface consequential scope amplification, unbounded memory, redundant stored or transmitted data, rereading available material, wholesale replacement, synchronously blocking on deferrable work and duplicate infrastructure as soon as they are found. Before adopting an exception, obtain a human decision grounded in the caller need, alternatives and cost. [Design disclosure and timeline](human-legibility.md#pre-implementation-algorithm-disclosure)

### Representation Reuse

Reuse a representation already retrieved, decoded, admitted or transformed when its provenance, authority, fidelity and lifetime satisfy the next operation. Give any repeated read, transfer, parse, scan, copy or instantiation a specific technical reason. Independent trust or execution boundaries, changes of generation, required validation and recovery can justify repetition. Moving through a software layer supplies no independent justification. This principle extends [Reuse Before Reinvention](#reuse-before-reinvention) to work on actual data. Its application preserves bounded work, Cabinet Sovereignty and the existing independent file receipt and derived publication of Primacy of Local Persistence. The first visible presentation should wait only for work needed to present an admitted source. [Approved interpretation](../verification/native-document-loading-i/commission.smp#RepresentationReuse)

### Residency Before Reconstruction

Before retrieving, decoding or instantiating an identified resource, use the existing Gateway and owner to determine whether an eligible representation or in-flight acquisition can serve the request. Check scope, identity, generation, authority and lifetime at delivery. An already instantiated authoring resource can serve a separate occurrence within its grants. A saved projection can serve an eligible saved read within its coverage. This rule governs selection of a representation. Any extension of its lifetime or access requires independent grounds. Preserve the difference between ordinary reuse and an explicitly required integrity, freshness or recovery check. [Approved interpretation](../verification/native-document-loading-i/commission.smp#ResidentIdentity)

<a id="bounded-retrieval-by-default"></a>
### Bounded Retrieval by Default

For ordinary SDK queries of potentially growing collections, bounded paginated or equivalent resumable retrieval is the default unless an explicitly justified exception applies. Bound actual owner traversal, allocation, transport and retained work by the live demand. A small response alone does not establish bounded acquisition. Continuation preserves the applicable order, identity, scope and consistency, including an empty intermediate page with further work. Page size is a workload choice, and a per-step safeguard does not imply a total discovery ceiling.

A collective read is appropriate where independent semantic demand requires the complete explicit dataset and collective acquisition is economical. Identify the owners, actual requested set, projection fields, growth, work and retained bytes, concurrency, reuse, invalidation, retirement and exceptional cases. One logical demand may use bounded physical batches. Preserve legitimate bulk authorial and exact identity-addressed reads under their own contracts. For example, an admitted Document already contains authored Standoff references. When an interested Instrument needs the qualified Entity projections collectively, deduplicate its actual addresses and obtain the appropriate fields through an eligible shared acquisition. Native opening, typing and Save do not await optional enrichment. A returned thumbnail URL carries no authority to retrieve all image assets. [Semantica](../semantica/revisions/bounded-retrieval-and-cache-coherence.xml#BoundedRetrievalByDefault)

<a id="scoped-cache-coherence"></a>
### Scoped Cache Coherence

Retain an observation only under a named owner, actual eligible query/identity/source scope, dependency validity, demand and release policy. Reuse the representation and independently eligible delivery where its authority, freshness and projection suffice. Assess cold acquisition as well as cache hits, residency, concurrency, relevant changes, invalidation or update and retirement. Preserve independent valid observations across irrelevant changes where the actual contracts allow. A retained value cannot revive expired authority or admit a mutation. There is no universal cache, TTL or persistent duplicate index requirement. [Semantica](../semantica/revisions/bounded-retrieval-and-cache-coherence.xml#ScopedCacheCoherence)

<a id="semantic-locality-of-invalidation"></a>
### Semantic Locality of Invalidation

An observation or authorial intention shall be invalidated only by a change to a dependency material to its meaning or admissibility. Shared storage, elapsed time and unrelated system activity do not, in themselves, constitute grounds for invalidation.

A change signal identifies an occasion for scoped reevaluation. When the material predicate or selected identity and intended wording still agree and the source and authority remain eligible, the original deliberate intention may proceed. A material change requires the fresh appropriate authorial choice. Native Document content and derived saved indexes, canonical Entities, Claims (including specialised Traits), Relationships and saved Queries may have independently justified observation bases. An observation can depend on multiple domains, for example a Relationship with canonical endpoint names. Derive these dependencies from actual read contracts. The principle creates no general dependency engine or universal freshness protocol. [Approved commission](../verification/semantic-invalidation-i/commission.smp#semantic-locality-of-invalidation) · [Semantica](../semantica/revisions/semantic-invalidation-i.xml#SemanticLocalityOfInvalidation) · [Entity-search owner correspondence](../verification/semantic-invalidation-i/design.md)

### Standoff Index Principle

The author’s Document governs its saved Standoff Properties. The purpose of the persistent Standoff index is to connect Entities to Text Blocks and through them to Documents. Publish searchable membership from verified saved generations, preserving source identity and authored data. Native file acknowledgement and the currency of corpus discovery have separate owners and outcomes.

Creation sequence and serialised Property-array position carry no inherent Standoff meaning. Preserve saved wire fields and genuinely authored extents, structure and type-specific values. Presentation providers own their explicitly scoped precedence rules. [Confirmed ordering decision](../verification/native-index-persistence-i/design-refinement.smp#ConfirmedDesignRefinements)

Index maintenance preserves independently authored Knowledge, including relationships attached to an enriched representation of a mark. Withdrawing a saved source occurrence changes the source index. Withdrawing a Graph association requires its own authority. [Sovereign domains](../ontology/domain-foundations.md#3-two-sovereign-domains) · [Standoff Persistence I commission](../verification/standoff-persistence-i/commission.smp)

## Glossary

- [Semantic Triangulation](../ontology/glossary.md#concept-semantic-triangulation) — Reciprocal inquiry into the meaning of a consequential concept through multiple perspectives.
- [Semantic Non-Entailment](../ontology/glossary.md#principle-semantic-non-entailment) — The requirement for independent grounds when inferring semantic relationships from shared characteristics.
- [Architectural Mandate](../ontology/glossary.md#principle-architectural-mandate) — The human architect's decision on a substantial inferred architectural obligation or investment.
- [Representation Reuse](../ontology/glossary.md#principle-representation-reuse) — Reuse available data when it meets the receiving authority and representation contract.
- [Residency Before Reconstruction](../ontology/glossary.md#principle-residency-before-reconstruction) — Resolve eligible existing resources before doing the work to create new representations.
- [Nexus](../ontology/glossary.md#term-nexus) — An operation whose simplicity, correctness or cost disproportionately affects surrounding code.
- [Authored publication](../ontology/glossary.md#term-folio-publication) — An authored work or edition read through Folio.
- [Publication](../ontology/glossary.md#term-publication) — The point at which consumers can observe an installed change.
- [Passport](../ontology/glossary.md#term-passport) — An architectural record of one concept or structure, naming its identity, authority, lifetime, collaborators and outstanding decisions.
- [Capability](../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
- [Mutable](../ontology/glossary.md#term-mutable) — The authoring environment and SDK investigated by Project Metamorphosis.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
