# PROJECT METAMORPHOSIS

Application construction is governed by the [Application Sovereignty principle](application-sovereignty.md).
## Comprehensive Architectural Review — Extension-First Construction

### 1. Authorisation and purpose

The human architect authorises a comprehensive reassessment of the entire Metamorphosis Architecture Atlas through the principle of Extension-First Construction.

This is not merely an additional architectural supplement.

It is a cross-cutting review of the architectural knowledge accumulated throughout Metamorphosis, with the objective of preparing the project for the transition from architectural investigation to functional requirements engineering.

The review must be thorough, critical and capable of revising previously proposed architectural arrangements where justified.

Do not simply append the new principle to existing specifications and declare them compliant.

### 2. Governing engineering principle

Mutable should be constructed so that its principal developer can realise new functionality predominantly through extension, specialisation and composition of a compact, powerful, expressive and performant core.

The prospective Mutable SDK should emerge naturally from the mechanisms through which Mutable itself is constructed.

Astra is the first and most substantial consumer of these mechanisms.

Extensibility is therefore not principally a facility for future third-party developers. It is a criterion of the quality of Mutable's architecture and the ordinary means by which Mutable should evolve.

The more expressive functionality Astra can realise by extending Mutable's foundational machinery without unnecessarily modifying that machinery, the stronger the evidence that the architecture has succeeded.

Do not sacrifice expressivity merely to achieve simplicity.

Do not confuse a small apparent core with a genuinely economical architecture.

## Earned Generality

Every addition to the foundational core must earn its place. The public SDK is the primary means of building Mutable and the proving ground for its abstractions. Begin each substantive Block, Property, instrument, Application, representation or behaviour by trying existing public contracts. First-party and independent authors share these boundaries.

| What the investigation establishes | Construction decision |
|---|---|
| The SDK expresses the requirement | Build the extension through registration, composition or specialisation. |
| The SDK expresses it awkwardly | Improve examples, composition or justified ergonomics. |
| Foundational behaviour exists, but the SDK cannot express it | Consider the smallest coherent public contract. |
| The capability is absent from the foundation | Investigate a feature-independent capability and submit its admission case. |

A change author proposing foundational work identifies the genuine requirement, contracts tried, and where composition, specialisation, registration and independent implementation fall short. Explain why the missing capability belongs in the core, who owns its state, its lifecycle, failure and preservation duties, costs on unrelated operations, and the smallest implementation and public surfaces. Show how an independent extension could consume it. Qualify a genuine second consumer where practicable. The architect reviews significant SDK and core expansions before construction.

Keep feature names and policy in their owning extensions. Use declared dependencies and public contracts. Preserve identity, lifetime, canonical authority and ordinary typing locality. Architectural recurrence alone provides no justification for generic machinery. Evidence of unreasonable extension contortions belongs in the admission case. Record what changed in the extension, SDK and core and how each cost was qualified. Repairing an existing foundational defect can proceed against the established obligation.

Architectural placement is judged in review. Qualify the behaviour of an admitted capability at its real caller. The normative register records these duties and the decision register identifies their authority. [Scoped assertions](../semantica/assertions.xml) · [Architectural decision](../decisions/register.md) · [Initial extension cost ledger](../verification/emergence-ib-final/emergence-ic.md)

### 3. Scope of the review

Review the entire Metamorphosis architectural knowledge base, including:

- Engineering Constitution.
- Engineering principles and design intentions.
- Architectural Decision Records.
- Ontology and Entity Passports.
- Macroarchitecture.
- Microarchitecture.
- Application architecture.
- Resource ownership and lifecycle.
- Block Sovereignty.
- Capability contracts.
- Type registration.
- Interaction architecture.
- Mutation and synchronisation.
- Semantic knowledge architecture.
- Research instruments.
- Protocols.
- Foundational data structures.
- Nexus Point Passports.
- Coherence Cadence Passports.
- Historical Architectural Witnesses.
- Verification plans.
- Open questions.
- Investigation programme.

Use the existing Atlas as the authoritative index of the investigation.

Consult relevant historical and current implementation witnesses when architectural conclusions require evidence.

Identify the baseline repository revision and the scope of documents reviewed.

### 4. Extension-First analysis at every magnification

Examine the architecture from the smallest operational structures to the entire Mutable ecosystem.

Include:

- Cells and character sequences.
- Standoff Properties.
- Block Properties.
- Blocks.
- Composite Blocks.
- Documents.
- Resource references.
- Entity networks.
- Claims and Relationships.
- Source correspondences.
- Research instruments.
- Interaction modes and submodes.
- Application sessions.
- Desktop and workspace arrangements.
- AI collaboration protocols.
- Retrieval and indexing infrastructure.

At each magnification, investigate which functionality is foundational, inherited, composed, specialised, externally supplied or genuinely new.

Do not assume that every architectural entity requires its own extension mechanism.

### 5. Identify Mutable's expressive core

Establish a candidate description of the smallest coherent body of foundational machinery capable of supporting Mutable's intended functionality.

Investigate the foundational roles of:

- Mutable resource identity.
- Resource addressability.
- Block composition.
- Standoff annotation.
- Block Properties.
- Attributed statements and relationships.
- Capability declaration and resolution.
- Authoritative mutation.
- Revision and history.
- Resource acquisition and release.
- Scoped interaction.
- Presentation independence.
- Structured protocol access.

Distinguish:

1. Irreducible foundational capabilities.
2. Reusable supporting capabilities.
3. Optional specialist capabilities.
4. First-party extensions.
5. Application-specific compositions.
6. Presentation choices.

Do not mistake existing directory structures, application boundaries or class hierarchies for necessary architectural divisions.

The objective is to discover the genuine foundational structure of Mutable.

### 6. Classify the means of construction

For each significant Mutable capability, establish which of the following mechanisms can realise it:

- Direct reuse of existing primitives.
- Inheritance of existing implementations.
- Composition of existing capabilities.
- Specialisation of established implementations.
- Independent implementation of an existing contract.
- Introduction of a new capability contract.
- Legitimate generalisation of foundational machinery.
- Application-specific implementation.

Identify capabilities that currently require privileged access to shared infrastructure.

Determine whether such privileges are genuinely necessary or merely historical implementation accidents.

Where the architecture requires a first-party feature to bypass its own extension contracts, investigate why.

### 7. Capability-oriented type construction

Recover and consolidate the earlier Mutable investigations into capability contracts and type registration.

Maintain the distinction between:

- Block types.
- Block Property types.
- Standoff Property types.

Investigate how Astra itself should introduce each category of type.

A developer should be able to inherit established capabilities, compose compatible implementations, declare support for existing contracts, provide specialised implementations and introduce genuinely new capabilities.

Preserve the distinctions between capability declaration, availability, applicability, authorisation and activation.

Investigate explicit dependencies, overrides, precedence, compatibility, versioning and conformance.

Do not force distinct architectural categories into one universal registry or runtime interface merely for apparent consistency.

### 8. Extension of interaction

Investigate how new capabilities introduce new ways of interacting with Mutable.

Include:

- Input event gateways.
- Scoped input ownership.
- Contextual interpretation.
- Hierarchical modes and submodes.
- Orthogonal authoring intentions.
- Native and specialist input behaviour.
- Logical selection retention.
- Temporary interaction contexts.
- Mode activation and release.

Determine how Astra can introduce new interaction modes without modifying the foundational input machinery.

Use slash command mode, annotation extension, Scry, specialist Block editors and spatial manipulation as representative cases.

Preserve the distinction between interpretive modes and augmenting modes.

An extension should not require rewriting a universal keyboard handler merely to introduce a new interaction vocabulary.

### 9. Reassess every major application

Analyse Mutable's principal applications through Extension-First Construction.

#### Flint

Determine whether Flint can remain a lightweight resource management and document editing environment consuming shared capabilities.

Identify functionality that belongs intrinsically to Blocks rather than to Flint.

#### Folio

Determine how source acquisition, source correspondence, native editing, PDF and IIIF presentation can be composed into a specialist scholarly environment.

Identify which capabilities are reusable outside Folio.

Preserve source fidelity and scholarly provenance without requiring an elaborate initial presentation.

#### Dossier

Determine how authorable, application-like research environments can emerge through the composition of native Blocks, templates, queries, viewers, navigation structures and dynamic instruments.

Use the Architecture Atlas itself as an important expressive-economy test.

#### Dialectic

Determine how structured collaboration can emerge from contribution containers, resource references, protocol contracts and compatible presentations.

Prioritise DCP capabilities over bespoke conversation UI.

#### CARDex

Determine how semantic management can reuse common knowledge operations, inspection capabilities, reference resolution and research instruments.

Avoid unnecessary duplication between CARDex and contextual semantic tools.

#### Scroll

Determine which spatial capabilities are genuinely specific to Scroll and which should arise from shared composition, geometry, arrangement and resource presentation contracts.

Preserve advanced Scroll designs without making their implementation a prerequisite for the initial reconstructed Mutable.

#### Other environments

Review other existing and proposed Mutable applications wherever they reveal consequential requirements upon the foundational architecture.

### 10. Composite capabilities and structural closure

Investigate whether combinations of Blocks can become reusable higher-order components.

Determine how composite structures can:

- Expose selected constituent capabilities.
- Combine capabilities into new functionality.
- Restrict inappropriate operations.
- Participate in further compositions.
- Retain independent resource identities where appropriate.
- Preserve authored meaning and provenance.

Do not assume that every constituent capability is automatically inherited by a composite.

Investigate how a modest vocabulary of foundational Blocks and contracts can produce a much larger vocabulary of research and authoring environments.

This is particularly important for Dossier.

### 11. Semantic extensibility

Apply Extension-First Construction to Mutable's knowledge architecture.

Investigate how new forms of encoded intention and statements can be introduced without continually modifying the foundational semantic infrastructure.

Include:

- Standoff annotation types.
- Block Property types.
- Entity classifications.
- Claims.
- Claim participation and qualification.
- Relationships.
- Traits.
- Source correspondences.
- Linguistic annotations.
- Scholarly evidence.
- Competing interpretations.

Preserve Semantic Independence, explicit attribution, provenance and Non-Destructive Disagreement.

Do not confuse extensibility with the absence of semantic constraints.

A new interpretation must not silently become an authoritative statement merely because the system can represent it.

### 12. Retrieval and AI collaboration

Explicitly include the two previously identified systemic concerns.

#### Retrieval infrastructure

Investigate lexical indexing and vectorisation as complementary derived retrieval mechanisms.

Determine how alternative extraction, indexing, embedding and retrieval providers can be introduced through appropriate contracts.

Preserve the distinction between vector similarity and authored semantic annotation.

Investigate Block-aware retrieval, revision-qualified evidence, content fingerprints and economical indexing cadences.

#### Protocol-based collaboration

Investigate how AI agents can collaborate upon native Mutable resources independently of any particular application interface.

Determine how new Block types, Properties, capabilities and research instruments become appropriately discoverable through protocol.

Distinguish the extension of executable functionality through the prospective SDK from the authoring of resources and compositions through collaboration protocols.

Avoid duplicating resource mutation semantics inside DCP.

Preserve local authority, disclosure boundaries, permission checks, proposal acceptance and attribution.

### 13. Nexus Points and foundational data structures

Apply the established principles of Nexus-Oriented Engineering throughout this review.

For each consequential extension boundary, investigate:

- Whether it simplifies or complicates foundational Nexus Points.
- Whether it introduces repeated capability discovery.
- Whether it requires additional traversal or conversion.
- Whether it introduces unnecessary reactive machinery.
- Whether its supporting structures impose costs on unrelated operations.
- Whether existing strategic metadata could eliminate the required computation.
- Whether its data structures have clear ownership and lifetime.

Revisit the Data Structure Passports where the extension analysis reveals structural deficiencies or opportunities for simplification.

Preserve Speedy's direct-reference architecture as the baseline for ordinary text editing.

Do not burden character insertion with extension-resolution machinery intended for more elaborate operations.

### 14. Coherence Cadences and complexity compaction

Investigate how extension-oriented construction affects the temporal organisation of Mutable.

Pay particular attention to:

- Resource acquisition.
- Capability resolution.
- Provider activation and release.
- Mode activation.
- Accepted mutation.
- Multi-resource commitment.
- Occurrence reconciliation.
- Geometry measurement.
- Query evaluation.
- Text indexing and vectorisation.
- AI context assembly.
- AI proposal admission.
- Document Save.
- Workspace exchange.

Identify opportunities to resolve, validate and bind extension capabilities at advantageous cadences rather than repeatedly during ordinary execution.

Investigate common inputs, shared intermediate results and opportunities for complexity compaction.

Do not introduce a universal scheduler or elaborate coordination framework merely to express these principles.

### 15. Extension and contraction

Apply David Parnas's principle of Design for Extension and Contraction as a practical architectural test.

For each important extension or optional capability, investigate:

- What happens when it is absent?
- What happens when it is disabled?
- What happens when it is replaced?
- What happens when it is upgraded?
- What happens when it is reintroduced?
- Which resources remain usable?
- Which authored information remains intact?
- Which operations become unavailable?
- Which dependencies prevent its removal?
- Which guarantees survive?

Preserve authored material independently of the availability of optional implementations wherever possible.

Contraction should reduce functionality rather than silently destroy information.

Distinguish provider withdrawal from an authored resource mutation.

### 16. The first-party extension exercises

Conduct detailed architectural construction exercises.

Demonstrate how Astra would introduce the following functionality into the reconstructed Mutable:

1. A specialised Text Block inheriting existing text and standoff capabilities.
2. An SVG Text Block implementing compatible contracts through a different representation.
3. A new Standoff Property encoding a specialist scholarly interpretation.
4. A Block Property introducing reusable review or classification semantics.
5. An annotation authoring mode with nested contextual interaction.
6. A dynamic Dossier instrument combining MutaQL and an established viewer.
7. A new specialist research viewer.
8. An alternative embedding or retrieval provider.
9. An AI collaboration operation addressing a newly introduced capability.
10. A specialist application composed predominantly from existing machinery.

For each exercise, provide:

- Intended functionality.
- Existing capabilities reused.
- New capabilities required.
- Illustrative developer-facing declarations.
- Relevant foundational structures.
- Authoritative mutation contracts.
- Applicable interaction contracts.
- Lifecycle and activation requirements.
- Persistence requirements.
- Historical witnesses.
- Conformance requirements.
- Components that would require modification.
- Components that should remain untouched.
- Behaviour when the extension is absent.
- Outstanding architectural limitations.

Use concise pseudocode and declarative examples.

These are specification exercises, not authorisation to implement executable prototypes.

### 17. The Extension-First audit matrix

Produce a structured audit matrix covering the entire Architecture Atlas.

For each significant architectural area, record:

- Architectural entity or subsystem.
- Existing specification references.
- Principal responsibilities.
- Relevant foundational contracts.
- Extension mechanisms.
- Dependencies.
- First-party construction mechanism.
- Opportunities for composition.
- Necessary core modifications.
- Accidental coupling.
- Contraction behaviour.
- Relevant Nexus Points.
- Relevant Coherence Cadences.
- Evidence status.
- Architectural recommendation.

Classify findings meaningfully, for example:

- Already consistent with Extension-First Construction.
- Requires clarification.
- Requires consolidation.
- Requires architectural revision.
- Requires a genuinely new foundational capability.
- Requires empirical verification.
- Can be deferred.

Do not assign arbitrary numerical maturity percentages.

Use stable identifiers and maintain bidirectional traceability.

### 18. Expressive economy

Evaluate the architecture according to its expressive economy.

Investigate how much functionality can be obtained from a relatively small vocabulary of foundational structures and operations.

Identify:

- Reusable primitives.
- Redundant application-specific mechanisms.
- Unnecessarily specialised contracts.
- Overlapping abstractions.
- Privileged first-party exceptions.
- Repeated registration infrastructure.
- Duplicate rendering and interaction machinery.
- Speculative general-purpose frameworks.
- Opportunities for higher-order composition.

Distinguish genuine complexity absorption from merely hiding complexity behind additional interfaces.

The objective is not to minimise the number of classes, files or lines of code in isolation.

It is to make the construction of expressive functionality economical, intelligible and reliable.

### 19. Legitimate core evolution

Do not interpret Extension-First Construction as a prohibition upon modifying the core.

The Mutable core must itself remain capable of meaningful evolution.

Where an extension reveals an inadequate foundational contract, investigate whether the contract should be generalised.

Distinguish:

- Legitimate architectural evolution.
- Necessary expansion of foundational expressivity.
- Temporary implementation accommodation.
- Unnecessary special-case accretion.

Do not preserve an inadequate abstraction merely to avoid modifying it.

Equally, do not generalise a contract speculatively without a demonstrated consumer or requirement.

### 20. Engineering principles and historical foundations

Consolidate the relevant engineering principles already established during Metamorphosis.

Include:

- Mutability.
- Nexus Point Principle.
- Structural Trust.
- Conservation of Work.
- Coherence Cadences.
- Complexity Compaction.
- Capability Independence.
- Extensibility by Contract.
- Extension-First Construction.
- Expressive Economy.
- Interaction Mutability.
- Block Sovereignty.
- Representational Independence.
- Locality.
- Latent Complexity.
- Human Legibility.

Recover appropriate historical engineering foundations, including the relevant work of Parnas, Simon, Lampson, Hoare, Brooks, Dijkstra, Naur and Harel.

Distinguish documented historical principles from Mutable-specific formulations.

Avoid unnecessarily multiplying constitutional principles where existing principles can be clarified or consolidated.

### 21. Architectural revision

This review is authorised to identify and propose substantive changes to the existing architectural specifications.

Where a previous decision is inadequate, explain:

- The original decision.
- Its historical rationale.
- The newly identified problem.
- The proposed revision.
- The affected contracts.
- The consequences for existing architectural knowledge.

Do not silently rewrite architectural history.

Preserve previous decisions and witnesses through appropriate revision and supersession records.

Distinguish proposals requiring human approval from documentary clarifications.

### 22. Transition to functional requirements engineering

The intended next major undertaking is the translation of the architecture into functional requirements.

Prepare an explicit assessment of architectural readiness for that transition.

Distinguish:

**Functional requirements**

What Mutable must enable users, applications and collaborating agents to accomplish.

**Engineering requirements**

Performance, extensibility, resource independence, correctness, recoverability and other required architectural qualities.

**Architectural constraints**

The approved decisions and invariants within which implementations must operate.

**Acceptance criteria**

Observable conditions demonstrating that a requirement has been satisfied.

**Implementation decisions**

Choices that may legitimately remain open until construction or empirical evaluation.

Identify architectural questions that must be resolved before reliable requirements can be formulated.

Distinguish them from questions that can safely remain open during requirements engineering or implementation.

Do not prematurely settle every implementation detail.

### 23. Requirements traceability

Propose a traceability model connecting:

- User intentions.
- Research and authoring workflows.
- Functional requirements.
- Resource capabilities.
- Engineering principles.
- Architectural contracts.
- Foundational structures.
- Architectural Witnesses.
- Acceptance criteria.
- Future implementation units.

Provide several representative worked examples demonstrating the translation.

Suggested examples include:

- Annotating a passage with an Entity Mention.
- Editing an annotated passage displayed in two independent occurrences.
- Comparing a manuscript image with its editable transcription.
- Constructing a Dossier research instrument.
- Retrieving relevant material through hybrid search.
- Accepting an AI-proposed document mutation.
- Introducing a new Block type.

These examples should establish the requirements methodology.

Do not yet undertake exhaustive functional requirements authoring.

### 24. Reassess the remaining investigation programme

Review the remaining planned Metamorphosis phases.

Determine which investigations:

- Remain essential before requirements engineering.
- Can be consolidated.
- Can be carried into requirements engineering.
- Can be resolved during implementation.
- Require empirical verification.
- Can be deferred without compromising the expressive core.

Do not abandon unresolved architectural risks concerning mutation authority, synchronisation, history, persistence, recovery or semantic integrity.

Equally, do not perpetuate the investigation programme merely to achieve exhaustive architectural documentation.

Identify the shortest responsible path towards construction.

### 25. Deliverables

Produce:

1. A comprehensive Extension-First architectural review.
2. A complete review coverage inventory.
3. A candidate description of Mutable's expressive core.
4. An extension and composition map.
5. A classification of foundational, shared and specialist capabilities.
6. An application-by-application architectural reassessment.
7. First-party extension construction exercises.
8. An Extension-First audit matrix.
9. Identified architectural simplifications and necessary revisions.
10. Updated relevant Data Structure, Nexus Point and Coherence Cadence Passports.
11. Updated engineering principles and decision records.
12. A functional requirements readiness assessment.
13. A proposed requirements traceability model.
14. A revised remaining investigation programme.
15. An updated architectural and file changelog.

Integrate the material into the existing Architecture Atlas.

Prefer revising and consolidating relevant existing specifications over unnecessarily duplicating their contents in new documents.

### 26. Restrictions

This remains a documentation-only architectural undertaking.

Do not:

- Implement the reconstructed Mutable.
- Implement the prospective SDK.
- Modify production code.
- Introduce executable prototypes.
- Install production dependencies.
- Create speculative runtime frameworks.
- Begin exhaustive functional requirements authoring.

The separately authorised Architecture Atlas viewer remains a narrowly scoped auxiliary tool.

Distinguish source inspection, documentary validation, historical evidence, architectural proposals and future empirical verification.

### 27. Final report

Conclude with:

`metamorphosis/progress/phase-reports/EXTENSION_FIRST_ARCHITECTURAL_REVIEW_REPORT.md`

The report must explain:

- What the comprehensive review has established.
- What constitutes the proposed expressive core.
- Which functionality can arise through extension and composition.
- Where existing architectural proposals require revision.
- Which complexities have been eliminated or relocated.
- Which consequential architectural questions remain.
- Whether Metamorphosis is ready to enter functional requirements engineering.
- What must happen before production implementation is authorised.

Stop and submit the findings for human architectural review.

### 28. Definition of success

The review succeeds when we can explain not merely how Mutable's individual features should work, but how Mutable itself can be systematically constructed through the extension of its own foundational capabilities.

Astra should be able to introduce substantial new functionality without repeatedly modifying unrelated components, bypassing established contracts or expanding the responsibilities of foundational Nexus Points.

The architecture must remain expressive, performant, mutable, comprehensible and capable of further evolution.

The governing criterion is:

**The power of Mutable should grow substantially faster than the complexity of its foundational machinery.**

## Glossary

- [Earned Generality](../ontology/glossary.md#concept-earned-generality) — the architectural burden of proof for expanding foundational machinery.

- [Nexus](../ontology/glossary.md#term-nexus) — An operation whose simplicity, correctness or cost disproportionately affects surrounding code.
- [Mutable](../ontology/glossary.md#term-mutable) — The authoring environment and SDK investigated by Project Metamorphosis.
- [Capability](../ontology/glossary.md#term-capability) — A named behaviour or participation a type offers.
- [Standoff property](../ontology/glossary.md#concept-standoff-property) — Typed meaning, value and metadata attached to an extent or point.
- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Standoff](../ontology/glossary.md#term-standoff) — Storing an annotation separately from its source text and tying it to a range or point.
