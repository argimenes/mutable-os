# Project Metamorphosis
## Phase II — Identity, Ownership, Representation and the Architectural Ontology

### 1. Phase I review and authorisation

Phase I has been reviewed and approved, subject to the architectural refinements and additional requirements described below.

The initial archaeological investigation is encouraging, particularly its recovery of historical editor design knowledge, its treatment of Cells and SPANs, its identification of performance concerns, and its distinction between observed and proposed architecture.

The Architecture Atlas provides a good foundation. However, it must evolve from a collection of interconnected architectural topics into a genuinely hierarchical, multidimensional and progressively decomposable representation of Mutable.

We have also made several important architectural decisions following the Phase I review. These supersede any conflicting assumptions in the existing Metamorphosis documentation.

Read this directive in conjunction with the original project mandate and Phase I findings.

### 2. Continuing restrictions

Metamorphosis remains exclusively an architectural and specification undertaking.

All new deliverables must reside within the existing root-level `metamorphosis/` directory.

Do not:

- Modify the existing Mutable implementation.
- Write production code.
- Scaffold the reconstructed application.
- Install dependencies.
- Create executable architectural tooling.
- Implement experimental prototypes.
- Prematurely settle architectural questions requiring further evidence or human approval.

Clearly demarcated pseudocode, declarative architectural metadata, diagrams, algorithms expressed in prose and worked behavioural examples are permitted.

Existing Mutable source code remains archaeological evidence rather than architectural authority.

Where appropriate, create precise source reference anchors identifying locations that may later provide implementation inspiration or finer-grained technical knowledge.

### 3. Refine the Architecture Atlas

The current Atlas is principally organised around architectural topics. We now want to make architectural entities themselves the principal units of navigation.

The Atlas should support three independent axes of exploration:

1. **Architectural magnification:** from the ecosystem down to individual operations and algorithms.
2. **Architectural dimension:** structural, behavioural, interactional, informational, presentational, extensibility, operational, temporal and performance concerns, with additional dimensions where justified.
3. **Architectural perspective:** as-is, to-be and transition.

A human architect should be able to begin at Mutable OS and progressively descend into any significant architectural area.

For example:

```text
Mutable OS
└── Document infrastructure
    └── Text editing infrastructure
        ├── Text representation
        ├── Cell management
        ├── Character presentation
        ├── Selection and caret
        ├── Mutation processing
        │   ├── Insertion
        │   ├── Deletion
        │   ├── Replacement
        │   ├── Split
        │   └── Merge
        ├── Standoff property management
        │   ├── Boundary representation
        │   ├── Range transformation
        │   └── Property lifecycle
        └── Geometry
            ├── Measurement
            ├── Caching
            └── Invalidation
```

This is an illustrative decomposition, not an approved module structure.

Each significant architectural entity should become a navigational entry point in its own right, with links to:

- Parent and constituent entities.
- Relevant architectural dimensions.
- Architectural passports.
- Diagrams.
- Related entities and dependencies.
- Behavioural specifications.
- Source reference anchors.
- Design Intent Records.
- Architecture Decision Records.
- Verification requirements.
- Outstanding questions.

Do not create a separate document for every trivial concept. Expand the hierarchy organically as investigations warrant greater granularity.

The Atlas must remain accessible through ordinary repository documentation. Do not build a new application to navigate it.

### 4. Introduce Design Intent Records

Introduce a documentary category named **Design Intent Records (DIRs)**.

An Architecture Decision Record captures an architectural decision and its rationale.

A Design Intent Record captures the motivation, conceptual purpose and desired characteristics of a Mutable capability, independently of any particular implementation.

This distinction is important because much of Mutable's conceptual history exists outside its source code.

A DIR should contain, where appropriate:

- Stable identifier.
- Name.
- Design intent.
- Original motivation.
- Illustrative use cases.
- Architectural implications.
- Related architectural entities.
- Related decisions.
- Available historical evidence.
- Status.
- Outstanding questions.

Create initial DIRs for the established principles communicated in this directive.

Do not invent historical motivations where evidence is unavailable. Distinguish human-supplied design intent from archaeological inference.

### 5. Constitutional principles

Incorporate the following principles into the emerging Mutable Constitution.

#### 5.1 Semantic Independence

Semantic annotations exist independently of their visual presentation.

Their identity and meaning must not be subordinated to a particular DOM structure, rendering technology or application.

#### 5.2 Resource Independence

A Document or other independently meaningful resource is not inherently owned by the application through which it is experienced.

However, this does not imply that every application must provide equivalent editing capabilities or specialised workflows for every resource.

#### 5.3 Block Sovereignty

A Block encapsulates its content, intrinsic behaviour and presentation machinery.

A compatible host should be able to accommodate a Block without independently implementing the Block's rendering or intrinsic domain-specific behaviour.

#### 5.4 Representational Independence

A canonical resource may possess multiple simultaneous representations.

These representations share the resource's content and semantic identity where appropriate, but are not required to share the internal machinery through which that content is realised.

Synchronisation should occur through resource-level contracts rather than representation-specific implementation objects.

#### 5.5 Locality

The cost of an operation should be determined primarily by the material it affects, rather than by the amount of unrelated material surrounding it.

For example, inserting a character into a Text Block should not trigger work proportional to the number of unrelated Documents, Blocks, graph entities or windows in the system.

Affected occurrences of the same resource may legitimately require updates. Unrelated occurrences should not.

#### 5.6 Human Legibility

The eventual architecture must facilitate small, concise functions, clearly defined responsibilities, cohesive modules, explicit dependencies, understandable control flow and intentional extension points.

Do not confuse architectural sophistication with unnecessary abstraction.

### 6. Foundational decision: Cells are transient character objects

The human architect has resolved the question of whether Cells require durable identities on disk.

**They do not.**

A Cell is an object representation of a single character instance in a materialised text stream.

Cells are a mechanism employed by a Block or its text-editing machinery to coordinate:

- Individual character instances.
- Text order and manipulation.
- DOM SPAN correspondence where applicable.
- Character geometry where applicable.
- Standoff property start and end boundaries.

The final item is particularly important.

Cells must not be understood merely as wrappers around DOM SPAN elements. Their usefulness also derives from providing an object-level representation of text against which resident standoff property boundaries can be established and manipulated.

A Cell may possess runtime object identity or temporary identifiers where useful.

However:

- Cell identity is not a durable semantic identity.
- Individual Cell identifiers must not become a requirement of persistent text storage.
- A Cell's lifetime belongs to its materialised text representation.
- Persistent annotation identity must not depend upon the continued existence of particular Cell objects.
- Cells can be reconstructed when a text stream is materialised.

Record this as an approved architectural decision.

### 7. Correct an earlier assumption about Cell-to-SPAN cardinality

An earlier architectural discussion considered whether a single resident Cell might map to multiple DOM SPANs across different presentations of a Block.

Following further consideration, we do not wish to elevate this possibility into a foundational architectural requirement.

The more important architectural relationship is between the **Block and its occurrences or projections**, rather than between a Cell and every possible representation of its character.

Consider a Text Block that is:

- Being edited in a Document.
- Transcluded into another Document.
- Displayed in a read-only search result.
- Rendered as SVG text.
- Represented as simplified HTML in a distant Scroll.

There is no compelling reason for all these representations to share the same Cell objects.

Some representations may not require Cells at all.

An editable transclusion might employ its own materialised text stream, Cells, resident annotation boundaries and DOM SPANs.

A read-only projection might employ ordinary HTML text nodes.

An SVG projection might employ SVG text elements and a different geometric model.

A distant Scroll might employ simplified text or cached geometric representations.

These are different realisations of the same underlying Block.

The architecture must not require a projection to inherit the internal machinery of another projection.

Investigate Cell-to-SPAN relationships within individual materialisations, but do not presume that Cells are globally shared across occurrences.

Sharing resident structures may eventually prove to be a useful optimisation in some circumstances. It is not a semantic requirement and must not compromise representational independence.

### 8. The Block as the unit of logical synchronisation

Adopt the following as the architectural direction for further investigation:

**The Block is the unit of logical synchronisation between occurrences of that Block. Cells are implementation objects belonging to particular text materialisations.**

Investigate a model in which multiple occurrences refer to a common logical Block resource.

Each occurrence may possess its own:

- Presentation.
- Materialised text representation.
- Cell collection, if required.
- DOM representation.
- Geometry.
- Selection.
- Caret.
- Interaction state.
- Rendering strategy.

Changes to shared content should be communicated through a Block-level contract.

The contract must not depend upon:

- Cell object references.
- DOM nodes.
- Browser geometry.
- Application-specific component instances.
- A particular renderer.

Investigate how a logical Block change might communicate:

- Block identity.
- Revision information.
- Text operations.
- Annotation changes.
- Block property changes.
- Structural changes.
- Relevant invalidation information.

These are candidate contract elements, not an approved protocol.

Do not prematurely choose between an event-driven model, command-driven model, shared resource model or other implementation strategy.

Establish the required semantics before selecting the mechanism.

### 9. Investigate synchronisation scenarios

Produce architectural and behavioural diagrams for at least the following scenarios.

#### Scenario A — Editable Block and read-only projection

A Text Block is edited in one Document while a read-only search result displays the same Block.

Investigate:

- How the edit becomes authoritative.
- How the search projection learns of the change.
- How the projection updates without requiring Cells.
- Whether changes may be deferred or coalesced.
- How stale projections are identified.

#### Scenario B — Two editable occurrences

The same Text Block is editable in two separate locations.

Investigate:

- Independent Cell materialisations.
- Mutation ownership.
- Operation ordering.
- Revision handling.
- Prevention of recursive update loops.
- Preservation of local selection and caret state.
- Undo and redo semantics.
- Conflicting or interleaved edits.
- Recovery from a missed update.

Neither occurrence should require direct knowledge of the other.

#### Scenario C — SVG projection

A Text Block is presented through an SVG-based renderer.

Investigate:

- Mapping logical text and annotation ranges into SVG geometry.
- Updating the projection after a text mutation.
- The independence of SVG rendering from the interactive editor's SPAN machinery.
- Whether the projection is editable or read-only.
- How editing capability affects the required representation.

#### Scenario D — Scroll level-of-detail projection

A Block is represented through a simplified rendering strategy at a distant magnification.

Investigate:

- Transition between simplified and interactive representations.
- Preservation of semantic identity.
- Geometry caching and invalidation.
- Whether Cells need to be materialised.
- How Block changes affect cached representations.
- How unnecessary rendering work can be avoided.

#### Scenario E — Lifecycle and deletion

An underlying Block is deleted, moved, unloaded or restored while other occurrences exist.

Investigate:

- Resource identity.
- Reference validity.
- Orphaned occurrences.
- Historical or pinned representations.
- Recovery and restoration.
- Whether a reference follows the resource or its original location.

Distinguish live transclusions from snapshots, copies and other non-live representations.

Do not assume that all projections must synchronise continuously.

### 10. Block Sovereignty: refine application independence

The human architect has qualified our earlier description of application-independent Documents.

Some Documents may be so closely associated with the capabilities of a particular application that it is impractical to expect equivalent editing functionality in another application.

This is entirely acceptable.

We do not expect Flint to provide every specialised capability of Folio, for example.

What we do expect is that a Block is sufficiently self-contained in its content, behaviour and presentation that it can render itself in a compatible hosting context.

A Folio Document embedded within a Document managed by Flint should be capable of rendering its constituent Blocks faithfully because those Blocks possess their own rendering machinery.

Flint should not have to reimplement the rendering of a Folio Spread Block.

Nor should it have to incorporate the entire Folio application merely to host such a Block.

Specialised Folio tooling may remain available only within the Folio application or another environment explicitly providing those capabilities.

This distinction is foundational.

### 11. There are no Flint Documents, per se

Flint should be understood primarily as a general-purpose document manager and working environment, analogous in this respect to Obsidian.

A Document does not become a Flint Document merely because Flint opens it.

Distinguish:

- The canonical Document.
- Its constituent Blocks.
- Its intended or preferred workflows.
- The application currently hosting it.
- The capabilities available in that hosting context.
- The presentation or occurrence currently being experienced.

A Document may be particularly suited to Folio, Scroll or another specialised application without necessarily belonging exclusively to that application.

Investigate how closely this description corresponds to existing Mutable behaviour.

The human architect believes that much of this architecture may already exist in some form.

Recover the successful aspects of that implementation while identifying any accidental coupling or duplication that Metamorphosis should eliminate.

### 12. Distinguish intrinsic Block capabilities from specialised application tooling

Investigate a capability model that distinguishes at least four possible levels of support.

| Level | Capability |
|---|---|
| Presentation | The Block renders its content faithfully. |
| Interaction | The Block's intrinsic interactive behaviour is available. |
| Editing | Supported intrinsic editing operations are available. |
| Specialised workflow | The host provides advanced domain-specific tooling. |

These levels are a proposed analytical framework, not necessarily a formal runtime enumeration.

A Block may support presentation in a wide range of contexts while requiring a specialised application for particular workflows.

Determine which capabilities belong intrinsically to each Block and which are provided by its surrounding environment.

Investigate representative examples:

- Text Block.
- Spread Block.
- SVG Text Block.
- CodeMirror Block.
- Portal Block.
- Reversible Block.
- Other existing composite or specialised Blocks.

For each example, identify:

- Content ownership.
- Intrinsic behaviour.
- Rendering responsibility.
- Editing responsibility.
- Host requirements.
- Shared infrastructure dependencies.
- Specialised application capabilities.
- Behaviour when a required capability is unavailable.

Do not assume that faithful rendering means pixel-identical rendering regardless of dimensions, typography, magnification or context. Distinguish intrinsic presentation semantics from legitimate contextual variation.

### 13. Self-contained does not mean isolated

Block Sovereignty does not require every Block to independently implement all infrastructure it consumes.

A Block may employ shared Mutable capabilities through appropriate contracts.

Examples include:

- Text editing infrastructure.
- Standoff property management.
- Semantic graph access.
- Geometry services.
- Input routing.
- Command execution.
- Persistence.
- Transactions.
- Shared rendering primitives.

Investigate how Blocks can encapsulate their intrinsic responsibilities while reusing shared infrastructure.

The objective is to avoid both extremes:

- Application-dependent Blocks that cannot function outside a particular application.
- Artificially isolated Blocks that duplicate common infrastructure.

Do not introduce unnecessary dependency injection frameworks or elaborate service abstractions simply to achieve theoretical independence.

### 14. Establish the architectural ontology

Phase II should substantially develop the provisional ontology established during Phase I.

Investigate the following candidate concepts and their relationships:

| Concept | Preliminary meaning |
|---|---|
| Resource | An independently identifiable object of interest |
| Document | A compositional resource containing Blocks |
| Block | A compositional unit encapsulating content, behaviour and presentation |
| Placement | A location or arrangement of a resource within a containing context |
| Occurrence | A particular manifestation of a resource within a context |
| Projection | A representation of a resource appropriate to a particular purpose |
| Text stream | Ordered textual content |
| Text materialisation | A resident representation of a text stream |
| Cell | A transient object representing a character instance |
| SPAN | A DOM representation used by an applicable renderer |
| Standoff property | An independently represented annotation or property associated with text |
| Geometry | Layout-dependent spatial information |
| Application | An environment providing particular capabilities and workflows |
| Host | A context accommodating the presentation or operation of another component |
| Capability | A supported operation or facility |
| Revision | A representation of resource state or change over time |

This vocabulary is provisional.

In particular, investigate whether distinctions between Placement, Occurrence, Projection, View and Host are genuinely useful or whether some should be consolidated.

Do not introduce a distinct runtime object or class merely because a concept has been identified in the ontology.

A concept can be architecturally meaningful without requiring a corresponding implementation abstraction.

For each significant concept, establish:

- Definition.
- Purpose.
- Identity.
- Ownership.
- Cardinality.
- Lifetime.
- Relationships.
- Persistence requirements.
- Mutability.
- Relevant operations.
- Representative examples.
- Counterexamples.
- Source evidence.
- Outstanding questions.

Produce ontology diagrams with explicit relationship types and cardinalities where established.

### 15. Identity and ownership investigation

Proceed with the foundational identity and ownership investigation identified during Phase I.

Distinguish at least the following forms of identity:

- Durable resource identity.
- Durable semantic identity.
- Runtime object identity.
- Placement identity.
- Occurrence identity.
- Presentation identity.
- DOM node identity.
- Derived state without independent identity.

Investigate which forms of identity are required for:

- Documents.
- Blocks.
- Entities.
- Mentions.
- Claims.
- Relationships.
- Standoff properties.
- Waypoints.
- Trails.
- Portals.
- Dossiers.
- Windows.
- Application sessions.
- Placements.
- Projections.
- Cells.
- SPANs.

For each, examine identity preservation across relevant operations, including:

- Rename.
- Move.
- Edit.
- Copy.
- Transclusion.
- Split.
- Merge.
- Archive.
- Delete.
- Restore.
- Reload.
- Transfer between hosts.

Do not conflate copying with transclusion.

Do not assume that identity preservation is appropriate for every operation.

Produce an identity and lifecycle matrix and identify cases requiring human decisions.

The Cell persistence decision has already been made and must not be reopened without a compelling contradiction in the requirements.

### 16. Character and annotation coordinate conventions

Begin the investigation of character semantics and annotation coordinates as an early test of the proposed ontology.

The exact coordinate model remains unresolved.

Investigate:

- UTF-16 code units.
- Unicode code points.
- Grapheme clusters.
- Logical character positions.
- Resident Cell references.
- Persistent annotation coordinates.
- Start and end boundary conventions.
- Boundary affinity.
- Zero-width anchors.
- Mapping between different representations.

Determine whether the units used for:

- Storage.
- Annotation.
- Resident character objects.
- Caret movement.
- User-perceived character deletion.
- DOM interaction.
- External editor integration.

must be identical or can differ through explicit, reliable mappings.

Give particular attention to the historical advantage of resident standoff property boundaries referring to Cells rather than requiring every annotation to be maintained solely through mutable numerical offsets.

Investigate the implications for:

- Insertions before a property.
- Insertions at a boundary.
- Deletions of boundary Cells.
- Deletions within a property.
- Complete consumption of a property.
- Split and merge operations.
- Annotation serialisation and reconstruction.
- Multiple independent materialisations of the same Block.

Use worked examples and diagrams rather than executable code.

The objective of Phase II is to establish the available architectural choices and their consequences. The complete text mutation specification may be developed in a subsequent dedicated phase.

### 17. Performance and the Principle of Locality

Extend the existing performance evidence plan to incorporate the refined architecture.

Investigate the cost implications of:

- Multiple Cell materialisations of the same Block.
- Incremental Block synchronisation.
- Whole-Block replacement versus operation-level updates.
- Resident versus mounted representations.
- Read-only projections that do not require Cells.
- Selective geometry invalidation.
- Deferred rendering.
- Projection-specific update strategies.
- Annotation boundary maintenance.
- Resource unloading and rematerialisation.

Do not assume that sharing Cell objects is necessarily more efficient than maintaining independent materialisations.

Equally, do not assume that independent materialisations are always economical.

Identify the relevant trade-offs and future benchmarks.

The specification should eventually allow us to verify that:

- Local edits do not trigger unrelated global work.
- A small edit need not recreate an entire Cell collection.
- A projection need not allocate interactive editing machinery unnecessarily.
- Geometry is invalidated only where required.
- Multiple representations remain coherent without unnecessary coupling.
- Unmounted representations do not impose unjustified ongoing costs.

Record benchmark proposals but do not implement them during this phase.

### 18. Required architectural diagrams

Produce a coordinated set of diagrams covering the following areas.

#### Structural

- Refined architectural decomposition tree.
- Resource, Document and Block relationships.
- Block, occurrence, projection and materialisation relationships.
- Text stream, Cell, SPAN and standoff property relationships.
- Block and application responsibility boundaries.
- Shared infrastructure dependencies.

#### Behavioural

- Resource and occurrence lifecycles.
- Cell materialisation and release.
- Block mutation and synchronisation.
- Editable and read-only projection behaviour.
- Block deletion and reference handling.

#### Interactional

- Two editable occurrences of one Block.
- Interactive editor and read-only search projection.
- Interactive editor and SVG projection.
- Block rendering within a general-purpose host.
- Block rendering within a specialised application.

#### Informational

- Durable versus transient identities.
- Persistent text and annotation representation.
- Resident Cell and annotation boundary representation.
- Candidate revision and synchronisation information.

#### Presentational

- Different representations of one Block.
- Block-owned rendering within different applications.
- Contextual rendering variation.
- Interactive and simplified Scroll representations.

#### Temporal and performance

- Resource and representation lifetimes.
- Mutation propagation and invalidation.
- Locality of editing work.
- Materialisation and resource release.

Use the established Atlas conventions and stable architectural identifiers.

Provide navigational links between diagrams at different magnification levels.

Where a diagram expresses an unresolved architectural hypothesis, label it explicitly.

### 19. Refine specification maturity tracking

Extend the Phase I specification matrix so that it can be progressively decomposed.

A broad architectural domain should link to finer-grained coverage information for its constituent entities.

For example, a Text Editing Infrastructure row should eventually lead to coverage information for:

- Text representation.
- Character semantics.
- Cell lifecycle.
- Selection.
- Mutation processing.
- Annotation boundaries.
- Geometry.
- Synchronisation.
- Persistence.
- Rendering.

Do not create false precision by assigning numerical completeness percentages without meaningful criteria.

Distinguish:

- Investigated.
- Drafted.
- Under review.
- Approved.
- Deferred.
- Requires experimental validation.
- Not applicable.

Human-approved foundational principles do not imply that all their implementation consequences have been specified.

### 20. Decision status

Record the following distinctions explicitly.

#### Established human decisions

- Cells do not possess durable identities on disk.
- Cells represent individual character instances in a materialised text stream.
- Cells facilitate character manipulation and standoff property boundary management.
- Documents are not inherently owned by their hosting applications.
- Flint is a general-purpose document manager rather than the proprietor of a distinct category of Flint Documents.
- Blocks encapsulate their content, intrinsic behaviour and presentation machinery.
- Compatible hosts should not need to independently implement a Block's rendering machinery.
- Specialised application tooling need not be available in every hosting context.

#### Architectural directions endorsed for investigation

- Logical synchronisation at the Block level.
- Representational independence between Block occurrences.
- Independent Cell materialisations where appropriate.
- Projections that do not require Cells.
- Incremental, representation-independent change propagation.
- Shared infrastructure accessed through appropriate contracts.
- Hierarchical architectural magnification.
- Design Intent Records.
- The Principle of Locality.

#### Matters remaining open

- Exact ownership of resident text materialisations.
- Precise Cell-to-SPAN mapping mechanics.
- Character and coordinate conventions.
- Persistent annotation boundary representation.
- Complete annotation transformation rules.
- Canonical Block state ownership.
- Revision and synchronisation protocols.
- Undo and redo across multiple editable occurrences.
- Capability negotiation between Blocks and hosts.
- Detailed module boundaries.
- Final implementation technologies.

Do not silently promote an architectural direction into an approved implementation contract.

### 21. Phase II deliverables

Produce or update the following within `metamorphosis/`:

1. Refined Mutable Constitution.
2. Initial Design Intent Records.
3. Updated architectural decision register.
4. Hierarchical Architecture Atlas.
5. Expanded architectural entity passports.
6. Refined canonical ontology.
7. Identity and ownership matrix.
8. Resource and representation lifecycle specifications.
9. Block Sovereignty investigation.
10. Block-level synchronisation investigation.
11. Cell and text materialisation investigation.
12. Character and annotation coordinate investigation.
13. Updated source reference anchor catalogue.
14. Updated performance evidence plan.
15. Hierarchical specification maturity tracking.
16. Updated register of open architectural questions.

Integrate these deliverables into the existing documentation structure rather than creating an unnecessary parallel hierarchy.

### 22. Phase II report

Conclude with:

`metamorphosis/progress/phase-reports/PHASE_02_IDENTITY_OWNERSHIP_AND_ONTOLOGY_REPORT.md`

The report must include:

- Executive summary.
- Changes made following the Phase I review.
- Established architectural decisions.
- Principal discoveries.
- Important distinctions introduced into the ontology.
- Representative architectural diagrams.
- Links to principal deliverables.
- Source evidence supporting major findings.
- Contradictions between historical implementation and proposed architecture.
- Architectural alternatives considered.
- Performance implications.
- Questions requiring human decisions.
- Proposed scope and sequencing of Phase III.

Provide a concise recommended reading order.

The report should enable the human architect to understand the architectural progress without reading every individual document.

### 23. Stop condition

Upon completing Phase II, stop and submit the findings for review.

Do not commence Phase III automatically.

Do not commence implementation.

We are progressively establishing an architectural specification sufficiently coherent, precise and navigable that the eventual reconstruction of Mutable can proceed deliberately rather than through successive improvisations.

**Project Metamorphosis**

*Preserve the identity. Transform the architecture.*

## Glossary

- [Standoff property](../ontology/glossary.md#concept-standoff-property) — Typed meaning, value and metadata attached to an extent or point.
- [Character / Cell / SPAN](../ontology/glossary.md#concept-character) — A character in authored text, its working Cell identity, or its mounted DOM representation, according to the layer.
- [Projection](../ontology/glossary.md#concept-projection) — A representation derived from a specified source for a view or other consumer. A saved fact projection also records the evidence behind the derivation.
- [Block](../ontology/glossary.md#concept-block) — Compositional unit encapsulating content, intrinsic behaviour and presentation, with shared infrastructure available through contracts.
- [Folio](../ontology/glossary.md#term-folio) — A series of source-reading experiments.
- [Flint](../ontology/glossary.md#term-flint) — The text editing application used as an editor-performance witness.
